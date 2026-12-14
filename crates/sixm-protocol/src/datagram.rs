//! The optional UDP state channel shared by SixM clients and servers.
//!
//! TCP/WebSocket remains the compatibility and control channel. UDP datagrams
//! carry only authenticated-by-session-token state frames and snapshots; a
//! client can therefore fall back to TCP without losing the connection.

const MAGIC: &[u8; 8] = b"SIXMUDP1";
const HELLO: u8 = 1;
const STATE: u8 = 2;
const SNAPSHOT: u8 = 3;
const MAX_TOKEN: usize = 128;

fn wrap(kind: u8, token: &str, payload: &[u8]) -> Option<Vec<u8>> {
    let token = token.as_bytes();
    if token.is_empty() || token.len() > MAX_TOKEN || payload.len() > u16::MAX as usize {
        return None;
    }
    let mut out = Vec::with_capacity(MAGIC.len() + 3 + token.len() + payload.len());
    out.extend_from_slice(MAGIC);
    out.push(kind);
    out.extend_from_slice(&(token.len() as u16).to_le_bytes());
    out.extend_from_slice(token);
    out.extend_from_slice(payload);
    Some(out)
}

fn unwrap(data: &[u8], expected_kind: u8) -> Option<(&str, &[u8])> {
    if data.len() < MAGIC.len() + 3
        || &data[..MAGIC.len()] != MAGIC
        || data[MAGIC.len()] != expected_kind
    {
        return None;
    }
    let offset = MAGIC.len() + 1;
    let token_len = u16::from_le_bytes([data[offset], data[offset + 1]]) as usize;
    let start = offset + 2;
    let end = start.checked_add(token_len)?;
    let token = std::str::from_utf8(data.get(start..end)?).ok()?;
    Some((token, data.get(end..)?))
}

/// Create the initial UDP association packet.
pub fn encode_hello(token: &str) -> Option<Vec<u8>> {
    wrap(HELLO, token, &[])
}

/// Decode a UDP association packet.
pub fn decode_hello(data: &[u8]) -> Option<&str> {
    let (token, payload) = unwrap(data, HELLO)?;
    payload.is_empty().then_some(token)
}

/// Wrap a regular client state frame for UDP transport.
pub fn encode_state(token: &str, state_frame: &[u8]) -> Option<Vec<u8>> {
    wrap(STATE, token, state_frame)
}

/// Decode a UDP client state frame.
pub fn decode_state(data: &[u8]) -> Option<(&str, &[u8])> {
    unwrap(data, STATE).filter(|(_, payload)| !payload.is_empty())
}

/// Wrap a server snapshot for UDP transport.
pub fn encode_snapshot(token: &str, snapshot: &[u8]) -> Option<Vec<u8>> {
    wrap(SNAPSHOT, token, snapshot)
}

/// Decode a UDP server snapshot.
pub fn decode_snapshot(data: &[u8]) -> Option<(&str, &[u8])> {
    unwrap(data, SNAPSHOT).filter(|(_, payload)| !payload.is_empty())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn datagrams_keep_token_and_payload_separate() {
        let packet = encode_state("token", b"payload").unwrap();
        assert_eq!(
            decode_state(&packet),
            Some(("token", b"payload".as_slice()))
        );
        assert!(decode_hello(&packet).is_none());
    }

    #[test]
    fn malformed_datagrams_are_rejected() {
        assert!(decode_hello(b"SIXMUDP1\x01").is_none());
        assert!(encode_hello(&"x".repeat(MAX_TOKEN + 1)).is_none());
    }
}
