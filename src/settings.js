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
  // Where alerts, approval requests, and daily reports go: telegram, email, or both
  channels: ["telegram", "email"],
  // "high", "medium", or "off": which actions must wait for your approval
  askLevel: "high",
  // Minutes your agent waits for your answer. No answer means no.
  approvalTimeoutMinutes: 5,
  // The same action this many times within this many minutes counts as looping
  repeatLimit: 5,
  repeatWindowMinutes: 10,
  // The same alert isn't sent again within this many minutes
  alertCooldownMinutes: 10,
  // Daily request limits per AI provider, for the 80% and 100% warnings
  dailyAiRequestLimits: { google: 20 },
};

// The live settings every part of Assistance reads. Updated in place, so everyone sees changes.
export const SETTINGS = { ...DEFAULTS };

// Applies Assistance's section of OpenClaw's config on top of the defaults.
export function applyConfig(config) {
  const next = { ...DEFAULTS, ...(config ?? {}) };
  if (typeof next.channels === "string") {
    next.channels = next.channels.split(",").map((name) => name.trim().toLowerCase()).filter(Boolean);
  }
  Object.assign(SETTINGS, next);
}

// Reads Assistance's settings straight from OpenClaw's config file.
// Scripts like the daily report run outside OpenClaw, so they need this.
function loadFromOpenClawConfig() {
  try {
    const file = path.join(os.homedir(), ".openclaw", "openclaw.json");
    const config = JSON5.parse(fs.readFileSync(file, "utf8"));
    applyConfig(config?.plugins?.entries?.assistance?.config);
  } catch {
    // no config file, or it couldn't be read: keep the defaults
  }
}

loadFromOpenClawConfig();