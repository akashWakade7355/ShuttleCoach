import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { lessonById, type Lesson } from './curriculum';
import { decodeProgress, updateProgress, type LessonAction, type Progress } from './progression';

const key = 'shuttlecoach:learning:v1';
type LearningContextValue = {
  progress: Progress;
  loading: boolean;
  error: 'read' | 'write' | null;
  reload: () => Promise<void>;
  apply: (lesson: Lesson, action: LessonAction) => Promise<boolean>;
};
const LearningContext = createContext<LearningContextValue | null>(null);

export function LearningProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<LearningContextValue['error']>(null);
  const stored = useRef<Progress | null>(null);
  const queue = useRef(Promise.resolve());
  const load = useCallback(async () => {
    const read = queue.current.then(async () => {
      try {
        stored.current = decodeProgress(await AsyncStorage.getItem(key));
        setProgress(stored.current);
        setError(null);
      } catch {
        stored.current = null;
        setError('read');
      } finally {
        setLoading(false);
      }
    });
    queue.current = read;
    await read;
  }, []);
  useEffect(() => { void load(); }, [load]);
  const reload = useCallback(() => {
    setLoading(true);
    return load();
  }, [load]);

  const apply = useCallback((lesson: Lesson, action: LessonAction) => {
    let success = false;
    const write = queue.current.then(async () => {
      if (!stored.current) return;
      const next = updateProgress(stored.current, lesson, lessonById, action);
      if (stored.current === next) {
        success = true;
        return;
      }
      try {
        await AsyncStorage.setItem(key, JSON.stringify({ schema: 1, lessons: next }));
        stored.current = next;
        setProgress(next);
        setError(null);
        success = true;
      } catch {
        setError('write');
      }
    });
    queue.current = write;
    return write.then(() => success);
  }, []);
  const value = useMemo(() => ({ progress, loading, error, reload, apply }), [progress, loading, error, reload, apply]);
  return <LearningContext.Provider value={value}>{children}</LearningContext.Provider>;
}

export function useLearning() {
  const context = useContext(LearningContext);
  if (!context) throw new Error('LearningProvider is required');
  return context;
}
