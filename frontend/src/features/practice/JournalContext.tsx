import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { PaceFeedback, SessionRecord } from './model';

const key = 'shuttlecoach:journal:v1';

const defaults = {
  cadence: true, voice: true, haptics: true, reduceMotion: false, highContrast: false,
  goal: 5, perspective: 'player' as 'player' | 'coach',
};

type Preferences = typeof defaults;
type Journal = { preferences: Preferences; records: SessionRecord[] };

const empty: Journal = { preferences: defaults, records: [] };

type JournalContextValue = Journal & {
  loaded: boolean;
  storageError: boolean;
  retryStorage: () => void;
  setPreference: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void;
  saveRecord: (record: SessionRecord) => void;
  setPace: (id: string, pace: PaceFeedback | undefined) => void;
};

const JournalContext = createContext<JournalContextValue | null>(null);

export function JournalProvider({ children }: { children: ReactNode }) {
  const [journal, setJournal] = useState(empty);
  const [loaded, setLoaded] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const canWrite = useRef(false);
  const writes = useRef(Promise.resolve());

  useEffect(() => {
    let mounted = true;
    writes.current.then(() => AsyncStorage.getItem(key)).then((raw) => {
      if (!mounted) return;
      if (raw === null) {
        canWrite.current = true;
        setStorageError(false);
        return;
      }
      const saved = JSON.parse(raw) as Journal;
      if (!saved || !saved.preferences || typeof saved.preferences !== 'object' || !Array.isArray(saved.records) ||
          saved.records.some((record) => !record?.id || !Array.isArray(record.plan?.shots))) {
        throw new Error('Invalid session journal');
      }
      canWrite.current = true;
      setStorageError(false);
      setJournal((current) => ({
        preferences: current.preferences === defaults ? { ...defaults, ...saved.preferences } : current.preferences,
        records: [...current.records, ...saved.records.filter((record) => !current.records.some(({ id }) => id === record.id))],
      }));
    }).catch(() => {
      canWrite.current = false;
      if (mounted) setStorageError(true);
    }).finally(() => {
      if (mounted) setLoaded(true);
    });
    return () => { mounted = false; };
  }, [loadAttempt]);

  useEffect(() => {
    if (!loaded || !canWrite.current) return;
    const snapshot = JSON.stringify(journal);
    writes.current = writes.current.then(() => AsyncStorage.setItem(key, snapshot))
      .then(() => setStorageError(false)).catch(() => setStorageError(true));
  }, [journal, loaded]);

  const retryStorage = useCallback(() => {
    canWrite.current = false;
    setLoaded(false);
    setLoadAttempt((attempt) => attempt + 1);
  }, []);

  const setPreference = useCallback(<K extends keyof Preferences,>(name: K, value: Preferences[K]) => {
    setJournal((current) => ({ ...current, preferences: { ...current.preferences, [name]: value } }));
  }, []);

  const saveRecord = useCallback((record: SessionRecord) => {
    setJournal((current) => current.records.some(({ id }) => id === record.id)
      ? current : { ...current, records: [record, ...current.records] });
  }, []);

  const setPace = useCallback((id: string, pace: PaceFeedback | undefined) => {
    setJournal((current) => ({
      ...current,
      records: current.records.map((record) => record.id === id ? { ...record, pace } : record),
    }));
  }, []);

  const value = useMemo(() => ({ ...journal, loaded, storageError, retryStorage, setPreference, saveRecord, setPace }),
    [journal, loaded, storageError, retryStorage, setPreference, saveRecord, setPace]);

  return <JournalContext.Provider value={value}>{children}</JournalContext.Provider>;
}

export function useJournal() {
  const value = useContext(JournalContext);
  if (!value) throw new Error('JournalProvider is required');
  return value;
}
