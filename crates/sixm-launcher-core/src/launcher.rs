//! The launcher behind one handle: settings, browser, console and session.

use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use std::time::{SystemTime, UNIX_EPOCH};

use crate::browser::{self, Details, Listing};
use crate::console::{self, Command, ListEdit, RuntimeCommand};
use crate::runtime::{self, process::Running, GameRuntime, Report, RuntimeSettings, Severity};
use crate::server_host::{Host, ServerSnapshot};
use crate::session::{Event, Level, Session, SessionState, Sink, Status};
use crate::settings::{canonical_address, Settings};

/// What the window has to do after a console line, beyond printing.
#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Effect {
    None,
    /// Empty the console.
    Clear,
    /// Close the launcher.
    Quit,
    /// The settings changed (name, favourites, masters): show them again.
    Settings,
    /// Refresh the server list.
    Refresh,
}

/// A runtime the player can choose.
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RuntimeChoice {
    pub id: &'static str,
    pub name: &'static str,
    pub profiles: &'static [&'static str],
}

/// Everything the window shows about the runtime: what is chosen, what was found, what is wrong.
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RuntimeSummary {
    pub settings: RuntimeSettings,
    pub known: Vec<RuntimeChoice>,
    /// The chosen runtime's name; empty when none is chosen.
    pub name: String,
    pub found: bool,
    pub ready: bool,
    pub running: bool,
    pub root: String,
    pub version: String,
    pub game_dir: String,
    /// What stops it from starting.
    pub blocks: Vec<String>,
    pub warnings: Vec<String>,
    pub notes: Vec<String>,
}

struct Inner {
    settings: Mutex<Settings>,
    settings_path: PathBuf,
    local_server_data_dir: PathBuf,
    sink: Sink,
    /// The session's latest state, for `status` and `players`.
    state: Mutex<SessionState>,
    /// Where the launcher keeps the logs of runtimes it started.
    logs: PathBuf,
    /// The runtime this launcher started, while it runs.
    runtime: Arc<Mutex<Option<Running>>>,
    local_server: Mutex<Option<Host>>,
}

impl Inner {
    fn log(&self, level: Level, text: impl Into<String>) {
        (self.sink)(Event::Log {
            level,
            text: text.into(),
        });
    }

    /// Change the settings and write them to disk.
    fn update<T>(&self, change: impl FnOnce(&mut Settings) -> T) -> T {
        let mut settings = self.settings.lock().unwrap_or_else(|e| e.into_inner());
        let result = change(&mut settings);
        settings.tidy();
        if let Err(e) = settings.save(&self.settings_path) {
            self.log(Level::Warn, format!("Could not save the settings: {e}"));
        }
        result
    }

    fn settings(&self) -> Settings {
        self.settings
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .clone()
    }
}

/// The launcher. Cheap to clone; clones share everything.
#[derive(Clone)]
pub struct Launcher {
    inner: Arc<Inner>,
    session: Arc<Session>,
}

fn now() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |d| d.as_secs())
}

fn atomic_json(path: &std::path::Path, value: &serde_json::Value) -> Result<(), String> {
    let text = serde_json::to_vec_pretty(value).map_err(|e| e.to_string())?;
    let temporary = path.with_extension("json.tmp");
    std::fs::write(&temporary, text).map_err(|e| e.to_string())?;
    crate::atomic::replace(&temporary, path).map_err(|e| format!("{}: {e}", path.display()))
}

impl Launcher {
    /// Load the settings from `settings_path` and start the session thread.
    /// Every log line and state change is passed to `sink`.
    pub fn new(settings_path: PathBuf, sink: Sink) -> Launcher {
        let base_dir = settings_path
            .parent()
            .map_or_else(|| PathBuf::from("."), PathBuf::from);
        Self::new_with_paths(
            settings_path,
            base_dir.join("logs"),
            base_dir.join("local-server"),
            sink,
        )
    }

