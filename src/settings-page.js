import { esc, CSS } from "./dashboard-page.js";

const MODES = [
  ["relaxed", "Relaxed: only the most serious alerts"],
  ["balanced", "Balanced: serious and medium alerts"],
  ["strict", "Strict: every alert, even small ones"],
];
const ASK_LEVELS = [
  ["high", "High risk only: deleting, money, messaging someone new, and more"],
  ["medium", "Medium and high risk: also risky commands and installs"],
  ["off", "Off: never ask me first (not recommended)"],
];
const CHANNELS = [
  ["telegram", "Telegram"],
  ["email", "Email"],
];

const EXTRA_CSS = `
form.settings{max-width:620px;margin-top:24px}
fieldset{border:0;border-top:1px solid #D3D8DE;margin:0;padding:18px 0}
legend{font-family:Georgia,"Times New Roman",serif;font-size:22px;padding:0 0 8px}
label{display:block;padding:6px 0;font-size:15px}
.hint{color:#5A6270;font-size:13px;margin:0 0 6px}
input[type=number]{font:inherit;width:90px;padding:6px 8px;border:1px solid #B8BFC8;border-radius:8px}
.warn{background:#FDECEA;border-radius:10px;padding:10px 12px;margin-top:10px;font-size:14px}
.save{background:#1B1F24;color:#fff;margin-top:12px}`;

function choice(type, name, value, label, checked) {
  return `<label><input type="${type}" name="${name}" value="${esc(value)}"${checked ? " checked" : ""}> ${esc(label)}</label>`;
}

// The settings page. It has no automatic refresh, so your choices aren't wiped while you pick them.
export function renderSettings(s, key) {
  const channels = s.channels || [];
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Assistance settings</title><style>${CSS}${EXTRA_CSS}</style></head>
<body><main>
<header><div><h1>Settings</h1><div class="sub"><a class="link" href="/plugins/assistance?key=${esc(key)}">Back to the dashboard</a></div></div></header>
<form class="settings" method="post" action="/plugins/assistance/settings?key=${esc(key)}">

<fieldset><legend>Alerts</legend>
<p class="hint">How easily Assistance sends you an alert.</p>
${MODES.map(([v, l]) => choice("radio", "mode", v, l, s.mode === v)).join("")}
</fieldset>

<fieldset><legend>Ask me first</legend>
<p class="hint">Which actions must wait for your approval before they run.</p>
${ASK_LEVELS.map(([v, l]) => choice("radio", "askLevel", v, l, s.askLevel === v)).join("")}
<div class="warn">${choice("checkbox", "confirmOff", "yes", "I understand that \"Off\" lets my agent do risky things without asking me", false)}</div>
</fieldset>

<fieldset><legend>Reach me on</legend>
<p class="hint">Where alerts, approval requests, and reports go. Pick at least one.</p>
${CHANNELS.map(([v, l]) => choice("checkbox", "channels", v, l, channels.includes(v))).join("")}
</fieldset>

<fieldset><legend>Wait for my answer</legend>
<p class="hint">Minutes your agent waits for your approval. No answer means no. Between 1 and 60.</p>
<label><input type="number" name="approvalTimeoutMinutes" min="1" max="60" step="1" value="${esc(s.approvalTimeoutMinutes)}" required> minutes</label>
</fieldset>

<button class="save" type="submit">Save settings</button>
</form>
<footer>Every change sends you an alert showing what changed. You can also change settings with: openclaw config set plugins.entries.assistance.config.&lt;name&gt; &lt;value&gt;</footer>
</main></body></html>`;
}