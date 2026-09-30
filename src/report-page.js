import { esc, CSS } from "./dashboard-page.js";
import { deliveryNote } from "./report.js";

const EXTRA_CSS = `
.report{background:#fff;border-radius:24px;padding:28px 32px;box-shadow:0 1px 2px rgba(22,25,29,.05);max-width:820px}
.report pre{margin:0;white-space:pre-wrap;word-break:break-word;font-family:inherit;font-size:15.5px;line-height:1.6;color:#16191D}
.meta{display:flex;gap:18px;flex-wrap:wrap;font-size:14px;color:#5A6270}`;

// One saved report on its own page.
export function renderReport(report, key) {
  const when = new Date(report.time);
  const title = when.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });
  const time = when.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Assistance report</title><style>${CSS}${EXTRA_CSS}</style></head>
<body><main>
<header><div><h1>Daily report</h1><div class="sub"><a class="link" href="/plugins/assistance?key=${esc(key)}#reports">Back to the dashboard</a></div></div></header>
<div class="meta"><span><b>${esc(title)}, ${esc(time)}</b></span><span>${report.trigger === "button" ? "Sent from the dashboard" : "Morning report"}</span><span>${esc(deliveryNote(report))}</span></div>
<section class="report" aria-label="Report"><pre>${esc(report.text)}</pre></section>
<footer><span>Assistance keeps your newest 90 reports on this computer.</span></footer>
</main></body></html>`;
}