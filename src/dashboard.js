import { keyMatches } from "./dashboard-key.js";
import { gatherDashboard } from "./dashboard-data.js";
import { renderDashboard } from "./dashboard-page.js";

const LOOPBACK = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);

function send(res, status, type, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", type);
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
  res.end(body);
}

// Answers requests for the dashboard page.
export async function handleDashboard(req, res) {
  const url = new URL(req.url || "/", "http://localhost");
  if (!LOOPBACK.has(req.socket?.remoteAddress || "")) {
    send(res, 403, "text/plain; charset=utf-8", "Assistance's dashboard only opens on this computer.");
    return true;
  }
  if (!keyMatches(url.searchParams.get("key"))) {
    send(res, 401, "text/plain; charset=utf-8", "Open your dashboard with: node scripts/dashboard-link.js");
    return true;
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    send(res, 405, "text/plain; charset=utf-8", "This page can only be viewed for now.");
    return true;
  }
  send(res, 200, "text/html; charset=utf-8", renderDashboard(gatherDashboard()));
  return true;
}