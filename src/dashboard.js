import fs from "node:fs";
import path from "node:path";
import { DATA_DIR, PAUSE_FILE } from "./config.js";
import { keyMatches, dashboardKey } from "./dashboard-key.js";
import { gatherDashboard } from "./dashboard-data.js";
import { renderDashboard } from "./dashboard-page.js";
import { raise } from "./alerts.js";
import { loadTrusted, untrust } from "./approvals.js";
import { sendReport, readReport, listReports } from "./report.js";
import { renderReport } from "./report-page.js";
import { SETTINGS, applyConfig, refreshFromFile } from "./settings.js";
import { renderSettings, renderDeleted } from "./settings-page.js";
import { notify } from "./notify.js";
import { fontFile } from "./fonts.js";
import { APPS, checkTarget, connectedApps, sendViaApp, reachNames } from "./channels.js";

const LOOPBACK = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
const BASE = "/plugins/assistance";
const REPORT_GAP_MS = 60 * 1000;
let lastReportAt = 0;
const TEST_GAP_MS = 10 * 1000;
let lastTestAt = 0;
const MAX_FORM_BYTES = 4096;

// OpenClaw's official way for a plugin to save config. Handed over when the plugin starts.
let saveOpenClawConfig = null;

function send(res, status, type, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", type);
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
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
    await sendReport("button");
    lastReportAt = Date.now();
  },
};

// Reads a small submitted form. Anything unusually large is refused.
function readForm(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.setEncoding("utf8");
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > MAX_FORM_BYTES) {
        reject(new Error("form too large"));
        req.destroy();
      }
    });
    req.on("end", () => resolve(new URLSearchParams(body)));
    req.on("error", reject);
  });
}

const NAMES = {
  mode: "Alerts",
  askLevel: "Ask me first",
  channels: "Assistance's own Telegram and email",
  apps: "Chat apps",
  approvalTimeoutMinutes: "Response time (minutes)",
};

// The chat apps from the form. Apps not shown on the page (not connected right now) keep what was saved.
function appsFromForm(form) {
  const apps = [];
  for (const id of Object.keys(APPS)) {
    if (!form.has(`app_${id}_to`)) {
      const kept = (SETTINGS.apps || []).find((a) => a.channel === id);
      if (kept) apps.push(kept);
      continue;
    }
    const target = String(form.get(`app_${id}_to`) || "").trim();
    if (target) apps.push({ channel: id, target, on: form.get(`app_${id}_on`) === "yes" });
  }
  return apps;
}

// The last 4 characters of an address, so alerts are useful without showing the whole number.
const tail = (target) => `ending ${String(target).slice(-4)}`;

// How a setting reads in the alert about a change.
function describeSetting(name, value) {
  if (name === "apps") {
    const list = (value || []).map((a) => `${APPS[a.channel]?.name || a.channel} (${tail(a.target)}${a.on === false ? ", off" : ""})`);
    return list.join(", ") || "none";
  }
  if (name === "channels") return value.join(", ") || "none";
  return String(value);
}

// Checks every submitted value against the allowed choices. Returns the new settings, or a problem.
function checkSettingsForm(form) {
  const mode = form.get("mode");
  const askLevel = form.get("askLevel");
  const channels = [...new Set(form.getAll("channels"))];
  const apps = appsFromForm(form);
  const minutes = Number(form.get("approvalTimeoutMinutes"));

  if (!["relaxed", "balanced", "strict"].includes(mode)) return { problem: "Please choose an alert level." };
  if (!["high", "medium", "off"].includes(askLevel)) return { problem: "Please choose when to be asked first." };
  if (channels.some((c) => !["telegram", "email"].includes(c))) return { problem: "That isn't a place Assistance can send to." };
  for (const app of apps) {
    const problem = checkTarget(app.channel, app.target);
    if (problem) return { problem };
  }
  if (channels.length === 0 && !apps.some((a) => a.on)) {
    return { problem: "Please keep at least one place switched on, so Assistance can always reach you." };
  }
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 60) {
    return { problem: "The waiting time must be a whole number of minutes, from 1 to 60." };
  }
  if (askLevel === "off" && SETTINGS.askLevel !== "off" && form.get("confirmOff") !== "yes") {
    return { problem: "To turn \"Ask me first\" off, tick the box confirming you understand the risk." };
  }
  return { next: { mode, askLevel, channels, apps, approvalTimeoutMinutes: minutes } };
}

