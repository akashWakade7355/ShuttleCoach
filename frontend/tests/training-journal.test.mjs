import assert from 'node:assert/strict';
import test from 'node:test';
import { dayKey, entriesIn, getRange, groupEntries, overview, parseDay, sortRecords, summarize } from '../src/features/history/calendar.ts';

function record(id, date, seconds = 30, timedReps = 4, status = 'complete') {
  return { id, date: date instanceof Date ? date.toISOString() : date, seconds, timedReps, status };
}
const date = (year, month, day, hour = 12) => new Date(year, month - 1, day, hour);
const today = date(2026, 12, 10);

test('week is a rolling seven local calendar days including today, with non-overlapping earlier periods', () => {
  const week = getRange('Week', today);
  const previous = getRange('Week', today, 1);
  assert.deepEqual([dayKey(week.start), dayKey(week.end)], ['2026-12-04', '2026-12-11']);
  assert.equal(previous.end.getTime(), week.start.getTime());
  const entries = sortRecords([
    record('today', date(2026, 12, 10, 23)),
    record('first', date(2026, 12, 4, 0)),
    record('prior', date(2026, 12, 3, 23)),
    record('tomorrow', date(2026, 12, 11, 0)),
  ]);
  assert.deepEqual(entriesIn(entries, week).map(({ record }) => record.id), ['today', 'first']);
  assert.equal(overview(entries, 'Week', today, 0).previous, 1);
});

test('local calendar boundaries work through DST and round-trip through log query dates', () => {
  const week = getRange('Week', date(2026, 3, 10));
  assert.equal(dayKey(week.start), '2026-03-04');
  assert.equal(dayKey(week.end), '2026-03-11');
  assert.equal(dayKey(parseDay('2026-03-08')), '2026-03-08');
  assert.equal(parseDay('2026-02-29'), undefined);
  assert.equal(parseDay('2026-03-32'), undefined);
  assert.equal(dayKey(getRange('Month', date(2026, 1, 1), 1).start), '2025-12-01');
  assert.equal(dayKey(getRange('Year', today, 1).start), '2025-01-01');
});

test('records are grouped on the local start date, including zero-duration and early-ended sessions', () => {
  const entries = sortRecords([
    record('crosses-midnight', new Date(2026, 11, 9, 23, 59, 58), 66, 8),
    record('today', today, 48, 5),
    record('stopped', date(2026, 12, 9, 10), 0, 0, 'stopped'),
  ]);
  const output = overview(entries, 'Week', today, 0);
  assert.deepEqual(groupEntries(output.selected).map(({ key, data }) => [key, data.map(({ id }) => id)]), [
    ['2026-12-10', ['today']], ['2026-12-09', ['crosses-midnight', 'stopped']],
  ]);
  assert.deepEqual(output.stats, {
    days: 2, sessions: 3, completed: 2, seconds: 114, timedReps: 13, longest: 66, missingSeconds: 0, missingReps: 0, undated: 0,
  });
  assert.equal(output.buckets[5].seconds, 66);
});

test('month includes an end-of-month block and year includes all twelve calendar buckets', () => {
  const entries = sortRecords([record('end', date(2026, 12, 31)), record('next', date(2027, 1, 1))]);
  const month = overview(entries, 'Month', today, 0);
  assert.deepEqual(month.buckets.map(({ label }) => label), ['1–7', '8–14', '15–21', '22–28', '29–31']);
  assert.equal(month.buckets[4].seconds, 30);
  const year = overview(entries, 'Year', today, 0);
  assert.equal(year.buckets.length, 12);
  assert.equal(year.buckets[11].seconds, 30);
  assert.equal(year.stats.sessions, 1);
});

test('lifetime bounds chart columns and retains undated and partially recorded sessions', () => {
  const entries = sortRecords([
    record('old', date(2000, 1, 1), 20, 2),
    { id: 'undated', date: 'invalid', seconds: 40 },
    { id: 'incomplete', date: today.toISOString(), timedReps: 0 },
  ]);
  const lifetime = overview(entries, 'Lifetime', today, 0);
  assert.ok(lifetime.buckets.length <= 8);
  assert.equal(lifetime.stats.seconds, 60);
  assert.equal(lifetime.stats.timedReps, 2);
  assert.equal(lifetime.stats.undated, 1);
  assert.equal(lifetime.stats.missingSeconds, 1);
  assert.equal(lifetime.buckets.reduce((sum, bucket) => sum + (bucket.seconds ?? 0), 0), 20);
  assert.equal(groupEntries(lifetime.selected).at(-1).key, 'unknown-date');
  assert.equal(overview(entries, 'Week', today, 0).stats.seconds, undefined);
});

test('empty periods and single-session history retain accurate chart dimensions', () => {
  const entries = sortRecords([record('only', date(2026, 11, 4), 0, 0)]);
  const month = overview(entries, 'Month', today, 0);
  assert.equal(month.stats.sessions, 0);
  assert.equal(month.stats.seconds, 0);
  assert.ok(month.canGoEarlier);
  assert.equal(month.previous, 1);
  assert.equal(overview(entries, 'Lifetime', today, 0).buckets.length, 1);
  assert.equal(summarize(entries).longest, 0);
});
