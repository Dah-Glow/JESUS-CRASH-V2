import { findCommand } from './command-registry.js';
import { extractMessageText, getSenderNumber } from './utils.js';

export function createMessageHandler({ config, logger }) {
  return async function handleMessage(connection, message) {
    if (!message?.message || message.key?.remoteJid === 'status@broadcast') return;

    const text = extractMessageText(message).trim();
    if (!text.startsWith(config.prefix)) return;

    const [requestedName, ...args] = text.slice(config.prefix.length).trim().split(/\s+/);
    if (!requestedName) return;

    const command = findCommand(requestedName);
    if (!command) return;

    const chat = message.key.remoteJid;
    const sender = message.key.participant || chat;
    const context = {
      connection,
      message,
      text,
      args,
      chat,
      sender,
      senderNumber: getSenderNumber(sender),
      isGroup: chat.endsWith('@g.us'),
      isOwner: Boolean(config.ownerNumber) && getSenderNumber(sender) === config.ownerNumber,
      config,
      reply(replyText, options = {}) {
        return connection.sendMessage(chat, { text: replyText, ...options }, { quoted: message });
      },
    };

    try {
      await command.run(context);
    } catch (error) {
      logger.error({ err: error, command: command.name }, 'Command failed');
      await context.reply('The command failed. Check the bot logs for details.');
    }
  };
}
