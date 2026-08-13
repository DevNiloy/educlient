import { useMemo } from 'react';
import {
  UserPlus,
  School,
  BookOpen,
  FileText,
  ListChecks,
  TrendingUp,
  Users,
} from 'lucide-react';
import { StatCard } from '../../components/StatCard';
import { BarChart } from '../../components/BarChart';
import {
  UsersApi,
  ClassesApi,
  SubjectsApi,
  AssignmentsApi,
  SubmissionsApi,
  getToken,
} from '../../api/client';
import { useApi } from '../../api/useApi';
import type {
  UserResponse,
  ClassResponse,
  SubjectResponse,
  AssignmentResponse,
  SubmissionResponse,
} from '../../api/types';

export default function AdminDashboard() {
  const token = getToken();

  const usersApi = useApi<UserResponse[]>(() => UsersApi.list(token), [token]);
  const classesApi = useApi<ClassResponse[]>(
    () => ClassesApi.list(token),
    [token]
  );
  const subjectsApi = useApi<SubjectResponse[]>(
    () => SubjectsApi.list(token),
    [token]
  );
  const assignmentsApi = useApi<AssignmentResponse[]>(
    () => AssignmentsApi.list(token),
    [token]
  );
  const submissionsApi = useApi<SubmissionResponse[]>(
    () => SubmissionsApi.list(token),
    [token]
  );

  const totalUsers = usersApi.data?.length ?? 0;
  const totalStudents = useMemo(
    () => (usersApi.data ?? []).filter((u) => u.role === 2).length,
    [usersApi.data]
  );
  const totalTeachers = useMemo(
    () => (usersApi.data ?? []).filter((u) => u.role === 1).length,
    [usersApi.data]
  );
  const totalClasses = classesApi.data?.length ?? 0;
  const totalSubjects = subjectsApi.data?.length ?? 0;
  const totalAssignments = assignmentsApi.data?.length ?? 0;
  const totalPublished = useMemo(
    () => (assignmentsApi.data ?? []).filter((a) => a.status === 1).length,
    [assignmentsApi.data]
  );
  const totalSubmissions = submissionsApi.data?.length ?? 0;
  const totalGraded = useMemo(
    () => (submissionsApi.data ?? []).filter((s) => s.status === 1).length,
    [submissionsApi.data]
  );

  // Build weekly stats from submissions (last 4 weeks)
  const weeklyStats = useMemo(() => {
    const buckets: { week: string; submissions: number }[] = [
      { week: '4w ago', submissions: 0 },
      { week: '3w ago', submissions: 0 },
      { week: '2w ago', submissions: 0 },
      { week: 'Last 7d', submissions: 0 },
    ];
    if (!submissionsApi.data) return buckets;
    const now = Date.now();
    const week = 7 * 24 * 60 * 60 * 1000;
    for (const s of submissionsApi.data) {
      const t = new Date(s.submittedAt).getTime();
      const diff = now - t;
      if (diff < week) buckets[3].submissions += 1;
      else if (diff < 2 * week) buckets[2].submissions += 1;
      else if (diff < 3 * week) buckets[1].submissions += 1;
      else if (diff < 4 * week) buckets[0].submissions += 1;
    }
    return buckets;
  }, [submissionsApi.data]);

  const stats = useMemo(
    () => [
      {
        label: 'Total Users',
        value: totalUsers,
        iconKey: 'users' as const,
        accent: 'blue' as const,
        helper: `${totalStudents} students • ${totalTeachers} teachers`,
      },
      {
        label: 'Classes',
        value: totalClasses,
        iconKey: 'book-open' as const,
        accent: 'amber' as const,
        helper: `${totalSubjects} subjects`,
      },
      {
        label: 'Assignments',
        value: totalAssignments,
        iconKey: 'file-text' as const,
        accent: 'green' as const,
        helper: `${totalPublished} published`,
      },
      {
        label: 'Submissions',
        value: totalSubmissions,
        iconKey: 'check-circle' as const,
        accent: 'purple' as const,
        helper: `${totalGraded} graded`,
      },
    ],
    [
      totalUsers,
      totalStudents,
      totalTeachers,
      totalClasses,
      totalSubjects,
      totalAssignments,
      totalPublished,
      totalSubmissions,
      totalGraded,
    ]
  );

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-4xl font-bold text-gray-900">Dashboard</h1>
          <p className="mt-2 text-gray-500">
            Welcome back, Admin. Here's what's happening today.
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <a
            href="/admin/users"
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2.5 rounded-lg flex items-center gap-2"
          >
            <UserPlus size={16} /> Add User
          </a>
          <a
            href="/admin/classes"
            className="border border-gray-300 text-gray-700 font-semibold px-4 py-2.5 rounded-lg flex items-center gap-2 hover:bg-gray-50"
          >
            <School size={16} /> Add Class
          </a>
          <a
            href="/admin/subjects"
            className="border border-gray-300 text-gray-700 font-semibold px-4 py-2.5 rounded-lg flex items-center gap-2 hover:bg-gray-50"
          >
            <BookOpen size={16} /> Add Subject
          </a>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((s) => (
          <StatCard key={s.label} stat={s} />
        ))}

        <div className="bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-xl p-6 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold tracking-wide opacity-80">
              ENGAGEMENT OVERVIEW
            </p>
            <div className="flex items-center gap-2">
              <FileText size={16} className="opacity-70" />
              <ListChecks size={16} className="opacity-70" />
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs opacity-70">Users</p>
              <p className="text-3xl font-bold">{totalUsers}</p>
            </div>
            <div>
              <p className="text-xs opacity-70">Assignments</p>
              <p className="text-3xl font-bold">{totalAssignments}</p>
            </div>
            <div>
              <p className="text-xs opacity-70">Submissions</p>
              <p className="text-3xl font-bold">{totalSubmissions}</p>
            </div>
            <div>
              <p className="text-xs opacity-70">Classes</p>
              <p className="text-3xl font-bold">{totalClasses}</p>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-sm font-medium">
            <TrendingUp size={16} /> Live counters
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <BarChart data={weeklyStats} />
        </div>

        <div className="card-soft p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-gray-900">Quick Snapshot</h3>
          </div>
          <div className="space-y-5">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 bg-blue-100 text-blue-600">
                <Users size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  {totalStudents} students enrolled
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Across {totalClasses} classes
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 bg-emerald-100 text-emerald-600">
                <FileText size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  {totalPublished} assignments live
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {totalAssignments - totalPublished} drafts
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 bg-amber-100 text-amber-600">
                <ListChecks size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  {totalGraded} submissions graded
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Out of {totalSubmissions} received
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 bg-purple-100 text-purple-600">
                <BookOpen size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  {totalSubjects} subjects in catalog
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {totalTeachers} active teachers
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
