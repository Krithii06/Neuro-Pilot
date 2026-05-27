// NeuroPilot Desktop — Tauri Rust Backend
// Handles native OS integration, robot command dispatch,
// and bridging between the React UI and backend services.

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;
mod robot_bridge;
mod state;

use tauri::{Manager, SystemTray, SystemTrayMenu, SystemTrayMenuItem, CustomMenuItem};
use tracing::info;
use tracing_subscriber::{EnvFilter, fmt};

fn main() {
    fmt()
        .with_env_filter(EnvFilter::from_default_env().add_directive("neuropilot=debug".parse().unwrap()))
        .init();

    info!("NeuroPilot Desktop starting...");

    let tray_menu = SystemTrayMenu::new()
        .add_item(CustomMenuItem::new("show".to_string(), "Show Mission Control"))
        .add_native_item(SystemTrayMenuItem::Separator)
        .add_item(CustomMenuItem::new("quit".to_string(), "Quit NeuroPilot"));

    let system_tray = SystemTray::new().with_menu(tray_menu);

    tauri::Builder::default()
        .system_tray(system_tray)
        .on_system_tray_event(|app, event| {
            if let tauri::SystemTrayEvent::MenuItemClick { id, .. } = event {
                match id.as_str() {
                    "show" => {
                        if let Some(window) = app.get_window("main") {
                            window.show().unwrap();
                            window.set_focus().unwrap();
                        }
                    }
                    "quit" => std::process::exit(0),
                    _ => {}
                }
            }
        })
        .manage(state::AppState::new())
        .invoke_handler(tauri::generate_handler![
            commands::get_platform_info,
            commands::send_robot_command,
            commands::load_ai_model,
            commands::get_service_status,
            commands::save_telemetry_snapshot,
            commands::open_log_directory,
        ])
        .setup(|app| {
            info!("App setup complete");
            let _app_handle = app.handle();
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
