import { sendReport } from "../src/report.js";

// Runs every morning from Task Scheduler ("Assistance Digest").
try {
  const report = await sendReport();
  console.log(report);
  console.log("\nDigest sent.");
} catch (err) {
  console.error("\nDigest failed:", err.message);
  process.exitCode = 1;
}