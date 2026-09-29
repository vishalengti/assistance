import fs from "node:fs";
import { LOG_FILE, APPROVALS_FILE } from "./config.js";
import { readActions } from "./logger.js";
import { fromLast24Hours, buildSummary } from "./summarize.js";
import { notify } from "./notify.js";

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

// Builds the report and sends it on your channels. Used by the 8 AM task and the dashboard button.
export async function sendReport() {
  const report = buildReport();
  await notify("Your agent's daily digest", report);
  return report;
}