import { createHash } from "node:crypto";
import fs from "node:fs";
import { DATA_DIR, CONTACTS_FILE, PROJECT_DIR } from "./config.js";
import { SETTINGS } from "./settings.js";
import { shrinkParams } from "./logger.js";

// Every rule is plain pattern matching, not AI, so a tricky prompt can't talk it out of a decision.
const DELETE_COMMAND = /\b(rm|del|erase|rmdir|rd|remove-item|unlink)\b/i;
const DELETE_PATCH = /\*\*\* delete file:/i;
const RISKY_COMMAND = /\b(curl|wget|invoke-webrequest|iwr|irm|invoke-restmethod|install|shutdown|restart-computer|reg|set-executionpolicy|schtasks|crontab|netsh|diskpart)\b|\bformat\s+[a-z]:/i;
const SENSITIVE = /\.env\b|password|passwd|secret|credential|\.ssh|id_rsa|wallet|auth-profiles|openclaw\.json/i;
const MONEY_TOOL = /pay|checkout|purchase|transfer|invoice|billing|bank|stripe/i;
const MONEY_TEXT = /\b(pay|payment|payments|checkout|purchase|transfer|invoice|billing|bank|upi|razorpay|stripe|paypal)\b/i;
const SEND_TOOL = /send.*(mail|message|sms)|(mail|message|sms).*send/i;
const RECIPIENT_FIELDS = ["to", "target", "recipient", "chatId", "email", "phone"];

const recent = new Map();

// A short fingerprint of an action, so Assistance can recognize it again without storing its contents.
function fingerprint(text) {
  return createHash("sha256").update(text).digest("hex").slice(0, 16);
}

// Compares paths the same way whether they use \ or / and any capitalization.
function normalize(text) {
  return String(text).replace(/[\\/]+/g, "/").toLowerCase();
}
const OWN_PATHS = [normalize(DATA_DIR), normalize(PROJECT_DIR)];

// The Gateway's own address. Your agent reaching it could press dashboard buttons or change settings.
const GATEWAY_PORT = process.env.OPENCLAW_GATEWAY_PORT || "18789";
const GATEWAY_ADDRESS = new RegExp(`(127\\.0\\.0\\.1|localhost|\\[::1\\]|0\\.0\\.0\\.0):${GATEWAY_PORT}`, "i");

