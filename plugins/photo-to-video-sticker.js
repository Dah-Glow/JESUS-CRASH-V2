const { cmd } = require('../command');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

ffmpeg.setFfmpegPath(ffmpegPath);

async function downloadImage(message) {
  const stream = await downloadContentFromMessage(message, 'image');
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
}

function imageToAnimatedWebp(inputPath, outputPath) {
  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .inputOptions(['-loop 1'])
      .outputOptions([
        '-t 2',
        '-an',
        '-vf scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000,fps=15',
        '-c:v libwebp',
        '-lossless 0',
        '-q:v 65',
        '-compression_level 6',
        '-loop 0',
        '-preset default',
        '-vsync 0'
      ])
      .format('webp')
      .on('end', resolve)
      .on('error', reject)
      .save(outputPath);
  });
}

cmd({
  pattern: 's',
  alias: ['✌🏻'],
  desc: 'Convert a photo into a short animated video sticker',
  category: 'sticker',
  filename: __filename
}, async (conn, mek, m, { from, reply }) => {
  let tempDir;
  try {
    const message = mek.message || {};
    const context = message.extendedTextMessage?.contextInfo ||
      message.imageMessage?.contextInfo ||
      message.videoMessage?.contextInfo || {};
    const imageMessage = message.imageMessage ||
      context.quotedMessage?.imageMessage ||
      context.quotedMessage?.ephemeralMessage?.message?.imageMessage;

    if (!imageMessage) {
      return reply('📸 Reply to a photo or send a photo with caption .s (or .✌🏻) to turn it into an animated video sticker.');
    }

    if (imageMessage.mimetype && !imageMessage.mimetype.startsWith('image/')) {
      return reply('❌ Please use a valid photo.');
    }

    const imageBuffer = await downloadImage(imageMessage);
    if (!imageBuffer.length) return reply('❌ I could not download that photo. Please try again.');

    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jesus-crash-sticker-'));
    const inputPath = path.join(tempDir, crypto.randomUUID() + '.jpg');
    const outputPath = path.join(tempDir, crypto.randomUUID() + '.webp');
    fs.writeFileSync(inputPath, imageBuffer);

    await imageToAnimatedWebp(inputPath, outputPath);
    const stickerBuffer = fs.readFileSync(outputPath);
    if (!stickerBuffer.length) throw new Error('FFmpeg produced an empty sticker file.');

    await conn.sendMessage(from, { sticker: stickerBuffer }, { quoted: mek });
  } catch (error) {
    console.error('[PHOTO-TO-VIDEO-STICKER]', error);
    reply('❌ Could not convert this photo into an animated sticker. Please try another image.');
  } finally {
    if (tempDir) fs.promises.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
});
