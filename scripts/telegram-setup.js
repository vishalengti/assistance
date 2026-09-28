import fs from "node:fs";
import dotenv from "dotenv";
import { ENV_FILE } from "../src/config.js";

// Finds your chat ID after you've sent your bot a message.
const values = fs.existsSync(ENV_FILE) ? dotenv.parse(fs.readFileSync(ENV_FILE)) : {};
if (!values.TELEGRAM_BOT_TOKEN) {
  console.log("Add TELEGRAM_BOT_TOKEN to your .env file first.");
  process.exit(1);
}
const api = `https://api.telegram.org/bot${values.TELEGRAM_BOT_TOKEN}`;

// First, check which bot this token belongs to.
const me = await (await fetch(`${api}/getMe`)).json();
if (!me.ok) {
  console.log("Telegram rejected the token. Check TELEGRAM_BOT_TOKEN in .env.");
  process.exit(1);
}
const username = me.result.username;
console.log(`Your token belongs to the bot @${username}`);

// Then look for messages you've sent it.
const data = await (await fetch(`${api}/getUpdates`)).json();
const chats = new Map();
for (const update of data.result ?? []) {
  const chat = update.message?.chat ?? update.my_chat_member?.chat;
  if (chat) chats.set(chat.id, chat.first_name ?? chat.title ?? "");
}

if (chats.size === 0) {
  console.log(`No messages found yet. In Telegram, open https://t.me/${username}, press Start, send "hi", then run this again.`);
} else {
  for (const [id, name] of chats) console.log(`Chat ID for ${name}: ${id}`);
}