use serde::{Deserialize, Serialize};
use tauri::State;
use crate::state::AppState;

#[derive(Debug, Serialize, Deserialize)]
pub struct PlatformInfo {
    pub os: String,
    pub arch: String,
    pub hostname: String,
    pub neuropilot_version: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct RobotCommand {
    pub command: String,
    pub payload: serde_json::Value,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ServiceStatus {
    pub name: String,
    pub url: String,
    pub healthy: bool,
    pub latency_ms: Option<u64>,
}

#[tauri::command]
pub fn get_platform_info() -> PlatformInfo {
    PlatformInfo {
        os: std::env::consts::OS.to_string(),
        arch: std::env::consts::ARCH.to_string(),
        hostname: hostname::get()
            .ok()
            .and_then(|h| h.into_string().ok())
            .unwrap_or_else(|| "unknown".to_string()),
        neuropilot_version: env!("CARGO_PKG_VERSION").to_string(),
    }
}

#[tauri::command]
pub async fn send_robot_command(
    command: String,
    payload: serde_json::Value,
    state: State<'_, AppState>,
) -> Result<String, String> {
    tracing::info!("Robot command: {} payload={}", command, payload);
    let _bridge = state.robot_bridge.lock().await;
    Ok(format!("Command '{}' dispatched", command))
}

#[tauri::command]
pub async fn load_ai_model(
    model_id: String,
    model_path: String,
    device: String,
) -> Result<String, String> {
    tracing::info!("Loading AI model: {} from {} on {}", model_id, model_path, device);
    let client = reqwest::Client::new();
    let ai_url = "http://localhost:8090/api/models/load";
    let payload = serde_json::json!({
        "model_id": model_id,
        "model_path": model_path,
        "device": device
    });
    match client.post(ai_url).json(&payload).send().await {
        Ok(resp) => {
            if resp.status().is_success() {
                Ok(format!("Model '{}' loaded on {}", model_id, device))
            } else {
                Err(format!("AI service returned error: {}", resp.status()))
            }
        }
        Err(e) => Err(format!("Failed to reach AI service: {}", e)),
    }
}

#[tauri::command]
pub async fn get_service_status() -> Vec<ServiceStatus> {
    let services = vec![
        ("Telemetry", "http://localhost:8080/health"),
        ("AI Runtime", "http://localhost:8090/health"),
        ("Sensor Fusion", "http://localhost:8091/health"),
        ("Autonomy", "http://localhost:8092/health"),
        ("Diagnostics", "http://localhost:8093/health"),
    ];

    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_millis(500))
        .build()
        .unwrap();

    let mut results = Vec::new();
    for (name, url) in services {
        let start = std::time::Instant::now();
        let (healthy, latency) = match client.get(url).send().await {
            Ok(r) => (r.status().is_success(), Some(start.elapsed().as_millis() as u64)),
            Err(_) => (false, None),
        };
        results.push(ServiceStatus {
            name: name.to_string(),
            url: url.to_string(),
            healthy,
            latency_ms: latency,
        });
    }
    results
}

#[tauri::command]
pub async fn save_telemetry_snapshot(
    data: serde_json::Value,
    app_handle: tauri::AppHandle,
) -> Result<String, String> {
    let data_dir = app_handle
        .path_resolver()
        .app_data_dir()
        .ok_or("No app data dir")?;

    std::fs::create_dir_all(&data_dir).map_err(|e| e.to_string())?;

    let filename = format!(
        "telemetry_{}.json",
        chrono::Utc::now().format("%Y%m%d_%H%M%S")
    );
    let path = data_dir.join(&filename);
    std::fs::write(&path, serde_json::to_string_pretty(&data).map_err(|e| e.to_string())?)
        .map_err(|e| e.to_string())?;

    Ok(path.to_string_lossy().to_string())
}

#[tauri::command]
pub fn open_log_directory(app_handle: tauri::AppHandle) -> Result<(), String> {
    if let Some(log_dir) = app_handle.path_resolver().app_log_dir() {
        std::fs::create_dir_all(&log_dir).ok();
        open::that(log_dir).map_err(|e| e.to_string())?;
    }
    Ok(())
}
