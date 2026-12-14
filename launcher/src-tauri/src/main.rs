//! The SixM launcher's window. Everything it does is in `sixm-launcher-core`;
//! this file only passes the page's requests to it and its events back.

// No console window behind the launcher in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::sync::Arc;
use std::{fs, io, path::Path};

use sixm_launcher_core::browser::{Details, Listing};
use sixm_launcher_core::runtime::RuntimeSettings;
use sixm_launcher_core::{Effect, Event, Launcher, RuntimeSummary, SessionState, Settings};
use tauri::{AppHandle, Emitter, Manager, State};

/// The name the page listens on for log lines and connection changes.
const EVENT: &str = "sixm-event";

fn copy_directory_contents(source: &Path, destination: &Path) -> io::Result<()> {
    if !source.is_dir() {
        return Ok(());
    }
    if destination.is_dir() && fs::read_dir(destination)?.next().is_some() {
        return Ok(());
    }
    fs::create_dir_all(destination)?;
    for entry in fs::read_dir(source)? {
        let entry = entry?;
        let source_path = entry.path();
        let destination_path = destination.join(entry.file_name());
        let kind = entry.file_type()?;
        if kind.is_dir() {
            copy_directory_contents(&source_path, &destination_path)?;
        } else if kind.is_file() && !destination_path.exists() {
            fs::copy(source_path, destination_path)?;
        }
    }
    Ok(())
}

fn migrate_file_if_missing(source: &Path, destination: &Path) -> io::Result<()> {
    if source.is_file() && !destination.exists() {
        if let Some(parent) = destination.parent() {
            fs::create_dir_all(parent)?;
        }
        fs::copy(source, destination)?;
    }
    Ok(())
}

struct App(Launcher);

#[tauri::command]
fn version() -> &'static str {
    env!("CARGO_PKG_VERSION")
}

#[tauri::command]
fn get_settings(app: State<'_, App>) -> Settings {
    app.0.settings()
}

#[tauri::command]
fn save_settings(app: State<'_, App>, player_name: String, masters: Vec<String>) -> Settings {
    app.0.save_settings(&player_name, masters)
}

#[tauri::command]
fn set_favorite(app: State<'_, App>, address: String, favorite: bool) -> Result<bool, String> {
    app.0.set_favorite(&address, favorite)
}

#[tauri::command]
fn clear_history(app: State<'_, App>) {
    app.0.forget_history();
}

#[tauri::command]
fn get_state(app: State<'_, App>) -> SessionState {
    app.0.state()
}

#[tauri::command]
fn connect(
    app: State<'_, App>,
    address: String,
    secure: bool,
    password: String,
    room: String,
    room_password: String,
    account_name: Option<String>,
    account_password: Option<String>,
    account_register: bool,
) -> Result<(), String> {
    app.0.connect_to_room_account(&address, secure, &password, &room, &room_password, account_name.as_deref(), account_password.as_deref(), account_register)
}

#[tauri::command]
fn disconnect(app: State<'_, App>) {
    app.0.disconnect();
}

#[tauri::command]
fn room_action(app: State<'_, App>, action: sixm_launcher_core::RoomAction) {
    app.0.room_action(action);
}

#[tauri::command]
fn party_action(app: State<'_, App>, action: sixm_launcher_core::PartyAction) {
    app.0.party_action(action);
}

