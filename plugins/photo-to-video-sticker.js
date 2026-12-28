const { cmd } = require('../command');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

ffmpeg.setFfmpegPath(ffmpegPath);

async function downloadMedia(message, mediaType) {
  const stream = await downloadContentFromMessage(message, mediaType);
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
}

function convertToAnimatedSticker(inputPath, outputPath, isVideo) {
  return new Promise((resolve, reject) => {
    const command = ffmpeg(inputPath);
    if (!isVideo) command.inputOptions(['-loop 1']);

    command.outputOptions([
      '-t', isVideo ? '5' : '2',
      '-an',
      '-vf', 'scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000,fps=15',
      '-c:v', 'libwebp',
      '-lossless', '0',
      '-q:v', '55',
      '-compression_level', '6',
      '-loop', '0',
      '-preset', 'default',
      '-vsync', '0'
    ])
      .format('webp')
      .on('end', resolve)
      .on('error', reject)
      .save(outputPath);
  });
}

function unwrapMessage(message) {
  let current = message || {};
  // Baileys may wrap quoted media in ephemeral or view-once containers.
  for (let i = 0; i < 5; i++) {
    if (current.ephemeralMessage?.message) current = current.ephemeralMessage.message;
    else if (current.viewOnceMessage?.message) current = current.viewOnceMessage.message;
    else if (current.viewOnceMessageV2?.message) current = current.viewOnceMessageV2.message;
    else if (current.documentWithCaptionMessage?.message) current = current.documentWithCaptionMessage.message;
    else break;
  }
  return current;
}

cmd({
  pattern: 's',
  alias: ['✌🏻'],
  desc: 'Convert a photo or video into an animated WhatsApp sticker',
  category: 'sticker',
  filename: __filename
}, async (conn, mek, m, { from, reply }) => {
  let tempDir;
  try {
    const message = unwrapMessage(mek.message);
    const context = message.extendedTextMessage?.contextInfo ||
      message.imageMessage?.contextInfo ||
      message.videoMessage?.contextInfo ||
      message.documentMessage?.contextInfo || {};

    const quoted = unwrapMessage(context.quotedMessage);
    const mediaMessage = message.imageMessage || message.videoMessage ||
      quoted.imageMessage || quoted.videoMessage;

    if (!mediaMessage) {
      return reply('📸🎥 Send a photo/video with .s or .✌🏻 as the caption, or reply to a photo/video with either command.');
    }

    const isVideo = Boolean(mediaMessage === message.videoMessage || mediaMessage === quoted.videoMessage);
    const expectedMime = isVideo ? 'video/' : 'image/';
    if (mediaMessage.mimetype && !mediaMessage.mimetype.startsWith(expectedMime)) {
      return reply(isVideo ? '❌ Please send a supported video.' : '❌ Please send a valid photo.');
    }

    const mediaBuffer = await downloadMedia(mediaMessage, isVideo ? 'video' : 'image');
    if (!mediaBuffer.length) return reply('❌ I could not download that media. Please try again.');

    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jesus-crash-sticker-'));
    const inputPath = path.join(tempDir, crypto.randomUUID() + (isVideo ? '.mp4' : '.jpg'));
    const outputPath = path.join(tempDir, crypto.randomUUID() + '.webp');
    fs.writeFileSync(inputPath, mediaBuffer);

    await convertToAnimatedSticker(inputPath, outputPath, isVideo);
    const stickerBuffer = fs.readFileSync(outputPath);
    if (!stickerBuffer.length) throw new Error('FFmpeg produced an empty sticker file.');

    await conn.sendMessage(from, { sticker: stickerBuffer }, { quoted: mek });
  } catch (error) {
    console.error('[MEDIA-TO-ANIMATED-STICKER]', error);
    reply('❌ Could not convert this photo/video. Try a shorter video or another file.');
  } finally {
    if (tempDir) fs.promises.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
});
