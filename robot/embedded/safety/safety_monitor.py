"""
NeuroPilot Safety Monitor
Hard safety checks running at 100 Hz.
Any fault triggers an immediate E-STOP.
"""

from typing import Optional
from loguru import logger


class SafetyMonitor:
    # Thresholds
    MAX_TILT_RAD = 0.52     # ~30 degrees
    MIN_OBSTACLE_M = 0.25   # 25cm minimum clearance
    MAX_ACCEL_G = 3.0       # 3G max acceleration

    async def check(self, imu: dict, ultrasonic: list) -> Optional[str]:
        if not imu:
            return None

        roll = abs(imu.get("roll", 0.0))
        pitch = abs(imu.get("pitch", 0.0))
        accel_z = abs(imu.get("accel_z", 9.81))

        # Tilt fault
        if roll > self.MAX_TILT_RAD or pitch > self.MAX_TILT_RAD:
            return f"TILT_FAULT: roll={roll:.3f} pitch={pitch:.3f}"

        # Acceleration spike
        if accel_z > self.MAX_ACCEL_G * 9.81:
            return f"ACCEL_FAULT: az={accel_z:.2f}"

        # Obstacle proximity
        for sensor in ultrasonic:
            dist = sensor.get("distance_m", 10.0)
            if dist < self.MIN_OBSTACLE_M:
                return f"OBSTACLE_FAULT: sensor={sensor.get('sensor_id')} dist={dist:.2f}m"

        return None
