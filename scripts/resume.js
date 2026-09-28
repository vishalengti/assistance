import fs from "node:fs";
import { PAUSE_FILE } from "../src/config.js";

if (fs.existsSync(PAUSE_FILE)) {
  fs.unlinkSync(PAUSE_FILE);
  console.log("Your agent can act again.");
} else {
  console.log("Your agent wasn't paused.");
}