//! An in-process dedicated server owned by the launcher.
//!
//! The server runs on its own current-thread Tokio runtime because its Lua
//! resources and client sessions are deliberately single-threaded.

use std::net::{IpAddr, Ipv4Addr};
use std::path::PathBuf;
use std::process::Command;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use crate::session::{Event, Level, Sink};
use sixm_client::{Client, ClientListener, ClientOptions};
use sixm_server::app::{App, AppOptions};
use sixm_server::logger::{Logger, Stream};
use tokio::sync::mpsc;

#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ServerSnapshot {
    pub running: bool,
    pub bind_address: String,
    pub port: u16,
    pub addresses: Vec<String>,
    pub client_address: String,
    pub web_addresses: Vec<String>,
    pub players: usize,
    pub tick: u64,
    pub resources: Vec<String>,
    pub bots: usize,
    pub uptime_seconds: u64,
    pub data_dir: String,
}

impl Default for ServerSnapshot {
    fn default() -> Self {
        Self {
            running: false,
            bind_address: "0.0.0.0".into(),
            port: 30120,
            addresses: Vec::new(),
            client_address: "127.0.0.1:30120".into(),
            web_addresses: Vec::new(),
            players: 0,
            tick: 0,
            resources: Vec::new(),
            bots: 0,
            uptime_seconds: 0,
            data_dir: String::new(),
        }
    }
}

enum Request {
    Command(String),
    Stop,
}

pub struct Host {
    tx: mpsc::UnboundedSender<Request>,
    state: Arc<Mutex<ServerSnapshot>>,
    thread: Option<std::thread::JoinHandle<()>>,
}

impl Host {
    pub fn start(data_dir: PathBuf, port: u16, name: &str, sink: Sink) -> Result<Self, String> {
        Self::start_with_address(data_dir, "0.0.0.0", port, name, sink)
    }

    pub fn start_with_address(
        data_dir: PathBuf,
        bind_address: &str,
        port: u16,
        name: &str,
        sink: Sink,
    ) -> Result<Self, String> {
        Self::start_with_address_and_password(data_dir, bind_address, port, name, "", sink)
    }

    pub fn start_with_address_and_password(
        data_dir: PathBuf,
        bind_address: &str,
        port: u16,
        name: &str,
        password: &str,
        sink: Sink,
    ) -> Result<Self, String> {
        let bind_address = bind_address.trim().to_owned();
        if password.len() > 128 || password.chars().any(char::is_control) {
            return Err(
                "Local server password must be at most 128 bytes and contain no control characters"
                    .into(),
            );
        }
        let ip = bind_address
            .parse::<IpAddr>()
            .map_err(|_| format!("Invalid local server bind address: {bind_address}"))?;
        let resources = data_dir.join("resources");
        std::fs::create_dir_all(resources.join("chat")).map_err(|e| e.to_string())?;
        write_default(
            &resources.join("chat/manifest.lua"),
            include_str!("../../../resources/[core]/chat/manifest.lua"),
        )?;
        write_default(
            &resources.join("chat/server.lua"),
            include_str!("../../../resources/[core]/chat/server.lua"),
        )?;
        write_default(
            &resources.join("chat/client.lua"),
            include_str!("../../../resources/[core]/chat/client.lua"),
        )?;
        std::fs::create_dir_all(resources.join("[core]/vehicle_sync"))
            .map_err(|e| e.to_string())?;
        write_default(
            &resources.join("[core]/vehicle_sync/manifest.lua"),
            include_str!("../../../resources/[core]/vehicle_sync/manifest.lua"),
        )?;
        write_default(
            &resources.join("[core]/vehicle_sync/server.lua"),
            include_str!("../../../resources/[core]/vehicle_sync/server.lua"),
        )?;
        let cfg = data_dir.join("server.cfg");
        update_server_cfg_with_address(&cfg, name, &bind_address, port, password)?;
        let (tx, rx) = mpsc::unbounded_channel();
        let state = Arc::new(Mutex::new(ServerSnapshot {
            bind_address: bind_address.clone(),
            port,
            client_address: format_socket_address(
                if ip.is_unspecified() {
                    "127.0.0.1"
                } else {
                    &bind_address
                },
                port,
            ),
            data_dir: data_dir.display().to_string(),
            ..ServerSnapshot::default()
        }));
        let thread_state = state.clone();
        let (ready_tx, ready_rx) = std::sync::mpsc::sync_channel(1);
        let thread = std::thread::Builder::new()
            .name("sixm-local-server".into())
            .spawn(move || {
                run(
                    data_dir,
                    cfg,
                    bind_address,
                    port,
                    sink,
                    thread_state,
                    rx,
                    ready_tx,
                )
            })
            .map_err(|e| e.to_string())?;
        match ready_rx.recv_timeout(Duration::from_secs(15)) {
            Ok(Ok(())) => {}
            Ok(Err(error)) => {
                let _ = thread.join();
                return Err(error);
            }
            Err(error) => {
                let _ = tx.send(Request::Stop);
                return Err(format!("Local server startup timed out: {error}"));
            }
        }
        Ok(Self {
            tx,
            state,
            thread: Some(thread),
        })
    }

