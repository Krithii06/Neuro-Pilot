"""NeuroPilot Wheel Encoder Driver"""
import time
import random
from ..hal.hardware_abstraction import HardwareAbstractionLayer


class EncoderDriver:
    TICKS_PER_REV = 1440
    WHEEL_RADIUS_M = 0.07

    def __init__(self, hal: HardwareAbstractionLayer):
        self.hal = hal
        self._ticks = [0, 0, 0, 0]

    async def initialize(self):
        pass

    async def read_all(self) -> list:
        self._ticks = [t + random.randint(8, 12) for t in self._ticks]
        return [
            {
                "motor_id": i,
                "ticks": self._ticks[i],
                "velocity_rpm": 120.0 + random.gauss(0, 2),
                "distance_m": self._ticks[i] / self.TICKS_PER_REV * 2 * 3.14159 * self.WHEEL_RADIUS_M,
            }
            for i in range(4)
        ]
