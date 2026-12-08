"use client";

import { onAuthStateChanged, type User } from "firebase/auth";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { getFirebaseAuth } from "@/lib/firebase/client";

interface AuthContextValue {
  user: User | null;
  isReady: boolean;
  error: string | null;
  refresh: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [user, setUser] = useState<User | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generation, setGeneration] = useState(0);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      unsubscribe = onAuthStateChanged(
        getFirebaseAuth(),
        (nextUser) => {
          setUser(nextUser);
          setIsReady(true);
          setError(null);
          if (timeout) clearTimeout(timeout);
        },
        () => {
          setUser(null);
          setIsReady(true);
          setError(
            "Could not read the saved sign-in session. Please sign in again.",
          );
        },
      );
      timeout = setTimeout(() => setIsReady(true), 8000);
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "Firebase is not configured.";
      timeout = setTimeout(() => {
        setError(message);
        setIsReady(true);
      }, 0);
    }
    return () => {
      unsubscribe?.();
      if (timeout) clearTimeout(timeout);
    };
  }, [generation]);

  const refresh = useCallback(() => {
    setIsReady(false);
    setGeneration((current) => current + 1);
  }, []);
  const value = useMemo(
    () => ({ user, isReady, error, refresh }),
    [user, isReady, error, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider.");
  return value;
}
