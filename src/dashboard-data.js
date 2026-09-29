import fs from "node:fs";
import { LOG_FILE, ALERTS_FILE, APPROVALS_FILE, USAGE_FILE } from "./config.js";
import { SETTINGS } from "./settings.js";
import { isPaused, loadTrusted } from "./approvals.js";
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

function statusOf(action) {
  if (action.ok !== false) return "done";
  return blockedReason(action) ? "blocked" : "failed";
}

function previewOf(action) {
  const p = action.params || {};
  return String(p.command || p.path || p.url || p.target || p.to || "").slice(0, 140);
}

// Gathers everything the dashboard shows. It only reads, never changes anything.
export function gatherDashboard() {
  const actions = readLines(LOG_FILE);
  const alerts = readLines(ALERTS_FILE);
  const today = fromLast24Hours(actions);
  const usage = readJson(USAGE_FILE);
  const pacificToday = new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });

  return {
    paused: isPaused(),
    today: {
      done: today.filter((a) => a.ok !== false && !isScript(a)).length,
      blocked: today.filter((a) => a.ok === false && blockedReason(a)).length,
      alerts: fromLast24Hours(alerts).length,
      usage: usage.day === pacificToday ? usage.providers || {} : {},
    },
    timeline: actions
      .filter((a) => !isScript(a))
      .slice(-25)
      .reverse()
      .map((a) => ({ time: a.time, text: describe(a), status: statusOf(a), background: isBackground(a), detail: previewOf(a) })),
    alerts: alerts.slice(-10).reverse(),
    decisions: readLines(APPROVALS_FILE).slice(-10).reverse(),
    trusted: loadTrusted(),
    settings: { ...SETTINGS },
  };
}