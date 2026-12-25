import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pluginDirectory = fileURLToPath(new URL('./plugins/', import.meta.url));

export async function loadPlugins() {
  const files = (await readdir(pluginDirectory))
    .filter((file) => file.endsWith('.js'))
    .sort();

  for (const file of files) {
    await import(pathToFileURL(join(pluginDirectory, file)).href);
  }

  return files;
}
