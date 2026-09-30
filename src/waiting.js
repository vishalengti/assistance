import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { DATA_DIR } from "./config.js";

// Requests your agent is waiting on right now, so the dashboard can show them.
// Kept in a small file, and each one expires on its own, so a restart can never leave a stale card behind.
const WAITING_FILE = path.join(DATA_DIR, "waiting.json");

function readAll() {
  try {
    const list = JSON.parse(fs.readFileSync(WAITING_FILE, "utf8"));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeAll(list) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(WAITING_FILE, JSON.stringify(list, null, 2));
}

// Only requests whose time hasn't run out, oldest first.
export function listWaiting() {
  const now = Date.now();
  return readAll()
    .filter((w) => Date.parse(w.expiresAt) > now)
    .sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
}

// Remembers a new request and returns its id.
export function addWaiting(entry) {
  const id = randomUUID();
  writeAll([...listWaiting(), { id, ...entry }]);
  return id;
}

// Forgets a request once it's answered, refused, or timed out.
export function removeWaiting(id) {
  writeAll(listWaiting().filter((w) => w.id !== id));
}