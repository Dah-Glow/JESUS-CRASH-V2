import makeWASocket, { DisconnectReason, useMultiFileAuthState } from '@whiskeysockets/baileys';
import pino from 'pino';
import qrcode from 'qrcode-terminal';
import { config } from './config.js';
import { listGroupEventHandlers } from './group-events.js';
import { createMessageHandler } from './message-handler.js';

const logger = pino({ level: config.logLevel });
let reconnectTimer;

async function connect() {
  const { state, saveCreds } = await useMultiFileAuthState(config.sessionDir);
  const connection = makeWASocket({
    auth: state,
    logger,
    printQRInTerminal: false,
  });

  connection.ev.on('creds.update', saveCreds);
  connection.ev.on('messages.upsert', async ({ messages }) => {
    const handleMessage = createMessageHandler({ config, logger });
    for (const message of messages ?? []) {
      await handleMessage(connection, message);
    }
  });

  connection.ev.on('group-participants.update', async (update) => {
    for (const handler of listGroupEventHandlers()) {
      try {
        await handler({ connection, update, config });
      } catch (error) {
        logger.error({ err: error, group: update.id }, 'Group event handler failed');
      }
    }
  });

  connection.ev.on('connection.update', ({ connection: stateName, lastDisconnect, qr }) => {
    if (qr) qrcode.generate(qr, { small: true });
    if (stateName === 'open') logger.info('WhatsApp connection is ready.');

    if (stateName === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      if (statusCode === DisconnectReason.loggedOut) {
        logger.error('WhatsApp logged out. Remove the local session and link again.');
        return;
      }

      if (!reconnectTimer) {
        reconnectTimer = setTimeout(() => {
          reconnectTimer = undefined;
          connect().catch((error) => logger.error({ err: error }, 'Reconnect failed'));
        }, 5000);
      }
    }
  });

  return connection;
}

export async function startConnection() {
  try {
    return await connect();
  } catch (error) {
    logger.error({ err: error }, 'Initial WhatsApp connection failed');
    throw error;
  }
}
