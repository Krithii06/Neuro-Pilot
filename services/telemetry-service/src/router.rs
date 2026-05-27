use axum::{Router, routing::get, Json};
use std::sync::Arc;
use crate::AppState;
use crate::handlers::ws::ws_handler;

pub fn build_router(state: Arc<AppState>) -> Router {
    Router::new()
        .route("/health", get(health_handler))
        .route("/api/status", get(status_handler))
        .route("/ws/telemetry", get(ws_handler))
        .with_state(state)
}

async fn health_handler() -> Json<serde_json::Value> {
    Json(serde_json::json!({ "status": "ok", "service": "telemetry" }))
}

async fn status_handler(
    axum::extract::State(state): axum::extract::State<Arc<AppState>>,
) -> Json<serde_json::Value> {
    Json(serde_json::json!({
        "service": "neuropilot-telemetry",
        "version": env!("CARGO_PKG_VERSION"),
        "connected_clients": state.broker.client_count()
    }))
}
