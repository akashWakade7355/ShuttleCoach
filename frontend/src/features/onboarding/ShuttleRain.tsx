import * as Haptics from 'expo-haptics';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, View } from 'react-native';

import { useIsFocused } from 'expo-router';
import Animated, {
  useFrameCallback,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { advance, jumpPile, seatPile, settlePile, spawn, type Body, type Drop, type Slot } from './shuttlePhysics';
import { useRainGravity } from './RainGravity';

const feather = require('@/assets/images/feather-shuttle.png');
const native = Platform.OS !== 'web';
const noise = (i: number) => Math.abs(Math.sin(i * 73.724 + 12) * 43758.5453) % 1;
// Stagger the rows and fill each uneven layer before stacking another on it.
const columnCount = (width: number) => Math.max(5, Math.min(14, Math.round(width / 55)));
function pack(width: number, height: number) {
  const columns = columnCount(width);
  const step = width / columns;
  const size = step * 1.48;
  const rise = step * 0.77;
  const slots: Slot[] = [];
  for (let row = 0; row < Math.ceil(height / rise); row++) {
    const layer = Array.from({ length: columns + (row % 2) }, (_, col) => {
      const i = row * 101 + col;
      return {
        x: (col + (row % 2 ? 0 : 0.5) + (noise(i) - 0.5) * 0.26) * step,
        y: height - step * 0.46 - row * rise + (noise(i + 50) - 0.5) * step * 0.4,
        size: size * (0.91 + noise(i + 20) * 0.18),
        spin: noise(i + 30) * 360 - 180,
      };
    });
    slots.push(...layer.sort((a, b) => b.y - a.y));
  }
  return { slots, columns };
}

type FieldProps = {
  slots: Slot[];
  drops: Drop[];
  width: number;
  height: number;
  onPop: (i: number) => void;
};

function MovingPile({ slots, drops, width, height, onPop }: FieldProps) {
  const { gravity, shake } = useRainGravity();
  const handled = useSharedValue(0);
  const bodies = useSharedValue<Body[]>([]);
  const last = useSharedValue({ x: 0, y: 1, until: 0, width: 0, height: 0 });
  const count = Math.min(drops.length, slots.length);
  const packed = count >= slots.length * 0.68;
  const columns = columnCount(width);
  useFrameCallback(({ timestamp, timeSincePreviousFrame }) => {
    'worklet';
    const raw = gravity.value;
    // Keep a light downward pull when held nearly flat, and ignore sensor jitter.
    const gx = Math.abs(raw.x) < 0.04 ? 0 : raw.x;
    const gy = Math.abs(raw.y) < 0.25 ? 0.25 : raw.y;
    const prev = last.value;
    const impulse = shake.value;
    const jump = impulse.cooldown > handled.value;
    const threshold = packed ? 0.07 : 0.025;
    const changed =
      jump ||
      prev.width !== width ||
      prev.height !== height ||
      bodies.value.length !== count ||
      Math.abs(gx - prev.x) > threshold ||
      Math.abs(gy - prev.y) > threshold;
    if (changed) {
      last.value = {
        x: gx,
        y: gy,
        until: timestamp + (packed ? 1200 : prev.width ? 2400 : 2300 + count * 68),
        width,
        height,
      };
    } else if (timestamp > prev.until) return;

    const elapsed = Math.min(0.05, (timeSincePreviousFrame ?? 16) / 1000);
    const steps = Math.max(1, Math.ceil(elapsed * 90));
    bodies.modify((items) => {
      const resized = prev.width !== width || prev.height !== height;
      if (items.length > count) items.length = count;
      if (prev.width && (width !== prev.width || height !== prev.height)) {
        for (const item of items) {
          item.x *= width / prev.width;
          item.y += height - prev.height;
          item.seat = undefined;
        }
      }
      for (let i = items.length; i < count; i++) {
        const drop = drops[i];
        items.push(spawn(slots[i], drop, drop.from === undefined ? undefined : items[drop.from]));
      }
      if (packed && (resized || items[0].seat === undefined)) seatPile(items, slots, columns);
      if (jump) {
        handled.value = impulse.cooldown;
        jumpPile(items, height, impulse.strength);
      }
      if (packed) {
        settlePile(items, slots, width, height, last.value.x, last.value.y, elapsed);
      } else {
        if (resized) {
          for (let i = 0; i < count; i++) items[i].radius = slots[i].size * 0.297;
        }
        for (let i = 0; i < steps; i++) advance(items, width, height, gx * 1.5, gy, elapsed / steps);
      }
      return items;
    });
  });
  return drops
    .slice(0, count)
    .map((_, i) => <Shuttle key={i} slot={slots[i]} index={i} bodies={bodies} onPop={onPop} />);
}

const Shuttle = memo(function Shuttle({
  slot,
  bodies,
  index,
  onPop,
}: {
  slot: Slot;
  bodies?: SharedValue<Body[]>;
  index: number;
  onPop: (i: number) => void;
}) {
  const pulse = useSharedValue(1);
  const size = slot.size;
  const motion = useAnimatedStyle(() => {
    const b = bodies?.value[index];
    const pos = b ?? slot;
    const grow = b ? Math.min(1, Math.max(0, b.age * 8)) : 1;
    return {
      opacity: bodies && !b ? 0 : 1,
      transform: [
        { translateX: pos.x - size / 2 },
        { translateY: pos.y - size / 2 },
        { rotate: `${pos.spin}deg` },
        { scale: grow * pulse.value },
      ],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', width: size, height: size }, motion]}>
      <Pressable
        accessible={index === 0}
        accessibilityRole="button"
        accessibilityLabel="Pop more shuttlecocks"
        onPress={() => {
          if (bodies) {
            pulse.set(1.32);
            pulse.set(withSpring(1, { stiffness: 350, damping: 12, mass: 1 }));
          }
          onPop(index);
        }}
        style={styles.target}
      >
        <Image source={feather} style={styles.feather} />
      </Pressable>
    </Animated.View>
  );
});

export function ShuttleRain({
  reduced,
  haptics,
  onFill,
}: {
  reduced: boolean;
  haptics: boolean;
  onFill: (level: number) => void;
}) {
  const focused = useIsFocused();
  const [bounds, setBounds] = useState({ width: 0, height: 0 });
  const { slots, columns } = useMemo(
    () => (bounds.width && bounds.height ? pack(bounds.width, bounds.height) : { slots: [], columns: 0 }),
    [bounds],
  );
  const [drops, setDrops] = useState<Drop[]>([]);
  const level =
    !slots.length || drops.length <= columns * 3 + 1
      ? 0
      : drops.length >= slots.length
        ? 3
        : drops.length > slots.length * 0.32
          ? 2
          : 1;
  useEffect(() => {
    onFill(level);
  }, [level, onFill]);
  const add = useCallback(
    (from: number) => {
      if (native && haptics) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
      setDrops((old) =>
        old.length >= slots.length
          ? old
          : [
              ...old,
              ...Array.from({ length: Math.min(3, slots.length - old.length) }, (_, order) => ({ from, order })),
            ],
      );
    },
    [slots.length, haptics],
  );
  return (
    <View
      style={styles.field}
      pointerEvents="box-none"
      onLayout={({ nativeEvent: { layout } }) => {
        if (layout.width && layout.height) {
          const columns = columnCount(layout.width);
          setDrops((old) =>
            old.length ? old : Array.from({ length: columns * 3 + 1 }, (_, order) => ({ order })),
          );
        }
        setBounds((prev) => (prev.width === layout.width && prev.height === layout.height ? prev : layout));
      }}
    >
      {reduced || !focused
        ? drops.slice(0, slots.length).map((_, i) => <Shuttle key={i} slot={slots[i]} index={i} onPop={add} />)
        : slots.length > 0 && (
            <MovingPile slots={slots} drops={drops} width={bounds.width} height={bounds.height} onPop={add} />
          )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  target: { flex: 1, borderRadius: 100 },
  feather: { width: '100%', height: '100%' },
});
