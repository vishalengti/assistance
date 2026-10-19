import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import JSON5 from "json5";

// Every chat app OpenClaw can send a message through, with the address format each one expects.
// Assistance sends through the apps each person has already connected to their own OpenClaw.
export const APPS = {
  whatsapp: { name: "WhatsApp", example: "+919876543210", help: "Your number with country code", pattern: /^\+\d{7,15}$/ },
  telegram: { name: "Telegram", example: "123456789", help: "Your Telegram user ID, a number. Message @userinfobot in Telegram to see yours", pattern: /^(-?\d{5,20}|@\w{4,32})$/ },
  signal: { name: "Signal", example: "+919876543210", help: "Your number with country code", pattern: /^\+\d{7,15}$/ },
  imessage: { name: "iMessage", example: "you@icloud.com", help: "Your phone number or Apple ID email", pattern: /^[^\s]{3,120}$/ },
  discord: { name: "Discord", example: "user:123456789012345678", help: "user: followed by your Discord user ID", pattern: /^(user|channel):\d{5,25}$/ },
  slack: { name: "Slack", example: "user:U0123ABCD", help: "user: followed by your Slack member ID", pattern: /^(user|channel):[A-Za-z0-9]{5,20}$/ },
  msteams: { name: "Microsoft Teams", example: "conversation ID", help: "Your Teams conversation ID", pattern: /^[^\s]{3,200}$/ },
  googlechat: { name: "Google Chat", example: "users/1234567890", help: "users/ followed by your Google Chat ID", pattern: /^(spaces|users)\/[\w-]{3,80}$/ },
  matrix: { name: "Matrix", example: "@you:matrix.org", help: "Your Matrix ID", pattern: /^[@!#][^\s:]+:[^\s]+$/ },
  mattermost: { name: "Mattermost", example: "@username", help: "@ followed by your username", pattern: /^(@[\w.-]{2,64}|user:\w{5,40})$/ },
};

// Apps OpenClaw can chat on, but can't yet receive alerts from Assistance.
const NOT_YET = { wechat: "WeChat", feishu: "Feishu", qq: "QQ", line: "LINE", zalo: "Zalo", sms: "SMS" };

// Which apps to show first, and which popular local apps can't get alerts yet,
// based on the computer's region and time zone settings. Never on location.
const REGIONS = {
  IN: { order: ["whatsapp", "telegram", "signal"], local: [] },
  CN: { order: ["telegram", "signal"], local: ["wechat", "feishu", "qq"] },
  JP: { order: ["telegram", "slack"], local: ["line"] },
  TW: { order: ["telegram"], local: ["line"] },
  TH: { order: ["telegram", "whatsapp"], local: ["line"] },
  VN: { order: ["telegram", "whatsapp"], local: ["zalo"] },
  US: { order: ["imessage", "whatsapp", "signal", "slack"], local: [] },
};
const DEFAULT_ORDER = ["whatsapp", "telegram", "signal", "imessage", "discord", "slack", "msteams", "googlechat", "matrix", "mattermost"];
const ZONES = { "Asia/Kolkata": "IN", "Asia/Calcutta": "IN", "Asia/Shanghai": "CN", "Asia/Chongqing": "CN", "Asia/Tokyo": "JP", "Asia/Taipei": "TW", "Asia/Bangkok": "TH", "Asia/Ho_Chi_Minh": "VN", "Asia/Saigon": "VN" };

export function computerRegion() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (ZONES[zone]) return ZONES[zone];
  if (/^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage)$/.test(zone)) return "US";
  try {
    return new Intl.Locale(Intl.DateTimeFormat().resolvedOptions().locale).maximize().region || "";
  } catch {
    return "";
  }
}

// All the apps, in the best order for this computer's region.
export function appsInOrder() {
  const region = REGIONS[computerRegion()] || { order: [], local: [] };
  const order = [...new Set([...region.order, ...DEFAULT_ORDER])];
  return { order, notYet: region.local.map((id) => NOT_YET[id]) };
}

// Plain names for every place a message can go, including Assistance's own Telegram bot and email.
export function appName(id) {
  const key = String(id || "").replace(/^app:/, "");
  if (key === "email") return "email";
  return APPS[key]?.name || NOT_YET[key] || key;
}

// Everywhere Assistance currently reaches you, as plain names.
export function reachNames(settings) {
  const direct = (settings.channels || []).map(appName);
  const apps = (settings.apps || []).filter((a) => a.on !== false).map((a) => appName(a.channel));
  return [...new Set([...apps, ...direct])];
}

// Checks an address before anything is sent to it.
export function checkTarget(channel, target) {
  const app = APPS[channel];
  if (!app) return `Assistance can't send to ${channel} yet.`;
  if (!app.pattern.test(String(target || "").trim())) return `That doesn't look like a ${app.name} address. Example: ${app.example}`;
  return null;
}

