import { registerCommand } from '../command-registry.js';

registerCommand({
  name: 'groupinfo',
  aliases: ['ginfo'],
  description: 'Show basic information about the current group.',
  async run({ connection, chat, isGroup, reply }) {
    if (!isGroup) {
      await reply('Use this command in a group.');
      return;
    }

    const metadata = await connection.groupMetadata(chat);
    await reply(
      `Group: ${metadata.subject || 'Unnamed group'}\nMembers: ${metadata.participants?.length ?? 0}`,
    );
  },
});
