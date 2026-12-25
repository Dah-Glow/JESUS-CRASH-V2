import { registerGroupEventHandler } from '../group-events.js';

registerGroupEventHandler(async ({ connection, update, config }) => {
  if (!config.welcomeEnabled || !['add', 'remove'].includes(update.action)) return;

  const groupName = (await connection.groupMetadata(update.id)).subject || 'the group';
  const joined = update.action === 'add';
  const verb = joined ? 'Welcome' : 'Goodbye';

  for (const participant of update.participants ?? []) {
    await connection.sendMessage(update.id, {
      text: `${verb} @${participant.split('@')[0]} ${joined ? 'to' : 'from'} ${groupName}.`,
      mentions: [participant],
    });
  }
});
