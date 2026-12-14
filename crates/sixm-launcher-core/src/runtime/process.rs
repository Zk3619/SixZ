//! A started runtime: its process, what it prints, and how it ended.
//!
//! The runtime is a separate program. Its output is copied to a log file of
//! the launcher's own and, message by message, to the console; nothing is sent to it.
//!
//! Runtimes colour their logs with ANSI escapes (tracing writes e.g.
//! `\x1b[33m WARN\x1b[0m`). The escapes are parsed, not merely filtered: the
//! colour tells us the level, and dropping only the ESC byte would leave
//! `[33m` / `[0m` fragments that split one message into pieces. A message that
//! spans several physical lines (a stall report, an exception backtrace) is
//! joined and sent as one event, so it keeps its context, its single prefix and
//! its place in the rate limit.

use std::fs::File;
use std::io::{BufRead, BufReader, Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use super::LaunchPlan;
use crate::session::{Event, Level, Sink};

/// Messages shown in the console per second. A runtime can print far more than a
/// person reads; the rest is only in the log file.
const LINES_PER_SECOND: u32 = 40;
/// The longest message shown or written. A joined backtrace counts as one message.
const MAX_LINE: usize = 4000;
/// Log files kept per runtime.
const LOGS_KEPT: usize = 10;

/// Keep a console program from opening a console window of its own.
pub fn no_window(command: &mut Command) {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        command.creation_flags(CREATE_NO_WINDOW);
    }
    #[cfg(not(windows))]
    let _ = command;
}

/// A runtime that was started and may still be running.
pub struct Running {
    pub label: &'static str,
    pub log: PathBuf,
    child: Arc<Mutex<Child>>,
    ended: Arc<AtomicBool>,
}

impl Running {
    pub fn is_running(&self) -> bool {
        !self.ended.load(Ordering::SeqCst)
    }

    /// Stop the runtime's process. The game it runs ends with it.
    pub fn stop(&self) {
        if self.is_running() {
            let _ = self.child.lock().unwrap_or_else(|e| e.into_inner()).kill();
        }
    }
}

impl Drop for Running {
    /// The launcher holds the pipes the runtime writes to, so a runtime is not left behind.
    fn drop(&mut self) {
        self.stop();
    }
}

/// Delete all but the newest logs of one runtime.
fn prune(folder: &Path, prefix: &str) {
    let Ok(entries) = std::fs::read_dir(folder) else {
        return;
    };
    let mut logs: Vec<PathBuf> = entries
        .flatten()
        .map(|entry| entry.path())
        .filter(|path| {
            path.file_name()
                .and_then(|name| name.to_str())
                .is_some_and(|name| name.starts_with(prefix) && name.ends_with(".log"))
        })
        .collect();
    logs.sort();
    let extra = logs.len().saturating_sub(LOGS_KEPT);
    for old in logs.into_iter().take(extra) {
        let _ = std::fs::remove_file(old);
    }
}

/// One physical line after its escape sequences are removed, with the level
/// those sequences (or the line's level word) told us about.
struct CleanLine {
    text: String,
    level: Option<Level>,
}

fn rank(level: Level) -> u8 {
    match level {
        Level::Error => 3,
        Level::Warn => 2,
        Level::Info | Level::Script | Level::Input => 1,
    }
}

fn higher(a: Level, b: Level) -> Level {
    if rank(a) >= rank(b) {
        a
    } else {
        b
    }
}

/// The foreground colour of an SGR sequence, as a log level. Attribute codes
/// (dim, bold, reset, default colour) say nothing about severity and are
/// ignored; bright variants are included.
fn sgr_level(params: &[u8]) -> Option<Level> {
    let mut found: Option<Level> = None;
    for param in params.split(|byte| *byte == b';') {
        let code: u16 = match std::str::from_utf8(param)
            .ok()
            .and_then(|text| text.parse().ok())
        {
            Some(code) => code,
            None => continue,
        };
        let level = match code {
            31 | 91 => Level::Error,
            33 | 93 => Level::Warn,
            32 | 92 | 34 | 94 | 35 | 95 | 36 | 96 => Level::Info,
            _ => continue,
        };
        found = Some(found.map_or(level, |current: Level| higher(current, level)));
    }
    found
}

/// The level word of a plain (uncoloured) line: tracing prints
/// `2026-...Z  WARN target: message`, so it is in the first few words.
fn word_level(text: &str) -> Option<Level> {
    for word in text.split_whitespace().take(3) {
        let level = match word {
            "ERROR" | "FATAL" => Level::Error,
            "WARN" | "WARNING" => Level::Warn,
            "INFO" | "DEBUG" | "TRACE" => Level::Info,
            _ => continue,
        };
        return Some(level);
    }
    None
}

