use serde::{Deserialize, Serialize};
use tracing::{info, warn};

/// Manages the connection to the NeuroPilot telemetry service.
/// Commands flow: UI → Tauri commands → RobotBridge → Telemetry WS → Robot
pub struct RobotBridge {
    pub telemetry_url: String,
    pub connected: bool,
}

impl RobotBridge {
    pub fn new() -> Self {
        Self {
            telemetry_url: std::env::var("TELEMETRY_WS_URL")
                .unwrap_or_else(|_| "ws://localhost:8081/ws/command".to_string()),
            connected: false,
        }
    }

    pub async fn send_command(&mut self, command: &str, payload: serde_json::Value) -> anyhow::Result<()> {
        info!("Dispatching command '{}' → telemetry bridge", command);
        // In production: maintain persistent WS connection and send
        // For now: log and return OK
        Ok(())
    }
}
