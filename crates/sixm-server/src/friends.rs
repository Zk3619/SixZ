//! Server-local friend records, owned by account ID or anonymous player UUID.
use serde::{Deserialize, Serialize};
use sixm_protocol::FriendEntry;
use std::{collections::BTreeMap, fs, io::Write, path::PathBuf};
#[derive(Serialize, Deserialize)]
struct Data {
    version: u32,
    owners: BTreeMap<String, BTreeMap<String, FriendEntry>>,
}
pub struct Friends {
    path: Option<PathBuf>,
    owners: BTreeMap<String, BTreeMap<String, FriendEntry>>,
}
impl Friends {
    pub fn open(path: Option<PathBuf>) -> Result<Self, String> {
        let owners = match path.as_deref().map(fs::read).transpose() {
            Ok(Some(b)) => {
                let d: Data =
                    serde_json::from_slice(&b).map_err(|e| format!("invalid friends file: {e}"))?;
                if d.version != 1 {
                    return Err("unsupported friends file version".into());
                }
                d.owners
            }
            Ok(None) => BTreeMap::new(),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => BTreeMap::new(),
            Err(e) => return Err(e.to_string()),
        };
        Ok(Self { path, owners })
    }
    pub fn list(&self, owner: &str) -> Vec<FriendEntry> {
        self.owners
            .get(owner)
            .map(|x| x.values().cloned().collect())
            .unwrap_or_default()
    }
    pub fn get(&self, owner: &str, target: &str) -> Option<&FriendEntry> {
        self.owners.get(owner)?.get(target)
    }
    pub fn mutate(
        &mut self,
        owner: &str,
        target: &str,
        act: &str,
        value: &str,
        name: &str,
    ) -> Result<(), String> {
        if target.is_empty() || target.len() > 128 || target.chars().any(char::is_control) {
            return Err("invalid friend ID".into());
        }
        let entries = self.owners.entry(owner.into()).or_default();
        match act {
            "add" => {
                if entries.len() >= 1000 && !entries.contains_key(target) {
                    return Err("friend limit reached".into());
                }
                entries.entry(target.into()).or_insert(FriendEntry {
                    id: target.into(),
                    name: name.into(),
                    note: String::new(),
                    group: String::new(),
                    online: false,
                    blocked: false,
                });
            }
            "remove" => {
                entries.remove(target);
            }
            "block" => {
                let e = entries.entry(target.into()).or_insert(FriendEntry {
                    id: target.into(),
                    name: name.into(),
                    note: String::new(),
                    group: String::new(),
                    online: false,
                    blocked: false,
                });
                e.blocked = true;
            }
            "unblock" => {
                if let Some(e) = entries.get_mut(target) {
                    e.blocked = false
                }
            }
            "note" => {
                if value.len() > 256 {
                    return Err("friend note is too long".into());
                }
                let e = entries.get_mut(target).ok_or("add this friend first")?;
                e.note = value.into()
            }
            "group" => {
                if value.len() > 64 {
                    return Err("friend group is too long".into());
                }
                let e = entries.get_mut(target).ok_or("add this friend first")?;
                e.group = value.into()
            }
            _ => return Err("unsupported friend action".into()),
        }
        self.save()
    }
    fn save(&self) -> Result<(), String> {
        let Some(p) = &self.path else { return Ok(()) };
        if let Some(d) = p.parent() {
            fs::create_dir_all(d).map_err(|e| e.to_string())?
        }
        let b = serde_json::to_vec(&Data {
            version: 1,
            owners: self.owners.clone(),
        })
        .map_err(|e| e.to_string())?;
        let t = p.with_extension("json.tmp");
        let mut f = fs::File::create(&t).map_err(|e| e.to_string())?;
        f.write_all(&b)
            .and_then(|_| f.sync_all())
            .map_err(|e| e.to_string())?;
        if p.exists() {
            fs::remove_file(p).map_err(|e| e.to_string())?
        }
        fs::rename(t, p).map_err(|e| e.to_string())
    }
}
