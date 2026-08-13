// =====================================================
//  ProtectedRoute — gates dashboard pages by JWT & role.
//  Unauthenticated → /login. Wrong role → welcome page.
// =====================================================

import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { Role } from '../context/AuthContext';

interface ProtectedRouteProps {
  allow: Role[];
  children: ReactNode;
}

export function ProtectedRoute({ allow, children }: ProtectedRouteProps) {
  const { user, initializing } = useAuth();

  if (initializing) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Loading…
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allow.includes(user.role)) {
    // Redirect to the user's own dashboard
    const home =
      user.role === 'Admin'
        ? '/admin/dashboard'
        : user.role === 'Teacher'
        ? '/teacher/assignments'
        : '/student/assignments';
    return <Navigate to={home} replace />;
  }

  return <>{children}</>;
}
