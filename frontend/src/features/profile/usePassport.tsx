import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { decodePassport, discoverAwards, emptyPassport, normalizeName, validName, type Identity, type Passport } from './identity';

const key = 'shuttlecoach:passport:v1';

function usePassportStorage() {
  const [passport, setPassport] = useState<Passport>(emptyPassport);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<'read' | 'write' | null>(null);
  const stored = useRef<Passport | null>(null);
  const queue = useRef(Promise.resolve());

  const load = useCallback(() => {
    const read = queue.current.then(async () => {
      try {
        const next = decodePassport(await AsyncStorage.getItem(key));
        stored.current = next;
        setPassport(next);
        setError(null);
      } catch {
        stored.current = null;
        setError('read');
      } finally {
        setLoaded(true);
      }
    });
    queue.current = read;
  }, []);
  useEffect(() => { load(); }, [load]);

  const persist = useCallback(<T,>(update: (current: Passport) => { next: Passport; result: T }) => {
    const write = queue.current.then(async () => {
      const current = stored.current;
      if (!current) return undefined;
      const { next, result } = update(current);
      if (next === current) return result;
      try {
        await AsyncStorage.setItem(key, JSON.stringify(next));
        stored.current = next;
        setPassport(next);
        setError(null);
        return result;
      } catch {
        setError('write');
        return undefined;
      }
    });
    queue.current = write.then(() => undefined);
    return write;
  }, []);

  const saveIdentity = (identity: Identity) => {
    if (!validName(identity.name)) return Promise.resolve(undefined);
    return persist((current) => ({ next: { ...current, identity: { ...identity, name: normalizeName(identity.name) } }, result: true }));
  };

  const acknowledge = useCallback((earned: readonly string[]) => persist((current) => {
    const { seen, newIds } = discoverAwards(current.seen, earned);
    return { next: seen === current.seen ? current : { ...current, seen }, result: newIds };
  }), [persist]);

  return { passport, loaded, error, load, saveIdentity, acknowledge };
}

const PassportContext = createContext<ReturnType<typeof usePassportStorage> | null>(null);

export function PassportProvider({ children }: { children: ReactNode }) {
  const value = usePassportStorage();
  return <PassportContext.Provider value={value}>{children}</PassportContext.Provider>;
}

export function usePassport() {
  const context = useContext(PassportContext);
  if (!context) throw new Error('PassportProvider is required');
  return context;
}
