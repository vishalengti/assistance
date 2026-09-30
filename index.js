import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";
import { refreshFromFile } from "./src/settings.js";
import { recordAction, shrinkParams } from "./src/logger.js";
import { watchAction, watchAiUsage } from "./src/alerts.js";
import { countAiRequest } from "./src/usage.js";
import { decideBeforeAction } from "./src/approvals.js";
import { createDashboardHandler } from "./src/dashboard.js";
import { recordTiming } from "./src/timing.js";

// Before each action, pick up any settings change saved in OpenClaw's config file.
// Read from the file itself, because OpenClaw's in-memory copy can lag behind.
function refreshSettings() {
  refreshFromFile();
}

export default definePluginEntry({
  id: "assistance",
  name: "Assistance",
  description: "Watches your AI agent, asks before risky actions, alerts you, and sends a daily plain-English summary.",
  register(api) {
    // Assistance's dashboard: a local page, protected by its own private link.
    try {
      api.registerHttpRoute({ path: "/plugins/assistance", auth: "plugin", match: "prefix", handler: createDashboardHandler(api) });
    } catch (err) {
      console.error("[assistance] could not add the dashboard page:", err?.message);
    }

    // Runs right before every tool call: risky actions wait for your approval.
    api.on("before_tool_call", (event, ctx) => {
      const started = performance.now();
      try {
        refreshSettings(event);
        return decideBeforeAction({
          time: new Date().toISOString(),
          agent: ctx?.agentId,
          tool: event?.toolName ?? "unknown",
          kind: ctx?.toolKind,
          session: ctx?.sessionKey,
          params: event?.params ?? {},
        });
      } catch (err) {
        console.error("[assistance] could not check an action before it ran:", err?.message);
        return undefined;
      } finally {
        recordTiming("before", performance.now() - started);
      }
    });

    // Runs every time the agent finishes using a tool.
    api.on("after_tool_call", (event, ctx) => {
      const started = performance.now();
      try {
        refreshSettings(event);
        const base = {
          time: new Date().toISOString(),
          agent: ctx?.agentId,
          tool: event?.toolName ?? "unknown",
          kind: ctx?.toolKind,
          trigger: ctx?.trigger,
          session: ctx?.sessionKey,
          ok: !event?.error,
          error: event?.error ? String(event.error).slice(0, 200) : undefined,
          ms: typeof event?.durationMs === "number" ? Math.round(event.durationMs) : undefined,
        };
        // The log keeps only a short, safe preview. The rules see the full action.
        recordAction({ ...base, params: shrinkParams(event?.params) });
        watchAction({ ...base, params: event?.params ?? {} });
      } catch (err) {
        // A problem in Assistance must never break the agent itself.
        console.error("[assistance] could not check an action:", err?.message);
      } finally {
        recordTiming("after", performance.now() - started);
      }
    });

    // Runs after every request your agent sends to an AI provider.
    // It only learns which provider answered and whether it worked, never what was said.
    api.on("model_call_ended", (event) => {
      try {
        refreshSettings(event);
        const provider = String(event?.provider ?? "unknown");
        const succeeded = !event?.outcome || event.outcome === "completed";
        const count = countAiRequest(provider, succeeded);
        if (succeeded) watchAiUsage(provider, count);
      } catch (err) {
        console.error("[assistance] could not count an AI request:", err?.message);
      }
    });
  },
});