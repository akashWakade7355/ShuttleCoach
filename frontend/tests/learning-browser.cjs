const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { join } = require('node:path');

const base = process.env.SHUTTLE_QA_URL || 'http://localhost:8104';
const capture = process.env.SHUTTLE_QA_CAPTURE_DIR;
const learningKey = 'shuttlecoach:learning:v1';
const journalKey = 'shuttlecoach:journal:v1';
const heading = (page, name) => page.getByRole('heading', { name, exact: true });
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });
const shot = (page, name) => capture && page.screenshot({ path: join(capture, name + '.png') });

async function openLesson(page, name, action = 'Start lesson') {
  await button(page, new RegExp('Lesson [0-9]+, ' + name)).click();
  await button(page, action).click();
  await heading(page, name).waitFor();
}

async function finishReading(page, otherCards = 0) {
  for (let index = 0; index < otherCards; index++) await button(page, 'Continue lesson').click();
  await button(page, 'Finish reading').click();
}

async function completeLesson(page, name) {
  await button(page, 'Complete lesson').click();
  await heading(page, name).waitFor();
  await button(page, 'Return to your journey').click();
  await heading(page, 'Your Journey').waitFor();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.SHUTTLE_CHROME_PATH || undefined });
  try {
    for (const width of [320, 360, 390, 430, 603]) {
      const page = await browser.newPage({
        viewport: { width, height: 844 }, deviceScaleFactor: width === 390 ? 2 : 1,
        isMobile: true, hasTouch: true, reducedMotion: width === 430 ? 'no-preference' : 'reduce',
      });
      const errors = [];
      page.on('pageerror', (error) => {
        errors.push(error.message);
        console.error(error.message);
      });
      await page.goto(base + '/training-hub');
      await button(page, /Welcome to badminton, Ready to start/).waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      await shot(page, 'map-' + width);
      assert.deepEqual(errors, []);
      if (width !== 390) {
        await page.close();
        continue;
      }

      await button(page, /Meet your racket, Locked/).click();
      await page.getByText('Complete Welcome to badminton to unlock this stop.').waitFor();
      assert.equal(await button(page, 'Start lesson').count(), 0);
      await button(page, 'Close lesson preview').click();

      for (const name of ['The First Step', 'Find Your Footing', 'Master Your Shots',
        'Own the Court', 'Game Intelligence', 'The Championship Arena']) {
        const landmark = heading(page, name);
        await landmark.scrollIntoViewIfNeeded();
        const bounds = await landmark.boundingBox();
        assert.ok(bounds.y >= 0 && bounds.y < 844);
      }
      await button(page, 'Return to current lesson').waitFor();
      await shot(page, 'arena-map');
      await button(page, /Partner drill/).click();
      await page.getByText('Partner needed · Racket, Shuttle', { exact: true }).waitFor();
      await page.getByText('Coming soon', { exact: true }).waitFor();
      await button(page, 'Close lesson preview').click();
      await button(page, 'Return to current lesson').click();
      await button(page, 'Return to current lesson').waitFor({ state: 'hidden' });
      const returned = await heading(page, 'Your Journey').boundingBox();
      assert.ok(returned.y >= 0 && returned.y < 844);

      await button(page, 'Lesson list').click();
      await button(page, 'Show map').waitFor();
      await button(page, 'Show map').click();
      await button(page, /Welcome to badminton, Ready to start/).click();
      await shot(page, 'preview');
      await button(page, 'Start lesson').click();
      await heading(page, 'One shuttle, two sides').waitFor();
      await button(page, 'Continue lesson').click();
      await heading(page, 'Your first goal').waitFor();
      await page.reload();
      await heading(page, 'Your first goal').waitFor();
      await finishReading(page);
      await completeLesson(page, 'Welcome to badminton');

      await openLesson(page, 'Welcome to badminton', 'Review lesson');
      await heading(page, 'One shuttle, two sides').waitFor();
      await button(page, 'Back to journey').click();

      await openLesson(page, 'Meet your racket');
      await finishReading(page, 1);
      await button(page, 'The handle').click();
      await page.getByText('Try another answer.').waitFor();
      assert.ok(await button(page, 'Complete lesson').isDisabled());
      await button(page, 'The string bed').click();
      await completeLesson(page, 'Meet your racket');

      await openLesson(page, 'Read the court lines');
      await button(page, 'Court diagram: Doubles').click();
      await page.getByLabel('Doubles court, applicable sidelines highlighted').waitFor();
      await shot(page, 'lesson');
      await finishReading(page, 1);
      await button(page, 'The narrower pair').click();
      await button(page, 'In').click();
      await completeLesson(page, 'Read the court lines');

      await openLesson(page, 'Try two basic grips');
      await finishReading(page, 1);
      await button(page, 'Keeping the fingers relaxed').click();
      await completeLesson(page, 'Try two basic grips');

      await openLesson(page, 'Ready, move, recover');
      await finishReading(page, 1);
      await button(page, 'Start guided drill').click();
      await heading(page, 'Guided shadow practice').waitFor();
      await shot(page, 'guide-ready');
      await button(page, 'Start practice').click();
      await button(page, 'Pause').waitFor({ timeout: 14000 });
      await button(page, 'Stop').click();
      await button(page, 'Stop session').click();
      await heading(page, 'Practice stopped').waitFor();
      await button(page, 'Return to lesson').click();
      assert.ok(await button(page, 'Complete lesson').isDisabled());
      await button(page, 'Start guided drill').click();
      await button(page, 'Start practice').click();
      await heading(page, 'Practice complete').waitFor({ timeout: 50000 });
      await button(page, 'Return to lesson').click();
      await button(page, 'Reflection: Comfortable').click();
      await completeLesson(page, 'Ready, move, recover');

      await openLesson(page, 'Find a soft touch');
      await finishReading(page, 1);
      assert.ok(await button(page, 'Complete lesson').isDisabled());
      await button(page, 'I tried this drill').click();
      await completeLesson(page, 'Find a soft touch');

      await openLesson(page, 'Foundation challenge');
      await finishReading(page);
      await button(page, 'Recover to base').click();
      await button(page, 'Keep enough relaxation to adjust').click();
      await button(page, 'Complete lesson').click();
      await page.getByText('WORLD COMPLETE', { exact: true }).waitFor();
      await shot(page, 'world-complete');
      await button(page, 'Return to your journey').click();
      await button(page, /Find your split-step, Ready to start/).waitFor();
      await button(page, 'Return to current lesson').waitFor({ state: 'hidden' });
      await shot(page, 'next-world');
      await page.reload();
      await button(page, /Find your split-step, Ready to start/).waitFor();
      const saved = await page.evaluate(([learning, journal]) => ({
        learning: JSON.parse(localStorage.getItem(learning)), journal: JSON.parse(localStorage.getItem(journal)),
      }), [learningKey, journalKey]);
      assert.equal(saved.learning.lessons['first-shadow'].reflection, 'Comfortable');
      assert.ok(saved.learning.lessons['foundation-challenge'].completedAt);
      assert.equal(saved.journal.records.filter(({ learning }) => learning?.lessonId === 'first-shadow').length, 2);
      assert.ok(saved.journal.records.some(({ id, status }) => id === saved.learning.lessons['first-shadow'].practiceSessionId && status === 'complete'));
      assert.deepEqual(errors, []);
      await page.close();
    }

    const corrupt = await browser.newPage();
    await corrupt.goto(base + '/learning-lesson?id=racket');
    await corrupt.getByText('Complete Welcome to badminton to unlock this lesson.').waitFor();
    await corrupt.evaluate((key) => localStorage.setItem(key, '{broken'), learningKey);
    await corrupt.goto(base + '/training-hub');
    await button(corrupt, 'Retry progress').click();
    await button(corrupt, 'Retry progress').waitFor();
    assert.equal(await corrupt.evaluate((key) => localStorage.getItem(key), learningKey), '{broken');
    await corrupt.close();
    console.log('Learning flow passed at five widths, including guided completion, early stop, interrupted progress, and world unlock.');
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
