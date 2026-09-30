import fs from "node:fs";
import { LOG_FILE, ALERTS_FILE, APPROVALS_FILE, USAGE_FILE, PAUSE_FILE } from "./config.js";
import { SETTINGS } from "./settings.js";
import { isPaused, loadTrusted } from "./approvals.js";
import { listWaiting } from "./waiting.js";
import { timingSummary } from "./timing.js";
import { listReports, deliveryNote } from "./report.js";
import { fromLast24Hours, describe, isScript, blockedReason, isBackground } from "./summarize.js";

// Reads a file with one record per line, skipping damaged lines.
function readLines(file) {
  if (!fs.existsSync(file)) return [];
  const items = [];
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    if (!line.trim()) continue;
    try {
      items.push(JSON.parse(line));
    } catch {
      // a half-written line, skip it
    }
  }
  return items;
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return {};
  }
}

const capital = (text) => String(text || "").charAt(0).toUpperCase() + String(text || "").slice(1);

const BLOCK_WORDS = {
  denied: "You denied it.",
  unanswered: "Refused, no answer in time.",
  noone: "Refused, because nobody was there to approve.",
  paused: "Blocked while your agent was paused.",
};

function statusOf(action) {
  if (action.ok !== false) return "done";
  return blockedReason(action) ? "blocked" : "failed";
}