#[tauri::command]
fn friend_action(app: State<'_, App>, action: sixm_launcher_core::FriendAction) { app.0.friend_action(action); }

#[tauri::command]
fn launch_room(app: State<'_, App>, address: String, secure: bool, password: String, room: String, room_password: String) -> Result<String, String> {
    app.0.launch_room(&address, secure, &password, &room, &room_password)
}

#[tauri::command]
async fn refresh(app: State<'_, App>) -> Result<Listing, String> {
    Ok(app.0.refresh().await)
}

#[tauri::command]
async fn details(app: State<'_, App>, address: String, secure: bool) -> Result<Details, String> {
    app.0.details(&address, secure).await
}

#[tauri::command]
async fn pings(
    app: State<'_, App>,
    servers: Vec<(String, bool)>,
) -> Result<Vec<Option<u32>>, String> {
    // The page asks for the rows it shows; a runaway request is cut, not served.
    let servers: Vec<_> = servers.into_iter().take(64).collect();
    Ok(app.0.pings(&servers).await)
}

#[tauri::command]
async fn exec(app: State<'_, App>, line: String) -> Result<Effect, String> {
    Ok(app.0.exec(&line).await)
}

/// What is chosen about the optional game runtime, and what was found on disk.
#[tauri::command]
fn get_runtime(app: State<'_, App>) -> RuntimeSummary {
    app.0.runtime_summary()
}

#[tauri::command]
fn save_runtime(app: State<'_, App>, settings: RuntimeSettings) -> Result<RuntimeSummary, String> {
    app.0.save_runtime(settings)
}

#[tauri::command]
fn get_local_server(app: State<'_, App>) -> sixm_launcher_core::ServerSnapshot {
    app.0.local_server()
}

#[tauri::command]
fn save_local_server(
    app: State<'_, App>,
    settings: sixm_launcher_core::settings::LocalServerSettings,
) -> Result<Settings, String> {
    app.0.save_local_server(settings)
}

#[tauri::command]
async fn start_local_server(
    app: State<'_, App>,
) -> Result<sixm_launcher_core::ServerSnapshot, String> {
    let launcher = app.0.clone();
    tauri::async_runtime::spawn_blocking(move || launcher.start_local_server())
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn stop_local_server(
    app: State<'_, App>,
) -> Result<sixm_launcher_core::ServerSnapshot, String> {
    let launcher = app.0.clone();
    tauri::async_runtime::spawn_blocking(move || launcher.stop_local_server())
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn local_server_command(
    app: State<'_, App>,
    line: String,
) -> Result<sixm_launcher_core::ServerSnapshot, String> {
    app.0.local_server_command(&line)
}

#[tauri::command]
fn local_server_addresses() -> Vec<String> {
    sixm_launcher_core::server_host::local_ip_addresses()
}

#[tauri::command]
fn get_game_settings(
    app: State<'_, App>,
    language: String,
) -> Result<sixm_launcher_core::game_config::Document, String> {
    app.0.game_settings(&language)
}

#[tauri::command]
fn save_game_settings(
    app: State<'_, App>,
    language: String,
    original: String,
    text: String,
) -> Result<sixm_launcher_core::game_config::Document, String> {
    app.0.save_game_settings(&language, &original, &text)
}

#[tauri::command]
fn quit(handle: AppHandle) {
    handle.exit(0);
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let executable_dir = std::env::current_exe()
                .map_err(|e| format!("could not locate launcher executable: {e}"))?
                .parent()
                .map(Path::to_path_buf)
                .ok_or_else(|| "launcher executable has no parent directory".to_string())?;
            let data_dir = executable_dir.join("launcher-data");
            let config_dir = data_dir.join("config");
            let logs_dir = data_dir.join("logs");
            let server_dir = data_dir.join("server");
            let webview_dir = data_dir.join("webview");
            for directory in [&config_dir, &logs_dir, &server_dir, &webview_dir] {
                fs::create_dir_all(directory)
                    .map_err(|e| format!("could not create {}: {e}", directory.display()))?;
            }

            // Preserve settings and hosted server state from the previous Tauri locations.
            if let Ok(old_config_dir) = app.path().app_config_dir() {
                migrate_file_if_missing(
                    &old_config_dir.join("settings.json"),
                    &config_dir.join("settings.json"),
                )
                .map_err(|e| format!("could not migrate launcher settings: {e}"))?;
                copy_directory_contents(&old_config_dir.join("logs"), &logs_dir)
                    .map_err(|e| format!("could not migrate launcher logs: {e}"))?;
                copy_directory_contents(&old_config_dir.join("local-server"), &server_dir)
                    .map_err(|e| format!("could not migrate local server data: {e}"))?;
            }
            if let Ok(old_local_data_dir) = app.path().app_local_data_dir() {
                copy_directory_contents(&old_local_data_dir, &webview_dir)
                    .map_err(|e| format!("could not migrate WebView data: {e}"))?;
            }

            let window_config = app
                .config()
                .app
                .windows
                .iter()
                .find(|window| window.label == "main")
                .ok_or_else(|| "main launcher window is not configured".to_string())?;
            tauri::WebviewWindowBuilder::from_config(app.handle(), window_config)?
                .data_directory(webview_dir)
                .build()?;

            let settings = config_dir.join("settings.json");
            let handle = app.handle().clone();
            let launcher = Launcher::new_with_paths(
                settings,
                logs_dir,
                server_dir,
                Arc::new(move |event: Event| {
                    // A window that is closing has nobody to tell.
                    let _ = handle.emit(EVENT, event);
                }),
            );
            app.manage(App(launcher));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            version,
            get_settings,
            save_settings,
            set_favorite,
            clear_history,
            get_state,
            connect,
            disconnect,
            room_action,
            party_action,
            friend_action,
            launch_room,
            refresh,
            details,
            pings,
            exec,
            get_runtime,
            save_runtime,
            get_local_server,
            save_local_server,
            start_local_server,
            stop_local_server,
            local_server_command,
            local_server_addresses,
            get_game_settings,
            save_game_settings,
            quit,
        ])
        .build(tauri::generate_context!())
        .expect("the SixM launcher could not start")
        .run(|handle, event| {
            if matches!(event, tauri::RunEvent::ExitRequested { .. }) {
                if let Some(app) = handle.try_state::<App>() {
                    app.0.shutdown();
                }
            }
        });
}
