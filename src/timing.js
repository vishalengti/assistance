// How long Assistance's own checks take, so you can see it never slows your agent down.
// Kept in memory only: the last 500 checks of each kind.
const MAX = 500;
const samples = { before: [], after: [] };

export function recordTiming(kind, ms) {
  const list = samples[kind];
  if (!list || !Number.isFinite(ms)) return;
  list.push(ms);
  if (list.length > MAX) list.shift();
}

const average = (list) => list.reduce((sum, ms) => sum + ms, 0) / list.length;

// The average time Assistance adds to one action: its check before, plus its check after.
export function timingSummary() {
  if (samples.before.length === 0) return null;
  const perAction = average(samples.before) + (samples.after.length ? average(samples.after) : 0);
  return { perAction, count: samples.before.length };
}