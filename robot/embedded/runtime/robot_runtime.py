"""
NeuroPilot Embedded Robot Runtime
Main runtime loop running on Jetson Orin / Raspberry Pi 5.
Orchestrates all embedded subsystems at configurable rates.
"""

from __future__ import annotations

import asyncio
import signal
import sys
import time
from dataclasses import dataclass, field
from typing import Optional

from loguru import logger

from ..hal.hardware_abstraction import HardwareAbstractionLayer, HardwareConfig
from ..sensors.imu_driver import IMUDriver
from ..sensors.encoder_driver import EncoderDriver
from ..sensors.ultrasonic_driver import UltrasonicDriver
from ..actuators.motor_controller import MotorController, MotorCommand
from ..comms.telemetry_publisher import TelemetryPublisher
from ..safety.safety_monitor import SafetyMonitor


@dataclass
class RuntimeConfig:
    """Runtime loop rates and behavior configuration."""
    sensor_rate_hz: float = 100.0     # IMU + encoders
    control_rate_hz: float = 50.0     # Motor control loop
    telemetry_rate_hz: float = 10.0   # Telemetry publish rate
    safety_rate_hz: float = 100.0     # Safety checks
    watchdog_timeout_s: float = 0.5   # Watchdog — triggers E-STOP if exceeded
    simulation_mode: bool = False
    robot_id: str = "neuropilot-001"


@dataclass
class RuntimeState:
    """Live runtime state shared across all subsystems."""
    running: bool = True
    emergency_stop: bool = False
    last_watchdog_reset: float = field(default_factory=time.monotonic)

    # Sensor state
    imu_data: dict = field(default_factory=dict)
    encoder_data: list = field(default_factory=list)
    ultrasonic_data: list = field(default_factory=list)

    # Control commands (from autonomy service)
    cmd_linear_velocity: float = 0.0
    cmd_angular_velocity: float = 0.0

    # Diagnostics
    tick_count: int = 0
    loop_overruns: int = 0


