use axum::extract::ws::{Message, WebSocket, WebSocketUpgrade};
use axum::extract::State;
use axum::response::IntoResponse;
use axum::Router;
use axum::routing::get;
use futures_util::{SinkExt, StreamExt};
use std::net::SocketAddr;
use std::sync::Arc;
use tokio::net::TcpListener;
use tracing::{info, warn};

use crate::AppState;

pub async fn ws_handler(
    ws: WebSocketUpgrade,
    State(state): State<Arc<AppState>>,
) -> impl IntoResponse {
    ws.on_upgrade(move |socket| handle_socket(socket, state))
}

async fn handle_socket(socket: WebSocket, state: Arc<AppState>) {
    let (id, rx) = state.broker.subscribe();
    info!("WS client {} connected", id);

    let (mut sender, mut receiver) = socket.split();

    // Task: forward broker messages → WS client
    let send_task = tokio::spawn(async move {
        while let Ok(msg) = rx.recv_async().await {
            if sender.send(Message::Text((*msg).clone())).await.is_err() {
                break;
            }
        }
    });

    // Task: receive commands from WS client → dispatch
    let broker_ref = state.broker.clone();
    let recv_task = tokio::spawn(async move {
        while let Some(Ok(msg)) = receiver.next().await {
            if let Message::Text(text) = msg {
                handle_client_message(&text, &broker_ref).await;
            }
        }
    });

    tokio::select! {
        _ = send_task => {}
        _ = recv_task => {}
    }

    state.broker.unsubscribe(&id);
    info!("WS client {} disconnected", id);
}

async fn handle_client_message(text: &str, _broker: &Arc<crate::broker::TelemetryBroker>) {
    if let Ok(v) = serde_json::from_str::<serde_json::Value>(text) {
        let msg_type = v.get("type").and_then(|t| t.as_str()).unwrap_or("unknown");
        match msg_type {
            "command" => {
                let command = v.get("command").and_then(|c| c.as_str()).unwrap_or("");
                tracing::info!("Robot command received: {}", command);
                // Forward to robot bridge / ROS2
            }
            "ping" => {}
            _ => warn!("Unknown message type: {}", msg_type),
        }
    }
}

pub async fn run_ws_server(addr: SocketAddr, state: Arc<AppState>) -> anyhow::Result<()> {
    // Heartbeat loop
    let broker_hb = state.broker.clone();
    tokio::spawn(async move {
        let mut interval = tokio::time::interval(tokio::time::Duration::from_secs(1));
        loop {
            interval.tick().await;
            broker_hb.heartbeat();
        }
    });

    let app = Router::new()
        .route("/ws/telemetry", get(ws_handler))
        .route("/ws/command", get(ws_handler))
        .with_state(state);

    let listener = TcpListener::bind(addr).await?;
    axum::serve(listener, app).await?;
    Ok(())
}
