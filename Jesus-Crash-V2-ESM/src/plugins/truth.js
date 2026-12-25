import { registerCommand } from '../command-registry.js';

const questions = [
  'What is something you are proud of learning?',
  'Which place would you like to visit someday?',
  'What small thing always improves your day?',
];

registerCommand({
  name: 'truth',
  description: 'Get a light, conversation-friendly truth question.',
  async run({ reply }) {
    const question = questions[Math.floor(Math.random() * questions.length)];
    await reply(question);
  },
});
