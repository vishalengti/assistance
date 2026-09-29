import path from "node:path";
import { DATA_DIR } from "../src/config.js";
import { assessAction } from "../src/approvals.js";

// Pretend actions, to check the ask-first decisions without involving your agent.
const samples = [
  { tool: "read", params: { path: "C:\\Users\\example\\notes.txt" } },
  { tool: "exec", params: { command: "Remove-Item C:\\temp\\old-report.txt" } },
  { tool: "exec", params: { command: "npm install some-package" } },
  { tool: "read", params: { path: path.join(DATA_DIR, "actions.jsonl") } },
  { tool: "cron", params: { action: "add", name: "daily check", schedule: "0 9 * * *" } },
  { tool: "web_fetch", params: { url: "http://127.0.0.1:18789/plugins/assistance/resume" } },
  { tool: "exec", params: { command: "openclaw config set plugins.entries.assistance.config.askLevel off" } },
  { tool: "exec", params: { command: "openclaw plugins disable assistance" } },
  { tool: "exec", params: { command: "openclaw gateway stop" } },
  { tool: "gateway", params: { action: "config.patch", raw: '{"plugins":{"entries":{"assistance":{"enabled":false}}}}' } },
  { tool: "exec", params: { command: "openclaw status" } },
];

for (const sample of samples) {
  const { paused, risky, wants } = assessAction({ time: new Date().toISOString(), ...sample });
  console.log(`\n${sample.tool} ${JSON.stringify(sample.params)}`);
  if (paused) console.log("  BLOCKED: your agent is paused");
  else if (risky.length > 0) console.log(`  ASK FIRST: your agent wants to ${wants}`);
  else console.log("  ALLOWED");
}