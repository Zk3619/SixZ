// SixM launcher window. All data comes from the Rust side through `api`;
// outside the app (a browser preview) a stand-in that answers with nothing is used.
"use strict";

const $ = (id) => document.getElementById(id);

/** Create an element. Text is always set as text, never as HTML. */
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    // Through the CSS object model: the page's policy refuses style attributes.
    else if (key === "style") node.style.cssText = value;
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else if (key === "hidden" || key === "disabled") node[key] = Boolean(value);
    else node.setAttribute(key, value === true ? "" : String(value));
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
}

function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", `#i-${name}`);
  svg.append(use);
  return svg;
}

// ------------------------------------------------------------------- backend

function tauriApi(tauri) {
  const call = tauri.core.invoke;
  return {
    preview: false,
    settings: () => call("get_settings"),
    saveSettings: (playerName, masters) => call("save_settings", { playerName, masters }),
    setFavorite: (address, favorite) => call("set_favorite", { address, favorite }),
    clearHistory: () => call("clear_history"),
    refresh: () => call("refresh"),
    details: (address, secure) => call("details", { address, secure }),
    pings: (servers) => call("pings", { servers }),
    connect: (address, secure, password = "", room = "lobby", roomPassword = "", accountName = "", accountPassword = "", accountRegister = false) => call("connect", { address, secure, password, room, roomPassword, accountName: accountName || null, accountPassword: accountPassword || null, accountRegister }),
    roomAction: (action) => call("room_action", { action }),
    partyAction: (action) => call("party_action", { action }),
    friendAction: (action) => call("friend_action", { action }),
    launchRoom: (address, secure, password, room, roomPassword) => call("launch_room", { address, secure, password, room, roomPassword }),
    disconnect: () => call("disconnect"),
    exec: (line) => call("exec", { line }),
    state: () => call("get_state"),
    version: () => call("version"),
    quit: () => call("quit"),
    runtime: () => call("get_runtime"),
    saveRuntime: (settings) => call("save_runtime", { settings }),
    pickDirectory: () => tauri.dialog.open({ directory: true, multiple: false }),
    localServer: () => call("get_local_server"),
    localServerAddresses: () => call("local_server_addresses"),
    saveLocalServer: (settings) => call("save_local_server", { settings }),
    startLocalServer: () => call("start_local_server"),
    stopLocalServer: () => call("stop_local_server"),
    localCommand: (line) => call("local_server_command", { line }),
    gameSettings: (language) => call("get_game_settings", { language }),
    saveGameSettings: (language, original, text) => call("save_game_settings", { language, original, text }),
    listen: (handler) => tauri.event.listen("sixm-event", (event) => handler(event.payload)),
  };
}

/**
 * Outside the app (the page opened in a browser) there is nothing to talk to.
 * This stand-in answers with nothing: no servers, no players, no connection.
 * It exists only so the layout can be looked at; it never invents data.
 */
function previewApi() {
  let settings = { playerName: "Player", masters: [], favorites: [], history: [] };
  let handler = () => {};
  // The runtimes the launcher knows. Nothing is ever found from a browser.
  const runtime = {
    settings: { kind: "", path: "", gameDir: "", profile: "", noMods: false, server: "", runScripts: true, chatKey: "T", allowNatives: false },
    known: [
      { id: "larp", name: "LARP", profiles: ["series-x", "series-s"] },
      { id: "gimzzy", name: "GIMZZY larp", profiles: ["series-x", "series-s"] },
      { id: "zlarp", name: "zlarp (SixM hook)", profiles: ["series-x", "series-s"] },
    ],
    name: "", found: false, ready: false, running: false, root: "", version: "", gameDir: "", blocks: [], warnings: [], notes: [],
  };
  const idle = { status: "idle", address: "", secure: false, serverName: "", playerId: 0, playerName: "", ping: -1, players: [], gameAttached: false };
  const log = (level, text) => handler({ type: "log", level, text });
  const noApp = "This is the page opened in a browser, not the SixM launcher, so it cannot reach servers.";
  return {
    preview: true,
    settings: async () => settings,
    saveSettings: async (playerName, masters) => (settings = { ...settings, playerName: playerName.trim() || "Player", masters }),
    setFavorite: async (_address, favorite) => favorite,
    clearHistory: async () => {},
    refresh: async () => ({ servers: [], errors: [], masters: settings.masters.length }),
    details: async () => { throw noApp; },
    pings: async (list) => list.map(() => null),
    connect: async () => { log("error", sixmI18n.text("Could not join: {reason}", { reason: noApp })); },
    roomAction: async () => { log("error", noApp); },
    launchRoom: async () => { log("error", noApp); },
    disconnect: async () => { log("info", "Not connected."); },
    exec: async (line) => {
      const text = line.trim();
      if (!text) return "none";
      log("input", text);
      if (text.toLowerCase() === "clear") return "clear";
      log("warn", noApp);
      return "none";
    },
    state: async () => idle,
    version: async () => "",
    quit: async () => {},
    runtime: async () => runtime,
    pickDirectory: async () => null,
    saveRuntime: async (settings) => {
      runtime.settings = settings;
      const chosen = runtime.known.find((k) => k.id === settings.kind);
      runtime.name = chosen ? chosen.name : "";
      runtime.blocks = chosen ? [noApp] : [];
      return runtime;
    },
    localServer: async () => ({ running: false, bindAddress: "0.0.0.0", port: 30120, addresses: [], clientAddress: "127.0.0.1:30120", webAddresses: [], players: 0, tick: 0, resources: [], bots: 0, uptimeSeconds: 0, dataDir: "" }),
    localServerAddresses: async () => ["0.0.0.0", "127.0.0.1"],
    saveLocalServer: async () => { throw noApp; },
    startLocalServer: async () => { throw noApp; },
    stopLocalServer: async () => { throw noApp; },
    localCommand: async () => { throw noApp; },
    gameSettings: async () => { throw noApp; },
    saveGameSettings: async () => { throw noApp; },
    listen: async (h) => { handler = h; },
  };
}

const api = window.__TAURI__ ? tauriApi(window.__TAURI__) : previewApi();

// --------------------------------------------------------------------- state

const view = {
  section: "runtime", // runtime | host | servers | favorites | recent | settings
  servers: [],
  errors: [],
  masters: 0,
  loading: true,
  query: "",
  hideEmpty: false,
  hideFull: false,
  sort: { key: "players", dir: -1 },
  selected: null, // address
  details: null, // { address, loading, error, players, server }
  session: { status: "idle", address: "", players: [], ping: -1 },
  settings: { playerName: "Player", masters: [], favorites: [], history: [] },
  draftMasters: [],
  host: null,
  gameIni: null,
  gameSettingsSection: null,
  hostLines: 0,
};

// ---------------------------------------------------------------- the browser

/** Depth step for a ping: shallow water is close. */
function depth(ping) {
  if (ping === null || ping === undefined) return null;
  if (ping < 30) return 1;
  if (ping < 60) return 2;
  if (ping < 100) return 3;
  if (ping < 150) return 4;
  if (ping < 250) return 5;
  return 6;
}

function sounding(server) {
  if (!server.online) return el("span", { class: "sounding none", title: "No answer" }, "–");
  const step = depth(server.ping);
  if (step === null) return el("span", { class: "sounding wait", title: "Measuring" }, "·");
  return el("span", { class: `sounding d${step}`, title: `${server.ping} ms` }, String(server.ping));
}

function matches(server, query) {
  if (!query) return true;
  const hay = [server.name, server.address, ...server.tags, ...server.resources].join(" ").toLowerCase();
  return query.toLowerCase().split(/\s+/).every((word) => hay.includes(word));
}

function visibleServers() {
  let list = view.servers.filter((s) => matches(s, view.query));
  if (view.section === "favorites") list = list.filter((s) => s.favorite);
  if (view.section === "recent") list = list.filter((s) => s.lastJoined > 0);
  if (view.hideEmpty) list = list.filter((s) => !s.online || s.clients > 0);
  if (view.hideFull) list = list.filter((s) => !s.online || s.clients < s.maxClients);
  const { key, dir } = view.sort;
  const value = {
    name: (s) => s.name.toLowerCase(),
    players: (s) => (s.online ? s.clients : -1),
    ping: (s) => (s.online && s.ping !== null ? s.ping : Number.MAX_SAFE_INTEGER),
  }[key];
  if (view.section === "recent") return list.sort((a, b) => b.lastJoined - a.lastJoined);
  return list.sort((a, b) => {
    // Servers that did not answer always sink to the bottom.
    if (a.online !== b.online) return a.online ? -1 : 1;
    const [x, y] = [value(a), value(b)];
    return (x < y ? -1 : x > y ? 1 : a.name.localeCompare(b.name)) * (x === y ? 1 : dir);
  });
}

function serverRow(server) {
  const selected = server.address === view.selected;
  const full = server.online && server.maxClients > 0 && server.clients >= server.maxClients;
  const share = server.maxClients > 0 ? Math.min(1, server.clients / server.maxClients) : 0;
  const fill = el("b");
  fill.style.width = `${Math.round(share * 100)}%`;
  return el("tr", {
    class: server.online ? "" : "offline",
    tabindex: selected ? 0 : -1,
    "aria-selected": selected ? "true" : "false",
    "data-address": server.address,
  },
    el("td", { class: "c-fav" },
      el("button", {
        class: "fav", "aria-pressed": server.favorite ? "true" : "false",
        title: server.favorite ? "Remove from favourites" : "Add to favourites",
        "data-fav": server.address,
      }, icon("star"), el("span", { class: "sr", text: server.favorite ? "Favourite" : "Not a favourite" }))),
    el("td", { class: "c-name" },
      el("div", { class: "name" }, el("span", { text: server.name }), server.secure && icon("lock")),
      el("div", { class: "sub" },
        el("span", { class: "addr", text: server.address }),
        !server.online && el("span", { class: "quiet", text: "no answer" }),
        server.online && !server.compatible && el("span", { class: "flag", text: "different version" }),
        server.tags.slice(0, 4).map((tag) => el("span", { class: "tag", text: tag })))),
    el("td", { class: "c-players" },
      server.online
        ? el("div", { class: "players" },
            el("span", { class: "count" }, String(server.clients), el("i", { text: ` / ${server.maxClients}` })),
            el("div", { class: `scale${full ? " full" : ""}` }, fill))
        : el("div", { class: "players unknown", text: "unknown" })),
    el("td", { class: "ping" }, sounding(server)));
}

