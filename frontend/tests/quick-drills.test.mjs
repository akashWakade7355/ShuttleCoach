import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quickDrills } from '../src/features/practice/quickDrills.ts';
import { duration, makeCues, practiceName } from '../src/features/practice/model.ts';
import { advance, clockReducer, toRecord } from '../src/features/practice/clock.ts';

const minutes = { lightning: 2, spider: 3, smash: 3, net: 2, base: 3, survival: 5 };
for (const { plan, id, name } of quickDrills) {
  test(name + ' covers its preview zones and completes on time', () => {
    const cues = makeCues(plan);
    assert.equal(duration(plan), minutes[id] * 60);
    assert.equal(cues.length, plan.reps);
    const n = plan.players.length;
    for (let i = 0; i < cues.length; i += n) {
      const zones = cues.slice(i, i + n).map((c) => c.player);
      assert.deepEqual(new Set(zones), new Set(plan.players));
      if (!plan.quick.shuffle) assert.deepEqual(zones, plan.players);
    }
    cues.forEach(({ player, shot, opponent }, i) => {
      assert.notEqual(player, cues[i - 1]?.player);
      assert.ok(plan.opponents.includes(opponent));
      if (player < 3) assert.equal(shot, 'Net Shot');
      else if (player < 5) assert.equal(shot, 'Drive');
      else assert.ok(['Smash', 'Clear', 'Drop Shot'].includes(shot));
    });
    const start = clockReducer(null, { type: 'start', id, plan, cues, date: '2026-12-20', now: 0 });
    assert.equal(start.phase, 'ready');
    const record = toRecord(advance(start, duration(plan) * 1000));
    assert.equal(record.status, 'complete');
    assert.equal(record.timedReps, plan.reps);
    assert.equal(record.seconds, duration(plan));
    assert.equal(practiceName(JSON.parse(JSON.stringify(record)).plan), name);
  });
}
