const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const plan = {
  players: [1, 2, 5, 6],
  opponents: [1, 2],
  shots: ["Clear", "Drop Shot", "Smash"],
  reps: 8,
  active: 5,
  rest: 3,
  ready: 5,
};
const today = new Date();
const record = (
  id,
  days,
  hour,
  seconds,
  timedReps,
  status = "complete",
  level,
) => ({
  id,
  date: new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - days,
    hour,
  ).toISOString(),
  plan: { ...plan, ...(level ? { level } : {}) },
  seconds,
  timedReps,
  status,
});
const fixture = {
  preferences: { reduceMotion: true },
  records: [
    record("first", 0, 4, 66, 8),
    record("second", 0, 2, 64, 8),
    record("third", 1, 8, 35, 4),
    record("stopped", 3, 9, 12, 0, "stopped", "L1"),
    record("fourth", 4, 8, 73, 8),
    record("fifth", 5, 8, 87, 8),
    record("archive", 34, 8, 55, 8),
    record("last-year", 400, 8, 42, 4),
  ],
};
const { join } = require("node:path");
const base = process.env.SHUTTLE_QA_URL || "http://localhost:8104";
const capture = process.env.SHUTTLE_QA_CAPTURE_DIR;
const capturePage = (page, name) =>
  capture && page.screenshot({ path: join(capture, name) });
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.SHUTTLE_CHROME_PATH || undefined,
  });
  try {
    for (const width of [320, 360, 390, 430, 603]) {
      const page = await browser.newPage({
        viewport: { width, height: 844 },
        deviceScaleFactor: width === 390 ? 2 : 1,
        isMobile: true,
        hasTouch: true,
        reducedMotion: "reduce",
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.addInitScript((data) => {
        if (!localStorage.getItem("shuttlecoach:journal:v1"))
          localStorage.setItem("shuttlecoach:journal:v1", JSON.stringify(data));
      }, fixture);
      await page.goto(base + "/history");
      await page
        .getByRole("heading", { name: "Your Journey.", exact: true })
        .waitFor();
      await page
        .getByRole("heading", { name: "7-day activity", exact: true })
        .waitFor();
      await page.getByRole("button", { name: "Week", exact: true }).waitFor();
      await capturePage(page, "after-" + width + ".png");
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
      assert.deepEqual(errors, []);
      if (width !== 390) {
        await page.close();
        continue;
      }
      await page
        .getByRole("heading", { name: "Recent sessions", exact: true })
        .scrollIntoViewIfNeeded();
      await capturePage(page, "recent.png");
      const bar = page.getByRole("button", {
        name: /2m 10s, 2 sessions, 16 app-timed repetitions/,
      });
      await bar.focus();
      await page.keyboard.press("Enter");
      assert.equal(await bar.getAttribute("aria-pressed"), "true");
      await page.getByRole("button", { name: "Explore sessions" }).click();
      await page.getByRole("heading", { name: "Training log" }).waitFor();
      assert.equal(
        await page
          .getByRole("button", { name: /Shadow practice.*Completed/ })
          .count(),
        2,
      );
      await page.getByRole("button", { name: /Shadow practice.*1:06/ }).click();
      await page.getByRole("heading", { name: "Practice complete" }).waitFor();
      await page.getByRole("button", { name: "Back to history" }).click();
      await page.getByRole("heading", { name: "Training log" }).waitFor();
      await page.getByRole("button", { name: "Date range: All dates" }).click();
      await page
        .getByRole("button", { name: "Session status: Stopped early" })
        .click();
      await page
        .getByRole("button", { name: /Medium shadow practice.*0 timed reps/ })
        .waitFor();
      assert.equal(
        await page
          .getByRole("button", { name: /Shadow practice.*Completed/ })
          .count(),
        0,
      );
      await page.getByRole("button", { name: "Difficulty: Easy" }).click();
      await page.getByText("No sessions match these filters.").waitFor();
      await page.getByRole("button", { name: "Difficulty: Medium" }).click();
      await page
        .getByRole("button", { name: /Medium shadow practice.*0 timed reps/ })
        .waitFor();
      await capturePage(page, "log.png");
      await page.getByRole("button", { name: "Back to journal" }).click();
      await page.getByRole("heading", { name: "Your Journey." }).waitFor();
      for (const [name, title] of [
        ["Month", "Monthly activity"],
        ["Year", "Yearly activity"],
        ["Lifetime", "Lifetime activity"],
      ]) {
        await page.getByRole("button", { name, exact: true }).click();
        await page.getByRole("heading", { name: title, exact: true }).waitFor();
      }
      await page.getByText("8 sessions logged.", { exact: false }).waitFor();
      await page.getByRole("button", { name: "Week", exact: true }).click();
      await page.getByRole("button", { name: "Previous period" }).click();
      await page
        .getByText("No sessions were recorded in this period.")
        .waitFor();
      await page.getByRole("button", { name: "See lifetime activity" }).click();
      await page.getByRole("heading", { name: "Lifetime activity" }).waitFor();
      await page.reload();
      await page
        .getByRole("button", { name: /Shadow practice.*1:06/ })
        .waitFor();
      await page.getByRole("button", { name: "View all sessions" }).click();
      await page.getByRole("heading", { name: "Training log" }).waitFor();
      assert.deepEqual(errors, []);
      await page.close();
    }
    const simple = await browser.newPage();
    await simple.goto(base + "/history");
    await simple
      .getByRole("heading", { name: "Your journey starts here." })
      .waitFor();
    await simple.evaluate(() =>
      localStorage.setItem("shuttlecoach:journal:v1", "{broken"),
    );
    await simple.reload();
    await simple
      .getByRole("heading", { name: "Journal unavailable" })
      .waitFor();
    await simple.getByRole("button", { name: "Retry" }).click();
    await simple
      .getByRole("heading", { name: "Journal unavailable" })
      .waitFor();
    assert.equal(
      await simple.evaluate(() =>
        localStorage.getItem("shuttlecoach:journal:v1"),
      ),
      "{broken",
    );
    await simple.evaluate(
      (data) =>
        localStorage.setItem(
          "shuttlecoach:journal:v1",
          JSON.stringify({ ...data, records: data.records.slice(0, 1) }),
        ),
      fixture,
    );
    await simple.getByRole("button", { name: "Retry" }).click();
    await simple.getByText("1 training day. 1 session logged.").waitFor();
    const legacy = await browser.newPage();
    await legacy.addInitScript((data) => {
      const oldest = {
        ...data.records[0],
        date: "unknown",
        seconds: null,
        timedReps: null,
      };
      localStorage.setItem(
        "shuttlecoach:journal:v1",
        JSON.stringify({ ...data, records: [oldest] }),
      );
    }, fixture);
    await legacy.goto(base + "/history");
    await legacy.getByRole("button", { name: "See lifetime activity" }).click();
    await legacy.getByRole("heading", { name: "DATE UNAVAILABLE" }).waitFor();
    await legacy.getByRole("button", { name: /Rep count unavailable/ }).click();
    await legacy.getByText("Date unavailable", { exact: true }).waitFor();
    await legacy.getByRole("heading", { name: "Practice complete" }).waitFor();
    await legacy.close();
    console.log(
      "Five viewport layouts, period and chart controls, log filters, Debrief back navigation, persistence and retry passed.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
