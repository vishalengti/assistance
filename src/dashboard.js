import fs from "node:fs";
import { DATA_DIR, PAUSE_FILE } from "./config.js";
import { keyMatches, dashboardKey } from "./dashboard-key.js";
import { gatherDashboard } from "./dashboard-data.js";
import { renderDashboard } from "./dashboard-page.js";
import { raise } from "./alerts.js";
import { loadTrusted, untrust } from "./approvals.js";
import { sendReport } from "./report.js";

const LOOPBACK = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
const BASE = "/plugins/assistance";
const REPORT_GAP_MS = 60 * 1000;
let lastReportAt = 0;

function send(res, status, type, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", type);
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
  res.end(body);
}

const text = (res, status, message) => send(res, status, "text/plain; charset=utf-8", message);

// After a button press, send the browser back to the dashboard.
function backToDashboard(res) {
  res.statusCode = 303;
  res.setHeader("Location", `${BASE}?key=${dashboardKey()}`);
  res.setHeader("Cache-Control", "no-store");
  res.end();
}

// The buttons. Each one does its job, then tells you on your channels,
// so you always hear about it, even if it wasn't you who pressed it.
const BUTTONS = {
  pause() {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(PAUSE_FILE, new Date().toISOString());
    raise({ key: `paused:${Date.now()}`, kind: "control", severity: "high", message: "was paused from the dashboard" });
  },
  resume() {
    if (fs.existsSync(PAUSE_FILE)) fs.unlinkSync(PAUSE_FILE);
    raise({ key: `resumed:${Date.now()}`, kind: "control", severity: "high", message: "was resumed from the dashboard" });
  },
  // Removes one trusted action, so Assistance asks you about it again next time.
  untrust(url) {
    const item = loadTrusted().find((t) => t.key === url.searchParams.get("item"));
    if (!item) return;
    untrust(item.key);
    raise({ key: `untrusted:${Date.now()}`, kind: "control", severity: "high", message: "must ask first again for an action removed from trusted actions on the dashboard", details: item.label });
  },
  // Sends the daily report right now. The report itself arrives on your channels,
  // so no extra alert is needed. At most once a minute, so it can't flood you.
  async report() {
    if (Date.now() - lastReportAt < REPORT_GAP_MS) {
      return { status: 429, message: "A report was sent less than a minute ago. Go back and try again shortly." };
    }
    await sendReport();
    lastReportAt = Date.now();
  },
};

// Answers requests for the dashboard page and its buttons.
export async function handleDashboard(req, res) {
  const url = new URL(req.url || "/", "http://localhost");

  // 1. Only this computer.
  if (!LOOPBACK.has(req.socket?.remoteAddress || "")) {
    text(res, 403, "Assistance's dashboard only opens on this computer.");
    return true;
  }
  // 2. Only with your private key.
  if (!keyMatches(url.searchParams.get("key"))) {
    text(res, 401, "Open your dashboard with: node scripts/dashboard-link.js");
    return true;
  }

  // 3. Viewing the page.
  if (url.pathname === BASE || url.pathname === BASE + "/") {
    if (req.method !== "GET" && req.method !== "HEAD") {
      text(res, 405, "Use the buttons on the dashboard.");
      return true;
    }
    send(res, 200, "text/html; charset=utf-8", renderDashboard(gatherDashboard(), dashboardKey()));
    return true;
  }

  // 4. Pressing a button.
  const name = url.pathname.slice(BASE.length + 1);
  const button = Object.hasOwn(BUTTONS, name) ? BUTTONS[name] : null;
  if (!button) {
    text(res, 404, "Not found.");
    return true;
  }
  if (req.method !== "POST") {
    text(res, 405, "Buttons only work from the dashboard.");
    return true;
  }
  // Browsers mark every request with where it came from, and other websites can't fake it.
  // This stops any other page you visit from pressing these buttons for you.
  if (req.headers["sec-fetch-site"] !== "same-origin") {
    text(res, 403, "Buttons only work from the dashboard itself.");
    return true;
  }
  try {
    const problem = await button(url);
    if (problem) {
      text(res, problem.status, problem.message);
      return true;
    }
  } catch (err) {
    console.error(`[assistance] the ${name} button failed:`, err?.message);
    text(res, 500, `The ${name} button didn't work. Check the Gateway log.`);
    return true;
  }
  backToDashboard(res);
  return true;
}