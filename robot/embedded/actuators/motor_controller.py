"""
NeuroPilot Motor Controller
Differential drive kinematics + PWM/CAN motor command generation.
Supports PID velocity control with encoder feedback.
"""

from __future__ import annotations

import asyncio
import time
from dataclasses import dataclass
from typing import List

from loguru import logger

from ..hal.hardware_abstraction import HardwareAbstractionLayer


@dataclass
class MotorCommand:
    linear: float   # m/s
    angular: float  # rad/s


@dataclass
class MotorState:
    id: int
    name: str
    target_rpm: float = 0.0
    actual_rpm: float = 0.0
    current_a: float = 0.0
    temperature_c: float = 40.0
    fault_code: int = 0


class PIDController:
    def __init__(self, kp: float, ki: float, kd: float, dt: float):
        self.kp, self.ki, self.kd = kp, ki, kd
        self.dt = dt
        self._integral = 0.0
        self._prev_error = 0.0

    def compute(self, setpoint: float, measurement: float) -> float:
        error = setpoint - measurement
        self._integral += error * self.dt
        derivative = (error - self._prev_error) / self.dt
        self._prev_error = error
        output = self.kp * error + self.ki * self._integral + self.kd * derivative
        return max(-1.0, min(1.0, output))

    def reset(self) -> None:
        self._integral = 0.0
        self._prev_error = 0.0


class MotorController:
    """
    4-wheel differential drive controller.
    Converts linear/angular velocity commands to individual wheel RPM targets.
    Uses PID control for velocity tracking with encoder feedback.
    """

    WHEEL_BASE_M = 0.30     # Distance between left/right wheels
    WHEEL_RADIUS_M = 0.07   # Wheel radius
    MAX_RPM = 200.0
    CONTROL_DT = 0.02       # 50 Hz

    def __init__(self, hal: HardwareAbstractionLayer):
        self.hal = hal
        self.motors: List[MotorState] = [
            MotorState(0, "front_left"),
            MotorState(1, "front_right"),
            MotorState(2, "rear_left"),
            MotorState(3, "rear_right"),
        ]
        self.pids = {
            m.id: PIDController(kp=1.5, ki=0.3, kd=0.05, dt=self.CONTROL_DT)
            for m in self.motors
        }
        self._sim_t = 0.0

    async def initialize(self) -> None:
        if self.hal.config.simulation:
            logger.info("Motors: Simulation mode")
            return
        logger.info("Motors: Initializing motor controllers")
        # In production: initialize CAN bus, configure ESCs
        await asyncio.sleep(0.1)

    async def execute(self, cmd: MotorCommand) -> None:
        v = cmd.linear
        w = cmd.angular
        r = self.WHEEL_RADIUS_M
        b = self.WHEEL_BASE_M

        # Differential drive inverse kinematics
        v_left  = (v - (w * b / 2.0)) / r * 60 / (2 * 3.14159)
        v_right = (v + (w * b / 2.0)) / r * 60 / (2 * 3.14159)

        targets = {
            0: v_left,   # front_left
            1: v_right,  # front_right
            2: v_left,   # rear_left
            3: v_right,  # rear_right
        }

        for motor in self.motors:
            target_rpm = max(-self.MAX_RPM, min(self.MAX_RPM, targets[motor.id]))
            motor.target_rpm = target_rpm
            pid_output = self.pids[motor.id].compute(target_rpm, motor.actual_rpm)
            await self._send_pwm(motor.id, pid_output)
            # Simulate feedback
            if self.hal.config.simulation:
                import random
                motor.actual_rpm = target_rpm + random.gauss(0, 2)
                motor.current_a = abs(target_rpm) / self.MAX_RPM * 3.0 + random.gauss(0, 0.1)
                motor.temperature_c = 40 + abs(target_rpm) / self.MAX_RPM * 20

    async def emergency_stop(self) -> None:
        for motor in self.motors:
            motor.target_rpm = 0.0
            motor.actual_rpm = 0.0
            self.pids[motor.id].reset()
        await self._send_pwm_all(0.0)
        logger.warning("Motors: EMERGENCY STOP")

    async def set_all_zero(self) -> None:
        await self.emergency_stop()

    async def _send_pwm(self, motor_id: int, duty: float) -> None:
        if not self.hal.config.simulation:
            # CAN / UART command to ESC
            cmd_bytes = f"M{motor_id}:{duty:.4f}\n".encode()
            await self.hal.uart.write(cmd_bytes)

    async def _send_pwm_all(self, duty: float) -> None:
        for motor in self.motors:
            await self._send_pwm(motor.id, duty)

    def get_states(self) -> List[dict]:
        return [
            {
                "id": m.id,
                "name": m.name,
                "enabled": True,
                "target_velocity": m.target_rpm,
                "actual_velocity": m.actual_rpm,
                "current_draw": m.current_a,
                "temperature": m.temperature_c,
                "encoder_ticks": 0,
                "fault_code": m.fault_code,
            }
            for m in self.motors
        ]
