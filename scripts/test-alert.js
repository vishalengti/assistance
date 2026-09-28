import { checkRules } from "../src/rules.js";
import { raise } from "../src/alerts.js";

// Pretend actions, to check the rules without involving your agent.
const samples = [
  { tool: "read", params: { path: "C:\\Users\\example\\notes.txt" } },
  { tool: "exec", params: { command: "Remove-Item C:\\temp\\old-report.txt" } },
  { tool: "read", params: { path: "C:\\Users\\example\\project\\.env" } },
  { tool: "exec", params: { command: "npm install some-package" } },
  { tool: "razorpay_create_payment", params: { amount: 5000 } },
  { tool: "cron", params: { action: "add", name: "daily check", schedule: "0 9 * * *" } },
  { tool: "cron", params: { action: "list" } },
];

for (const sample of samples) {
  const action = { time: new Date().toISOString(), ok: true, ...sample };
  console.log(`\n${action.tool} ${JSON.stringify(action.params)}`);
  const alerts = checkRules(action);
  if (alerts.length === 0) console.log("  no alert");
  for (const alert of alerts) {
    console.log(`  ${alert.severity.toUpperCase()}: your agent ${alert.message}`);
  }
}

// Send one real alert email through the same path the plugin uses.
raise({
  key: `test:${Date.now()}`,
  severity: "high",
  message: "triggered a test alert (this is only a test)",
  details: "Sent by scripts/test-alert.js",
});
console.log("\nSending a test alert to your channels. It should arrive within a minute.");