"""
NeuroPilot AI Diagnostics Engine
Monitors system health, detects anomalies, and generates
AI-powered explanations of faults and degradations.
"""

import time
import uuid
from collections import deque
from typing import Deque, Dict, List, Optional

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger
from pydantic import BaseModel


# ============================================================
# DIAGNOSTIC RULES ENGINE
# ============================================================

class DiagnosticRule:
    def check(self, metrics: "SystemMetrics") -> Optional[dict]:
        raise NotImplementedError


class InferenceLatencyRule(DiagnosticRule):
    WARN_MS = 80
    ERROR_MS = 150

    def check(self, metrics: "SystemMetrics") -> Optional[dict]:
        lat = metrics.ai_inference_latency_ms
        if lat > self.ERROR_MS:
            return {
                "severity": "error",
                "source": "AI Runtime",
                "message": f"Inference latency critically high: {lat:.1f}ms",
                "ai_explanation": (
                    f"AI inference pipeline is taking {lat:.1f}ms per frame. "
                    "This may be caused by GPU thermal throttling, memory pressure, "
                    "or a model that is too large for the current compute budget."
                ),
                "suggested_action": "Check GPU temperature and consider switching to TensorRT or a lighter model.",
            }
        if lat > self.WARN_MS:
            return {
                "severity": "warning",
                "source": "AI Runtime",
                "message": f"Inference latency elevated: {lat:.1f}ms",
                "ai_explanation": f"Latency above 80ms threshold. Target is <50ms for real-time autonomy.",
                "suggested_action": "Monitor for thermal throttling.",
            }
        return None


class ThermalRule(DiagnosticRule):
    CPU_WARN = 75
    CPU_CRITICAL = 88

    def check(self, metrics: "SystemMetrics") -> Optional[dict]:
        temp = metrics.cpu_temp
        if temp > self.CPU_CRITICAL:
            return {
                "severity": "critical",
                "source": "Thermal Monitor",
                "message": f"CPU temperature critical: {temp:.0f}°C",
                "ai_explanation": (
                    f"CPU at {temp:.0f}°C. Thermal throttling will degrade inference performance. "
                    "Risk of hardware damage if sustained above 90°C."
                ),
                "suggested_action": "Reduce processing load, check cooling system, reduce AI inference frequency.",
            }
        if temp > self.CPU_WARN:
            return {
                "severity": "warning",
                "source": "Thermal Monitor",
                "message": f"CPU temperature elevated: {temp:.0f}°C",
                "ai_explanation": "Temperature trending toward throttle threshold.",
                "suggested_action": "Monitor CPU temperature and reduce workload if it continues rising.",
            }
        return None


class BatteryRule(DiagnosticRule):
    LOW_PCT = 20
    CRITICAL_PCT = 10

    def check(self, metrics: "SystemMetrics") -> Optional[dict]:
        pct = metrics.battery_percentage
        if pct < self.CRITICAL_PCT:
            return {
                "severity": "critical",
                "source": "Battery Monitor",
                "message": f"Battery critically low: {pct:.1f}%",
                "ai_explanation": "Robot will shut down in approximately 5 minutes. Return to base immediately.",
                "suggested_action": "Navigate robot to charging station.",
            }
        if pct < self.LOW_PCT:
            return {
                "severity": "warning",
                "source": "Battery Monitor",
                "message": f"Battery low: {pct:.1f}%",
                "ai_explanation": f"Battery at {pct:.1f}%. Estimated {pct * 0.9:.0f} minutes of runtime remaining.",
                "suggested_action": "Plan return to charging station.",
            }
        return None


class MotorVelocityRule(DiagnosticRule):
    MAX_ERROR_RPM = 10

    def check(self, metrics: "SystemMetrics") -> Optional[dict]:
        err = metrics.motor_velocity_error_rpm
        if err > self.MAX_ERROR_RPM:
            return {
                "severity": "warning",
                "source": "Motor Controller",
                "message": f"Motor tracking error: {err:.1f} RPM",
                "ai_explanation": (
                    f"Motor velocity deviation of {err:.1f} RPM detected. "
                    "Possible causes: encoder slip, motor load increase, or PID gain needs retuning."
                ),
                "suggested_action": "Run motor diagnostics. Check encoder connections.",
            }
        return None


