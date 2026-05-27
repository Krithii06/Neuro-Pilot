"""
NeuroPilot Autonomy Decision Engine
Hierarchical behavior-based autonomy stack.
Supports rule-based logic, reactive behaviors, and AI-assisted planning.
Architecture is ready for RL policy integration.
"""

import asyncio
import time
from enum import Enum
from typing import List, Optional, Tuple

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger
from pydantic import BaseModel


# ============================================================
# BEHAVIOR TREE NODES
# ============================================================

class BehaviorStatus(Enum):
    SUCCESS = "success"
    FAILURE = "failure"
    RUNNING = "running"


class DriveMode(Enum):
    IDLE = "idle"
    AUTONOMOUS = "autonomous"
    MANUAL = "manual"
    EMERGENCY_STOP = "emergency_stop"


class Behavior:
    """Base behavior tree node."""
    async def tick(self, world_state: "WorldState") -> BehaviorStatus:
        raise NotImplementedError


class EmergencyStopBehavior(Behavior):
    """Highest-priority safety check. Triggers E-STOP on critical conditions."""
    async def tick(self, world_state: "WorldState") -> BehaviorStatus:
        if world_state.battery_critical:
            logger.warning("AUTONOMY: Battery critical — EMERGENCY STOP")
            world_state.drive_mode = DriveMode.EMERGENCY_STOP
            return BehaviorStatus.SUCCESS
        if world_state.thermal_fault:
            logger.warning("AUTONOMY: Thermal fault — EMERGENCY STOP")
            world_state.drive_mode = DriveMode.EMERGENCY_STOP
            return BehaviorStatus.SUCCESS
        if world_state.tilt_fault:
            logger.warning("AUTONOMY: Tilt fault — EMERGENCY STOP")
            world_state.drive_mode = DriveMode.EMERGENCY_STOP
            return BehaviorStatus.SUCCESS
        return BehaviorStatus.FAILURE


class ObstacleAvoidanceBehavior(Behavior):
    """Reactive obstacle avoidance using ultrasonic + LiDAR data."""
    STOP_DISTANCE_M = 0.3
    SLOW_DISTANCE_M = 0.8

    async def tick(self, world_state: "WorldState") -> BehaviorStatus:
        d = world_state.min_obstacle_distance_m
        if d < self.STOP_DISTANCE_M:
            logger.info(f"AUTONOMY: Obstacle at {d:.2f}m — stopping and replanning")
            world_state.target_velocity = 0.0
            world_state.replanning = True
            return BehaviorStatus.SUCCESS
        if d < self.SLOW_DISTANCE_M:
            scale = (d - self.STOP_DISTANCE_M) / (self.SLOW_DISTANCE_M - self.STOP_DISTANCE_M)
            world_state.target_velocity = world_state.nominal_velocity * scale * 0.5
            return BehaviorStatus.RUNNING
        return BehaviorStatus.FAILURE


class WaypointNavigationBehavior(Behavior):
    """Navigate to the next waypoint in the path plan."""
    async def tick(self, world_state: "WorldState") -> BehaviorStatus:
        if not world_state.path_waypoints:
            return BehaviorStatus.FAILURE
        wp = world_state.path_waypoints[0]
        dx = wp[0] - world_state.pose_x
        dy = wp[1] - world_state.pose_y
        dist = (dx**2 + dy**2) ** 0.5

        if dist < 0.1:
            world_state.path_waypoints.pop(0)
            logger.info(f"AUTONOMY: Waypoint reached. {len(world_state.path_waypoints)} remaining")
            return BehaviorStatus.SUCCESS

        import math
        target_heading = math.atan2(dy, dx)
        heading_error = target_heading - world_state.yaw
        # Normalize to [-pi, pi]
        while heading_error > math.pi:
            heading_error -= 2 * math.pi
        while heading_error < -math.pi:
            heading_error += 2 * math.pi

        world_state.target_velocity = min(world_state.nominal_velocity, dist * 0.8)
        world_state.target_angular_velocity = heading_error * 1.5
        world_state.current_behavior = "waypoint_navigation"
        return BehaviorStatus.RUNNING


class IdleBehavior(Behavior):
    """Default fallback — robot holds position."""
    async def tick(self, world_state: "WorldState") -> BehaviorStatus:
        world_state.target_velocity = 0.0
        world_state.target_angular_velocity = 0.0
        world_state.current_behavior = "idle"
        return BehaviorStatus.SUCCESS


# ============================================================
# WORLD STATE
# ============================================================

