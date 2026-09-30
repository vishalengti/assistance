import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import JSON5 from "json5";

// Assistance's settings live in OpenClaw's own config, under plugins.entries.assistance.config.
// Change one with, for example:
//   openclaw config set plugins.entries.assistance.config.mode strict
// These are the values used for anything you haven't set.
export const DEFAULTS = {
  // "relaxed", "balanced", or "strict": how easily you get alerts
  mode: "balanced",
  // Assistance's own direct connections: its Telegram bot and email (set up in .env)
  channels: ["telegram", "email"],
  // Chat apps connected to your OpenClaw that also get alerts and reports,
  // like [{ "channel": "whatsapp", "target": "+919876543210", "on": true }]
  apps: [],
  // "high", "medium", or "off": which actions must wait for your approval
  askLevel: "high",
  // Minutes your agent waits for your answer. No answer means no.
  approvalTimeoutMinutes: 5,
  // The same action this many times within this many minutes counts as looping
  repeatLimit: 5,
  repeatWindowMinutes: 10,
  // The same alert isn't sent again within this many minutes
  alertCooldownMinutes: 10,
  // Optional daily request limits per AI provider, for the 80% and 100% warnings.
  // Empty by default: set one only if your provider has a daily cap, for example
  //   openclaw config set plugins.entries.assistance.config.dailyAiRequestLimits.google 20
  dailyAiRequestLimits: {},
};

// The live settings every part of Assistance reads. Updated in place, so everyone sees changes.
export const SETTINGS = { ...DEFAULTS };

// Applies Assistance's section of OpenClaw's config on top of the defaults.
export function applyConfig(config) {
  const next = { ...DEFAULTS, ...(config ?? {}) };
  if (typeof next.channels === "string") {
    next.channels = next.channels.split(",").map((name) => name.trim().toLowerCase()).filter(Boolean);
  }
  if (!Array.isArray(next.apps)) next.apps = [];
  Object.assign(SETTINGS, next);
}

// OpenClaw's config file, where Assistance's settings live.
const CONFIG_FILE = path.join(os.homedir(), ".openclaw", "openclaw.json");
let lastSeen = null;

// Reads Assistance's settings straight from OpenClaw's config file, but only when the file
// has changed since last time. Cheap enough to run before every action.
// This is how changes from the dashboard or "openclaw config set" take effect,
// without OpenClaw having to reload the whole plugin.
export function refreshFromFile() {
  let stamp;
  try {
    const info = fs.statSync(CONFIG_FILE);
    stamp = `${info.mtimeMs}:${info.size}`;
  } catch {
    return; // no config file: keep the current settings
  }
  if (stamp === lastSeen) return;
  try {
    const config = JSON5.parse(fs.readFileSync(CONFIG_FILE, "utf8"));
    applyConfig(config?.plugins?.entries?.assistance?.config);
    lastSeen = stamp;
  } catch {
    // the file is mid-save or unreadable: keep the current settings and try again next time
  }
}

refreshFromFile();