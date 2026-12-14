use serde::{Deserialize, Serialize};
pub use sixm_protocol::PlayerProfile;
use std::collections::BTreeMap;
use std::fs;
use std::io::{self, Write};
use std::path::{Path, PathBuf};

const PROFILE_FILE_VERSION: u32 = 1;
const DEFAULT_MODELS: [u64; 6] = [
    0x9546_0bfd_b390_7738,
    0x6307_3d1e_e4a0_783a,
    0x78b2_6fde_4636_0cd8,
    0xb691_2a80_ed6c_91a8,
    0x7bec_e054_2858_499b,
    0x8b25_fb11_bca9_0835,
];

#[derive(Deserialize, Serialize)]
struct FileData {
    version: u32,
    players: BTreeMap<String, PlayerProfile>,
}

pub struct PlayerProfiles {
    path: Option<PathBuf>,
    players: BTreeMap<String, PlayerProfile>,
}

impl PlayerProfiles {
    pub fn open(path: impl AsRef<Path>) -> Result<Self, String> {
        let path = path.as_ref().to_owned();
        let players = match fs::read(&path) {
            Ok(bytes) => {
                let data: FileData = serde_json::from_slice(&bytes)
                    .map_err(|e| format!("invalid player profile file: {e}"))?;
                if data.version != PROFILE_FILE_VERSION {
                    return Err(format!(
                        "unsupported player profile version {}",
                        data.version
                    ));
                }
                data.players
            }
            Err(error) if error.kind() == std::io::ErrorKind::NotFound => BTreeMap::new(),
            Err(error) => return Err(format!("could not read player profiles: {error}")),
        };
        Ok(Self {
            path: Some(path),
            players,
        })
    }

    pub fn in_memory() -> Self {
        Self {
            path: None,
            players: BTreeMap::new(),
        }
    }

    pub fn resume_or_create(&mut self, resume_key: Option<&str>) -> Result<PlayerProfile, String> {
        if let Some(key) = resume_key {
            if let Some(profile) = self
                .players
                .values()
                .find(|p| constant_time_eq(&p.resume_key, key))
            {
                return Ok(profile.clone());
            }
            return Err("invalid player resume key".into());
        }

        let player_uuid = random_hex::<16>()?;
        let resume_key = random_hex::<32>()?;
        let mut random = [0; 8];
        getrandom::fill(&mut random)
            .map_err(|e| format!("secure random source unavailable: {e}"))?;
        let index = (u64::from_le_bytes(random) as usize) % DEFAULT_MODELS.len();
        let profile = PlayerProfile {
            player_uuid: player_uuid.clone(),
            resume_key,
            model: DEFAULT_MODELS[index],
            account_id: None,
        };
        self.players.insert(player_uuid, profile.clone());
        self.save()?;
        Ok(profile)
    }

    pub fn set_model(&mut self, player_uuid: &str, model: u64) -> Result<bool, String> {
        let Some(profile) = self.players.get_mut(player_uuid) else {
            return Ok(false);
        };
        if profile.model == model {
            return Ok(true);
        }
        profile.model = model;
        self.save()?;
        Ok(true)
    }

    pub fn contains_uuid(&self, player_uuid: &str) -> bool {
        self.players
            .keys()
            .any(|uuid| uuid.eq_ignore_ascii_case(player_uuid))
    }

    pub fn uuid_for_account(&self, account_id: &str) -> Option<String> {
        self.players
            .values()
            .find(|p| p.account_id.as_deref() == Some(account_id))
            .map(|p| p.player_uuid.clone())
    }

    pub fn link_account(
        &mut self,
        player_uuid: &str,
        account_id: Option<&str>,
    ) -> Result<bool, String> {
        let Some(profile) = self.players.get_mut(player_uuid) else {
            return Ok(false);
        };
        let account_id = account_id.map(str::to_owned);
        if profile.account_id == account_id {
            return Ok(true);
        }
        profile.account_id = account_id;
        self.save()?;
        Ok(true)
    }

