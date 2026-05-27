// NeuroPilot Telemetry Service
// High-performance WebSocket streaming engine for real-time robot telemetry.
// Bridges the robot runtime (ROS2/embedded) to the desktop mission control.

mod broker;
mod handlers;
mod metrics_server;
mod models;
mod robot_bridge;
mod router;

use axum::Router;
use std::net::SocketAddr;
use std::sync::Arc;
use tower_http::cors::{Any, CorsLayer};
use tower_http::trace::TraceLayer;
use tracing::{info, warn};
use tracing_subscriber::{EnvFilter, fmt};
use broker::TelemetryBroker;

pub struct AppState {
    pub broker: Arc<TelemetryBroker>,
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    fmt()
        .with_env_filter(
            EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| EnvFilter::new("info,neuropilot_telemetry=debug")),
        )
        .json()
        .init();

    info!("NeuroPilot Telemetry Service starting...");

    let broker = Arc::new(TelemetryBroker::new());
    let state = Arc::new(AppState { broker: broker.clone() });

    // Start the robot bridge (reads from ROS2/MQTT/serial)
    let bridge_broker = broker.clone();
    tokio::spawn(async move {
        robot_bridge::run_bridge(bridge_broker).await;
    });

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    let app = Router::new()
        .merge(router::build_router(state.clone()))
        .layer(cors)
        .layer(TraceLayer::new_for_http());

    let http_addr: SocketAddr = "0.0.0.0:8080".parse()?;
    let ws_addr: SocketAddr = "0.0.0.0:8081".parse()?;

    info!("HTTP API listening on {}", http_addr);
    info!("WebSocket telemetry on {}", ws_addr);

    // Run HTTP API and WS servers concurrently
    tokio::select! {
        res = axum::Server::bind(&http_addr).serve(app.into_make_service()) => {
            warn!("HTTP server stopped: {:?}", res);
        }
        res = handlers::ws::run_ws_server(ws_addr, state) => {
            warn!("WS server stopped: {:?}", res);
        }
    }

    Ok(())
}
