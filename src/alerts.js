import fs from "node:fs";
import { DATA_DIR, ALERTS_FILE } from "./config.js";
import { SETTINGS } from "./settings.js";
import { notify } from "./notify.js";
import { checkRules, checkRepeats } from "./rules.js";
import { tidyLog } from "./tidy.js";

const LEVELS = { low: 1, medium: 2, high: 3 };
const MODE_MINIMUM = { relaxed: 3, balanced: 2, strict: 1 };
const lastSent = new Map();

// Decides whether an alert goes out, then records it and sends it in the background.
export function raise(alert) {
  const minimum = MODE_MINIMUM[SETTINGS.mode] ?? 2;
  if ((LEVELS[alert.severity] ?? 0) < minimum) return false;

  const now = Date.now();
  const cooldownMs = SETTINGS.alertCooldownMinutes * 60 * 1000;
  if (now - (lastSent.get(alert.key) ?? 0) < cooldownMs) return false;
  lastSent.set(alert.key, now);

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.appendFileSync(ALERTS_FILE, JSON.stringify({ time: new Date(now).toISOString(), ...alert }) + "\n");
      try {
        tidyLog(ALERTS_FILE);
      } catch (err) {
        console.error("[assistance] could not tidy the alert log:", err?.message);
      }
  

  const subject = `Assistance ${alert.severity} alert: your agent ${alert.message}`.slice(0, 150);
  const text =
    `At ${new Date(now).toLocaleTimeString()}, your agent ${alert.message}.\n\n` +
    (alert.details ? `Details: ${alert.details}\n\n` : "") +
    "This is an automatic alert from Assistance. Your full log stays on your computer.";

  // The agent never waits for this message.
  notify(subject, text).catch((err) => {
    console.error("[assistance] alert not delivered:", err?.message);
  });
  return true;
}

// Runs every rule on one finished action and raises whatever it finds.
// A failed or blocked action didn't really happen, so it only counts as a failure.
export function watchAction(action) {
  const alerts = action.ok === false
    ? checkRules(action, { remember: false }).filter((alert) => alert.kind === "failed")
    : [...checkRules(action), ...checkRepeats(action)];
  for (const alert of alerts) {
    raise(alert);
  }
}

// Warns you before an AI provider's daily limit runs out.
export function watchAiUsage(provider, count) {
  const limit = SETTINGS.dailyAiRequestLimits?.[provider];
  if (!limit) return;
  const day = new Date().toDateString();
  if (count === Math.ceil(limit * 0.8)) {
    raise({
      key: `usage80:${provider}:${day}`,
      kind: "usage",
      severity: "high",
      message: `has used 80% of today's ${provider} limit (${count} of ${limit} requests)`,
    });
  }
  if (count === limit) {
    raise({
      key: `usage100:${provider}:${day}`,
      kind: "usage",
      severity: "high",
      message: `has reached today's ${provider} limit of ${limit} requests, so it may switch to backup models or stop replying until it resets`,
    });
  }
}