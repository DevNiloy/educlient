// =====================================================
//  RoleContext — Backwards-compatibility shim.
//  The new AuthContext owns the real role. This shim
//  re-exports useAuth so old imports continue to work,
//  and provides a fallback for the now-static `role`.
// =====================================================

import type { ReactNode } from 'react';
import { createContext, useContext, useMemo } from 'react';
import { useAuth } from './AuthContext';

export type Role = 'admin' | 'teacher' | 'student';

interface RoleContextValue {
  role: Role;
  setRole: (r: Role) => void;
}

const RoleContext = createContext<RoleContextValue | undefined>(undefined);

export function RoleProvider({ children }: { children: ReactNode }) {
  const { uiRole } = useAuth();
  const role = (uiRole ?? 'student') as Role;
  const value = useMemo<RoleContextValue>(
    () => ({
      role,
      // setRole is now a no-op since the real role comes from the backend.
      setRole: () => {
        /* intentionally disabled — role is server-driven */
      },
    }),
    [role]
  );
  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole(): RoleContextValue {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error('useRole must be used inside RoleProvider');
  return ctx;
}
