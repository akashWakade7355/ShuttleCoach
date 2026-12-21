import { Platform } from 'react-native';
import { idleShake, senseShake } from './shuttlePhysics';
import {
  useAnimatedReaction,
  useSharedValue,
  SensorType,
  useAnimatedSensor,
  useDerivedValue,
} from 'react-native-reanimated';

export function useRainGravity() {
  const { sensor } = useAnimatedSensor(SensorType.GRAVITY, { interval: 32, adjustToInterfaceOrientation: true });
  const { sensor: acceleration } = useAnimatedSensor(SensorType.ACCELEROMETER, {
    interval: 20,
    adjustToInterfaceOrientation: true,
  });
  const shake = useSharedValue(idleShake);
  // Reanimated uses linear acceleration on Android and raw acceleration on iOS.
  const raw = Platform.OS === 'ios';
  useAnimatedReaction(
    () => acceleration.value,
    ({ x, y, z }) => {
      const g = sensor.value;
      const prev = shake.value;
      const next = senseShake(prev, raw ? x - g.x : x, raw ? y - g.y : y, raw ? z - g.z : z, performance.now());
      if (prev !== next) shake.set(next);
    },
  );
  const gravity = useDerivedValue(() => {
    const { x, y } = sensor.value;
    return { x: x / 9.81, y: x === 0 && y === 0 ? 1 : -y / 9.81 };
  });
  return { gravity, shake };
}