    pub fn snapshot(&self) -> ServerSnapshot {
        self.state.lock().unwrap_or_else(|e| e.into_inner()).clone()
    }

    pub fn command(&self, line: &str) -> Result<(), String> {
        self.tx
            .send(Request::Command(line.trim().to_owned()))
            .map_err(|_| "Local server has stopped".to_string())
    }

    pub fn stop(&mut self) {
        let _ = self.tx.send(Request::Stop);
        if let Some(thread) = self.thread.take() {
            let _ = thread.join();
        }
    }
}

fn write_default(path: &std::path::Path, content: &str) -> Result<(), String> {
    if !path.exists() {
        std::fs::write(path, content).map_err(|e| e.to_string())?;
    }
    Ok(())
}

const MANAGED_BEGIN: &str = "# SIXM MANAGED SETTINGS BEGIN";
const MANAGED_END: &str = "# SIXM MANAGED SETTINGS END";

fn update_server_cfg_with_address(
    path: &std::path::Path,
    name: &str,
    bind_address: &str,
    port: u16,
    password: &str,
) -> Result<(), String> {
    let existing = match std::fs::read_to_string(path) {
        Ok(text) => text,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => {
            "# SixM local server\nsv_maxclients 32\nsv_tickrate 20\nensure chat\nensure vehicle_sync\n".into()
        }
        Err(error) => return Err(error.to_string()),
    };
    let mut kept = Vec::new();
    let mut managed = false;
    for line in existing.lines() {
        if line.trim() == MANAGED_BEGIN {
            managed = true;
            continue;
        }
        if line.trim() == MANAGED_END {
            managed = false;
            continue;
        }
        if !managed {
            kept.push(line.to_owned());
        }
    }
    while kept.last().is_some_and(|line| line.trim().is_empty()) {
        kept.pop();
    }
    let safe_name = name
        .chars()
        .filter(|c| !c.is_control() && *c != '"' && *c != '\\')
        .take(48)
        .collect::<String>();
    kept.extend([
        MANAGED_BEGIN.to_string(),
        format!("sv_hostname \"{safe_name}\""),
        format!("sv_port {port}"),
        format!(
            "endpoint_add_tcp \"{}\"",
            format_socket_address(bind_address, port)
        ),
        format!(
            "endpoint_add_udp \"{}\"",
            format_socket_address(bind_address, port)
        ),
    ]);
    if !password.is_empty() {
        let quoted = password.replace('\\', "\\\\").replace('"', "\\\"");
        kept.push(format!("sv_password \"{quoted}\""));
    }
    kept.push(MANAGED_END.into());
    let mut text = kept.join("\n");
    text.push('\n');
    let temporary = path.with_extension("cfg.tmp");
    std::fs::write(&temporary, text).map_err(|e| e.to_string())?;
    crate::atomic::replace(&temporary, path).map_err(|e| e.to_string())
}

