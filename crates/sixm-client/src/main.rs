//! sixm-client: a headless client. It connects, runs the server's client-side
//! Lua, prints what happens, and takes commands from standard input.

use std::cell::Cell;
use std::io::BufRead;
use std::process::ExitCode;
use std::rc::Rc;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use sixm_client::{Client, ClientListener, ClientOptions, StateTransport, DEFAULT_PORT, VERSION};

const HELP: &str = "\
Usage: sixm-client [options]

  -H, --host <address>   server address            (default: 127.0.0.1)
  -p, --port <number>    server port               (default: 30120)
      --transport <kind>  state transport: tcp or udp (default: udp with tcp fallback)
  -n, --name <name>      player name               (default: Player)
      --password <value> server join password
      --room <name>      room to join              (default: lobby)
      --room-password <value> room password
      --model <hash>    ped model to publish (decimal or 0x hex); companions keep it
      --pos <x,y,z>      starting position         (default: 0,0,0)
      --wander           walk around at random
      --secure           connect with TLS (for servers behind a TLS reverse proxy)
      --bots <count>     load test: join as <count> wandering players named
                         <name>-1, <name>-2, ... and print statistics
      --companion [n]    test players that stand in front of whoever
                         is already in the world (default: 1, at most 8).
                         A line you type is chat from the first one;
                         /quit disconnects
      --spread <metres>  bots start within this distance of --pos  (default: 100)
      --ramp <per sec>   how fast the bots join                    (default: 50)
      --bot-scripts      bots run the server's client-side Lua too (default: off)
      --stay            keep companion clients connected when stdin closes
  -v, --version          print the version
  -h, --help             print this help

