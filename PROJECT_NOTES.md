ASSISTANCE: PROJECT NOTES
Last updated: September 2026

WHAT IT IS
Assistance is an OpenClaw plugin: a safety layer for AI agents. It records every action,
sends instant alerts, makes risky actions wait for approval, has a pause switch, and sends
a plain-English daily report. Rules are plain code, never AI.

MY SETUP
- Windows, native (no WSL). OpenClaw 2026.9.6, installed with the PowerShell installer.
- The Gateway runs as a Scheduled Task and takes 3 to 5 minutes to start on my 8 GB laptop.
- Node 24.21.0. I use VS Code's PowerShell terminal.
- Project: C:\Users\visha\Desktop\assistance
- Data folder: C:\Users\visha\.assistance (actions.jsonl, alerts.jsonl, approvals.jsonl,
  usage.json, known-contacts.json, trusted.json, and a "paused" file while paused).
- Secrets live in the project's .env (Gmail app password, Telegram bot token and chat ID).
  It's gitignored.
- AI: Google Gemini 3.5 Flash free tier (5 requests per minute, 20 per day, resets 12:30 PM IST),
  plus free OpenRouter backups: gemma-4-26b, then nemotron-3-nano-omni.
- OpenClaw's Memory Dreaming job is turned off, because it froze the Gateway.
- Telegram alert bot: @vis_assistance_bot (a separate bot, only for Assistance).

GITHUB
- Private repo: github.com/vishalengti/assistance, branch main.
- .env and node_modules are ignored (check with: git check-ignore .env).
- Routine after each step: git add . then git commit -m "what changed" then git push
- Pack the code for a new chat: git archive -o $HOME\Desktop\assistance-code.zip HEAD
  (committed files only, never .env)

PROJECT FILES
- index.js: registers the hooks. applyConfig refreshes settings on every hook.
- openclaw.plugin.json: id "assistance", activation.onStartup true, configSchema for all settings.
- src/config.js: file paths. src/settings.js: DEFAULTS, loaded from OpenClaw's config.
- src/logger.js: records actions (short safe preview, secrets hidden).
- src/rules.js: risk rules (self, sensitive, delete, money, schedule, new contact, message,
  risky command, command, failed, repeats). Uses fingerprints, not full contents.
- src/alerts.js: raise, watchAction, watchAiUsage.
- src/approvals.js: ask-first decisions, trusted list, pause check.
- src/usage.js: AI requests counted per provider, on Pacific time.
- src/notify.js: sends to Telegram and email. src/telegram.js, src/email.js.
- src/summarize.js: daily report (completed, approved, blocked with reasons, background,
  other failures).
- scripts: send-digest.js (Task Scheduler "Assistance Digest", daily at 8 AM), test-alert.js,
  test-approval.js, pause.js, resume.js, show-settings.js, telegram-setup.js.

OPENCLAW FACTS I VERIFIED
- Entry: definePluginEntry from "openclaw/plugin-sdk/plugin-entry". Hooks use api.on,
  never api.registerHook.
- before_tool_call can return { requireApproval: { title, description, severity, timeoutMs,
  timeoutBehavior: "deny", allowedDecisions, onResolution } } or { block, blockReason }.
- after_tool_call gives event.toolName, params, error, durationMs, and ctx.agentId, toolKind,
  sessionKey. ctx.trigger is NOT given to tool hooks.
- model_call_ended gives event.provider and outcome ("completed" or "error").
- Live settings arrive as event.context.pluginConfig.
- Change settings with: openclaw config set plugins.entries.assistance.config.<name> <value>
- "openclaw plugins reload" fails on my laptop, so after code changes I use
  "openclaw gateway restart" and wait a few minutes.
- Useful: openclaw gateway status, openclaw plugins inspect assistance --runtime --json,
  openclaw models status, openclaw cron list.
- Logs: %TEMP%\openclaw\openclaw-YYYY-MM-DD.log (filter with Select-String on WARN|ERROR).

WHERE WE ARE
- Done: Part 1 (watching, daily report), Part 2 (instant alerts), Part 3 (ask first, pause,
  self-protection).
- Part 4 done so far: Telegram alerts, the clearer daily report, settings through OpenClaw's config.
- Designs: https://claude.ai/artifact/Pg2TWUpCxZNnZNcH5gmgeA holds the approval island
  (Dynamic Island style, hold to approve, more options) and a user dashboard design.
  The canvas showed blank for me. I still need to check whether my network blocks
  cdn.jsdelivr.net.

NEXT STEPS
1. Part 4: the real user dashboard. A page served by my OpenClaw, behind its login, using real
   data, with Pause/Resume, trusted-list removal, send report, and settings. First check the
   docs: can a plugin add a web page, and can that page answer approvals?
2. Part 4: Messaging. Alerts and approvals in any app OpenClaw supports, suggested by the
   computer's region setting, with a direct channel as backup.
3. Part 4: Publishing. A distinctive name, README, safe defaults, first-run permission,
   anonymous install counting, ClawHub listing.
4. Then Part 5 (accounts, license keys, Razorpay, website, admin dashboard), Part 6 (business
   pack), Part 7 (phone apps, once there's revenue).

TO-DOS BEFORE PUBLISHING
- Move secrets out of .env. Replace my personal defaults. Note the slow start in the README.
- Choose a license. Keep the repository private until then.
- Ask OpenClaw to pass ctx.trigger to tool hooks.

LESSONS LEARNED
- Create files with exact names, then check with "dir". ("create index.js" once broke install.)
- When replacing part of a function, keep its closing brace. If unsure, replace the whole file.
- After code changes: openclaw gateway restart, wait, check status, then inspect the plugin.
- Google's free tier is tiny. Type /new before each real test. OpenRouter backups cover the rest.
- Real finding: after I denied a delete, my agent retried it in a background heartbeat run,
  including a cmd /c workaround. Assistance refused both because nobody was there to approve.
- Paste only the lines that matter from long outputs and logs.

HOW I LIKE TO WORK
Plain, simple explanations, one step at a time. Never use the long dash character.
Test with offline scripts first, then with the real agent. Commit to GitHub after each step.