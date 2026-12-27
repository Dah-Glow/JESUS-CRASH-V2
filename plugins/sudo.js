const fs = require("fs");
const path = require("path");
const { cmd } = require("../command");
const config = require("../config");

const SUDO_PATH = path.join(__dirname, "../all/sudo.json");

function ensureSudoFile() {
  const directory = path.dirname(SUDO_PATH);
  if (!fs.existsSync(directory)) {
    fs.mkdirSync(directory, { recursive: true });
  }
  if (!fs.existsSync(SUDO_PATH)) {
    fs.writeFileSync(SUDO_PATH, "[]", "utf8");
  }
}

function readSudoUsers() {
  ensureSudoFile();
  const parsed = JSON.parse(fs.readFileSync(SUDO_PATH, "utf8"));
  if (!Array.isArray(parsed)) {
    throw new Error("all/sudo.json must contain a JSON array.");
  }
  return [...new Set(parsed.filter((jid) => typeof jid === "string"))];
}

function writeSudoUsers(users) {
  const temporaryPath = SUDO_PATH + ".tmp";
  fs.writeFileSync(temporaryPath, JSON.stringify([...new Set(users)], null, 2), "utf8");
  fs.renameSync(temporaryPath, SUDO_PATH);
}

function resolveTarget(m, args) {
  const mentioned = m.mentionedJid?.[0];
  const quoted = m.quoted?.sender;
  if (mentioned) return mentioned;
  if (quoted) return quoted;

  const rawNumber = String(args?.[0] || "").replace(/\D/g, "");
  if (!rawNumber || rawNumber.length < 5 || rawNumber.length > 16) return null;
  return rawNumber + "@s.whatsapp.net";
}

// Only the configured primary owner may change the sudo list.
// Do not use isCreator here because the bot's handler also treats sudo users as creators.
function isPrimaryOwner(senderNumber) {
  const configuredOwner = String(config.OWNER_NUMBER || "").replace(/\D/g, "");
  return Boolean(configuredOwner) && String(senderNumber) === configuredOwner;
}

function ownerOnly(reply, senderNumber) {
  if (isPrimaryOwner(senderNumber)) return true;
  reply("❗ This command can only be used by the main bot owner.");
  return false;
}

cmd({
  pattern: "setsudo",
  alias: ["addsudo", "addowner"],
  desc: "Add a user to the temporary sudo-owner list",
  category: "owner",
  react: "😇",
  filename: __filename
}, async (conn, mek, m, { from, args, senderNumber, reply }) => {
  try {
    if (!ownerOnly(reply, senderNumber)) return;

    const target = resolveTarget(m, args);
    if (!target) return reply("❌ Tag a user, reply to their message, or provide a valid phone number.");

    const users = readSudoUsers();
    if (users.includes(target)) return reply("❌ This user is already a sudo owner.");

    users.push(target);
    writeSudoUsers(users);

    await conn.sendMessage(from, {
      image: { url: config.MENU_IMAGE_URL || "https://files.catbox.moe/x16nfd.png" },
      caption: `✅ Successfully added @${target.split("@")[0]} as a sudo owner.\n\nThey can now use owner-level bot commands.`,
      mentions: [target]
    }, { quoted: mek });
  } catch (error) {
    console.error("[SETSUDO ERROR]", error);
    reply("❌ Could not add sudo user: " + error.message);
  }
});

cmd({
  pattern: "delsudo",
  alias: ["delowner", "deletesudo"],
  desc: "Remove a user from the sudo-owner list",
  category: "owner",
  react: "🫩",
  filename: __filename
}, async (conn, mek, m, { from, args, senderNumber, reply }) => {
  try {
    if (!ownerOnly(reply, senderNumber)) return;

    const target = resolveTarget(m, args);
    if (!target) return reply("❌ Tag a user, reply to their message, or provide a valid phone number.");

    const users = readSudoUsers();
    if (!users.includes(target)) return reply("❌ This user is not in the sudo-owner list.");

    writeSudoUsers(users.filter((jid) => jid !== target));

    await conn.sendMessage(from, {
      image: { url: config.MENU_IMAGE_URL || "https://files.catbox.moe/x16nfd.png" },
      caption: `✅ Successfully removed @${target.split("@")[0]} from the sudo-owner list.`,
      mentions: [target]
    }, { quoted: mek });
  } catch (error) {
    console.error("[DELSUDO ERROR]", error);
    reply("❌ Could not remove sudo user: " + error.message);
  }
});

cmd({
  pattern: "listsudo",
  alias: ["listowner"],
  desc: "Show all sudo owners",
  category: "owner",
  react: "📋",
  filename: __filename
}, async (conn, mek, m, { from, senderNumber, reply }) => {
  try {
    if (!ownerOnly(reply, senderNumber)) return;

    const users = readSudoUsers();
    if (users.length === 0) return reply("❌ No sudo owners have been added.");

    const lines = users.map((jid, index) => `${index + 1}. @${jid.split("@")[0]}`);
    await conn.sendMessage(from, {
      image: { url: config.MENU_IMAGE_URL || "https://files.catbox.moe/x16nfd.png" },
      caption: "🤴 *JESUS CRASH — SUDO OWNERS*\n\n" + lines.join("\n"),
      mentions: users
    }, { quoted: mek });
  } catch (error) {
    console.error("[LISTSUDO ERROR]", error);
    reply("❌ Could not load sudo owners: " + error.message);
  }
});
