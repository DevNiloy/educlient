import { useMemo, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Avatar } from '../../components/Avatar';
import {
  TeacherAssignmentsApi,
  UsersApi,
  ClassesApi,
  SubjectsApi,
  ApiClientError,
  getToken,
} from '../../api/client';
import type { TeacherWithAssignmentsResponse } from '../../api/client';
import { useApi } from '../../api/useApi';
import type {
  TeacherAssignmentResponse,
  UserResponse,
  ClassResponse,
  SubjectResponse,
  CreateTeacherAssignmentRequest,
  UserRole,
} from '../../api/types';

/**
 * Map POST /api/TeacherAssignments error responses to user-friendly text.
 * Backend now returns distinct status codes + messages for different
 * failure modes. We display the server message verbatim whenever possible
 * (per the API contract), but a few cases get a more actionable phrasing.
 */
function formatTeacherAssignmentError(err: unknown): string {
  if (!(err instanceof ApiClientError)) {
    return 'Failed to assign teacher.';
  }
  const msg = (err.message || '').trim();
  const lower = msg.toLowerCase();

  // 404 — referenced entity no longer exists (teacher / class / subject)
  if (err.status === 404) {
    if (lower.startsWith('teacher')) return 'That teacher no longer exists. Refresh the page.';
    if (lower.startsWith('class'))   return 'That class no longer exists. Refresh the page.';
    if (lower.startsWith('subject')) return 'That subject no longer exists. Refresh the page.';
    return msg || 'That record no longer exists. Refresh the page.';
  }

  // 409 — duplicate (teacher, class, subject) tuple
  if (err.status === 409) {
    if (lower.includes('already')) return 'This teacher is already assigned to that class and subject.';
    return msg || 'This assignment already exists.';
  }

  // 400 — validation / business rules; surface the server message verbatim
  if (err.status === 400) {
    if (lower.includes('inactive'))         return msg || 'The teacher is inactive. Activate them in the Users page first.';
    if (lower.includes('not a teacher'))    return msg || "That user is not a teacher. Change their role to Teacher first.";
    if (lower.includes('required'))         return msg || 'Form is invalid — all three fields are required.';
    return msg || 'Form is invalid.';
  }

  // Anything else: trust the server's message, otherwise generic fallback.
  return msg || 'Failed to assign teacher.';
}

