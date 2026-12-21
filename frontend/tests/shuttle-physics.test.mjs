import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  advance,
  spawn,
  idleShake,
  senseShake,
  jumpPile,
  seatPile,
  settlePile,
} from '../src/features/onboarding/shuttlePhysics.ts';

const width = 390,
  height = 844;
function run(pile, x, y, seconds) {
  for (let i = 0; i < seconds * 120; i++) advance(pile, width, height, x, y, 1 / 120);
}

test('shuttles transfer momentum, separate and lose energy on impact', () => {
  const a = spawn({ x: 100, y: 0, size: 80, spin: 0 }, { order: 0 });
  Object.assign(a, { y: 200, vx: 240, vy: 0 });
  const b = { ...a, x: 145, vx: 0 };
  run([a, b], 0, 0, 1 / 120);
  assert.ok(b.vx > a.vx && a.vx > 0);
  assert.ok(b.x - a.x >= a.radius + b.radius - 0.01);
  assert.ok(b.vx ** 2 + a.vx ** 2 < 240 ** 2);
});

test('rain settles, moves with reversed gravity and retains popped shuttles', () => {
  const pile = Array.from({ length: 22 }, (_, order) =>
    spawn({ x: 28 + (order % 7) * 55, y: 0, size: 80, spin: order * 13 - 130 }, { order }),
  );
  const center = () => pile.reduce((sum, body) => sum + body.x, 0) / pile.length;
  run(pile, 0, 1, 4);
  assert.ok(pile.every((b) => b.y > height - 240));
  run(pile, 0.85, 0.8, 2);
  const right = center();
  assert.ok(right > width / 2 + pile[0].radius);
  for (let order = 0; order < 3; order++) pile.push(spawn(pile[0], { order, from: 0 }, pile[0]));
  run(pile, -0.85, 0.8, 2);
  assert.ok(center() < width / 2 - pile[0].radius);
  assert.ok(right - center() > 2 * pile[0].radius);
  assert.equal(pile.length, 25);
  for (const b of pile) {
    assert.ok(b.x >= b.radius && b.x <= width - b.radius);
    assert.ok(b.y >= b.radius && b.y <= height - b.radius);
    assert.ok(Number.isFinite(b.spin));
  }
});

test('tap launches three shuttles with less than a quarter turn each', () => {
  const parent = spawn({ x: 195, y: 0, size: 80, spin: 0 }, { order: 0 });
  run([parent], 0, 1, 2);
  const pile = [parent, ...[0, 1, 2].map((order) => spawn(parent, { order, from: 0 }, parent))];
  const travel = pile.map(() => 0);
  for (let step = 0; step < 240; step++) {
    const before = pile.map((b) => b.spin);
    advance(pile, width, height, 0, 1, 1 / 120);
    pile.forEach((b, i) => {
      travel[i] += Math.abs(b.spin - before[i]);
    });
    if (step === 24) assert.ok(pile[2].y < height - 100);
  }
  assert.ok(Math.max(...travel) < 90);
});

test('a quick reversal triggers one jump while gentle movement and single bumps do not', () => {
  assert.equal(senseShake(idleShake, 2, -1, 3, 500), idleShake);
  const bump = senseShake(idleShake, 0, 14, 0, 600);
  assert.equal(bump.cooldown, 0);
  assert.equal(senseShake(bump, 0, -14, 0, 1100).cooldown, 0);
  const shake = senseShake(bump, 0, -15, 0, 725);
  assert.ok(shake.strength > 0);
  assert.equal(senseShake(shake, 0, 15, 0, 820), shake);
  assert.ok(senseShake(bump, 0, -25, 0, 725).strength > shake.strength);
});

test('a shake lifts a settled pile without multiplying or spinning it, then gravity recollects it', () => {
  const pile = Array.from({ length: 22 }, (_, order) =>
    spawn({ x: 28 + (order % 7) * 55, y: 0, size: 80, spin: order * 13 - 130 }, { order }),
  );
  run(pile, 0, 1, 4);
  const meanY = () => pile.reduce((sum, b) => sum + b.y, 0) / pile.length;
  const baseline = meanY();
  const spin = pile.map((b) => b.omega);
  jumpPile(pile, height, 0.75);
  assert.deepEqual(
    pile.map((b) => b.omega),
    spin,
  );
  run(pile, 0, 1, 0.35);
  assert.ok(meanY() < baseline - 100);
  run(pile, 0, 1, 2);
  assert.equal(pile.length, 22);
  assert.ok(Math.abs(meanY() - baseline) < 35);
});

test('a full pile settles after a shake without switching places or drifting', () => {
  const slots = Array.from({ length: 150 }, (_, i) => ({
    x: 20 + (i % 10) * 39,
    y: height - 25 - Math.floor(i / 10) * 56,
    size: 82,
    spin: i * 3,
  }));
  const pile = slots.map((s) => ({ ...spawn(s, { order: 0 }), x: s.x, y: s.y, age: 2 }));
  seatPile(pile, slots, 10);
  const seats = pile.map((b) => b.seat);
  assert.equal(new Set(seats).size, pile.length);
  jumpPile(pile, height, 1);
  for (let i = 0; i < 10; i++) settlePile(pile, slots, width, height, 0.75, 0.6, 1 / 60);
  assert.ok(pile.some((b) => Math.abs(b.y - slots[b.seat].y) > 10));
  for (let i = 0; i < 36; i++) settlePile(pile, slots, width, height, 0, 1, 1 / 30);
  assert.deepEqual(
    pile.map((b) => b.seat),
    seats,
  );
  for (const b of pile) {
    const target = slots[b.seat];
    assert.ok(Math.hypot(b.x - target.x, b.y - target.y) < 0.1);
  }
});