While connected, type a command and press Enter. Commands the server's
resources define (such as \"say hello\" or \"players\") work here, plus:

  /pos x y z     move to a position
  /list          list the players you know about
  /quit          disconnect
";

struct Args {
    options: ClientOptions,
    pos: Option<(f32, f32, f32)>,
    wander: bool,
    bots: u32,
    companions: u32,
    spread: f32,
    ramp: f32,
    bot_scripts: bool,
    stay: bool,
    /// Model override used by companions; `None` keeps the server profile's model.
    model: Option<u64>,
}

/// Most bots one process will run. Each is a full client with its own connection.
const MAX_BOTS: u32 = 10_000;

fn parse_pos(text: &str, separator: char) -> Option<(f32, f32, f32)> {
    let parts: Vec<f32> = text
        .split(separator)
        .filter(|p| !p.is_empty())
        .map(|p| p.trim().parse().ok())
        .collect::<Option<_>>()?;
    match parts[..] {
        [x, y, z] if x.is_finite() && y.is_finite() && z.is_finite() => Some((x, y, z)),
        _ => None,
    }
}

/// A ped hash is usually printed as hex; accept decimal too so a script can
/// pass either form without guessing.
fn parse_model(text: &str) -> Option<u64> {
    let text = text.trim();
    let value = match text.strip_prefix("0x").or_else(|| text.strip_prefix("0X")) {
        Some(hex) => u64::from_str_radix(hex, 16).ok()?,
        None => text.parse().ok()?,
    };
    (value != 0).then_some(value)
}

/// `Ok(None)` means the request was answered (help or version) and there is nothing to run.
fn parse_args(argv: impl Iterator<Item = String>) -> Result<Option<Args>, String> {
    let mut args = Args {
        options: ClientOptions::default(),
        pos: None,
        wander: false,
        bots: 0,
        companions: 0,
        spread: 100.0,
        ramp: 50.0,
        bot_scripts: false,
        stay: false,
        model: None,
    };
    let mut argv = argv.peekable();
    while let Some(arg) = argv.next() {
        let (flag, inline) = match arg.split_once('=') {
            Some((f, v)) if f.starts_with("--") => (f.to_string(), Some(v.to_string())),
            _ => (arg.clone(), None),
        };
        let mut value = |name: &str| {
            inline
                .clone()
                .or_else(|| argv.next())
                .ok_or(format!("{name} needs a value"))
        };
        match flag.as_str() {
            "-h" | "--help" => {
                print!("SixM headless client {VERSION}\n\n{HELP}");
                return Ok(None);
            }
            "-v" | "--version" => {
                println!("{VERSION}");
                return Ok(None);
            }
            "-H" | "--host" => args.options.host = value("--host")?,
            "-n" | "--name" => args.options.name = value("--name")?,
            "--password" => args.options.password = Some(value("--password")?),
            "--room" => args.options.room = Some(value("--room")?),
            "--room-password" => args.options.room_password = Some(value("--room-password")?),
            "--model" => {
                args.model = Some(
                    parse_model(&value("--model")?)
                        .ok_or("--model must be a non-zero decimal or 0x hex hash")?,
                );
            }
            "-p" | "--port" => {
                args.options.port = value("--port")?
                    .parse()
                    .map_err(|_| "--port must be a number from 1 to 65535".to_string())?;
            }
            "--transport" => {
                args.options.state_transport = match value("--transport")?.as_str() {
                    "tcp" => StateTransport::Tcp,
                    "udp" => StateTransport::Udp,
                    _ => return Err("--transport must be tcp or udp".to_string()),
                };
            }
            "--pos" => {
                let text = value("--pos")?;
                args.pos = Some(
                    parse_pos(&text, ',')
                        .ok_or("--pos expects three numbers, e.g. --pos 10,20,0")?,
                );
            }
            "--wander" => args.wander = true,
            "--bots" => {
                args.bots = value("--bots")?
                    .parse()
                    .ok()
                    .filter(|n| (1..=MAX_BOTS).contains(n))
                    .ok_or(format!("--bots must be a number from 1 to {MAX_BOTS}"))?;
            }
            "--companion" => {
                let count = match inline {
                    Some(text) => text,
                    None => match argv.peek() {
                        Some(next) if next.parse::<u32>().is_ok() => {
                            argv.next().unwrap_or_default()
                        }
                        _ => "1".to_string(),
                    },
                };
                args.companions = count
                    .parse()
                    .ok()
                    .filter(|n| (1..=8).contains(n))
                    .ok_or("--companion takes a count from 1 to 8".to_string())?;
            }
            "--spread" => {
                args.spread = value("--spread")?
                    .parse()
                    .ok()
                    .filter(|m: &f32| m.is_finite() && *m >= 0.0)
                    .ok_or("--spread must be a distance in metres, 0 or more")?;
            }
            "--ramp" => {
                args.ramp = value("--ramp")?
                    .parse()
                    .ok()
                    .filter(|r: &f32| r.is_finite() && *r > 0.0)
                    .ok_or("--ramp must be a number of bots per second, above 0")?;
            }
            "--bot-scripts" => args.bot_scripts = true,
            "--stay" => args.stay = true,
            "--secure" => args.options.secure = true,
            other => return Err(format!("unknown option {other}")),
        }
    }
    if args.options.port == 0 {
        args.options.port = DEFAULT_PORT;
    }
    if args.bots > 0 && args.companions > 0 {
        return Err("use either --bots or --companion".to_string());
    }
    Ok(Some(args))
}

/// Where companion `index` of `count` stands, 7 m in front of a player facing
/// `heading` (0 looks along +Y, the same yaw as the in-game camera). One
/// companion stands on that line. Several share it, stepped across the view.
fn companion_pose(
    x: f32,
    y: f32,
    z: f32,
    heading: f32,
    index: u32,
    count: u32,
) -> (f32, f32, f32, f32) {
    let count = count.max(1);
    let turn = if count == 1 {
        0.0
    } else {
        let mid = (count as f32 - 1.0) * 0.5;
        (index as f32 - mid) * 0.9 / (count as f32 - 1.0)
    };
    let (s, c) = (heading.to_radians() + turn).sin_cos();
    (x + s * 7.0, y + c * 7.0, z, heading)
}

/// A slowly turning walk, as a stand-in for a player moving about.
struct Walk {
    heading: Cell<f32>,
    last_step: Cell<Instant>,
    /// xorshift state; good enough for a random walk.
    rng: Cell<u64>,
}

impl Walk {
    fn new(seed: u64) -> Walk {
        let seed = seed | 1;
        Walk {
            heading: Cell::new((seed % 360) as f32),
            last_step: Cell::new(Instant::now()),
            rng: Cell::new(seed),
        }
    }

    /// Uniform in [0, 1).
    fn random(&self) -> f32 {
        let mut x = self.rng.get();
        x ^= x << 13;
        x ^= x >> 7;
        x ^= x << 17;
        self.rng.set(x);
        (x >> 40) as f32 / (1u64 << 24) as f32
    }

    fn step(&self, client: &Client) {
        const SPEED: f32 = 4.0; // metres per second
        let dt = self
            .last_step
            .replace(Instant::now())
            .elapsed()
            .as_secs_f32();
        let heading = (self.heading.get() + (self.random() - 0.5) * 400.0 * dt).rem_euclid(360.0);
        self.heading.set(heading);
        let (sin, cos) = heading.to_radians().sin_cos();
        client.update_state(|s| {
            s.vx = cos * SPEED;
            s.vy = sin * SPEED;
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.heading = heading;
        });
    }
}

/// Prints what happens and, with `--wander`, walks the player about.
struct Terminal {
    wander: bool,
    walk: Walk,
    done: Cell<Option<tokio::sync::oneshot::Sender<()>>>,
}

/// One load-test player: walks, prints nothing, and notes when it is dropped.
struct Bot {
    walk: Walk,
    dropped: Cell<bool>,
}

impl ClientListener for Bot {
    fn tick(&self, client: &Client) {
        self.walk.step(client);
    }

    fn disconnected(&self, _reason: &str) {
        self.dropped.set(true);
    }
}

impl ClientListener for Terminal {
    fn print(&self, line: &str) {
        println!("{line}");
    }

    fn player_joined(&self, id: u16, name: &str) {
        println!("* {name} (#{id}) joined");
    }

    fn player_left(&self, id: u16, name: &str, reason: &str) {
        if reason.is_empty() {
            println!("* {name} (#{id}) left");
        } else {
            println!("* {name} (#{id}) left: {reason}");
        }
    }

    fn tick(&self, client: &Client) {
        if self.wander {
            self.walk.step(client);
        }
    }

    fn disconnected(&self, reason: &str) {
        println!("disconnected: {reason}");
        if let Some(done) = self.done.take() {
            let _ = done.send(());
        }
    }
}

fn handle_line(client: &Client, line: &str) {
    let raw = line.trim();
    if raw.is_empty() {
        return;
    }
    let bare = raw.strip_prefix('/').unwrap_or(raw);
    let (command, rest) = bare.split_once(char::is_whitespace).unwrap_or((bare, ""));
    match command {
        "quit" | "exit" => client.disconnect("Quit."),
        "pos" => match parse_pos(rest, ' ') {
            Some((x, y, z)) => {
                client.set_coords(x, y, z);
                println!("moved to {x}, {y}, {z}");
            }
            None => println!("usage: /pos x y z"),
        },
        "list" => {
            println!("#{} {} (you)", client.id(), client.name());
            for p in client.players() {
                match p.state {
                    Some(s) => {
                        println!("#{} {} at {:.1}, {:.1}, {:.1}", p.id, p.name, s.x, s.y, s.z)
                    }
                    None => println!("#{} {} (out of range)", p.id, p.name),
                }
            }
        }
        _ => client.execute_command(raw),
    }
}

/// What the bots that are still connected measure right now.
#[derive(Debug, Default, PartialEq)]
struct SwarmStats {
    connected: usize,
    dropped: usize,
    ping_avg: f64,
    ping_max: i32,
    /// How many other players the average bot has in streaming range.
    streamed_avg: f64,
    /// Snapshot bytes the connected bots have received, all together.
    snapshot_bytes: u64,
}

fn swarm_stats(bots: &[(Client, Rc<Bot>)]) -> SwarmStats {
    let mut stats = SwarmStats::default();
    let (mut ping_sum, mut ping_count, mut streamed) = (0i64, 0i64, 0usize);
    for (client, bot) in bots {
        if bot.dropped.get() || !client.is_connected() {
            stats.dropped += 1;
            continue;
        }
        stats.connected += 1;
        let ping = client.ping();
        if ping >= 0 {
            ping_sum += i64::from(ping);
            ping_count += 1;
            stats.ping_max = stats.ping_max.max(ping);
        }
        stats.snapshot_bytes += client.snapshot_bytes();
        streamed += client
            .players()
            .iter()
            .filter(|p| p.state.is_some())
            .count();
    }
    if ping_count > 0 {
        stats.ping_avg = ping_sum as f64 / ping_count as f64;
    }
    if stats.connected > 0 {
        stats.streamed_avg = streamed as f64 / stats.connected as f64;
    }
    stats
}

/// One player that stands beside the first streamed person and can speak.
struct Companion {
    index: u32,
    count: u32,
    dropped: Cell<bool>,
    placed: Cell<bool>,
    model: Option<u64>,
}

impl ClientListener for Companion {
    fn tick(&self, client: &Client) {
        let Some(target) = client.players().into_iter().find(|p| p.state.is_some()) else {
            return;
        };
        let Some(state) = target.state else {
            return;
        };
        let (x, y, z, heading) = companion_pose(
            state.x,
            state.y,
            state.z,
            state.heading,
            self.index,
            self.count,
        );
        if !self.placed.replace(true) {
            println!(
                "companion {} is beside {} at {x:.0}, {y:.0}, {z:.0}",
                self.index + 1,
                target.name
            );
        }
        // Keep the welcome profile model — replacing the whole state with
        // EntityState::default() used to clear it to zero, so in-game hosts
        // only drew a coloured mark instead of spawning a ped. `--model`
        // overrides it with the random model the host picked for this player.
        client.update_state(|state| {
            if let Some(model) = self.model {
                state.model = model;
            }
            state.x = x;
            state.y = y;
            state.z = z;
            state.heading = heading;
            state.vx = 0.0;
            state.vy = 0.0;
            state.vz = 0.0;
        });
    }

    fn disconnected(&self, _reason: &str) {
        self.dropped.set(true);
    }

    fn print(&self, line: &str) {
        if self.index == 0 {
            println!("{line}");
        }
    }
}

/// `--companion`: a few players around whoever is already in the world.
async fn run_companions(args: Args) -> ExitCode {
    println!(
        "joining {}:{} as {} companion(s) named {}-1 ..",
        args.options.host, args.options.port, args.companions, args.options.name
    );
    if !args.stay {
        println!("type a line to say it as the first companion; /quit leaves");
    }
    let mut clients = Vec::new();
    for n in 0..args.companions {
        let options = ClientOptions {
            name: format!("{}-{}", args.options.name, n + 1),
            run_scripts: true,
            ..args.options.clone()
        };
        let bot = Rc::new(Companion {
            index: n,
            count: args.companions,
            dropped: Cell::new(false),
            placed: Cell::new(false),
            model: args.model,
        });
        match Client::connect(options, bot.clone()).await {
            Ok(client) => {
                client.emit_net("chat:send", vec![serde_json::Value::from("I'm here")]);
                clients.push((client, bot));
            }
            Err(reason) => {
                eprintln!("companion {} could not join: {reason}", n + 1);
                return ExitCode::FAILURE;
            }
        }
    }
    let (lines_tx, mut lines) = tokio::sync::mpsc::unbounded_channel::<String>();
    std::thread::spawn(move || {
        let stdin = std::io::stdin();
        for line in stdin.lock().lines() {
            let Ok(line) = line else { break };
            if lines_tx.send(line).is_err() {
                break;
            }
        }
    });
    loop {
        tokio::select! {
            line = lines.recv(), if !args.stay => {
                let Some(line) = line else { break };
                let line = line.trim().to_string();
                if line.is_empty() {
                    continue;
                }
                let Some((client, _)) = clients.first() else { break };
                if line == "/quit" || line == "/exit" {
                    break;
                }
                if let Some(rest) = line.strip_prefix('/') {
                    client.execute_command(rest);
                } else {
                    client.emit_net("chat:send", vec![serde_json::Value::from(line)]);
                }
            }
            _ = tokio::signal::ctrl_c() => break,
        }
    }
    for (client, _) in &clients {
        client.disconnect("Quit.");
    }
    tokio::time::sleep(Duration::from_millis(200)).await;
    ExitCode::SUCCESS
}

/// `--bots`: join as many players and report how the server copes.
async fn run_swarm(args: Args, seed: u64) -> ExitCode {
    let (cx, cy, cz) = args.pos.unwrap_or((0.0, 0.0, 0.0));
    let placement = Walk::new(seed);
    let mut bots: Vec<(Client, Rc<Bot>)> = Vec::new();
    let mut refused = 0u32;
    let mut last_refusal = String::new();
    let gap = Duration::from_secs_f32(1.0 / args.ramp);
    println!(
        "joining {}:{} with {} bot(s), {} per second",
        args.options.host, args.options.port, args.bots, args.ramp
    );
    for n in 1..=args.bots {
        let options = ClientOptions {
            name: format!("{}-{n}", args.options.name),
            run_scripts: args.bot_scripts,
            ..args.options.clone()
        };
        let bot = Rc::new(Bot {
            walk: Walk::new(seed.wrapping_mul(u64::from(n)).wrapping_add(u64::from(n))),
            dropped: Cell::new(false),
        });
        match Client::connect(options, bot.clone()).await {
            Ok(client) => {
                // Uniform over a disc, so the crowd is as dense at the edge as in the middle.
                let (angle, radius) = (
                    placement.random() * std::f32::consts::TAU,
                    placement.random().sqrt() * args.spread,
                );
                client.set_coords(cx + angle.cos() * radius, cy + angle.sin() * radius, cz);
                bots.push((client, bot));
            }
            Err(reason) => {
                refused += 1;
                last_refusal = reason;
            }
        }
        tokio::select! {
            _ = tokio::time::sleep(gap) => {}
            _ = tokio::signal::ctrl_c() => break,
        }
    }
    if refused > 0 {
        println!("{refused} bot(s) could not join; the last reason: {last_refusal}");
    }
    if bots.is_empty() {
        return ExitCode::FAILURE;
    }

    let mut report = tokio::time::interval(Duration::from_secs(5));
    report.tick().await;
    let mut last = (swarm_stats(&bots).snapshot_bytes, Instant::now());
    loop {
        tokio::select! {
            _ = report.tick() => {
                let s = swarm_stats(&bots);
                // Snapshot traffic per bot over the last report, in kB/s.
                let seconds = last.1.elapsed().as_secs_f64().max(0.001);
                let per_bot = s.snapshot_bytes.saturating_sub(last.0) as f64
                    / seconds
                    / s.connected.max(1) as f64
                    / 1000.0;
                last = (s.snapshot_bytes, Instant::now());
                println!(
                    "bots: {} connected, {} dropped | ping avg {:.1} ms, max {} ms | each sees {:.1} player(s), receives {:.1} kB/s",
                    s.connected, s.dropped, s.ping_avg, s.ping_max, s.streamed_avg, per_bot
                );
                if s.connected == 0 {
                    println!("every bot was dropped");
                    return ExitCode::FAILURE;
                }
            }
            _ = tokio::signal::ctrl_c() => break,
        }
    }
    for (client, _) in &bots {
        client.disconnect("Quit.");
    }
    // Let the close frames leave before the runtime goes away.
    tokio::time::sleep(Duration::from_millis(200)).await;
    ExitCode::SUCCESS
}

fn main() -> ExitCode {
    let args = match parse_args(std::env::args().skip(1)) {
        Ok(Some(args)) => args,
        Ok(None) => return ExitCode::SUCCESS,
        Err(message) => {
            eprint!("{message}\n\n{HELP}");
            return ExitCode::from(2);
        }
    };

    let runtime = match tokio::runtime::Builder::new_current_thread()
        .enable_all()
        .build()
    {
        Ok(runtime) => runtime,
        Err(e) => {
            eprintln!("could not start the async runtime: {e}");
            return ExitCode::FAILURE;
        }
    };
    let local = tokio::task::LocalSet::new();
    local.block_on(&runtime, async move {
        let (done_tx, mut done) = tokio::sync::oneshot::channel();
        let seed = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_nanos() as u64)
            .unwrap_or(1)
            | 1;
        if args.bots > 0 {
            return run_swarm(args, seed).await;
        }
        if args.companions > 0 {
            return run_companions(args).await;
        }
        let terminal = Rc::new(Terminal {
            wander: args.wander,
            walk: Walk::new(seed),
            done: Cell::new(Some(done_tx)),
        });

        let (host, port) = (args.options.host.clone(), args.options.port);
        let client = match Client::connect(args.options, terminal).await {
            Ok(client) => client,
            Err(reason) => {
                eprintln!("could not join {host}:{port}: {reason}");
                return ExitCode::FAILURE;
            }
        };
        if let Some((x, y, z)) = args.pos {
            client.set_coords(x, y, z);
        }
        println!(
            "joined \"{}\" as {} (#{}), {} other player(s) online",
            client.server_name(),
            client.name(),
            client.id(),
            client.players().len()
        );

        // Standard input is read on its own thread; lines are handed to the client's thread.
        let (line_tx, mut lines) = tokio::sync::mpsc::unbounded_channel::<String>();
        std::thread::spawn(move || {
            for line in std::io::stdin().lock().lines() {
                let Ok(line) = line else { break };
                if line_tx.send(line).is_err() {
                    break;
                }
            }
        });

        let mut input_open = true;
        loop {
            tokio::select! {
                line = lines.recv(), if input_open => match line {
                    Some(line) => handle_line(&client, &line),
                    // Standard input ended (no terminal attached): stay connected.
                    None => input_open = false,
                },
                _ = &mut done => break,
                _ = tokio::signal::ctrl_c() => client.disconnect("Quit."),
            }
        }
        ExitCode::SUCCESS
    })
}

