import { esc, pageShell } from "./dashboard-page.js";
import { APPS, appsInOrder } from "./channels.js";

const MODES = [
  ["relaxed", "Relaxed", "Only the most serious events, like deleting files or moving money."],
  ["balanced", "Balanced", "Serious events, plus risky commands, messages, and loops."],
  ["strict", "Strict", "Everything notable, including every command and failed action."],
];
const ASK_LEVELS = [
  ["high", "High risk only", "Deleting, money, sensitive files, new contacts, and scheduled tasks."],
  ["medium", "Medium and high risk", "Also risky commands, like installing software."],
  ["off", "Never ask", "Nothing waits for you. Not recommended."],
];
const DIRECT = [
  ["telegram", "Telegram, through Assistance's own bot", "Uses the bot set up for Assistance."],
  ["email", "Email", "A good backup that works everywhere."],
];

const EXTRA_CSS = `
.settings-wrap{max-width:820px;display:flex;flex-direction:column;gap:16px}
.settings-head{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;flex-wrap:wrap;max-width:820px}
.settings-head h1{font-size:40px}
.back{font-size:14px;font-weight:600;color:#16191D;text-decoration:none;height:40px;display:flex;align-items:center}
.back:hover{text-decoration:underline;color:#16191D}
.set{background:#fff;border-radius:18px;padding:20px 22px;box-shadow:0 1px 2px rgba(22,25,29,.05);display:flex;flex-direction:column;gap:12px}
.set-head{display:flex;flex-direction:column;gap:3px}
.set-head h2{font-size:21px;line-height:1.2}
.set-head p{margin:0;font-size:13px;line-height:1.5;color:#6B7280}
.opts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.opt{position:relative;display:flex;flex-direction:column;gap:3px;padding:11px 36px 11px 13px;border-radius:12px;border:1px solid #E4E7EB;background:#FBFBFC;cursor:pointer}
.opt:hover{border-color:#C7CCD3}
.opt input{position:absolute;opacity:0;pointer-events:none}
.opt b{font-size:13.5px;font-weight:600}
.opt span{font-size:12px;line-height:1.4;color:#6B7280}
.opt .tick{position:absolute;top:12px;right:12px;width:14px;height:14px;border-radius:7px;border:1.5px solid #C7CCD3;background:#fff}
.opt:has(input:checked){background:#fff;border-color:#16191D;box-shadow:0 0 0 1px #16191D}
.opt:has(input:checked) .tick{border:4px solid #16191D}
.opt.danger:has(input:checked){border-color:#C23A1F;box-shadow:0 0 0 1px #C23A1F}
.opt.danger:has(input:checked) .tick{border-color:#C23A1F}
.opt:has(input:focus-visible){outline:2px solid #1F5FA8;outline-offset:2px}
.confirm{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;line-height:1.45;color:#7A2A17}
.confirm input{margin-top:1px;width:14px;height:14px;accent-color:#C23A1F}
.toggle{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:10px 0;border-top:1px solid #EDEFF2;cursor:pointer}
.toggle:first-of-type{border-top:0;padding-top:2px}
.toggle span{display:flex;flex-direction:column;gap:2px}
.toggle b{font-size:14px;font-weight:600}.toggle small{font-size:12.5px;color:#6B7280}
.toggle input{position:absolute;opacity:0;pointer-events:none}
.track{position:relative;width:40px;height:24px;border-radius:12px;background:#C7CCD3;flex-shrink:0;transition:background .15s}
.track::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:9px;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.15);transition:left .15s}
.toggle:has(input:checked) .track{background:#16191D}
.toggle:has(input:checked) .track::after{left:19px}
.toggle:has(input:focus-visible) .track{outline:2px solid #1F5FA8;outline-offset:3px}
.soon{margin:0;font-size:12.5px;line-height:1.5;color:#6B7280}
.minutes{display:flex;align-items:center;gap:10px;font-size:14px;color:#3A4049}
.minutes input{font:inherit;font-size:15px;font-weight:600;width:76px;height:40px;padding:0 12px;border:1px solid #D3D8DE;border-radius:10px;background:#fff;color:#16191D}
.minutes input:focus-visible{outline:2px solid #1F5FA8;outline-offset:2px;border-color:#1F5FA8}
.save-row{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:4px 2px}
.save-row p{margin:0;font-size:12.5px;color:#6B7280}
.save{height:44px;padding:0 26px;border-radius:22px;border:0;background:#16191D;color:#fff;font-size:14.5px;font-weight:600}
.terminal{margin:0;font-size:12px;color:#8A909A}
.terminal code{font-family:'Cascadia Code',Consolas,ui-monospace,monospace;font-size:11.5px}
.notice{padding:12px 16px;border-radius:12px;font-size:13.5px;line-height:1.45;max-width:820px}
.notice.ok{background:#E6F2EB;color:#1C5E3D}.notice.bad{background:#FCEBE6;color:#7A2A17}
.group{font-size:11.5px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#8A909A;margin-top:4px}
.app{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px 14px;align-items:center;padding:12px 0;border-top:1px solid #EDEFF2}
.app:first-of-type{border-top:0}
.app .who{display:flex;flex-direction:column;gap:2px}
.app .who b{font-size:14px;font-weight:600}.app .who small{font-size:12.5px;color:#6B7280}
.app .addr{grid-column:1 / -1;display:flex;gap:8px;align-items:center}
.app .addr input{flex:1 1 auto;min-width:0;font:inherit;font-size:14px;height:38px;padding:0 12px;border:1px solid #D3D8DE;border-radius:10px;background:#fff;color:#16191D}
.app .addr input:focus-visible{outline:2px solid #1F5FA8;outline-offset:2px;border-color:#1F5FA8}
.test{height:38px;padding:0 14px;border-radius:19px;border:1px solid #D3D8DE;background:#fff;color:#16191D;font-size:13px;font-weight:600;white-space:nowrap}
.test:hover{border-color:#16191D}
.switch{position:relative;display:flex;align-items:center;cursor:pointer}
.switch input{position:absolute;opacity:0;pointer-events:none}
.switch:has(input:checked) .track{background:#16191D}
.switch:has(input:checked) .track::after{left:19px}
.switch:has(input:focus-visible) .track{outline:2px solid #1F5FA8;outline-offset:3px}
.off-list{margin:0;font-size:12.5px;line-height:1.6;color:#6B7280}
.off-list code{font-family:'Cascadia Code',Consolas,ui-monospace,monospace;font-size:11.5px;background:#F1F3F5;padding:1px 6px;border-radius:6px;color:#3A4049}
@media(max-width:760px){.opts{grid-template-columns:minmax(0,1fr)}}`;

