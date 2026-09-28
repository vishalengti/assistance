import fs from "node:fs";
import { LOG_FILE, APPROVALS_FILE } from "../src/config.js";
import { readActions } from "../src/logger.js";
import { fromLast24Hours, buildSummary } from "../src/summarize.js";
import { notify } from "../src/notify.js";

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

const summary = buildSummary(fromLast24Hours(readActions()), fromLast24Hours(readApprovals()));
const footer = `\n\nYour full log never leaves this computer. It lives at ${LOG_FILE}`;

console.log(summary + footer);

try {
  await notify("Your agent's daily digest", summary + footer);
  console.log("\nDigest sent.");
} catch (err) {
  console.error("\nDigest failed:", err.message);
  process.exitCode = 1;
}