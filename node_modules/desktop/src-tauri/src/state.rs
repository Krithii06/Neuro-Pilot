use std::sync::Arc;
use tokio::sync::Mutex;
use crate::robot_bridge::RobotBridge;

pub struct AppState {
    pub robot_bridge: Arc<Mutex<RobotBridge>>,
}

impl AppState {
    pub fn new() -> Self {
        Self {
            robot_bridge: Arc::new(Mutex::new(RobotBridge::new())),
        }
    }
}
