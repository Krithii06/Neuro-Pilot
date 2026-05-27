"""NeuroPilot Ultrasonic Sensor Driver (HC-SR04)"""
import random
from ..hal.hardware_abstraction import HardwareAbstractionLayer


class UltrasonicDriver:
    SENSOR_COUNT = 4

    def __init__(self, hal: HardwareAbstractionLayer):
        self.hal = hal

    async def initialize(self):
        pass

    async def read_all(self) -> list:
        return [
            {
                "sensor_id": i,
                "distance_m": max(0.1, 2.0 + random.gauss(0, 0.1)),
                "valid": True,
            }
            for i in range(self.SENSOR_COUNT)
        ]
