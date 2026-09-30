import fs from "node:fs";
import path from "node:path";
import { DATA_DIR } from "./config.js";

// Keeps Assistance's log files small, so the dashboard stays fast no matter how long you use it.
// Once a log passes about 1 MB, entries older than 7 days move to a monthly file in the archive folder.
const MAX_BYTES = 1024 * 1024;
const KEEP_DAYS = 7;
const CHECK_EVERY_MS = 60 * 60 * 1000;
const ARCHIVE_DIR = path.join(DATA_DIR, "archive");
const lastChecked = new Map();

export function tidyLog(file) {
  const now = Date.now();
  if (now - (lastChecked.get(file) ?? 0) < CHECK_EVERY_MS) return;
  lastChecked.set(file, now);

  let size;
  try {
    size = fs.statSync(file).size;
  } catch {
    return; // no file yet
  }
  if (size < MAX_BYTES) return;

  const cutoff = now - KEEP_DAYS * 24 * 60 * 60 * 1000;
  const keep = [];
  const byMonth = new Map();
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    if (!line.trim()) continue;
    let time;
    try {
      time = Date.parse(JSON.parse(line).time);
    } catch {
      continue; // a damaged line, drop it
    }
    if (!(time < cutoff)) {
      keep.push(line);
      continue;
    }
    const month = new Date(time).toISOString().slice(0, 7);
    if (!byMonth.has(month)) byMonth.set(month, []);
    byMonth.get(month).push(line);
  }
  if (byMonth.size === 0) return;

  // First shrink the log safely (write a copy, then swap it in), then save the old entries.
  const temp = `${file}.tmp`;
  fs.writeFileSync(temp, keep.length ? keep.join("\n") + "\n" : "");
  fs.renameSync(temp, file);

  fs.mkdirSync(ARCHIVE_DIR, { recursive: true });
  const name = path.basename(file, ".jsonl");
  for (const [month, lines] of byMonth) {
    fs.appendFileSync(path.join(ARCHIVE_DIR, `${name}-${month}.jsonl`), lines.join("\n") + "\n");
  }
}