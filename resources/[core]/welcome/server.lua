-- Refuse a connection before the player gets a slot.
AddEventHandler('playerConnecting', function(name, setKickReason)
  if #name < 2 then
    setKickReason('Your name must be at least 2 characters long.')
  end
end)

AddEventHandler('playerJoined', function(id, name)
  local room = GetPlayerRoom(id)
  exports.chat:announceInRoom(room, ('%s joined (%d online)'):format(name, GetNumPlayersInRoom(room)))
  TriggerClientEvent('chat:message', id, 'server', GetConvar('welcome_message', 'Welcome to SixM!'))
end)

AddEventHandler('playerDropped', function(reason)
  local id = source
  local name = GetPlayerName(id) or ('player ' .. id)
  local room = GetPlayerRoom(id)
  if room then exports.chat:announceInRoom(room, ('%s left (%s)'):format(name, reason)) end
end)

-- `players` lists who is online; anyone may run it.
RegisterCommand('players', function(src)
  local lines = {}
  local room = src ~= 0 and GetPlayerRoom(src) or nil
  local players = room and GetPlayersInRoom(room) or GetPlayers()
  for _, id in ipairs(players) do
    local pos = GetPlayerCoords(id)
    lines[#lines + 1] = ('#%d %s  %dms  (%.1f, %.1f, %.1f)'):format(
      id, GetPlayerName(id), GetPlayerPing(id), pos.x, pos.y, pos.z)
  end
  local text = #lines > 0 and table.concat(lines, '\n') or 'nobody is online'
  if src == 0 then
    print(text)
  else
    TriggerClientEvent('chat:message', src, 'server', text)
  end
end, false)
