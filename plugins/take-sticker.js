const { cmd } = require('../command');
const { Sticker, StickerTypes } = require('wa-sticker-formatter');

const PACK_NAME = '𓄂⍣⃝𝐆𝚯𝐃𝄟✮͢≛𝐃𝐀𝐖𝐄𝐍𝐒𝄟✮⃝🧭𓄂';
const AUTHOR = '☠️';

cmd({
  pattern: '✌🏻',
  desc: 'Convert a replied image or sticker into a custom-pack sticker',
  category: 'main',
  react: '🎭',
  filename: __filename
}, async (bot, mek, m, { reply }) => {
  try {
    const quoted = mek.quoted;

    if (!quoted || !['stickerMessage', 'imageMessage'].includes(quoted.mtype)) {
      return reply('❌ Reply to an image or sticker with ✌🏻.');
    }

    const media = await bot.downloadMediaMessage(quoted);
    if (!media || !Buffer.isBuffer(media) || media.length === 0) {
      return reply('❌ Failed to download the replied media. Please try again.');
    }

    const sticker = new Sticker(media, {
      pack: PACK_NAME,
      author: AUTHOR,
      type: StickerTypes.FULL,
      quality: 100
    });

    const stickerBuffer = await sticker.toBuffer();
    if (!stickerBuffer || stickerBuffer.length === 0) {
      return reply('❌ Sticker conversion returned an empty file.');
    }

    await bot.sendMessage(mek.chat, {
      sticker: stickerBuffer
    }, {
      quoted: mek
    });
  } catch (err) {
    console.error('[TAKE STICKER ERROR]', err);
    return reply('❌ Could not convert that media into a sticker. Try another image or sticker.');
  }
});
