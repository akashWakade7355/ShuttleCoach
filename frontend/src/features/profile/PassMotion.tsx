import { SensorType, useAnimatedReaction, useAnimatedSensor, type SharedValue } from 'react-native-reanimated';

export function PassMotion({ angle, pitch }: { angle: SharedValue<number>; pitch: SharedValue<number> }) {
  const { sensor } = useAnimatedSensor(SensorType.GRAVITY, { interval: 16, adjustToInterfaceOrientation: true });
  useAnimatedReaction(
    () => {
      const { x, y } = sensor.value;
      // Project gravity onto the screen. Stabilize the direction near face-up.
      return Math.atan2(-x, Math.max(4, Math.abs(y))) * 180 / Math.PI;
    },
    degrees => {
      angle.set(Math.max(-32, Math.min(32, degrees)));
    },
    [sensor, angle],
  );
  useAnimatedReaction(
    () => sensor.value.z,
    z => pitch.set(Math.max(-1, Math.min(1, -z / 9.81))),
    [sensor, pitch],
  );
  return null;
}
