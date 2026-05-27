import type { TelemetryMessage } from "@/types/telemetry";
import { useRobotStore } from "@/store/robotStore";

const RECONNECT_DELAY_MS = 2000;
const MAX_RECONNECT_ATTEMPTS = 10;
const HEARTBEAT_TIMEOUT_MS = 5000;

// ============================================================
// TELEMETRY WEBSOCKET CLIENT
// Handles real-time bidirectional communication with the
// NeuroPilot telemetry service (Rust backend).
// ============================================================
class TelemetryWebSocketClient {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private heartbeatTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private url: string;
  private destroyed = false;

  constructor(url: string) {
    this.url = url;
  }

  connect(): void {
    if (this.destroyed) return;
    const store = useRobotStore.getState();
    store.setConnectionStatus("connecting");

    try {
      this.ws = new WebSocket(this.url);
      this.ws.onopen = this.handleOpen.bind(this);
      this.ws.onmessage = this.handleMessage.bind(this);
      this.ws.onclose = this.handleClose.bind(this);
      this.ws.onerror = this.handleError.bind(this);
    } catch (err) {
      console.error("[WS] Connection failed:", err);
      this.scheduleReconnect();
    }
  }

  private handleOpen(): void {
    console.log("[WS] Connected to telemetry service");
    this.reconnectAttempts = 0;
    const store = useRobotStore.getState();
    store.setConnected(true);
    store.setConnectionStatus("connected");
    this.resetHeartbeatTimer();
  }

  private handleMessage(event: MessageEvent): void {
    try {
      const msg: TelemetryMessage = JSON.parse(event.data as string);
      this.dispatchMessage(msg);
      this.resetHeartbeatTimer();
    } catch (err) {
      console.error("[WS] Failed to parse message:", err);
    }
  }

  private dispatchMessage(msg: TelemetryMessage): void {
    const store = useRobotStore.getState();
    switch (msg.type) {
      case "robot_state":
        store.updateRobotState(msg.payload);
        break;
      case "ai_metrics":
        store.updateAIMetrics(msg.payload);
        break;
      case "fused_state":
        store.updateFusedState(msg.payload);
        break;
      case "autonomy_state":
        store.updateAutonomyState(msg.payload);
        break;
      case "system_health":
        store.updateSystemHealth(msg.payload);
        break;
      case "diagnostics":
        store.addDiagnosticsEvent(msg.payload);
        break;
      case "heartbeat":
        store.setHeartbeat(msg.payload.timestamp);
        break;
      default:
        break;
    }
  }

  private handleClose(event: CloseEvent): void {
    console.warn(`[WS] Disconnected: code=${event.code}`);
    const store = useRobotStore.getState();
    store.setConnected(false);
    store.setConnectionStatus("disconnected");
    this.clearHeartbeatTimer();
    if (!this.destroyed) {
      this.scheduleReconnect();
    }
  }

  private handleError(event: Event): void {
    console.error("[WS] Error:", event);
    const store = useRobotStore.getState();
    store.setConnectionStatus("error");
  }

  private resetHeartbeatTimer(): void {
    this.clearHeartbeatTimer();
    this.heartbeatTimer = setTimeout(() => {
      console.warn("[WS] Heartbeat timeout — connection may be stale");
      const store = useRobotStore.getState();
      store.setConnectionStatus("error");
      this.ws?.close();
    }, HEARTBEAT_TIMEOUT_MS);
  }

  private clearHeartbeatTimer(): void {
    if (this.heartbeatTimer) {
      clearTimeout(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      console.error("[WS] Max reconnect attempts reached");
      return;
    }
    const delay = Math.min(RECONNECT_DELAY_MS * Math.pow(1.5, this.reconnectAttempts), 30000);
    this.reconnectAttempts++;
    console.log(`[WS] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`);
    this.reconnectTimer = setTimeout(() => this.connect(), delay);
  }

  send(data: object): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  sendCommand(command: string, payload?: object): void {
    this.send({ type: "command", command, payload: payload ?? {} });
  }

  destroy(): void {
    this.destroyed = true;
    this.clearHeartbeatTimer();
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.ws?.close();
    this.ws = null;
  }
}

// Singleton instance
let client: TelemetryWebSocketClient | null = null;

export function getTelemetryClient(): TelemetryWebSocketClient {
  if (!client) {
    const wsUrl = import.meta.env.VITE_TELEMETRY_WS_URL ?? "ws://localhost:8081/ws/telemetry";
    client = new TelemetryWebSocketClient(wsUrl);
  }
  return client;
}

export function connectTelemetry(): void {
  getTelemetryClient().connect();
}

export function sendRobotCommand(command: string, payload?: object): void {
  getTelemetryClient().sendCommand(command, payload);
}
