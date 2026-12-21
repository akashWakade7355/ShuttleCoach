export type Drop = { from?: number; order: number };
export type Slot = { x: number; y: number; size: number; spin: number };
export type Body = Slot & { seat?: number; vx: number; vy: number; age: number; radius: number; omega: number };

// The feather skirts can overlap. Only the denser core pushes other shuttles.
export function spawn(slot: Slot, drop: Drop, parent?: Body): Body {
  'worklet';
  const lateral = drop.order - 1;
  const radius = slot.size * 0.297;
  return {
    ...slot,
    seat: undefined,
    radius,
    x: parent ? parent.x + lateral * radius : slot.x,
    y: parent ? parent.y - radius : -slot.size,
    age: parent ? 0 : -drop.order * 0.068,
    vx: parent ? lateral * 265 : slot.spin * 0.35,
    vy: parent ? -680 + Math.abs(lateral) * 110 : 60,
    spin: parent ? parent.spin : -45 + slot.spin * 0.3,
    omega: parent ? lateral * 65 : slot.spin * 0.38,
  };
}

function contact(a: Body, b: Body) {
  'worklet';
  const dx = b.x - a.x;
  const reach = a.radius + b.radius;
  if (Math.abs(dx) >= reach) return;
  const dy = b.y - a.y;
  const squared = dx * dx + dy * dy;
  if (squared >= reach * reach) return;
  const d = Math.sqrt(squared);
  const nx = d ? dx / d : 1;
  const ny = d ? dy / d : 0;
  const correction = (reach - d) * 0.5;
  a.x -= nx * correction;
  a.y -= ny * correction;
  b.x += nx * correction;
  b.y += ny * correction;
  const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (closing <= 0) return;
  // Resting contacts absorb energy. Faster impacts get a small bounce.
  const impulse = closing * (closing > 95 ? 0.64 : 0.5);
  const slip = (a.vx - b.vx) * -ny + (a.vy - b.vy) * nx;
  const friction = Math.max(-impulse * 0.08, Math.min(impulse * 0.08, slip * 0.035));
  const ix = nx * impulse - ny * friction;
  const iy = ny * impulse + nx * friction;
  a.vx -= ix;
  a.vy -= iy;
  b.vx += ix;
  b.vy += iy;
  a.omega -= friction * 0.65;
  b.omega -= friction * 0.65;
}

export function advance(bodies: Body[], width: number, height: number, gx: number, gy: number, dt: number) {
  'worklet';
  for (const b of bodies) {
    b.age += dt;
    if (b.age < 0) continue;
    b.vx = (b.vx + gx * 2100 * dt) * (1 - dt * 1.05);
    b.vy = (b.vy + gy * 2100 * dt) * (1 - dt * 0.85);
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    // A lateral pop should fan out without spinning like a rolling wheel.
    const turnRate = Math.max(-125, Math.min(125, b.omega + b.vx * 0.25));
    b.spin += turnRate * dt;
    b.omega *= 1 - dt * 5.5;
  }

  // A horizontal sweep skips distant pairs, particularly when the screen fills up.
  const active = bodies.filter((b) => b.age >= 0).sort((a, b) => a.x - b.x);
  let diameter = 0;
  for (const b of active) diameter = Math.max(diameter, b.radius * 2);
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < active.length; i++) {
      const a = active[i];
      for (let j = i + 1; j < active.length && active[j].x - a.x < diameter; j++) {
        contact(a, active[j]);
      }
    }
    for (const b of active) {
      const r = b.radius;
      if (b.x < r || b.x > width - r) {
        b.vx = (b.x < r ? 1 : -1) * Math.abs(b.vx) * 0.28;
        b.x = Math.max(r, Math.min(width - r, b.x));
      }
      if (b.y > height - r) {
        b.y = height - r;
        if (b.vy > 100) b.omega += b.vy * 0.09 * Math.sin((b.spin * Math.PI) / 180);
        b.vy = b.vy > 100 ? -b.vy * 0.26 : 0;
        b.vx *= 0.974;
        b.omega *= 0.88;
      } else if (b.y < r && b.age > 0.4) {
        b.y = r;
        b.vy = Math.abs(b.vy) * 0.25;
      }
    }
  }
}

