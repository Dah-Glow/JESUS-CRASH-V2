const config = require('../config');
const { cmd } = require('../command');
const { runtime } = require('../lib/functions');
const { getBuffer, getGroupAdmins, getRandom, h2k, isUrl, Json, sleep, fetchJson } = require('../lib/functions2');
const fs = require('fs');
const path = require('path');

const statusWarn = {};        // Track warnings
const cooldowns = {};         // Track cooldown per user
const MAX_WARN = 3;           // 3 warnings ➜ kick/ban
const COOLDOWN_TIME = 60000;  // 1 min cooldown between warnings
const LOG_FILE = path.join(__dirname, '../../antistatus.log');

// Helper: log event
function logEvent(text) {
    const entry = `[${new Date().toISOString()}] ${text}\n`;
    fs.appendFile(LOG_FILE, entry, (err) => {
        if (err) console.error("Failed to log anti-status:", err);
    });
}

// Helper: detect status link / mention
function isStatusMessage(text = "") {
    if (!text) return false;
    const patterns = [
        /status/i,
        /wa\.me\/status/i,
        /whatsapp\.com\/status/i,
        /my status/i,
        /view status/i
    ];
    return patterns.some(p => p.test(text));
}

// Main Command
cmd({
    pattern: "antistatus",
    desc: "⚠️ Anti-Status: warn / mute / kick / ban",
    category: "owner",
    react: "🥀",
    async handler(conn, m, args, groupAdmins = []) {
        try {
            if (!m.isGroup) return m.reply("This command works only in groups.");

            const sender = m.sender;
            const text =
                m.text ||
                m.message?.conversation ||
                m.message?.extendedTextMessage?.text ||
                "";

            // Ignore admins
            if (groupAdmins.includes(sender.split("@")[0])) return;

            // Cooldown check
            const now = Date.now();
            if (cooldowns[sender] && now - cooldowns[sender] < COOLDOWN_TIME) {
                return; // ignore messages during cooldown
            }

            if (isStatusMessage(text)) {
                cooldowns[sender] = now;

                // init warnings
                if (!statusWarn[sender]) statusWarn[sender] = 0;
                statusWarn[sender]++;

                // Delete message
                await conn.sendMessage(m.chat, { delete: m.key });

                // Log warning
                logEvent(`WARN ${statusWarn[sender]}/3 for ${sender} in ${m.chat}`);

                // Warn message
                await conn.sendMessage(m.chat, {
                    text: `⚠️ *ANTI-STATUS WARNING*
@${sender.split("@")[0]} 
Warning: ${statusWarn[sender]}/3`,
                    mentions: [sender]
                });

                // Mute avant kick (optional)
                if (statusWarn[sender] === 2) {
                    try {
                        await conn.groupParticipantsUpdate(
                            m.chat,
                            [sender],
                            "restrict"
                        );
                        await conn.sendMessage(m.chat, {
                            text: `🔒 User @${sender.split("@")[0]} muted (1 message left before kick)`,
                            mentions: [sender]
                        });
                        logEvent(`Muted ${sender} at 2 warnings`);
                    } catch (e) {
                        console.error("Mute failed:", e);
                    }
                }

                // Kick / Permanent ban
                if (statusWarn[sender] >= MAX_WARN) {
                    try {
                        // Remove from group
                        await conn.groupParticipantsUpdate(m.chat, [sender], "remove");
                        await conn.sendMessage(m.chat, {
                            text: `❌ User @${sender.split("@")[0]} KICKED (3 warnings)`,
                            mentions: [sender]
                        });
                        logEvent(`Kicked ${sender} after 3 warnings`);

                        // Optional: permanent ban tracking (ignore rejoin)
                        if (!global.permBan) global.permBan = [];
                        global.permBan.push(sender);

                        delete statusWarn[sender];
                    } catch (e) {
                        console.error("Kick failed:", e);
                        logEvent(`Kick failed for ${sender}: ${e.message}`);
                    }
                }
            }
        } catch (e) {
            console.error("AntiStatus Command Error:", e);
            logEvent(`Error: ${e.message}`);
        }
    }
});