//! One SixM client driven by the program that is inside the game.
//!
//! The client has no thread of its own. The host calls [`HostSession::pump`]
//! once per game tick, on the thread natives may be called from, and the
//! network, timers, scripts and native calls all run inside that call.
//!
//! [`ClosedBridge`] is the bridge this host ships with: a game is attached,
//! and every native id is refused. SixM has no table of natives, so it cannot
//! tell which ids reach the game's own online services. A host that learns a
//! build's natives can replace the bridge; until then nothing is called.

use std::cell::{Cell, RefCell};
use std::rc::Rc;

use serde_json::Value as Json;

use crate::{
    Client, ClientListener, ClientOptions, EntityState, GameBridge, PartyAction, PartyInfo,
    RemotePlayer, RoomInfo, SharedEntity,
};

const PUMP_ROUNDS: usize = 4;

/// Where the embedded client is in its connection.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum SessionStatus {
    Connecting,
    Connected,
    Disconnected,
    Failed,
}

struct Shared {
    status: Cell<SessionStatus>,
    error: RefCell<String>,
    client: RefCell<Option<Client>>,
}

/// Forwards the client's callbacks and keeps the connection beside them.
struct Forward {
    inner: Shared,
    listener: Rc<dyn ClientListener>,
}

impl ClientListener for Forward {
    fn print(&self, line: &str) {
        self.listener.print(line);
    }

    fn player_joined(&self, id: u16, name: &str) {
        self.listener.player_joined(id, name);
    }

    fn player_left(&self, id: u16, name: &str, reason: &str) {
        self.listener.player_left(id, name, reason);
    }

    fn disconnected(&self, reason: &str) {
        self.inner.status.set(SessionStatus::Disconnected);
        *self.inner.error.borrow_mut() = reason.to_string();
        self.listener.disconnected(reason);
    }

    fn tick(&self, client: &Client) {
        self.listener.tick(client);
    }

    fn net_event(&self, name: &str, args: &[Json]) {
        self.listener.net_event(name, args);
    }

    fn voice_channel(&self, from: u16, seq: u16, channel: crate::VoiceChannel, audio: &[u8]) {
        self.listener.voice_channel(from, seq, channel, audio);
    }
}

/// A game is attached, and no native is called.
///
/// `native_exists` is false for every id. `invoke_native` returns an error,
/// including for ids that would reach the game's own online services: this
/// host does not know any id, so it does not guess.
pub struct ClosedBridge;

impl GameBridge for ClosedBridge {
    fn native_exists(&self, _id: u64) -> bool {
        false
    }

    fn invoke_native(&self, id: u64, _args: &[u64], _ret: &mut [u64]) -> Result<(), String> {
        Err(format!(
            "native {id:#x} is not registered; this host refuses unknown natives"
        ))
    }
}

/// The client, owned by the game thread that created it.
///
/// Not `Send`: pump it only from that thread.
pub struct HostSession {
    /// Dropped first, while `runtime` is still alive.
    local: tokio::task::LocalSet,
    runtime: tokio::runtime::Runtime,
    shared: Rc<Forward>,
    pumping: Cell<bool>,
}

impl HostSession {
    /// Start connecting. Returns as soon as the runtime exists; the result of
    /// the connection shows up across later [`HostSession::pump`] calls.
    pub fn start(
        options: ClientOptions,
        listener: Rc<dyn ClientListener>,
        game: Option<Rc<dyn GameBridge>>,
    ) -> Result<HostSession, String> {
        let runtime = tokio::runtime::Builder::new_current_thread()
            .enable_all()
            .build()
            .map_err(|e| e.to_string())?;
        let shared = Rc::new(Forward {
            inner: Shared {
                status: Cell::new(SessionStatus::Connecting),
                error: RefCell::new(String::new()),
                client: RefCell::new(None),
            },
            listener,
        });
        let local = tokio::task::LocalSet::new();
        let task_shared = shared.clone();
        local.spawn_local(async move {
            let forward: Rc<dyn ClientListener> = task_shared.clone();
            match Client::connect_with_game(options, forward, game).await {
                Ok(client) => {
                    if task_shared.inner.status.get() == SessionStatus::Connecting {
                        task_shared.inner.status.set(SessionStatus::Connected);
                    }
                    *task_shared.inner.client.borrow_mut() = Some(client);
                }
                Err(reason) => {
                    task_shared.inner.status.set(SessionStatus::Failed);
                    *task_shared.inner.error.borrow_mut() = reason;
                }
            }
        });
        Ok(HostSession {
            local,
            runtime,
            shared,
            pumping: Cell::new(false),
        })
    }

