// ⚡ ANTI-STATUS SYSTEM by DAWENS-BOY96
// Warn x3 ➜ Auto Kick

const statusWarn = {}; // store warnings

const MAX_WARN = 3;

// Detect status link / mention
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

module.exports = async (conn, m, groupAdmins = []) => {
    try {
        if (!m.isGroup) return true;

        const sender = m.sender;
        const text =
            m.text ||
            m.message?.conversation ||
            m.message?.extendedTextMessage?.text ||
            "";

        // Ignore admins
        if (groupAdmins.includes(sender.split("@")[0])) return true;

        // Detect status
        if (isStatusMessage(text)) {
            // init warn
            if (!statusWarn[sender]) statusWarn[sender] = 0;
            statusWarn[sender]++;

            // Delete message
            await conn.sendMessage(m.chat, {
                delete: m.key
            });

            // Warn message (silent style)
            await conn.sendMessage(m.chat, {
                text: `⚠️ *ANTI-STATUS WARNING*
@${sender.split("@")[0]}

🚫 Pa poste STATUS nan group!
⏳ Warning: ${statusWarn[sender]}/${MAX_WARN}`,
                mentions: [sender]
            });

            // Auto kick
            if (statusWarn[sender] >= MAX_WARN) {
                await conn.sendMessage(m.chat, {
                    text: `❌ *@${sender.split("@")[0]} KICKED*

🚷 Reason: Posting status 3 times`,
                    mentions: [sender]
                });

                await conn.groupParticipantsUpdate(
                    m.chat,
                    [sender],
                    "remove"
                );

                delete statusWarn[sender];
            }

            return false;
        }

        return true;
    } catch (e) {
        console.error("AntiStatus Error:", e);
        return true;
    }
};