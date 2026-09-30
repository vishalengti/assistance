import { SETTINGS } from "./settings.js";
import { sendEmail } from "./email.js";
import { sendTelegram } from "./telegram.js";
import { sendViaApp } from "./channels.js";

// Sends one message everywhere you chose in settings: the chat apps connected to your OpenClaw,
// plus Assistance's own Telegram bot and email. If one fails, the others still go out.
// Returns the places that delivered.
export async function notify(subject, text) {
  const channels = SETTINGS.channels ?? ["email"];
  const jobs = [];
  for (const app of SETTINGS.apps || []) {
    if (app.on === false) continue;
    jobs.push([`app:${app.channel}`, sendViaApp(app.channel, app.target, `${subject}\n\n${text}`)]);
  }
  if (channels.includes("telegram")) jobs.push(["telegram", sendTelegram(`${subject}\n\n${text}`)]);
  if (channels.includes("email")) jobs.push(["email", sendEmail(subject, text)]);

  const results = await Promise.allSettled(jobs.map(([, job]) => job));
  const delivered = [];
  results.forEach((result, i) => {
    if (result.status === "fulfilled") delivered.push(jobs[i][0]);
    else console.error(`[assistance] ${jobs[i][0]} could not deliver:`, result.reason?.message);
  });
  if (jobs.length > 0 && delivered.length === 0) {
    throw new Error("No channel could deliver the message.");
  }
  return delivered;
}