// Saves new settings into OpenClaw's config, applies them right away, and tells you what changed.
async function saveSettings(next) {
  const changes = Object.keys(next).filter((name) => JSON.stringify(SETTINGS[name]) !== JSON.stringify(next[name]));
  if (changes.length === 0) return;
  if (!saveOpenClawConfig) {
    throw new Error("this OpenClaw version doesn't let plugins save settings");
  }

  // "none" stops OpenClaw from swapping out the whole plugin after the save.
  // Assistance picks up the change itself, by rereading the config file before each action.
  await saveOpenClawConfig({
    afterWrite: { mode: "none", reason: "Assistance rereads its settings from the config file itself" },
    mutate(draft) {
      draft.plugins ??= {};
      draft.plugins.entries ??= {};
      draft.plugins.entries.assistance ??= {};
      const entry = draft.plugins.entries.assistance;
      entry.config = { ...(entry.config ?? {}), ...next, channels: next.channels.join(",") };
    },
  });

  // Sent before the new settings apply, so it reaches the channels you had until now.
  raise({
    key: `settings:${Date.now()}`,
    kind: "control",
    severity: "high",
    message: "had its Assistance settings changed on the dashboard",
    details: changes.map((name) => `${NAMES[name]}: ${describeSetting(name, SETTINGS[name])} to ${describeSetting(name, next[name])}`).join("; "),
  });
  applyConfig({ ...SETTINGS, ...next });
}

// Called once when the plugin starts, so the dashboard can save settings the official way.
export function createDashboardHandler(api) {
  const config = api?.runtime?.config;
  if (typeof config?.mutateConfigFile === "function") {
    saveOpenClawConfig = (change) => config.mutateConfigFile(change);
  }
  return handleDashboard;
}

