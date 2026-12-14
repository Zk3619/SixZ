use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::fs;
use std::io::{self, Write};
use std::path::{Path, PathBuf};

const VERSION: u32 = 1;
const MAX_PER_PLAYER: usize = 100;
const MAX_FILE_BYTES: u64 = 64 * 1024 * 1024;

#[derive(Debug, Clone, Serialize, Deserialize)]
struct Mail {
    id: String,
    from: String,
    text: String,
    sent_at_ms: u64,
}

#[derive(Serialize, Deserialize)]
struct FileData {
    version: u32,
    players: BTreeMap<String, Vec<Mail>>,
}

pub struct PrivateMessages {
    path: Option<PathBuf>,
    players: BTreeMap<String, Vec<Mail>>,
}

impl PrivateMessages {
    pub fn open(path: Option<PathBuf>) -> Result<Self, String> {
        let players = if let Some(path) = &path {
            match fs::read(path) {
                Ok(bytes) if bytes.len() as u64 <= MAX_FILE_BYTES => {
                    let data: FileData = serde_json::from_slice(&bytes)
                        .map_err(|e| format!("invalid private message file: {e}"))?;
                    if data.version != VERSION {
                        return Err(format!(
                            "unsupported private message file version {}",
                            data.version
                        ));
                    }
                    data.players
                }
                Ok(_) => return Err("private message file exceeds 64 MiB".into()),
                Err(e) if e.kind() == io::ErrorKind::NotFound => BTreeMap::new(),
                Err(e) => return Err(format!("could not read private messages: {e}")),
            }
        } else {
            BTreeMap::new()
        };
        Ok(Self { path, players })
    }

    pub fn queue(
        &mut self,
        to: &str,
        from: &str,
        text: &str,
        sent_at_ms: u64,
    ) -> Result<String, String> {
        if self
            .players
            .get(to)
            .is_some_and(|queue| queue.len() >= MAX_PER_PLAYER)
        {
            return Err("recipient's offline inbox is full".into());
        }
        let mut random = [0_u8; 16];
        getrandom::fill(&mut random)
            .map_err(|e| format!("secure random source unavailable: {e}"))?;
        let id = random
            .iter()
            .map(|b| format!("{b:02x}"))
            .collect::<String>();
        self.players.entry(to.to_owned()).or_default().push(Mail {
            id: id.clone(),
            from: from.to_owned(),
            text: text.to_owned(),
            sent_at_ms,
        });
        if let Err(error) = self.save() {
            if let Some(queue) = self.players.get_mut(to) {
                queue.pop();
                if queue.is_empty() {
                    self.players.remove(to);
                }
            }
            return Err(error);
        }
        Ok(id)
    }

    pub fn pending(&self, player: &str) -> Vec<(String, String, String, u64)> {
        self.players
            .get(player)
            .into_iter()
            .flatten()
            .map(|m| (m.id.clone(), m.from.clone(), m.text.clone(), m.sent_at_ms))
            .collect()
    }

    pub fn acknowledge(&mut self, player: &str, id: &str) -> Result<(), String> {
        let Some(queue) = self.players.get_mut(player) else {
            return Ok(());
        };
        let previous = queue.len();
        queue.retain(|m| m.id != id);
        if queue.len() == previous {
            return Ok(());
        }
        if queue.is_empty() {
            self.players.remove(player);
        }
        self.save()
    }

    fn save(&self) -> Result<(), String> {
        let Some(path) = &self.path else {
            return Ok(());
        };
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent)
                .map_err(|e| format!("could not create private message directory: {e}"))?;
        }
        let bytes = serde_json::to_vec(&FileData {
            version: VERSION,
            players: self.players.clone(),
        })
        .map_err(|e| format!("could not encode private messages: {e}"))?;
        if bytes.len() as u64 > MAX_FILE_BYTES {
            return Err("private message file exceeds 64 MiB".into());
        }
        let temp = path.with_file_name(format!(
            "{}.{}.tmp",
            path.file_name()
                .and_then(|n| n.to_str())
                .unwrap_or("sixm-private-messages.json"),
            std::process::id()
        ));
        let result = (|| {
            let mut file = fs::OpenOptions::new()
                .write(true)
                .create(true)
                .truncate(true)
                .open(&temp)
                .map_err(|e| format!("could not create private message temp file: {e}"))?;
            file.write_all(&bytes)
                .and_then(|()| file.sync_all())
                .map_err(|e| format!("could not write private messages: {e}"))?;
            replace_file(&temp, path)
                .map_err(|e| format!("could not replace private message file: {e}"))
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
    const MOVEFILE_REPLACE_EXISTING: u32 = 1;
    const MOVEFILE_WRITE_THROUGH: u32 = 8;
    #[link(name = "Kernel32")]
    unsafe extern "system" {
        fn MoveFileExW(existing: *const u16, replacement: *const u16, flags: u32) -> i32;
    }
    let from: Vec<u16> = temp.as_os_str().encode_wide().chain(Some(0)).collect();
    let to: Vec<u16> = path.as_os_str().encode_wide().chain(Some(0)).collect();
    if unsafe {
        MoveFileExW(
            from.as_ptr(),
            to.as_ptr(),
            MOVEFILE_REPLACE_EXISTING | MOVEFILE_WRITE_THROUGH,
        )
    } == 0
    {
        Err(io::Error::last_os_error())
    } else {
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn messages_survive_restart_until_the_recipient_acknowledges_them() {
        let path = std::env::temp_dir().join(format!(
            "sixm-mail-{}-{}.json",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let _ = fs::remove_file(&path);
        let mut mail = PrivateMessages::open(Some(path.clone())).unwrap();
        let id = mail.queue("recipient", "sender", "hello", 123).unwrap();
        drop(mail);

        let mut restarted = PrivateMessages::open(Some(path.clone())).unwrap();
        assert_eq!(
            restarted.pending("recipient"),
            vec![(id.clone(), "sender".into(), "hello".into(), 123)]
        );
        restarted.acknowledge("recipient", &id).unwrap();
        drop(restarted);

        let after_ack = PrivateMessages::open(Some(path.clone())).unwrap();
        assert!(after_ack.pending("recipient").is_empty());
        let _ = fs::remove_file(path);
    }
}
