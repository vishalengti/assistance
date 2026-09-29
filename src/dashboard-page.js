// Turns any text into safe display text, so nothing your agent wrote can run as code.
export const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Shows just the time for today, and the date plus the time for anything older.
const clock = (iso) => {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  const when = new Date(t);
  const time = when.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  if (when.toDateString() === new Date().toDateString()) return time;
  return `${when.toLocaleDateString([], { day: "numeric", month: "short" })}, ${time}`;
};

const capital = (text) => {
  const s = String(text || "");
  return s.charAt(0).toUpperCase() + s.slice(1);
};

const STATUS = {
  done: { label: "Done", color: "#3D8BD9" },
  blocked: { label: "Blocked", color: "#E0533D" },
  failed: { label: "Failed", color: "#8A929E" },
};

const DECISIONS = {
  "allow-once": "Allowed once",
  "allow-always": "Always allowed",
  deny: "Denied",
  timeout: "Refused, no answer in time",
  cancelled: "Refused, nobody could approve",
};

export const CSS = `*{box-sizing:border-box}body{margin:0;background:#E9ECEF;color:#1B1F24;font-family:"Segoe UI",system-ui,sans-serif}
main{max-width:1100px;margin:0 auto;padding:32px 24px 48px}
header{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}
h1{font-family:Georgia,"Times New Roman",serif;font-weight:400;font-size:40px;margin:0}
h2{font-family:Georgia,"Times New Roman",serif;font-weight:400;font-size:26px;margin:0 0 10px}
.sub{color:#5A6270;font-size:14px;margin-top:4px}
.status{display:flex;align-items:center;gap:8px;font-weight:600}
.dot{width:10px;height:10px;border-radius:5px;display:inline-block}
.paused{background:#000;color:#fff;border-radius:14px;padding:14px 18px;margin-top:20px}
.grid{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:40px;margin-top:32px}
@media(max-width:800px){.grid{grid-template-columns:minmax(0,1fr)}}
section{margin-bottom:32px}ul{list-style:none;margin:0;padding:0}
.row{display:grid;grid-template-columns:110px 100px minmax(0,1fr);gap:12px;padding:12px 0;border-top:1px solid #D3D8DE;font-size:15px}
.time{color:#5A6270;font-variant-numeric:tabular-nums}
.tag{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600}
.tag i{width:8px;height:8px;border-radius:4px;display:inline-block}
.what small{display:block;color:#5A6270;font-size:12.5px;margin-top:4px;word-break:break-all;font-family:Consolas,monospace}
.what em{display:inline-block;margin-top:6px;font-style:normal;font-size:12px;background:#DCE0E5;color:#3A3F47;border-radius:10px;padding:2px 8px}
.stat{display:flex;gap:14px;align-items:baseline;padding:12px 0;border-top:1px solid #D3D8DE}
.stat b{font-family:Georgia,serif;font-weight:400;font-size:36px;min-width:52px}
.item{padding:10px 0;border-top:1px solid #D3D8DE;font-size:14.5px}
.item span{display:block;color:#5A6270;font-size:13px;margin-top:2px}
.empty{padding:12px 0;border-top:1px solid #D3D8DE;color:#5A6270}
.controls{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.controls form{margin:0}
button{font:inherit;font-weight:600;border:0;border-radius:20px;padding:9px 18px;cursor:pointer}
.pause{background:#1B1F24;color:#fff}
.resume{background:#3D8BD9;color:#fff}
.report{background:transparent;color:#1B1F24;border:1px solid #1B1F24}
.trusted{display:flex;justify-content:space-between;align-items:center;gap:12px}
.trusted form{margin:0;flex:none}
.untrust{background:transparent;color:#E0533D;border:1px solid #E0533D;padding:5px 12px;font-size:13px}
.link{color:#1B1F24;font-weight:600}
footer{margin-top:24px;padding-top:16px;border-top:1px solid #D3D8DE;color:#5A6270;font-size:13px}`;

function list(items, render, emptyText) {
  return items.length ? items.map(render).join("") : `<li class="empty">${emptyText}</li>`;
}