class SensorFusionQualityRule(DiagnosticRule):
    MIN_QUALITY = 0.7

    def check(self, metrics: "SystemMetrics") -> Optional[dict]:
        q = metrics.fusion_quality
        if q < self.MIN_QUALITY:
            return {
                "severity": "warning",
                "source": "Sensor Fusion",
                "message": f"Fusion quality degraded: {q:.2f}",
                "ai_explanation": (
                    f"EKF covariance has grown, indicating sensor disagreement. "
                    "Quality: {q:.2f} (threshold: 0.70). "
                    "Check IMU calibration and encoder validity."
                ),
                "suggested_action": "Recalibrate IMU. Verify encoder connections.",
            }
        return None


# ============================================================
# SYSTEM METRICS MODEL
# ============================================================

class SystemMetrics(BaseModel):
    cpu_temp: float = 0.0
    gpu_temp: float = 0.0
    battery_percentage: float = 100.0
    ai_inference_latency_ms: float = 0.0
    ai_inference_fps: float = 30.0
    motor_velocity_error_rpm: float = 0.0
    fusion_quality: float = 1.0
    obstacle_distance_m: float = 10.0


# ============================================================
# DIAGNOSTICS ENGINE
# ============================================================

class DiagnosticsEngine:
    RULES: List[DiagnosticRule] = [
        InferenceLatencyRule(),
        ThermalRule(),
        BatteryRule(),
        MotorVelocityRule(),
        SensorFusionQualityRule(),
    ]

    def __init__(self):
        self.event_log: Deque[dict] = deque(maxlen=500)
        self._seen_keys: Dict[str, float] = {}
        self.DEBOUNCE_S = 30.0

    def analyze(self, metrics: SystemMetrics) -> List[dict]:
        events = []
        now = time.time()
        for rule in self.RULES:
            result = rule.check(metrics)
            if result is None:
                continue
            key = f"{result['source']}:{result['message'][:40]}"
            last_seen = self._seen_keys.get(key, 0)
            if now - last_seen < self.DEBOUNCE_S:
                continue
            self._seen_keys[key] = now
            event = {
                "id": str(uuid.uuid4()),
                "timestamp": int(now * 1000),
                **result,
                "metadata": {},
            }
            self.event_log.appendleft(event)
            events.append(event)
            logger.warning(f"DIAG [{result['severity'].upper()}] {result['source']}: {result['message']}")
        return events

    def get_log(self, limit: int = 100) -> List[dict]:
        return list(self.event_log)[:limit]

    def get_active_faults(self) -> List[dict]:
        return [e for e in self.event_log if e["severity"] in ("error", "critical")][:20]


# ============================================================
# FASTAPI APP
# ============================================================

app = FastAPI(
    title="NeuroPilot Diagnostics Engine",
    description="AI-powered system health monitoring and fault explanation",
    version="0.1.0",
)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

diag_engine = DiagnosticsEngine()


@app.get("/health")
async def health():
    return {"status": "ok", "service": "diagnostics"}


@app.post("/api/diagnostics/analyze")
async def analyze(metrics: SystemMetrics):
    events = diag_engine.analyze(metrics)
    return {"events": events, "count": len(events)}


@app.get("/api/diagnostics/log")
async def get_log(limit: int = 100):
    return {"events": diag_engine.get_log(limit), "total": len(diag_engine.event_log)}


@app.get("/api/diagnostics/faults")
async def get_faults():
    return {"faults": diag_engine.get_active_faults()}


if __name__ == "__main__":
    uvicorn.run("src.main:app", host="0.0.0.0", port=8093, reload=False)
