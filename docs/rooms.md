# Rooms

A SixM server can host several isolated multiplayer worlds at one address. `lobby` remains the default, so a few
friends can connect without creating a room. A room can be created by joining a new room name or from the launcher's
room controls. The server keeps room metadata in memory; it does not survive a server restart. A room closes when its
owner leaves, and the server removes an unowned room when its last member leaves.

## Browse and join

The launcher lists public rooms for each server, including mode, member count, capacity, teams, and whether a
password is required. You can connect to a room directly by entering the server address and room name, even if you
have not connected to that server before. If the name is new, the server creates a public freeroam room (or a locked
room when a room password is supplied); its creator becomes the owner and can configure mode, teams, and visibility
from the room lobby after connecting:

```powershell
.\sixm-client.exe --host play.example.com --room friends --room-password "shared phrase"
```

The room password is separate from the server password. Connected clients can also switch rooms from the launcher;
the in-game zlarp panel can refresh the room list and join a listed room. Rooms scoped as private are hidden from
public server lists. A private room can still be joined with its password or a member-bound invitation code.

## Parties across rooms

A party is a preformed player group that exists independently of a room. It can be created in the server lobby,
receive member-bound invitations, and move as a group when its leader joins a room. Only online members move; each
member still passes the destination room's password/invite and capacity checks. If the leader disconnects, leadership
moves to an online member. A party is removed when its last member leaves. The launcher and zlarp's in-game Party page
can create/join/leave parties, invite or remove members, and move the party into the selected room. Party grouping is
separate from a room's in-game faction or squad assignment.

## Create and manage

Room creation accepts an optional name, public visibility, optional password, mode, description, capacity, and team
definitions. `freeroam`, `story`, and other short mode names are room metadata; a server resource decides how a mode
changes gameplay. Teams have an ID, display name, and optional capacity. These represent in-game factions or squads,
such as those offered by a competitive mode; they are not preformed parties. Current room members can see the owner and
their team. Members can select a configured team. The owner can edit room details, invite an online player by ID,
remove a member, and transfer ownership to another current member. Story room ownership cannot be transferred.

An invite code is bound to the intended online player and can be used once. The owner shares the returned code with
that player. The server verifies the player identity, room, password or invitation, and capacity before changing
membership. Room operations use the authenticated SixM player profile and are checked by the server.

Client integrations can use `Client::room_action(RoomAction)` for `Create`, `Update`, `Join`, `Invite`, `Kick`,
`TransferOwner`, `SelectTeam`, and story checkpoints. `Client::party_action(PartyAction)` covers party create, invite,
join, leave, kick, and leader-directed room changes. The server answers with authoritative room and party updates.
Room listings are also available through `GET /rooms.json`, `GET /info.json`, and the master server's listing records.
Passwords and invitation codes are never placed in public room listings.

Room names are trimmed, case-sensitive, and at most 32 UTF-8 bytes. They cannot contain control characters, `/`, or
`\\`. Passwords may be at most 128 UTF-8 bytes and cannot contain control characters. A server allows up to 256
rooms. Passwords protect room entry; use TLS when they must be protected on the network path.

Story rooms follow their owner and cannot transfer ownership. When the owner leaves or disconnects, the server saves
the latest checkpoint it received and then closes the room, removing its remaining members. A checkpoint is stored
per authenticated owner in `sixm-story-archives.json`; the owner can request it when creating another story room.
Clients send `RoomAction::StorySnapshot`, and the server sends `StoryRestore` to that owner on restored room creation.
This is the save/restore protocol seam: zlarp currently has no supported GTA mission-progress read/write interface,
so it cannot automatically capture or apply the live story mission state yet. Server restart clears rooms but retains
the checkpoint file for a later restore.

## Keep resource behavior in the room

Player snapshots, shared-entity streaming, vehicle seats, voice, and built-in chat are scoped to a room. A client
script event that calls `TriggerClientEvent` is scoped to the source player's room for both broadcasts (`-1`) and
single-player targets. Server and console events keep their global scope.

Server resources can query rooms with:

```lua
GetPlayerRoom(playerId)
GetPlayersInRoom(roomName)
GetNumPlayersInRoom(roomName)
```

Use `TriggerClientEventInRoom(eventName, roomName, target, ...)` for an explicit room-scoped event. `target` may be
`-1` for everyone in that room or one player ID in that room. An ID from another room is refused. The built-in chat
resource exposes `exports.chat:announceInRoom(room, text)`; ordinary server announcements remain global. The legacy
`GetPlayers()` and `GetNumPlayers()` cover the whole server.

## Text chat channels

The built-in SixM host chat accepts `chat:send` with `[channel, target, text]`.
`all` is contextual: it reaches only the sender's lobby or current room. `party`
reaches connected members of the sender's server party; `team` reaches players
assigned to the same configured room team; `nearby` reaches players in the same
room within 80 world units of the sender's latest server-received position; and
`private` accepts an online player number or a stable player UUID and can cross
room boundaries. A UUID can be obtained with zlarp's `/id` command. When the
recipient is offline, the server stores the message beside its player profile,
delivers it after the next successful login, and removes it after the client
acknowledges receipt. The queue is bounded to 100 messages per player.
The server applies each recipient rule, so a client cannot choose an arbitrary
recipient list. The original one-argument `chat:send(text)` remains supported
for existing resources and follows the resource chat room scope.

zlarp's in-game chat sends plain text to the current lobby/room by default.
Prefixes select channels: `/all`, `/room`, `/team`, `/party`, `/nearby`, and
`/dm <player-id-or-uuid>`. Unavailable channels return a chat error. Each
received line includes its channel label and uses a distinct channel color.

## Voice chat

In the zlarp game integration, hold `X` to talk. `/voice nearby`, `/voice party`,
`/voice team`, and `/voice space` select the audience. Nearby voice is
limited to the configured `sv_voicedistance` and the current room. Party voice
follows the preformed server party across rooms; team voice reaches members of
the same configured room faction/squad; space voice reaches everyone in the
current lobby or room. The server chooses recipients from current membership,
team assignment, and reported game positions. Voice audio is Opus encoded and
relayed without server-side decoding. Microphone and speaker access use the
default Windows audio devices.