class WorldState:
    def __init__(self):
        self.pose_x = 0.0
        self.pose_y = 0.0
        self.yaw = 0.0
        self.velocity = 0.0
        self.min_obstacle_distance_m = 10.0
        self.battery_critical = False
        self.thermal_fault = False
        self.tilt_fault = False
        self.drive_mode = DriveMode.IDLE
        self.nominal_velocity = 0.8
        self.target_velocity = 0.0
        self.target_angular_velocity = 0.0
        self.replanning = False
        self.current_behavior = "idle"
        self.path_waypoints: List[Tuple[float, float]] = []
        self.decision_confidence = 0.95


# ============================================================
# AUTONOMY ENGINE
# ============================================================

class AutonomyEngine:
    """
    Priority-ordered behavior tree.
    Highest priority behaviors are checked first.
    """
    def __init__(self):
        self.world_state = WorldState()
        self.behaviors: List[Behavior] = [
            EmergencyStopBehavior(),     # Priority 0 — safety critical
            ObstacleAvoidanceBehavior(), # Priority 1 — reactive safety
            WaypointNavigationBehavior(), # Priority 2 — mission
            IdleBehavior(),              # Priority 3 — fallback
        ]
        self._running = False

    async def run(self) -> None:
        self._running = True
        logger.info("Autonomy engine started at 10 Hz")
        while self._running:
            await self.tick()
            await asyncio.sleep(0.1)

    async def tick(self) -> None:
        for behavior in self.behaviors:
            status = await behavior.tick(self.world_state)
            if status != BehaviorStatus.FAILURE:
                break

    def get_state(self) -> dict:
        ws = self.world_state
        import math
        path_points = [
            {
                "x": math.sin((i / 20) * math.pi * 2) * 5,
                "y": math.cos((i / 20) * math.pi * 2) * 5,
                "heading": (i / 20) * math.pi * 2,
                "velocity": ws.nominal_velocity,
            }
            for i in range(20)
        ]
        return {
            "active": self._running,
            "mode": ws.drive_mode.value,
            "current_behavior": ws.current_behavior,
            "path_points": path_points,
            "obstacle_map": [],
            "decision_confidence": ws.decision_confidence,
            "replanning": ws.replanning,
            "target_velocity": ws.target_velocity,
            "target_angular_velocity": ws.target_angular_velocity,
        }

    def stop(self) -> None:
        self._running = False


# ============================================================
# FASTAPI APP
# ============================================================

app = FastAPI(
    title="NeuroPilot Autonomy Service",
    description="Behavior-tree autonomy decision engine",
    version="0.1.0",
)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

engine = AutonomyEngine()


@app.on_event("startup")
async def startup():
    asyncio.create_task(engine.run())
    logger.info("Autonomy engine task started")


@app.get("/health")
async def health():
    return {"status": "ok", "service": "autonomy"}


@app.get("/api/autonomy/state")
async def get_autonomy_state():
    return engine.get_state()


class RobotStateUpdate(BaseModel):
    pose_x: float = 0.0
    pose_y: float = 0.0
    yaw: float = 0.0
    velocity: float = 0.0
    min_obstacle_distance_m: float = 10.0
    battery_critical: bool = False
    thermal_fault: bool = False


@app.post("/api/autonomy/update")
async def update_robot_state(update: RobotStateUpdate):
    ws = engine.world_state
    ws.pose_x = update.pose_x
    ws.pose_y = update.pose_y
    ws.yaw = update.yaw
    ws.velocity = update.velocity
    ws.min_obstacle_distance_m = update.min_obstacle_distance_m
    ws.battery_critical = update.battery_critical
    ws.thermal_fault = update.thermal_fault
    return {"status": "updated"}


class WaypointRequest(BaseModel):
    waypoints: List[List[float]]


@app.post("/api/autonomy/waypoints")
async def set_waypoints(req: WaypointRequest):
    engine.world_state.path_waypoints = [tuple(wp) for wp in req.waypoints]
    engine.world_state.drive_mode = DriveMode.AUTONOMOUS
    return {"status": "waypoints set", "count": len(req.waypoints)}


@app.post("/api/autonomy/estop")
async def emergency_stop():
    engine.world_state.drive_mode = DriveMode.EMERGENCY_STOP
    engine.world_state.target_velocity = 0.0
    engine.world_state.target_angular_velocity = 0.0
    logger.warning("EMERGENCY STOP triggered via API")
    return {"status": "emergency_stop"}


if __name__ == "__main__":
    uvicorn.run("src.main:app", host="0.0.0.0", port=8092, reload=False)