// One button, as a tiny form. No scripts needed.
function button(name, label, key, item) {
  const extra = item ? `&item=${encodeURIComponent(item)}` : "";
  return `<form method="post" action="/plugins/assistance/${name}?key=${esc(key)}${esc(extra)}"><button class="${name}" type="submit">${label}</button></form>`;
}

// Builds the whole dashboard page from the gathered data.
export function renderDashboard(d, key) {
  const s = d.settings;
  const limits = s.dailyAiRequestLimits || {};

  const timeline = list(d.timeline, (a) => {
    const st = STATUS[a.status] || STATUS.done;
    return `<li class="row"><span class="time">${esc(clock(a.time))}</span><span class="tag"><i style="background:${st.color}"></i>${st.label}</span><span class="what">${esc(capital(a.text))}${a.detail ? `<small>${esc(a.detail)}</small>` : ""}${a.background ? "<em>While you were away</em>" : ""}</span></li>`;
  }, "Nothing yet. Actions appear here as your agent works.");

  const usage = list(Object.entries(d.today.usage), ([provider, u]) =>
    `<li class="item">${esc(provider)}: ${Number(u.ok) || 0} completed${limits[provider] ? ` of ${Number(limits[provider])}` : ""}<span>${Number(u.failed) || 0} failed</span></li>`,
    "No AI requests counted yet today.");

  const decisions = list(d.decisions, (x) =>
    `<li class="item">${esc(DECISIONS[x.decision] || x.decision)}: ${esc(x.wants)}<span>${esc(clock(x.time))}</span></li>`,
    "No decisions yet.");

  const trusted = list(d.trusted, (t) =>
    `<li class="item trusted"><div>${esc(t.label)}<span>${t.since ? "Trusted since " + esc(new Date(t.since).toLocaleString()) : "Date unknown"}</span></div>${button("untrust", "Remove", key, t.key)}</li>`,
    "Nothing trusted yet.");

  const alerts = list(d.alerts, (x) =>
    `<li class="item">Your agent ${esc(x.message)}<span>${esc(clock(x.time))}, ${esc(x.severity)}</span></li>`,
    "No alerts yet.");

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="refresh" content="30"><title>Assistance</title><style>${CSS}</style></head>
<body><main>
<header><div><h1>Assistance</h1><div class="sub">The safety layer for your OpenClaw agent</div></div>
<div class="controls"><div class="status"><span class="dot" style="background:${d.paused ? "#E0533D" : "#3D8BD9"}"></span>${d.paused ? "Agent paused" : "Watching your agent"}</div>
${button("report", "Send report now", key)}
${d.paused ? button("resume", "Resume agent", key) : button("pause", "Pause agent", key)}</div></header>
${d.paused ? '<div class="paused">Your agent is paused. Every action is blocked until you resume it.</div>' : ""}
<div class="grid">
<div><section><h2>Timeline</h2><ul>${timeline}</ul></section></div>
<div>
<section><h2>Today</h2><ul>
<li class="stat"><b>${d.today.done}</b><div>Actions completed</div></li>
<li class="stat"><b>${d.today.blocked}</b><div>Blocked by Assistance</div></li>
<li class="stat"><b>${d.today.alerts}</b><div>Alerts sent</div></li>
</ul></section>
<section><h2>AI usage today</h2><ul>${usage}</ul></section>
<section><h2>Your decisions</h2><ul>${decisions}</ul></section>
<section><h2>Trusted actions</h2><ul>${trusted}</ul></section>
<section><h2>Recent alerts</h2><ul>${alerts}</ul></section>
<section><h2>Settings</h2><ul>
<li class="item">Alerts: ${esc(s.mode)}</li>
<li class="item">Ask first before: ${esc(s.askLevel)} risk actions</li>
<li class="item">Reach me on: ${esc((s.channels || []).join(", "))}</li>
<li class="item">Wait for my answer: ${esc(s.approvalTimeoutMinutes)} minutes</li>
<li class="item"><a class="link" href="/plugins/assistance/settings?key=${esc(key)}">Change settings</a></li>
</ul></section>
</div></div>
<footer>Your full log stays on this computer. Alerts and daily reports go only to the channels in your settings. This page refreshes every 30 seconds.</footer>
</main></body></html>`;
}