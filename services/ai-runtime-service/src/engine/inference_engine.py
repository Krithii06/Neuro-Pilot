"""
NeuroPilot Inference Engine
Modular AI inference backend supporting ONNX Runtime and TensorRT.
Designed for hot-swappable models and multiple concurrent inference sessions.
"""

from __future__ import annotations

import asyncio
import time
from pathlib import Path
from typing import Any, Dict, List, Optional

import numpy as np
from loguru import logger
from prometheus_client import Counter, Gauge, Histogram

from ..models.schemas import (
    Detection,
    InferenceResult,
    ModelInfo,
    ModelStatus,
)

# ============================================================
# PROMETHEUS METRICS
# ============================================================
inference_fps_gauge = Gauge("neuropilot_inference_fps", "Current inference FPS", ["model_id"])
inference_latency_hist = Histogram(
    "neuropilot_inference_latency_seconds",
    "Inference latency",
    ["model_id"],
    buckets=[0.005, 0.01, 0.025, 0.05, 0.075, 0.1, 0.2, 0.5],
)
inference_total_counter = Counter(
    "neuropilot_inference_total", "Total inference calls", ["model_id", "status"]
)
detections_counter = Counter(
    "neuropilot_detections_total", "Total objects detected", ["class_name"]
)


class ModelSession:
    """Single loaded model with inference state."""

    def __init__(self, model_info: ModelInfo, session: Any):
        self.info = model_info
        self.session = session
        self.frame_times: list[float] = []
        self._lock = asyncio.Lock()

    @property
    def fps(self) -> float:
        if len(self.frame_times) < 2:
            return 0.0
        recent = self.frame_times[-30:]
        if len(recent) < 2:
            return 0.0
        dt = recent[-1] - recent[0]
        return (len(recent) - 1) / dt if dt > 0 else 0.0

    @property
    def avg_latency_ms(self) -> float:
        if not self.frame_times or len(self.frame_times) < 2:
            return 0.0
        diffs = [
            self.frame_times[i] - self.frame_times[i - 1]
            for i in range(max(1, len(self.frame_times) - 30), len(self.frame_times))
        ]
        return (sum(diffs) / len(diffs)) * 1000 if diffs else 0.0


