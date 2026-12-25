import assert from 'node:assert/strict';
import test from 'node:test';
import { listCommands, findCommand } from '../src/command-registry.js';
import { createMessageHandler } from '../src/message-handler.js';
import { loadPlugins } from '../src/plugin-loader.js';
import { extractMessageText, formatUptime, getSenderNumber } from '../src/utils.js';

await loadPlugins();

test('only the new project plugins register commands', () => {
  const names = listCommands().map(({ name }) => name);
  assert.deepEqual(names, ['alive', 'dare', 'groupinfo', 'menu', 'ping', 'truth']);
});

test('command aliases resolve to their command', () => {
  assert.equal(findCommand('help').name, 'menu');
  assert.equal(findCommand('pong').name, 'ping');
});

test('message text extraction handles common WhatsApp message forms', () => {
  assert.equal(extractMessageText({ message: { conversation: 'hello' } }), 'hello');
  assert.equal(
    extractMessageText({ message: { ephemeralMessage: { message: { extendedTextMessage: { text: 'wrapped' } } } } }),
    'wrapped',
  );
  assert.equal(extractMessageText({ message: { imageMessage: { caption: 'caption' } } }), 'caption');
});

test('formatting and sender helpers normalize values', () => {
  assert.equal(formatUptime(3661), '1h 1m 1s');
  assert.equal(getSenderNumber('15551234567:4@s.whatsapp.net'), '15551234567');
});

test('message handler dispatches a command through the independent registry', async () => {
  const sent = [];
  const connection = {
    sendMessage: async (...args) => sent.push(args),
  };
  const handleMessage = createMessageHandler({
    config: { prefix: '.', ownerNumber: '15551234567' },
    logger: { error() {} },
  });

  await handleMessage(connection, {
    key: { remoteJid: '15551234567@s.whatsapp.net', fromMe: false },
    message: { conversation: '.ping' },
  });

  assert.equal(sent.length, 1);
  assert.equal(sent[0][1].text, 'Pong!');
});