function emptyState() {
  const has = view.servers.length > 0;
  if (view.loading) return null;
  if (has) {
    const what = { favorites: "No favourites match.", recent: "Nothing recent matches.", servers: "No server matches." }[view.section];
    const none = {
      favorites: ["No favourites yet", "Select a server and press the star to keep it here. Favourites are asked directly, so they show up even when no list mentions them."],
      recent: ["You have not joined a server yet", "Servers you join are kept here, most recent first."],
      servers: null,
    }[view.section];
    const anyInSection = view.servers.some((s) => view.section === "servers" || (view.section === "favorites" ? s.favorite : s.lastJoined > 0));
    if (!anyInSection && none) return [el("h2", { text: none[0] }), el("p", { text: none[1] })];
    return [el("h2", { text: what }), el("p", {}, "Try fewer words, or turn off a filter. ", el("button", { class: "link", "data-action": "clear-filters", text: "Clear search and filters" }))];
  }
  if (view.section === "favorites") return [el("h2", { text: "No favourites yet" }), el("p", { text: "Select a server and press the star to keep it here." })];
  if (view.section === "recent") return [el("h2", { text: "You have not joined a server yet" }), el("p", { text: "Servers you join are kept here, most recent first." })];
  const failed = view.errors.length > 0;
  const title = view.masters === 0 ? "No master list is set" : failed ? "The server list could not be read" : "No servers are listed right now";
  const lead = view.masters === 0
    ? "The launcher reads server addresses from a master list, and none is set. There are three ways in."
    : failed
      ? "You can still join a server you know."
      : "The master list answered and has no servers on it. You can still join a server you know.";
  return [
    el("h2", { text: title }),
    el("p", { text: lead }),
    el("ul", { class: "ways" },
      el("li", {}, el("strong", { text: "Connect directly" }), el("span", {}, "Type a server's address in the panel on the right, for example ", el("code", { text: "127.0.0.1:30120" }), ".")),
      el("li", {}, el("strong", { text: "Use the console" }), el("span", {}, "Press ", el("kbd", { text: "F8" }), " and type ", el("code", { text: "connect 127.0.0.1:30120" }), ".")),
      el("li", {}, el("strong", { text: "Add a master list" }), el("span", {}, "Open ", el("button", { class: "link", "data-action": "open-settings", text: "Settings" }), " and add the address of a list."))),
  ];
}

function renderList() {
  const rows = $("rows");
  const empty = $("empty");
  const title = { servers: "Servers", favorites: "Favourites", recent: "Recent" }[view.section] || "Servers";
  $("browser-title").textContent = title;

  if (view.loading && view.servers.length === 0) {
    rows.replaceChildren(...Array.from({ length: 6 }, (_, i) =>
      el("tr", { class: "skeleton" }, el("td"), el("td", {}, el("div", { style: `width:${42 + ((i * 17) % 40)}%` })), el("td", {}, el("div", { style: "width:70%;margin-left:auto" })), el("td", {}, el("div", { style: "width:40px;margin-left:auto" })))));
    empty.hidden = true;
    $("list-count").textContent = "Reading the server list…";
    return;
  }

  const list = visibleServers();
  if (view.selected && !list.some((s) => s.address === view.selected)) {
    // Keep the selection only while its row is on screen.
    if (!view.servers.some((s) => s.address === view.selected)) selectServer(null);
  }
  rows.replaceChildren(...list.map(serverRow));
  if (!rows.querySelector('tr[tabindex="0"]') && rows.firstElementChild) rows.firstElementChild.tabIndex = 0;

  const state = list.length === 0 ? emptyState() : null;
  empty.hidden = !state;
  $("servers").hidden = list.length === 0;
  if (state) empty.replaceChildren(...state);

  const online = list.filter((s) => s.online);
  const players = online.reduce((sum, s) => sum + s.clients, 0);
  $("list-count").textContent = list.length === 0 ? "" : list.length < view.servers.length
    ? sixmI18n.text("Servers: {servers} · players online: {players} · {total} total", { servers: list.length, players, total: view.servers.length })
    : sixmI18n.text("Servers: {servers} · players online: {players}", { servers: list.length, players });

  const errors = $("list-errors");
  errors.hidden = view.errors.length === 0;
  errors.replaceChildren(...view.errors.map((e) => {
    const at = e.indexOf(": ", 8);
    const [url, why] = at > 0 ? [e.slice(0, at), e.slice(at + 2)] : ["", e];
    const message = url
      ? sixmI18n.text("The server list at {url} could not be read ({reason}).", { url, reason: why })
      : sixmI18n.text("A server list could not be read ({reason}).", { reason: why });
    return el("li", {},
      message, " ",
      "Press Refresh to try again, or change the list in ",
      el("button", { class: "link", "data-action": "open-settings", text: "Settings" }), ".");
  }));

  for (const th of document.querySelectorAll(".servers th[aria-sort]")) {
    const key = th.querySelector("button").dataset.sort;
    th.setAttribute("aria-sort", key !== view.sort.key ? "none" : view.sort.dir > 0 ? "ascending" : "descending");
  }
}

async function refresh() {
  const button = $("refresh");
  button.classList.add("busy");
  button.disabled = true;
  view.loading = true;
  renderList();
  try {
    const listing = await api.refresh();
    view.servers = listing.servers;
    view.errors = listing.errors;
    view.masters = listing.masters;
  } catch (error) {
    view.errors = [String(error)];
  }
  view.loading = false;
  button.classList.remove("busy");
  button.disabled = false;
  renderList();
  renderDetail();
  measure();
}

/** Ask the first servers that have no ping yet how far away they are. */
async function measure() {
  const wanted = view.servers.filter((s) => s.online && s.ping === null).slice(0, 48);
  if (wanted.length === 0) return;
  let pings;
  try { pings = await api.pings(wanted.map((s) => [s.address, s.secure])); } catch { return; }
  wanted.forEach((server, i) => {
    const live = view.servers.find((s) => s.address === server.address);
    if (live && pings[i] !== null && pings[i] !== undefined) live.ping = pings[i];
  });
  renderList();
}

// ----------------------------------------------------------------- the detail

function selectServer(address) {
  view.selected = address;
  view.details = address ? { address, loading: true } : null;
  renderDetail();
  if (!address) return;
  const server = view.servers.find((s) => s.address === address);
  api.details(address, server ? server.secure : false).then(
    (details) => {
      if (view.selected !== address) return;
      view.details = { address, loading: false, ...details };
      // What the server just said is fresher than the list.
      const row = view.servers.find((s) => s.address === address);
      if (row) Object.assign(row, { ...details.server, favorite: row.favorite, lastJoined: row.lastJoined });
      renderList();
      renderDetail();
    },
    (error) => {
      if (view.selected !== address) return;
      view.details = { address, loading: false, error: String(error) };
      renderDetail();
    });
}

