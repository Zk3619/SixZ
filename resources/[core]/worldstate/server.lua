local PAGE_SIZE = 32
local MAX_KEY_BYTES = 192
local MAX_VALUE_BYTES = 16384
local SCHEMA = [[
CREATE TABLE IF NOT EXISTS sixm_world_state (
  world_id TEXT NOT NULL,
  state_key TEXT NOT NULL,
  value_json TEXT NOT NULL,
  revision INTEGER NOT NULL,
  updated_by TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (world_id, state_key)
)
]]

local worldId = GetConvar('worldstate_id', 'default')
if type(worldId) ~= 'string' or #worldId < 1 or #worldId > 96 then
  worldId = 'default'
end

local schemaReady = false
local function ensureSchema()
  if schemaReady then return end
  DB.await.execute(SCHEMA)
  schemaReady = true
end

local function validKey(key)
  return type(key) == 'string'
    and #key > 0 and #key <= MAX_KEY_BYTES
    and key:match('^[%w_:%-%.]+$') ~= nil
end

local function validateValue(value)
  local ok, encoded = pcall(json.encode, value)
  if not ok or type(encoded) ~= 'string' then
    return nil, 'value is not JSON encodable'
  end
  if #encoded > MAX_VALUE_BYTES then
    return nil, ('value exceeds %d bytes'):format(MAX_VALUE_BYTES)
  end
  return encoded
end

local function sendSnapshot(playerId, offset)
  ensureSchema()
  local rows = DB.await.query(
    'SELECT state_key, value_json, revision, updated_by FROM sixm_world_state '
      .. 'WHERE world_id = ? ORDER BY state_key LIMIT ? OFFSET ?',
    { worldId, PAGE_SIZE, offset }) or {}
  local entries = {}
  for _, row in ipairs(rows) do
    local ok, value = pcall(json.decode, row.value_json)
    if ok then
      entries[#entries + 1] = {
        key = row.state_key,
        value = value,
        revision = row.revision,
        updatedBy = row.updated_by,
      }
    end
  end
  local nextOffset = #rows == PAGE_SIZE and (offset + #rows) or false
  TriggerClientEvent('worldstate:snapshot', playerId, entries, nextOffset)
end

RegisterNetEvent('worldstate:request', function(offset)
  local playerId = source
  offset = math.floor(tonumber(offset) or 0)
  if offset < 0 or offset > 1000000 then offset = 0 end
  local ok, err = pcall(sendSnapshot, playerId, offset)
  if not ok then
    print(('worldstate snapshot failed for player %d: %s'):format(playerId, tostring(err)))
    TriggerClientEvent('worldstate:error', playerId, 'snapshot_failed')
  end
end)

-- Server resources can persist trusted game-derived progress through this export.
exports('get', function(key)
  if not validKey(key) then return nil end
  ensureSchema()
  local rows = DB.await.query(
    'SELECT value_json FROM sixm_world_state WHERE world_id = ? AND state_key = ?',
    { worldId, key })
  if not rows or not rows[1] then return nil end
  return json.decode(rows[1].value_json)
end)

exports('set', function(key, value, expectedRevision)
  if not validKey(key) then return false, 'invalid_key' end
  local encoded, validationError = validateValue(value)
  if not encoded then return false, validationError end
  expectedRevision = math.floor(tonumber(expectedRevision) or 0)
  if expectedRevision < 0 or expectedRevision > 2147483646 then
    return false, 'invalid_revision'
  end
  ensureSchema()
  local rows = DB.await.query([[
    INSERT INTO sixm_world_state (world_id, state_key, value_json, revision, updated_by, updated_at)
    SELECT ?, ?, ?, 1, 'server', CAST(strftime('%s', 'now') AS INTEGER)
    WHERE ? = 0 OR EXISTS (
      SELECT 1 FROM sixm_world_state WHERE world_id = ? AND state_key = ?
    )
    ON CONFLICT (world_id, state_key) DO UPDATE SET
      value_json = excluded.value_json,
      revision = sixm_world_state.revision + 1,
      updated_by = excluded.updated_by,
      updated_at = excluded.updated_at
    WHERE sixm_world_state.revision = ?
    RETURNING revision
  ]], { worldId, key, encoded, expectedRevision, worldId, key, expectedRevision })
  local row = rows and rows[1]
  if not row then
    TriggerEvent('worldstate:serverWriteFailed', key, 'revision_conflict')
    return false, 'revision_conflict'
  end
  local decoded = json.decode(encoded)
  local entry = {
    key = key,
    value = decoded,
    revision = row.revision,
    updatedBy = 'server',
  }
  TriggerEvent('worldstate:serverChanged', entry)
  TriggerClientEvent('worldstate:changed', -1, entry)
  return true, row.revision
end)
