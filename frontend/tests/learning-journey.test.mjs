import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lessonById, lessons, worlds } from '../src/features/learning/curriculum.ts';
import {
  canComplete, completedWorld, currentLesson, decodeProgress, guidedEvidence, lessonStatus, updateProgress,
} from '../src/features/learning/progression.ts';
import { makeCues } from '../src/features/practice/model.ts';

const at = '2026-12-10T12:00:00Z';
const apply = (progress, id, action) => updateProgress(progress, lessonById[id], lessonById, action);
const current = (progress) => currentLesson(lessons, progress, lessonById);
const status = (id, progress) => lessonStatus(lessonById[id], progress, lessonById);

function complete(progress, lesson, evidence) {
  const { id, content } = lesson;
  for (let index = 0; index < content.blocks.length; index++) progress = apply(progress, id, { type: 'review', index });
  for (const [question, { correct }] of (content.questions ?? []).entries()) {
    progress = apply(progress, id, { type: 'answer', question, option: correct });
  }
  if (content.criteria.includes('self-report')) progress = apply(progress, id, { type: 'self-report' });
  return apply(progress, id, { type: 'complete', at, evidence });
}

const guided = lessonById['first-shadow'];
const evidence = {
  id: 'drill-session', date: at, status: 'complete', timedReps: 4, seconds: 37,
  plan: guided.content.exercise.plan, learning: { lessonId: guided.id, version: guided.version },
};

test('the six worlds have unique lessons and only the first lesson opens initially', () => {
  assert.equal(worlds.length, 6);
  assert.equal(new Set(lessons.map(({ id }) => id)).size, lessons.length);
  assert.equal(lessons.filter(({ content }) => content).length, 8);
  assert.equal(current({}).id, 'welcome');
  assert.equal(status('racket', {}), 'locked');
  assert.equal(status('split-intro', {}), 'locked');
  assert.deepEqual(apply({}, 'racket', { type: 'begin' }), {});
  const seen = new Set();
  for (const lesson of lessons) {
    for (const prerequisite of lesson.prerequisiteIds) assert.ok(seen.has(prerequisite));
    seen.add(lesson.id);
  }
});

test('reading cannot skip a page and opening the lesson never counts as progress', () => {
  const begun = apply({}, 'welcome', { type: 'begin' });
  assert.equal(status('welcome', begun), 'in-progress');
  assert.strictEqual(apply(begun, 'welcome', { type: 'review', index: 1 }), begun);
  assert.strictEqual(apply(begun, 'welcome', { type: 'complete', at }), begun);
  const done = complete(begun, lessonById.welcome);
  assert.equal(current(done).id, 'racket');
  assert.equal(status('welcome', done), 'completed');
  assert.strictEqual(apply(done, 'welcome', { type: 'complete', at }), done);
});

test('wrong quiz answers do not count and persisted answers survive a restart', () => {
  let progress = complete({}, lessonById.welcome);
  progress = apply(progress, 'racket', { type: 'review', index: 0 });
  progress = apply(progress, 'racket', { type: 'review', index: 1 });
  assert.strictEqual(apply(progress, 'racket', { type: 'answer', question: 0, option: 0 }), progress);
  assert.equal(canComplete(lessonById.racket, progress.racket), false);
  progress = apply(progress, 'racket', { type: 'answer', question: 0, option: 1 });
  const reloaded = decodeProgress(JSON.stringify({ schema: 1, lessons: progress }));
  assert.deepEqual(reloaded, progress);
  assert.equal(canComplete(lessonById.racket, reloaded.racket), true);
  assert.equal(current(apply(reloaded, 'racket', { type: 'complete', at })).id, 'court-lines');
});

test('the preset generates valid cues, and partial or unrelated sessions do not qualify', () => {
  const cues = makeCues(evidence.plan);
  assert.equal(cues.length, 4);
  assert.ok(cues.every(({ player, opponent, shot }) =>
    evidence.plan.players.includes(player) && evidence.plan.opponents.includes(opponent) && shot === 'Net Shot'));
  assert.equal(guidedEvidence(guided, [{ ...evidence, status: 'stopped' }]), undefined);
  assert.equal(guidedEvidence(guided, [{ ...evidence, timedReps: 3 }]), undefined);
  assert.equal(guidedEvidence(guided, [{ ...evidence, learning: { lessonId: 'elsewhere', version: 1 } }]), undefined);
  assert.equal(guidedEvidence(guided, [{ ...evidence, learning: { lessonId: guided.id, version: 0 } }]), undefined);
  assert.equal(guidedEvidence(guided, [evidence]), evidence);
});

test('the challenge is gated, rewards one milestone, and opens the next world', () => {
  let progress = {};
  for (const lesson of worlds[0].lessons.slice(0, -1)) progress = complete(progress, lesson, lesson === guided ? evidence : undefined);
  assert.equal(progress[guided.id].practiceSessionId, evidence.id);
  assert.equal(status('split-intro', progress), 'locked');
  progress = complete(progress, lessonById['foundation-challenge']);
  assert.equal(completedWorld(worlds[0], progress, lessonById), true);
  assert.equal(current(progress).id, 'split-intro');
  assert.strictEqual(apply(progress, 'foundation-challenge', { type: 'complete', at }), progress);
  progress = complete(progress, lessonById['split-intro']);
  assert.equal(status('chasse', progress), 'coming-soon');
  assert.equal(current(progress), undefined);
});

test('storage handles missing, unreadable, and schema-versioned progress explicitly', () => {
  assert.deepEqual(decodeProgress(null), {});
  for (const raw of ['{broken', '{"schema":2,"lessons":{}}', '{"schema":1,"lessons":{"a":{"version":1,"reviewed":-1,"correct":[]}}}']) {
    assert.throws(() => decodeProgress(raw));
  }
  const oldVersion = { welcome: { version: 0, reviewed: 2, completedAt: at, correct: [] } };
  assert.equal(status('welcome', oldVersion), 'available');
  assert.equal(status('racket', oldVersion), 'locked');
  const skippedFoundation = { racket: { version: 1, reviewed: 2, correct: [0], completedAt: at } };
  assert.equal(status('court-lines', skippedFoundation), 'locked');
  const incompleteQuiz = { ...complete({}, lessonById.welcome),
    racket: { version: 1, reviewed: 2, correct: [], completedAt: at } };
  assert.equal(status('racket', incompleteQuiz), 'in-progress');
  assert.equal(status('court-lines', incompleteQuiz), 'locked');
});