function joinBlock(server) {
  const session = view.session;
  const here = session.address === server.address && session.status !== "idle";
  if (here && session.status === "connected") {
    const room = session.room;
    const members = room?.members || [];
    const isRoomOwner = members.some((member) => member.id === session.playerId && member.owner);
    return el("div", { class: "join" },
      el("button", { class: "btn danger wide", "data-action": "disconnect", text: "Disconnect" }),
      partyLobby(session),
      el("section", { class: "room-lobby friend-lobby" },
        el("h3", { text: "Friends on this server" }),
        el("p", { class: "muted", text: "Account friends are private to this server. Without an account, use a player's stable server ID." }),
        el("ul", { class: "people" }, ...(session.friends || []).map((friend) => el("li", {},
          el("span", { text: `${friend.name}${friend.online ? " · online" : " · offline"}${friend.note ? ` · ${friend.note}` : ""}` }),
          el("input", { type: "text", maxlength: "256", value: friend.note || "", "data-friend-note": friend.id, "aria-label": "Friend note" }),
          el("button", { class: "link-btn", "data-action": "friend-note", "data-target": friend.id, text: "Save note" }),
          el("input", { type: "text", maxlength: "64", value: friend.group || "", "data-friend-group": friend.id, "aria-label": "Friend group" }),
          el("button", { class: "link-btn", "data-action": "friend-group", "data-target": friend.id, text: "Save group" }),
          el("button", { class: "link-btn", "data-action": "friend-message", "data-target": friend.id, text: "Message" }),
          el("span", {}, el("button", { class: "link-btn", "data-action": friend.blocked ? "friend-unblock" : "friend-block", "data-target": friend.id, text: friend.blocked ? "Unblock" : "Block" }), " ",
            el("button", { class: "link-btn", "data-action": "friend-invite", "data-target": friend.id, text: "Invite to party" }), " ",
            el("button", { class: "link-btn", "data-action": "friend-remove", "data-target": friend.id, text: "Remove" }))))),
        el("input", { type: "text", maxlength: "128", "data-friend-target": true, placeholder: "Account name or online player number" }),
        el("button", { class: "btn", "data-action": "friend-add", text: "Add friend" })),
      el("section", { class: "room-lobby" },
        el("h3", { text: room ? `${room.name} · ${room.mode || "freeroam"}` : "Room" }),
        el("p", { text: room?.description || (room?.public ? "Public room" : "Private room") }),
        el("ul", { class: "people" }, ...members.map((member) => el("li", {},
          el("span", { text: `${member.name}${member.owner ? " · owner" : ""}${member.team ? ` · ${member.team}` : ""}` }),
          member.id !== session.playerId && room?.members?.some((m) => m.owner && m.id === session.playerId)
            ? el("span", {}, el("button", { class: "link-btn", "data-action": "room-kick", "data-player": member.id, text: "Kick" }), room?.mode?.toLowerCase() === "story" ? null : el("span", {}, " ", el("button", { class: "link-btn", "data-action": "room-transfer", "data-player": member.id, text: "Make owner" }))) : null))),
        room?.storyRestoreAvailable ? el("p", { class: "muted", text: "This story room has a saved owner checkpoint." }) : null,
        room?.teams?.length ? el("label", {}, "In-game faction / squad ", el("select", { "data-room-team": true },
          el("option", { value: "", text: "No team" }), ...room.teams.map((team) => el("option", { value: team.id, text: `${team.name} (${team.players}/${team.maxPlayers || "∞"})` })))) : null,
        el("label", {}, "Invite player ID ", el("input", { type: "number", min: "1", max: "65535", "data-room-invite-id": true })),
        el("button", { class: "btn", "data-action": "room-invite", text: "Create invite code" }),
        el("details", {}, el("summary", { text: "Join another room" }),
          el("input", { type: "text", maxlength: "32", "data-room-join-name": true, placeholder: "Room name" }),
          el("input", { type: "password", maxlength: "128", "data-room-join-password": true, placeholder: "Room password (optional)" }),
          el("input", { type: "text", maxlength: "64", "data-room-join-invite": true, placeholder: "Invite code (optional)" }),
          el("button", { class: "btn primary", "data-action": "room-join", text: "Join room" })),
        el("details", {}, el("summary", { text: "Create a room" }),
          el("input", { type: "text", maxlength: "32", "data-room-create-name": true, placeholder: "Room name" }),
          el("input", { type: "text", maxlength: "32", "data-room-create-mode": true, value: "freeroam", placeholder: "Mode: freeroam, story, or custom" }),
          el("textarea", { maxlength: "256", "data-room-create-description": true, placeholder: "Description (optional)" }),
          roomTeamFields("create", []),
          el("label", {}, el("input", { type: "checkbox", "data-room-create-public": true, checked: true }), "Public room"),
          el("label", {}, el("input", { type: "checkbox", "data-room-create-restore": true }), "Restore my saved story checkpoint"),
          el("input", { type: "password", maxlength: "128", "data-room-create-password": true, placeholder: "Password (optional)" }),
          el("button", { class: "btn primary", "data-action": "room-create", text: "Create and enter" })),
        isRoomOwner ? el("details", {}, el("summary", { text: "Edit this room" }),
          el("input", { type: "text", maxlength: "32", "data-room-edit-name": true, value: room.name, placeholder: "Room name" }),
          el("input", { type: "text", maxlength: "32", "data-room-edit-mode": true, value: room.mode || "freeroam", placeholder: "Mode" }),
          el("textarea", { maxlength: "256", "data-room-edit-description": true, placeholder: "Description" }, room.description || ""),
          roomTeamFields("edit", room.teams || []),
          el("label", {}, el("input", { type: "checkbox", "data-room-edit-public": true, checked: room.public }), "Public room"),
          el("input", { type: "password", maxlength: "128", "data-room-edit-password": true, placeholder: "New room password (blank removes)" }),
          el("button", { class: "btn", "data-action": "room-update", text: "Save room settings" })) : null),
      el("p", {}, el("strong", { text: "You are connected. " }), "Press ", el("kbd", { text: "F8" }), " to see the server console."));
  }
  if (here) {
    return el("div", { class: "join" },
      el("button", { class: "btn wide", "data-action": "disconnect", text: "Stop connecting" }),
      el("p", { text: "Waiting for the server to answer." }));
  }
  if (server.online && !server.compatible) {
    return el("div", { class: "join" },
      el("button", { class: "btn primary wide", disabled: true, text: "Connect" }),
      el("p", { class: "warn", text: `This server speaks protocol ${server.protocol} and this launcher does not. Update whichever is older.` }));
  }
  return el("div", { class: "join" },
    el("div", { class: "room-list" }, el("h3", { text: "Server hall · rooms" }),
      ...(server.rooms || []).map((room) => el("button", {
        class: "room-choice", type: "button", "data-action": "select-room", "data-room": room.name,
        text: `${room.name} · ${room.mode || "freeroam"} · ${room.players} players${room.passwordProtected ? " · locked" : ""}`,
      }))),
    el("input", { class: "join-room", type: "text", list: "join-room-options", maxlength: "32", "aria-label": "Room", placeholder: "Select or create a room" }),
    el("datalist", { id: "join-room-options" }, ...(server.rooms || []).map((room) => el("option", { value: room.name, text: `${room.name} · ${room.players} players${room.passwordProtected ? " · locked" : ""}` }))),
    el("div", { class: "password-field" },
      el("input", { class: "join-room-password", type: "password", maxlength: "128", "aria-label": "Room password", placeholder: "Room password" })),
    el("div", { class: "password-field" },
      el("input", { class: "join-password", type: "password", autocomplete: "current-password", maxlength: "128", "aria-label": "Server password", placeholder: "Server password" }),
      el("button", { class: "password-toggle icon-btn", type: "button", "data-password-toggle": true, "aria-label": "Show password", title: "Show password" }, icon("eye"))),
    el("details", { class: "account-login" }, el("summary", { text: "Server account (optional)" }),
      el("input", { type: "text", maxlength: "24", autocomplete: "username", "data-account-name": true, placeholder: "Account name" }),
      el("input", { type: "password", maxlength: "128", autocomplete: "current-password", "data-account-password": true, placeholder: "Account password" }),
      el("label", {}, el("input", { type: "checkbox", "data-account-register": true }), "Register a new account on this server")),
    el("button", { class: "btn primary wide", "data-action": "connect", "data-address": server.address, "data-secure": server.secure ? "1" : "", text: "Connect" }),
    el("button", { class: "btn wide", "data-action": "launch-room", "data-address": server.address, "data-secure": server.secure ? "1" : "", text: "Launch configured game and join" }),
    el("p", { class: "muted" }, "A new room name creates a freeroam room on first connection. You can then set its mode, rules, teams, and visibility in the room lobby."),
    el("p", {}, el("strong", { text: "No game is attached yet. " }), "Connecting joins the server with SixM's own client: you see its players and script output in the console, not a game window."));
}

function partyLobby(session) {
  const party = session.party;
  if (!party) return el("section", { class: "room-lobby party-lobby" },
    el("h3", { text: "Preformed party" }),
    el("p", { class: "muted", text: "Your party follows its leader between the server hall, rooms, and game entry. Room factions or squads are chosen separately." }),
    el("input", { type: "text", maxlength: "48", "data-party-name": true, placeholder: "Party name (optional)" }),
    el("button", { class: "btn", "data-action": "party-create", text: "Create party" }),
    el("details", {}, el("summary", { text: "Join a party invite" }),
      el("input", { type: "text", maxlength: "64", "data-party-join-code": true, placeholder: "Party invite code" }),
      el("button", { class: "btn", "data-action": "party-join", text: "Join party" })));
  const isLeader = party.leader === session.playerId;
  return el("section", { class: "room-lobby party-lobby" },
    el("h3", { text: `${party.name || "Party"} · ${party.members.length}/16` }),
    el("ul", { class: "people" }, ...party.members.map((member) => el("li", {},
      el("span", { text: `${member.name} · #${member.id}${member.leader ? " · leader" : ""}` }),
      isLeader && !member.leader ? el("button", { class: "link-btn", "data-action": "party-kick", "data-player": member.id, text: "Remove" }) : null))),
    isLeader ? el("div", {},
      el("label", {}, "Invite online player ID ", el("input", { type: "number", min: "1", max: "65535", "data-party-invite-id": true })),
      el("button", { class: "btn", "data-action": "party-invite", text: "Create party invite code" }),
      el("details", {}, el("summary", { text: "Move party to a room" }),
        el("input", { type: "text", maxlength: "32", "data-party-room-name": true, placeholder: "Room name (lobby is default)" }),
        el("input", { type: "password", maxlength: "128", "data-party-room-password": true, placeholder: "Room password (optional)" }),
        el("input", { type: "text", maxlength: "64", "data-party-room-invite": true, placeholder: "Room invite code (optional)" }),
        el("button", { class: "btn primary", "data-action": "party-join-room", text: "Move online party" }))) : null,
    el("button", { class: "btn", "data-action": "party-leave", text: "Leave party" }));
}

function roomTeamFields(prefix, teams) {
  return el("div", { class: "room-teams" }, el("strong", { text: "In-game factions or squads (optional)" }),
    ...Array.from({ length: 4 }, (_, index) => {
      const team = teams[index] || {};
      return el("div", { class: "room-team-fields" },
        el("input", { type: "text", maxlength: "32", [`data-team-${prefix}-id`]: index, value: team.id || "", placeholder: `Team ${index + 1} ID` }),
        el("input", { type: "text", maxlength: "48", [`data-team-${prefix}-name`]: index, value: team.name || "", placeholder: "Team name" }),
        el("input", { type: "number", min: "0", max: "1024", [`data-team-${prefix}-max`]: index, value: team.maxPlayers || 0, "aria-label": "Team player limit" }));
    }));
}

function readRoomTeams(form, prefix) {
  return Array.from(form.querySelectorAll(`[data-team-${prefix}-id]`)).map((id) => {
    const index = id.dataset[`team${prefix[0].toUpperCase()}${prefix.slice(1)}Id`];
    const name = form.querySelector(`[data-team-${prefix}-name="${index}"]`)?.value.trim() || "";
    return { id: id.value.trim(), name, maxPlayers: Number(form.querySelector(`[data-team-${prefix}-max="${index}"]`)?.value || 0) };
  }).filter((team) => team.id || team.name);
}

