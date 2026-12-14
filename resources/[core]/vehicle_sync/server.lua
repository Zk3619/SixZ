local CREATE_INTERVAL = 2
local MAX_COORD = 200000
local lastCreate = {}

local function finite(value)
  return type(value) == 'number' and value == value
    and value > -math.huge and value < math.huge
end

RegisterNetEvent('vehicle_sync:create', function(model, x, y, z, heading, seat)
  local player = source
  local now = os.time()
  if lastCreate[player] and now - lastCreate[player] < CREATE_INTERVAL then return end
  if type(model) ~= 'string' or #model ~= 18 or not model:match('^0x[%da-fA-F]+$') then return end
  if not finite(x) or not finite(y) or not finite(z) or not finite(heading) then return end
  if math.abs(x) > MAX_COORD or math.abs(y) > MAX_COORD or math.abs(z) > MAX_COORD then return end
  seat = math.floor(tonumber(seat) or 0)
  if seat < 0 or seat > 15 then return end

  local playerPosition = GetPlayerCoords(player)
  if type(playerPosition) ~= 'table' then return end
  local dx, dy, dz = x - playerPosition.x, y - playerPosition.y, z - playerPosition.z
  if dx * dx + dy * dy + dz * dz > 20 * 20 then return end

  lastCreate[player] = now
  local id = CreateVehicle(model, x, y, z, heading)
  if not id then return end
  local seated = SetPlayerIntoVehicle(player, id, seat)
  if not seated then
    DeleteEntity(id)
    return
  end
  TriggerClientEvent('vehicle_sync:created', player, id, seat, model)
end)

AddEventHandler('playerDropped', function()
  lastCreate[source] = nil
end)