// Answers requests for the dashboard page and its buttons.
export async function handleDashboard(req, res) {
  const url = new URL(req.url || "/", "http://localhost");

  // 1. Only this computer.
  if (!LOOPBACK.has(req.socket?.remoteAddress || "")) {
    text(res, 403, "Assistance's dashboard only opens on this computer.");
    return true;
  }
  // The dashboard's fonts. Only the few named font files, nothing else, so no key is needed.
  if (url.pathname.startsWith(BASE + "/fonts/")) {
    const file = fontFile(url.pathname.slice(BASE.length + 7));
    if (!file || (req.method !== "GET" && req.method !== "HEAD")) {
      text(res, 404, "Not found.");
      return true;
    }
    res.statusCode = 200;
    res.setHeader("Content-Type", "font/woff2");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.end(req.method === "HEAD" ? undefined : fs.readFileSync(file));
    return true;
  }

  // 2. Only with your private key.
  if (!keyMatches(url.searchParams.get("key"))) {
    text(res, 401, "Open your dashboard with: node scripts/dashboard-link.js");
    return true;
  }
  // Pick up any settings change saved in OpenClaw's config, so the page shows what's really in use.
  refreshFromFile();

  // 3. Viewing the page.
  if (url.pathname === BASE || url.pathname === BASE + "/") {
    if (req.method !== "GET" && req.method !== "HEAD") {
      text(res, 405, "Use the buttons on the dashboard.");
      return true;
    }
    send(res, 200, "text/html; charset=utf-8", renderDashboard(gatherDashboard(), dashboardKey(), url.searchParams.get("filter"), url.searchParams.get("all") === "1"));
    return true;
  }

  // 4. One saved report, on its own page.
  if (url.pathname === BASE + "/reports") {
    if (req.method !== "GET" && req.method !== "HEAD") {
      text(res, 405, "Reports can only be viewed.");
      return true;
    }
    const report = readReport(url.searchParams.get("id"));
    if (!report) {
      text(res, 404, "That report isn't saved anymore. Assistance keeps the newest 90.");
      return true;
    }
    send(res, 200, "text/html; charset=utf-8", renderReport(report, dashboardKey(), listReports(8)));
    return true;
  }

  // 5. The settings page: viewing it, and saving it.
  if (url.pathname === BASE + "/settings") {
    if (req.method === "GET" || req.method === "HEAD") {
      send(res, 200, "text/html; charset=utf-8", renderSettings(SETTINGS, dashboardKey(), { connected: await connectedApps() }));
      return true;
    }
    if (req.method !== "POST") {
      text(res, 405, "Use the settings page.");
      return true;
    }
    if (req.headers["sec-fetch-site"] !== "same-origin") {
      text(res, 403, "Settings can only be saved from the settings page itself.");
      return true;
    }
    try {
      const { problem, next } = checkSettingsForm(await readForm(req));
      if (problem) {
        text(res, 400, problem + " Go back and try again.");
        return true;
      }
      await saveSettings(next);
    } catch (err) {
      console.error("[assistance] could not save settings:", err?.message);
      text(res, 500, "Your settings couldn't be saved, so nothing changed. You can still use: openclaw config set plugins.entries.assistance.config.<name> <value>");
      return true;
    }
    backToDashboard(res);
    return true;
  }

  // 6. "Send test" on the Settings page: sends one test message to the address typed in the box,
  // then shows the page again with everything you typed still in place.
  if (url.pathname === BASE + "/test-app") {
    if (req.method !== "POST" || req.headers["sec-fetch-site"] !== "same-origin") {
      text(res, 403, "Tests can only be sent from the Settings page.");
      return true;
    }
    const form = await readForm(req);
    const id = url.searchParams.get("app");
    const draft = {
      ...SETTINGS,
      mode: form.get("mode") || SETTINGS.mode,
      askLevel: form.get("askLevel") || SETTINGS.askLevel,
      channels: form.getAll("channels"),
      apps: appsFromForm(form),
      approvalTimeoutMinutes: form.get("approvalTimeoutMinutes") || SETTINGS.approvalTimeoutMinutes,
    };
    const target = String(form.get(`app_${id}_to`) || "").trim();
    let notice;
    if (!Object.hasOwn(APPS, String(id))) {
      notice = { ok: false, text: "That app isn't one Assistance can send to." };
    } else if (checkTarget(id, target)) {
      notice = { ok: false, text: checkTarget(id, target) };
    } else if (Date.now() - lastTestAt < TEST_GAP_MS) {
      notice = { ok: false, text: "Please wait a few seconds between tests." };
    } else {
      lastTestAt = Date.now();
      try {
        await sendViaApp(id, target, "Test from Assistance. If you can read this, your alerts and reports will reach you here.");
        notice = { ok: true, text: `Test sent to ${APPS[id].name}. If it arrived, switch it on and press Save settings.` };
      } catch (err) {
        notice = { ok: false, text: `${APPS[id].name} couldn't send the test: ${err?.message || "unknown error"}` };
      }
    }
    send(res, 200, "text/html; charset=utf-8", renderSettings(draft, dashboardKey(), { connected: await connectedApps(), notice }));
    return true;
  }

  // 7. "Remove" next to a chat app on the Settings page: deletes that saved address completely.
  if (url.pathname === BASE + "/remove-app") {
    if (req.method !== "POST" || req.headers["sec-fetch-site"] !== "same-origin") {
      text(res, 403, "Addresses can only be removed from the Settings page.");
      return true;
    }
    await readForm(req);
    const id = url.searchParams.get("app");
    const removed = (SETTINGS.apps || []).find((a) => a.channel === id);
    const remaining = (SETTINGS.apps || []).filter((a) => a.channel !== id);
    let notice;
    if (!removed) {
      notice = { ok: false, text: "There was no saved address for that app." };
    } else if ((SETTINGS.channels || []).length === 0 && !remaining.some((a) => a.on !== false)) {
      notice = { ok: false, text: "This is the only place Assistance can reach you. Switch another one on and save first, then remove this one." };
    } else {
      try {
        await saveSettings({ mode: SETTINGS.mode, askLevel: SETTINGS.askLevel, channels: SETTINGS.channels || [], apps: remaining, approvalTimeoutMinutes: Number(SETTINGS.approvalTimeoutMinutes) });
        notice = { ok: true, text: `Removed your ${APPS[id]?.name || id} address. Assistance won't send there anymore.` };
      } catch (err) {
        console.error("[assistance] could not remove an address:", err?.message);
        notice = { ok: false, text: "That address couldn't be removed, so nothing changed." };
      }
    }
    send(res, 200, "text/html; charset=utf-8", renderSettings(SETTINGS, dashboardKey(), { connected: await connectedApps(), notice }));
    return true;
  }

  // 8. "Delete all my data" on the Settings page: erases everything Assistance stored on this computer.
  if (url.pathname === BASE + "/delete-everything") {
    if (req.method !== "POST" || req.headers["sec-fetch-site"] !== "same-origin") {
      text(res, 403, "Data can only be deleted from the Settings page.");
      return true;
    }
    const form = await readForm(req);
    if (String(form.get("confirm") || "").trim() !== "DELETE") {
      send(res, 200, "text/html; charset=utf-8", renderSettings(SETTINGS, dashboardKey(), { connected: await connectedApps(), notice: { ok: false, text: "Nothing was deleted. To delete all your data, type DELETE in capital letters in the box at the bottom." } }));
      return true;
    }
    // A last notice to the places switched on now, before their addresses are erased.
    try {
      await notify("Assistance: all data deleted", "All Assistance data on this computer was just deleted from the dashboard, and its settings were reset. If this wasn't you, check your computer.");
    } catch (err) {
      console.error("[assistance] could not send the deletion notice:", err?.message);
    }
    try {
      // Settings back to the defaults, in OpenClaw's config.
      if (saveOpenClawConfig) {
        await saveOpenClawConfig({
          afterWrite: { mode: "none", reason: "Assistance rereads its settings from the config file itself" },
          mutate(draft) {
            draft.plugins ??= {};
            draft.plugins.entries ??= {};
            draft.plugins.entries.assistance ??= {};
            draft.plugins.entries.assistance.config = {};
          },
        });
      }
      applyConfig({});
      // Every file Assistance keeps, except the pause switch: deleting data never un-pauses your agent.
      for (const name of fs.existsSync(DATA_DIR) ? fs.readdirSync(DATA_DIR) : []) {
        if (name === path.basename(PAUSE_FILE)) continue;
        fs.rmSync(path.join(DATA_DIR, name), { recursive: true, force: true });
      }
    } catch (err) {
      console.error("[assistance] could not delete everything:", err?.message);
      text(res, 500, "Some data couldn't be deleted. Check the Gateway log, then try again.");
      return true;
    }
    send(res, 200, "text/html; charset=utf-8", renderDeleted());
    return true;
  }

  // 9. Pressing a button.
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
