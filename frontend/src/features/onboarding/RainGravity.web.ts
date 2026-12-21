import { idleShake, senseShake } from './shuttlePhysics';
import { useEffect } from 'react';
import { useSharedValue } from 'react-native-reanimated';

export function useRainGravity() {
  const shake = useSharedValue(idleShake);
  const gravity = useSharedValue({ x: 0, y: 1 });
  useEffect(() => {
    function tilt(event: DeviceOrientationEvent) {
      if (event.gamma == null) return;
      const angle = (event.gamma * Math.PI) / 180;
      gravity.set({ x: Math.sin(angle), y: Math.cos(angle) });
    }
    function move(event: DeviceMotionEvent) {
      const a = event.acceleration;
      if (a) shake.set((prev) => senseShake(prev, a.x ?? 0, a.y ?? 0, a.z ?? 0, performance.now()));
    }
    window.addEventListener('deviceorientation', tilt);
    window.addEventListener('devicemotion', move);
    return () => {
      window.removeEventListener('deviceorientation', tilt);
      window.removeEventListener('devicemotion', move);
    };
  }, [gravity, shake]);
  return { gravity, shake };
}