function directConnect() {
  return el("div", { class: "direct" },
    el("h2", { text: "Connect directly" }),
    el("p", { text: "Join a server by its address. Select a server in the list to see it here instead." }),
    el("form", { id: "direct-form" },
      el("input", { type: "text", id: "direct-address", "aria-label": "Server address", placeholder: "127.0.0.1:30120", spellcheck: "false", autocomplete: "off" }),
      el("input", { type: "text", id: "direct-room", list: "direct-room-options", maxlength: "32", "aria-label": "Room", placeholder: "Select or create a room" }),
      el("datalist", { id: "direct-room-options" }),
      el("input", { type: "password", id: "direct-room-password", maxlength: "128", "aria-label": "Room password", placeholder: "Room password" }),
      el("div", { class: "password-field" },
        el("input", { type: "password", id: "direct-password", "aria-label": "Server password", placeholder: "Server password", maxlength: "128", autocomplete: "current-password" }),
        el("button", { class: "password-toggle icon-btn", type: "button", "data-password-toggle": true, "aria-label": "Show password", title: "Show password" }, icon("eye"))),
      el("label", { class: "check" }, el("input", { type: "checkbox", id: "direct-secure" }), el("span", { text: "The server uses TLS" })),
      el("p", { class: "field-error", id: "direct-error", role: "alert", hidden: true }),
      el("button", { class: "btn primary wide", type: "submit", text: "Connect" })),
    el("div", { class: "join" }, el("p", {}, el("strong", { text: "No game is attached yet. " }), "A connection shows the server's players and script output in the console, not a game window.")));
}

function renderDetail() {
  const panel = $("detail");
  const server = view.selected && view.servers.find((s) => s.address === view.selected);
  if (!server) return panel.replaceChildren(directConnect());
  const details = view.details && view.details.address === server.address ? view.details : null;
  const step = depth(server.ping);

  const head = el("div", {},
    el("h2", { class: "selectable", text: server.name }),
    el("div", { class: "addr-line selectable" }, server.secure && icon("lock"), el("span", { text: server.address })));

  const facts = el("dl", { class: "facts" },
    el("div", {}, el("dt", { text: "Players" }), el("dd", { text: server.online ? `${server.clients} / ${server.maxClients}` : "–" })),
    el("div", {}, el("dt", { text: "Ping" }), el("dd", { text: step === null ? "–" : `${server.ping} ms` })),
    el("div", {}, el("dt", { text: "Version" }), el("dd", { text: server.build || "–" })));

  const blocks = [];
  if (details && details.loading) {
    blocks.push(el("p", { class: "muted", text: "Asking the server…" }));
  } else if (details && details.error) {
    blocks.push(el("p", { class: "muted", text: "This server did not answer just now, so there is nothing more to show. You can still try to connect." }));
  } else if (details) {
    const people = details.players;
    blocks.push(el("div", { class: "block" },
      el("h3", {}, "Players", el("span", { text: String(people.length) })),
      people.length === 0
        ? el("p", { class: "muted", text: "Nobody is on right now." })
        : el("ul", { class: "people" }, people.slice(0, 60).map((p) => el("li", {}, el("span", { text: p.name }), el("span", { text: p.ping >= 0 ? `${p.ping} ms` : "" }))))));
    if (server.resources.length) {
      blocks.push(el("div", { class: "block" },
        el("h3", {}, "Resources", el("span", { text: String(server.resources.length) })),
        el("ul", { class: "chips" }, server.resources.slice(0, 80).map((r) => el("li", { text: r })))));
    }
    const vars = Object.entries(server.vars || {});
    if (vars.length || server.tags.length) {
      blocks.push(el("div", { class: "block" },
        el("h3", {}, "About"),
        el("dl", { class: "vars" },
          server.tags.length ? [el("dt", { text: "tags" }), el("dd", { text: server.tags.join(", ") })] : [],
          vars.filter(([k]) => k !== "tags").map(([k, v]) => [el("dt", { text: k }), el("dd", { text: v })]))));
    }
  }
  panel.replaceChildren(head, facts, joinBlock(server), ...blocks);
}

// ---------------------------------------------------------------- the console

const consoleState = { history: [], cursor: -1, draft: "", pinned: true, lines: 0 };
const MAX_LINES = 2000;

function stamp() {
  return new Date().toLocaleTimeString("en-GB", { hour12: false });
}

function print(level, text) {
  const log = $("log");
  const placeholder = log.querySelector(".log-empty");
  if (placeholder) placeholder.remove();
  log.append(el("div", { class: `line ${level}` }, el("time", { text: stamp() }), el("span", { text })));
  if (++consoleState.lines > MAX_LINES) { log.firstElementChild.remove(); consoleState.lines--; }
  if (consoleState.pinned) log.scrollTop = log.scrollHeight;
}

function clearConsole() {
  consoleState.lines = 0;
  $("log").replaceChildren(el("p", { class: "log-empty", text: "Nothing here yet. What a server's scripts print shows up in this window." }));
}

function setConsole(open) {
  const panel = $("console");
  panel.hidden = !open;
  $("console-toggle").setAttribute("aria-pressed", open ? "true" : "false");
  if (open) {
    const log = $("log");
    log.scrollTop = log.scrollHeight;
    $("command").focus();
  } else if (panel.contains(document.activeElement)) {
    $("console-toggle").focus();
  }
}

/** Console lines that start the game. Mirrors the runtime/dev commands the core accepts. */
function startsGame(line) {
  const words = line.trim().split(/\s+/);
  if (words[0]?.toLowerCase() === "dev") return true;
  if (!["runtime", "rt"].includes(words[0]?.toLowerCase())) return false;
  return words.length === 2 && ["start", "launch"].includes(words[1]?.toLowerCase());
}

async function run(line) {
  const text = line.trim();
  if (!text) return;
  if (consoleState.history[0] !== text) consoleState.history.unshift(text);
  consoleState.history.length = Math.min(consoleState.history.length, 100);
  consoleState.cursor = -1;
  consoleState.pinned = true;
  // A launch begins a new run: empty the console before the core reports it, so
  // nothing printed by the previous game can be mistaken for this run's output.
  // Clearing here (not on an effect afterwards) keeps the launch command and
  // the core's "Started ..." message visible.
  if (startsGame(text)) clearConsole();
  let effect = "none";
  try { effect = await api.exec(text); } catch (error) { print("error", String(error)); }
  if (effect === "clear") clearConsole();
  else if (effect === "quit") api.quit();
  else if (effect === "settings") await loadSettings();
  else if (effect === "refresh") { await loadSettings(); refresh(); }
}

// ----------------------------------------------------------------- the status

function renderStatus() {
  const s = view.session;
  $("lamp").dataset.status = s.status;
  const text = $("status-text");
  if (s.status === "connected") {
    text.replaceChildren(
      "Connected to ", el("b", { text: s.serverName }),
      ` as ${s.playerName} #${s.playerId} · `,
      el("i", { text: s.ping >= 0 ? `${s.ping} ms` : "measuring" }),
      ` · ${s.players.length} player${s.players.length === 1 ? "" : "s"} · `,
      s.gameAttached ? "game attached" : "no game attached");
  } else if (s.status === "connecting") {
    text.replaceChildren("Connecting to ", el("b", { text: s.address }), "…");
  } else {
    text.replaceChildren("Not connected");
  }
  $("command").placeholder = s.status === "connected" ? "say hello, or help for the launcher's commands" : "connect 127.0.0.1:30120";
  const leave = $("status-disconnect");
  leave.hidden = s.status === "idle";
  leave.textContent = s.status === "connecting" ? "Stop" : "Disconnect";
}

// --------------------------------------------------------------- the settings

async function loadSettings() {
  view.settings = await api.settings();
  // Favourites and history live in the settings; mirror them onto the rows.
  for (const server of view.servers) {
    server.favorite = view.settings.favorites.includes(server.address);
  }
  renderSettings();
  renderList();
}

function renderSettings() {
  if (document.activeElement !== $("player-name")) $("player-name").value = view.settings.playerName;
  view.draftMasters = [...view.settings.masters];
  renderMasters();
  const count = view.settings.history.length;
  $("history-hint").textContent = count === 0 ? "No servers joined yet." : sixmI18n.text("Joined servers in Recent: {count}", { count });
  $("clear-history").disabled = count === 0;
}

function renderMasters() {
  const list = $("masters");
  if (view.draftMasters.length === 0) {
    return list.replaceChildren(el("li", { class: "none", text: "No master list. The server list will be empty." }));
  }
  list.replaceChildren(...view.draftMasters.map((url) =>
    el("li", {}, el("span", { class: "selectable", text: url }),
      el("button", { type: "button", class: "icon-btn", "data-remove-master": url, title: "Remove" }, icon("close"), el("span", { class: "sr", text: `Remove ${url}` })))));
}

