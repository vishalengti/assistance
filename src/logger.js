import fs from "node:fs";
import { DATA_DIR, LOG_FILE, MAX_TEXT } from "./config.js";
import { tidyLog } from "./tidy.js";

// Input fields whose values are never stored, not even shortened.
const SECRET_WORDS = ["password", "token", "secret", "apikey", "api_key", "authorization", "cookie"];

function shorten(value) {
  if (value == null || typeof value === "number" || typeof value === "boolean") {
    return value;
  }
  if (typeof value === "string") {
    return value.length > MAX_TEXT ? value.slice(0, MAX_TEXT) + "..." : value;
  }
  return Array.isArray(value) ? "[list]" : "[details]";
}

// A short, safe preview of what the agent asked a tool to do.
export function shrinkParams(params) {
  const preview = {};
  if (!params || typeof params !== "object") return preview;
  for (const [key, value] of Object.entries(params)) {
    const isSecret = SECRET_WORDS.some((word) => key.toLowerCase().includes(word));
    preview[key] = isSecret ? "[hidden]" : shorten(value);
  }
  return preview;
}

// Adds one action to the log, as one line of JSON.
export function recordAction(action) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.appendFileSync(LOG_FILE, JSON.stringify(action) + "\n");
  try {
    tidyLog(LOG_FILE);
  } catch (err) {
    console.error("[assistance] could not tidy the action log:", err?.message);
  }
}

// Reads every action back, skipping any damaged line instead of crashing.
export function readActions() {
  if (!fs.existsSync(LOG_FILE)) return [];
  const actions = [];
  for (const line of fs.readFileSync(LOG_FILE, "utf8").split("\n")) {
    if (!line.trim()) continue;
    try {
      actions.push(JSON.parse(line));
    } catch {
      // a half-written line, ignore it
    }
  }
  return actions;
}