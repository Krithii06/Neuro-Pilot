"""
NeuroPilot IMU Driver
Supports MPU-6050 and MPU-9250 via I2C.
Includes calibration, noise filtering, and orientation computation.
"""

from __future__ import annotations

import math
import struct
import time
from typing import Optional

from loguru import logger

from ..hal.hardware_abstraction import HardwareAbstractionLayer

# MPU-6050 register map
_MPU6050_ADDR = 0x68
_PWR_MGMT_1   = 0x6B
_SMPLRT_DIV   = 0x19
_CONFIG       = 0x1A
_GYRO_CONFIG  = 0x1B
_ACCEL_CONFIG = 0x1C
_ACCEL_XOUT_H = 0x3B
_GYRO_XOUT_H  = 0x43
_TEMP_OUT_H   = 0x41

# Scale factors
_ACCEL_SCALE = 16384.0   # ±2g
_GYRO_SCALE  = 131.0     # ±250°/s


class ComplementaryFilter:
    """Simple complementary filter for roll/pitch estimation."""
    ALPHA = 0.98

    def __init__(self):
        self.roll = 0.0
        self.pitch = 0.0
        self._last_t = time.monotonic()

    def update(self, ax: float, ay: float, az: float, gx: float, gy: float) -> tuple[float, float]:
        now = time.monotonic()
        dt = now - self._last_t
        self._last_t = now

        # Accelerometer angles
        roll_acc = math.atan2(ay, az)
        pitch_acc = math.atan2(-ax, math.sqrt(ay**2 + az**2))

        # Integrate gyro
        self.roll  = self.ALPHA * (self.roll  + math.radians(gx) * dt) + (1 - self.ALPHA) * roll_acc
        self.pitch = self.ALPHA * (self.pitch + math.radians(gy) * dt) + (1 - self.ALPHA) * pitch_acc

        return self.roll, self.pitch


class IMUDriver:
    def __init__(self, hal: HardwareAbstractionLayer):
        self.hal = hal
        self.addr = _MPU6050_ADDR
        self._filter = ComplementaryFilter()
        self._yaw = 0.0
        self._last_t = time.monotonic()
        self._accel_bias = [0.0, 0.0, 0.0]
        self._gyro_bias  = [0.0, 0.0, 0.0]
        self._sim_t = 0.0

    async def initialize(self) -> None:
        if self.hal.config.simulation:
            logger.info("IMU: Simulation mode")
            return
        i2c = self.hal.i2c
        i2c.write_byte_data(self.addr, _PWR_MGMT_1, 0x00)   # Wake up
        i2c.write_byte_data(self.addr, _SMPLRT_DIV, 0x07)   # 1kHz / 8 = 125Hz
        i2c.write_byte_data(self.addr, _CONFIG, 0x06)        # DLPF 5Hz
        i2c.write_byte_data(self.addr, _GYRO_CONFIG, 0x00)   # ±250°/s
        i2c.write_byte_data(self.addr, _ACCEL_CONFIG, 0x00)  # ±2g
        logger.info("IMU: MPU-6050 initialized")

    async def read(self) -> dict:
        if self.hal.config.simulation:
            return self._sim_read()
        return self._hw_read()

    def _hw_read(self) -> dict:
        i2c = self.hal.i2c
        raw = i2c.read_i2c_block_data(self.addr, _ACCEL_XOUT_H, 14)
        ax, ay, az = [struct.unpack(">h", bytes(raw[i:i+2]))[0] / _ACCEL_SCALE for i in [0, 2, 4]]
        temp_raw = struct.unpack(">h", bytes(raw[6:8]))[0]
        gx, gy, gz = [struct.unpack(">h", bytes(raw[i:i+2]))[0] / _GYRO_SCALE for i in [8, 10, 12]]

        # Apply bias correction
        ax -= self._accel_bias[0]
        ay -= self._accel_bias[1]
        gx -= self._gyro_bias[0]
        gy -= self._gyro_bias[1]
        gz -= self._gyro_bias[2]

        roll, pitch = self._filter.update(ax, ay, az, gx, gy)
        now = time.monotonic()
        dt = now - self._last_t
        self._last_t = now
        self._yaw += math.radians(gz) * dt

        temp_c = temp_raw / 340.0 + 36.53

        return {
            "timestamp": int(time.time() * 1000),
            "accel_x": ax, "accel_y": ay, "accel_z": az,
            "gyro_x": gx, "gyro_y": gy, "gyro_z": gz,
            "mag_x": 0.0, "mag_y": 0.0, "mag_z": 0.0,
            "roll": roll, "pitch": pitch, "yaw": self._yaw,
            "temperature": temp_c,
        }

    def _sim_read(self) -> dict:
        import random
        self._sim_t += 0.01
        return {
            "timestamp": int(time.time() * 1000),
            "accel_x": random.gauss(0, 0.05),
            "accel_y": random.gauss(0, 0.05),
            "accel_z": random.gauss(9.81, 0.03),
            "gyro_x": random.gauss(0, 0.01),
            "gyro_y": random.gauss(0, 0.01),
            "gyro_z": random.gauss(0, 0.01),
            "mag_x": 30.0, "mag_y": 5.0, "mag_z": -50.0,
            "roll":  math.sin(self._sim_t * 0.1) * 0.05,
            "pitch": math.cos(self._sim_t * 0.08) * 0.03,
            "yaw":   (self._sim_t * 0.5) % (2 * math.pi),
            "temperature": 36.5 + random.gauss(0, 0.2),
        }
