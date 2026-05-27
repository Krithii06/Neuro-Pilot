"""
NeuroPilot Telemetry Publisher
Sends robot state to the NeuroPilot telemetry service via HTTP POST.
Designed to run on embedded hardware (Jetson/Pi).
"""

import time
from typing import Optional
import httpx
from loguru import logger


class TelemetryPublisher:
    def __init__(self, robot_id: str, host: str = "localhost", port: int = 8080):
        self.robot_id = robot_id
        self.base_url = f"http://{host}:{port}"
        self._client: Optional[httpx.AsyncClient] = None

    async def connect(self) -> None:
        self._client = httpx.AsyncClient(timeout=0.5)
        logger.info(f"Telemetry publisher connected to {self.base_url}")

    async def disconnect(self) -> None:
        if self._client:
            await self._client.aclose()

    async def publish_robot_state(
        self,
        imu: dict,
        encoders: list,
        ultrasonic: list,
        emergency_stop: bool = False,
    ) -> None:
        if not self._client:
            return
        try:
            payload = {
                "type": "robot_state_update",
                "robot_id": self.robot_id,
                "timestamp": int(time.time() * 1000),
                "imu": imu,
                "encoders": encoders,
                "ultrasonic": ultrasonic,
                "emergency_stop": emergency_stop,
            }
            await self._client.post(f"{self.base_url}/api/robot/state", json=payload)
        except Exception as e:
            logger.debug(f"Telemetry publish failed: {e}")