export type ShakeState = { x: number; y: number; z: number; time: number; cooldown: number; strength: number };
export const idleShake: ShakeState = { x: 0, y: 0, z: 0, time: -500, cooldown: 0, strength: 0 };

// Require opposing pulses of linear acceleration, not a single bump or slow tilt.
export function senseShake(prev: ShakeState, x: number, y: number, z: number, now: number): ShakeState {
  'worklet';
  const speed = Math.sqrt(x * x + y * y + z * z);
  if (now < prev.cooldown || speed < 7) return prev;
  const elapsed = now - prev.time;
  if (elapsed < 40) return prev;
  if (elapsed <= 360) {
    const dot = prev.x * x + prev.y * y + prev.z * z;
    const first = Math.sqrt(prev.x ** 2 + prev.y ** 2 + prev.z ** 2);
    if (dot < -0.35 * first * speed) {
      return { x: 0, y: 0, z: 0, time: now, cooldown: now + 900, strength: Math.min(1, (first + speed) / 42) };
    }
    return prev;
  }
  return { ...prev, x, y, z, time: now };
}

export function jumpPile(items: Body[], height: number, strength: number) {
  'worklet';
  const launch = Math.min(1250, Math.sqrt(height * 2100) * (0.49 + strength * 0.45));
  for (let i = 0; i < items.length; i++) {
    const b = items[i];
    if (b.age < 0 || b.y < b.radius) continue;
    // Fan out the pile without adding spin or accumulating velocity across shakes.
    const spread = Math.sin(i * 2.4 + b.x * 0.03);
    b.vx = b.vx * 0.25 + spread * 170;
    b.vy = -launch * (0.88 + 0.2 * Math.cos(i * 4.2 + b.y * 0.04));
  }
}

// When there is no room for free flight, preserve each shuttle's place in the
// pile. Assign nearby seats once, then append new arrivals at the top.
export function seatPile(items: Body[], slots: Slot[], columns: number) {
  'worklet';
  const order = items.slice().sort((a, b) => b.y - a.y);
  let start = 0;
  for (let row = 0; start < order.length; row++) {
    const end = Math.min(order.length, start + columns + (row % 2));
    const layer = order.slice(start, end).sort((a, b) => a.x - b.x);
    const seats = layer.map((_, i) => start + i).sort((a, b) => slots[a].x - slots[b].x);
    for (let i = 0; i < layer.length; i++) {
      layer[i].seat = seats[i];
      layer[i].vx *= 0.35;
      layer[i].vy *= 0.35;
    }
    start = end;
  }
}

export function settlePile(
  items: Body[],
  slots: Slot[],
  width: number,
  height: number,
  gx: number,
  gy: number,
  dt: number,
) {
  'worklet';
  // Exact critically damped spring step: no overshoot from a slow frame.
  const rate = 10;
  const decay = Math.exp(-rate * dt);
  const room = 1 - items.length / slots.length;
  for (let i = 0; i < items.length; i++) {
    const b = items[i];
    const seat = slots[b.seat ?? i];
    b.age = Math.max(0, b.age) + dt;
    const side = Math.max(-1, Math.min(1, (seat.x * 2) / width - 1));
    const depth = Math.max(0, 1 - seat.y / height);
    const shift = gx * (0.15 + room) * b.size;
    const targetX = seat.x + shift * (1 - side * side);
    const targetY = seat.y - side * shift * depth * 2 - Math.max(0, -gy) * room * height;
    const dx = b.x - targetX;
    const dy = b.y - targetY;
    const ax = b.vx + rate * dx;
    const ay = b.vy + rate * dy;
    b.x = targetX + (dx + ax * dt) * decay;
    b.y = targetY + (dy + ay * dt) * decay;
    b.vx = (b.vx - rate * ax * dt) * decay;
    b.vy = (b.vy - rate * ay * dt) * decay;
    b.spin += (b.omega + Math.max(-60, Math.min(60, b.vx * 0.15))) * dt;
    b.omega *= decay;
  }
}
