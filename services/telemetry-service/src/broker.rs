use dashmap::DashMap;
use flume::{Receiver, Sender};
use serde_json::Value;
use std::sync::Arc;
use tracing::{debug, warn};
use uuid::Uuid;

pub type ClientId = Uuid;

/// Fan-out message broker.
/// All telemetry data passes through here before being sent to connected WS clients.
pub struct TelemetryBroker {
    clients: DashMap<ClientId, Sender<Arc<String>>>,
}

impl TelemetryBroker {
    pub fn new() -> Self {
        Self {
            clients: DashMap::new(),
        }
    }

    /// Register a new WS client. Returns the receiver for that client.
    pub fn subscribe(&self) -> (ClientId, Receiver<Arc<String>>) {
        let id = Uuid::new_v4();
        let (tx, rx) = flume::bounded(256);
        self.clients.insert(id, tx);
        debug!("Client {} subscribed. Total: {}", id, self.clients.len());
        (id, rx)
    }

    /// Remove a disconnected client.
    pub fn unsubscribe(&self, id: &ClientId) {
        self.clients.remove(id);
        debug!("Client {} unsubscribed. Total: {}", id, self.clients.len());
    }

    /// Broadcast a telemetry message to ALL connected clients.
    pub fn broadcast(&self, msg_type: &str, payload: &Value) {
        if self.clients.is_empty() {
            return;
        }

        let envelope = match serde_json::to_string(&serde_json::json!({
            "type": msg_type,
            "payload": payload
        })) {
            Ok(s) => Arc::new(s),
            Err(e) => {
                warn!("Failed to serialize broadcast: {}", e);
                return;
            }
        };

        let mut dead = Vec::new();
        for entry in self.clients.iter() {
            if let Err(_) = entry.value().try_send(envelope.clone()) {
                dead.push(*entry.key());
            }
        }
        for id in dead {
            self.clients.remove(&id);
        }
    }

    /// Send heartbeat to all clients.
    pub fn heartbeat(&self) {
        self.broadcast(
            "heartbeat",
            &serde_json::json!({ "timestamp": chrono::Utc::now().timestamp_millis() }),
        );
    }

    pub fn client_count(&self) -> usize {
        self.clients.len()
    }
}
