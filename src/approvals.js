import fs from "node:fs";
import { DATA_DIR, PAUSE_FILE, TRUSTED_FILE, APPROVALS_FILE } from "./config.js";
import { SETTINGS } from "./settings.js";
import { checkRules } from "./rules.js";
import { raise } from "./alerts.js";
import { addWaiting, removeWaiting } from "./waiting.js";
import { isBackground } from "./summarize.js";
import { tidyLog } from "./tidy.js";

const LEVELS = { low: 1, medium: 2, high: 3 };

// How each kind of risk is described when asking you for permission.
const ASK_WORDING = {
  self: "touch Assistance's own files or controls",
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

// Trusted actions, each with a readable label. Older entries were saved as bare fingerprints.
export function loadTrusted() {
  try {
    const list = JSON.parse(fs.readFileSync(TRUSTED_FILE, "utf8"));
    return list.map((entry) =>
      typeof entry === "string"
        ? { key: entry, label: "An older trusted action, saved before labels existed", since: null }
        : entry
    );
  } catch {
    return [];
  }
}

function saveTrusted(list) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(TRUSTED_FILE, JSON.stringify(list, null, 2));
}

// "Always allow" remembers the exact action, with a label you can read later.
function trust(alerts, label) {
  const list = loadTrusted();
  const since = new Date().toISOString();
  for (const alert of alerts) {
    if (!list.some((t) => t.key === alert.key)) list.push({ key: alert.key, label: label, since: since });
  }
  saveTrusted(list);
}

// Removes one trusted action, so Assistance asks about it again. The dashboard will use this.
export function untrust(key) {
  saveTrusted(loadTrusted().filter((t) => t.key !== key));
}

function recordDecision(entry) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.appendFileSync(APPROVALS_FILE, JSON.stringify({ time: new Date().toISOString(), ...entry }) + "\n");
  tidyLog(APPROVALS_FILE);
}

// Works out what should happen to an action, without doing anything yet.
export function assessAction(action) {
  if (isPaused()) return { paused: true, risky: [], wants: "" };
  const minimum = LEVELS[SETTINGS.askLevel];
  if (!minimum) return { paused: false, risky: [], wants: "" };

  const trusted = loadTrusted();
  const risky = checkRules(action, { remember: false }).filter(
    (alert) => (LEVELS[alert.severity] ?? 0) >= minimum && !trusted.some((t) => t.key === alert.key)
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
  const label = wants.charAt(0).toUpperCase() + wants.slice(1) + ": " + details;

  // Remember it as waiting, so the dashboard can show it until it's answered.
  const now = Date.now();
  let waitingId = null;
  try {
    waitingId = addWaiting({
      time: new Date(now).toISOString(),
      expiresAt: new Date(now + minutes * 60 * 1000).toISOString(),
      wants,
      details,
      tool: action.tool,
      severity: risky.some((r) => r.severity === "high") ? "high" : "medium",
      background: isBackground(action),
    });
  } catch (err) {
    console.error("[assistance] could not note a waiting request:", err?.message);
  }

  // Tell you on your channels too, in case you're not looking at the chat.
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
          if (waitingId) removeWaiting(waitingId);
        } catch (err) {
          console.error("[assistance] could not clear a waiting request:", err?.message);
        }
        try {
          recordDecision({ decision, wants, tool: action.tool, details });
          if (decision === "allow-always") trust(risky, label);
        } catch (err) {
          console.error("[assistance] could not record an approval:", err?.message);
        }
      },
    },
  };
}