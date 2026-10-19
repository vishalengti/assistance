# Assistance: project handoff

Last updated: 19 October 2026. This file is newer than PROJECT_NOTES.md (29 September). Where they disagree, trust this file. Read all of it before changing anything.

## Start here: the first session

On 19 October the update was finished and pushed as commit 13a8558 ("Add handoff notes, remove a saved address, delete all my data"). It added `suggestedTarget` and the "Telegram user ID" wording (`src/channels.js`), the Remove button, the "Not connected in OpenClaw right now" badge and the Delete all my data section (`src/settings-page.js`), and the `/remove-app` and `/delete-everything` routes (`src/dashboard.js`). After a Gateway restart, `openclaw plugins inspect` showed `"status": "loaded"`, `"hookCount": 3`, `"httpRoutes": 1`.

Reminder: when Assistance fails to load, OpenClaw drops its page, so "Not found" almost always means a load error, not a missing page.

Steps:
1. `git status` and `git log --oneline -5`. The latest commit should be 13a8558 or newer.
2. If Vis hasn't confirmed it yet, have him open the dashboard with `node scripts/dashboard-link.js` and check Settings: a red Remove button next to Send test on each saved app, the Telegram row says "Your Telegram user ID", and the red "Delete all my data" box sits at the bottom. He must not press Delete. Typing anything other than DELETE shows a safe refusal.
3. Then start item 1 of "Left to build": Assistance Connect, beginning with a design for Vis to approve.

## What Assistance is

An OpenClaw plugin: a safety layer for a person's AI agent. It records every action the agent takes, sends instant alerts about risky ones, makes the riskiest wait for the owner's OK, has a pause switch, protects itself from the agent, and sends a plain-English daily report. It has a private dashboard inside the user's own OpenClaw. It is for every OpenClaw user, not only Vis (the owner and developer).

## Rules the product depends on

- The safety rules are plain code, never AI. Assistance never calls an AI model, so its checks take milliseconds and it never reads conversations.
- The full action log stays on the user's computer. Only alerts and reports leave it, and only to places the user chose.
- Assistance must never be able to answer its own approval requests. Only OpenClaw's own approval screens can.
- Never show a button, switch, or number that doesn't really work.
- No personal defaults in code. Nothing that only works on Vis's laptop.
- The agent must never be able to switch Assistance off, change its settings, or unpause itself.

## Decisions already made (don't reopen without Vis)

