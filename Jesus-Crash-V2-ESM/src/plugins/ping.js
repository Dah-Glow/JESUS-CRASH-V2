import { registerCommand } from '../command-registry.js';

registerCommand({
  name: 'ping',
  aliases: ['pong'],
  description: 'Check whether the bot responds.',
  async run({ reply }) {
    await reply('Pong!');
  },
});