impl Drop for Host {
    fn drop(&mut self) {
        self.stop();
    }
}

fn run(
    data_dir: PathBuf,
    cfg: PathBuf,
    bind_address: String,
    port: u16,
    sink: Sink,
    state: Arc<Mutex<ServerSnapshot>>,
    mut rx: mpsc::UnboundedReceiver<Request>,
    ready: std::sync::mpsc::SyncSender<Result<(), String>>,
) {
    let logger_sink = sink.clone();
    let logger = Logger::to_sink("server", false, move |stream: Stream, line: &str| {
        let level = match stream {
            Stream::Stdout => Level::Info,
            Stream::Stderr => Level::Warn,
        };
        let text = format!("[server] {}", line.trim_end());
        if !text.is_empty() {
            logger_sink(Event::Log { level, text });
        }
    });
    let runtime = match tokio::runtime::Builder::new_current_thread()
        .enable_all()
        .build()
    {
        Ok(rt) => rt,
        Err(e) => {
            let message = format!("Could not create server runtime: {e}");
            let _ = ready.send(Err(message.clone()));
            sink(Event::Log {
                level: Level::Error,
                text: message,
            });
            return;
        }
    };
    let local = tokio::task::LocalSet::new();
    local.block_on(&runtime, async move {
        let app = match App::start(AppOptions { config_path: Some(cfg), resources_dir: data_dir.join("resources"), port: Some(port), logger }).await {
            Ok(app) => app,
            Err(e) => { let message = format!("Could not start local server: {e}"); let _ = ready.send(Err(message.clone())); sink(Event::Log { level: Level::Error, text: message }); return; }
        };
        let started = Instant::now();
        let mut quit = app.quit_requested();
        let mut bots: Vec<Client> = Vec::new();
        let mut timer = tokio::time::interval(Duration::from_millis(500));
        {
            let mut snapshot = state.lock().unwrap_or_else(|e| e.into_inner());
            snapshot.running = true;
            snapshot.port = app.server.port();
            snapshot.addresses = published_addresses(&bind_address, app.server.port());
            snapshot.web_addresses = snapshot.addresses.iter().map(|address| format!("http://{address}/")).collect();
            snapshot.client_address = format_socket_address(if bind_address.parse::<IpAddr>().is_ok_and(|ip| ip.is_unspecified()) { "127.0.0.1" } else { &bind_address }, app.server.port());
        }
        let _ = ready.send(Ok(()));
        sink(Event::Log { level: Level::Info, text: format!("[server] Local server started on {}; type `help` for GM commands", format_socket_address(&bind_address, app.server.port())) });
        loop {
            tokio::select! {
                _ = &mut quit => break,
                request = rx.recv() => match request {
                    Some(Request::Command(line)) => {
                        if let Err(error) = gm_command(&app, &mut bots, &line, &sink).await {
                            sink(Event::Log { level: Level::Warn, text: format!("[GM] {error}") });
                        }
                    }
                    Some(Request::Stop) | None => break,
                },
                _ = timer.tick() => {
                    let mut snapshot = state.lock().unwrap_or_else(|e| e.into_inner());
                    snapshot.running = app.server.is_running();
                    snapshot.port = app.server.port();
                    snapshot.addresses = published_addresses(&bind_address, app.server.port());
                    snapshot.web_addresses = snapshot.addresses.iter().map(|address| format!("http://{address}/")).collect();
                    snapshot.players = app.server.player_count();
                    snapshot.tick = app.server.tick();
                    snapshot.resources = app.resources.running();
                    snapshot.bots = bots.iter().filter(|bot| bot.is_connected()).count();
                    snapshot.uptime_seconds = started.elapsed().as_secs();
                }
            }
        }
        for bot in &bots { bot.disconnect("GM test clients stopped."); }
        app.stop("The local server was stopped.").await;
        state.lock().unwrap_or_else(|e| e.into_inner()).running = false;
        sink(Event::Log { level: Level::Info, text: "[server] Local server stopped.".into() });
    });
}

