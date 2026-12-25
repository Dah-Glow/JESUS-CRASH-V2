import pino from 'pino';
import { config } from './config.js';
import { listCommands } from './command-registry.js';
import { startConnection } from './connection.js';
import { loadPlugins } from './plugin-loader.js';

const logger = pino({ level: config.logLevel });

await loadPlugins();

if (process.argv.includes('--dry-run')) {
  logger.info(
    { commands: listCommands().map(({ name }) => name) },
    'ESM project loaded successfully; no WhatsApp connection was started.',
  );
} else {
  await startConnection();
}
