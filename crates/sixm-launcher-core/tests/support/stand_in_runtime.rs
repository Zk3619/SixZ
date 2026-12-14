//! A stand-in for a game runtime, used by `tests/runtime.rs` and built only for it.
//!
//! It takes the command line the launcher gives a real runtime, prints what
//! it was given and ends. It runs no game and contains nothing of one. What
//! it does next is read from `stand-in.txt` in the folder it is started in:
//! `hold` keeps it running, `exit=<code>` sets how it ends.

use std::io::Write;

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let orders = std::fs::read_to_string("stand-in.txt").unwrap_or_default();
    println!("stand-in: started with: {}", args.join(" "));
    let config: serde_json::Value = std::fs::read("larp-launch.json")
        .ok()
        .and_then(|bytes| serde_json::from_slice(&bytes).ok())
        .unwrap_or_default();
    println!(
        "stand-in: game folder {}",
        config["gameDir"].as_str().unwrap_or("(not set)")
    );
    println!(
        "stand-in: mods {}",
        if config["noMods"].as_bool().unwrap_or(false) {
            "off"
        } else {
            "on"
        }
    );
    eprintln!("stand-in: a line on the error stream");
    // `ansi-report` makes the stand-in print a coloured, multi-line event like
    // the one zlarp writes when a frame stalls. Used by the launcher tests to
    // check that ANSI is stripped, the level is recovered, and the lines stay
    // together as one message.
    if orders.lines().any(|line| line.trim() == "ansi-report") {
        eprintln!(
            "\x1b[2m2026-12-13T13:12:21.211443Z\x1b[0m \x1b[33m WARN\x1b[0m \
             \x1b[2mlarp_gpu::stall\x1b[0m\x1b[2m:\x1b[0m stall: no frame begun for 20 s"
        );
        eprintln!("  stall: thread 24844 \"title-main\": Simulation at 0x0 for 20044 ms");
        eprintln!("  stall: pipelines: no creation running");
    }
    let _ = std::io::stdout().flush();
    if orders.lines().any(|line| line.trim() == "hold") {
        std::thread::sleep(std::time::Duration::from_secs(60));
    }
    let code = orders
        .lines()
        .find_map(|line| line.trim().strip_prefix("exit="))
        .and_then(|code| code.parse().ok())
        .unwrap_or(0);
    std::process::exit(code);
}
