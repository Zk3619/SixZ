RegisterNetEvent('chat:message', function(author, text)
  print(('<%s> %s'):format(author, text))
end)

RegisterNetEvent('chat:channelMessage', function(channel, author, text)
  print(('[%s] <%s> %s'):format(channel, author, text))
end)

RegisterNetEvent('chat:error', function(message)
  print(('chat: %s'):format(message))
end)

-- `say hello there` (or `/say hello there`) sends a line of chat.
RegisterCommand('say', function(_, args)
  if #args > 0 then
    TriggerServerEvent('chat:send', table.concat(args, ' '))
  end
end, false)
