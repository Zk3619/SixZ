local values = {}
local revisions = {}
local listeners = {}

local function apply(entry)
  if type(entry) ~= 'table' or type(entry.key) ~= 'string' then return end
  local previous = revisions[entry.key] or 0
  if type(entry.revision) ~= 'number' or entry.revision < previous then return end
  values[entry.key] = entry.value
  revisions[entry.key] = entry.revision
  TriggerEvent('worldstate:localChanged', entry.key, entry.value, entry.revision, entry.updatedBy)
  for _, callback in ipairs(listeners) do
    callback(entry.key, entry.value, entry.revision, entry.updatedBy)
  end
end

RegisterNetEvent('worldstate:snapshot', function(entries, nextOffset)
  if type(entries) ~= 'table' then return end
  for _, entry in ipairs(entries) do apply(entry) end
  if type(nextOffset) == 'number' then
    TriggerServerEvent('worldstate:request', nextOffset)
  end
end)

RegisterNetEvent('worldstate:changed', function(entry)
  apply(entry)
end)

RegisterNetEvent('worldstate:error', function(reason)
  TriggerEvent('worldstate:syncError', reason)
end)

exports('get', function(key)
  return values[key], revisions[key] or 0
end)

exports('onChanged', function(callback)
  assert(type(callback) == 'function', 'onChanged expects a callback')
  listeners[#listeners + 1] = callback
  return #listeners
end)

TriggerServerEvent('worldstate:request', 0)
