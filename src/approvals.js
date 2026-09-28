import fs from "node:fs";
import { DATA_DIR, PAUSE_FILE, TRUSTED_FILE, APPROVALS_FILE } from "./config.js";
import { SETTINGS } from "./settings.js";
import { checkRules } from "./rules.js";
import { raise } from "./alerts.js";

const LEVELS = { low: 1, medium: 2, high: 3 };

// How each kind of risk is described when asking you for permission.
const ASK_WORDING = {
  self: "touch Assistance's own files",
  sensitive: "touch a sensitive file or setting",
  delete: "delete something",
  money: "do something that may involve money",
  schedule: "create, change, or run a scheduled task",
  "new-contact": "message someone new",
  message: "send a message",
  risky: "run a risky command",
  command: "run a command",
};

export function isPaused() {
  return fs.existsSync(PAUSE_FILE);
}

function loadTrusted() {
  try {
    return JSON.parse(fs.readFileSync(TRUSTED_FILE, "utf8"));
  } catch {
    return [];
  }
}

// "Allow always" remembers the exact action, so the same one never needs asking again.
function trust(keys) {
  const trusted = loadTrusted();
  for (const key of keys) {
    if (!trusted.includes(key)) trusted.push(key);
  }
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(TRUSTED_FILE, JSON.stringify(trusted, null, 2));
}

function recordDecision(entry) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.appendFileSync(APPROVALS_FILE, JSON.stringify({ time: new Date().toISOString(), ...entry }) + "\n");
}

// Works out what should happen to an action, without doing anything yet.
export function assessAction(action) {
  if (isPaused()) return { paused: true, risky: [], wants: "" };
  const minimum = LEVELS[SETTINGS.askLevel];
  if (!minimum) return { paused: false, risky: [], wants: "" };

  const trusted = loadTrusted();
  const risky = checkRules(action, { remember: false }).filter(
    (alert) => (LEVELS[alert.severity] ?? 0) >= minimum && !trusted.includes(alert.key)
  );
  const wants = [...new Set(risky.map((alert) => ASK_WORDING[alert.kind] ?? alert.message))].join(" and ");
  return { paused: false, risky, wants };
}

// Runs right before an action: lets it through, blocks it, or makes it wait for you.
export function decideBeforeAction(action) {
  const { paused, risky, wants } = assessAction(action);

  if (paused) {
    return {
      block: true,
      blockReason: "Assistance has paused this agent. Only its owner can resume it.",
    };
  }
  if (risky.length === 0) return undefined;

  const minutes = SETTINGS.approvalTimeoutMinutes;
  const details = risky[0].details;

  // Tell you by email too, in case you're not looking at the chat.
  raise({
    key: `approval:${Date.now()}`,
    kind: "approval",
    severity: "high",
    message: `wants to ${wants} and is waiting for your approval. With no answer in ${minutes} minutes, it will be refused`,
    details,
  });

  return {
    requireApproval: {
      title: `Assistance: allow your agent to ${wants}?`,
      description: `Details: ${details}\n\nWith no answer in ${minutes} minutes, the action is refused.`,
      severity: "warning",
      timeoutMs: minutes * 60 * 1000,
      timeoutBehavior: "deny",
      allowedDecisions: ["allow-once", "allow-always", "deny"],
      onResolution: (decision) => {
        try {
          recordDecision({ decision, wants, tool: action.tool, details });
          if (decision === "allow-always") trust(risky.map((alert) => alert.key));
        } catch (err) {
          console.error("[assistance] could not record an approval:", err?.message);
        }
      },
    },
  };
}