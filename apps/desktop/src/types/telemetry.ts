// Core telemetry types shared across all NeuroPilot services

export type RobotStatus = "online" | "offline" | "warning" | "error" | "idle" | "emergency_stop";
export type DriveMode = "autonomous" | "manual" | "semi_autonomous" | "emergency_stop" | "idle";
export type InferenceDevice = "cpu" | "cuda" | "tensorrt" | "onnx_cpu" | "onnx_cuda";

// ============================================================
// ROBOT STATE
// ============================================================
export interface RobotState {
  id: string;
  status: RobotStatus;
  driveMode: DriveMode;
  timestamp: number;
  uptime_seconds: number;
  pose: Pose;
  velocity: Velocity;
  imu: ImuData;
  battery: BatteryState;
  motors: MotorState[];
  thermals: ThermalState;
  safety: SafetyState;
}

export interface Pose {
  x: number;
  y: number;
  z: number;
  roll: number;
  pitch: number;
  yaw: number;
  confidence: number;
}

export interface Velocity {
  linear_x: number;
  linear_y: number;
  angular_z: number;
}

// ============================================================
// IMU
// ============================================================
export interface ImuData {
  timestamp: number;
  accel_x: number;
  accel_y: number;
  accel_z: number;
  gyro_x: number;
  gyro_y: number;
  gyro_z: number;
  mag_x: number;
  mag_y: number;
  mag_z: number;
  roll: number;
  pitch: number;
  yaw: number;
  temperature: number;
}

// ============================================================
// BATTERY
// ============================================================
export interface BatteryState {
  voltage: number;
  current: number;
  percentage: number;
  temperature: number;
  status: "charging" | "discharging" | "full" | "critical";
  estimated_runtime_minutes: number;
  cell_voltages: number[];
}

// ============================================================
// MOTORS
// ============================================================
export interface MotorState {
  id: number;
  name: string;
  enabled: boolean;
  target_velocity: number;
  actual_velocity: number;
  current_draw: number;
  temperature: number;
  encoder_ticks: number;
  fault_code: number;
}

// ============================================================
// THERMALS
// ============================================================
export interface ThermalState {
  cpu_temp: number;
  gpu_temp: number;
  motor_controller_temp: number;
  ambient_temp: number;
  throttling: boolean;
}

// ============================================================
// SAFETY
// ============================================================
export interface SafetyState {
  emergency_stop: boolean;
  obstacle_detected: boolean;
  min_obstacle_distance_m: number;
  tilt_fault: boolean;
  battery_critical: boolean;
  thermal_fault: boolean;
  watchdog_healthy: boolean;
}

// ============================================================
// SENSOR TELEMETRY
// ============================================================
export interface SensorFrame {
  timestamp: number;
  camera?: CameraFrame;
  lidar?: LidarScan;
  imu: ImuData;
  encoders: EncoderData[];
  ultrasonic: UltrasonicData[];
}

export interface CameraFrame {
  width: number;
  height: number;
  fps: number;
  latency_ms: number;
  detections: Detection[];
}

export interface Detection {
  id: string;
  class_name: string;
  confidence: number;
  bbox: BoundingBox;
  distance_m?: number;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LidarScan {
  timestamp: number;
  angle_min: number;
  angle_max: number;
  ranges: number[];
  intensities: number[];
  point_count: number;
}

export interface EncoderData {
  motor_id: number;
  ticks: number;
  velocity_rpm: number;
  distance_m: number;
}

export interface UltrasonicData {
  sensor_id: number;
  distance_m: number;
  valid: boolean;
}

// ============================================================
// AI RUNTIME
// ============================================================
export interface AIRuntimeMetrics {
  model_name: string;
  device: InferenceDevice;
  inference_fps: number;
  inference_latency_ms: number;
  model_load_time_ms: number;
  gpu_utilization: number;
  memory_used_mb: number;
  memory_total_mb: number;
  detections_per_frame: number;
  confidence_threshold: number;
}

export interface AIModelInfo {
  id: string;
  name: string;
  version: string;
  type: "detection" | "segmentation" | "depth" | "pose" | "prediction";
  device: InferenceDevice;
  input_shape: number[];
  output_shape: number[];
  loaded: boolean;
  fps: number;
}

// ============================================================
// SENSOR FUSION
// ============================================================
export interface FusedState {
  timestamp: number;
  position: Vec3;
  orientation: Quaternion;
  velocity: Vec3;
  angular_velocity: Vec3;
  covariance_matrix: number[][];
  fusion_quality: number;
  active_sensors: string[];
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Quaternion {
  x: number;
  y: number;
  z: number;
  w: number;
}

// ============================================================
// AUTONOMY
// ============================================================
export interface AutonomyState {
  active: boolean;
  mode: DriveMode;
  current_behavior: string;
  path_points: PathPoint[];
  obstacle_map: ObstacleCell[];
  decision_confidence: number;
  replanning: boolean;
}

export interface PathPoint {
  x: number;
  y: number;
  heading: number;
  velocity: number;
}

export interface ObstacleCell {
  x: number;
  y: number;
  probability: number;
}

// ============================================================
// DIAGNOSTICS
// ============================================================
export interface DiagnosticsEvent {
  id: string;
  timestamp: number;
  severity: "info" | "warning" | "error" | "critical";
  source: string;
  message: string;
  ai_explanation?: string;
  suggested_action?: string;
  metadata?: Record<string, unknown>;
}

export interface SystemHealth {
  overall: "healthy" | "degraded" | "critical";
  components: ComponentHealth[];
  active_faults: DiagnosticsEvent[];
}

export interface ComponentHealth {
  name: string;
  status: "healthy" | "degraded" | "fault" | "unknown";
  latency_ms?: number;
  last_heartbeat: number;
}

// ============================================================
// TELEMETRY STREAM (WebSocket messages)
// ============================================================
export type TelemetryMessage =
  | { type: "robot_state"; payload: RobotState }
  | { type: "sensor_frame"; payload: SensorFrame }
  | { type: "ai_metrics"; payload: AIRuntimeMetrics }
  | { type: "fused_state"; payload: FusedState }
  | { type: "autonomy_state"; payload: AutonomyState }
  | { type: "diagnostics"; payload: DiagnosticsEvent }
  | { type: "system_health"; payload: SystemHealth }
  | { type: "heartbeat"; payload: { timestamp: number } };

// ============================================================
// TIME SERIES DATA (for charts)
// ============================================================
export interface TimeSeriesPoint {
  t: number;
  v: number;
}

export interface TelemetryHistory {
  battery: TimeSeriesPoint[];
  cpu_temp: TimeSeriesPoint[];
  inference_fps: TimeSeriesPoint[];
  inference_latency: TimeSeriesPoint[];
  motor_current: TimeSeriesPoint[];
  linear_velocity: TimeSeriesPoint[];
  angular_velocity: TimeSeriesPoint[];
  fusion_quality: TimeSeriesPoint[];
}
