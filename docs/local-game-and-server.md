# Running SixM and a local zlarp game

The launcher owns the game process and SixM server. Configure both from **Game** and **Local server**; game and server output remain available in the launcher console.

## Game setup

On **Game**, select **LARP** and the folder containing `bin/larp.exe`, then choose the game folder and console profile. Save and check reports missing files before launching. Enter a multiplayer address or use **Start local server and play** to start this computer's server and connect the game to it.

The launcher writes `sixm.json` beside the zlarp install for the in-game host and `larp-launch.json` for game, cache, data, and mod paths. These files are reread while the game is running; F10 remains authoritative for live graphics settings. The Game page edits the same per-title `data/<TitleId>/settings.ini` file that F10 uses. It keeps a backup, refuses to save over a newer F10 edit, and file changes take effect the next time the game starts.

## Local server

Set the server name and port on **Local server**, then start it. The launcher creates the server profile under its own settings directory, preserves custom `server.cfg` options, and updates only its managed name, port, tick rate, client limit, and bundled chat resource settings. The page shows player, bot, tick, resource, and uptime snapshots. Stop the server before changing its profile.

The GM command prompt accepts normal server console commands and these test-client commands:

```text
help
bot add [1-8]
bot list
bot say <index> <message>
bot move <index> <x> <y> <z>
bot clear
```

These clients connect to the actual local server and exercise the SixM protocol, state updates, and chat events. They are headless protocol clients: they do not create a game window or render the game themselves. Each bot keeps the character model from its server profile, so an in-game host that can spawn peds (zlarp's trainer multiplayer path) draws them as real characters instead of coloured marks. Bots start at deterministic test coordinates. `bot move` changes their replicated coordinates. `sixm-client --companion` stands near whoever is already in the world and likewise keeps the profile model.

## Starting the launcher

From a SixM checkout, run:

```powershell
cargo run --manifest-path launcher/src-tauri/Cargo.toml
```

The launcher runs the selected zlarp executable as a child process and captures its output in the Console. Closing the launcher stops its server, game process, and network session.