#[cfg(test)]
mod tests {
    use super::companion_pose;

    #[test]
    fn companion_cli_keeps_its_password_and_stays_without_stdin() {
        let args = super::parse_args(
            [
                "--companion".to_string(),
                "1".to_string(),
                "--password".to_string(),
                "secret".to_string(),
                "--stay".to_string(),
            ]
            .into_iter(),
        )
        .unwrap()
        .unwrap();
        assert_eq!(args.options.password.as_deref(), Some("secret"));
        assert!(args.stay);
        assert_eq!(args.companions, 1);
    }

    #[test]
    fn cli_accepts_room_and_room_password() {
        let args = super::parse_args(
            [
                "--room".to_string(),
                "friends".to_string(),
                "--room-password".to_string(),
                "secret".to_string(),
            ]
            .into_iter(),
        )
        .unwrap()
        .unwrap();
        assert_eq!(args.options.room.as_deref(), Some("friends"));
        assert_eq!(args.options.room_password.as_deref(), Some("secret"));
    }

    #[test]
    fn cli_accepts_a_hex_or_decimal_model_override() {
        let hex = super::parse_args(
            ["--model".to_string(), "0x95460bfdb3907738".to_string()].into_iter(),
        )
        .unwrap()
        .unwrap();
        assert_eq!(hex.model, Some(0x9546_0bfd_b390_7738));

        let decimal = super::parse_args(["--model=42".to_string()].into_iter())
            .unwrap()
            .unwrap();
        assert_eq!(decimal.model, Some(42));

        assert!(super::parse_args(["--model".to_string(), "0".to_string()].into_iter()).is_err());
    }

    #[test]
    fn one_companion_stands_ahead_of_the_player() {
        let (x, y, _, heading) = companion_pose(10.0, 20.0, 1.0, 0.0, 0, 1);
        assert!((x - 10.0).abs() < 0.01, "{x}");
        assert!((y - 27.0).abs() < 0.01, "{y}");
        assert_eq!(heading, 0.0);
    }

    #[test]
    fn two_companions_stand_ahead_on_either_side() {
        let (left_x, left_y, _, _) = companion_pose(0.0, 0.0, 0.0, 0.0, 0, 2);
        let (right_x, right_y, _, _) = companion_pose(0.0, 0.0, 0.0, 0.0, 1, 2);
        assert!(left_y > 4.0 && right_y > 4.0, "{left_y} {right_y}");
        assert!(left_x * right_x < 0.0, "{left_x} {right_x}");
    }
}