fn format_socket_address(host: &str, port: u16) -> String {
    if host.contains(':') && !host.starts_with('[') {
        format!("[{host}]:{port}")
    } else {
        format!("{host}:{port}")
    }
}

fn published_addresses(bind_address: &str, port: u16) -> Vec<String> {
    let ip = bind_address.parse::<IpAddr>().ok();
    let hosts: Vec<String> = match ip {
        Some(ip) if !ip.is_unspecified() => vec![ip.to_string()],
        Some(ip) if ip.is_unspecified() => local_ip_addresses()
            .into_iter()
            .filter(|host| {
                host.parse::<IpAddr>().is_ok_and(|address| {
                    address.is_ipv6() == ip.is_ipv6() && !address.is_unspecified()
                })
            })
            .collect(),
        _ => local_ip_addresses()
            .into_iter()
            .filter(|host| host != "0.0.0.0" && host != "::")
            .collect(),
    };
    hosts
        .into_iter()
        .map(|host| format_socket_address(&host, port))
        .collect()
}

/// Addresses that can be selected for the local server or shared with friends.
/// This is intentionally read-only: it asks the platform's interface listing
/// command and falls back to loopback when the command is unavailable.
pub fn local_ip_addresses() -> Vec<String> {
    let mut addresses = vec![
        "0.0.0.0".to_string(),
        "127.0.0.1".to_string(),
        "::".to_string(),
        "::1".to_string(),
    ];
    let output = if cfg!(windows) {
        Command::new("ipconfig").output().ok()
    } else {
        Command::new("ip")
            .args(["-o", "addr", "show"])
            .output()
            .ok()
    };
    if let Some(output) = output {
        let text = String::from_utf8_lossy(&output.stdout);
        for token in text.split_whitespace() {
            let host = token
                .trim_matches(|c: char| !c.is_ascii_hexdigit() && c != ':' && c != '.')
                .split('/')
                .next()
                .unwrap_or_default()
                .split('%')
                .next()
                .unwrap_or_default();
            if let Ok(address) = host.parse::<IpAddr>() {
                let link_local = match address {
                    IpAddr::V4(address) => address.octets()[0..2] == [169, 254],
                    IpAddr::V6(address) => address.is_unicast_link_local(),
                };
                if address.is_unspecified() || address.is_loopback() || link_local {
                    continue;
                }
                let host = address.to_string();
                if !addresses.contains(&host) {
                    addresses.push(host);
                }
            }
        }
    }
    addresses
}

#[deprecated(note = "use local_ip_addresses to enumerate IPv4 and IPv6 interfaces")]
pub fn local_ipv4_addresses() -> Vec<String> {
    local_ip_addresses()
        .into_iter()
        .filter(|host| host.parse::<Ipv4Addr>().is_ok())
        .collect()
}

