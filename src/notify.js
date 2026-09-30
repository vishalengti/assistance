import { SETTINGS } from "./settings.js";
import { sendEmail } from "./email.js";
import { sendTelegram } from "./telegram.js";

// Sends one message through every channel you chose in settings.
// If one channel fails, the others still go out. Returns the channels that delivered.
export async function notify(subject, text) {
  const channels = SETTINGS.channels ?? ["email"];
  const jobs = [];
  if (channels.includes("telegram")) jobs.push(["telegram", sendTelegram(`${subject}\n\n${text}`)]);
  if (channels.includes("email")) jobs.push(["email", sendEmail(subject, text)]);

  const results = await Promise.allSettled(jobs.map(([, job]) => job));
  const delivered = [];
  results.forEach((result, i) => {
    if (result.status === "fulfilled") delivered.push(jobs[i][0]);
    else console.error("[assistance] a channel could not deliver:", result.reason?.message);
  });
  if (jobs.length > 0 && delivered.length === 0) {
    throw new Error("No channel could deliver the message.");
  }
  return delivered;
}