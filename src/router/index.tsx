// ============================================================
//  router/index.tsx
//  All routes for the entire app. Each role has its own layout
//  (sidebar + topbar). ProtectedRoute guards the dashboard
//  subtrees by JWT and role.
// ============================================================

import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import type { RouteObject } from 'react-router-dom';

import Login from '../pages/Login';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { Topbar } from '../layouts/Topbar';
import { StudentSidebar } from '../layouts/StudentSidebar';
import { TeacherSidebar } from '../layouts/TeacherSidebar';
import { AdminSidebar } from '../layouts/AdminSidebar';
import { ProtectedRoute } from '../components/ProtectedRoute';

import StudentAssignments from '../pages/student/StudentAssignments';
import StudentAssignmentDetail from '../pages/student/StudentAssignmentDetail';
import StudentGrades from '../pages/student/StudentGrades';
import StudentProfile from '../pages/student/StudentProfile';

import TeacherAssignments from '../pages/teacher/TeacherAssignments';
import TeacherCreateAssignment from '../pages/teacher/TeacherCreateAssignment';
import TeacherSubmissions from '../pages/teacher/TeacherSubmissions';
import TeacherGradeSubmission from '../pages/teacher/TeacherGradeSubmission';
import TeacherProfile from '../pages/teacher/TeacherProfile';

import AdminDashboard from '../pages/admin/AdminDashboard';
import AdminUsers from '../pages/admin/AdminUsers';
import AdminClasses from '../pages/admin/AdminClasses';
import AdminSubjects from '../pages/admin/AdminSubjects';
import AdminTeacherAssignments from '../pages/admin/AdminTeacherAssignments';
import AdminAssignments from '../pages/admin/AdminAssignments';
import AdminSubmissions from '../pages/admin/AdminSubmissions';
import AdminSettings from '../pages/admin/AdminSettings';

import { useAuth } from '../context/AuthContext';

/** Wraps a sidebar+topbar layout. */
function makeDashboard(sidebar: ReactNode, title: string, compact = false) {
  return (
    <DashboardLayout
      sidebar={sidebar}
      topbar={<Topbar title={title} compact={compact} />}
    />
  );
}

/** At the root URL, redirect based on the logged-in user's role. */
function RoleRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  const home =
    user.role === 'Admin'
      ? '/admin/dashboard'
      : user.role === 'Teacher'
      ? '/teacher/assignments'
      : '/student/assignments';
  return <Navigate to={home} replace />;
}

// ---------------------------------------------------------------
//  The exported routes array (single source of truth)
// ---------------------------------------------------------------
export const routes: RouteObject[] = [
  { path: '/login', element: <Login /> },

  // ---------------- STUDENT ----------------
  {
    path: '/student',
    element: (
      <ProtectedRoute allow={['Student']}>
        {makeDashboard(<StudentSidebar />, 'EduPortal')}
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="assignments" replace /> },
      { path: 'assignments', element: <StudentAssignments /> },
      { path: 'assignments/:id', element: <StudentAssignmentDetail /> },
      { path: 'grades', element: <StudentGrades /> },
      { path: 'profile', element: <StudentProfile /> },
    ],
  },

  // ---------------- TEACHER ----------------
  {
    path: '/teacher',
    element: (
      <ProtectedRoute allow={['Teacher']}>
        {makeDashboard(<TeacherSidebar />, 'EduTrack', true)}
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="assignments" replace /> },
      { path: 'assignments', element: <TeacherAssignments /> },
      { path: 'assignments/create', element: <TeacherCreateAssignment /> },
      { path: 'submissions', element: <TeacherSubmissions /> },
      {
        path: 'submissions/assignment/:assignmentId',
        element: <TeacherSubmissions />,
      },
      {
        path: 'submissions/:assignmentId/:studentId',
        element: <TeacherGradeSubmission />,
      },
      { path: 'profile', element: <TeacherProfile /> },
    ],
  },

  // ---------------- ADMIN ----------------
  {
    path: '/admin',
    element: (
      <ProtectedRoute allow={['Admin']}>
        {makeDashboard(<AdminSidebar />, 'EduTrack')}
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: 'dashboard', element: <AdminDashboard /> },
      { path: 'users', element: <AdminUsers /> },
      { path: 'classes', element: <AdminClasses /> },
      { path: 'subjects', element: <AdminSubjects /> },
      { path: 'teacher-assignments', element: <AdminTeacherAssignments /> },
      { path: 'assignments', element: <AdminAssignments /> },
      { path: 'submissions', element: <AdminSubmissions /> },
      { path: 'settings', element: <AdminSettings /> },
    ],
  },

  { path: '/', element: <RoleRedirect /> },
  { path: '*', element: <Navigate to="/" replace /> },
];
