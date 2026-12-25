const commands = new Map();
const aliases = new Map();

function normalizeName(name) {
  return name.trim().toLowerCase();
}

export function registerCommand(command) {
  if (!command || typeof command.run !== 'function') {
    throw new TypeError('A command must provide a run function.');
  }

  const name = normalizeName(command.name || '');
  if (!name || /\s/.test(name)) {
    throw new TypeError('A command name must be a non-empty single word.');
  }

  const names = [name, ...(command.aliases ?? []).map(normalizeName)];
  for (const candidate of names) {
    if (!candidate || commands.has(candidate) || aliases.has(candidate)) {
      throw new Error(`Duplicate or invalid command name: ${candidate}`);
    }
  }

  const registered = Object.freeze({
    name,
    aliases: Object.freeze(names.slice(1)),
    description: command.description || '',
    run: command.run,
  });

  commands.set(name, registered);
  for (const alias of registered.aliases) aliases.set(alias, name);
  return registered;
}

export function findCommand(name) {
  const normalized = normalizeName(name);
  return commands.get(normalized) ?? commands.get(aliases.get(normalized));
}

export function listCommands() {
  return [...commands.values()].sort((left, right) => left.name.localeCompare(right.name));
}
