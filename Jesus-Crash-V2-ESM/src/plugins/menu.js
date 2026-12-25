import { listCommands, registerCommand } from '../command-registry.js';

registerCommand({
  name: 'menu',
  aliases: ['help'],
  description: 'List available commands.',
  async run({ config, reply }) {
    const lines = listCommands().map(
      ({ name, description }) => `${config.prefix}${name} — ${description}`,
    );
    await reply(`${config.botName}\n\n${lines.join('\n')}`);
  },
});
