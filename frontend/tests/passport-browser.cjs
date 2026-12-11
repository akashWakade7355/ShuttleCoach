const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { join } = require('node:path');

const base = process.env.SHUTTLE_QA_URL || 'http://localhost:8107';
const capture = process.env.SHUTTLE_QA_CAPTURE_DIR;
const passportKey = 'shuttlecoach:passport:v1';
const journalKey = 'shuttlecoach:journal:v1';
const learningKey = 'shuttlecoach:learning:v1';

const plan = { players: [1, 2], opponents: [5, 6], shots: ['Net Shot'], reps: 12, active: 5, rest: 4, ready: 5 };
const date = new Date();
const yesterday = new Date(date);
yesterday.setDate(date.getDate() - 1);
const stored = {
  [passportKey]: { schema: 1, identity: { name: 'Asha Rao', avatar: 'Racket', hand: 'Left-handed', experience: 'Beginner' }, seen: null },
  [journalKey]: { preferences: { goal: 5 }, records: [
    { id: 'a', date: date.toISOString(), plan, seconds: 65, timedReps: 10, status: 'complete' },
    { id: 'b', date: date.toISOString(), plan, seconds: 45, timedReps: 4, status: 'stopped' },
    { id: 'c', date: yesterday.toISOString(), plan, seconds: 35, timedReps: 7, status: 'complete' },
  ] },
  [learningKey]: { schema: 1, lessons: { welcome: { version: 1, reviewed: 2, correct: [], completedAt: date.toISOString() } } },
};

const heading = (page, name) => page.getByRole('heading', { name, exact: true });
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });
const screenshot = (page, name) => capture && page.screenshot({ path: join(capture, name + '.png') });

async function seed(page, data) {
  await page.addInitScript((stored) => {
    for (const [key, value] of Object.entries(stored)) {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(value));
    }
  }, data);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.SHUTTLE_CHROME_PATH || undefined });
  try {
    for (const width of [320, 360, 390, 430, 603]) {
      const page = await browser.newPage({
        viewport: { width, height: 844 }, deviceScaleFactor: width === 390 ? 2 : 1, isMobile: true,
        hasTouch: true, reducedMotion: width === 430 ? 'no-preference' : 'reduce',
      });
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await seed(page, stored);
      await page.goto(base + '/profile');
      await heading(page, 'Asha Rao').waitFor();
      await page.getByText('2m 25s', { exact: true }).waitFor();
      await page.getByText('1 of 7 playable lessons in this world', { exact: true }).waitFor();
      await page.getByText('1 of 8 playable lessons overall', { exact: true }).waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert.equal(await page.getByText('New in your collection', { exact: true }).count(), 0);
      await screenshot(page, 'profile-' + width);
      if (width !== 390) {
        assert.deepEqual(errors, []);
        await page.close();
        continue;
      }

      await heading(page, 'My Learning Journey').scrollIntoViewIfNeeded();
      await screenshot(page, 'learning-achievements');
      await button(page, 'View all achievements').click();
      await heading(page, 'Achievements').waitFor();
      await heading(page, 'Unlocked').waitFor();
      await heading(page, 'In progress').waitFor();
      await heading(page, 'Locked').waitFor();
      await screenshot(page, 'collection');
      await button(page, /On the Move, In progress, 21 \/ 100/).click();
      await page.getByRole('dialog', { name: 'On the Move' }).waitFor();
      await page.getByText('Accumulate 100 app-timed repetitions across saved practice sessions.', { exact: true }).last().waitFor();
      await screenshot(page, 'badge');
      await button(page, 'Close dialog').click();
      await button(page, 'Back to profile').click();

      await button(page, 'Edit profile').click();
      const name = page.getByRole('textbox', { name: 'Display name' });
      await name.fill('x'.repeat(33));
      assert.ok(await button(page, 'Save profile').isDisabled());
      await name.fill('Cancelled edit');
      await button(page, 'Cancel').click();
      await heading(page, 'Asha Rao').waitFor();
      await button(page, 'Edit profile').click();
      await name.fill('  Amrita   Sen  ');
      await button(page, 'Avatar: Court').click();
      await button(page, 'Dominant hand: Right-handed').click();
      await button(page, 'Experience: Intermediate').click();
      await screenshot(page, 'edit');
      await button(page, 'Save profile').click();
      await heading(page, 'Amrita Sen').waitFor();

      await button(page, 'Open settings').click();
      await heading(page, 'Profile & settings').waitFor();
      await page.getByRole('switch', { name: 'Voice guidance' }).click();
      await page.getByRole('switch', { name: 'Reduce motion' }).click();
      await button(page, 'Weekly goal: 2 / week').click();
      await button(page, 'Court perspective: Coach').click();
      await screenshot(page, 'settings');
      await page.reload();
      assert.ok(!(await page.getByRole('switch', { name: 'Voice guidance' }).isChecked()));
      assert.ok(await page.getByRole('switch', { name: 'Reduce motion' }).isChecked());
      assert.equal(await button(page, 'Weekly goal: 2 / week').getAttribute('aria-pressed'), 'true');
      await button(page, 'Back to profile').click();
      await heading(page, 'Amrita Sen').waitFor();
      await page.getByText('Intermediate · Self-reported', { exact: true }).waitFor();
      await page.getByText('Right-handed · Intermediate', { exact: true }).waitFor();
      await button(page, 'Continue learning').click();
      await heading(page, 'Your Journey').waitFor();
      await button(page, /Meet your racket, Ready to start/).waitFor();
      assert.deepEqual(errors, []);
      await page.close();
    }

    const fresh = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true });
    await fresh.goto(base + '/profile');
    await heading(fresh, 'Your badminton story starts here.').waitFor();
    await fresh.waitForFunction((key) => Array.isArray(JSON.parse(localStorage.getItem(key))?.seen), passportKey);
    await screenshot(fresh, 'empty');
    await button(fresh, 'Continue learning').click();
    await button(fresh, /Welcome to badminton, Ready to start/).click();
    await button(fresh, 'Start lesson').click();
    await button(fresh, 'Continue lesson').click();
    await button(fresh, 'Finish reading').click();
    await button(fresh, 'Complete lesson').click();
    await button(fresh, 'Return to your journey').click();
    await fresh.getByRole('tab', { name: 'Profile', exact: true }).click();
    await fresh.getByText('New in your collection', { exact: true }).waitFor();
    await fresh.getByText('1 of 7 playable lessons in this world', { exact: true }).filter({ visible: true }).waitFor();
    await fresh.reload();
    await button(fresh, /Getting Started, Unlocked/).waitFor();
    assert.equal(await fresh.getByText('New in your collection', { exact: true }).count(), 0);
    await fresh.evaluate(([profile, journal]) => {
      localStorage.setItem(profile, '{bad passport');
      localStorage.setItem(journal, '{bad journal');
    }, [passportKey, journalKey]);
    await fresh.reload();
    await fresh.getByText('Your saved passport could not be read.').waitFor();
    await fresh.getByText('Your training record is currently unavailable.').waitFor();
    await button(fresh, 'Retry passport storage').click();
    assert.equal(await fresh.evaluate((key) => localStorage.getItem(key), passportKey), '{bad passport');
    assert.equal(await fresh.evaluate((key) => localStorage.getItem(key), journalKey), '{bad journal');
    await fresh.close();
    console.log('Athlete Passport passed at five widths, including editing, settings, learning unlock, reload, and corrupt storage.');
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
