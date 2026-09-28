import { SETTINGS } from "./settings.js";
import { sendEmail } from "./email.js";
import { sendTelegram } from "./telegram.js";

// Sends one message through every channel you chose in settings.
// If one channel fails, the others still go out.
export async function notify(subject, text) {
  const channels = SETTINGS.channels ?? ["email"];
  const jobs = [];
  if (channels.includes("telegram")) jobs.push(sendTelegram(`${subject}\n\n${text}`));
  if (channels.includes("email")) jobs.push(sendEmail(subject, text));

  const results = await Promise.allSettled(jobs);
  const failures = results.filter((result) => result.status === "rejected");
  for (const failure of failures) {
    console.error("[assistance] a channel could not deliver:", failure.reason?.message);
  }
  if (jobs.length > 0 && failures.length === jobs.length) {
    throw new Error("No channel could deliver the message.");
  }
}