    pub fn status(&self) -> SessionStatus {
        self.shared.inner.status.get()
    }

    pub fn last_error(&self) -> String {
        self.shared.inner.error.borrow().clone()
    }

    /// Where the local player is. Ignored until the server has accepted the
    /// client, and ignored when a coordinate is not finite.
    pub fn set_state(&self, state: EntityState) -> bool {
        let Some(client) = self.shared.inner.client.borrow().clone() else {
            return false;
        };
        if !client.is_connected() {
            return false;
        }
        client.set_state(state);
        true
    }

    /// The other players. Empty until connected.
    pub fn players(&self) -> Vec<RemotePlayer> {
        self.shared
            .inner
            .client
            .borrow()
            .as_ref()
            .filter(|client| client.is_connected())
            .map(Client::players)
            .unwrap_or_default()
    }

    pub fn rooms(&self) -> Vec<RoomInfo> {
        self.shared
            .inner
            .client
            .borrow()
            .as_ref()
            .filter(|client| client.is_connected())
            .map(Client::rooms)
            .unwrap_or_default()
    }

    pub fn party(&self) -> Option<PartyInfo> {
        self.shared
            .inner
            .client
            .borrow()
            .as_ref()
            .filter(|client| client.is_connected())
            .and_then(Client::party)
    }

    /// Take a story checkpoint attached to the current room, if one is waiting.
    pub fn take_story_restore(&self) -> Option<crate::StoryRestore> {
        self.shared
            .inner
            .client
            .borrow()
            .as_ref()
            .filter(|client| client.is_connected())
            .and_then(Client::take_story_restore)
    }

    pub fn request_rooms(&self) {
        if let Some(client) = self
            .shared
            .inner
            .client
            .borrow()
            .as_ref()
            .filter(|client| client.is_connected())
        {
            client.request_rooms();
        }
    }

    pub fn room_action(&self, action: crate::RoomAction) -> bool {
        let Some(client) = self
            .shared
            .inner
            .client
            .borrow()
            .as_ref()
            .filter(|client| client.is_connected())
            .cloned()
        else {
            return false;
        };
        client.room_action(action);
        true
    }

    pub fn party_action(&self, action: PartyAction) -> bool {
        let Some(client) = self
            .shared
            .inner
            .client
            .borrow()
            .as_ref()
            .filter(|client| client.is_connected())
            .cloned()
        else {
            return false;
        };
        client.party_action(action);
        true
    }

    /// Shared vehicles currently streamed to this client.
    pub fn entities(&self) -> Vec<(u16, SharedEntity)> {
        self.shared
            .inner
            .client
            .borrow()
            .as_ref()
            .filter(|client| client.is_connected())
            .map(Client::entities)
            .unwrap_or_default()
    }

    pub fn owns_entity(&self, id: u16) -> bool {
        self.shared
            .inner
            .client
            .borrow()
            .as_ref()
            .filter(|client| client.is_connected())
            .is_some_and(|client| client.owns(id))
    }

    pub fn set_entity_state(&self, id: u16, state: SharedEntity) -> bool {
        self.shared
            .inner
            .client
            .borrow()
            .as_ref()
            .filter(|client| client.is_connected())
            .is_some_and(|client| client.set_entity_state(id, state))
    }

    /// The server granted vehicle and seat for this player, if any.
    pub fn seat(&self) -> Option<(u16, u8)> {
        self.shared
            .inner
            .client
            .borrow()
            .as_ref()
            .filter(|client| client.is_connected())
            .and_then(Client::seat)
    }

    /// Request a shared vehicle seat. Seat zero is the driver; other seats
    /// follow the server's stable seat index order.
    pub fn enter_vehicle(&self, vehicle: u16, seat: u8) {
        if let Some(client) = self
            .shared
            .inner
            .client
            .borrow()
            .as_ref()
            .filter(|client| client.is_connected())
        {
            client.enter_vehicle(vehicle, seat);
        }
    }

