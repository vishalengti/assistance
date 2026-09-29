import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DATA_DIR } from "./config.js";

const KEY_FILE = path.join(DATA_DIR, "dashboard-key");

// The random key inside your private dashboard link. Created once, then reused.
export function dashboardKey() {
  try {
    const saved = fs.readFileSync(KEY_FILE, "utf8").trim();
    if (saved) return saved;
  } catch {
    // no key yet
  }
  const key = crypto.randomBytes(24).toString("hex");
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(KEY_FILE, key);
  return key;
}

// Checks a key from a link without leaking timing clues.
export function keyMatches(given) {
  const expected = Buffer.from(dashboardKey());
  const actual = Buffer.from(String(given || ""));
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}