/// Strip ANSI escapes from one physical line and recover its level. A line can
/// carry several sequences (dim timestamp, coloured level word, reset); the
/// first one that names a level wins, so colour in the message body cannot
/// change how the event is shown.
fn clean_ansi(raw: &str) -> CleanLine {
    let bytes = raw.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut level: Option<Level> = None;
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] != 0x1b {
            // Tabs keep the indentation that marks a continuation line; all
            // other control characters are dropped.
            if bytes[i] == b'\t' || bytes[i] >= 0x20 {
                out.push(bytes[i]);
            }
            i += 1;
            continue;
        }
        match bytes.get(i + 1) {
            Some(b'[') => {
                // CSI: parameters and intermediates, then one final byte.
                let start = i + 2;
                let mut end = start;
                while end < bytes.len() && !(0x40..0x7f).contains(&bytes[end]) {
                    end += 1;
                }
                if end < bytes.len() {
                    if bytes[end] == b'm' && level.is_none() {
                        level = sgr_level(&bytes[start..end]);
                    }
                    i = end + 1;
                } else {
                    i = bytes.len();
                }
            }
            Some(b']') => {
                // OSC: ends at BEL or ST.
                let mut end = i + 2;
                while end < bytes.len() {
                    if bytes[end] == 0x07 {
                        end += 1;
                        break;
                    }
                    if bytes[end] == 0x1b && bytes.get(end + 1) == Some(&b'\\') {
                        end += 2;
                        break;
                    }
                    end += 1;
                }
                i = end;
            }
            Some(_) => i += 2, // ESC followed by one byte, e.g. ESC c
            None => i += 1,
        }
    }
    let text = String::from_utf8_lossy(&out).into_owned();
    let level = level.or_else(|| word_level(&text));
    CleanLine { text, level }
}

/// How long a message waits for possible continuation lines before it is sent.
/// Continuations follow in the same write, so this costs nothing in practice;
/// it only bounds how long a lone last line can sit in the buffer.
const JOIN_WINDOW: Duration = Duration::from_millis(100);

/// Joins the physical lines of one message. Runtimes indent the lines that
/// continue an event (a stall report, an exception backtrace); each such
/// message goes to the console once, with one prefix, instead of being split
/// into lines that can be held back by the rate limit.
struct Joiner {
    pending: Option<(String, Level)>,
    /// When the pending message arrived, so a lone last line is not held until
    /// the process ends.
    pending_at: Option<Instant>,
}

impl Joiner {
    fn new() -> Self {
        Self {
            pending: None,
            pending_at: None,
        }
    }

    /// Add a physical line. Returns a finished message when the new line begins
    /// a different one.
    fn push(&mut self, line: CleanLine, default: Level) -> Option<(String, Level)> {
        let level = line.level.unwrap_or(default);
        let continuation = line
            .text
            .chars()
            .next()
            .is_some_and(|c| c == ' ' || c == '\t');
        if let Some((text, seen)) = self.pending.as_mut() {
            if continuation || line.text.is_empty() {
                text.push('\n');
                text.push_str(&line.text);
                *seen = higher(*seen, level);
                return None;
            }
        }
        let completed = self.pending.take();
        if !line.text.is_empty() {
            self.pending = Some((line.text, level));
            self.pending_at = Some(Instant::now());
        } else {
            self.pending_at = None;
        }
        completed
    }

    /// Send a pending message that has waited long enough for continuations.
    fn flush_if_stale(&mut self) -> Option<(String, Level)> {
        let waited = self.pending_at?.elapsed();
        (waited >= JOIN_WINDOW).then(|| {
            self.pending_at = None;
            self.pending.take()
        })?
    }

    /// The last message, once the stream is over.
    fn finish(&mut self) -> Option<(String, Level)> {
        self.pending_at = None;
        self.pending.take()
    }
}

struct Output {
    label: &'static str,
    sink: Sink,
    file: Mutex<File>,
    /// The second being counted, and the messages shown and held back in it.
    rate: Mutex<(Instant, u32, u32)>,
}

impl Output {
    /// Write one whole message: every line of it to the log file, and the
    /// message as a single event to the console (subject to the rate limit).
    fn line(&self, text: &str, level: Level) {
        // ANSI is gone; keep tabs and newlines that hold the message's shape.
        let text: String = text.chars().take(MAX_LINE).collect();
        {
            let mut file = self.file.lock().unwrap_or_else(|e| e.into_inner());
            let _ = writeln!(file, "{text}");
        }
        let held = {
            let mut rate = self.rate.lock().unwrap_or_else(|e| e.into_inner());
            if rate.0.elapsed() >= Duration::from_secs(1) {
                let held = rate.2;
                *rate = (Instant::now(), 0, 0);
                if held > 0 {
                    self.say(
                        Level::Info,
                        format!("({held} more message(s) are in the log file)"),
                    );
                }
            }
            if rate.1 >= LINES_PER_SECOND {
                rate.2 += 1;
                true
            } else {
                rate.1 += 1;
                false
            }
        };
        if !held {
            self.say(level, text);
        }
    }