    /// Load settings and use explicit directories for persistent launcher data.
    pub fn new_with_paths(
        settings_path: PathBuf,
        logs_dir: PathBuf,
        local_server_data_dir: PathBuf,
        sink: Sink,
    ) -> Launcher {
        let inner = Arc::new(Inner {
            settings: Mutex::new(Settings::load(&settings_path)),
            logs: logs_dir,
            local_server_data_dir,
            settings_path,
            sink,
            state: Mutex::new(SessionState::default()),
            runtime: Arc::new(Mutex::new(None)),
            local_server: Mutex::new(None),
        });
        // Between the session and the window: note each new state, and add a
        // server to the history the moment it is joined.
        let watcher = inner.clone();
        let session_sink: Sink = Arc::new(move |event: Event| {
            if let Event::State { state } = &event {
                let joined = {
                    let mut last = watcher.state.lock().unwrap_or_else(|e| e.into_inner());
                    let joined =
                        state.status == Status::Connected && last.status != Status::Connected;
                    *last = state.clone();
                    joined
                };
                if joined {
                    watcher.update(|s| {
                        s.remember(&state.address, state.secure, &state.server_name, now())
                    });
                }
            }
            (watcher.sink)(event);
        });
        Launcher {
            inner,
            session: Arc::new(Session::spawn(session_sink)),
        }
    }

    pub fn settings(&self) -> Settings {
        self.inner.settings()
    }

    fn game_settings_context(&self) -> Result<(PathBuf, PathBuf, bool), String> {
        let selected = self.settings().runtime.kind == "zlarp";
        let (_, report) = self.runtime_report().ok_or("Choose a game runtime first")?;
        let install = report.install.ok_or("The runtime was not found")?;
        let game = install.game_dir.ok_or("Choose the game folder first")?;
        Ok((
            crate::game_config::locate(&install.root, &game)?,
            install.root,
            selected,
        ))
    }

    pub fn game_settings(&self, language: &str) -> Result<crate::game_config::Document, String> {
        let (path, runtime_root, is_zlarp) = self.game_settings_context()?;
        crate::game_config::read_for_runtime(&path, &runtime_root, language, is_zlarp)
    }

    pub fn save_game_settings(
        &self,
        language: &str,
        original: &str,
        text: &str,
    ) -> Result<crate::game_config::Document, String> {
        let (path, runtime_root, is_zlarp) = self.game_settings_context()?;
        crate::game_config::save_for_runtime(
            &path,
            &runtime_root,
            language,
            is_zlarp,
            original,
            text,
        )
    }

    pub fn state(&self) -> SessionState {
        self.inner
            .state
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .clone()
    }

    /// Replace the name and the master lists (the Settings page).
    pub fn save_settings(&self, player_name: &str, masters: Vec<String>) -> Settings {
        self.inner.update(|s| {
            s.player_name = player_name.to_string();
            s.masters = masters;
        });
        if let Err(error) = self.write_game_config() {
            self.inner.log(Level::Warn, error);
        }
        self.settings()
    }

    /// Returns whether the server is a favourite now.
    pub fn set_favorite(&self, address: &str, favorite: bool) -> Result<bool, String> {
        self.inner
            .update(|s| s.set_favorite(address, favorite))
            .ok_or_else(|| format!("{address} is not a server address"))
    }

    pub fn forget_history(&self) {
        self.inner.update(|s| s.history.clear());
    }

    pub fn connect(&self, address: &str, secure: bool) -> Result<(), String> {
        self.connect_with_password(address, secure, "")
    }

    pub fn connect_with_password(
        &self,
        address: &str,
        secure: bool,
        password: &str,
    ) -> Result<(), String> {
        self.connect_to_room(address, secure, password, "lobby", "")
    }

    pub fn connect_to_room(
        &self,
        address: &str,
        secure: bool,
        password: &str,
        room: &str,
        room_password: &str,
    ) -> Result<(), String> {
        let address = canonical_address(address)
            .ok_or_else(|| format!("{address} is not a server address"))?;
        self.session.connect_to_room(
            &address,
            secure,
            &self.settings().player_name,
            password,
            room,
            room_password,
        );
        Ok(())
    }

