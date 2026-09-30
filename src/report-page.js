import { esc, pageShell, dayAndTime } from "./dashboard-page.js";

const SERIF = "'Instrument Serif', Georgia, 'Times New Roman', serif";

const EXTRA_CSS = `
.doc-head{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;flex-wrap:wrap}
.eyebrow{font-size:12px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:#6B7280}
.doc-head h1{font-size:40px;margin-top:8px}
.doc-head .sub{margin-top:8px}
.back{font-size:14px;font-weight:600;color:#16191D;text-decoration:none;display:flex;align-items:center;gap:6px;height:40px}
.back:hover{text-decoration:underline;color:#16191D}
.doc-grid{display:flex;gap:28px;align-items:flex-start}
.doc{flex:1 1 0;min-width:0;max-width:780px;background:#fff;border-radius:20px;box-shadow:0 1px 2px rgba(22,25,29,.05),0 12px 32px -20px rgba(22,25,29,.18);overflow:hidden}
.stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-bottom:1px solid #EDEFF2}
.stat{padding:22px 28px;display:flex;flex-direction:column;gap:6px}
.stat+.stat{border-left:1px solid #EDEFF2}
.stat b{font-family:${SERIF};font-weight:400;font-size:40px;line-height:1}
.stat span{font-size:12.5px;color:#5A6270}
.sections{padding:8px 28px 12px}
.sec{padding:22px 0;border-top:1px solid #EDEFF2}
.sec:first-child{border-top:0}
.sec h3{margin:0 0 6px;font-family:${SERIF};font-weight:400;font-size:22px;line-height:1.2}
.sec p{margin:0;font-size:14.5px;line-height:1.6;color:#3A4049}
.rows{margin:12px 0 0;padding:0;list-style:none}
.rows li{display:flex;justify-content:space-between;gap:16px;padding:9px 0;border-top:1px dashed #E4E7EB;font-size:14px}
.rows li:first-child{border-top:0}
.rows li span{color:#3A4049}.rows li b{font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.doc-foot{padding:16px 28px;background:#F7F8F9;border-top:1px solid #EDEFF2;font-size:12.5px;color:#6B7280}
.warn{padding:12px 28px;background:#FCEBE6;border-bottom:1px solid #F4D6CD;font-size:13.5px;color:#7A2A17}
.recent{flex:0 0 260px;display:flex;flex-direction:column;gap:2px}
.recent h2{font-size:20px;margin-bottom:10px}
.recent a{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border-radius:12px;color:#16191D;text-decoration:none;font-size:14px}
.recent a:hover{background:rgba(255,255,255,.7);text-decoration:none}
.recent a[aria-current]{background:#fff;box-shadow:0 1px 2px rgba(22,25,29,.06)}
.recent small{font-size:12.5px;color:#6B7280}
.recent p{margin:12px 12px 0;font-size:12.5px;line-height:1.5;color:#6B7280}
@media(max-width:1000px){.doc-grid{flex-direction:column}.recent{flex:none;width:100%}}
@media(max-width:560px){.stats{grid-template-columns:minmax(0,1fr)}.stat+.stat{border-left:0;border-top:1px solid #EDEFF2}}`;

// Section titles, matched from the first sentence of each part of the report.
const TITLES = [
  [/completed/, "Completed"],
  [/^Behind the scenes/, "Behind the scenes"],
  [/^You approved/, "Your approvals"],
  [/^Assistance blocked/, "Blocked by Assistance"],
  [/background runs/, "While you were away"],
  [/failed for other reasons/, "Didn't work"],
  [/took no actions/, "A quiet day"],
];

const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

// Turns the report's plain text into titled sections with tidy rows.
function parseReport(text) {
  const parts = String(text || "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const footnote = parts.length && /^Your full log/.test(parts[parts.length - 1]) ? parts.pop() : "";
  const sections = parts.map((part) => {
    const [lead, ...rest] = part.split("\n");
    const title = (TITLES.find(([pattern]) => pattern.test(lead)) || [null, "Notes"])[1];
    const rows = rest.map((line) => line.trim()).filter(Boolean).map((line) => {
      const timed = line.match(/^(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AaPp]\.?\s?[Mm]\.?)?):\s+(.+)$/);
      if (timed) return [capital(timed[2]), timed[1]];
      const labelled = line.match(/^(.+?):\s*(.+)$/);
      if (labelled) return [capital(labelled[1]), labelled[2]];
      const counted = line.match(/^(\d+)\s+(.+)$/);
      if (counted) return [capital(counted[2]), counted[1]];
      return [line, ""];
    });
    return { title, lead: lead.replace(/:$/, "."), rows };
  });
  const number = (pattern) => {
    const m = String(text).match(pattern);
    return m ? m[1] : "0";
  };
  return {
    sections,
    footnote,
    stats: [
      [number(/completed (\d+) actions?/), "Actions completed"],
      [number(/Assistance blocked (\d+) actions?/), "Blocked by Assistance"],
      [number(/(\d+) actions? happened in background runs/), "While you were away"],
    ],
  };
}

// One saved report on its own page, laid out like a document, with recent reports beside it.
export function renderReport(report, key, others = []) {
  const k = esc(key);
  const when = new Date(report.time);
  const date = when.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });
  const time = when.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const { sections, stats } = parseReport(report.text);
  const undelivered = !(report.delivered || []).length;

  const sectionHtml = sections.map((s) => `<section class="sec"><h3>${esc(s.title)}</h3><p>${esc(s.lead)}</p>${s.rows.length ? `<ul class="rows">${s.rows.map(([label, value]) => `<li><span>${esc(label)}</span><b>${esc(value)}</b></li>`).join("")}</ul>` : ""}</section>`).join("");

  const recent = others.map((r) =>
    `<a href="/plugins/assistance/reports?key=${k}&amp;id=${esc(r.id)}"${r.id === report.id ? ' aria-current="page"' : ""}><span>${esc(dayAndTime(r.time))}</span></a>`).join("");

  const body = `
<div class="doc-head">
<div><div class="eyebrow">Daily report</div><h1>${esc(date)}</h1><div class="sub">The 24 hours before ${esc(time)}</div></div>
<a class="back" href="/plugins/assistance?key=${k}#reports">Back to overview</a>
</div>
<div class="doc-grid">
<article class="doc" aria-label="Report">
${undelivered ? '<div class="warn">This report couldn\'t be delivered to your channels, so it\'s only saved here.</div>' : ""}
<div class="stats">${stats.map(([value, label]) => `<div class="stat"><b>${esc(value)}</b><span>${esc(label)}</span></div>`).join("")}</div>
<div class="sections">${sectionHtml}</div>
<div class="doc-foot">Your full log stays on this computer. Only this summary was sent to your channels.</div>
</article>
<aside class="recent" aria-labelledby="recent-title">
<h2 id="recent-title">Recent reports</h2>
${recent || "<p>This is your only saved report so far.</p>"}
<p>Assistance keeps your newest 90 reports, on this computer only.</p>
</aside>
</div>`;
  return pageShell({ key, active: "reports", title: "Assistance report", body, css: EXTRA_CSS });
}