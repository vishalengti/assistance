import fs from "node:fs";
import { DATA_DIR, USAGE_FILE } from "./config.js";

// Today's date on Google's clock. Google resets daily limits at midnight Pacific time.
function today() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
}

// Records one AI request for a provider and returns that provider's successful total today.
export function countAiRequest(provider, succeeded) {
  let usage = { day: today(), providers: {} };
  try {
    const saved = JSON.parse(fs.readFileSync(USAGE_FILE, "utf8"));
    if (saved.day === usage.day && saved.providers) usage = saved;
  } catch {
    // no count yet today
  }

  const entry = usage.providers[provider] ?? { ok: 0, failed: 0 };
  if (succeeded) entry.ok += 1;
  else entry.failed += 1;
  usage.providers[provider] = entry;

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(USAGE_FILE, JSON.stringify(usage, null, 2));
  return entry.ok;
}