export default function AdminTeacherAssignments() {
  const token = getToken();

  const taApi = useApi<TeacherAssignmentResponse[]>(
    () => TeacherAssignmentsApi.list(token),
    [token]
  );
  const usersApi = useApi<UserResponse[]>(
    () => UsersApi.list(token).then((u) => u.filter((x) => x.role === (1 as UserRole) && x.isActive)),
    [token]
  );
  const classesApi = useApi<ClassResponse[]>(
    () => ClassesApi.list(token),
    [token]
  );
  const subjectsApi = useApi<SubjectResponse[]>(
    () => SubjectsApi.list(token),
    [token]
  );

  const [teacherF, setTeacherF] = useState<string>('all');
  const [classF, setClassF] = useState<string>('all');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    teacherId: '',
    classId: '',
    subjectId: '',
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(() => {
    const list = taApi.data ?? [];
    return list.filter((t) => {
      if (teacherF !== 'all' && String(t.teacherId) !== teacherF) return false;
      if (classF !== 'all' && String(t.classId) !== classF) return false;
      return true;
    });
  }, [taApi.data, teacherF, classF]);

  /**
   * Per-teacher assignment counts (debug panel).
   * Calls GET /api/TeacherAssignments/by-teacher/{id} for each active teacher
   * in parallel. The endpoint is admin-only and returns 404 if the teacher is
   * gone, which we just skip.
   */
  const teacherCounts = useApi<TeacherWithAssignmentsResponse[]>(
    async () => {
      const teachers = usersApi.data ?? [];
      const results = await Promise.all(
        teachers.map((u) =>
          TeacherAssignmentsApi.byTeacher(u.id, token).catch(() => null)
        )
      );
      return results.filter((r): r is TeacherWithAssignmentsResponse => r !== null);
    },
    [usersApi.data, token]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.teacherId || !form.classId || !form.subjectId) {
      setFormError('Teacher, class, and subject are all required.');
      return;
    }
    setSubmitting(true);
    try {
      const payload: CreateTeacherAssignmentRequest = {
        teacherId: Number(form.teacherId),
        classId: Number(form.classId),
        subjectId: Number(form.subjectId),
      };
      await TeacherAssignmentsApi.create(payload, token);
      setForm({ teacherId: '', classId: '', subjectId: '' });
      setShowForm(false);
      taApi.reload();
      teacherCounts.reload();
    } catch (err) {
      setFormError(formatTeacherAssignmentError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (t: TeacherAssignmentResponse) => {
    if (
      !confirm(
        `Remove ${t.teacherName} from ${t.subjectName} in ${t.className}?`
      )
    )
      return;
    try {
      await TeacherAssignmentsApi.remove(t.id, token);
      taApi.reload();
      teacherCounts.reload();
    } catch (err) {
      alert(
        err instanceof ApiClientError
          ? err.message || 'Failed to remove assignment.'
          : 'Failed to remove assignment.'
      );
    }
  };

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-4xl font-bold text-gray-900">Teacher Assignments</h1>
          <p className="mt-2 text-gray-500">
            Assign teachers to classes &amp; subjects so they can create assignments.
          </p>
        </div>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2.5 rounded-lg flex items-center gap-2"
        >
          <Plus size={16} /> New Assignment
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mt-6 card-soft p-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="text-xs font-semibold text-gray-500">Teacher</label>
            <select
              value={form.teacherId}
              onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
              className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
              required
            >
              <option value="">Select teacher</option>
              {(usersApi.data ?? []).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-500">Class</label>
            <select
              value={form.classId}
              onChange={(e) => setForm({ ...form, classId: e.target.value })}
              className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
              required
            >
              <option value="">Select class</option>
              {(classesApi.data ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-500">Subject</label>
            <select
              value={form.subjectId}
              onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
              className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
              required
            >
              <option value="">Select subject</option>
              {(subjectsApi.data ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-lg text-sm disabled:opacity-60"
            >
              {submitting ? 'Saving…' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold px-4 py-2 rounded-lg text-sm"
            >
              <X size={14} className="inline" />
            </button>
          </div>
          {formError && (
            <div className="md:col-span-4 text-sm text-rose-600">{formError}</div>
          )}
        </form>
      )}

      <div className="mt-8 card-soft p-4 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <select
            value={teacherF}
            onChange={(e) => setTeacherF(e.target.value)}
            className="select select-bordered select-sm"
          >
            <option value="all">All Teachers</option>
            {(usersApi.data ?? []).map((u) => (
              <option key={u.id} value={u.id}>
                {u.fullName}
              </option>
            ))}
          </select>
          <select
            value={classF}
            onChange={(e) => setClassF(e.target.value)}
            className="select select-bordered select-sm"
          >
            <option value="all">All Classes</option>
            {(classesApi.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={() => {
            setTeacherF('all');
            setClassF('all');
          }}
          className="text-sm text-gray-600 hover:text-gray-900"
        >
          Clear Filters
        </button>
      </div>

      {taApi.loading ? (
        <div className="mt-6 card-soft p-12 text-center text-gray-500">
          Loading…
        </div>
      ) : taApi.error ? (
        <div className="mt-6 card-soft p-12 text-center text-rose-600">
          {taApi.error}
        </div>
      ) : (
        <div className="mt-6 card-soft overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="text-left px-6 py-4 font-semibold">Teacher</th>
                <th className="text-left px-6 py-4 font-semibold">Subject</th>
                <th className="text-left px-6 py-4 font-semibold">Class</th>
                <th className="text-left px-6 py-4 font-semibold">Assigned</th>
                <th className="text-right px-6 py-4 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((t) => (
                <tr key={t.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={t.teacherName} size="md" />
                      <div>
                        <p className="font-semibold text-gray-900">
                          {t.teacherName}
                        </p>
                        <p className="text-xs text-gray-500">Teacher</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-700">
                    {t.subjectName}{' '}
                    <span className="text-xs text-gray-400">
                      ({t.subjectCode})
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-700">
                    {t.className}{' '}
                    <span className="text-xs text-gray-400">
                      ({t.classCode})
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {new Date(t.assignedAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: '2-digit',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => handleDelete(t)}
                      className="text-rose-500 hover:text-rose-700 text-xs"
                    >
                      <X size={14} className="inline" /> Remove
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-12 text-center text-gray-500"
                  >
                    No teacher assignments match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Per-teacher assignment counts — admin debug helper */}
      <div className="mt-8">
        <h2 className="text-lg font-semibold text-gray-900">
          Teachers &amp; their assignment counts
        </h2>
        <p className="text-sm text-gray-500 mt-1">
          Quick view of which teachers have zero (class, subject) assignments.
          These teachers won't be able to create assignments yet.
        </p>

        {teacherCounts.loading ? (
          <div className="mt-4 card-soft p-8 text-center text-gray-500">
            Loading…
          </div>
        ) : teacherCounts.error ? (
          <div className="mt-4 card-soft p-8 text-center text-rose-600">
            {teacherCounts.error}
          </div>
        ) : (
          <div className="mt-4 card-soft overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                <tr>
                  <th className="text-left px-6 py-3 font-semibold">Teacher</th>
                  <th className="text-left px-6 py-3 font-semibold">Email</th>
                  <th className="text-right px-6 py-3 font-semibold">
                    Assignments
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(teacherCounts.data ?? []).map((t) => (
                  <tr key={t.teacher.id} className="hover:bg-gray-50">
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={t.teacher.fullName} size="sm" />
                        <span className="font-medium text-gray-900">
                          {t.teacher.fullName}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-3 text-gray-600">
                      {t.teacher.email}
                    </td>
                    <td className="px-6 py-3 text-right">
                      {t.assignmentCount === 0 ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700">
                          0 — no assignments
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                          {t.assignmentCount}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
                {(teacherCounts.data ?? []).length === 0 && (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-6 py-8 text-center text-gray-500"
                    >
                      No teachers found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