    pub fn leave_vehicle(&self) {
        if let Some(client) = self
            .shared
            .inner
            .client
            .borrow()
            .as_ref()
            .filter(|client| client.is_connected())
        {
            client.leave_vehicle();
        }
    }

    /// A remote player's interpolated state for rendering. Model and flags
    /// remain the newest server values, matching `Client::smoothed_state`.
    pub fn smoothed_state(&self, id: u16) -> Option<EntityState> {
        self.shared
            .inner
            .client
            .borrow()
            .as_ref()
            .filter(|client| client.is_connected())
            .and_then(|client| client.smoothed_state(id))
    }

    pub fn ping(&self) -> i32 {
        self.shared
            .inner
            .client
            .borrow()
            .as_ref()
            .filter(|client| client.is_connected())
            .map(Client::ping)
            .unwrap_or(-1)
    }

    /// The authenticated server profile, available after the welcome arrives.
    pub fn profile(&self) -> Option<sixm_protocol::PlayerProfile> {
        self.shared
            .inner
            .client
            .borrow()
            .as_ref()
            .filter(|client| client.is_connected())
            .and_then(Client::profile)
    }

    pub fn id(&self) -> u16 {
        self.shared
            .inner
            .client
            .borrow()
            .as_ref()
            .filter(|client| client.is_connected())
            .map(Client::id)
            .unwrap_or(0)
    }

    /// Send an encoded Opus frame on a server-routed voice channel.
    pub fn send_voice_channel(&self, channel: crate::VoiceChannel, audio: &[u8]) -> bool {
        self.shared
            .inner
            .client
            .borrow()
            .as_ref()
            .filter(|client| client.is_connected())
            .is_some_and(|client| client.send_voice_channel(channel, audio))
    }

    pub fn server_name(&self) -> String {
        self.shared
            .inner
            .client
            .borrow()
            .as_ref()
            .map(Client::server_name)
            .unwrap_or_default()
    }

    /// Network, timers and scripts. Returns at once when there is nothing to do.
    /// Send an event to the server, as `TriggerServerEvent` does. False until connected.
    pub fn emit(&self, name: &str, args: Vec<Json>) -> bool {
        let Some(client) = self.shared.inner.client.borrow().clone() else {
            return false;
        };
        if !client.is_connected() {
            return false;
        }
        client.emit_net(name, args);
        true
    }

    pub fn pump(&self) -> SessionStatus {
        if self.pumping.replace(true) {
            return self.status();
        }
        struct Pumping<'a>(&'a Cell<bool>);
        impl Drop for Pumping<'_> {
            fn drop(&mut self) {
                self.0.set(false);
            }
        }
        let _pumping = Pumping(&self.pumping);
        self.runtime.block_on(self.local.run_until(async {
            for _ in 0..PUMP_ROUNDS {
                tokio::task::yield_now().await;
            }
        }));
        self.status()
    }
}

impl Drop for HostSession {
    fn drop(&mut self) {
        if let Some(client) = self.shared.inner.client.borrow().clone() {
            client.disconnect("host stopped");
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::{Duration, Instant};

    struct Quiet;

    impl ClientListener for Quiet {}

    #[test]
    fn one_pump_does_not_wait_out_a_refused_connection() {
        let session = HostSession::start(
            ClientOptions {
                host: "127.0.0.1".to_string(),
                port: 1,
                ..ClientOptions::default()
            },
            Rc::new(Quiet),
            Some(Rc::new(ClosedBridge)),
        )
        .expect("runtime");
        let started = Instant::now();
        let status = session.pump();
        assert!(started.elapsed() < Duration::from_secs(2));
        assert!(matches!(
            status,
            SessionStatus::Connecting | SessionStatus::Failed | SessionStatus::Disconnected
        ));
        assert!(session.players().is_empty());
        assert!(!session.set_state(EntityState::default()));
    }

    #[test]
    fn the_closed_bridge_refuses_every_native() {
        let bridge = ClosedBridge;
        assert!(!bridge.native_exists(1));
        let err = bridge.invoke_native(0x1111, &[], &mut []).unwrap_err();
        assert!(err.contains("not registered"));
    }
}