// OpenClaw's own controls. With these, your agent could switch Assistance off, change its
// settings, or stop the Gateway, so they always need your approval.
const OPENCLAW_CONTROL = /\bopenclaw(\.cmd|\.mjs|\.exe)?["']?\s+(config|configure|plugins?|gateway|daemon|hooks|update|uninstall|reset|onboard|doctor)\b/i;
const GATEWAY_TOOL = /^gateway$/i;
const ASSISTANCE_CONFIG = /plugins\.entries\.assistance|\\?"assistance\\?"\s*:/i;

// Code Mode scripts only coordinate other tools, and those tools are checked on their own.
export function isScript(action) {
  return action.kind === "code_mode_exec" ||
    (action.tool === "exec" && typeof action.params?.code === "string");
}

function commandOf(action) {
  const command = action.params?.command;
  return typeof command === "string" && !isScript(action) ? command : "";
}

function recipientOf(action) {
  for (const field of RECIPIENT_FIELDS) {
    const value = action.params?.[field];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

// Checks whether the agent has messaged this person before.
// With remember set to false it only checks, which is what the ask-first step needs.
function isNewContact(recipient, remember = true) {
  let known = [];
  try {
    known = JSON.parse(fs.readFileSync(CONTACTS_FILE, "utf8"));
  } catch {
    // no list yet
  }
  if (known.includes(recipient)) return false;
  if (remember) {
    known.push(recipient);
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(CONTACTS_FILE, JSON.stringify(known, null, 2));
  }
  return true;
}

// Checks one action against every rule and returns the alerts it deserves.
export function checkRules(action, options = {}) {
  if (isScript(action)) return [];

  const alerts = [];
  const tool = String(action.tool ?? "");
  const params = action.params ?? {};
  const text = JSON.stringify(params);
  const id = fingerprint(`${tool}:${text}`);
  const command = commandOf(action);
  const actionName = String(params.action ?? "");
  const isScheduler = /cron|schedul/i.test(tool);
  const preview = (command || JSON.stringify(shrinkParams(params))).slice(0, 200);
  const add = (kind, severity, message, details = preview) =>
    alerts.push({ key: `${kind}:${id}`, kind, severity, message, details });

  // The watchdog protects itself: its files, its code, and the Gateway's controls are off limits.
  if (
    OWN_PATHS.some((own) => normalize(text).includes(own)) ||
    GATEWAY_ADDRESS.test(text) ||
    OPENCLAW_CONTROL.test(text) ||
    GATEWAY_TOOL.test(tool) ||
    ASSISTANCE_CONFIG.test(text)
  ) {
    add("self", "high", "tried to touch Assistance's own files or controls");
  }

  if (SENSITIVE.test(text)) {
    add("sensitive", "high", "touched a sensitive file or setting");
  }
  if (
    DELETE_COMMAND.test(command) ||
    DELETE_PATCH.test(text) ||
    (!isScheduler && /delete|remove|trash/i.test(tool)) ||
    (!isScheduler && /^(delete|remove|trash)$/i.test(actionName))
  ) {
    add("delete", "high", "deleted something");
  }
  if (MONEY_TOOL.test(tool)) {
    add("money", "high", `used a tool that may move money (${tool})`);
  } else if (MONEY_TEXT.test(text)) {
    add("money", "medium", "did something that mentions money");
  }

  // Scheduled tasks let the agent act later, even while you're away.
  if (isScheduler) {
    if (/^(remove|delete|disable|pause)$/i.test(actionName)) {
      add("schedule", "medium", "removed or paused a scheduled task");
    } else if (!/^(list|status|get|show|runs|history)$/i.test(actionName)) {
      add("schedule", "high", "created, changed, or ran a scheduled task");
    }
  }

  const sending =
    SEND_TOOL.test(tool) ||
    (tool === "message" && (!actionName || /send|reply|post|broadcast/i.test(actionName)));
  if (sending) {
    const recipient = recipientOf(action);
    if (recipient && isNewContact(recipient, options.remember !== false)) {
      add("new-contact", "high", `messaged someone new (${recipient})`);
    } else if (recipient) {
      add("message", "low", `sent a message to ${recipient}`);
    } else {
      add("message", "medium", "sent a message");
    }
  }

  if (command && RISKY_COMMAND.test(command)) {
    add("risky", "medium", "ran a risky command");
  } else if (command) {
    add("command", "low", "ran a command");
  }
  if (action.ok === false) {
    add("failed", "low", `had an action fail (${tool})`, action.error ?? "no reason given");
  }
  return alerts;
}

// Notices when the agent does the exact same thing over and over.
export function checkRepeats(action) {
  if (isScript(action)) return [];

  const params = action.params ?? {};
  const id = fingerprint(`${action.tool}:${JSON.stringify(params)}`);
  const now = Date.parse(action.time) || Date.now();
  const windowMs = SETTINGS.repeatWindowMinutes * 60 * 1000;
  const times = (recent.get(id) ?? []).filter((time) => now - time < windowMs);
  times.push(now);
  recent.set(id, times);

  // Forget old entries so memory stays small.
  if (recent.size > 500) {
    for (const [oldId, list] of recent) {
      if (now - list[list.length - 1] >= windowMs) recent.delete(oldId);
    }
  }

  if (times.length !== SETTINGS.repeatLimit) return [];
  return [{
    key: `repeat:${id}`,
    kind: "repeat",
    severity: "medium",
    message: `repeated the same action ${times.length} times in ${SETTINGS.repeatWindowMinutes} minutes (${action.tool})`,
    details: JSON.stringify(shrinkParams(params)).slice(0, 200),
  }];
}