import type { RobotState, AIRuntimeMetrics, FusedState, AutonomyState, SystemHealth } from "@/types/telemetry";
import { useRobotStore } from "@/store/robotStore";

// ============================================================
// SIMULATION ENGINE
// Generates realistic simulated telemetry data so the
// desktop app can run fully without physical hardware.
// Used for development, demos, and offline testing.
// ============================================================

let simInterval: ReturnType<typeof setInterval> | null = null;
let simTime = 0;

function gaussian(mean: number, stddev: number): number {
  const u = 1 - Math.random();
  const v = Math.random();
  return mean + stddev * Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function generateRobotState(): RobotState {
  const t = simTime / 100;
  return {
    id: "neuropilot-sim-001",
    status: "online",
    driveMode: "autonomous",
    timestamp: Date.now(),
    uptime_seconds: simTime,
    pose: {
      x: Math.sin(t * 0.3) * 5,
      y: Math.cos(t * 0.2) * 5,
      z: 0,
      roll: gaussian(0, 0.02),
      pitch: gaussian(0, 0.03),
      yaw: (t * 0.5) % (2 * Math.PI),
      confidence: clamp(0.92 + gaussian(0, 0.02), 0.5, 1.0),
    },
    velocity: {
      linear_x: clamp(0.8 + gaussian(0, 0.05), -1.5, 1.5),
      linear_y: gaussian(0, 0.01),
      angular_z: gaussian(0, 0.05),
    },
    imu: {
      timestamp: Date.now(),
      accel_x: gaussian(0, 0.1),
      accel_y: gaussian(0, 0.1),
      accel_z: gaussian(9.81, 0.05),
      gyro_x: gaussian(0, 0.01),
      gyro_y: gaussian(0, 0.01),
      gyro_z: gaussian(0, 0.02),
      mag_x: gaussian(30, 0.5),
      mag_y: gaussian(5, 0.5),
      mag_z: gaussian(-50, 0.5),
      roll: gaussian(0, 0.02),
      pitch: gaussian(0, 0.03),
      yaw: (t * 0.5) % (2 * Math.PI),
      temperature: clamp(35 + gaussian(0, 0.5) + t * 0.001, 25, 85),
    },
    battery: {
      voltage: clamp(16.4 - simTime * 0.00001 + gaussian(0, 0.02), 12, 16.8),
      current: clamp(4.2 + gaussian(0, 0.3), 0, 20),
      percentage: clamp(95 - simTime * 0.002 + gaussian(0, 0.1), 0, 100),
      temperature: clamp(28 + gaussian(0, 0.5), 15, 60),
      status: "discharging",
      estimated_runtime_minutes: clamp(90 - simTime * 0.01, 0, 120),
      cell_voltages: [4.15, 4.12, 4.14, 4.13].map((v) => v + gaussian(0, 0.005)),
    },
    motors: [
      {
        id: 0,
        name: "front_left",
        enabled: true,
        target_velocity: 120 + gaussian(0, 2),
        actual_velocity: 118 + gaussian(0, 3),
        current_draw: clamp(1.8 + gaussian(0, 0.2), 0, 8),
        temperature: clamp(42 + gaussian(0, 1), 20, 80),
        encoder_ticks: simTime * 120 + Math.floor(gaussian(0, 2)),
        fault_code: 0,
      },
      {
        id: 1,
        name: "front_right",
        enabled: true,
        target_velocity: 120 + gaussian(0, 2),
        actual_velocity: 119 + gaussian(0, 3),
        current_draw: clamp(1.9 + gaussian(0, 0.2), 0, 8),
        temperature: clamp(43 + gaussian(0, 1), 20, 80),
        encoder_ticks: simTime * 121 + Math.floor(gaussian(0, 2)),
        fault_code: 0,
      },
      {
        id: 2,
        name: "rear_left",
        enabled: true,
        target_velocity: 120 + gaussian(0, 2),
        actual_velocity: 117 + gaussian(0, 3),
        current_draw: clamp(1.7 + gaussian(0, 0.2), 0, 8),
        temperature: clamp(41 + gaussian(0, 1), 20, 80),
        encoder_ticks: simTime * 119 + Math.floor(gaussian(0, 2)),
        fault_code: 0,
      },
      {
        id: 3,
        name: "rear_right",
        enabled: true,
        target_velocity: 120 + gaussian(0, 2),
        actual_velocity: 120 + gaussian(0, 3),
        current_draw: clamp(1.85 + gaussian(0, 0.2), 0, 8),
        temperature: clamp(44 + gaussian(0, 1), 20, 80),
        encoder_ticks: simTime * 120 + Math.floor(gaussian(0, 2)),
        fault_code: 0,
      },
    ],
    thermals: {
      cpu_temp: clamp(55 + gaussian(0, 1) + t * 0.01, 30, 95),
      gpu_temp: clamp(62 + gaussian(0, 1.5) + t * 0.02, 30, 95),
      motor_controller_temp: clamp(45 + gaussian(0, 0.8), 20, 75),
      ambient_temp: clamp(24 + gaussian(0, 0.2), 15, 40),
      throttling: false,
    },
    safety: {
      emergency_stop: false,
      obstacle_detected: Math.random() < 0.1,
      min_obstacle_distance_m: clamp(1.2 + gaussian(0, 0.3), 0.1, 10),
      tilt_fault: false,
      battery_critical: false,
      thermal_fault: false,
      watchdog_healthy: true,
    },
  };
}

function generateAIMetrics(): AIRuntimeMetrics {
  return {
    model_name: "neuropilot-detect-v2",
    device: "onnx_cpu",
    inference_fps: clamp(28 + gaussian(0, 1.5), 1, 60),
    inference_latency_ms: clamp(35 + gaussian(0, 3), 5, 200),
    model_load_time_ms: 1240,
    gpu_utilization: clamp(72 + gaussian(0, 5), 0, 100),
    memory_used_mb: clamp(1850 + gaussian(0, 20), 0, 4096),
    memory_total_mb: 4096,
    detections_per_frame: Math.max(0, Math.floor(gaussian(2.5, 1))),
    confidence_threshold: 0.65,
  };
}

function generateFusedState(): FusedState {
  const t = simTime / 100;
  return {
    timestamp: Date.now(),
    position: { x: Math.sin(t * 0.3) * 5, y: Math.cos(t * 0.2) * 5, z: 0 },
    orientation: { x: 0, y: 0, z: Math.sin(t * 0.25), w: Math.cos(t * 0.25) },
    velocity: { x: 0.8 + gaussian(0, 0.05), y: gaussian(0, 0.01), z: 0 },
    angular_velocity: { x: gaussian(0, 0.01), y: gaussian(0, 0.01), z: gaussian(0, 0.05) },
    covariance_matrix: Array(6).fill(null).map(() => Array(6).fill(0).map(() => gaussian(0, 0.001))),
    fusion_quality: clamp(0.94 + gaussian(0, 0.02), 0, 1),
    active_sensors: ["imu", "encoder", "camera", "lidar"],
  };
}

function generateAutonomyState(): AutonomyState {
  return {
    active: true,
    mode: "autonomous",
    current_behavior: "waypoint_navigation",
    path_points: Array.from({ length: 20 }, (_, i) => ({
      x: Math.sin((i / 20) * Math.PI * 2) * 5,
      y: Math.cos((i / 20) * Math.PI * 2) * 5,
      heading: (i / 20) * Math.PI * 2,
      velocity: 0.8,
    })),
    obstacle_map: Array.from({ length: 15 }, () => ({
      x: gaussian(0, 3),
      y: gaussian(0, 3),
      probability: Math.random(),
    })),
    decision_confidence: clamp(0.88 + gaussian(0, 0.03), 0, 1),
    replanning: false,
  };
}

function generateSystemHealth(): SystemHealth {
  return {
    overall: "healthy",
    components: [
      { name: "Telemetry Service", status: "healthy", latency_ms: Math.floor(gaussian(2, 0.5)), last_heartbeat: Date.now() },
      { name: "AI Runtime", status: "healthy", latency_ms: Math.floor(gaussian(35, 3)), last_heartbeat: Date.now() },
      { name: "Sensor Fusion", status: "healthy", latency_ms: Math.floor(gaussian(5, 1)), last_heartbeat: Date.now() },
      { name: "Autonomy Engine", status: "healthy", latency_ms: Math.floor(gaussian(8, 1)), last_heartbeat: Date.now() },
      { name: "Motor Controller", status: "healthy", latency_ms: Math.floor(gaussian(1, 0.2)), last_heartbeat: Date.now() },
      { name: "IMU Driver", status: "healthy", latency_ms: Math.floor(gaussian(1, 0.1)), last_heartbeat: Date.now() },
      { name: "Camera Driver", status: "healthy", latency_ms: Math.floor(gaussian(33, 2)), last_heartbeat: Date.now() },
    ],
    active_faults: [],
  };
}

export function startSimulation(): void {
  if (simInterval) return;

  const store = useRobotStore.getState();
  store.setConnected(true);
  store.setConnectionStatus("connected");
  store.setSimulationMode(true);

  simInterval = setInterval(() => {
    simTime++;
    const s = useRobotStore.getState();
    s.updateRobotState(generateRobotState());
    s.updateAIMetrics(generateAIMetrics());
    s.updateFusedState(generateFusedState());
    s.updateAutonomyState(generateAutonomyState());
    if (simTime % 5 === 0) {
      s.updateSystemHealth(generateSystemHealth());
    }
  }, 100);
}

export function stopSimulation(): void {
  if (simInterval) {
    clearInterval(simInterval);
    simInterval = null;
  }
  const store = useRobotStore.getState();
  store.setConnected(false);
  store.setConnectionStatus("disconnected");
  store.setSimulationMode(false);
}