    pub fn connect_to_room_account(
        &self,
        address: &str,
        secure: bool,
        password: &str,
        room: &str,
        room_password: &str,
        account_name: Option<&str>,
        account_password: Option<&str>,
        account_register: bool,
    ) -> Result<(), String> {
        let address = canonical_address(address)
            .ok_or_else(|| format!("{address} is not a server address"))?;
        self.session.connect_to_room_account(
            &address,
            secure,
            &self.settings().player_name,
            password,
            room,
            room_password,
            account_name,
            account_password,
            account_register,
        );
        Ok(())
    }

    pub fn disconnect(&self) {
        self.session.disconnect();
    }

    pub fn room_action(&self, action: sixm_client::RoomAction) {
        self.session.room_action(action);
    }

    pub fn party_action(&self, action: sixm_client::PartyAction) {
        self.session.party_action(action);
    }

    pub fn friend_action(&self, action: sixm_client::FriendAction) {
        self.session.friend_action(action);
    }

    /// The runtime the player chose and what looking for it found. `None` when none is chosen.
    pub fn runtime_report(&self) -> Option<(&'static dyn GameRuntime, Report)> {
        let settings = self.settings().runtime;
        let chosen = runtime::find(&settings.kind)?;
        Some((chosen, chosen.inspect(&settings)))
    }

    /// The runtime as the window shows it.
    pub fn runtime_summary(&self) -> RuntimeSummary {
        let mut summary = RuntimeSummary {
            settings: self.settings().runtime,
            known: runtime::known()
                .iter()
                .map(|r| RuntimeChoice {
                    id: r.id(),
                    name: r.name(),
                    profiles: r.profiles(),
                })
                .collect(),
            name: String::new(),
            found: false,
            ready: false,
            running: self.runtime_running(),
            root: String::new(),
            version: String::new(),
            game_dir: String::new(),
            blocks: Vec::new(),
            warnings: Vec::new(),
            notes: Vec::new(),
        };
        if let Some((chosen, report)) = self.runtime_report() {
            summary.name = chosen.name().to_string();
            summary.ready = report.ready();
            if let Some(install) = &report.install {
                summary.found = true;
                summary.root = install.root.display().to_string();
                summary.version = install.version.clone().unwrap_or_default();
                summary.game_dir = install
                    .game_dir
                    .as_ref()
                    .map(|dir| dir.display().to_string())
                    .unwrap_or_default();
            }
            for problem in report.problems {
                match problem.severity {
                    Severity::Blocks => summary.blocks.push(problem.text),
                    Severity::Warns => summary.warnings.push(problem.text),
                }
            }
            summary.notes = report.notes;
        }
        summary
    }

    /// Replace what the player chose about the runtime (the Runtime page).
    pub fn save_runtime(&self, mut settings: RuntimeSettings) -> Result<RuntimeSummary, String> {
        settings.tidy();
        if !settings.server.is_empty() {
            settings.server = canonical_address(&settings.server)
                .ok_or("Invalid server address; use host:port")?;
        }
        let key = settings.chat_key.to_ascii_uppercase();
        if !(key.len() == 1 && key.bytes().all(|c| c.is_ascii_alphanumeric())
            || key
                .strip_prefix('F')
                .and_then(|s| s.parse::<u8>().ok())
                .is_some_and(|n| (1..=12).contains(&n) && !(8..=10).contains(&n)))
        {
            return Err("Choose a letter, digit or F1–F12 (F8, F9 and F10 are reserved).".into());
        }
        settings.chat_key = key;
        self.inner.update(|s| s.runtime = settings);
        self.write_game_config()?;
        Ok(self.runtime_summary())
    }