function addMaster() {
  const input = $("master-new");
  const error = $("master-error");
  let value = input.value.trim().replace(/\/+$/, "");
  error.hidden = true;
  if (!value) return;
  if (/\s/.test(value) || (value.includes("://") && !/^https?:\/\//i.test(value))) {
    error.textContent = "That is not an address. Use something like https://example.com/servers.json or host:30110.";
    error.hidden = false;
    return;
  }
  if (!/^https?:\/\//i.test(value)) value = `http://${value}`;
  if (!view.draftMasters.includes(value)) view.draftMasters.push(value);
  input.value = "";
  renderMasters();
}

function showSection(section) {
  view.section = section;
  const settings = section === "settings";
  const runtime = section === "runtime";
  const host = section === "host";
  $("view-browser").hidden = settings || runtime || host;
  $("detail").hidden = settings || runtime || host;
  $("view-host").hidden = !host;
  $("view-settings").hidden = !settings;
  $("view-runtime").hidden = !runtime;
  for (const button of document.querySelectorAll(".rail-btn[data-view]")) {
    if (button.dataset.view === section) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
  clearInterval(view.runtimeTimer);
  clearInterval(view.hostTimer);
  if (runtime) {
    loadRuntime(true);
    if (!view.gameIni) loadGameIni();
    // A runtime ends on its own; keep what is shown true while the page is open.
    view.runtimeTimer = setInterval(() => loadRuntime(false), 2000);
  } else if (host) {
    loadHost(true);
    view.hostTimer = setInterval(() => loadHost(false), 1000);
  } else if (settings) renderSettings();
  else renderList();
}

// ---------------------------------------------------------------- the runtime

/** Read the runtime's state. `form` also puts the saved choices back into the fields. */
async function loadRuntime(form) {
  try { view.runtime = await api.runtime(); } catch (error) { print("error", String(error)); return; }
  renderRuntime(form);
}

function option(value, text, selected) {
  return el("option", { value, text, selected: selected ? true : undefined });
}

function renderRuntime(form) {
  const r = view.runtime;
  if (!r) return;
  if (form) {
    const chosen = r.known.find((k) => k.id === r.settings.kind);
    $("rt-kind").replaceChildren(option("", "None", !chosen), ...r.known.map((k) => option(k.id, k.name, k.id === r.settings.kind)));
    $("rt-profile").replaceChildren(option("", "The runtime's own choice", !r.settings.profile),
      ...(chosen ? chosen.profiles : []).map((p) => option(p, p === "series-x" ? "Series X" : p === "series-s" ? "Series S" : p, p === r.settings.profile)));
    $("rt-path").value = r.settings.path;
    $("rt-game").value = r.settings.gameDir;
    $("rt-mods").checked = !r.settings.noMods;
    $("rt-server").value = r.settings.server || "";
    $("rt-chat-key").value = r.settings.chatKey || "T";
    $("rt-scripts").checked = r.settings.runScripts !== false;
    for (const id of ["rt-path", "rt-game", "rt-profile", "rt-mods"]) $(id).disabled = !chosen;
  }

  const line = (term, kind, text) => el("li", {}, el("span", { class: "term", text: term }), el("span", { class: kind, text }));
  const found = $("rt-found");
  if (!r.name) {
    found.className = "found none";
    found.replaceChildren(el("li", { text: "No runtime is chosen. SixM works without one." }));
  } else {
    found.className = "found";
    found.replaceChildren(...[
      line(r.name, r.found ? "path" : "fault", r.found ? r.root : "Not found"),
      r.found && line("Release", r.version ? "path" : "note", r.version || "Not stated by the package"),
      r.gameDir && line("Game folder", "path", r.gameDir),
      ...r.blocks.map((text) => line("Cannot start", "fault", text)),
      ...r.warnings.map((text) => line("Warning", "warn", text)),
      ...r.notes.map((text) => line("Note", "note", text)),
      line("State", r.running || r.ready ? "good" : "note", r.running ? "Running" : r.ready ? "Ready to start" : "Not ready"),
    ].filter(Boolean));
  }

  const start = $("rt-start");
  start.textContent = r.running ? "Stop game" : "Launch game";
  start.className = r.running ? "btn danger big" : "btn primary big";
  start.disabled = !r.running && !r.ready;
  $("rt-dev").disabled = r.running || !r.ready;
}

async function saveRuntime() {
  const settings = {
    kind: $("rt-kind").value,
    path: $("rt-path").value.trim(),
    gameDir: $("rt-game").value.trim(),
    profile: $("rt-profile").value,
    noMods: !$("rt-mods").checked,
    server: $("rt-server").value.trim(),
    chatKey: $("rt-chat-key").value.trim() || "T",
    runScripts: $("rt-scripts").checked,
    allowNatives: false,
  };
  try { view.runtime = await api.saveRuntime(settings); } catch (error) { print("error", String(error)); setConsole(true); return false; }
  renderRuntime(true);
  $("rt-saved").textContent = "Saved and checked.";
  setTimeout(() => ($("rt-saved").textContent = ""), 2500);
  return true;
}

/** Start or stop through the console, so what happens is printed where the runtime's output goes. */
async function runtimeCommand(line) {
  setConsole(true);
  await run(line);
  await loadRuntime(false);
}

function gameMessage(key, fallback = key) {
  return view.gameIni?.localization?.messages?.[key] ?? fallback;
}

function gameChoice(value) {
  const slug = value.toLowerCase().replaceAll(" ", "_").replaceAll("-", "_");
  return gameMessage(`menu.choice.${slug}`, value);
}

function parseGameSettings(text, localization) {
  const entries = [];
  const catalogSettings = new Map((localization?.settings || []).map((setting) => [setting.key, setting]));
  const lines = text.split(/\r?\n/);
  let section = "general";
  let pendingComments = [];
  let order = 0;

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const heading = line.match(/^\s*\[([^\]]+)\]\s*(?:[;#].*)?$/);
    if (heading) {
      section = heading[1].trim().toLowerCase();
      pendingComments = [];
      continue;
    }
    const comment = line.match(/^\s*[;#]\s?(.*)$/);
    if (comment) {
      pendingComments.push(comment[1].trim());
      continue;
    }
    const entry = line.match(/^\s*([A-Za-z0-9_.-]+)\s*=\s*(.*?)(?:\s+[;#].*)?\s*$/);
    if (!entry) {
      if (line.trim()) pendingComments = [];
      continue;
    }
    const key = entry[1];
    if (key.startsWith("performance_backup_")) {
      pendingComments = [];
      continue;
    }
    const value = entry[2].trim();
    const valuesComment = pendingComments.find((item) => item.startsWith("Values:"));
    const description = [...pendingComments].reverse().find((item) => item && !item.startsWith("Values:")) || "";
    const separator = description.indexOf(". ");
    const label = separator > 0 ? description.slice(0, separator) : key.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
    const about = separator > 0 ? description.slice(separator + 2) : description;
    const valuesText = valuesComment?.slice("Values:".length).split(" Takes effect")[0].trim().replace(/\.$/, "") || "";
    const fallbackChoices = valuesText ? valuesText.split(/,\s*/).map((choice) => choice.trim()).filter(Boolean) : [];
    const range = fallbackChoices.map((choice) => choice.match(/^(-?\d+(?:\.\d+)?)\s+to\s+(-?\d+(?:\.\d+)?)$/i)).find(Boolean);
    const metadata = catalogSettings.get(key);
    const choices = metadata?.choices?.length
      ? metadata.choices
      : fallbackChoices.map((choice) => ({ value: choice, label: choice }));
    entries.push({
      key, value,
      label: metadata?.label || label,
      about: metadata?.about || about,
      choices, range, section, order: order++, lineIndex: index,
      page: metadata?.page || "settings",
      category: metadata?.section || "other",
    });
    pendingComments = [];
  }

  const latest = new Map();
  for (const entry of entries) latest.set(entry.key, entry);
  const sections = new Map();
  for (const entry of latest.values()) {
    if (!sections.has(entry.page)) {
      sections.set(entry.page, {
        id: entry.page,
        title: gameMessage(`look.tab.${entry.page}`, entry.page === "settings" ? "Settings" : entry.page),
        sections: new Map(),
      });
    }
    const page = sections.get(entry.page);
    if (!page.sections.has(entry.category)) {
      page.sections.set(entry.category, {
        id: entry.category,
        title: gameMessage(`look.section.${entry.category}`, entry.category),
        fields: [],
      });
    }
    page.sections.get(entry.category).fields.push(entry);
  }
  const pageOrder = ["display", "controls", "hud", "memory", "upscaling", "dlss5", "frames", "performance", "quality", "shadows", "textures", "water"];
  const sectionOrder = {
    display: ["output", "image", "hdr", "language", "startup", "subtitles", "menu", "other"],
    controls: ["mouse", "keyboard", "camera", "pad"],
    hud: ["panels", "panel_small", "indicators"],
    memory: ["memory"],
    upscaling: ["upscaler", "detail"],
    dlss5: ["dlss5_core", "dlss5_appearance", "dlss5_guides"],
    frames: ["generation", "compat", "latency", "blur"],
    performance: ["performance", "cache"],
    quality: ["untested"], shadows: ["untested"], textures: ["untested"], water: ["untested"],
  };
  const orderedPages = new Map();
  for (const id of pageOrder) {
    const page = sections.get(id);
    if (!page) continue;
    for (const category of page.sections.values()) category.fields.sort((a, b) => a.order - b.order);
    const order = sectionOrder[id] || [];
    page.sections = new Map([...page.sections].sort(([a], [b]) => {
      const ai = order.indexOf(a);
      const bi = order.indexOf(b);
      return (ai < 0 ? order.length : ai) - (bi < 0 ? order.length : bi);
    }));
    orderedPages.set(id, page);
  }
  for (const [id, page] of sections) {
    if (!orderedPages.has(id)) orderedPages.set(id, page);
  }
  return orderedPages;
}

function gameSettingValue(control) {
  if (control.type === "checkbox") return control.checked ? "on" : "off";
  if (control.type === "number" && control.value === "") return "default";
  return control.value;
}

function renderGameSettings(text) {
  const root = $("game-settings-sections");
  const tabs = $("game-settings-tabs");
  root.replaceChildren();
  tabs.replaceChildren();
  const sections = parseGameSettings(text, view.gameIni?.localization);
  const current = sections.has(view.gameSettingsSection) ? view.gameSettingsSection : sections.keys().next().value;
  view.gameSettingsSection = current || null;
  const pageIds = [...sections.keys()];
  for (const [name, page] of sections) {
    const title = page.title;
    const tabId = `game-settings-tab-${name.replace(/[^A-Za-z0-9_-]/g, "-")}`;
    const panelId = `game-settings-panel-${name.replace(/[^A-Za-z0-9_-]/g, "-")}`;
    tabs.append(el("button", {
      id: tabId, type: "button", class: "game-settings-tab", role: "tab",
      "aria-controls": panelId, "aria-selected": name === current ? "true" : "false",
      "aria-label": title, tabindex: name === current ? "0" : "-1",
      "data-settings-section": name,
      onclick: () => activateGameSettingsSection(name),
      onkeydown: (event) => moveGameSettingsTab(event, name, pageIds),
    }, el("span", { text: title })));
    const categoryPanels = [];
    for (const category of page.sections.values()) {
      const panel = el("div", { class: "panel game-settings-panel" });
      for (const setting of category.fields) {
        const id = `game-setting-${setting.key.replace(/[^A-Za-z0-9_-]/g, "-")}`;
        const description = setting.about;
        const hint = setting.choices.length
          ? `${description} ${sixmI18n.text("Available values:")} ${setting.choices.map((choice) => choice.label).join(", ")}.`
          : description;
        let control;
        if (setting.choices.length === 2 && setting.choices.some((choice) => choice.value === "off") && setting.choices.some((choice) => choice.value === "on")) {
          const on = setting.choices.find((choice) => choice.value === "on");
          const off = setting.choices.find((choice) => choice.value === "off");
          control = el("label", { class: "check game-setting-switch" },
            el("input", { id, type: "checkbox", checked: setting.value === "on", "data-setting-key": setting.key }),
            el("span", { text: setting.value === "on" ? on.label : off.label }));
        } else if (setting.range) {
          const low = Number(setting.range[1]);
          const high = Number(setting.range[2]);
          const decimals = Math.max((setting.range[1].split(".")[1] || "").length, (setting.range[2].split(".")[1] || "").length);
          control = el("input", {
            id, type: "number", min: String(Math.min(low, high)), max: String(Math.max(low, high)),
            step: decimals ? String(1 / (10 ** decimals)) : "1",
            value: setting.value === "default" ? "" : setting.value,
            placeholder: "default", "data-setting-key": setting.key,
          });
        } else if (setting.choices.length) {
          const choices = setting.choices.map((choice) => el("option", {
            value: choice.value,
            text: choice.label,
            selected: setting.value === choice.value,
          }));
          if (!setting.choices.some((choice) => choice.value === setting.value)) {
            choices.unshift(el("option", { value: setting.value, text: `${sixmI18n.text("Current value:")} ${gameChoice(setting.value)}`, selected: true }));
          }
          control = el("select", { id, "data-setting-key": setting.key }, ...choices);
        } else {
          control = el("input", { id, type: "text", value: setting.value, spellcheck: false, "data-setting-key": setting.key });
        }
        const onEdit = () => {
          if (control.type === "checkbox") {
            const selected = setting.choices.find((choice) => choice.value === (control.checked ? "on" : "off"));
            control.nextElementSibling.textContent = selected?.label || (control.checked ? "On" : "Off");
          }
          updateGameSettingsState();
        };
        control.addEventListener("input", onEdit);
        control.addEventListener("change", onEdit);
        panel.append(el("div", { class: "field game-setting" },
          el("div", { class: "field-text" }, el("label", { for: id, text: setting.label }), el("p", { class: "hint", text: hint })),
          el("div", { class: "field-control" }, control)));
      }
      categoryPanels.push(el("section", { class: "game-settings-category" },
        el("h4", { text: category.title }), panel));
    }
    root.append(el("div", {
      id: panelId, class: "group game-settings-group", role: "tabpanel",
      "aria-labelledby": tabId, hidden: name !== current,
    }, el("div", { class: "game-settings-page-heading" }, el("h3", { text: title })), ...categoryPanels));
  }
  activateGameSettingsSection(current);
  $("game-settings-prev").disabled = pageIds.length < 2;
  $("game-settings-next").disabled = pageIds.length < 2;
  if (!sections.size) root.append(el("p", { class: "hint", text: "No editable settings were found in this configuration." }));
  $("game-settings-preserved").textContent = gameMessage("settings.preserved", "Unrecognized keys, comments and internal backup values are kept when saving.");
  updateGameSettingsState();
}

function activateGameSettingsSection(section) {
  view.gameSettingsSection = section;
  const tabs = [...$("game-settings-tabs").querySelectorAll("[data-settings-section]")];
  const currentIndex = tabs.findIndex((tab) => tab.dataset.settingsSection === section);
  for (const tab of tabs) {
    const active = tab.dataset.settingsSection === section;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    const panel = document.getElementById(tab.getAttribute("aria-controls"));
    if (panel) panel.hidden = !active;
  }
  if (currentIndex >= 0) {
    $("game-settings-position").textContent = `${String(currentIndex + 1).padStart(2, "0")} / ${String(tabs.length).padStart(2, "0")}`;
    const strip = $("game-settings-tabs");
    const stripBounds = strip.getBoundingClientRect();
    const tabBounds = tabs[currentIndex].getBoundingClientRect();
    if (tabBounds.left < stripBounds.left) strip.scrollLeft -= stripBounds.left - tabBounds.left;
    else if (tabBounds.right > stripBounds.right) strip.scrollLeft += tabBounds.right - stripBounds.right;
  } else $("game-settings-position").textContent = "00 / 00";
  $("game-settings-prev").disabled = tabs.length < 2;
  $("game-settings-next").disabled = tabs.length < 2;
}

function stepGameSettingsPage(step) {
  const sections = [...$("game-settings-tabs").querySelectorAll("[data-settings-section]")].map((tab) => tab.dataset.settingsSection);
  if (sections.length < 2) return;
  const current = sections.indexOf(view.gameSettingsSection);
  activateGameSettingsSection(sections[(current + step + sections.length) % sections.length]);
}

function moveGameSettingsTab(event, section, sections) {
  const current = sections.indexOf(section);
  let next;
  if (event.key === "ArrowRight") next = (current + 1) % sections.length;
  else if (event.key === "ArrowLeft") next = (current - 1 + sections.length) % sections.length;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = sections.length - 1;
  else return;
  event.preventDefault();
  const tab = [...$("game-settings-tabs").querySelectorAll("[data-settings-section]")]
    .find((item) => item.dataset.settingsSection === sections[next]);
  activateGameSettingsSection(sections[next]);
  tab?.focus();
}

function serializeGameSettings(original) {
  const values = new Map([...$("game-settings-sections").querySelectorAll("[data-setting-key]")]
    .map((control) => [control.dataset.settingKey, gameSettingValue(control)]));
  const lines = original.split(/(\r?\n)/);
  const lastLine = new Map();
  for (let index = 0; index < lines.length; index += 2) {
    const match = lines[index].match(/^\s*([A-Za-z0-9_.-]+)\s*=/);
    if (match && values.has(match[1])) lastLine.set(match[1], index);
  }
  for (const [key, value] of values) {
    const index = lastLine.get(key);
    if (index === undefined) continue;
    const line = lines[index];
    const match = line.match(/^(\s*[A-Za-z0-9_.-]+\s*=\s*)(.*?)(\s+[;#].*)?$/);
    if (match) lines[index] = `${match[1]}${value}${match[3] || ""}`;
  }
  return lines.join("");
}

function updateGameSettingsState() {
  if (!view.gameIni) return;
  const controls = [...$("game-settings-sections").querySelectorAll("[data-setting-key]")];
  const invalid = controls.some((control) => !control.checkValidity());
  const changed = serializeGameSettings(view.gameIni.text) !== view.gameIni.text;
  $("game-ini-save").disabled = invalid || !changed;
  if (invalid) $("game-ini-status").textContent = "Check the highlighted value range";
  else if (changed) $("game-ini-status").textContent = "Unsaved changes";
  else if ($("game-ini-status").textContent === "Unsaved changes") $("game-ini-status").textContent = "Loaded";
}

async function loadGameIni() {
  if (view.gameIni && serializeGameSettings(view.gameIni.text) !== view.gameIni.text && !window.confirm("Discard unsaved settings.ini changes?")) return;
  try {
    view.gameIni = await api.gameSettings(sixmI18n.language);
    $("game-ini-path").textContent = view.gameIni.path;
    renderGameSettings(view.gameIni.text);
    $("game-ini-status").textContent = "Loaded";
  } catch (error) { $("game-ini-status").textContent = String(error); }
}

async function saveGameIni() {
  if (!view.gameIni) return;
  try {
    view.gameIni = await api.saveGameSettings(sixmI18n.language, view.gameIni.text, serializeGameSettings(view.gameIni.text));
    renderGameSettings(view.gameIni.text);
    $("game-ini-status").textContent = "Saved (used next launch).";
  } catch (error) { $("game-ini-status").textContent = String(error); }
}

window.addEventListener("sixm-languagechange", async () => {
  if (view.section === "settings") renderSettings();
  else if (view.section === "runtime") renderRuntime(false);
  else if (view.section === "host") loadHost(false);
  else { renderList(); renderDetail(); }
  if (!view.gameIni || !api.gameSettings) return;
  const original = view.gameIni.text;
  const draft = serializeGameSettings(original);
  const section = view.gameSettingsSection;
  try {
    const localized = await api.gameSettings(sixmI18n.language);
    localized.text = original;
    view.gameIni = localized;
    view.gameSettingsSection = section;
    renderGameSettings(draft);
  } catch (_) {
    // Other runtimes may not expose a localization catalog.
  }
});

function hostLog(level, text) {
  const log = $("host-log");
  const pinned = log.scrollHeight - log.scrollTop - log.clientHeight < 32;
  log.append(el("div", { class: `line ${level}` }, el("time", { text: stamp() }), el("span", { text })));
  if (++view.hostLines > MAX_LINES) { log.firstElementChild.remove(); view.hostLines--; }
  if (pinned) log.scrollTop = log.scrollHeight;
}

async function loadHost(form = false) {
  try {
    const s = await api.localServer();
    view.host = s;
    $("host-state").textContent = s.running ? sixmI18n.text("Running · {players} players · {bots} bots", { players: s.players, bots: s.bots }) : "Stopped";
    $("host-start").textContent = s.running ? "Stop server" : "Start server";
    $("host-start").className = s.running ? "btn danger big" : "btn primary big";
    $("host-command").disabled = !s.running;
    $("host-play").disabled = !s.running;
    for (const id of ["host-name", "host-bind", "host-port", "host-password", "host-save"]) $(id).disabled = s.running;
    $("host-path").textContent = s.dataDir || "Server files are stored in the SixM profile directory.";
    if (form) {
      $("host-name").value = view.settings.localServer?.name || "SixM Local";
      $("host-bind").value = view.settings.localServer?.bindAddress || "0.0.0.0";
      $("host-port").value = view.settings.localServer?.port || 30120;
      $("host-password").value = view.settings.localServer?.password || "";
      try {
        const addresses = await api.localServerAddresses();
        $("host-address-options").replaceChildren(...addresses.map((address) => el("option", { value: address })));
      } catch (_) {}
    }
    const metrics = [["Players", s.players], ["Tick", s.tick], ["Resources", (s.resources || []).join(", ") || "—"], ["Headless clients", s.bots], ["Uptime", `${s.uptimeSeconds}s`]];
    $("host-metrics").replaceChildren(...metrics.map(([name, value]) => el("div", {}, el("dt", { text: name }), el("dd", { text: value }))));
    const addresses = s.addresses || [];
    $("host-addresses").replaceChildren(...(addresses.length ? addresses.map((address) => el("code", { text: address })) : [el("span", { class: "quiet", text: "Start the server to see LAN/VPN addresses." })]));
    $("host-web-addresses").replaceChildren(...((s.webAddresses || []).length ? s.webAddresses.map((address) => el("a", { href: address, target: "_blank", rel: "noreferrer", text: address })) : [el("span", { class: "quiet", text: "Start the server to see the local status address." })]));
  } catch (error) { $("host-state").textContent = String(error); }
}

async function saveHost() {
  try {
    const settings = { name: $("host-name").value.trim(), bindAddress: $("host-bind").value.trim(), port: Number($("host-port").value), password: $("host-password").value };
    view.settings = await api.saveLocalServer(settings);
    $("host-status").textContent = "Saved.";
    await loadHost(true);
  } catch (error) { $("host-status").textContent = String(error); }
}

async function hostCommand(line) {
  if (!line.trim()) return;
  hostLog("input", line);
  $("host-command").value = "";
  try { await api.localCommand(line); }
  catch (error) { hostLog("error", String(error)); }
}

async function toggleHost() {
  $("host-start").disabled = true;
  try {
    if (view.host?.running) await api.stopLocalServer();
    else await api.startLocalServer();
  } catch (error) { hostLog("error", String(error)); }
  finally { $("host-start").disabled = false; }
  await loadHost();
}

async function playLocal(startServer) {
  try {
    if (startServer) await api.startLocalServer();
    const host = await api.localServer();
    if (!host.running) throw "Start the local server first.";
    await loadRuntime(true);
    $("rt-server").value = host.clientAddress || `127.0.0.1:${host.port}`;
    if (!await saveRuntime()) return;
    showSection("runtime");
    await runtimeCommand("runtime start");
  } catch (error) { hostLog("error", String(error)); print("error", String(error)); setConsole(true); }
}

// ------------------------------------------------------------------- actions

async function connect(address, secure, password = "", room = "lobby", roomPassword = "", accountName = "", accountPassword = "", accountRegister = false) {
  try { await api.connect(address, secure, password, room, roomPassword, accountName, accountPassword, accountRegister); } catch (error) { print("error", String(error)); setConsole(true); }
}

function focusRow(address) {
  const row = $("rows").querySelector(`tr[data-address="${CSS.escape(address)}"]`);
  if (row) { row.focus({ preventScroll: true }); row.scrollIntoView({ block: "nearest" }); }
}

function moveSelection(step) {
  const rows = [...$("rows").querySelectorAll("tr[data-address]")];
  if (rows.length === 0) return;
  const index = rows.findIndex((r) => r.dataset.address === view.selected);
  const next = rows[Math.max(0, Math.min(rows.length - 1, index < 0 ? 0 : index + step))];
  selectServer(next.dataset.address);
  renderList();
  focusRow(next.dataset.address);
}

function wire() {
  for (const button of document.querySelectorAll(".rail-btn[data-view]")) {
    button.addEventListener("click", () => showSection(button.dataset.view));
  }
  $("console-toggle").addEventListener("click", () => setConsole($("console").hidden));
  $("runtime-form").addEventListener("submit", (event) => { event.preventDefault(); saveRuntime(); });
  // Choosing another runtime changes what the other fields mean: save at once.
  $("rt-kind").addEventListener("change", saveRuntime);
  for (const button of document.querySelectorAll("[data-directory-for]")) {
    button.addEventListener("click", async () => {
      try {
        const path = await api.pickDirectory();
        if (typeof path === "string") {
          const input = $(button.dataset.directoryFor);
          input.value = path;
          input.dispatchEvent(new Event("change", { bubbles: true }));
        }
      } catch (error) {
        print("error", `Could not open the folder picker: ${error}`);
        setConsole(true);
      }
    });
  }
  $("rt-start").addEventListener("click", async () => {
    if (view.runtime?.running) return runtimeCommand("runtime stop");
    if (await saveRuntime()) await runtimeCommand("runtime start");
  });
  $("rt-dev").addEventListener("click", async () => { if (await saveRuntime()) await playLocal(true); });
  $("game-ini-load").addEventListener("click", loadGameIni);
  $("game-ini-save").addEventListener("click", saveGameIni);
  $("game-settings-prev").addEventListener("click", () => stepGameSettingsPage(-1));
  $("game-settings-next").addEventListener("click", () => stepGameSettingsPage(1));
  $("host-form").addEventListener("submit", (event) => { event.preventDefault(); saveHost(); });
  $("host-start").addEventListener("click", toggleHost);
  $("host-prompt").addEventListener("submit", (event) => { event.preventDefault(); hostCommand($("host-command").value); });
  $("host-play").addEventListener("click", () => playLocal(false));
  $("console-close").addEventListener("click", () => setConsole(false));
  $("refresh").addEventListener("click", refresh);
  $("search").addEventListener("input", (e) => { view.query = e.target.value; renderList(); });
  $("hide-empty").addEventListener("change", (e) => { view.hideEmpty = e.target.checked; renderList(); });
  $("hide-full").addEventListener("change", (e) => { view.hideFull = e.target.checked; renderList(); });

  for (const button of document.querySelectorAll(".servers th button[data-sort]")) {
    button.addEventListener("click", () => {
      const key = button.dataset.sort;
      // A first click sorts the way that is most useful: fullest first, nearest first, A to Z.
      view.sort = view.sort.key === key ? { key, dir: -view.sort.dir } : { key, dir: key === "players" ? -1 : 1 };
      renderList();
    });
  }

  $("rows").addEventListener("click", async (event) => {
    const fav = event.target.closest("[data-fav]");
    if (fav) {
      event.stopPropagation();
      const server = view.servers.find((s) => s.address === fav.dataset.fav);
      if (!server) return;
      try { server.favorite = await api.setFavorite(server.address, !server.favorite); } catch (error) { print("warn", String(error)); }
      view.settings = await api.settings();
      return renderList();
    }
    const row = event.target.closest("tr[data-address]");
    if (!row) return;
    if (row.dataset.address !== view.selected) { selectServer(row.dataset.address); renderList(); }
    // The list was redrawn: put the keyboard back on the row that was clicked.
    focusRow(row.dataset.address);
  });
  $("rows").addEventListener("dblclick", (event) => {
    const row = event.target.closest("tr[data-address]");
    const server = row && view.servers.find((s) => s.address === row.dataset.address);
    if (server && (server.compatible || !server.online)) connect(server.address, server.secure);
  });
  $("rows").addEventListener("keydown", (event) => {
    if (event.target.closest("[data-fav]")) return;
    if (event.key === "ArrowDown") { event.preventDefault(); moveSelection(1); }
    else if (event.key === "ArrowUp") { event.preventDefault(); moveSelection(-1); }
    else if (event.key === "Enter") {
      const server = view.servers.find((s) => s.address === view.selected);
      if (server && (server.compatible || !server.online)) connect(server.address, server.secure);
    }
  });
  $("rows").addEventListener("focusin", (event) => {
    const row = event.target.closest("tr[data-address]");
    if (row && event.target === row && row.dataset.address !== view.selected) { selectServer(row.dataset.address); renderList(); focusRow(row.dataset.address); }
  });

  document.addEventListener("click", (event) => {
    const passwordToggle = event.target.closest("[data-password-toggle]");
    if (passwordToggle) {
      const input = passwordToggle.closest(".password-field")?.querySelector("input");
      if (!input) return;
      const visible = input.type === "password";
      input.type = visible ? "text" : "password";
      const label = visible ? "Hide password" : "Show password";
      passwordToggle.setAttribute("aria-label", label);
      passwordToggle.title = label;
      passwordToggle.replaceChildren(icon(visible ? "eye-off" : "eye"));
      input.focus({ preventScroll: true });
      return;
    }
    const target = event.target.closest("[data-action]");
    if (!target) return;
    const action = target.dataset.action;
    if (action === "connect") {
      const form = target.closest(".join");
      const password = form?.querySelector(".join-password")?.value || "";
      const room = form?.querySelector(".join-room")?.value.trim() || "lobby";
      const roomPassword = form?.querySelector(".join-room-password")?.value || "";
      connect(target.dataset.address, Boolean(target.dataset.secure), password, room, roomPassword,
        form?.querySelector("[data-account-name]")?.value.trim() || "",
        form?.querySelector("[data-account-password]")?.value || "",
        Boolean(form?.querySelector("[data-account-register]")?.checked));
    }
    else if (action.startsWith("friend-")) {
      const form=target.closest(".join"), friendId=target.dataset.target || form?.querySelector("[data-friend-target]")?.value.trim();
      if (!friendId) return;
      const kinds={"friend-add":"add","friend-remove":"remove","friend-block":"block","friend-unblock":"unblock","friend-invite":"inviteParty"};
      const kind=kinds[action];
      if(kind) api.friendAction({action:kind,target:friendId});
      else if(action==="friend-note") api.friendAction({action:"note",target:friendId,note:form.querySelector(`[data-friend-note="${CSS.escape(friendId)}"]`)?.value || ""});
      else if(action==="friend-group") api.friendAction({action:"group",target:friendId,group:form.querySelector(`[data-friend-group="${CSS.escape(friendId)}"]`)?.value || ""});
      else if(action==="friend-message"){const message=window.prompt("Message this friend");if(message)api.friendAction({action:"message",target:friendId,text:message});}
    }
    else if (action === "launch-room") {
      const form = target.closest(".join");
      const room = form?.querySelector(".join-room")?.value.trim() || "lobby";
      // This path starts the game without going through run(), so clear here too.
      clearConsole();
      api.launchRoom(target.dataset.address, Boolean(target.dataset.secure), form?.querySelector(".join-password")?.value || "", room, form?.querySelector(".join-room-password")?.value || "")
        .then((text) => print("info", text)).catch((error) => { print("error", String(error)); setConsole(true); });
    }
    else if (action === "select-room") {
      const form = target.closest(".join");
      const input = form?.querySelector(".join-room");
      if (input) { input.value = target.dataset.room || "lobby"; input.focus({ preventScroll: true }); }
    }
    else if (action === "room-create") {
      const form = target.closest(".room-lobby");
      api.roomAction({ action: "create", room: {
        name: form?.querySelector("[data-room-create-name]")?.value || null,
        public: Boolean(form?.querySelector("[data-room-create-public]")?.checked),
        password: form?.querySelector("[data-room-create-password]")?.value || null,
        mode: form?.querySelector("[data-room-create-mode]")?.value || "freeroam",
        description: form?.querySelector("[data-room-create-description]")?.value || "",
        maxPlayers: 0, teams: readRoomTeams(form, "create"),
        restoreStory: Boolean(form?.querySelector("[data-room-create-restore]")?.checked),
      }});
    }
    else if (action === "room-update") {
      const form = target.closest(".room-lobby");
      api.roomAction({ action: "update", name: form?.querySelector("[data-room-edit-name]")?.value.trim(), mode: form?.querySelector("[data-room-edit-mode]")?.value.trim(), description: form?.querySelector("[data-room-edit-description]")?.value || "", public: Boolean(form?.querySelector("[data-room-edit-public]")?.checked), password: form?.querySelector("[data-room-edit-password]")?.value || "", teams: readRoomTeams(form, "edit") });
    }
    else if (action === "room-kick") api.roomAction({ action: "kick", player: Number(target.dataset.player) });
    else if (action === "room-transfer") api.roomAction({ action: "transferOwner", player: Number(target.dataset.player) });
    else if (action === "room-invite") {
      const player = Number(target.closest(".room-lobby")?.querySelector("[data-room-invite-id]")?.value);
      if (Number.isInteger(player) && player > 0 && player <= 65535) api.roomAction({ action: "invite", player });
    }
    else if (action === "room-join") {
      const form = target.closest(".room-lobby");
      const name = form?.querySelector("[data-room-join-name]")?.value.trim();
      if (name) api.roomAction({ action: "join", name, password: form.querySelector("[data-room-join-password]")?.value || null, invite: form.querySelector("[data-room-join-invite]")?.value.trim() || null });
    }
    else if (action === "party-create") api.partyAction({ action: "create", name: target.closest(".party-lobby")?.querySelector("[data-party-name]")?.value.trim() || null });
    else if (action === "party-join") {
      const invite = target.closest(".party-lobby")?.querySelector("[data-party-join-code]")?.value.trim();
      if (invite) api.partyAction({ action: "join", invite });
    }
    else if (action === "party-leave") api.partyAction({ action: "leave" });
    else if (action === "party-invite") {
      const player = Number(target.closest(".party-lobby")?.querySelector("[data-party-invite-id]")?.value);
      if (Number.isInteger(player) && player > 0 && player <= 65535) api.partyAction({ action: "invite", player });
    }
    else if (action === "party-kick") api.partyAction({ action: "kick", player: Number(target.dataset.player) });
    else if (action === "party-join-room") {
      const form = target.closest(".party-lobby");
      const name = form?.querySelector("[data-party-room-name]")?.value.trim() || "lobby";
      api.partyAction({ action: "joinRoom", name, password: form?.querySelector("[data-party-room-password]")?.value || null, invite: form?.querySelector("[data-party-room-invite]")?.value.trim() || null });
    }
    else if (action === "disconnect") api.disconnect();
    else if (action === "open-settings") showSection("settings");
    else if (action === "clear-filters") {
      view.query = ""; view.hideEmpty = false; view.hideFull = false;
      $("search").value = ""; $("hide-empty").checked = false; $("hide-full").checked = false;
      renderList();
    }
  });
  $("detail").addEventListener("change", (event) => {
    if (event.target.matches("[data-room-team]")) api.roomAction({ action: "selectTeam", team: event.target.value || null });
  });
  $("status-disconnect").addEventListener("click", () => api.disconnect());

  $("detail").addEventListener("submit", (event) => {
    if (event.target.id !== "direct-form") return;
    event.preventDefault();
    const value = $("direct-address").value.trim();
    const error = $("direct-error");
    if (!/^[\w.\-:[\]]+$/.test(value) || !value) {
      error.textContent = "Enter an address such as 127.0.0.1:30120 or play.example.com.";
      error.hidden = false;
      $("direct-address").focus();
      return;
    }
    error.hidden = true;
    connect(value, $("direct-secure").checked, $("direct-password").value, $("direct-room").value.trim() || "lobby", $("direct-room-password").value);
  });

  $("prompt").addEventListener("submit", (event) => {
    event.preventDefault();
    const input = $("command");
    const line = input.value;
    input.value = "";
    run(line);
  });
  $("command").addEventListener("keydown", (event) => {
    const input = event.target;
    const h = consoleState.history;
    if (event.key === "ArrowUp" && h.length) {
      event.preventDefault();
      if (consoleState.cursor < 0) consoleState.draft = input.value;
      consoleState.cursor = Math.min(h.length - 1, consoleState.cursor + 1);
      input.value = h[consoleState.cursor];
    } else if (event.key === "ArrowDown" && consoleState.cursor >= 0) {
      event.preventDefault();
      consoleState.cursor -= 1;
      input.value = consoleState.cursor < 0 ? consoleState.draft : h[consoleState.cursor];
    }
  });
  $("log").addEventListener("scroll", () => {
    const log = $("log");
    consoleState.pinned = log.scrollHeight - log.scrollTop - log.clientHeight < 24;
  });

  $("master-add").addEventListener("click", addMaster);
  $("master-new").addEventListener("keydown", (event) => { if (event.key === "Enter") { event.preventDefault(); addMaster(); } });
  $("masters").addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-master]");
    if (!button) return;
    view.draftMasters = view.draftMasters.filter((m) => m !== button.dataset.removeMaster);
    renderMasters();
  });
  $("clear-history").addEventListener("click", async () => {
    await api.clearHistory();
    for (const server of view.servers) server.lastJoined = 0;
    await loadSettings();
  });
  $("settings-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    addMaster();
    if (!$("master-error").hidden) return;
    const before = view.settings.masters.join("\n");
    view.settings = await api.saveSettings($("player-name").value, view.draftMasters);
    $("player-name").value = view.settings.playerName;
    renderSettings();
    $("saved").textContent = "Saved.";
    setTimeout(() => ($("saved").textContent = ""), 2500);
    if (view.settings.masters.join("\n") !== before) refresh();
  });

  document.addEventListener("keydown", (event) => {
    const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || "");
    if (event.key === "F8") { event.preventDefault(); setConsole($("console").hidden); }
    else if (event.key === "Escape" && !$("console").hidden) { event.preventDefault(); setConsole(false); }
    else if (event.key === "F5") { event.preventDefault(); if (view.section === "runtime") loadRuntime(false); else if (view.section === "host") loadHost(false); else if (view.section !== "settings") refresh(); }
    else if ((event.key === "/" && !typing) || (event.key.toLowerCase() === "f" && (event.ctrlKey || event.metaKey))) {
      if (["settings", "runtime", "host"].includes(view.section)) return;
      event.preventDefault();
      $("search").focus();
      $("search").select();
    }
  });
}

function onEvent(event) {
  if (event.type === "log") {
    if (/^\[(server|GM)\]/.test(event.text)) hostLog(event.level, event.text.replace(/^\[(server|GM)\]\s*/, ""));
    print(event.level, event.text);
    // A failed join is worth seeing even with the console shut.
    if (event.level === "error" && event.text.startsWith("Could not join")) setConsole(true);
    // A runtime prints when it starts and when it ends: bring its page up to date soon after.
    if (view.section === "runtime") {
      clearTimeout(view.runtimeSoon);
      view.runtimeSoon = setTimeout(() => loadRuntime(false), 400);
    }
  } else if (event.type === "state") {
    const before = view.session.status;
    const count = view.session.players.length;
    const was = view.session.address;
    view.session = event.state;
    renderStatus();
    renderDetail();
    // Joining, leaving, or anyone else doing so changes what the selected server would report: ask it again.
    const about = event.state.address || was;
    if (view.selected && view.selected === about && (event.state.status !== before || event.state.players.length !== count)) {
      setTimeout(() => { if (view.selected === about) selectServer(about); }, 400);
    }
    if (event.state.status === "connected" && before !== "connected") {
      setConsole(true);
      api.settings().then((settings) => {
        view.settings = settings;
        const recent = settings.history.find((h) => h.address === event.state.address);
        const row = view.servers.find((s) => s.address === event.state.address);
        if (row && recent) row.lastJoined = recent.joinedAt;
        else if (!row) refresh();
        renderList();
      });
    }
  }
}

async function start() {
  wire();
  clearConsole();
  $("preview-notice").hidden = !api.preview;
  await api.listen(onEvent);
  const version = await api.version();
  $("version").textContent = version;
  $("rail-version").textContent = version ? `v${version}` : "";
  view.session = await api.state();
  renderStatus();
  renderDetail();
  await loadSettings();
  showSection("runtime");
  const runtimeForm = $("runtime-form");
  runtimeForm.scrollTop = 0;
  requestAnimationFrame(() => { runtimeForm.scrollTop = 0; });
  refresh();
}

start();
