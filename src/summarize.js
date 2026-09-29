// Plain-English names for common OpenClaw tools.
// Tools not listed here still appear, just under their own name.
const FRIENDLY_NAMES = {
  exec: "ran a command",
  read: "read a file",
  write: "wrote a file",
  edit: "edited a file",
  apply_patch: "changed files",
  ls: "listed files",
  web_search: "searched the web",
  web_fetch: "opened a web page",
  browser: "used the browser",
  message: "sent a message",
  image_generate: "used image generation",
  cron: "used the scheduler",
};

// Code Mode: the agent writes a tiny script to call its other tools.
// Those tools get logged on their own, so the script itself isn't counted as an action.
export function isScript(action) {
  return action.kind === "code_mode_exec" ||
    (action.tool === "exec" && typeof action.params?.code === "string");
}

export function describe(action) {
  if (isScript(action)) return "ran a small script";
  return FRIENDLY_NAMES[action.tool] ?? `used the "${action.tool}" tool`;
}

function plural(count, word) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

// Why Assistance stopped an action, or null if Assistance didn't stop it.
export function blockedReason(action) {
  const error = String(action.error ?? "");
  if (/paused this agent/i.test(error)) return "paused";
  if (/denied by user/i.test(error)) return "denied";
  if (/approval/i.test(error) && /(timed out|timeout|expired)/i.test(error)) return "unanswered";
  if (/approval (unavailable|cancel)/i.test(error)) return "noone";
  return null;
}

// True when the action happened in a background run, like the heartbeat or a scheduled task.
export function isBackground(action) {
  if (action.trigger) return !["user", "manual"].includes(action.trigger);
  return /heartbeat|cron/i.test(`${action.error ?? ""} ${action.session ?? ""}`);
}

// Keeps only the last 24 hours, so time zones never cut part of a day off.
export function fromLast24Hours(items) {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  return items.filter((item) => Date.parse(item.time) >= cutoff);
}

// Turns the day's actions and approvals into a short, readable report.
export function buildSummary(actions, approvals = []) {
  if (actions.length === 0 && approvals.length === 0) {
    return "Your agent took no actions in the last 24 hours.";
  }

  const done = actions.filter((a) => a.ok !== false && !isScript(a));
  const scripts = actions.filter((a) => a.ok !== false && isScript(a));
  const failed = actions.filter((a) => a.ok === false);
  const blocked = failed.filter((a) => blockedReason(a));
  const otherFailures = failed.filter((a) => !blockedReason(a));
  const background = actions.filter(isBackground);
  const approved = approvals.filter((a) => a.decision === "allow-once" || a.decision === "allow-always");
  const sections = [];

  // 1. What it completed
  if (done.length > 0) {
    const counts = {};
    for (const a of done) {
      const label = describe(a);
      counts[label] = (counts[label] ?? 0) + 1;
    }
    const lines = Object.entries(counts)
      .sort((x, y) => y[1] - x[1])
      .map(([label, count]) => `  ${label}: ${plural(count, "time")}`);
    sections.push(`In the last 24 hours your agent completed ${plural(done.length, "action")}:\n${lines.join("\n")}`);
  } else {
    sections.push("In the last 24 hours your agent completed no actions.");
  }
  if (scripts.length > 0) {
    sections.push(`Behind the scenes, it ran ${plural(scripts.length, "small script")} to coordinate its tools.`);
  }

  // 2. What you approved
  if (approved.length > 0) {
    sections.push(`You approved ${plural(approved.length, "action")} when it asked first.`);
  }

  // 3. What Assistance blocked, and why
  if (blocked.length > 0) {
    const reasons = { denied: 0, noone: 0, unanswered: 0, paused: 0 };
    for (const a of blocked) reasons[blockedReason(a)] += 1;
    const lines = [];
    if (reasons.denied) lines.push(`  ${reasons.denied} denied by you`);
    if (reasons.noone) lines.push(`  ${reasons.noone} refused because nobody was there to approve`);
    if (reasons.unanswered) lines.push(`  ${reasons.unanswered} refused because nobody answered in time`);
    if (reasons.paused) lines.push(`  ${reasons.paused} stopped while your agent was paused`);
    sections.push(`Assistance blocked ${plural(blocked.length, "action")}:\n${lines.join("\n")}`);
  }

  // 4. Background runs
  if (background.length > 0) {
    const stopped = background.filter((a) => blockedReason(a)).length;
    sections.push(
      `${plural(background.length, "action")} happened in background runs, with nobody watching` +
        (stopped ? `. Assistance blocked ${stopped} of them.` : ".")
    );
  }

  // 5. Other failures
  if (otherFailures.length > 0) {
    const examples = otherFailures.slice(0, 3).map((a) => {
      const when = new Date(a.time).toLocaleTimeString();
      const why = String(a.error ?? "no reason given").split(/(?<=[.!?])\s/)[0].slice(0, 100);
      return `  ${when}: ${describe(a)} (${why})`;
    });
    sections.push(`${plural(otherFailures.length, "action")} failed for other reasons:\n${examples.join("\n")}`);
  }

  return sections.join("\n\n");
}