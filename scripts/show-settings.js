import { SETTINGS } from "../src/settings.js";

// Shows the settings Assistance is using right now, read from OpenClaw's config.
console.log("Assistance settings:");
for (const [name, value] of Object.entries(SETTINGS)) {
  console.log(`  ${name}: ${JSON.stringify(value)}`);
}
console.log("\nChange one with: openclaw config set plugins.entries.assistance.config.<name> <value>");