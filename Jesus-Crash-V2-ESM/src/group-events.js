const handlers = [];

export function registerGroupEventHandler(handler) {
  if (typeof handler !== 'function') {
    throw new TypeError('A group event handler must be a function.');
  }
  handlers.push(handler);
}

export function listGroupEventHandlers() {
  return [...handlers];
}
