import fs from "node:fs";
import dotenv from "dotenv";
import { ENV_FILE } from "./config.js";

// Reads the bot details straight from .env, without placing them in the environment.
function loadBot() {
  const values = fs.existsSync(ENV_FILE) ? dotenv.parse(fs.readFileSync(ENV_FILE)) : {};
  if (!values.TELEGRAM_BOT_TOKEN || !values.TELEGRAM_CHAT_ID) {
    throw new Error("Missing from .env: TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID");
  }
  return values;
}

// Sends one message to your phone through your own Telegram bot.
export async function sendTelegram(text) {
  const bot = loadBot();
  const response = await fetch(`https://api.telegram.org/bot${bot.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: bot.TELEGRAM_CHAT_ID, text: text.slice(0, 4000) }),
  });
  if (!response.ok) {
    throw new Error(`Telegram refused the message (${response.status}): ${await response.text()}`);
  }
}