    fn say(&self, level: Level, text: String) {
        (self.sink)(Event::Log {
            level,
            text: format!("[{}] {text}", self.label),
        });
    }

    fn copy(self: Arc<Self>, stream: impl Read + Send + 'static, level: Level) {
        // The reader blocks on the pipe; the joiner needs a timer so a lone
        // last line is still sent while the runtime stays running.
        let (tx, rx) = std::sync::mpsc::channel::<CleanLine>();
        std::thread::spawn(move || {
            let mut reader = BufReader::new(stream);
            let mut bytes = Vec::new();
            // Lines are read as bytes: a runtime's output need not be valid UTF-8.
            while matches!(reader.read_until(b'\n', &mut bytes), Ok(n) if n > 0) {
                let raw = String::from_utf8_lossy(&bytes);
                let clean = clean_ansi(raw.trim_end_matches(['\r', '\n']));
                if tx.send(clean).is_err() {
                    break;
                }
                bytes.clear();
            }
        });
        std::thread::spawn(move || {
            let mut joiner = Joiner::new();
            loop {
                match rx.recv_timeout(JOIN_WINDOW / 2) {
                    Ok(clean) => {
                        if let Some((text, level)) = joiner.push(clean, level) {
                            self.line(&text, level);
                        }
                    }
                    Err(std::sync::mpsc::RecvTimeoutError::Timeout) => {
                        if let Some((text, level)) = joiner.flush_if_stale() {
                            self.line(&text, level);
                        }
                    }
                    Err(std::sync::mpsc::RecvTimeoutError::Disconnected) => break,
                }
            }
            if let Some((text, level)) = joiner.finish() {
                self.line(&text, level);
            }
        });
    }
}