// Your agent's own workspace, where routine work happens. Its long path, like
// C:\Users\you\.openclaw\workspace, becomes just "workspace" everywhere on the page.
const WORKSPACE_PATH = /(?:[A-Za-z]:)?[^\s"'`<>|]*[\\/]\.openclaw[\\/]workspace(?=[\\/]|$|[\s"'`])/gi;
const shortenWorkspace = (text) => text.replace(WORKSPACE_PATH, "workspace");

// The exact thing an action touched, shortened for reading. The full version shows on hover.
// Paths outside the workspace always stay in full, because those are the ones worth noticing.
function detailsOf(action) {
  const p = action.params || {};
  // Some agents write Windows paths with doubled backslashes. Show them the normal way.
  const full = String(p.command || p.path || p.url || p.target || p.to || "").replace(/\\\\/g, "\\").slice(0, 300);
  if (!full) return { detail: "", full };
  if (p.url && !p.command) {
    try {
      return { detail: new URL(full).hostname, full };
    } catch {
      return { detail: full.slice(0, 60), full };
    }
  }
  const short = shortenWorkspace(full);
  if (p.path && !p.command && short === "workspace") return { detail: "Your agent's workspace", full };
  const limit = action.ok === false ? 140 : 70;
  return { detail: short.length > limit ? `${short.slice(0, limit - 3)}...` : short, full };
}

// One short, plain line for an alert or for something you did yourself.
function alertSentence(x) {
  const message = String(x.message || "");
  if (x.kind === "control") {
    if (message.startsWith("was paused")) return "You paused your agent";
    if (message.startsWith("was resumed")) return "You resumed your agent";
    if (message.startsWith("had its Assistance settings changed")) return "You changed Assistance's settings";
    if (message.startsWith("must ask first again")) return "You removed an always-allowed action";
  }
  if (x.kind === "approval") {
    const wants = message.match(/^wants to (.+?) and is waiting/);
    if (wants) return `Your agent asked for your OK to ${wants[1]}`;
  }
  return `Your agent ${message}`;
}

// One plain-English line for an action.
function sentenceOf(action) {
  const what = capital(describe(action));
  const status = statusOf(action);
  if (status === "blocked") return `${what}. ${BLOCK_WORDS[blockedReason(action)]}`;
  if (status === "failed") return `${what}. It didn't work.`;
  return what;
}

// "1 denied by you, 2 while paused", or a calm line when nothing was blocked.
function blockedNote(blocked) {
  if (blocked.length === 0) return "Nothing needed stopping";
  const counts = {};
  for (const a of blocked) counts[blockedReason(a)] = (counts[blockedReason(a)] || 0) + 1;
  const words = {
    denied: "denied by you",
    unanswered: "with no answer in time",
    noone: "with nobody there to approve",
    paused: "while paused",
  };
  return Object.entries(counts).map(([why, n]) => `${n} ${words[why]}`).join(", ");
}

// "You denied something similar 10 minutes ago", from your past answers to the same kind of request.
function historyOf(wants, decisions) {
  const last = [...decisions].reverse().find((d) => d.wants === wants);
  if (!last) return "First time it has asked for this";
  const minutes = Math.max(1, Math.round((Date.now() - Date.parse(last.time)) / 60000));
  const when = minutes < 60 ? `${minutes} minute${minutes === 1 ? "" : "s"} ago`
    : minutes < 1440 ? `${Math.round(minutes / 60)} hour${Math.round(minutes / 60) === 1 ? "" : "s"} ago`
    : `on ${new Date(last.time).toLocaleDateString([], { month: "short", day: "numeric" })}`;
  const verb = last.decision === "deny" ? "denied" : /^allow/.test(last.decision) ? "allowed" : "didn't answer";
  return `You ${verb} something similar ${when}`;
}

const VERDICTS = {
  "allow-once": "Allowed once:",
  "allow-always": "Always allowed:",
  deny: "Denied:",
  timeout: "Refused, no answer:",
  cancelled: "Refused, nobody could approve:",
};

// Gathers everything the dashboard shows. It only reads, never changes anything.
export function gatherDashboard() {
  const actions = readLines(LOG_FILE).filter((a) => !isScript(a));
  const alerts = readLines(ALERTS_FILE);
  const approvals = readLines(APPROVALS_FILE);
  const today = fromLast24Hours(actions);
  const usageFile = readJson(USAGE_FILE);
  const pacificToday = new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
  const usage = usageFile.day === pacificToday ? usageFile.providers || {} : {};
  const blockedToday = today.filter((a) => a.ok === false && blockedReason(a));
  const channels = (SETTINGS.channels || []).map((c) => (c === "telegram" ? "Telegram" : c));

  const actionRows = actions.slice(-40).map((a) => ({
    time: a.time,
    status: statusOf(a),
    text: sentenceOf(a),
    ...detailsOf(a),
    background: isBackground(a),
  }));
  // Alerts about your agent, plus quieter notes of what you changed yourself
  // (pausing, resuming, settings), so your own clicks never look like a warning.
  const alertRows = alerts.slice(-20).map((x) => {
    const full = String(x.details || "").replace(/\\\\/g, "\\");
    return {
      time: x.time,
      status: x.kind === "control" ? "you" : "alert",
      text: alertSentence(x),
      detail: shortenWorkspace(full).slice(0, 140),
      full,
      background: false,
    };
  });

  let pausedSince = null;
  try {
    pausedSince = fs.readFileSync(PAUSE_FILE, "utf8").trim() || null;
  } catch {
    // not paused
  }

  return {
    paused: isPaused(),
    pausedSince,
    lastActionTime: actions.length ? actions[actions.length - 1].time : null,
    today: {
      done: today.filter((a) => a.ok !== false).length,
      blocked: blockedToday.length,
      alerts: fromLast24Hours(alerts).length,
      usage,
    },
    ledger: [
      { value: String(today.filter((a) => a.ok !== false).length), label: "Actions completed", note: "Things your agent finished today" },
      { value: String(blockedToday.length), label: "Blocked by Assistance", note: blockedNote(blockedToday) },
      { value: String(fromLast24Hours(alerts).length), label: "Alerts sent", note: channels.length ? `To ${channels.join(" and ")}` : "No channels chosen" },
      { value: String(today.filter(isBackground).length), label: "While you were away", note: "Actions from background runs, like heartbeats and scheduled tasks" },
    ],
    timeline: [...actionRows, ...alertRows]
      .sort((x, y) => Date.parse(y.time) - Date.parse(x.time))
      .slice(0, 40),
    waiting: listWaiting().map((w) => ({
      ...w,
      title: `Your agent wants to ${w.wants}`,
      detail: shortenWorkspace(String(w.details || "").replace(/\\\\/g, "\\")),
      source: w.background ? "Background run, not something you asked for" : "Asked from your chat",
      history: historyOf(w.wants, approvals),
    })),
    decisions: approvals.slice(-8).reverse().map((d) => ({
      time: d.time,
      verdict: VERDICTS[d.decision] || d.decision,
      what: d.wants,
    })),
    alerts: alerts.slice(-10).reverse(),
    trusted: loadTrusted(),
    settings: { ...SETTINGS },
    speed: timingSummary(),
    reports: listReports(5).map((r) => ({ ...r, note: deliveryNote(r) })),
  };
}