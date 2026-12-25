import { registerCommand } from '../command-registry.js';
import { formatUptime } from '../utils.js';

registerCommand({
  name: 'alive',
  aliases: ['online'],
  description: 'Show bot status and uptime.',
  async run({ reply, config }) {
    await reply(`${config.botName} is online. Uptime: ${formatUptime(process.uptime())}`);
  },
});
