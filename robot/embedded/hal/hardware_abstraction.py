"""
NeuroPilot Hardware Abstraction Layer (HAL)
Provides a uniform interface to hardware peripherals.
Supports real hardware (Jetson/Pi) and simulation mode.
"""

from __future__ import annotations

import asyncio
from dataclasses import dataclass
from typing import Optional

from loguru import logger


@dataclass
class HardwareConfig:
    simulation: bool = False
    uart_device: str = "/dev/ttyUSB0"
    uart_baud: int = 115200
    can_interface: str = "can0"
    i2c_bus: int = 1
    imu_i2c_addr: int = 0x68
    spi_bus: int = 0


class I2CInterface:
    def __init__(self, bus: int, simulation: bool):
        self.bus = bus
        self.simulation = simulation
        self._smbus = None

    async def initialize(self) -> None:
        if self.simulation:
            logger.debug("HAL: I2C simulated")
            return
        try:
            import smbus2
            self._smbus = smbus2.SMBus(self.bus)
            logger.info(f"HAL: I2C bus {self.bus} opened")
        except ImportError:
            logger.warning("smbus2 not available — falling back to simulation")
            self.simulation = True
        except Exception as e:
            logger.error(f"HAL: I2C init failed: {e} — simulation fallback")
            self.simulation = True

    def read_byte_data(self, addr: int, register: int) -> int:
        if self.simulation:
            return 0
        return self._smbus.read_byte_data(addr, register)

    def read_i2c_block_data(self, addr: int, register: int, length: int) -> list[int]:
        if self.simulation:
            return [0] * length
        return self._smbus.read_i2c_block_data(addr, register, length)

    def write_byte_data(self, addr: int, register: int, value: int) -> None:
        if not self.simulation and self._smbus:
            self._smbus.write_byte_data(addr, register, value)


class UARTInterface:
    def __init__(self, device: str, baud: int, simulation: bool):
        self.device = device
        self.baud = baud
        self.simulation = simulation
        self._serial = None

    async def initialize(self) -> None:
        if self.simulation:
            logger.debug("HAL: UART simulated")
            return
        try:
            import serial_asyncio
            self._reader, self._writer = await serial_asyncio.open_serial_connection(
                url=self.device, baudrate=self.baud
            )
            logger.info(f"HAL: UART {self.device} @ {self.baud} baud opened")
        except Exception as e:
            logger.error(f"HAL: UART init failed: {e} — simulation fallback")
            self.simulation = True

    async def read_line(self) -> bytes:
        if self.simulation:
            await asyncio.sleep(0.01)
            return b"SIM,0.0,0.0,9.81,0.0,0.0,0.0\n"
        return await self._reader.readline()

    async def write(self, data: bytes) -> None:
        if not self.simulation and self._writer:
            self._writer.write(data)
            await self._writer.drain()


class GPIOInterface:
    """GPIO abstraction for status LEDs, E-stop relay, etc."""
    def __init__(self, simulation: bool):
        self.simulation = simulation
        self._pins: dict[int, int] = {}

    async def initialize(self) -> None:
        if not self.simulation:
            try:
                import RPi.GPIO as GPIO
                GPIO.setmode(GPIO.BCM)
                logger.info("HAL: GPIO initialized")
            except ImportError:
                logger.warning("RPi.GPIO not available")

    def set_pin(self, pin: int, value: int) -> None:
        if not self.simulation:
            try:
                import RPi.GPIO as GPIO
                GPIO.output(pin, value)
            except Exception:
                pass
        self._pins[pin] = value

    def get_pin(self, pin: int) -> int:
        return self._pins.get(pin, 0)


class HardwareAbstractionLayer:
    """
    Central HAL — single access point for all hardware interfaces.
    Wrap every hardware operation behind this interface.
    """

    def __init__(self, config: HardwareConfig):
        self.config = config
        self.i2c = I2CInterface(config.i2c_bus, config.simulation)
        self.uart = UARTInterface(config.uart_device, config.uart_baud, config.simulation)
        self.gpio = GPIOInterface(config.simulation)
        self._initialized = False

    async def initialize(self) -> None:
        await self.i2c.initialize()
        await self.uart.initialize()
        await self.gpio.initialize()
        self._initialized = True
        mode = "SIMULATION" if self.config.simulation else "HARDWARE"
        logger.info(f"HAL: Initialized in {mode} mode")

    async def shutdown(self) -> None:
        logger.info("HAL: Shutdown")