class InferenceEngine:
    """
    Central AI inference engine.
    Manages multiple model sessions and dispatches inference requests.
    Thread-safe via asyncio locks.
    """

    def __init__(self, device: str = "cpu", max_batch_size: int = 4):
        self.device = device
        self.max_batch_size = max_batch_size
        self._sessions: Dict[str, ModelSession] = {}
        self._onnx_providers = self._get_onnx_providers(device)
        self._initialized = False

    def _get_onnx_providers(self, device: str) -> list[str]:
        if device in ("cuda", "onnx_cuda"):
            return ["CUDAExecutionProvider", "CPUExecutionProvider"]
        if device == "tensorrt":
            return ["TensorrtExecutionProvider", "CUDAExecutionProvider", "CPUExecutionProvider"]
        return ["CPUExecutionProvider"]

    async def initialize(self) -> None:
        logger.info(f"Inference engine initializing on device={self.device}")
        self._initialized = True
        logger.info("Inference engine ready")

    async def load_model(
        self,
        model_id: str,
        model_path: str,
        model_type: str = "detection",
        device: Optional[str] = None,
    ) -> ModelInfo:
        """Load an ONNX model into a new inference session."""
        import onnxruntime as ort

        path = Path(model_path)
        if not path.exists():
            raise FileNotFoundError(f"Model not found: {model_path}")

        providers = self._get_onnx_providers(device or self.device)
        logger.info(f"Loading model '{model_id}' from {model_path} with providers={providers}")

        t0 = time.perf_counter()
        sess_options = ort.SessionOptions()
        sess_options.enable_mem_pattern = True
        sess_options.execution_mode = ort.ExecutionMode.ORT_PARALLEL
        session = ort.InferenceSession(str(path), sess_options=sess_options, providers=providers)
        load_time_ms = (time.perf_counter() - t0) * 1000

        input_shape = list(session.get_inputs()[0].shape)
        output_shape = list(session.get_outputs()[0].shape)

        info = ModelInfo(
            id=model_id,
            name=path.stem,
            version="1.0.0",
            type=model_type,
            device=device or self.device,
            input_shape=input_shape,
            output_shape=output_shape,
            loaded=True,
            load_time_ms=load_time_ms,
        )
        self._sessions[model_id] = ModelSession(info, session)
        logger.info(f"Model '{model_id}' loaded in {load_time_ms:.1f}ms")
        return info

    async def unload_model(self, model_id: str) -> None:
        if model_id in self._sessions:
            del self._sessions[model_id]
            logger.info(f"Model '{model_id}' unloaded")

    async def run_detection(
        self,
        model_id: str,
        frame: np.ndarray,
        confidence_threshold: float = 0.65,
    ) -> InferenceResult:
        """
        Run object detection on a camera frame.
        Returns bounding boxes, class labels, and confidence scores.
        """
        if model_id not in self._sessions:
            raise ValueError(f"Model '{model_id}' not loaded")

        session = self._sessions[model_id]
        async with session._lock:
            t0 = time.perf_counter()

            try:
                preprocessed = self._preprocess_detection(frame)
                input_name = session.session.get_inputs()[0].name
                outputs = session.session.run(None, {input_name: preprocessed})
                detections = self._postprocess_detection(outputs, confidence_threshold)
                latency_s = time.perf_counter() - t0
                session.frame_times.append(time.perf_counter())
                if len(session.frame_times) > 300:
                    session.frame_times = session.frame_times[-300:]

                inference_latency_hist.labels(model_id=model_id).observe(latency_s)
                inference_fps_gauge.labels(model_id=model_id).set(session.fps)
                inference_total_counter.labels(model_id=model_id, status="success").inc()
                for d in detections:
                    detections_counter.labels(class_name=d.class_name).inc()

                return InferenceResult(
                    model_id=model_id,
                    latency_ms=latency_s * 1000,
                    fps=session.fps,
                    detections=detections,
                    frame_width=frame.shape[1] if len(frame.shape) > 1 else 0,
                    frame_height=frame.shape[0] if len(frame.shape) > 0 else 0,
                )
            except Exception as e:
                inference_total_counter.labels(model_id=model_id, status="error").inc()
                logger.error(f"Inference error for model '{model_id}': {e}")
                raise

    def _preprocess_detection(self, frame: np.ndarray) -> np.ndarray:
        """Normalize and format frame for ONNX inference."""
        import cv2
        resized = cv2.resize(frame, (640, 640))
        rgb = cv2.cvtColor(resized, cv2.COLOR_BGR2RGB)
        normalized = rgb.astype(np.float32) / 255.0
        # NCHW format
        chw = np.transpose(normalized, (2, 0, 1))
        return np.expand_dims(chw, axis=0)

    def _postprocess_detection(
        self, outputs: list, confidence_threshold: float
    ) -> list[Detection]:
        """Convert raw ONNX output to Detection objects (YOLO-style)."""
        detections = []
        if not outputs:
            return detections

        COCO_CLASSES = [
            "person", "bicycle", "car", "motorcycle", "airplane", "bus", "train",
            "truck", "boat", "traffic light", "fire hydrant", "stop sign",
            "parking meter", "bench", "bird", "cat", "dog", "horse", "sheep",
            "cow", "elephant", "bear", "zebra", "giraffe", "chair", "sofa",
        ]

        try:
            raw = outputs[0]
            if raw.ndim == 3:
                raw = raw[0]
            for row in raw:
                if len(row) < 6:
                    continue
                x, y, w, h = row[0], row[1], row[2], row[3]
                obj_conf = float(row[4])
                if obj_conf < confidence_threshold:
                    continue
                class_scores = row[5:]
                class_id = int(np.argmax(class_scores))
                class_conf = float(class_scores[class_id]) if len(class_scores) > 0 else 0.0
                confidence = obj_conf * class_conf
                if confidence < confidence_threshold:
                    continue
                class_name = COCO_CLASSES[class_id] if class_id < len(COCO_CLASSES) else f"class_{class_id}"
                detections.append(
                    Detection(
                        class_name=class_name,
                        confidence=confidence,
                        bbox={"x": float(x), "y": float(y), "width": float(w), "height": float(h)},
                    )
                )
        except Exception as e:
            logger.warning(f"Postprocessing failed: {e}")

        return detections

    def get_model_status(self, model_id: str) -> Optional[ModelStatus]:
        if model_id not in self._sessions:
            return None
        s = self._sessions[model_id]
        return ModelStatus(
            model_id=model_id,
            fps=s.fps,
            avg_latency_ms=s.avg_latency_ms,
            loaded=True,
        )

    def list_models(self) -> list[ModelInfo]:
        return [s.info for s in self._sessions.values()]

    async def shutdown(self) -> None:
        self._sessions.clear()
        logger.info("Inference engine shutdown complete")
