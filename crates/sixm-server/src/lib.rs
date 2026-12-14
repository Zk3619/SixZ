//! SixM dedicated server.

pub mod accounts;
pub mod bans;
pub mod config;
pub mod core;
pub mod db;
pub mod friends;
pub mod logger;

pub use crate::bans::Ban;
pub use crate::config::{
    apply_config, load_config, parse_config, AppliedConfig, Command, ConfigError, LoadedConfig,
    ParsedConfig, Settings, SqlSettings,
};
pub use crate::core::{
    ConnectDecision, ConnectInfo, PlayerInfo, Server, ServerHandler, ServerOptions,
};
pub use crate::logger::{Level, Logger};
pub use crate::player_profiles::PlayerProfile;

pub mod app;
pub mod manifest;
pub mod player_profiles;
pub mod private_messages;
pub mod resources;
