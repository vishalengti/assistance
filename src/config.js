import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Everything Assistance records lives in one folder in your home directory.
export const DATA_DIR = path.join(os.homedir(), ".assistance");
export const LOG_FILE = path.join(DATA_DIR, "actions.jsonl");
export const ALERTS_FILE = path.join(DATA_DIR, "alerts.jsonl");
export const USAGE_FILE = path.join(DATA_DIR, "usage.json");
export const CONTACTS_FILE = path.join(DATA_DIR, "known-contacts.json");
export const PAUSE_FILE = path.join(DATA_DIR, "paused");
export const TRUSTED_FILE = path.join(DATA_DIR, "trusted.json");
export const APPROVALS_FILE = path.join(DATA_DIR, "approvals.jsonl");

// The project folder, found from this file's own location.
export const PROJECT_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
export const ENV_FILE = path.join(PROJECT_DIR, ".env");

// The longest piece of text kept from any single tool input.
export const MAX_TEXT = 120;