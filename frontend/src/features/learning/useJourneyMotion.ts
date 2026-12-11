import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useJournal } from '../practice/JournalContext';

export function useJourneyMotion() {
  const { preferences } = useJournal();
  const [systemReduced, setSystemReduced] = useState(true);
  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (mounted) setSystemReduced(value);
    }).catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystemReduced);
    return () => { mounted = false; subscription.remove(); };
  }, []);
  return systemReduced || preferences.reduceMotion;
}