class RobotRuntime:
    """
    Main embedded runtime orchestrator.
    Runs multiple async tasks at different rates.
    All subsystems communicate via shared RuntimeState.
    """

    def __init__(self, config: RuntimeConfig):
        self.config = config
        self.state = RuntimeState()
        self.hal = HardwareAbstractionLayer(HardwareConfig(
            simulation=config.simulation_mode
        ))
        self.imu = IMUDriver(self.hal)
        self.encoders = EncoderDriver(self.hal)
        self.ultrasonic = UltrasonicDriver(self.hal)
        self.motors = MotorController(self.hal)
        self.telemetry = TelemetryPublisher(robot_id=config.robot_id)
        self.safety = SafetyMonitor()

    async def initialize(self) -> None:
        logger.info("Initializing hardware subsystems...")
        await self.hal.initialize()
        await self.imu.initialize()
        await self.encoders.initialize()
        await self.ultrasonic.initialize()
        await self.motors.initialize()
        await self.telemetry.connect()
        logger.info("All subsystems initialized — runtime ready")

    async def shutdown(self) -> None:
        logger.info("Shutting down robot runtime...")
        self.state.running = False
        await self.motors.set_all_zero()
        await self.telemetry.disconnect()
        await self.hal.shutdown()

    # --------------------------------------------------------
    # RUNTIME LOOPS
    # --------------------------------------------------------

    async def sensor_loop(self) -> None:
        """100 Hz sensor acquisition loop."""
        period = 1.0 / self.config.sensor_rate_hz
        while self.state.running:
            t0 = time.monotonic()
            try:
                self.state.imu_data = await self.imu.read()
                self.state.encoder_data = await self.encoders.read_all()
                self.state.ultrasonic_data = await self.ultrasonic.read_all()
                self.state.tick_count += 1
            except Exception as e:
                logger.error(f"Sensor loop error: {e}")

            elapsed = time.monotonic() - t0
            sleep_time = period - elapsed
            if sleep_time > 0:
                await asyncio.sleep(sleep_time)
            else:
                self.state.loop_overruns += 1

    async def control_loop(self) -> None:
        """50 Hz motor control loop."""
        period = 1.0 / self.config.control_rate_hz
        while self.state.running:
            t0 = time.monotonic()
            try:
                if self.state.emergency_stop:
                    await self.motors.emergency_stop()
                else:
                    cmd = MotorCommand(
                        linear=self.state.cmd_linear_velocity,
                        angular=self.state.cmd_angular_velocity,
                    )
                    await self.motors.execute(cmd)
            except Exception as e:
                logger.error(f"Control loop error: {e}")
                self.state.emergency_stop = True

            elapsed = time.monotonic() - t0
            sleep_time = period - elapsed
            if sleep_time > 0:
                await asyncio.sleep(sleep_time)

    async def telemetry_loop(self) -> None:
        """10 Hz telemetry publish loop."""
        period = 1.0 / self.config.telemetry_rate_hz
        while self.state.running:
            try:
                await self.telemetry.publish_robot_state(
                    imu=self.state.imu_data,
                    encoders=self.state.encoder_data,
                    ultrasonic=self.state.ultrasonic_data,
                    emergency_stop=self.state.emergency_stop,
                )
            except Exception as e:
                logger.warning(f"Telemetry publish error: {e}")
            await asyncio.sleep(period)

    async def safety_loop(self) -> None:
        """100 Hz safety monitoring loop — watchdog + fault detection."""
        period = 1.0 / self.config.safety_rate_hz
        while self.state.running:
            try:
                fault = await self.safety.check(
                    imu=self.state.imu_data,
                    ultrasonic=self.state.ultrasonic_data,
                )
                if fault:
                    logger.warning(f"SAFETY FAULT: {fault}")
                    self.state.emergency_stop = True

                # Watchdog check
                dt = time.monotonic() - self.state.last_watchdog_reset
                if dt > self.config.watchdog_timeout_s:
                    logger.error("WATCHDOG TIMEOUT — triggering E-STOP")
                    self.state.emergency_stop = True
            except Exception as e:
                logger.error(f"Safety loop error: {e}")

            await asyncio.sleep(period)

    async def command_listener(self) -> None:
        """Receives velocity commands from the autonomy service via HTTP/MQTT."""
        import httpx
        client = httpx.AsyncClient()
        while self.state.running:
            try:
                resp = await client.get("http://localhost:8092/api/autonomy/state", timeout=0.5)
                if resp.status_code == 200:
                    data = resp.json()
                    self.state.cmd_linear_velocity = data.get("target_velocity", 0.0)
                    self.state.cmd_angular_velocity = data.get("target_angular_velocity", 0.0)
                    self.state.last_watchdog_reset = time.monotonic()
                    if data.get("mode") == "emergency_stop":
                        self.state.emergency_stop = True
            except Exception:
                pass
            await asyncio.sleep(0.05)  # 20 Hz command poll

    async def run(self) -> None:
        await self.initialize()
        logger.info(f"Robot runtime running — robot_id={self.config.robot_id}")

        tasks = [
            asyncio.create_task(self.sensor_loop(), name="sensor"),
            asyncio.create_task(self.control_loop(), name="control"),
            asyncio.create_task(self.telemetry_loop(), name="telemetry"),
            asyncio.create_task(self.safety_loop(), name="safety"),
            asyncio.create_task(self.command_listener(), name="commands"),
        ]

        def handle_signal(sig):
            logger.info(f"Received signal {sig} — shutting down")
            self.state.running = False

        loop = asyncio.get_running_loop()
        for sig in (signal.SIGINT, signal.SIGTERM):
            try:
                loop.add_signal_handler(sig, lambda s=sig: handle_signal(s))
            except NotImplementedError:
                pass  # Windows doesn't support SIGTERM via asyncio

        try:
            await asyncio.gather(*tasks, return_exceptions=True)
        finally:
            await self.shutdown()


# ============================================================
# ENTRY POINT
# ============================================================

async def main():
    import os
    config = RuntimeConfig(
        simulation_mode=os.getenv("SIMULATION_MODE", "false").lower() == "true",
        robot_id=os.getenv("ROBOT_ID", "neuropilot-001"),
        sensor_rate_hz=float(os.getenv("SENSOR_RATE_HZ", "100")),
    )
    runtime = RobotRuntime(config)
    await runtime.run()


if __name__ == "__main__":
    asyncio.run(main())
