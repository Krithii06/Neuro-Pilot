import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import type {
  RobotState,
  AIRuntimeMetrics,
  FusedState,
  AutonomyState,
  DiagnosticsEvent,
  SystemHealth,
  TelemetryHistory,
  TimeSeriesPoint,
  AIModelInfo,
} from "@/types/telemetry";

const MAX_HISTORY_POINTS = 300;

function pushTimeSeries(arr: TimeSeriesPoint[], value: number, timestamp: number): TimeSeriesPoint[] {
  const next = [...arr, { t: timestamp, v: value }];
  return next.length > MAX_HISTORY_POINTS ? next.slice(-MAX_HISTORY_POINTS) : next;
}

// ============================================================
// STORE SHAPE
// ============================================================
interface RobotStore {
  // Connection
  connected: boolean;
  connectionStatus: "connecting" | "connected" | "disconnected" | "error";
  lastHeartbeat: number;

  // Live state
  robotState: RobotState | null;
  aiMetrics: AIRuntimeMetrics | null;
  fusedState: FusedState | null;
  autonomyState: AutonomyState | null;
  systemHealth: SystemHealth | null;
  diagnosticsLog: DiagnosticsEvent[];
  loadedModels: AIModelInfo[];

  // Historical data for charts
  history: TelemetryHistory;

  // UI state
  selectedView: "mission" | "ai" | "telemetry" | "digital-twin" | "diagnostics" | "simulation";
  simulationMode: boolean;
  sidebarOpen: boolean;

  // Actions
  setConnected: (connected: boolean) => void;
  setConnectionStatus: (status: RobotStore["connectionStatus"]) => void;
  setHeartbeat: (ts: number) => void;
  updateRobotState: (state: RobotState) => void;
  updateAIMetrics: (metrics: AIRuntimeMetrics) => void;
  updateFusedState: (state: FusedState) => void;
  updateAutonomyState: (state: AutonomyState) => void;
  updateSystemHealth: (health: SystemHealth) => void;
  addDiagnosticsEvent: (event: DiagnosticsEvent) => void;
  clearDiagnosticsLog: () => void;
  setLoadedModels: (models: AIModelInfo[]) => void;
  setSelectedView: (view: RobotStore["selectedView"]) => void;
  setSimulationMode: (enabled: boolean) => void;
  setSidebarOpen: (open: boolean) => void;
}

// ============================================================
// MOCK INITIAL STATE (used in simulation/demo mode)
// ============================================================
const initialHistory: TelemetryHistory = {
  battery: [],
  cpu_temp: [],
  inference_fps: [],
  inference_latency: [],
  motor_current: [],
  linear_velocity: [],
  angular_velocity: [],
  fusion_quality: [],
};

// ============================================================
// STORE IMPLEMENTATION
// ============================================================
export const useRobotStore = create<RobotStore>()(
  immer((set) => ({
    connected: false,
    connectionStatus: "disconnected",
    lastHeartbeat: 0,
    robotState: null,
    aiMetrics: null,
    fusedState: null,
    autonomyState: null,
    systemHealth: null,
    diagnosticsLog: [],
    loadedModels: [],
    history: initialHistory,
    selectedView: "mission",
    simulationMode: false,
    sidebarOpen: true,

    setConnected: (connected) =>
      set((s) => {
        s.connected = connected;
      }),

    setConnectionStatus: (status) =>
      set((s) => {
        s.connectionStatus = status;
      }),

    setHeartbeat: (ts) =>
      set((s) => {
        s.lastHeartbeat = ts;
      }),

    updateRobotState: (state) =>
      set((s) => {
        s.robotState = state;
        const ts = state.timestamp;
        s.history.battery = pushTimeSeries(s.history.battery, state.battery.percentage, ts);
        s.history.cpu_temp = pushTimeSeries(s.history.cpu_temp, state.thermals.cpu_temp, ts);
        s.history.motor_current = pushTimeSeries(
          s.history.motor_current,
          state.motors.reduce((sum, m) => sum + m.current_draw, 0),
          ts
        );
        s.history.linear_velocity = pushTimeSeries(s.history.linear_velocity, state.velocity.linear_x, ts);
        s.history.angular_velocity = pushTimeSeries(s.history.angular_velocity, state.velocity.angular_z, ts);
      }),

    updateAIMetrics: (metrics) =>
      set((s) => {
        s.aiMetrics = metrics;
        const ts = Date.now();
        s.history.inference_fps = pushTimeSeries(s.history.inference_fps, metrics.inference_fps, ts);
        s.history.inference_latency = pushTimeSeries(
          s.history.inference_latency,
          metrics.inference_latency_ms,
          ts
        );
      }),

    updateFusedState: (state) =>
      set((s) => {
        s.fusedState = state;
        s.history.fusion_quality = pushTimeSeries(
          s.history.fusion_quality,
          state.fusion_quality,
          state.timestamp
        );
      }),

    updateAutonomyState: (state) =>
      set((s) => {
        s.autonomyState = state;
      }),

    updateSystemHealth: (health) =>
      set((s) => {
        s.systemHealth = health;
      }),

    addDiagnosticsEvent: (event) =>
      set((s) => {
        s.diagnosticsLog.unshift(event);
        if (s.diagnosticsLog.length > 500) {
          s.diagnosticsLog = s.diagnosticsLog.slice(0, 500);
        }
      }),

    clearDiagnosticsLog: () =>
      set((s) => {
        s.diagnosticsLog = [];
      }),

    setLoadedModels: (models) =>
      set((s) => {
        s.loadedModels = models;
      }),

    setSelectedView: (view) =>
      set((s) => {
        s.selectedView = view;
      }),

    setSimulationMode: (enabled) =>
      set((s) => {
        s.simulationMode = enabled;
      }),

    setSidebarOpen: (open) =>
      set((s) => {
        s.sidebarOpen = open;
      }),
  }))
);
