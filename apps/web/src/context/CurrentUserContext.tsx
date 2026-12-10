import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import { LOCAL_STORAGE_USER_KEY } from '../api/client';
import { AuthApi, CurrentUserProfile } from '../api/endpoints';

interface CurrentUserContextValue {
  user: CurrentUserProfile | null;
  loading: boolean;
  signIn: (userId: string) => Promise<void>;
  signOut: () => void;
}

const CurrentUserContext = createContext<CurrentUserContextValue | undefined>(undefined);

export function CurrentUserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const stored = localStorage.getItem(LOCAL_STORAGE_USER_KEY);
    if (!stored) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await AuthApi.me();
      setUser(me);
    } catch {
      localStorage.removeItem(LOCAL_STORAGE_USER_KEY);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const signIn = useCallback(
    async (userId: string) => {
      localStorage.setItem(LOCAL_STORAGE_USER_KEY, userId);
      setLoading(true);
      await load();
    },
    [load],
  );

  const signOut = useCallback(() => {
    localStorage.removeItem(LOCAL_STORAGE_USER_KEY);
    setUser(null);
  }, []);

  return (
    <CurrentUserContext.Provider value={{ user, loading, signIn, signOut }}>
      {children}
    </CurrentUserContext.Provider>
  );
}

export function useCurrentUser() {
  const ctx = useContext(CurrentUserContext);
  if (!ctx) throw new Error('useCurrentUser must be used within CurrentUserProvider');
  return ctx;
}
