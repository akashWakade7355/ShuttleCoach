import { useEffect } from 'react';
import type { SharedValue } from 'react-native-reanimated';

export function PassMotion({ angle, pitch }: { angle: SharedValue<number>; pitch: SharedValue<number> }) {
  useEffect(() => {
    function tilt(event: DeviceOrientationEvent) {
      if (event.beta != null) pitch.set(Math.cos(event.beta * Math.PI / 180));
      if (event.gamma != null) angle.set(Math.max(-32, Math.min(32, -event.gamma)));
    }
    window.addEventListener('deviceorientation', tilt);
    return () => window.removeEventListener('deviceorientation', tilt);
  }, [angle, pitch]);
  return null;
}
