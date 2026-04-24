import { chromium } from "playwright";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const CATEGORY = process.env.CATEGORY ?? "Politics";

const PROFILER_PREFIX = "[Profiler]";
const LINE_RE =
  /^\[Profiler\]\s+(?<id>\S+)\s+(?<phase>mount|update)\s+actual=(?<actual>[\d.]+)ms\s+base=(?<base>[\d.]+)ms\s+start=(?<start>[\d.]+)ms\s+commit=(?<commit>[\d.]+)ms$/;

function mean(values) {
  if (!values.length) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function fmt(n) {
  return `${n.toFixed(2)}ms`;
}

/** @typedef {{ actual: number; base: number; commit: number; phase: "mount" | "update" }} Entry */

/** @type {Record<string, Entry[]>} */
const byId = {};

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

page.on("console", (msg) => {
  const text = msg.text();
  if (!text.startsWith(PROFILER_PREFIX)) return;

  const m = text.match(LINE_RE);
  if (!m?.groups) return;

  const id = m.groups.id;
  const phase = /** @type {"mount" | "update"} */ (m.groups.phase);
  const actual = Number(m.groups.actual);
  const base = Number(m.groups.base);
  const commit = Number(m.groups.commit);

  (byId[id] ??= []).push({ actual, base, commit, phase });
});

console.log(`Visiting ${BASE_URL}/events and clicking category "${CATEGORY}"...`);

await page.goto(`${BASE_URL}/events`, { waitUntil: "networkidle" });
await page.getByRole("button", { name: CATEGORY, exact: true }).click();

// Let transitions/fetches settle and logs flush.
await page.waitForTimeout(1500);

await browser.close();

const summary = Object.fromEntries(
  Object.entries(byId).map(([id, entries]) => {
    const updates = entries.filter((e) => e.phase === "update");
    const mounts = entries.filter((e) => e.phase === "mount");

    return [
      id,
      {
        mounts: mounts.length,
        updates: updates.length,
        update_actual_avg: mean(updates.map((e) => e.actual)),
        update_base_avg: mean(updates.map((e) => e.base)),
        update_commit_avg: mean(updates.map((e) => e.commit)),
      },
    ];
  })
);

console.log("---- Profiler summary ----");
for (const [id, s] of Object.entries(summary)) {
  console.log(
    `${id}: updates=${s.updates} mounts=${s.mounts} ` +
      `actual_avg=${fmt(s.update_actual_avg)} base_avg=${fmt(s.update_base_avg)} commit_avg=${fmt(s.update_commit_avg)}`
  );
}

