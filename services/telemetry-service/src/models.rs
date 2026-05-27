use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", content = "payload", rename_all = "snake_case")]
pub enum TelemetryMessage {
    RobotState(serde_json::Value),
    AiMetrics(serde_json::Value),
    FusedState(serde_json::Value),
    AutonomyState(serde_json::Value),
    SystemHealth(serde_json::Value),
    Diagnostics(serde_json::Value),
    Heartbeat { timestamp: i64 },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RobotCommand {
    pub command: String,
    pub payload: serde_json::Value,
}