    fn write_game_config(&self) -> Result<(), String> {
        let settings = self.settings();
        let Some(chosen) = runtime::find(&settings.runtime.kind) else {
            return Ok(());
        };
        let report = chosen.inspect(&settings.runtime);
        let Some(install) = report.install else {
            return Ok(());
        };
        let Some(game_dir) = install.game_dir else {
            return Ok(());
        };
        let config = serde_json::json!({
            "host": settings.runtime.server,
            "name": settings.player_name,
            "secure": settings.runtime.secure,
            "password": settings.runtime.password,
            "serverPassword": "",
            "room": settings.runtime.room,
            "roomPassword": settings.runtime.room_password,
            "allowNatives": settings.runtime.allow_natives,
            "runScripts": settings.runtime.run_scripts,
            "chatKey": settings.runtime.chat_key,
        });
        let path = install.root.join("sixm.json");
        atomic_json(&path, &config)?;
        atomic_json(
            &install.root.join("larp-launch.json"),
            &serde_json::json!({
                "gameDir": game_dir,
                "cacheDir": install.root.join("cache"),
                "dataDir": install.root.join("data"),
                "noMods": settings.runtime.no_mods,
            }),
        )?;
        Ok(())
    }

    pub fn local_server(&self) -> ServerSnapshot {
        self.inner
            .local_server
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .as_ref()
            .map(Host::snapshot)
            .unwrap_or_default()
    }

    pub fn save_local_server(
        &self,
        mut settings: crate::settings::LocalServerSettings,
    ) -> Result<Settings, String> {
        if self.local_server().running {
            return Err("Stop the local server before changing its profile.".into());
        }
        settings.name = sixm_master::clean_text(&settings.name, 48);
        if settings.name.is_empty() || settings.port == 0 {
            return Err("Enter a server name and a port from 1 to 65535.".into());
        }
        if settings.bind_address.parse::<std::net::IpAddr>().is_err() {
            return Err("Enter a valid IPv4 or IPv6 bind address.".into());
        }
        self.inner.update(|s| s.local_server = settings);
        Ok(self.settings())
    }

    /// Release all owned sessions and processes on any window exit path.
    pub fn shutdown(&self) {
        self.disconnect();
        self.stop_runtime();
        self.stop_local_server();
    }

    pub fn start_local_server(&self) -> Result<ServerSnapshot, String> {
        let settings = self.settings().local_server;
        let mut slot = self
            .inner
            .local_server
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        if let Some(host) = slot.as_ref() {
            if host.snapshot().running {
                return Ok(host.snapshot());
            }
        }
        if let Some(mut previous) = slot.take() {
            previous.stop();
        }
        let host = Host::start_with_address_and_password(
            self.inner.local_server_data_dir.clone(),
            &settings.bind_address,
            settings.port,
            &settings.name,
            &settings.password,
            self.inner.sink.clone(),
        )?;
        let snapshot = host.snapshot();
        *slot = Some(host);
        Ok(snapshot)
    }

    pub fn stop_local_server(&self) -> ServerSnapshot {
        let mut slot = self
            .inner
            .local_server
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        if let Some(mut host) = slot.take() {
            host.stop();
        }
        ServerSnapshot::default()
    }

    pub fn local_server_command(&self, line: &str) -> Result<ServerSnapshot, String> {
        let slot = self
            .inner
            .local_server
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        let host = slot.as_ref().ok_or("Local server is not running")?;
        host.command(line)?;
        Ok(host.snapshot())
    }

    /// Whether a runtime this launcher started is still running.
    pub fn runtime_running(&self) -> bool {
        let slot = self.inner.runtime.lock().unwrap_or_else(|e| e.into_inner());
        slot.as_ref().is_some_and(Running::is_running)
    }

