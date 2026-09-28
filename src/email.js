import fs from "node:fs";
import dotenv from "dotenv";
import nodemailer from "nodemailer";
import { ENV_FILE } from "./config.js";

const REQUIRED = ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "DIGEST_TO"];

// Reads your email settings straight from .env, without placing them in the environment.
// That way, commands your agent runs can never see your email password.
function loadSettings() {
  const values = fs.existsSync(ENV_FILE) ? dotenv.parse(fs.readFileSync(ENV_FILE)) : {};
  const missing = REQUIRED.filter((name) => !values[name]);
  if (missing.length > 0) {
    throw new Error(`Missing from .env: ${missing.join(", ")}`);
  }
  return values;
}

export async function sendEmail(subject, text) {
  const settings = loadSettings();
  const port = Number(settings.SMTP_PORT);
  const transporter = nodemailer.createTransport({
    host: settings.SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: settings.SMTP_USER,
      pass: settings.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: `Assistance <${settings.SMTP_USER}>`,
    to: settings.DIGEST_TO,
    subject,
    text,
  });
}