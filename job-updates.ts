import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const interval = 15 * 60_000;
const state = globalThis as typeof globalThis & { eassdJobTimer?: NodeJS.Timeout };

export function startJobUpdates() {
  if (state.eassdJobTimer || process.env.EASSD_JOB_REFRESH === "off") return;
  function schedule(delay: number) {
    state.eassdJobTimer = setTimeout(update, delay);
    state.eassdJobTimer.unref();
  }
  function update() {
    let last = 0;
    try {
      last = Date.parse(JSON.parse(readFileSync("content/board.json", "utf8")).updated);
    } catch {
      // A missing snapshot needs an immediate refresh.
    }
    const age = Date.now() - last;
    if (age >= 0 && age < interval) return schedule(interval - age);
    const started = Date.now();
    execFile(process.execPath, [join(process.cwd(), "refresh-jobs.mjs")],
      { windowsHide: true, timeout: 5 * 60_000 },
      (error, output) => {
        if (error) console.warn("Job refresh failed. Keeping previous listings.", error.message);
        else console.info(output.trim());
        schedule(error ? 5 * 60_000 : Math.max(1000, interval - (Date.now() - started)));
      });
  }
  console.info("EASSD job refresh enabled every 15 minutes.");
  schedule(1000);
}