    /// Start the chosen runtime. `Ok` says what happened; `Err` says why it was not started.
    pub fn start_runtime(&self) -> Result<String, String> {
        let Some((chosen, report)) = self.runtime_report() else {
            return Err("No runtime is chosen. Choose one with: runtime use larp".to_string());
        };
        let mut slot = self.inner.runtime.lock().unwrap_or_else(|e| e.into_inner());
        if let Some(running) = slot.as_ref().filter(|running| running.is_running()) {
            return Ok(format!("{} is already running.", running.label));
        }
        if !report.ready() {
            return Err(report.describe());
        }
        self.write_game_config()?;
        let install = report
            .install
            .as_ref()
            .expect("a ready report has an install");
        let plan = chosen.plan(install, &self.settings().runtime)?;
        // When it ends, forget it, so the next start is a fresh one.
        let holder = Arc::downgrade(&self.inner.runtime);
        let running = runtime::process::start(
            &plan,
            chosen.name(),
            &self.inner.logs,
            now(),
            self.inner.sink.clone(),
            move |_code| {
                if let Some(holder) = holder.upgrade() {
                    let mut slot = holder.lock().unwrap_or_else(|e| e.into_inner());
                    if slot.as_ref().is_some_and(|running| !running.is_running()) {
                        *slot = None;
                    }
                }
            },
        )?;
        let text = format!(
            "Started {}: {}\nIts output is kept in {}",
            chosen.name(),
            plan.command_line(),
            running.log.display()
        );
        *slot = Some(running);
        Ok(text)
    }

    /// Start the configured GTA/zlarp runtime with the selected room in its
    /// SixM config. The in-launcher client connection remains a separate path.
    pub fn launch_room(
        &self,
        address: &str,
        secure: bool,
        password: &str,
        room: &str,
        room_password: &str,
    ) -> Result<String, String> {
        let mut settings = self.settings().runtime;
        settings.server = canonical_address(address)
            .ok_or_else(|| format!("{address} is not a server address"))?;
        settings.secure = secure;
        settings.room = room.to_string();
        settings.password = password.to_string();
        settings.room_password = room_password.to_string();
        self.save_runtime(settings)?;
        self.start_runtime()
    }

    /// Stop the runtime this launcher started. Returns whether one was running.
    pub fn stop_runtime(&self) -> bool {
        let running = self
            .inner
            .runtime
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .take();
        match running {
            Some(running) => {
                let was = running.is_running();
                running.stop();
                was
            }
            None => false,
        }
    }

    pub async fn refresh(&self) -> Listing {
        browser::refresh(&self.settings()).await
    }

    pub async fn details(&self, address: &str, secure: bool) -> Result<Details, String> {
        browser::details(address, secure, &self.settings()).await
    }

    pub async fn pings(&self, servers: &[(String, bool)]) -> Vec<Option<u32>> {
        browser::pings(servers).await
    }

