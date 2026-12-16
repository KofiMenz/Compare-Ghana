import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { AppUser } from '../types';
import { isFirebaseReady, signIn, signUp, signOutUser, subscribeAuth } from '../services/auth';

interface AuthContextValue {
  user: AppUser | null;
  loading: boolean;
  firebaseReady: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string, region?: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const firebaseReady = isFirebaseReady();

  useEffect(() => {
    const unsub = subscribeAuth((u) => {
      setUser(u);
      setLoading(false);
    });
    // If Firebase isn't configured the callback fires synchronously; ensure
    // loading still resolves if the subscription never emits.
    const timer = setTimeout(() => setLoading(false), 3000);
    return () => {
      unsub();
      clearTimeout(timer);
    };
  }, []);

  const value: AuthContextValue = {
    user,
    loading,
    firebaseReady,
    signIn: async (email, password) => {
      setUser(await signIn(email, password));
    },
    signUp: async (email, password, displayName, region) => {
      setUser(await signUp(email, password, displayName, region));
    },
    signOut: async () => {
      await signOutUser();
      setUser(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