/// Start what `plan` describes. `logs` is the launcher's own log folder, and
/// `ended` is called once with the exit code when the process is gone.
pub fn start(
    plan: &LaunchPlan,
    label: &'static str,
    logs: &Path,
    stamp: u64,
    sink: Sink,
    ended: impl FnOnce(Option<i32>) + Send + 'static,
) -> Result<Running, String> {
    for folder in &plan.create_dirs {
        std::fs::create_dir_all(folder)
            .map_err(|e| format!("could not make {}: {e}", folder.display()))?;
    }
    std::fs::create_dir_all(logs).map_err(|e| format!("could not make the log folder: {e}"))?;
    let prefix = format!("runtime-{}-", label.to_ascii_lowercase().replace(' ', "-"));
    let log = logs.join(format!("{prefix}{stamp}.log"));
    let mut file =
        File::create(&log).map_err(|e| format!("could not write {}: {e}", log.display()))?;
    let _ = writeln!(
        file,
        "# started by the SixM launcher: {}",
        plan.command_line()
    );
    for (key, value) in &plan.env {
        let _ = writeln!(file, "# {key}={value}");
    }
    prune(logs, &prefix);

    let mut command = Command::new(&plan.program);
    // Graphics overrides inherited from an old .cmd would lock the corresponding F10 options.
    // Launch choices are in files; preserve only the dependency/path plumbing supplied by the plan.
    for (key, _) in std::env::vars_os() {
        if key
            .to_string_lossy()
            .to_ascii_uppercase()
            .starts_with("LARP_")
        {
            command.env_remove(key);
        }
    }
    command
        .args(&plan.args)
        .envs(plan.env.iter().map(|(key, value)| (key, value)))
        .current_dir(&plan.cwd)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    no_window(&mut command);
    let mut child = command
        .spawn()
        .map_err(|e| format!("{} did not start: {e}", plan.program.display()))?;

    let output = Arc::new(Output {
        label,
        sink,
        file: Mutex::new(file),
        rate: Mutex::new((Instant::now(), 0, 0)),
    });
    if let Some(stdout) = child.stdout.take() {
        output.clone().copy(stdout, Level::Info);
    }
    if let Some(stderr) = child.stderr.take() {
        // Programs log to stderr as a matter of course; it is not an error by itself.
        output.clone().copy(stderr, Level::Info);
    }

    let child = Arc::new(Mutex::new(child));
    let flag = Arc::new(AtomicBool::new(false));
    let (watched, done) = (child.clone(), flag.clone());
    std::thread::spawn(move || {
        let code = loop {
            let status = watched.lock().unwrap_or_else(|e| e.into_inner()).try_wait();
            match status {
                Ok(Some(status)) => break status.code(),
                Ok(None) => std::thread::sleep(Duration::from_millis(100)),
                Err(_) => break None,
            }
        };
        // Let the last lines through before saying it ended.
        std::thread::sleep(Duration::from_millis(150));
        done.store(true, Ordering::SeqCst);
        output.say(
            if code == Some(0) {
                Level::Info
            } else {
                Level::Warn
            },
            match code {
                Some(code) => format!("ended with code {code}"),
                None => "ended".to_string(),
            },
        );
        ended(code);
    });

    Ok(Running {
        label,
        log,
        child,
        ended: flag,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ansi_escapes_are_removed_without_leaving_fragments() {
        // The exact shape of a tracing line from the runtime in the report.
        let raw = "\x1b[2m2026-12-13T13:12:21.211443Z\x1b[0m \x1b[33m WARN\x1b[0m \x1b[2mlarp_gpu::stall\x1b[0m\x1b[2m:\x1b[0m stall: no frame begun";
        let clean = clean_ansi(raw);
        assert_eq!(
            clean.text,
            "2026-12-13T13:12:21.211443Z  WARN larp_gpu::stall: stall: no frame begun"
        );
        assert_eq!(clean.level, Some(Level::Warn));
        assert!(!clean.text.contains('['), "{}", clean.text);

        let info = clean_ansi("\x1b[2mnow\x1b[0m \x1b[32m INFO\x1b[0m title: ready");
        assert_eq!(info.level, Some(Level::Info));
        let error = clean_ansi("\x1b[1;31mERROR\x1b[0m bad");
        assert_eq!(error.level, Some(Level::Error));
        let dim_only = clean_ansi("\x1b[2ma line\x1b[0m");
        assert_eq!(dim_only.level, None);
    }

    #[test]
    fn a_plain_level_word_and_oscs_are_handled() {
        let plain = clean_ansi("2026-12-13T13:12:21Z  WARN larp_gpu::stall: wait");
        assert_eq!(plain.level, Some(Level::Warn));
        assert_eq!(plain.text, "2026-12-13T13:12:21Z  WARN larp_gpu::stall: wait");

        let title = clean_ansi("\x1b]0;window title\x07coloured\x1b[31m ERROR\x1b[0m here");
        assert_eq!(title.text, "coloured ERROR here");
        assert_eq!(title.level, Some(Level::Error));
    }

    #[test]
    fn an_indented_report_is_joined_into_one_message() {
        let mut joiner = Joiner::new();
        let parts = [
            "\x1b[33m WARN\x1b[0m stall: no frame begun for 20 s",
            "  stall: thread 24844 \"title-main\": Simulation at 0x0 for 20044 ms",
            "  stall: pipelines: no creation running",
            "next event",
        ];
        let mut messages = Vec::new();
        for part in parts {
            if let Some(message) = joiner.push(clean_ansi(part), Level::Info) {
                messages.push(message);
            }
        }
        messages.extend(joiner.finish());
        assert_eq!(messages.len(), 2);
        assert_eq!(messages[0].0.lines().count(), 3, "{:?}", messages[0]);
        assert_eq!(messages[0].1, Level::Warn);
        assert!(messages[0].0.contains("stall: pipelines"));
        assert_eq!(messages[1], ("next event".to_string(), Level::Info));
    }

    #[test]
    fn a_lone_last_line_is_flushed_without_waiting_for_the_stream_to_end() {
        let mut joiner = Joiner::new();
        assert!(joiner
            .push(clean_ansi("stand-in: mods on"), Level::Info)
            .is_none());
        // No continuation came; after the join window the line is sent rather
        // than held until the runtime (which may run for hours) exits.
        std::thread::sleep(JOIN_WINDOW + Duration::from_millis(10));
        assert_eq!(
            joiner.flush_if_stale(),
            Some(("stand-in: mods on".to_string(), Level::Info))
        );
        assert!(joiner.finish().is_none());
    }

    #[test]
    fn blank_lines_and_tabs_do_not_break_a_message() {
        let mut joiner = Joiner::new();
        let parts = ["larp: unhandled exception", "\t#0  module+0x1", "", "\t#1  module+0x2"];
        let mut messages = Vec::new();
        for part in parts {
            if let Some(message) = joiner.push(clean_ansi(part), Level::Info) {
                messages.push(message);
            }
        }
        messages.extend(joiner.finish());
        assert_eq!(messages.len(), 1, "{messages:?}");
        assert_eq!(messages[0].0.lines().count(), 4, "{:?}", messages[0]);
    }
}
