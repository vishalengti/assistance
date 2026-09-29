import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { exec } from "node:child_process";
import { gatherDashboard } from "../src/dashboard-data.js";
import { renderDashboard } from "../src/dashboard-page.js";

const data = gatherDashboard();
console.log("paused:", data.paused);
console.log("today:", JSON.stringify(data.today));
console.log("timeline items:", data.timeline.length, "| trusted items:", data.trusted.length);

const file = path.join(os.tmpdir(), "assistance-dashboard-preview.html");
fs.writeFileSync(file, renderDashboard(data));
console.log("Preview saved to", file);
exec(process.platform === "win32" ? `start "" "${file}"` : `open "${file}"`, () => {});