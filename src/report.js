import fs from "node:fs";
import path from "node:path";
import { DATA_DIR, LOG_FILE, APPROVALS_FILE } from "./config.js";
import { readActions } from "./logger.js";
import { fromLast24Hours, buildSummary } from "./summarize.js";
import { notify } from "./notify.js";
import { appName } from "./channels.js";

// Every report Assistance sends is also saved here, so you can read it again on the dashboard.
const REPORTS_DIR = path.join(DATA_DIR, "reports");
const KEEP_REPORTS = 90;
const REPORT_ID = /^\d{4}-\d{2}-\d{2}-\d{6}$/;

// Reads the approval decisions you made, skipping any damaged line.
function readApprovals() {
  if (!fs.existsSync(APPROVALS_FILE)) return [];
  const approvals = [];
  for (const line of fs.readFileSync(APPROVALS_FILE, "utf8").split("\n")) {
    if (!line.trim()) continue;
    try {
      approvals.push(JSON.parse(line));
    } catch {
      // a half-written line, ignore it
    }
  }
  return approvals;
}

// Builds the plain-English report of the last 24 hours.
export function buildReport() {
  const summary = buildSummary(fromLast24Hours(readActions()), fromLast24Hours(readApprovals()));
  return `${summary}\n\nYour full log never leaves this computer. It lives at ${LOG_FILE}`;
}

// A report's id is its date and time, like 2026-09-30-080000, which also sorts it by date.
function newId(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

// Saves a copy of a report, and keeps only the newest 90.
function saveReport(entry) {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  fs.writeFileSync(path.join(REPORTS_DIR, `${entry.id}.json`), JSON.stringify(entry, null, 2));
  const files = fs.readdirSync(REPORTS_DIR).filter((f) => f.endsWith(".json")).sort();
  for (const old of files.slice(0, Math.max(0, files.length - KEEP_REPORTS))) {
    fs.unlinkSync(path.join(REPORTS_DIR, old));
  }
}

// Builds the report, sends it on your channels, and saves a copy.
// "scheduled" is the 8 AM report; "button" is "Send report now" on the dashboard.
export async function sendReport(trigger = "scheduled") {
  const now = new Date();
  const text = buildReport();
  let delivered = [];
  let problem = null;
  try {
    delivered = await notify("Your agent's daily digest", text);
  } catch (err) {
    problem = err;
  }
  try {
    saveReport({ id: newId(now), time: now.toISOString(), trigger, delivered, text });
  } catch (err) {
    console.error("[assistance] could not save a copy of the report:", err?.message);
  }
  if (problem) throw problem;
  return text;
}

// Where a report went, in plain words.
export function deliveryNote(report) {
  const sent = report.delivered || [];
  if (sent.length === 0) return "Couldn't be delivered, but a copy is saved here";
  const names = [...new Set(sent.map(appName))];
  return `Sent to ${names.join(" and ")}`;
}

// The newest saved reports first, without their full text.
export function listReports(limit = 5) {
  let files = [];
  try {
    files = fs.readdirSync(REPORTS_DIR).filter((f) => REPORT_ID.test(f.replace(/\.json$/, ""))).sort().reverse();
  } catch {
    return [];
  }
  const list = [];
  for (const file of files.slice(0, limit)) {
    try {
      const { id, time, trigger, delivered } = JSON.parse(fs.readFileSync(path.join(REPORTS_DIR, file), "utf8"));
      list.push({ id, time, trigger, delivered: delivered || [] });
    } catch {
      // a damaged file, skip it
    }
  }
  return list;
}

// One saved report, by its id. Only real report ids are accepted, never a file path.
export function readReport(id) {
  if (!REPORT_ID.test(String(id || ""))) return null;
  try {
    return JSON.parse(fs.readFileSync(path.join(REPORTS_DIR, `${id}.json`), "utf8"));
  } catch {
    return null;
  }
}