async fn gm_command(
    app: &App,
    bots: &mut Vec<Client>,
    line: &str,
    sink: &Sink,
) -> Result<(), String> {
    let log = |text: String| {
        sink(Event::Log {
            level: Level::Info,
            text: format!("[GM] {text}"),
        })
    };
    let mut words = line.split_whitespace();
    match words.next().unwrap_or("").to_ascii_lowercase().as_str() {
        "bot" => match words.next().unwrap_or("").to_ascii_lowercase().as_str() {
            "add" => {
                let count = words.next().unwrap_or("1").parse::<usize>().map_err(|_| "Usage: bot add [1-8]".to_string())?;
                if !(1..=8).contains(&count) || bots.len() + count > 32 { return Err("Add 1-8 bots; the server supports at most 32 connected test clients.".into()); }
                for _ in 0..count {
                    let index = bots.len() + 1;
                    let client = Client::connect(ClientOptions {
                        host: "127.0.0.1".into(), port: app.server.port(), name: format!("GM Bot {index}"),
                        build: format!("sixm-launcher/headless-bot {}", sixm_client::VERSION),
                        ..ClientOptions::default()
                    }, std::rc::Rc::new(BotListener(sink.clone()))).await?;
                    let x = (index as f32) * 2.5;
                    client.set_coords(x, 0.0, 0.0);
                    bots.push(client);
                }
                    log(format!(
                        "Created {count} headless test client(s). They stream their profile character model; an in-game host draws the ped."
                    ));
                    Ok(())
                }
            "list" => {
                if bots.is_empty() { return Err("No headless test clients. Run `bot add [1-8]`.".into()); }
                for (i, bot) in bots.iter().enumerate() { log(format!("bot {}: {} (player {}, connected {})", i + 1, bot.name(), bot.id(), bot.is_connected())); }
                Ok(())
            }
            "say" => {
                let id = words.next().ok_or("Usage: bot say <index> <message>")?.parse::<usize>().map_err(|_| "Usage: bot say <index> <message>".to_string())?;
                let text = words.collect::<Vec<_>>().join(" ");
                if text.is_empty() { return Err("Usage: bot say <index> <message>".into()); }
                let index = id.checked_sub(1).ok_or("Bot indices start at 1".to_string())?;
                bots.get(index).ok_or("No bot with that index".to_string())?.execute_command(&format!("say {text}"));
                Ok(())
            }
            "move" => {
                let id = words.next().ok_or("Usage: bot move <index> <x> <y> <z>")?.parse::<usize>().map_err(|_| "Usage: bot move <index> <x> <y> <z>".to_string())?;
                let parse = |s: Option<&str>| s.ok_or("Usage: bot move <index> <x> <y> <z>".to_string())?.parse::<f32>().map_err(|_| "Coordinates must be numbers".to_string());
                let (x, y, z) = (parse(words.next())?, parse(words.next())?, parse(words.next())?);
                if ![x, y, z].iter().all(|v| v.is_finite()) { return Err("Coordinates must be finite".into()); }
                let index = id.checked_sub(1).ok_or("Bot indices start at 1".to_string())?;
                bots.get(index).ok_or("No bot with that index".to_string())?.set_coords(x, y, z);
                Ok(())
            }
            "clear" | "remove" => { for bot in bots.drain(..) { bot.disconnect("GM removed test client."); } Ok(()) }
            _ => Err("GM client commands: bot add [1-8], bot list, bot say <index> <message>, bot move <index> <x> <y> <z>, bot clear".into()),
        },
        "help" => { app.console_line(line); log("bot add [1-8] | bot list | bot say <index> <text> | bot move <index> <x> <y> <z> | bot clear".into()); Ok(()) }
        _ => { app.console_line(line); Ok(()) }
    }
}

struct BotListener(Sink);
impl ClientListener for BotListener {
    fn disconnected(&self, reason: &str) {
        (self.0)(Event::Log {
            level: Level::Info,
            text: format!("[GM] Bot disconnected: {reason}"),
        });
    }
    fn print(&self, line: &str) {
        (self.0)(Event::Log {
            level: Level::Info,
            text: format!("[GM] {line}"),
        });
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn managed_server_settings_update_without_erasing_custom_configuration() {
        let root = std::env::temp_dir().join(format!(
            "sixm-server-cfg-{}-{}",
            std::process::id(),
            Instant::now().elapsed().as_nanos()
        ));
        std::fs::create_dir_all(&root).unwrap();
        let path = root.join("server.cfg");
        std::fs::write(&path, "sv_maxclients 8\nset custom value\n").unwrap();
        update_server_cfg_with_address(&path, "Friends Test", "0.0.0.0", 34567, "").unwrap();
        update_server_cfg_with_address(&path, "Changed Name", "0.0.0.0", 45678, "").unwrap();
        let text = std::fs::read_to_string(&path).unwrap();
        assert!(text.contains("set custom value"));
        assert!(text.contains("sv_hostname \"Changed Name\""));
        assert!(text.contains("sv_port 45678"));
        assert!(text.contains("endpoint_add_udp \"0.0.0.0:45678\""));
        assert_eq!(text.matches(MANAGED_BEGIN).count(), 1);
        let _ = std::fs::remove_dir_all(root);
    }
}
