import 'dotenv/config';
import { resolve } from 'node:path';

function parseBoolean(value, fallback = false) {
  if (value === undefined || value === '') return fallback;
  return value.toLowerCase() === 'true';
}

const ownerNumber = (process.env.OWNER_NUMBER ?? '').replace(/\D/g, '');
const prefix = process.env.PREFIX ?? '.';

if (prefix.length === 0) {
  throw new Error('PREFIX must not be empty.');
}

export const config = Object.freeze({
  botName: process.env.BOT_NAME || 'Jesus Crash V2 ESM',
  ownerNumber,
  prefix,
  sessionDir: resolve(process.env.SESSION_DIR || 'auth_info'),
  logLevel: process.env.LOG_LEVEL || 'info',
  welcomeEnabled: parseBoolean(process.env.WELCOME_ENABLED),
});
