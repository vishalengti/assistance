import { exec } from "node:child_process";
import { dashboardKey } from "../src/dashboard-key.js";

const port = process.env.OPENCLAW_GATEWAY_PORT || "18789";
const url = `http://127.0.0.1:${port}/plugins/assistance?key=${dashboardKey()}`;
console.log("Opening your dashboard. Keep this link private.");

const opener = process.platform === "win32" ? `start "" "${url}"` : process.platform === "darwin" ? `open "${url}"` : `xdg-open "${url}"`;
exec(opener, () => {});