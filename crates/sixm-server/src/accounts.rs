//! Per-server accounts and password hashes. This store is never shared with another server.
use argon2::{
    password_hash::{PasswordHash, PasswordHasher, PasswordVerifier, SaltString},
    Argon2,
};
use serde::{Deserialize, Serialize};
use std::{
    collections::BTreeMap,
    fs,
    io::Write,
    path::{Path, PathBuf},
};

#[derive(Clone, Serialize, Deserialize)]
struct Record {
    id: String,
    name: String,
    hash: String,
}
#[derive(Serialize, Deserialize)]
struct FileData {
    version: u32,
    users: BTreeMap<String, Record>,
}
pub struct AccountStore {
    path: Option<PathBuf>,
    users: BTreeMap<String, Record>,
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn registration_is_hashed_and_server_local_store_authenticates() {
        let dir = std::env::temp_dir().join(format!("sixm-account-{}", std::process::id()));
        let path = dir.join("accounts.json");
        let mut s = AccountStore::open(Some(path.clone())).unwrap();
        let (id, name) = s.authenticate("Alice", "long-password-123", true).unwrap();
        assert_eq!(name, "Alice");
        assert!(s.authenticate("alice", "long-password-123", false).is_ok());
        assert!(s
            .authenticate("Alice", "wrong-password-123", false)
            .is_err());
        drop(s);
        let bytes = fs::read(&path).unwrap();
        assert!(!String::from_utf8_lossy(&bytes).contains("long-password-123"));
        let mut s = AccountStore::open(Some(path)).unwrap();
        assert_eq!(
            s.authenticate("Alice", "long-password-123", false)
                .unwrap()
                .0,
            id
        );
        let _ = fs::remove_dir_all(dir);
    }
}
impl AccountStore {
    pub fn id_for_name(&self, name: &str) -> Option<String> {
        self.users
            .get(&name.trim().to_ascii_lowercase())
            .map(|r| r.id.clone())
    }
    pub fn contains_id(&self, id: &str) -> bool {
        self.users.values().any(|r| r.id == id)
    }
    pub fn name_for_id(&self, id: &str) -> Option<String> {
        self.users
            .values()
            .find(|r| r.id == id)
            .map(|r| r.name.clone())
    }
    pub fn open(path: Option<PathBuf>) -> Result<Self, String> {
        let users = match path.as_deref().map(fs::read).transpose() {
            Ok(Some(bytes)) => {
                let d: FileData = serde_json::from_slice(&bytes)
                    .map_err(|e| format!("invalid account store: {e}"))?;
                if d.version != 1 {
                    return Err("unsupported account store version".into());
                }
                d.users
            }
            Ok(None) => BTreeMap::new(),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => BTreeMap::new(),
            Err(e) => return Err(format!("could not read account store: {e}")),
        };
        Ok(Self { path, users })
    }
    pub fn authenticate(
        &mut self,
        name: &str,
        password: &str,
        register: bool,
    ) -> Result<(String, String), String> {
        let name = name.trim();
        if !(3..=24).contains(&name.len())
            || !name
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || b"_.-".contains(&b))
        {
            return Err("account name must be 3-24 ASCII letters, digits, '.', '_' or '-'".into());
        }
        if !(10..=128).contains(&password.len()) || password.chars().any(char::is_control) {
            return Err("account password must be 10-128 characters".into());
        }
        let key = name.to_ascii_lowercase();
        if let Some(record) = self.users.get(&key) {
            if register {
                return Err("account already exists".into());
            }
            let parsed = PasswordHash::new(&record.hash)
                .map_err(|_| "account store contains an invalid password hash")?;
            Argon2::default()
                .verify_password(password.as_bytes(), &parsed)
                .map_err(|_| "invalid account credentials")?;
            return Ok((record.id.clone(), record.name.clone()));
        }
        if !register {
            return Err("account does not exist; register this account first".into());
        }
        let mut salt = [0u8; 16];
        getrandom::fill(&mut salt).map_err(|e| format!("secure random source unavailable: {e}"))?;
        let salt = SaltString::encode_b64(&salt).map_err(|e| e.to_string())?;
        let hash = Argon2::default()
            .hash_password(password.as_bytes(), &salt)
            .map_err(|e| e.to_string())?
            .to_string();
        let mut id = [0u8; 16];
        getrandom::fill(&mut id).map_err(|e| format!("secure random source unavailable: {e}"))?;
        let id = id.iter().map(|b| format!("{b:02x}")).collect::<String>();
        self.users.insert(
            key,
            Record {
                id: id.clone(),
                name: name.to_string(),
                hash,
            },
        );
        self.save()?;
        Ok((id, name.to_string()))
    }
    fn save(&self) -> Result<(), String> {
        let Some(path) = &self.path else {
            return Ok(());
        };
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
        let bytes = serde_json::to_vec(&FileData {
            version: 1,
            users: self.users.clone(),
        })
        .map_err(|e| e.to_string())?;
        let temp = path.with_extension("json.tmp");
        let mut f = fs::File::create(&temp).map_err(|e| e.to_string())?;
        f.write_all(&bytes)
            .and_then(|_| f.sync_all())
            .map_err(|e| e.to_string())?;
        replace(&temp, path).map_err(|e| e.to_string())
    }
}
#[cfg(not(windows))]
fn replace(a: &Path, b: &Path) -> std::io::Result<()> {
    fs::rename(a, b)
}
#[cfg(windows)]
fn replace(a: &Path, b: &Path) -> std::io::Result<()> {
    if b.exists() {
        fs::remove_file(b)?;
    }
    fs::rename(a, b)
}