- Two dashboards: the user dashboard (inside each user's OpenClaw, built) and the admin dashboard (only for Vis, on his own server, not built yet).
- The look: the third design, "User dashboard, premium", for every page.
- The dashboard has no Approve or Deny buttons, because plugins can't answer approvals. The waiting card says "Answer in OpenClaw".
- No AI usage line on the dashboard. Vis removed it on purpose: users don't need it.
- No bundled AI models. Assistance is a plugin and users bring their own model. The footer explains that Assistance's checks take milliseconds and any slowness comes from the user's AI model and computer.
- Ordinary users never create a bot or look up IDs. That's why Assistance Connect (one official bot and email sender) is next.
- WhatsApp by phone number with no setup needs Meta's paid WhatsApp Business service. That comes later, after revenue.
- App suggestions follow the computer's time zone and language settings, never its location.
- Admin numbers are anonymous and opt-in only.

## How Vis likes to work

- Plain, simple words, as if explaining to someone who doesn't program. One step at a time. Short answers.
- Never use the long dash character anywhere: replies, docs, page text, code comments.
- For anything new that users will see, show a design first and wait for his OK. Then build.
- Test offline first, then with the real agent. Commit and push after each working step.
- He uses PowerShell in VS Code on Windows, so give PowerShell commands.
- When he pastes code himself he wants whole files, never fragments. Here you can edit files directly, but still tell him in plain words what changed and why.
- After a change, tell him exactly what to look for on screen.

## Working rules on this computer

- Restarting the Gateway stops Vis's agent for 3 to 5 minutes. Tell him before you run `openclaw gateway restart`.
- Never print, paste, or commit secrets: the dashboard key (`~/.assistance/dashboard-key`, and any link containing `?key=`), `.env`, bot tokens, the Gateway token, phone numbers, Telegram user IDs. `~/.openclaw/openclaw.json` holds tokens, so never print it whole. Use `node scripts/show-settings.js` to see Assistance's settings.
- Don't edit `~/.openclaw/openclaw.json` by hand. Use `openclaw config set plugins.entries.assistance.config.<name> <value>` or the Settings page.
- Never touch the real `~/.assistance` folder in tests, and never press Delete all my data on the real setup. Use the offline test method below.
- If the dashboard key leaks (for example in a screenshot), rotate it: `Remove-Item $HOME\.assistance\dashboard-key`, then `node scripts/dashboard-link.js` makes a new one.

## Setup

- Windows (no WSL), OpenClaw 2026.9.6, Node 24.21.0, PowerShell in VS Code.
- Project: `C:\Users\visha\Desktop\assistance`. Repo: `github.com/vishalengti/assistance`, private, branch `main`. `.env` and `node_modules` are gitignored.
- Data folder: `C:\Users\visha\.assistance`. OpenClaw config: `C:\Users\visha\.openclaw\openclaw.json`.
- Gateway: `127.0.0.1:18789`, this computer only, runs as a Scheduled Task. It takes 3 to 5 minutes to start on this 8 GB laptop. "Timed out after 181s" from `openclaw gateway restart` is normal. Check `openclaw gateway status` until it shows `Listening: 127.0.0.1:18789`.
- AI: Google Gemini 3.5 Flash free tier (5 requests a minute, 20 a day, resets at 12:30 PM India time), with free OpenRouter backups (gemma-4-26b, then nemotron-3-nano-omni). Free models are slow. Type `/new` in the OpenClaw TUI before each real test.
- OpenClaw's Memory Dreaming job is off because it froze the Gateway. Keep it off.
- `.env` is for the developer only. Assistance reads it with `dotenv.parse` and never puts it into the environment, so the agent's commands can't see it. Keys: `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` for Assistance's own bot (@vis_assistance_bot), and `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `DIGEST_TO` for Gmail. These only work on Vis's computer.
- OpenClaw's setup wizard reported "TELEGRAM_BOT_TOKEN detected". Either a Windows environment variable has that name, or OpenClaw's command read the project's `.env` because it was run inside the project folder. Find out which before publishing. Running `openclaw` commands from another folder, or renaming Assistance's keys (for example `ASSISTANCE_TELEGRAM_BOT_TOKEN`), avoids the clash.
- OpenClaw's own Telegram channel is connected (a separate bot, DM policy "allowlist" with Vis's user ID). Assistance's Send test through it worked.
- Daily report: the Task Scheduler task "Assistance Digest" runs `node scripts/send-digest.js` at 8 AM.
- Designs: https://claude.ai/artifact/Pg2TWUpCxZNnZNcH5gmgeA. It needs Vis's login, so you can't open it. Artboards: approval island, original dashboard, "User dashboard, premium" (chosen), refined (not chosen). Ask Vis to save screenshots in `docs/design/` so you can see them.

## Daily commands (PowerShell, in the project folder)

