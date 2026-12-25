# Jesus Crash V2 ESM

An independent ES Modules WhatsApp bot starter. It does not import the original
repository's entry point, plugins, payloads, or runtime modules.

## Requirements

- Node.js 20 or newer
- npm
- A WhatsApp account to link to the bot

## Install and configure

From this directory:

```powershell
npm install
Copy-Item .env.example .env
```

Set `OWNER_NUMBER` in `.env` to the owner's digits-only phone number. The
default command prefix is `.`. `WELCOME_ENABLED` is `false` by default; set it
to `true` to enable basic group join/leave notices.

## Run

```powershell
npm start
```

Scan the QR code printed in the terminal. The linked session is stored in
`auth_info/`, which is ignored by Git.

Run the independent startup check without connecting to WhatsApp:

```powershell
npm run dry-run
npm test
```

## Included features

- ESM-only plugin loading from this project's own `src/plugins/` directory.
- Command registry, prefix-based message dispatch, and a help/menu command.
- Ping, uptime, read-only group information, truth, and dare commands.
- Optional group welcome/goodbye notices.

## Not included

The new project does not load or reimplement crash/flood/spam/attack workflows,
external pairing services, message-bombing services, destructive group actions,
or the original downloader/updater plugins. It also does not include Twilio or
other unrelated dependencies from the original package manifest.

The original repository remains separate. Only this project's files are used
at runtime.