function option(name, [value, title, note], checked, danger) {
  return `<label class="opt${danger ? " danger" : ""}"><input type="radio" name="${name}" value="${esc(value)}"${checked ? " checked" : ""}><i class="tick" aria-hidden="true"></i><b>${esc(title)}</b><span>${esc(note)}</span></label>`;
}

// The settings page. It never refreshes by itself, so your choices aren't wiped while you pick them.
export function renderSettings(s, key, { connected = new Set(), notice = null } = {}) {
  const k = esc(key);
  const channels = s.channels || [];
  const saved = Object.fromEntries((s.apps || []).map((a) => [a.channel, a]));
  const { order, notYet } = appsInOrder();
  const ready = order.filter((id) => connected.has(id));
  const waiting = order.filter((id) => !connected.has(id));
  const appRows = ready.map((id) => {
    const app = APPS[id];
    const mine = saved[id] || {};
    return `<div class="app">
<span class="who"><b>${esc(app.name)}</b><small>${esc(app.help)}</small></span>
<label class="switch" aria-label="Send to ${esc(app.name)}"><input type="checkbox" name="app_${id}_on" value="yes"${mine.on !== false && mine.target ? " checked" : ""}><i class="track" aria-hidden="true"></i></label>
<span class="addr"><input type="text" name="app_${id}_to" value="${esc(mine.target || "")}" placeholder="${esc(app.example)}" autocomplete="off" aria-label="Your ${esc(app.name)} address"><button class="test" type="submit" formaction="/plugins/assistance/test-app?key=${k}&amp;app=${id}">Send test</button></span>
</div>`;
  }).join("");
  const reach = `${ready.length ? `<div class="group">Your OpenClaw chat apps</div><div>${appRows}</div>` : `<p class="off-list">No chat apps are connected to your OpenClaw yet. Connect one, then come back: <code>openclaw channels login --channel whatsapp</code> or <code>openclaw channels add</code></p>`}
${waiting.length ? `<p class="off-list">Also available after you connect them in OpenClaw: ${waiting.map((id) => esc(APPS[id].name)).join(", ")}.</p>` : ""}
${notYet.length ? `<p class="off-list">${esc(notYet.join(" and "))} work with OpenClaw for chatting, but can't receive Assistance alerts yet. Email works everywhere.</p>` : ""}
<div class="group">Assistance's own</div>
<div>${DIRECT.map(([id, name, note]) => `<label class="toggle"><span><b>${name}</b><small>${note}</small></span><input type="checkbox" name="channels" value="${id}"${channels.includes(id) ? " checked" : ""}><i class="track" aria-hidden="true"></i></label>`).join("")}</div>`;
  const body = `
${notice ? `<div class="notice ${notice.ok ? "ok" : "bad"}" role="status">${esc(notice.text)}</div>` : ""}
<div class="settings-head">
<div><h1>Settings</h1><div class="sub">Choose how Assistance watches your agent and how it reaches you.</div></div>
<a class="back" href="/plugins/assistance?key=${k}">Back to overview</a>
</div>
<form method="post" action="/plugins/assistance/settings?key=${k}" class="settings-wrap">

<section class="set" aria-labelledby="mode-title">
<div class="set-head"><h2 id="mode-title">Alerts</h2><p>How easily Assistance sends you an alert.</p></div>
<div class="opts" role="radiogroup" aria-labelledby="mode-title">${MODES.map((m) => option("mode", m, s.mode === m[0])).join("")}</div>
</section>

<section class="set" id="ask" aria-labelledby="ask-title">
<div class="set-head"><h2 id="ask-title">Ask me first</h2><p>Which actions pause and wait for your permission in OpenClaw.</p></div>
<div class="opts" role="radiogroup" aria-labelledby="ask-title">${ASK_LEVELS.map((a) => option("askLevel", a, s.askLevel === a[0], a[0] === "off")).join("")}</div>
<label class="confirm"><input type="checkbox" name="confirmOff" value="yes"><span>Required for "Never ask": I understand my agent will take risky actions without asking me.</span></label>
</section>

<section class="set" id="reach" aria-labelledby="reach-title">
<div class="set-head"><h2 id="reach-title">Where to reach you</h2><p>Alerts, permission requests, and reports go to every place switched on here. Keep at least one on.</p></div>
${reach}
</section>

<section class="set" aria-labelledby="wait-title">
<div class="set-head"><h2 id="wait-title">Response time</h2><p>How long your agent waits for your reply when it asks permission. No reply in time means the request is declined.</p></div>
<label class="minutes"><input type="number" name="approvalTimeoutMinutes" min="1" max="60" step="1" value="${esc(s.approvalTimeoutMinutes)}" required aria-labelledby="wait-title"><span>minutes, from 1 to 60</span></label>
</section>

<div class="save-row">
<p>Every change sends you an alert, so you always know.</p>
<button class="save" type="submit">Save settings</button>
</div>
<p class="terminal">You can also change settings from a terminal: <code>openclaw config set plugins.entries.assistance.config.&lt;name&gt; &lt;value&gt;</code></p>
</form>`;
  return pageShell({ key, active: "settings", title: "Assistance settings", body, css: EXTRA_CSS });
}