"""
NeuroPilot Sensor Fusion Service
Extended Kalman Filter-based sensor fusion combining IMU, encoders,
camera, and LiDAR for stable pose estimation.
"""

import asyncio
import time
from dataclasses import dataclass, field
from typing import List, Optional

import numpy as np
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger
from pydantic import BaseModel


# ============================================================
# KALMAN FILTER STATE
# ============================================================
@dataclass
class KalmanState:
    """6-DOF EKF state: [x, y, z, vx, vy, vz, roll, pitch, yaw]"""
    x: np.ndarray = field(default_factory=lambda: np.zeros(9))
    P: np.ndarray = field(default_factory=lambda: np.eye(9) * 0.1)

    # Process noise covariance
    Q: np.ndarray = field(default_factory=lambda: np.eye(9) * 0.01)
    # Measurement noise covariance
    R_imu: np.ndarray = field(default_factory=lambda: np.eye(3) * 0.005)
    R_encoder: np.ndarray = field(default_factory=lambda: np.eye(2) * 0.02)


class SensorFusionEngine:
    """
    Extended Kalman Filter for multi-sensor fusion.
    Fuses: IMU (acceleration + gyro) + wheel encoders + optional camera/LiDAR.
    """

    def __init__(self):
        self.state = KalmanState()
        self.last_update = time.perf_counter()
        self.active_sensors: List[str] = []
        self._lock = asyncio.Lock()

    async def update_imu(
        self,
        accel: np.ndarray,
        gyro: np.ndarray,
        timestamp: float,
    ) -> None:
        async with self._lock:
            dt = timestamp - self.last_update
            if dt <= 0 or dt > 1.0:
                self.last_update = timestamp
                return

            # --- PREDICT STEP ---
            # State transition (constant velocity model)
            F = np.eye(9)
            F[0, 3] = dt  # x += vx*dt
            F[1, 4] = dt  # y += vy*dt
            F[2, 5] = dt  # z += vz*dt

            # Apply gravity compensation
            g = np.array([0, 0, -9.81])
            a_world = accel + g

            # Predict state
            self.state.x = F @ self.state.x
            self.state.x[3:6] += a_world * dt
            self.state.x[6:9] += gyro * dt  # naive gyro integration

            # Predict covariance
            self.state.P = F @ self.state.P @ F.T + self.state.Q

            # --- UPDATE STEP (IMU measurement) ---
            H = np.zeros((3, 9))
            H[0, 6] = 1  # roll
            H[1, 7] = 1  # pitch
            H[2, 8] = 1  # yaw

            z = gyro  # gyro as orientation rate measurement
            y = z - H @ self.state.x
            S = H @ self.state.P @ H.T + self.state.R_imu
            K = self.state.P @ H.T @ np.linalg.inv(S)
            self.state.x = self.state.x + K @ y
            self.state.P = (np.eye(9) - K @ H) @ self.state.P

            self.last_update = timestamp
            if "imu" not in self.active_sensors:
                self.active_sensors.append("imu")

    async def update_encoders(self, v_left: float, v_right: float, wheel_base: float = 0.3) -> None:
        async with self._lock:
            v_linear = (v_left + v_right) / 2.0
            v_angular = (v_right - v_left) / wheel_base

            H = np.zeros((2, 9))
            H[0, 3] = 1  # linear velocity
            H[1, 8] = 1  # yaw rate (approximate)

            z = np.array([v_linear, v_angular])
            y = z - H @ self.state.x
            S = H @ self.state.P @ H.T + self.state.R_encoder
            K = self.state.P @ H.T @ np.linalg.inv(S)
            self.state.x = self.state.x + K @ y
            self.state.P = (np.eye(9) - K @ H) @ self.state.P

            if "encoder" not in self.active_sensors:
                self.active_sensors.append("encoder")

    def get_fused_state(self) -> dict:
        x = self.state.x
        quality = float(np.clip(1.0 - np.trace(self.state.P) / 10.0, 0.0, 1.0))
        return {
            "timestamp": int(time.time() * 1000),
            "position": {"x": float(x[0]), "y": float(x[1]), "z": float(x[2])},
            "velocity": {"x": float(x[3]), "y": float(x[4]), "z": float(x[5])},
            "orientation": {
                "roll": float(x[6]),
                "pitch": float(x[7]),
                "yaw": float(x[8]),
            },
            "fusion_quality": quality,
            "active_sensors": self.active_sensors.copy(),
        }


# ============================================================
# FASTAPI APP
# ============================================================
app = FastAPI(
    title="NeuroPilot Sensor Fusion Service",
    description="EKF-based multi-sensor fusion for pose estimation",
    version="0.1.0",
)

app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

fusion_engine = SensorFusionEngine()


class IMUUpdate(BaseModel):
    accel_x: float
    accel_y: float
    accel_z: float
    gyro_x: float
    gyro_y: float
    gyro_z: float
    timestamp: float


class EncoderUpdate(BaseModel):
    velocity_left: float
    velocity_right: float
    wheel_base: float = 0.3


@app.get("/health")
async def health():
    return {"status": "ok", "service": "sensor-fusion"}


@app.post("/api/fusion/imu")
async def update_imu(update: IMUUpdate):
    await fusion_engine.update_imu(
        accel=np.array([update.accel_x, update.accel_y, update.accel_z]),
        gyro=np.array([update.gyro_x, update.gyro_y, update.gyro_z]),
        timestamp=update.timestamp,
    )
    return {"status": "updated"}


@app.post("/api/fusion/encoders")
async def update_encoders(update: EncoderUpdate):
    await fusion_engine.update_encoders(
        v_left=update.velocity_left,
        v_right=update.velocity_right,
        wheel_base=update.wheel_base,
    )
    return {"status": "updated"}


@app.get("/api/fusion/state")
async def get_state():
    return fusion_engine.get_fused_state()


if __name__ == "__main__":
    uvicorn.run("src.main:app", host="0.0.0.0", port=8091, reload=False)
