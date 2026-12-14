use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use sixm_launcher_core::server_host::Host;
use sixm_launcher_core::session::Event;

#[test]
fn launcher_server_starts_bots_accepts_gm_commands_and_stops_cleanly() {
    let root = std::env::temp_dir().join(format!(
        "sixm-local-host-{}-{}",
        std::process::id(),
        Instant::now().elapsed().as_nanos()
    ));
    let lines = Arc::new(Mutex::new(Vec::<String>::new()));
    let captured = lines.clone();
    let sink = Arc::new(move |event: Event| {
        if let Event::Log { text, .. } = event {
            captured.lock().unwrap().push(text);
        }
    });
    let mut host =
        Host::start(root.join("data"), 0, "Friends Session", sink).expect("embedded server starts");
    assert!(host.snapshot().running);
    assert_ne!(host.snapshot().port, 0);
    assert_eq!(host.snapshot().bind_address, "0.0.0.0");
    assert!(!host.snapshot().addresses.is_empty());
    assert!(host
        .snapshot()
        .addresses
        .iter()
        .all(|address| address.ends_with(&format!(":{}", host.snapshot().port))));
    assert!(host
        .snapshot()
        .web_addresses
        .iter()
        .all(|address| address.starts_with("http://")));
    let cfg = std::fs::read_to_string(root.join("data/server.cfg")).unwrap();
    assert!(cfg.contains("endpoint_add_tcp \"0.0.0.0:"));

    host.command("bot add 2").unwrap();
    let deadline = Instant::now() + Duration::from_secs(5);
    while host.snapshot().bots != 2 && Instant::now() < deadline {
        std::thread::sleep(Duration::from_millis(50));
    }
    assert_eq!(
        host.snapshot().bots,
        2,
        "both headless clients must connect"
    );

    host.command("bot say 1 hello from test").unwrap();
    host.command("bot move 2 4 5 6").unwrap();
    host.command("bot list").unwrap();
    host.command("bot clear").unwrap();
    let deadline = Instant::now() + Duration::from_secs(5);
    while host.snapshot().bots != 0 && Instant::now() < deadline {
        std::thread::sleep(Duration::from_millis(50));
    }
    assert_eq!(host.snapshot().bots, 0);
    assert!(lines
        .lock()
        .unwrap()
        .iter()
        .any(|line| line.contains("Created 2 headless test client")));
    assert!(lines
        .lock()
        .unwrap()
        .iter()
        .any(|line| line.contains("bot 1:")));

    host.stop();
    assert!(!host.snapshot().running);
    let _ = std::fs::remove_dir_all(root);
}

#[test]
fn launcher_server_can_bind_an_explicit_interface() {
    let root = std::env::temp_dir().join(format!(
        "sixm-local-interface-{}-{}",
        std::process::id(),
        Instant::now().elapsed().as_nanos()
    ));
    let sink = Arc::new(|_event: Event| {});
    let mut host =
        Host::start_with_address(root.join("data"), "127.0.0.1", 0, "Loopback Session", sink)
            .expect("server binds explicit address");
    let snapshot = host.snapshot();
    assert_eq!(snapshot.bind_address, "127.0.0.1");
    assert_eq!(
        snapshot.addresses,
        vec![format!("127.0.0.1:{}", snapshot.port)]
    );
    assert!(snapshot
        .web_addresses
        .iter()
        .all(|address| address.starts_with("http://127.0.0.1:")));
    let cfg = std::fs::read_to_string(root.join("data/server.cfg")).unwrap();
    assert!(cfg.contains("endpoint_add_tcp \"127.0.0.1:0\""));
    host.stop();
    let _ = std::fs::remove_dir_all(root);
}
