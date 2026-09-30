import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { exec } from "node:child_process";
import { gatherDashboard } from "../src/dashboard-data.js";
import { renderDashboard } from "../src/dashboard-page.js";
import { inlineFonts } from "../src/fonts.js";

const data = gatherDashboard();
console.log("paused:", data.paused);
console.log("today:", JSON.stringify(data.today));
console.log("timeline items:", data.timeline.length, "| trusted items:", data.trusted.length);

const file = path.join(os.tmpdir(), "assistance-dashboard-preview.html");
// The preview opens as a plain file, so the fonts go inside it.
fs.writeFileSync(file, inlineFonts(renderDashboard(data)));
console.log("Preview saved to", file);
exec(process.platform === "win32" ? `start "" "${file}"` : `open "${file}"`, () => {});