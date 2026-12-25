// ⚡ SECURITY SYSTEM by DAWENS-BOY96
// Antibug | Antispam | Ghost Mode | Admin Shield | Enhanced Security
// Anti-Ban | Anti-Hack | Logging | Report System | Input Sanitation | Anti-Phishing | Auto-Block

const config = require('../../config');
const fs = require('fs');
const path = require('path');

// 🛡 Rate Limit (Anti-Spam / Anti-Ban)
const rateLimit = {};
const LIMIT = 5;      // max 5 commands
const WINDOW = 10000; // 10 segonn
const BAN_THRESHOLD = 15; // 15 rapid commands = possible ban risk
const banLog = {};

// 🛑 Anti-Bug / Anti-Crash Messages
function isBugMessage(message) {
    if (!message) return false;
    if (message.length > 4000) return true; // Twò long
    if (/[\u200B-\u200F]/.test(message)) return true; // Zero-width chars
    if (/[\uD800-\uDFFF]/.test(message)) return true; // Surrogate pairs
    if (/[\x00-\x08\x0E-\x1F]/.test(message)) return true; // Control chars
    return false;
}

// 👻 Ghost Mode
function isGhostAllowed(sender) {
    if (!config.GHOST_MODE) return true;
    return config.SUDO.split(",").includes(sender.split("@")[0]);
}

// 🔒 Admin Shield
function isAdmin(sender, groupAdmins = []) {
    return groupAdmins.includes(sender.split("@")[0]);
}

// 🛡 Anti-Link / Anti-Phishing
function isMaliciousLink(text) {
    const blacklist = ["bit.ly", "tinyurl.com", "malicious.com"];
    if (!text) return false;
    return blacklist.some(link => text.includes(link));
}

// 🧹 Clean Message
function sanitizeMessage(text) {
    if (!text) return "";
    return text.replace(/[\u200B-\u200F]/g, ""); // retire zero-width chars
}

// 🛡 Anti-Hack: detect injection patterns
function isInjectionAttempt(text) {
    if (!text) return false;
    const patterns = [/(\b(eval|exec|require)\b)/i, /<script>/i, /\$\{.*\}/]; // JS injections
    return patterns.some(p => p.test(text));
}

// 📜 Logging
function logSecurityEvent(event) {
    const logPath = path.join(__dirname, '../../security.log');
    const logEntry = `[${new Date().toISOString()}] ${event}\n`;
    fs.appendFile(logPath, logEntry, err => {
        if (err) console.error("Failed to log security event:", err);
    });
}

// 🌐 Full Security Check
module.exports = async (conn, m, isCmd, groupAdmins = []) => {
    try {
        const sender = m.sender;
        const body = m.text || m.message?.conversation || "";
        const cleanBody = sanitizeMessage(body);

        // 🚫 Ghost Mode
        if (!isGhostAllowed(sender)) return true;

        // 🚫 Anti-Bug
        if (isBugMessage(cleanBody)) {
            await conn.sendMessage(m.chat, { text: "⚠️ Bug message detected & blocked!" });
            logSecurityEvent(`BugMessage blocked from ${sender}: ${cleanBody.slice(0,50)}`);
            return false;
        }

        // 🚫 Anti-Hack
        if (isInjectionAttempt(cleanBody)) {
            await conn.sendMessage(m.chat, { text: "⚠️ Injection attempt detected & blocked!" });
            logSecurityEvent(`Injection attempt from ${sender}: ${cleanBody.slice(0,50)}`);
            return false;
        }

        // 🚫 Anti-Spam / Anti-Ban
        if (isCmd) {
            const now = Date.now();
            if (!rateLimit[sender]) rateLimit[sender] = [];
            rateLimit[sender] = rateLimit[sender].filter(ts => now - ts < WINDOW);
            rateLimit[sender].push(now);

            // Anti-spam
            if (rateLimit[sender].length > LIMIT) {
                await conn.sendMessage(m.chat, { text: "⚠️ Slow down! You are spamming." });
                logSecurityEvent(`Spam detected from ${sender}`);
                return false;
            }

            // Anti-ban detection
            if (rateLimit[sender].length > BAN_THRESHOLD) {
                if (!banLog[sender]) banLog[sender] = 0;
                banLog[sender]++;
                await conn.sendMessage(m.chat, { text: "⚠️ Warning! Rapid activity may cause ban." });
                logSecurityEvent(`Potential ban risk for ${sender}, count: ${banLog[sender]}`);
            }
        }

        // 🚫 Anti-Link / Phishing
        if (isMaliciousLink(cleanBody)) {
            await conn.sendMessage(m.chat, { text: "⚠️ Malicious link detected & blocked!" });
            logSecurityEvent(`Malicious link from ${sender}: ${cleanBody.slice(0,50)}`);
            return false;
        }

        // 🔒 Admin-Only Commands
        if (isCmd && config.ADMIN_ONLY && !isAdmin(sender, groupAdmins)) {
            await conn.sendMessage(m.chat, { text: "⚠️ Admin only command!" });
            logSecurityEvent(`Unauthorized command by ${sender}`);
            return false;
        }

        return true; // tout pase
    } catch (e) {
        console.error("Security.js error:", e);
        logSecurityEvent(`Error: ${e.message}`);
        return true;
    }
};