// Finds OpenClaw's own command on this computer.
function cliEntry() {
  const candidates = [process.env.OPENCLAW_CLI_PATH];
  const running = process.argv[1] || "";
  if (/openclaw[\\/]dist[\\/]/i.test(running)) candidates.push(path.join(path.dirname(path.dirname(running)), "openclaw.mjs"));
  if (process.env.APPDATA) candidates.push(path.join(process.env.APPDATA, "npm", "node_modules", "openclaw", "openclaw.mjs"));
  candidates.push(
    path.join(os.homedir(), ".npm-global", "lib", "node_modules", "openclaw", "openclaw.mjs"),
    "/usr/local/lib/node_modules/openclaw/openclaw.mjs",
    "/opt/homebrew/lib/node_modules/openclaw/openclaw.mjs",
    "/usr/lib/node_modules/openclaw/openclaw.mjs",
  );
  return candidates.find((file) => file && fs.existsSync(file)) || null;
}

// Runs an OpenClaw command directly (never through a shell, so nothing in a message can run as a command).
function runOpenClaw(args, timeoutMs) {
  const entry = cliEntry();
  if (!entry) return Promise.reject(new Error("Couldn't find OpenClaw's command on this computer."));
  return new Promise((resolve, reject) => {
    execFile(process.execPath, [entry, ...args], { timeout: timeoutMs, windowsHide: true, maxBuffer: 1024 * 1024, env: { ...process.env, NO_COLOR: "1" } }, (err, stdout, stderr) => {
      if (err) reject(new Error((String(stderr || "").trim().split("\n").pop() || err.message).slice(0, 200)));
      else resolve(String(stdout));
    });
  });
}

// Apps set up in OpenClaw's config file. Instant to read, so pages open quickly.
function appsInConfig() {
  try {
    const config = JSON5.parse(fs.readFileSync(path.join(os.homedir(), ".openclaw", "openclaw.json"), "utf8"));
    return Object.entries(config?.channels || {})
      .filter(([, value]) => value && value.enabled !== false)
      .map(([id]) => id.toLowerCase());
  } catch {
    return [];
  }
}

// The address OpenClaw already knows for you on an app, from the allowlist you set up there,
// so you don't have to look it up. Only offered if it looks like a real address for that app.
export function suggestedTarget(channel) {
  try {
    const config = JSON5.parse(fs.readFileSync(path.join(os.homedir(), ".openclaw", "openclaw.json"), "utf8"));
    const app = config?.channels?.[channel] || {};
    const lists = [app.allowFrom, ...Object.values(app.accounts || {}).map((account) => account?.allowFrom)];
    for (const list of lists) {
      for (const entry of Array.isArray(list) ? list : []) {
        const value = String(entry).trim();
        if (value && value !== "*" && !checkTarget(channel, value)) return value;
      }
    }
  } catch {
    // no config, or nothing usable in it
  }
  return "";
}

// OpenClaw's own list of connected apps. Its command can take a few seconds to start,
// so it runs in the background and is remembered for a minute.
let fromCommand = { at: 0, apps: [], running: null };
function refreshFromCommand() {
  if (fromCommand.running || Date.now() - fromCommand.at < 60 * 1000) return fromCommand.running;
  fromCommand.running = runOpenClaw(["channels", "list", "--json"], 45 * 1000)
    .then((out) => {
      const json = JSON.parse(out.slice(out.indexOf("{")));
      fromCommand.apps = Object.keys(json.chat || {}).map((k) => k.split(":")[0].toLowerCase());
    })
    .catch((err) => console.error("[assistance] could not list OpenClaw's chat apps:", err?.message))
    .finally(() => {
      fromCommand.at = Date.now();
      fromCommand.running = null;
    });
  return fromCommand.running;
}

// The chat apps connected to this OpenClaw. Waits at most a few seconds the very first time.
export async function connectedApps() {
  const firstTime = fromCommand.at === 0;
  const pending = refreshFromCommand();
  if (firstTime && pending) await Promise.race([pending, new Promise((done) => setTimeout(done, 4000))]);
  return new Set([...appsInConfig(), ...fromCommand.apps]);
}

// Sends one message through one of OpenClaw's apps. One at a time, so a burst of alerts never
// starts many OpenClaw commands at once.
let queue = Promise.resolve();
export function sendViaApp(channel, target, text) {
  const problem = checkTarget(channel, target);
  if (problem) return Promise.reject(new Error(problem));
  const job = queue.then(() => runOpenClaw(["message", "send", "--channel", channel, `--target=${String(target).trim()}`, `--message=${text}`], 90 * 1000));
  queue = job.catch(() => {});
  return job;
}