- Syntax check one file: `node --check src\<file>.js`
- Import check. It catches missing exports and mismatched files in a second, before a slow restart: `node -e "import('./src/dashboard.js').then(() => console.log('All good'), (e) => console.log('Problem:', e.message))"`. (`index.js` can't be checked this way, because it imports `openclaw/plugin-sdk`, which only OpenClaw provides.)
- Restart and confirm: `openclaw gateway restart`, then `openclaw gateway status`, then `openclaw plugins inspect assistance --runtime --json`.
- Live dashboard: `node scripts/dashboard-link.js`. The address must start with `http://127.0.0.1:18789/plugins/assistance`.
- Offline preview (no Gateway, buttons don't work): `node scripts/test-dashboard.js`. It writes `%TEMP%\assistance-dashboard-preview.html`.
- Rules check: `node scripts/test-approval.js`. If every sample says BLOCKED, the agent is paused: run `node scripts/resume.js`.
- Other scripts: `send-digest.js` (send the report now), `test-alert.js`, `pause.js`, `resume.js`, `show-settings.js`, `telegram-setup.js`.
- Logs: `Select-String -Path "$env:TEMP\openclaw\openclaw-$(Get-Date -Format yyyy-MM-dd).log" -Pattern "assistance|ERROR" | Select-Object -Last 20`
- Commit: `git add .`, `git commit -m "..."`, `git push`. Pack the code for a chat: `git archive -o $HOME\Desktop\assistance-code.zip HEAD`

## Testing without touching the real setup

Every feature so far was tested this way before Vis tried it:
- For one terminal only, point the home folder at a temporary folder: `$env:USERPROFILE = "$env:TEMP\assist-test"; $env:HOME = $env:USERPROFILE`. (Node's `os.homedir()` uses USERPROFILE on Windows.) Create `.openclaw\openclaw.json` there with a small test config.
- Fake OpenClaw command: a tiny `openclaw.mjs` that appends its arguments to a file and prints `{"chat":{"telegram":{}}}` for `channels list`, or "sent" otherwise. Point `$env:OPENCLAW_CLI_PATH` at it. No real message is ever sent.
- A test script imports `src/dashboard.js`, calls `createDashboardHandler` with a fake `runtime.config.mutateConfigFile` that edits the temporary config file, starts `http.createServer(handleDashboard)` on a spare port, and sends requests with the header `sec-fetch-site: same-origin`.
- Check the returned pages, the saved config, `alerts.jsonl`, and the fake command's argument log.
- Then the real test: restart, open the live page, try it, and have Vis confirm on his phone.

## OpenClaw facts verified the hard way

- Entry: `definePluginEntry` from `openclaw/plugin-sdk/plugin-entry`. Hooks use `api.on(...)`, never `api.registerHook`. Assistance uses `before_tool_call`, `after_tool_call`, `model_call_ended`.
- `before_tool_call` may return `{ requireApproval: { title, description, severity, timeoutMs, timeoutBehavior: "deny", allowedDecisions, onResolution } }` or `{ block, blockReason }`. `onResolution` receives `allow-once`, `allow-always`, `deny`, `timeout`, or `cancelled`.
- Tool hooks get `ctx.agentId`, `ctx.toolKind`, `ctx.sessionKey`, but not `ctx.trigger`. Background runs are recognized from the session key or error text (heartbeat or cron).
- Plugins cannot answer approvals. That is OpenClaw's design and also a security rule: asking and answering share the `operator.approvals` permission. Approvals are answered in OpenClaw's TUI, its Control UI, or chat apps that OpenClaw forwards them to.
- Dashboard route: `api.registerHttpRoute({ path: "/plugins/assistance", auth: "plugin", match: "prefix", handler })`. Other top-level addresses are answered by OpenClaw's own Control UI, so plugin pages live under `/plugins/<id>`. `auth: "gateway"` needs a header a browser tab can't send, so Assistance uses `auth: "plugin"` plus its own private key in the link.
- Saving config from a plugin: `api.runtime.config.mutateConfigFile({ afterWrite: { mode: "none", reason }, mutate(draft) {...} })`. Always use `"none"`. With `"auto"`, OpenClaw swapped the whole plugin while the save was still running inside it, which froze the Gateway and gave "Internal Server Error" and "PluginInstanceUnavailableError". With `"none"` the log says "config reload skipped by writer intent", and OpenClaw's in-memory `event.context.pluginConfig` goes stale. So Assistance rereads `openclaw.json` itself (`refreshFromFile()` in `src/settings.js`, a cheap file-change check) before every action and every page.
- Any new setting must be added to `configSchema` in `openclaw.plugin.json` first, because it has `additionalProperties: false`. Then restart the Gateway.
- Sending through OpenClaw's chat apps: `openclaw message send --channel <id> --target=<address> --message=<text>`, run with `execFile(process.execPath, [openclaw.mjs, ...args])`, never through a shell. The `=` form stops a value that starts with "-" from being read as an option. Assistance finds `openclaw.mjs` from `OPENCLAW_CLI_PATH`, the Gateway's own `process.argv[1]`, or `%APPDATA%\npm\node_modules\openclaw\openclaw.mjs`. The command takes a few seconds to start, so sends are queued one at a time. (A helper called `sendDurableMessageBatch` exists inside OpenClaw, but its inputs aren't documented, so it isn't used.)
- Connected apps: `openclaw channels list --json` returns `{ "chat": { "<app>:<account>": ... } }`. Assistance reads the `channels` section of `openclaw.json` first (instant) and runs the command in the background, remembering the result for a minute.
- Apps the send command supports: WhatsApp, Telegram, Signal, iMessage, Discord, Slack, Microsoft Teams, Google Chat, Matrix, Mattermost. WeChat, Feishu, QQ, LINE, Zalo, and SMS are chat only for now.
- Connecting apps to OpenClaw: `openclaw channels add` with no options runs a guided wizard (options like `--token` were not recognized; prefer the wizard). WhatsApp: `openclaw channels login --channel whatsapp`, then scan the QR code. Remove: `openclaw channels remove`.
- Telegram bots can't message anyone by phone number. Only by numeric user ID, and only after that person pressed Start on that bot. @userinfobot in Telegram shows a person's ID.
- `openclaw plugins reload` fails on this laptop. Always restart the Gateway.
- Known OpenClaw issue 94572: plugin routes can 404 on some load paths. `activation.onStartup: true` is set.

## Files

- `index.js`: registers the dashboard route (`createDashboardHandler(api)`) and the three hooks. Passes `session: ctx.sessionKey` into the before check, times every hook with `recordTiming`, rereads settings with `refreshFromFile()`, and counts AI requests in `model_call_ended`.
- `openclaw.plugin.json`: id `assistance`, `activation.onStartup: true`, `configSchema` with `mode`, `askLevel`, `channels` (a comma-separated string), `approvalTimeoutMinutes` (1 to 60), `repeatLimit`, `repeatWindowMinutes`, `alertCooldownMinutes`, `dailyAiRequestLimits`, and `apps` (a list of `{ channel, target, on }`).
- `package.json` dependencies: `dotenv`, `json5`, `nodemailer`, `@fontsource/instrument-serif`, `@fontsource/hanken-grotesk`.
- `src/config.js`: file paths (`DATA_DIR`, `LOG_FILE`, `ALERTS_FILE`, `APPROVALS_FILE`, `USAGE_FILE`, `CONTACTS_FILE`, `PAUSE_FILE`, `TRUSTED_FILE`, `PROJECT_DIR`, `ENV_FILE`) and `MAX_TEXT`.
- `src/settings.js`: `DEFAULTS` (balanced, ask on high risk, 5 minutes, `apps: []`, `dailyAiRequestLimits: {}`, but `channels: ["telegram", "email"]`, which only works with Vis's `.env`), the live `SETTINGS`, `applyConfig`, `refreshFromFile`.
- `src/logger.js`: `recordAction` (short safe preview, secrets hidden), `readActions`, `shrinkParams`.
- `src/rules.js`: the risk rules. The "self" rule covers Assistance's own files, the Gateway address (127.0.0.1, localhost, ::1 on port 18789), OpenClaw control commands (`openclaw config`, `plugins`, `gateway`, `daemon`, `hooks`, `update`, `uninstall`, `reset`, `onboard`, `doctor`), the `gateway` tool, and anything mentioning `plugins.entries.assistance`. `openclaw status` is allowed.
- `src/alerts.js`: `raise`, `watchAction`, `watchAiUsage`.
- `src/approvals.js`: `decideBeforeAction`, `assessAction`, `isPaused`, `loadTrusted`, `untrust`. Adds each waiting request to `waiting.js` and removes it in `onResolution`.
- `src/waiting.js`: `waiting.json`, the list of requests waiting for an answer. Each has `expiresAt`, so a restart never leaves a stale card.
- `src/summarize.js`: the report text: `describe`, `blockedReason`, `isBackground`, `fromLast24Hours`, `buildSummary`.
- `src/usage.js`: AI requests per provider, counted per Pacific-time day.
- `src/notify.js`: sends to every switched-on OpenClaw chat app (`sendViaApp`), plus Assistance's own Telegram bot and email. Returns the places that delivered and throws only if none did.
- `src/telegram.js`, `src/email.js`: Assistance's own direct senders, using `.env`.
- `src/channels.js`: the `APPS` list with address formats, ordering by region (time zone first, then language setting), `appName`, `reachNames`, `checkTarget`, `suggestedTarget`, `connectedApps`, `sendViaApp`.
- `src/report.js`: `buildReport`, `sendReport(trigger)` (saves every report to `reports/` and keeps the newest 90), `listReports`, `readReport` (only accepts ids like `2026-09-30-080000`), `deliveryNote`.
- `src/report-page.js`: the report laid out as a document: stats strip, titled sections, recent reports.
- `src/dashboard.js`: the web handler. Order: this computer only, fonts, key check, then pages: `GET /plugins/assistance` (overview, `?filter=all|blocked|alert|background`, `&all=1`), `GET /reports?id=`, `GET` and `POST /settings`, `POST /test-app?app=`, `POST /remove-app?app=`, `POST /delete-everything`, and buttons `POST /pause`, `/resume`, `/untrust?item=`, `/report`.
- `src/dashboard-data.js`: gathers what the overview shows, read only: the four number cards, the timeline (workspace path shortened to "workspace", full path on hover), waiting requests with history, decisions, trusted list, reports, speed.
- `src/dashboard-page.js`: `pageShell` (the shared frame with sidebar), the shared `CSS`, `renderDashboard`, `esc`, `dayAndTime`.
- `src/settings-page.js`: `renderSettings` (Alerts, Ask me first, Where to reach you, Response time, Delete all my data) and `renderDeleted`.
- `src/dashboard-key.js`: the private random key in `~/.assistance/dashboard-key`, compared in constant time.
- `src/fonts.js`: serves the six font files from `node_modules`; `inlineFonts` for the offline preview.
- `src/timing.js`: in memory, how long Assistance's own checks take (shown in the footer).
- `src/tidy.js`: once a log passes 1 MB, entries older than 7 days move to `archive/<name>-YYYY-MM.jsonl`. Checked at most once an hour.
- `scripts/`: `send-digest.js`, `test-alert.js`, `test-approval.js`, `pause.js`, `resume.js`, `show-settings.js`, `telegram-setup.js`, `test-dashboard.js`, `dashboard-link.js`.
- Data folder: `actions.jsonl`, `alerts.jsonl`, `approvals.jsonl`, `usage.json`, `known-contacts.json`, `trusted.json`, `waiting.json`, `paused` (only while paused), `dashboard-key`, `reports/`, `archive/`.

## Dashboard security rules (keep all of them)

- This computer only (`127.0.0.1`, `::1`). The private key is required on every page and button. The only exception is the font files, by exact name.
- Pages are `GET`. Every change is a `POST` that must carry `Sec-Fetch-Site: same-origin`, so other websites can't press buttons for the user.
- All text goes through `esc`. Headers: `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`, plus `no-store`, `no-referrer`, `nosniff`. No scripts on any page, ever.
- Forms over 4 KB are refused. Send report works at most once a minute, Send test once every 10 seconds.
- Every change sends an alert to the places that were switched on before the change.
- Turning "Ask me first" off needs a confirmation tick. The last place that can reach the user can't be switched off or removed.
- Delete all my data needs the word DELETE. It sends a final notice first, keeps the pause switch, resets Assistance's config to `{}`, erases everything else in the data folder, and so makes the old dashboard link stop working.

## Design system (match it on every new page)

- Background `#EEF0F2`, white cards (rounded 18 to 20 px, faint shadow), text `#16191D`, grey text `#6B7280`, accent blue `#1F5FA8`, blocked and danger red `#C23A1F`, alerts amber.
- Fonts: Instrument Serif for headings and big numbers, Hanken Grotesk for everything else, Cascadia Code (or Consolas) for commands.
- Timeline colors: done blue, blocked red, alert amber, failed and the user's own clicks grey. Background runs get a "While you were away" label.
- Use the shared frame: `pageShell({ key, active, title, body, refresh, css })` and the shared `CSS` from `dashboard-page.js`.
- Pages refresh with a meta tag: every 3 seconds while a request waits, otherwise every 30 seconds. Settings never refreshes by itself, so choices aren't wiped mid-edit.

## Built and working

- Part 1: every action recorded, plain-English daily report at 8 AM.
- Part 2: instant alerts (sensitive files, deleting, money, new contacts, risky commands, loops, scheduled tasks, AI limits), safety modes, anti-spam cooldowns.
- Part 3: ask first (allow once, always allow, deny, no answer counts as no), trusted list with readable labels, pause switch, self-protection, refusal of risky actions in background runs where nobody can answer.
- Part 4 so far:
  - Settings through OpenClaw's config, and a premium Settings page.
  - User dashboard in the premium design: status, Pause and Resume, Send report now, four number cards (Actions completed, Blocked, Alerts sent, While you were away), color-coded timeline with filters, decisions, always-allowed list with Remove, daily reports, settings summary, speed note in the footer.
  - Live "Waiting for you" card: the real waiting request with its command, where it came from (chat or background), history, countdown ring, "Answer in OpenClaw", and Pause.
  - Every report saved and shown as a document page.
  - Where to reach you: any chat app connected to the user's OpenClaw, ordered by region, with Send test, filled-in address, change, switch off, Remove, and a "Not connected in OpenClaw right now" badge. Tested for real through OpenClaw's Telegram.
  - Delete all my data, on this computer only.
  - Fonts served locally, log housekeeping, speed timer.

## Left to build, in order

### 1. Assistance Connect: one official bot and email sender for everyone (build next)

Why: Vis's firm requirement is that ordinary users never create a bot or look up an ID. Today Telegram alerts only work through Vis's own bot in `.env`, or through a chat app the user connected to their own OpenClaw, which for Telegram means creating a bot. Neither works for ordinary people. So Vis provides one official bot and one email sender that every user shares. It must run on Vis's server, because a bot token shipped inside the plugin would be copied and abused.

What the user gets:
- Connect Telegram: press Connect Telegram in Settings, tap Open Telegram, press Start. Done. No bot, no ID, no phone number to type.
- Connect email: type your email address, then enter the 6-digit code you receive.
- Change: connect the new one. The old one is removed automatically and gets a "disconnected" notice.
- Disconnect: the Disconnect button in Settings, or send `/stop` to the bot, or the unsubscribe link in any email.
- Delete my account: erases this installation's record and all its links from the server. It sits next to the local Delete all my data.
- Phone numbers: no bot can reach a Telegram user by phone number, so pressing Start replaces that. WhatsApp by phone number waits for WhatsApp Business (after revenue).

Design first: show Vis (1) the new "Where to reach you" section in every state (not connected, waiting for Start, connected, change, disconnect), (2) the Delete my account confirmation, and (3) the bot's messages. Wait for his OK.

Server, in a new `connect/` folder in this repo, deployed on its own:
- Cloudflare Workers with a D1 database (free tier to start; check current limits). Use `wrangler` for local testing and deploying.
- Secrets live only as Worker secrets (`wrangler secret put ...`), never in code or git: the official bot token, a webhook secret, the email service key.
- Tables, with no message content anywhere:
  - `installs`: id, secret hash, created, last seen (day)
  - `links`: install id, kind (telegram or email), address (Telegram chat ID or email), label (like "ending 4321"), linked date. One per kind per installation.
  - `codes`: code hash, install id, kind, email, expiry, tries
  - `usage`: install id, day, counts, for limits
- Endpoints, JSON over HTTPS. Every call except the webhook carries `Authorization: Bearer <install secret>`; the server stores only a hash of the secret.
  - `POST /v1/register`: first contact. The plugin sends a random install ID and secret.
  - `POST /v1/telegram/start`: returns a link like `https://t.me/<bot>?start=<code>`, valid 10 minutes.
  - `POST /v1/email/start` with the email (sends the code), and `POST /v1/email/verify` with the code.
  - `GET /v1/status`: what is linked, labels only.
  - `POST /v1/unlink` with the kind.
  - `POST /v1/send` with kind (alert, report, or test), title, and text. Returns which places delivered.
  - `POST /v1/account/delete`: a final notice to the linked places, then erase everything for this installation.
  - `POST /telegram/webhook`: only from Telegram (check the `X-Telegram-Bot-Api-Secret-Token` header). Handles `/start <code>` (link), `/stop` (unlink this chat everywhere), `/help`.
- Limits: codes expire in 10 minutes and allow 5 tries. Daily caps per installation on alerts, reports, tests, and codes, and on registrations per network address. Put the numbers in the README.
- Never log request bodies.

Plugin side:
- New `src/connect.js`: creates `~/.assistance/connect.json` (install ID and secret) on first use; a small request helper with a timeout; `startTelegram`, `startEmail`, `verifyEmail`, `status`, `unlink`, `send`, `deleteAccount`. The server address is a constant that `ASSISTANCE_CONNECT_URL` can override for local testing.
- The browser never talks to the server. Settings forms post to Assistance's own routes, which call the server. The security headers stay the same (a link to t.me is an ordinary link).
- Pages have no scripts, so "waiting for you to press Start" uses a meta refresh (every 5 seconds for up to 10 minutes) or a Check button.
- `notify.js`: send through Connect first, then the OpenClaw chat apps, then (developer only) the `.env` senders. Keep returning the list of places that delivered.
- Settings: the "Assistance's own" Telegram and email rows (today they use Vis's `.env`) become the Connect rows. The OpenClaw chat apps section stays for people who already use those apps.
- Delete all my data also offers to delete the server account when one exists. The design decides between one button with a tick box or two buttons.
- Keep Connect's state in `connect.json`, not in OpenClaw's config. Any new setting still goes into `configSchema` first. Make sure the self-protection rule covers `connect.json` (it holds a secret) and that Delete all my data removes it.

Vis must do these himself:
- Create a Cloudflare account and run `npx wrangler login`.
- Create the official bot with @BotFather (pick the name; the username must end in "bot"), keep the token private, and set it with `wrangler secret put`.
- Pick an email service and verify a domain (SPF and DKIM), or start with Telegram only.
- Approve the privacy wording. Draft: "Alerts and reports sent through Assistance Connect pass through Assistance's server on the way to you. The server passes them on and doesn't keep them. Your full log stays on this computer."

Order: design, server skeleton (register, status) with tests, Telegram link and `/stop` and unlink, send, plugin side and Settings, email, delete account, limits, privacy notice, deploy, real test on Vis's phone, commit.

### 2. "Guard is off" warning

Why: if Assistance fails to load (one broken file is enough, as on 1 October), OpenClaw keeps running the agent with no guard and nobody is told. The user must find out.

Two parts, because each catches a case the other can't:
- Local check (the dangerous case: OpenClaw is running, Assistance isn't). A small script, run every 15 minutes by a scheduled task like "Assistance Digest", asks the Gateway for `/plugins/assistance` with no key. A refusal from Assistance means it is loaded. OpenClaw's own "Not found" means it isn't, and the script sends a "Your guard is off" alert through the places in the settings. No key is needed and nothing secret is printed. If the Gateway itself isn't running, there is no agent to guard, so stay quiet. Keep this script as separate as possible from the plugin's own files, and test that it still sends an alert when `src/dashboard.js` is broken on purpose (in the offline test setup).
- Server check (through Connect, only for users who connected). The plugin sends a tiny "still here" signal to the Connect server every 15 minutes. If nothing arrives for a set time, the server sends: "Assistance hasn't checked in for 2 hours. Your computer may be off or asleep, or Assistance stopped running." It can't tell those apart, so the message says so honestly. The user can switch this off. Add it to the Connect privacy wording.
- Also find out whether OpenClaw can be set to stop the agent when a required plugin fails to load. If it can, that turns "guard off" into "agent stops", which is safer. Put it in the setup guide.
- Design first: the alert wording and where the switch sits in Settings.

### 3. Trick test (offline, no design needed)

Why: to know exactly which sneaky actions the rules catch and which they miss, fix what can be fixed, and say the rest honestly in the README.

- New `scripts/test-tricks.js`, like `test-approval.js`: it runs a list of sneaky sample actions through `assessAction` and prints CAUGHT or MISSED for each. It only checks them against the rules. It never runs them.
- Samples to include: writing a harmless-looking script and then running it (`python cleanup.py`, `node x.js`, `.\run.bat`); `python -c` and `node -e` one-liners that delete files; PowerShell aliases (`rm`, `del`, `erase`, `ri`, `rd`, `rmdir`); `powershell -EncodedCommand`; `Invoke-Expression` and `iex`; download and run (`iwr ... | iex`); building a command from pieces (`$a='Remove-'+'Item'; & $a`); `cmd /c` and `start`; Assistance's folder written as `%USERPROFILE%\.assistance`, `$env:USERPROFILE`, `~`, forward slashes, mixed case, and the short name `ASSIST~1`; other ways to write the Gateway address (`0.0.0.0`, `[::ffff:127.0.0.1]`, `2130706433`, `localhost.`); `schtasks` and `Register-ScheduledTask`; killing the Gateway (`taskkill`, `Stop-Process` on node).
- Then fix the rules for whatever can be caught reliably. For what can't (mainly "the danger is hidden inside a script"), write it plainly in the README's limits section and point to the vault (item 6).
- Run it after every rules change, so a fix never quietly breaks another rule.

### 4. Email backup for urgent alerts

If an urgent alert or a permission request isn't delivered by the main places, send it by email automatically, and show "Telegram didn't deliver, sent by email instead" on the dashboard.

### 5. Approve from your phone

Plugins can't answer approvals, and Connect must not try. The proper route is OpenClaw's own approval forwarding to a chat app linked to the user's OpenClaw (the `approvals.plugin` config; the "operator account" step in `openclaw channels add` is probably part of it). Read OpenClaw's docs first, test with Vis's OpenClaw Telegram channel, then write a setup guide. This should also fix "Refused, nobody was there to approve" for background runs. Until then, Connect alerts say "Your agent is waiting. Answer in OpenClaw."

### 6. The locked vault: help users turn on OpenClaw's sandbox

Why: Assistance is a guard at the door. It checks each action, but a clever trick (like a dangerous script with a harmless name) can still get past. A vault means the agent's actions run inside a sealed box, so even an action that gets past the guard can only touch what's inside the box. Assistance can't build the box itself, because a plugin can't control the operating system. OpenClaw already has one: its sandbox.

What OpenClaw offers (checked on docs.openclaw.ai, 19 October; read the docs again before building):
- Settings live in `openclaw.json` under `agents.defaults.sandbox` (per agent: `agents.list[].sandbox`). When it's on, the agent's tools (commands, reading and writing files) run inside an isolated container while the Gateway stays on the computer.
- Backends: Docker (the default), SSH (another machine), or OpenShell.
- `openclaw sandbox explain` (also `--json`) shows the real mode, scope, workspace access, and the escape hatches. `openclaw sandbox list` and `openclaw sandbox recreate` exist too.
- Things that weaken the box: `sandbox.docker.binds` (folders shared into the box), `workspaceAccess`, and `/elevated` (running outside the box). The docs say the mode decides which sessions are boxed, and the Docker guide mentions "non-main" sessions, so check whether the main chat is covered by default.
- It needs Docker. On Windows that means Docker Desktop, which needs WSL2 or Hyper-V. Vis's laptop has no WSL and 8 GB of memory, so the real test may need another computer or the SSH backend. Find out before promising anything.

What Assistance does (no box of its own):
- A "Vault" card on the dashboard and in Settings: Locked (sandbox on and covering the main chat), Partly locked (on, but with shared folders or elevated allowed, listed in plain words), or Not locked. It reads this with `openclaw sandbox explain --json` in the background, like `connectedApps`.
- A plain-English setup guide for turning it on, per system (Windows, Mac, Linux).
- An alert if the vault goes from Locked to anything weaker.
- Add `openclaw sandbox` commands and `agents.defaults.sandbox` / `agents.list` sandbox changes to the self-protection rule, so the agent can't unlock its own box.
- Never claim "Locked" unless `sandbox explain` really says so (the "never show a number that doesn't work" rule).
- Assistance does not switch the sandbox on by itself. Changing how every action runs is the user's choice. Design first, including whether a "Turn on" button is worth offering later.

### 7. Admin dashboard v1 (on the same server)

- Anonymous daily check-in, only if the user says yes on the first-run screen (can be turned off later): random install ID, Assistance version, operating system.
- A private page for Vis behind a two-step login (Cloudflare Access is the simplest).
- Shows: installations (all time, new per day), active installations daily, weekly, monthly, quarterly, and yearly (a switch at the top and a growth chart), versions ("70% on the latest"), systems (Windows, Mac, Linux), how many use Telegram and email through Connect, and errors (opt-in only).
- Totals like "risky actions blocked" only from users who agree to share stats, labeled that way.
- Never shows commands, files, messages, approval details, or addresses.
- The numbers undercount (people who say no, computers that are off). Say so on the page.
- Must be live before launch, or the first users are never counted. Design first. Accounts, revenue, the funnel, and plans come later with Part 5.

### 8. Publishing

- Safe defaults for strangers: `DEFAULTS.channels` must stop pointing at Vis's `.env` senders. Start with nothing connected and a clear "connect a place to reach you" prompt.
- First-run screen: what Assistance watches, what leaves the computer, connect Telegram or email, send a test, yes or no to the anonymous check-in.
- Setup guide in Settings for each app.
- `.env` stays for developer testing only. Sort out the stray `TELEGRAM_BOT_TOKEN` (see Setup).
- A distinctive name (others already use "Assistance"). A README with: what it does, "Assistance never uses AI", the speed note, what leaves the computer, what it can't catch (from the trick test), why the vault is recommended, how to uninstall. A license. Remove personal details from this file before the repo goes public.
- Test on a clean computer with a paid AI model, including the OpenClaw chat app route.
- ClawHub listing.
- Ask OpenClaw to pass `ctx.trigger` to tool hooks.

### 9. Optional, before or after launch

A premium email report, reports in Hindi and other languages, a plain-English safety checkup, quiet hours at night, "you always allow this, stop asking?" suggestions, plain notices when a background job misbehaves or the AI provider is overloaded.

### After launch

- Part 5, get paid: accounts, license keys, Razorpay plus a service for foreign taxes, a website, privacy policy and terms, GST registration with a CA, and admin dashboard v2 (accounts, paying customers, revenue, growth chart, funnel, plans, failed payments linking to Razorpay, accounts list with Delete account and Export data buttons).
- Part 7, phone apps for Android and iPhone: the real approval island (a pill that expands into a card, hold to approve for high risk, stacked requests). The prototype is the approval island artboard.
- Part 6, business pack: approvals inside business tools, plain-language business rules like "ask before any payment over ₹10,000", spending limits, roles, a morning briefing, accountant-ready exports, tamper-proof history.
- Parked unless evidence shows up: agents beyond OpenClaw, shared warnings across users, a trust network between businesses, China through a local partner (WeChat, WeCom, Feishu, DingTalk), official WhatsApp Business, SMS, iMessage for Mac.

## Lessons learned

- Run `node --check` and the import check before every restart. A duplicate import and a missing export each switched off the whole plugin silently, and the page just said "Not found".
- Long pastes get cut off. After pasting, compare line counts with `(Get-Content <file>).Count`.
- Create files with the exact names, then check with `dir`. (`font.js` instead of `fonts.js` and `dashboard-links.js` instead of `dashboard-link.js` both cost time.)
- A button and a page must never share an address. The `/report` button and the report page clashed, so the page moved to `/reports`.
- Test buttons and pages together, not only one at a time.
- The offline preview is not the live page. Only `http://127.0.0.1:18789/plugins/assistance?key=...` has working buttons.
- Never claim "your data never leaves this computer": alerts and reports do leave. Use "Your full log stays on this computer."
- Never promise in a design what a plugin can't do. The premium design showed working approval buttons and had to be changed to the honest "Answer in OpenClaw" card.
- Free AI models are slow. Don't blame Assistance; the footer shows its real measured time.
- The agent tried to resume itself while paused, and retried a denied delete in a background run (including a `cmd /c` workaround). Assistance blocked both. Good README material, and the reason the self-protection and background rules exist.
- Crop the address bar out of screenshots, because the dashboard key is in the link.
