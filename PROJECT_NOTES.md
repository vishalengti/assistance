ASSISTANCE: PROJECT NOTES
Last updated: 29 September 2026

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
  usage.json, known-contacts.json, trusted.json, dashboard-key, and a "paused" file while paused).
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

PROJECT FILES
- index.js: registers the hooks and the dashboard route. applyConfig refreshes settings
  on every hook.
- openclaw.plugin.json: id "assistance", activation.onStartup true, configSchema for all settings.
- src/config.js: file paths. src/settings.js: DEFAULTS, loaded from OpenClaw's config.
- src/logger.js: records actions (short safe preview, secrets hidden).
- src/rules.js: risk rules. The "self" rule covers Assistance's own files AND any agent action
  aimed at the Gateway address (127.0.0.1, localhost, or ::1 on port 18789).
- src/alerts.js: raise, watchAction, watchAiUsage.
- src/approvals.js: ask-first decisions and the pause check. Trusted items are saved as
  { key, label, since } with readable labels. Exports isPaused, loadTrusted, untrust.
- src/usage.js: AI requests counted per provider, on Pacific time.
- src/notify.js: sends to Telegram and email. src/telegram.js, src/email.js.
- src/summarize.js: daily report. Exports isScript, describe, blockedReason, isBackground,
  fromLast24Hours, buildSummary.
- Dashboard (Step B, not working yet):
  src/dashboard-key.js (random key saved in the data folder),
  src/dashboard-data.js (gathers data, read-only),
  src/dashboard-page.js (builds the HTML, escapes all text, no scripts),
  src/dashboard.js (handler: this computer only, key check, GET/HEAD only, strict headers).
- scripts: send-digest.js (Task Scheduler "Assistance Digest", daily at 8 AM), test-alert.js,
  test-approval.js, pause.js, resume.js, show-settings.js, telegram-setup.js,
  test-dashboard.js (offline preview in the browser), dashboard-link.js (opens the private link).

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
- Plugin web pages: api.registerHttpRoute({ path, auth: "gateway" or "plugin",
  match: "exact" or "prefix", handler(req, res) that returns true }).
- auth "gateway" needs the Gateway token in a request header, which a normal browser tab
  can't send, so I chose auth "plugin" with my own private key in the link.
- An OpenClaw dashboard tab can show a gateway-auth page for viewing only. Changes must
  go through gateway-authenticated surfaces.
- Answering approvals from a page needs plugin.approval.* methods with the operator.approvals
  scope. Not solved yet.
- Known OpenClaw bug (issue 94572): plugin routes can return 404 on some load paths.
- "openclaw plugins reload" fails on my laptop. After code changes: openclaw gateway restart,
  wait a few minutes.
- Useful: openclaw gateway status, openclaw plugins inspect assistance --runtime --json,
  openclaw models status, openclaw cron list.
- Logs: %TEMP%\openclaw\openclaw-YYYY-MM-DD.log (filter with Select-String on WARN|ERROR).

WHERE WE ARE
- Done: Part 1 (watching, daily report), Part 2 (instant alerts), Part 3 (ask first, pause,
  self-protection).
- Part 4 done: Telegram alerts, the clearer daily report, settings through OpenClaw's config.
- Dashboard Step A done: readable trusted labels and Gateway-address protection.
- Dashboard Step B IN PROGRESS, NOT WORKING:
  1. With path "/assistance", the browser showed OpenClaw's own control screen asking
     for its token.
  2. After moving to "/plugins/assistance" (changed in index.js and dashboard-link.js),
     the browser shows "Not found".
  3. Not checked yet: whether "openclaw plugins inspect assistance --runtime --json" shows
     "httpRoutes": 1, and whether the offline preview (node scripts/test-dashboard.js) works.
  4. Debugging ideas: check httpRoutes, search the Gateway log for
     "[assistance] could not add the dashboard page", test with
     curl.exe -i "http://127.0.0.1:18789/plugins/assistance?key=MYKEY",
     try match "exact", and read OpenClaw's docs and issues on plugin routes.
  5. Once it works, delete $HOME\.assistance\dashboard-key so a fresh key is made
     (part of the old key was visible in a photo).
- Designs: https://claude.ai/artifact/Pg2TWUpCxZNnZNcH5gmgeA holds the approval island
  and the user dashboard design. The canvas showed blank for me.

NEXT STEPS
1. Finish dashboard Step B (the read-only page).
2. Step C: buttons (Pause/Resume, remove a trusted item using untrust(), send report).
   They must use POST, with the key check and a same-site check.
3. Step D: editing settings from the page.
4. Step E: answering approvals from the page.
5. Messaging: alerts and approvals in any app OpenClaw supports, suggested by the
   computer's region setting, with a direct channel as backup.
6. Publishing: a distinctive name, README, safe defaults, first-run permission,
   anonymous install counting, ClawHub listing.
7. Then Part 5 (accounts, license keys, Razorpay, website, admin dashboard),
   Part 6 (business pack), Part 7 (phone apps, once there's revenue).

TO-DOS BEFORE PUBLISHING
- Move secrets out of .env. Replace my personal defaults. Note the slow start in the README.
- Choose a license. Keep the repository private until then.
- Ask OpenClaw to pass ctx.trigger to tool hooks.

LESSONS LEARNED
- Create files with exact names, then check with "dir".
- Prefer full-file replacements over partial edits. If editing a function, keep its closing brace.
- After code changes: openclaw gateway restart, wait, check status, then inspect the plugin.
- Google's free tier is tiny. Type /new before each real test. OpenRouter backups cover the rest.
- Real finding: after I denied a delete, my agent retried it in a background heartbeat run,
  including a cmd /c workaround. Assistance refused both because nobody was there to approve.
- My agent also tried to run the resume script itself while paused. The pause blocked it.
- Browser visits to unknown top-level addresses seemed to be answered by OpenClaw's own
  control screen. Plugin pages probably belong under /plugins/<id>.
- Paste only the lines that matter from long outputs and logs. Crop addresses out of photos.

HOW I LIKE TO WORK
Plain, simple explanations, one step at a time. Never use the long dash character.
Give full files as plain text in the chat. Test with offline scripts first, then with the
real agent. Commit to GitHub after each step.