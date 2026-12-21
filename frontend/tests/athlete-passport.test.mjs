import { test } from 'node:test';
import assert from 'node:assert/strict';
import { characters, avatarInitials, decodePassport, discoverAwards, emptyPassport, normalizeName, validName } from '../src/features/profile/identity.ts';
import { achievementKey, getAchievements, hasTimedPractice } from '../src/features/profile/achievements.ts';
import { sortRecords, summarize } from '../src/features/history/calendar.ts';

test('identity validates Unicode names and derives initials without inventing identity', () => {
  assert.equal(normalizeName('  Asha   Rao  '), 'Asha Rao');
  assert.equal(avatarInitials('  Élodie 安  '), 'É安');
  assert.equal(avatarInitials(''), '');
  assert.equal(validName('सुनीता'), true);
  assert.equal(validName('x'.repeat(33)), false);
  assert.equal(validName('Asha\nRao'), false);
});

test('stored identity is versioned and invalid input remains a read error', () => {
  assert.deepEqual(decodePassport(null), emptyPassport);
  const saved = { schema: 1, identity: { name: 'Asha', avatar: 'Court', hand: 'Left-handed' }, seen: [] };
  assert.deepEqual(decodePassport(JSON.stringify(saved)), saved);
  assert.throws(() => decodePassport('{broken'));
  assert.throws(() => decodePassport(JSON.stringify({ ...saved, schema: 2 })));
  assert.throws(() => decodePassport(JSON.stringify({ ...saved, identity: { ...saved.identity, avatar: 'Imaginary' } })));
});

test('practice achievements count only supported dated or timed evidence as appropriate', () => {
  const date = new Date(2026, 11, 10, 12).toISOString();
  const records = [
    { id: 'done', status: 'complete', date, seconds: 60, timedReps: 6 },
    { id: 'early', status: 'stopped', date, seconds: 15, timedReps: 0 },
    { id: 'empty', status: 'stopped', date, seconds: 0, timedReps: 0 },
    { id: 'undated', status: 'complete', date: '?', seconds: 20, timedReps: 3 },
  ];
  const lifetime = summarize(sortRecords(records));
  const badge = summarize(sortRecords(records.filter(hasTimedPractice)));
  assert.deepEqual([lifetime.sessions, lifetime.days, lifetime.seconds], [4, 1, 95]);
  assert.deepEqual([badge.sessions, badge.days, badge.timedReps], [3, 1, 9]);
});

test('achievements distinguish unknown data, progress, and attained thresholds', () => {
  const awards = getAchievements({ sessions: 12, reps: 99, days: 0, lessons: 1, foundation: 0, challenge: 1 });
  const byId = Object.fromEntries(awards.map((award) => [award.id, award]));
  assert.equal(byId['court-regular'].state, 'unlocked');
  assert.equal(byId['court-regular'].value, 10);
  assert.equal(byId['on-the-move'].state, 'in-progress');
  assert.equal(byId.dedicated.state, 'locked');
  assert.equal(byId['first-challenge'].state, 'unlocked');
  assert.ok(getAchievements({}).every(({ state, value }) => state === 'unavailable' && value === undefined));
});

test('existing awards are backfilled silently and subsequent versioned unlocks appear once', () => {
  const [first, second] = getAchievements({ sessions: 1, lessons: 1 });
  const a = achievementKey(first);
  const b = achievementKey(second);
  const baseline = discoverAwards(null, [a]);
  assert.deepEqual(baseline, { seen: [a], newIds: [] });
  const after = discoverAwards(baseline.seen, [a, b, b]);
  assert.deepEqual(after, { seen: [a, b], newIds: [b] });
  assert.deepEqual(discoverAwards(after.seen, []), { seen: [a, b], newIds: [] });
  assert.deepEqual(discoverAwards(after.seen, [a, b]), { seen: [a, b], newIds: [] });
});

test('card portraits survive reload and unknown choices fall back without losing the profile', () => {
  const load = (character) => decodePassport(JSON.stringify({
    ...emptyPassport, identity: { name: 'Sam', avatar: 'Court', character },
  })).identity;
  for (const character of characters) assert.equal(load(character).character, character);
  assert.deepEqual(load('retired'), load(undefined));
  assert.equal(load('retired').name, 'Sam');
});
