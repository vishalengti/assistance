import { fontFaceCss } from "./fonts.js";
import { reachNames } from "./channels.js";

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
  return `${when.toLocaleDateString([], { month: "short", day: "numeric" })}, ${time}`;
};

// "2 minutes ago", for the status pill at the top.
const ago = (iso) => {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  const minutes = Math.round((Date.now() - t) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  return clock(iso);
};

// "Today, 8:00 AM", "Yesterday, 8:00 AM", or "Sep 28, 8:00 AM".
export const dayAndTime = (iso) => {
  const when = new Date(iso);
  const time = when.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const today = new Date();
  const yesterday = new Date(today.getTime() - 86400000);
  if (when.toDateString() === today.toDateString()) return `Today, ${time}`;
  if (when.toDateString() === yesterday.toDateString()) return `Yesterday, ${time}`;
  return `${when.toLocaleDateString([], { month: "short", day: "numeric" })}, ${time}`;
};

// When the next morning report arrives.
const nextReport = () => (new Date().getHours() < 8 ? "today at 8:00 AM" : "tomorrow at 8:00 AM");

const capital = (text) => String(text || "").charAt(0).toUpperCase() + String(text || "").slice(1);
// "WhatsApp, Telegram and email": everywhere Assistance currently reaches you.
const reachText = (s) => {
  const names = reachNames(s);
  if (names.length === 0) return "nowhere yet";
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
};

const SERIF = "'Instrument Serif', Georgia, 'Times New Roman', serif";
const SANS = "'Hanken Grotesk', 'Segoe UI', system-ui, sans-serif";
const MONO = "'Cascadia Code', Consolas, ui-monospace, monospace";

// Small line icons, drawn in the text color.
const icon = (paths, size = 18, width = 1.8) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const ICONS = {
  home: icon('<path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"></path>'),
  list: icon('<path d="M8 6h12M8 12h12M8 18h12"></path><circle cx="4" cy="6" r="1"></circle><circle cx="4" cy="12" r="1"></circle><circle cx="4" cy="18" r="1"></circle>'),
  file: icon('<path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"></path><path d="M14 3v5h5M9 13h7M9 17h5"></path>'),
  gear: icon('<circle cx="12" cy="12" r="3"></circle><path d="M12 2.5v3M12 18.5v3M4.2 6.2l2.1 2.1M17.7 15.7l2.1 2.1M2.5 12h3M18.5 12h3M4.2 17.8l2.1-2.1M17.7 8.3l2.1-2.1"></path>'),
  lock: icon('<rect x="5" y="11" width="14" height="9" rx="2"></rect><path d="M8 11V8a4 4 0 0 1 8 0v3"></path>', 14, 2),
  blocked: icon('<circle cx="12" cy="12" r="8"></circle><path d="M6.5 17.5l11-11"></path>', 18, 2),
  alert: icon('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"></path><path d="M10 20.5a2 2 0 0 0 4 0"></path>', 18, 2),
  done: icon('<path d="M6 12.5l4 4 8-9"></path>', 18, 2.2),
  you: icon('<circle cx="12" cy="8" r="3.5"></circle><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"></path>', 18, 2),
  failed: icon('<circle cx="12" cy="12" r="8"></circle><path d="M12 8v5M12 16h.01"></path>', 18, 2),
  moon: icon('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"></path>', 12, 2),
};
const LOGO = `<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect width="34" height="34" rx="10" fill="#16191D"></rect><path d="M17 8.5l7 2.8v5.2c0 4.4-2.9 8.1-7 9.4-4.1-1.3-7-5-7-9.4v-5.2z" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linejoin="round"></path><path d="M13.8 17.2l2.3 2.3 4.3-4.6" fill="none" stroke="#FFB547" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>`;
const PAUSE_ICON = `<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><rect x="2" y="1.5" width="3.5" height="11" rx="1" fill="#FFFFFF"></rect><rect x="8.5" y="1.5" width="3.5" height="11" rx="1" fill="#FFFFFF"></rect></svg>`;
const PLAY_ICON = `<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.8l9 5.2-9 5.2z" fill="#FFFFFF"></path></svg>`;

const STATUS = {
  done: { icon: ICONS.done, bg: "#E8F1FB", color: "#1F5FA8" },
  blocked: { icon: ICONS.blocked, bg: "#FCEBE6", color: "#C23A1F" },
  alert: { icon: ICONS.alert, bg: "#FFF3DC", color: "#9A6200" },
  failed: { icon: ICONS.failed, bg: "#EEF0F3", color: "#4A515C" },
  you: { icon: ICONS.you, bg: "#EEF0F3", color: "#4A515C" },
};

const FILTERS = [
  ["all", "All"],
  ["blocked", "Blocked"],
  ["alert", "Alerts"],
  ["background", "While you were away"],
];

const SHORT = 8; // timeline rows on the overview; "See the full timeline" shows the rest

// Shared by every Assistance page.
export const CSS = `${fontFaceCss()}
*{box-sizing:border-box}
body{margin:0;background:#EEF0F2;color:#16191D;font-family:${SANS}}
main{max-width:1440px;margin:0 auto;padding:36px 48px 48px;display:flex;flex-direction:column;gap:28px}
header{display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:wrap}
h1{margin:0;font-family:${SERIF};font-weight:400;font-size:44px;line-height:1;color:#16191D}
h2{margin:0;font-family:${SERIF};font-weight:400;font-size:28px;line-height:1.1}
.sub{font-size:14px;color:#5A6270;margin-top:6px}
a{color:#1F5FA8;text-decoration:none}a:hover{color:#123E70;text-decoration:underline}
.link{color:#1F5FA8;font-weight:600}
button{font:inherit;cursor:pointer}
button:focus-visible,a:focus-visible{outline:2px solid #1F5FA8;outline-offset:3px}
form{margin:0}
footer{padding-top:16px;border-top:1px solid rgba(22,25,29,.1);font-size:13px;line-height:1.5;color:#5A6270;display:flex;flex-direction:column;gap:4px}
.shell{display:flex;min-height:100vh}
.side{width:248px;flex-shrink:0;padding:32px 20px;border-right:1px solid rgba(22,25,29,.08);display:flex;flex-direction:column;gap:36px}
.brand{display:flex;align-items:center;gap:12px;padding:0 12px;font-family:${SERIF};font-size:27px;line-height:1}
.nav{display:flex;flex-direction:column;gap:4px}
.nav a{display:flex;align-items:center;gap:12px;height:44px;padding:0 12px;border-radius:12px;color:#4A515C;font-size:15px;font-weight:500;text-decoration:none}
.nav a:hover{background:rgba(255,255,255,.6);color:#16191D}
.nav a[aria-current]{background:#fff;color:#16191D;font-weight:600;box-shadow:0 1px 2px rgba(22,25,29,.06)}
.foot{margin-top:auto;padding:16px 12px 0;border-top:1px solid rgba(22,25,29,.08);display:flex;flex-direction:column;gap:6px;font-size:13px;color:#5A6270}
.foot span{display:flex;align-items:center;gap:8px}
.shell main{flex:1 1 0;min-width:0;margin:0}
.actions{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.state{display:flex;align-items:center;gap:10px;height:48px;padding:0 18px;border-radius:24px;background:#fff;box-shadow:0 1px 2px rgba(22,25,29,.06)}
.state i{width:9px;height:9px;border-radius:5px;flex-shrink:0}
.state span{display:flex;flex-direction:column;gap:1px}
.state b{font-size:14.5px;font-weight:600}.state small{font-size:12.5px;color:#5A6270}
.pill{height:48px;padding:0 22px;border-radius:24px;font-size:15px;font-weight:600;display:flex;align-items:center;gap:10px}
.ghost{border:1.5px solid rgba(22,25,29,.18);background:transparent;color:#16191D}
.dark{border:0;background:#16191D;color:#fff}
.blue{border:0;background:#2F7FD1;color:#fff}
.banner{background:#16191D;color:#fff;border-radius:20px;padding:18px 24px;display:flex;align-items:center;gap:14px;font-size:15.5px}
.banner i{width:10px;height:10px;border-radius:5px;background:#FF8A73;flex-shrink:0}
.calm{background:#fff;border-radius:24px;padding:22px 28px;display:flex;flex-direction:column;gap:6px;box-shadow:0 1px 2px rgba(22,25,29,.05)}
.calm small{font-size:12.5px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#5A6270}
.calm b{font-size:17px;font-weight:600}.calm span{font-size:14.5px;line-height:1.5;color:#5A6270;max-width:720px}
.wait{background:#16191D;color:#fff;border-radius:28px;padding:28px 32px;display:flex;gap:40px;flex-wrap:wrap}
.wait-main{flex:1 1 420px;min-width:0;display:flex;flex-direction:column;gap:14px}
.wait-top{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.wait-top small{font-size:13px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#9EA3AC}
.risk{display:flex;align-items:center;gap:7px;height:26px;padding:0 11px;border-radius:13px;font-size:13px;font-weight:600}
.risk i{width:7px;height:7px;border-radius:4px}
.wait h2{font-size:36px;line-height:1.08;color:#fff}
.wait code{background:#22252B;border-radius:12px;padding:12px 16px;font-family:${MONO};font-size:13.5px;color:#E6E8EC;word-break:break-all}
.wait-note{font-size:14px;color:#A9AEB7}
.wait-more{font-size:13.5px;color:#C9CDD4;padding-top:4px;border-top:1px solid #2A2D33}
.wait-side{flex:0 1 300px;display:flex;flex-direction:column;justify-content:space-between;gap:18px}
.clock{display:flex;align-items:center;justify-content:flex-end;gap:10px;font-size:15px;font-weight:600;font-variant-numeric:tabular-nums}
.wait-actions{display:flex;flex-direction:column;gap:10px}
.wait-actions form,.wait-actions .pill{width:100%}
.wait-actions .pill{justify-content:center;text-decoration:none}
.light-pill{background:#fff;color:#16191D;border:0}.light-pill:hover{color:#16191D;text-decoration:none}
.outline-pill{background:transparent;color:#fff;border:1.5px solid #fff}
.wait-actions span{font-size:12.5px;line-height:1.45;color:#9EA3AC;text-align:center}
@keyframes drain{from{stroke-dashoffset:0}to{stroke-dashoffset:56.55}}
@media(prefers-reduced-motion:no-preference){.drain{animation-name:drain;animation-timing-function:linear;animation-fill-mode:forwards}}
.today{display:flex;flex-direction:column;gap:14px}
.cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
.card{background:#fff;border-radius:20px;padding:20px 22px;display:flex;flex-direction:column;gap:10px;box-shadow:0 1px 2px rgba(22,25,29,.05)}
.card .label{font-size:14px;color:#4A515C}
.card .num{font-family:${SERIF};font-size:52px;line-height:1;font-variant-numeric:lining-nums}
.card .num small{font-family:${SANS};font-size:15px;color:#5A6270;margin-left:6px}
.bar{height:6px;border-radius:3px;background:#E4E7EB;overflow:hidden}.bar i{display:block;height:100%;border-radius:3px;background:#2F7FD1}
.bar.full i{background:#C23A1F}
.link-card{color:inherit;text-decoration:none}.link-card:hover{text-decoration:none;box-shadow:0 0 0 1.5px #1F5FA8}
.cols{display:flex;gap:28px;align-items:flex-start}
.panel{background:#fff;border-radius:24px;box-shadow:0 1px 2px rgba(22,25,29,.05)}
.timeline{flex:1.7 1 0;min-width:0;padding:24px 28px 12px;display:flex;flex-direction:column}
.side-panels{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:20px}
.side-panels .panel{padding:22px 24px 10px;display:flex;flex-direction:column}
.side-panels h2{font-size:26px;margin-bottom:12px}
.top{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding-bottom:14px}
.seg{display:flex;gap:4px;padding:4px;border-radius:22px;background:#F1F3F5;flex-wrap:wrap}
.seg a{height:36px;padding:0 14px;display:flex;align-items:center;border-radius:18px;color:#4A515C;font-size:13.5px;font-weight:500;text-decoration:none}
.seg a[aria-current]{background:#fff;color:#16191D;font-weight:600;box-shadow:0 1px 2px rgba(22,25,29,.08)}
.event{display:flex;gap:16px;padding:16px 0;border-top:1px solid #EDEFF2}
.dotted{width:36px;height:36px;border-radius:18px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.what{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:5px}
.what b{font-size:15.5px;font-weight:600;line-height:1.35}
.what code{font-family:${MONO};font-size:12.5px;color:#5A6270;word-break:break-all}
.away{align-self:flex-start;display:flex;align-items:center;gap:6px;height:24px;padding:0 10px;border-radius:12px;background:#EEF0F3;color:#3A4049;font-size:12.5px;font-weight:500}
.when{font-size:13.5px;color:#5A6270;font-variant-numeric:tabular-nums;flex-shrink:0}
.more{align-self:center;height:44px;display:flex;align-items:center;font-size:14.5px;font-weight:600}
.item{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid #EDEFF2}
.item>span:first-child{display:flex;flex-direction:column;gap:3px;min-width:0}
.item b{font-size:14.5px;font-weight:600;word-break:break-word}.item small{font-size:13px;color:#5A6270}
.item .when{font-size:13px;align-self:flex-start}
.count{font-family:${SANS};font-size:13px;color:#5A6270}
.remove{height:36px;padding:0 14px;border-radius:18px;border:1.5px solid #E3B3A6;background:transparent;color:#B23519;font-size:13.5px;font-weight:600;flex-shrink:0}
.none{padding:14px 0;border-top:1px solid #EDEFF2;font-size:14px;color:#5A6270}
.facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 16px;padding-bottom:4px}
.facts span{display:flex;flex-direction:column;gap:3px}
.facts small{font-size:12.5px;color:#5A6270}.facts b{font-size:14.5px;font-weight:600}
.change{height:44px;display:flex;align-items:center;font-size:14.5px;font-weight:600}
.view{height:44px;display:flex;align-items:center;padding:0 4px;font-size:14px;font-weight:600;flex-shrink:0}
.next{margin:0;padding:12px 0 4px;border-top:1px solid #EDEFF2;font-size:13.5px;color:#5A6270}
.page-grid{display:flex;gap:28px;align-items:flex-start}
.page-main{flex:1.7 1 0;min-width:0;display:flex;flex-direction:column;gap:20px}
.page-side{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:20px}
.block{background:#fff;border-radius:24px;padding:24px 28px;box-shadow:0 1px 2px rgba(22,25,29,.05);display:flex;flex-direction:column;gap:14px}
.block h2{font-size:26px}
.block .hint{margin:0;font-size:14px;line-height:1.5;color:#5A6270}
.chips{display:flex;gap:8px;flex-wrap:wrap}
.chip{display:inline-flex;align-items:center;gap:7px;height:30px;padding:0 12px;border-radius:15px;background:#fff;box-shadow:0 1px 2px rgba(22,25,29,.06);font-size:13px;font-weight:600;color:#3A4049}
.chip i{width:7px;height:7px;border-radius:4px}
@media(max-width:1100px){.page-grid{flex-direction:column}.page-main,.page-side{width:100%}}
@media(max-width:1100px){.cols{flex-direction:column}.timeline,.side-panels{width:100%}.cards{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:860px){.shell{flex-direction:column}.side{width:auto;flex-direction:row;flex-wrap:wrap;align-items:center;gap:16px;padding:16px 20px;border-right:0;border-bottom:1px solid rgba(22,25,29,.08)}.nav{flex-direction:row;flex-wrap:wrap}.foot{display:none}main{padding:24px 18px}}
@media(max-width:560px){.cards{grid-template-columns:minmax(0,1fr)}.event{flex-wrap:wrap}}`;

function list(items, render, emptyText) {
  return items.length ? items.map(render).join("") : `<div class="none">${emptyText}</div>`;
}

// A button that is really a tiny form, so it works with no scripts at all.
function action(name, label, key, cls, item) {
  const extra = item ? `&item=${encodeURIComponent(item)}` : "";
  return `<form method="post" action="/plugins/assistance/${name}?key=${esc(key)}${esc(extra)}"><button class="${cls}" type="submit">${label}</button></form>`;
}

const ASK_NAMES = { high: "High risk only", medium: "Medium and high risk", off: "Off" };

// The black card for a request your agent is waiting on. Assistance can't answer it for you,
// on purpose: only OpenClaw's own approval screens can, so the card sends you there.
function waitingCard(list, key) {
  const w = list[0];
  const total = Math.max(1, Date.parse(w.expiresAt) - Date.parse(w.time));
  const elapsed = Math.min(total, Math.max(0, Date.now() - Date.parse(w.time)));
  const minutesLeft = Math.max(0, Math.ceil((total - elapsed) / 60000));
  const high = w.severity === "high";
  const color = high ? "#FF9F8A" : "#FFB547";
  const ring = 56.55; // the ring's length, for the countdown
  const more = list.slice(1);
  return `<section class="wait" aria-labelledby="waiting-title">
<div class="wait-main">
<div class="wait-top"><small id="waiting-title">Waiting for you</small><span class="risk" style="color:${color};background:${high ? "rgba(255,138,115,.14)" : "rgba(255,181,71,.14)"}"><i style="background:${color}"></i>${high ? "High risk" : "Medium risk"}</span></div>
<h2>${esc(w.title)}</h2>
${w.detail ? `<code>${esc(w.detail)}</code>` : ""}
<span class="wait-note">${esc(w.source)}. ${esc(w.history)}.</span>
${more.length ? `<span class="wait-more">${more.length} more waiting: ${more.map((m) => esc(m.title.replace(/^Your agent wants to /, ""))).join(", ")}</span>` : ""}
</div>
<div class="wait-side">
<div class="clock" title="Refused automatically at ${esc(clock(w.expiresAt))}"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="#33363D" stroke-width="2.6"></circle><circle class="drain" cx="12" cy="12" r="9" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="${ring}" stroke-dashoffset="${((elapsed / total) * ring).toFixed(2)}" transform="rotate(-90 12 12)" style="animation-duration:${Math.round(total / 1000)}s;animation-delay:-${Math.round(elapsed / 1000)}s"></circle></svg><span>${minutesLeft <= 1 ? "Less than a minute left" : `About ${minutesLeft} minutes left`}</span></div>
<div class="wait-actions">
<a class="pill light-pill" href="/" target="_blank" rel="noopener">Answer in OpenClaw</a>
${action("pause", "Pause agent", key, "pill outline-pill")}
<span>Assistance can't answer for you, on purpose. If time runs out, the answer is no.</span>
</div>
</div>
</section>`;
}

// How long Assistance's own checks take, measured, so nobody has to take it on trust.
function speedNote(speed) {
  const tail = "How fast your agent replies depends on the AI model you use in OpenClaw and on your computer.";
  if (!speed) return `Speed: Assistance adds only a few milliseconds to each action. ${tail}`;
  const ms = speed.perAction < 1 ? "under 1 ms" : `about ${speed.perAction.toFixed(speed.perAction < 10 ? 1 : 0)} ms`;
  return `Speed: Assistance adds ${ms} to each action, measured over the last ${speed.count} actions. ${tail}`;
}

// The frame every Assistance page shares: sidebar, then the page itself.
export function pageShell({ key, active, title, body, refresh, css = "" }) {
  const k = esc(key);
  const home = `/plugins/assistance?key=${k}`;
  const link = (id, href, iconHtml, label) =>
    `<a href="${href}"${active === id ? ' aria-current="page"' : ""}>${iconHtml}<span>${label}</span></a>`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${refresh ? `<meta http-equiv="refresh" content="${refresh}">` : ""}<title>${esc(title)}</title><style>${CSS}${css}</style></head>
<body><div class="shell">
<aside class="side">
<div class="brand">${LOGO}<span>Assistance</span></div>
<nav class="nav" aria-label="Main">
${link("overview", home, ICONS.home, "Overview")}
${link("timeline", `${home}&all=1#timeline`, ICONS.list, "Timeline")}
${link("reports", `${home}#reports`, ICONS.file, "Reports")}
${link("settings", `/plugins/assistance/settings?key=${k}`, ICONS.gear, "Settings")}
</nav>
<div class="foot"><span>${ICONS.lock}Private link, this computer only</span><span>Assistance 0.1.0</span></div>
</aside>
<main>
${body}
</main>
</div></body></html>`;
}

// Builds the whole dashboard page from the gathered data.
export function renderDashboard(d, key, filter = "all", showAll = false) {
  const s = d.settings;
  const k = esc(key);
  const home = `/plugins/assistance?key=${k}`;
  const pick = FILTERS.some(([id]) => id === filter) ? filter : "all";
  const [done, blocked, alerts, away] = d.ledger;

  const state = d.paused
    ? `<div class="state"><i style="background:#D9482B"></i><span><b>Agent paused</b><small>${d.pausedSince ? `Since ${esc(clock(d.pausedSince))}` : "Every action is blocked"}</small></span></div>`
    : `<div class="state"><i style="background:#2F7FD1;box-shadow:0 0 0 4px rgba(47,127,209,.16)"></i><span><b>Watching your agent</b><small>${d.lastActionTime ? `Last action ${esc(ago(d.lastActionTime))}` : "No actions yet"}</small></span></div>`;

  const pauseButton = d.paused
    ? action("resume", `${PLAY_ICON}<span>Resume agent</span>`, key, "pill blue")
    : action("pause", `${PAUSE_ICON}<span>Pause agent</span>`, key, "pill dark");

  const waiting = d.paused
    ? `<div class="banner" role="status"><i></i><span>Your agent is paused. Every action is blocked until you resume it.</span></div>`
    : d.waiting && d.waiting.length
      ? waitingCard(d.waiting, key)
      : `<section class="calm" aria-labelledby="waiting-title"><small id="waiting-title">Waiting for you</small><b>Nothing is waiting for you</b><span>When your agent wants to do something risky, it waits for your answer in OpenClaw, and Assistance alerts you on ${esc(reachText(s))}.</span></section>`;

  const filters = FILTERS.map(([id, label]) =>
    `<a href="${home}${id === "all" ? "" : `&filter=${id}`}#timeline"${id === pick ? ' aria-current="true"' : ""}>${label}</a>`).join("");

  const matching = d.timeline.filter((t) => pick === "all" || (pick === "background" ? t.background : t.status === pick));
  const rows = showAll ? matching : matching.slice(0, SHORT);
  const events = list(rows, (t) => {
    const st = STATUS[t.status] || STATUS.done;
    return `<div class="event"><span class="dotted" style="background:${st.bg};color:${st.color}">${st.icon}</span><div class="what"><b>${esc(t.text)}</b>${t.detail ? `<code${t.full && t.full !== t.detail ? ` title="${esc(t.full)}"` : ""}>${esc(t.detail)}</code>` : ""}${t.background ? `<span class="away">${ICONS.moon}While you were away</span>` : ""}</div><span class="when">${esc(clock(t.time))}</span></div>`;
  }, pick === "all" ? "Nothing yet. Actions appear here as your agent works." : "Nothing here yet.");
  const moreLink = !showAll && matching.length > SHORT
    ? `<a class="more" href="${home}${pick === "all" ? "" : `&filter=${pick}`}&all=1#timeline">See the full timeline</a>`
    : "";

  const decisions = list(d.decisions.slice(0, 5), (x) =>
    `<div class="item"><span><b>${esc(String(x.verdict).replace(/:$/, ""))}</b><small>${esc(capital(x.what))}</small></span><span class="when">${esc(clock(x.time))}</span></div>`,
    "No decisions yet.");

  const trusted = list(d.trusted, (t) =>
    `<div class="item"><span><b>${esc(t.label)}</b><small>${t.since ? `Since ${esc(clock(t.since))}` : "Date unknown"}</small></span>${action("untrust", "Remove", key, "remove", t.key)}</div>`,
    "Nothing always allowed. Assistance asks you every time.");

  const reports = list(d.reports || [], (r) =>
    `<div class="item"><span><b>${esc(dayAndTime(r.time))}</b><small>${r.trigger === "button" ? "Sent from the dashboard" : "Morning report"}${r.delivered && r.delivered.length ? "" : ", couldn't be delivered"}</small></span><a class="view" href="/plugins/assistance/reports?key=${k}&amp;id=${esc(r.id)}">View</a></div>`,
    "No reports saved yet.");

  const minutes = Number(s.approvalTimeoutMinutes);

  const body = `<header>
<div><h1>Overview</h1><div class="sub">${esc(new Date().toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" }))}</div></div>
<div class="actions">${state}${action("report", "Send report now", key, "pill ghost")}${pauseButton}</div>
</header>

${waiting}

<section class="today" aria-labelledby="today-title">
<h2 id="today-title">Today</h2>
<div class="cards">
<div class="card" title="${esc(done.note)}"><span class="label">Actions completed</span><span class="num">${esc(done.value)}</span></div>
<div class="card" title="${esc(blocked.note)}"><span class="label">Blocked by Assistance</span><span class="num" style="color:#C23A1F">${esc(blocked.value)}</span></div>
<div class="card" title="${esc(alerts.note)}"><span class="label">Alerts sent</span><span class="num">${esc(alerts.value)}</span></div>
<a class="card link-card" href="${home}&filter=background#timeline" title="${esc(away.note)}"><span class="label">While you were away</span><span class="num">${esc(away.value)}</span></a>
</div>
</section>

<div class="cols">
<section class="panel timeline" id="timeline" aria-labelledby="timeline-title">
<div class="top"><h2 id="timeline-title">Timeline</h2><nav class="seg" aria-label="Filter the timeline">${filters}</nav></div>
${events}
${moreLink}
</section>

<div class="side-panels">
<section class="panel" aria-labelledby="decisions-title"><h2 id="decisions-title">Your decisions</h2>${decisions}</section>

<section class="panel" aria-labelledby="trusted-title">
<div class="top" style="padding:0;align-items:baseline"><h2 id="trusted-title">Always allowed</h2><span class="count">${d.trusted.length} action${d.trusted.length === 1 ? "" : "s"}</span></div>
${trusted}
</section>

<section class="panel" id="reports" aria-labelledby="reports-title"><h2 id="reports-title">Daily reports</h2>
${reports}
<p class="next">Next report: ${esc(nextReport())}</p>
</section>

<section class="panel" style="padding-bottom:12px" aria-labelledby="settings-title"><h2 id="settings-title">Settings</h2>
<div class="facts">
<span><small>Alerts</small><b>${esc(capital(s.mode))}</b></span>
<span><small>Ask me first</small><b>${esc(ASK_NAMES[s.askLevel] || s.askLevel)}</b></span>
<span><small>Reach me on</small><b>${esc(capital(reachNames(s).join(", ") || "Nowhere yet"))}</b></span>
<span><small>Wait for my answer</small><b>${esc(minutes)} minute${minutes === 1 ? "" : "s"}</b></span>
</div>
<a class="change" href="/plugins/assistance/settings?key=${k}">Change settings</a>
</section>
</div>
</div>

<footer><span>${speedNote(d.speed)}</span><span>Your full log stays on this computer. Alerts and daily reports go only to the channels in your settings.</span></footer>`;

  return pageShell({
    key,
    active: showAll ? "timeline" : "overview",
    title: "Assistance",
    body,
    refresh: !d.paused && d.waiting && d.waiting.length ? 3 : 30,
  });
}