    fn save(&self) -> Result<(), String> {
        let Some(path) = &self.path else {
            return Ok(());
        };
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent)
                .map_err(|e| format!("could not create profile directory: {e}"))?;
        }
        let bytes = serde_json::to_vec(&FileData {
            version: PROFILE_FILE_VERSION,
            players: self.players.clone(),
        })
        .map_err(|e| format!("could not encode player profiles: {e}"))?;
        let temp = path.with_file_name(format!(
            "{}.{}.{}.tmp",
            path.file_name()
                .and_then(|name| name.to_str())
                .unwrap_or("sixm-players.json"),
            std::process::id(),
            random_hex::<8>()?,
        ));
        let result = (|| {
            let mut file = fs::OpenOptions::new()
                .write(true)
                .create_new(true)
                .open(&temp)
                .map_err(|e| format!("could not create player profile temp file: {e}"))?;
            file.write_all(&bytes)
                .and_then(|()| file.sync_all())
                .map_err(|e| format!("could not write player profiles: {e}"))?;
            replace_file(&temp, path).map_err(|e| format!("could not replace player profiles: {e}"))
        })();
        if result.is_err() {
            let _ = fs::remove_file(&temp);
        }
        result
    }
}

#[cfg(not(windows))]
fn replace_file(temp: &Path, path: &Path) -> io::Result<()> {
    fs::rename(temp, path)
}

#[cfg(windows)]
fn replace_file(temp: &Path, path: &Path) -> io::Result<()> {
    use std::os::windows::ffi::OsStrExt;

    const MOVEFILE_REPLACE_EXISTING: u32 = 0x1;
    const MOVEFILE_WRITE_THROUGH: u32 = 0x8;

    #[link(name = "Kernel32")]
    extern "system" {
        fn MoveFileExW(existing: *const u16, replacement: *const u16, flags: u32) -> i32;
    }

    let existing: Vec<u16> = temp.as_os_str().encode_wide().chain(Some(0)).collect();
    let replacement: Vec<u16> = path.as_os_str().encode_wide().chain(Some(0)).collect();
    let moved = unsafe {
        MoveFileExW(
            existing.as_ptr(),
            replacement.as_ptr(),
            MOVEFILE_REPLACE_EXISTING | MOVEFILE_WRITE_THROUGH,
        )
    };
    if moved == 0 {
        Err(io::Error::last_os_error())
    } else {
        Ok(())
    }
}

fn random_hex<const N: usize>() -> Result<String, String> {
    let mut bytes = [0; N];
    getrandom::fill(&mut bytes).map_err(|e| format!("secure random source unavailable: {e}"))?;
    Ok(bytes.iter().map(|b| format!("{b:02x}")).collect())
}

fn constant_time_eq(left: &str, right: &str) -> bool {
    let mut diff = left.len() ^ right.len();
    for i in 0..left.len().max(right.len()) {
        diff |= usize::from(
            left.as_bytes().get(i).copied().unwrap_or(0)
                ^ right.as_bytes().get(i).copied().unwrap_or(0),
        );
    }
    diff == 0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn profiles_survive_restart_and_model_updates() {
        let dir =
            std::env::temp_dir().join(format!("sixm-profile-test-{}", random_hex::<8>().unwrap()));
        let path = dir.join("players.json");
        let mut profiles = PlayerProfiles::open(&path).unwrap();
        let first = profiles.resume_or_create(None).unwrap();
        assert!(DEFAULT_MODELS.contains(&first.model));
        assert!(profiles.set_model(&first.player_uuid, 0x1234).unwrap());
        drop(profiles);
        let mut restarted = PlayerProfiles::open(&path).unwrap();
        let restored = restarted.resume_or_create(Some(&first.resume_key)).unwrap();
        assert_eq!(restored.player_uuid, first.player_uuid);
        assert_eq!(restored.model, 0x1234);
        assert!(restarted.resume_or_create(Some("wrong")).is_err());
        let _ = fs::remove_dir_all(dir);
    }
}
