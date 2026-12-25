export function extractMessageText(message) {
  let content = message?.message;

  while (content?.ephemeralMessage?.message) {
    content = content.ephemeralMessage.message;
  }

  return content?.conversation
    ?? content?.extendedTextMessage?.text
    ?? content?.imageMessage?.caption
    ?? content?.videoMessage?.caption
    ?? content?.documentMessage?.caption
    ?? '';
}

export function formatUptime(seconds) {
  const totalSeconds = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;
  return `${hours}h ${minutes}m ${remainingSeconds}s`;
}

export function getSenderNumber(jid = '') {
  return jid.split('@')[0].split(':')[0].replace(/\D/g, '');
}
