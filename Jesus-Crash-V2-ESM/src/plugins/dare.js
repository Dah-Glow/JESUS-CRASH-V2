import { registerCommand } from '../command-registry.js';

const dares = [
  'Share a song you have enjoyed recently.',
  'Give someone in the group a sincere compliment.',
  'Describe your day using three emojis.',
];

registerCommand({
  name: 'dare',
  description: 'Get a harmless, optional dare.',
  async run({ reply }) {
    const dare = dares[Math.floor(Math.random() * dares.length)];
    await reply(dare);
  },
});