    /// Run one console line. What it prints goes to the sink.
    pub async fn exec(&self, line: &str) -> Effect {
        let inner = &self.inner;
        let command = console::parse(line);
        if command != Command::Empty {
            inner.log(Level::Input, line.trim());
        }
        match command {
            Command::Empty => {}
            Command::Usage(usage) => inner.log(Level::Warn, usage),
            Command::Help => inner.log(Level::Info, console::HELP),
            Command::Clear => return Effect::Clear,
            Command::Quit => {
                self.shutdown();
                return Effect::Quit;
            }
            Command::Connect { address, secure } => {
                self.session
                    .connect(&address, secure, &self.settings().player_name);
            }
            Command::Disconnect => self.session.disconnect(),
            Command::Status => {
                let state = self.state();
                let text = match state.status {
                    Status::Idle => "Not connected.".to_string(),
                    Status::Connecting => format!("Connecting to {}...", state.address),
                    Status::Connected => format!(
                        "Connected to \"{}\" ({}) as {} (#{}), ping {} ms, {} player(s). {}",
                        state.server_name,
                        state.address,
                        state.player_name,
                        state.player_id,
                        state.ping,
                        state.players.len(),
                        if state.game_attached {
                            "A game is attached."
                        } else {
                            "No game is attached, so scripts cannot call natives."
                        }
                    ),
                };
                inner.log(Level::Info, text);
            }
            Command::Players => {
                let state = self.state();
                if state.status != Status::Connected {
                    inner.log(Level::Info, "Not connected.");
                } else {
                    let mut text = format!("{} player(s):", state.players.len());
                    for p in &state.players {
                        text.push_str(&format!(
                            "\n  #{} {}{}",
                            p.id,
                            p.name,
                            if p.you {
                                " (you)"
                            } else if p.streamed {
                                ""
                            } else {
                                " (out of range)"
                            }
                        ));
                    }
                    inner.log(Level::Info, text);
                }
            }
            Command::Name(None) => inner.log(
                Level::Info,
                format!("Your name is {}.", self.settings().player_name),
            ),
            Command::Name(Some(name)) => {
                let name = inner.update(|s| {
                    s.player_name = name;
                    s.tidy();
                    s.player_name.clone()
                });
                inner.log(
                    Level::Info,
                    format!("Your name is now {name}. It is used the next time you join a server."),
                );
                return Effect::Settings;
            }
            Command::Servers => {
                let listing = self.refresh().await;
                for error in &listing.errors {
                    inner.log(Level::Warn, error.clone());
                }
                if listing.masters == 0 && listing.servers.is_empty() {
                    inner.log(
                        Level::Info,
                        "No master list is set. Add one with: master add <address>",
                    );
                } else {
                    let mut text = format!("{} server(s):", listing.servers.len());
                    for s in listing.servers.iter().take(50) {
                        text.push_str(&if s.online {
                            format!(
                                "\n  {:<24} {:>3}/{:<3} {}",
                                s.address, s.clients, s.max_clients, s.name
                            )
                        } else {
                            format!("\n  {:<24} offline {}", s.address, s.name)
                        });
                    }
                    if listing.servers.len() > 50 {
                        text.push_str("\n  ...");
                    }
                    inner.log(Level::Info, text);
                }
                return Effect::Refresh;
            }
            Command::Favorite(ListEdit::List) => {
                let favorites = self.settings().favorites;
                inner.log(
                    Level::Info,
                    if favorites.is_empty() {
                        "No favourites yet. Add one with: favourite add <address>".to_string()
                    } else {
                        format!("Favourites:\n  {}", favorites.join("\n  "))
                    },
                );
            }
            Command::Favorite(edit) => {
                let (address, add) = match &edit {
                    ListEdit::Add(a) => (a, true),
                    ListEdit::Remove(a) => (a, false),
                    ListEdit::List => unreachable!("handled above"),
                };
                match self.set_favorite(address, add) {
                    Ok(true) => inner.log(Level::Info, format!("Added {address} to favourites.")),
                    Ok(false) => {
                        inner.log(Level::Info, format!("Removed {address} from favourites."))
                    }
                    Err(e) => inner.log(Level::Warn, e),
                }
                return Effect::Settings;
            }
            Command::Master(ListEdit::List) => {
                let masters = self.settings().masters;
                inner.log(
                    Level::Info,
                    if masters.is_empty() {
                        "No master list is set. Add one with: master add <address>".to_string()
                    } else {
                        format!("Master lists:\n  {}", masters.join("\n  "))
                    },
                );
            }
            Command::Master(edit) => {
                let (address, add) = match &edit {
                    ListEdit::Add(a) => (a, true),
                    ListEdit::Remove(a) => (a, false),
                    ListEdit::List => unreachable!("handled above"),
                };
                match sixm_master::client::normalize_url(address) {
                    Ok(url) => {
                        inner.update(|s| {
                            s.masters.retain(|m| *m != url);
                            if add {
                                s.masters.push(url.clone());
                            }
                        });
                        inner.log(
                            Level::Info,
                            if add {
                                format!("Added master list {url}.")
                            } else {
                                format!("Removed master list {url}.")
                            },
                        );
                        return Effect::Refresh;
                    }
                    Err(e) => inner.log(Level::Warn, e),
                }
            }
            Command::Runtime(RuntimeCommand::Help) => inner.log(Level::Info, console::RUNTIME_HELP),
            Command::Runtime(RuntimeCommand::Status) => match self.runtime_report() {
                None => inner.log(
                    Level::Info,
                    format!(
                        "No runtime is chosen; SixM works without one. Known: {}. Choose one with: runtime use <name>",
                        runtime::known()
                            .iter()
                            .map(|r| r.id())
                            .collect::<Vec<_>>()
                            .join(", ")
                    ),
                ),
                Some((_, report)) => {
                    let mut text = report.describe();
                    if self.runtime_running() {
                        text.push_str("\n  It is running.");
                    }
                    inner.log(
                        if report.ready() {
                            Level::Info
                        } else {
                            Level::Warn
                        },
                        text,
                    );
                }
            },
            Command::Runtime(RuntimeCommand::Start) => match self.start_runtime() {
                Ok(text) => inner.log(Level::Info, text),
                Err(why) => inner.log(Level::Warn, why),
            },
            Command::Runtime(RuntimeCommand::Stop) => inner.log(
                Level::Info,
                if self.stop_runtime() {
                    "The runtime was stopped."
                } else {
                    "No runtime is running."
                },
            ),
            Command::Runtime(change) => {
                let said = inner.update(|s| {
                    let r = &mut s.runtime;
                    match change {
                        RuntimeCommand::Use(id) if id.is_empty() => {
                            r.kind.clear();
                            Ok("No runtime is used now.".to_string())
                        }
                        RuntimeCommand::Use(id) => match runtime::find(&id) {
                            Some(chosen) => {
                                r.kind = id;
                                Ok(format!(
                                    "{} is chosen. It is a separate program that SixM does not contain. See: runtime",
                                    chosen.name()
                                ))
                            }
                            None => Err(format!(
                                "{id} is not a runtime this launcher knows. Known: {}",
                                runtime::known()
                                    .iter()
                                    .map(|r| r.id())
                                    .collect::<Vec<_>>()
                                    .join(", ")
                            )),
                        },
                        RuntimeCommand::Path(path) => {
                            r.path = path;
                            Ok("The runtime's folder is set. See: runtime".to_string())
                        }
                        RuntimeCommand::Game(path) => {
                            r.game_dir = path;
                            Ok("The game folder is set. SixM only passes it to the runtime. See: runtime".to_string())
                        }
                        RuntimeCommand::Profile(profile) => {
                            let allowed = runtime::find(&r.kind).map_or(&[][..], |c| c.profiles());
                            if profile.is_empty() || allowed.contains(&profile.as_str()) {
                                r.profile = profile;
                                Ok("The profile is set.".to_string())
                            } else if allowed.is_empty() {
                                Err("Choose a runtime first: runtime use <name>".to_string())
                            } else {
                                Err(format!("The profiles are: {}", allowed.join(", ")))
                            }
                        }
                        RuntimeCommand::Mods(allowed) => {
                            r.no_mods = !allowed;
                            Ok(if allowed {
                                "The runtime may load the mods in its own folders.".to_string()
                            } else {
                                "The runtime is asked not to load mods.".to_string()
                            })
                        }
                        RuntimeCommand::Status
                        | RuntimeCommand::Help
                        | RuntimeCommand::Start
                        | RuntimeCommand::Stop => unreachable!("handled above"),
                    }
                });
                match said {
                    Ok(text) => inner.log(Level::Info, text),
                    Err(why) => inner.log(Level::Warn, why),
                }
                return Effect::Settings;
            }
            Command::Dev(address) => {
                match self.start_runtime() {
                    Ok(text) => inner.log(Level::Info, text),
                    Err(why) => inner.log(
                        Level::Warn,
                        format!("{why}\nJoining {address} without a runtime."),
                    ),
                }
                inner.log(
                    Level::Info,
                    format!(
                        "Development mode: the launcher's own client joins {address}. It runs beside the game, not inside it: the server's client scripts run here and cannot call natives."
                    ),
                );
                self.session
                    .connect(&address, false, &self.settings().player_name);
            }
            Command::Forward(raw) => self.session.line(&raw),
        }
        Effect::None
    }
}
