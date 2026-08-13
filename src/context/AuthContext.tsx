// =====================================================
//  AuthContext — single source of truth for the logged-in
//  user. Token + profile are persisted in localStorage
//  and revalidated against `/api/Auth/me` on app load.
// =====================================================

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { AuthApi, getToken, setToken, ApiClientError } from '../api/client';
import type { MeResponse } from '../api/types';

export type Role = 'Admin' | 'Teacher' | 'Student';

export interface CurrentUser {
  userId: number;
  fullName: string;
  email: string;
  role: Role;
  classId: number | null;
  className: string | null;
  classCode: string | null;
}

interface AuthContextValue {
  user: CurrentUser | null;
  token: string | null;
  initializing: boolean;
  /** Single source of UI role (lowercase) for components. */
  uiRole: 'admin' | 'teacher' | 'student' | null;
  login: (email: string, password: string) => Promise<CurrentUser>;
  logout: () => void;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function toCurrentUser(me: MeResponse): CurrentUser {
  return {
    userId: me.userId,
    fullName: me.fullName,
    email: me.email,
    role: me.role,
    classId: me.classId,
    className: me.className,
    classCode: me.classCode,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [token, setTokenState] = useState<string | null>(getToken());
  const [initializing, setInitializing] = useState<boolean>(true);

  const refreshMe = useCallback(async () => {
    try {
      const me = await AuthApi.me();
      setUser(toCurrentUser(me));
    } catch (err) {
      // If 401 or any error, fall back to clearing credentials.
      if (err instanceof ApiClientError && (err.status === 401 || err.status === 403)) {
        setToken(null);
        setTokenState(null);
      }
      setUser(null);
    }
  }, []);

  // On mount, if we have a token, fetch /me to validate & populate user
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (getToken()) {
          const me = await AuthApi.me();
          if (!cancelled) setUser(toCurrentUser(me));
        }
      } catch {
        // ignore — refreshMe already handles it
      } finally {
        if (!cancelled) setInitializing(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await AuthApi.login({ email, password });
    setToken(res.token);
    setTokenState(res.token);
    // Hit /me to get class info (LoginResponse doesn't include classId)
    const me = await AuthApi.me(res.token);
    const cu = toCurrentUser(me);
    setUser(cu);
    return cu;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setTokenState(null);
    setUser(null);
  }, []);

  const uiRole: AuthContextValue['uiRole'] = user
    ? user.role === 'Admin'
      ? 'admin'
      : user.role === 'Teacher'
      ? 'teacher'
      : 'student'
    : null;

  const value = useMemo<AuthContextValue>(
    () => ({ user, token, initializing, uiRole, login, logout, refreshMe }),
    [user, token, initializing, uiRole, login, logout, refreshMe]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
