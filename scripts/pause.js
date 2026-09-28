import fs from "node:fs";
import { DATA_DIR, PAUSE_FILE } from "../src/config.js";

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.writeFileSync(PAUSE_FILE, new Date().toISOString());
console.log("Your agent is paused. Every action is blocked until you run: node scripts/resume.js");