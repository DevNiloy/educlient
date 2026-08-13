import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Eye,
  CheckCircle2,
  FileText,
  Calendar,
  User,
} from 'lucide-react';
import { StatusPill } from '../../components/StatusPill';
import { AssignmentsApi, SubmissionsApi, getToken } from '../../api/client';
import { useApi } from '../../api/useApi';
import type {
  AssignmentResponse,
  SubmissionResponse,
  AssignmentStatusCode,
} from '../../api/types';

const PAGE_SIZE = 5;

function statusToPill(s: AssignmentStatusCode): 'published' | 'draft' {
  return s === 1 ? 'published' : 'draft';
}

function submissionStatusLabel(s: SubmissionResponse['status']) {
  switch (s) {
    case 0:
      return 'submitted';
    case 1:
      return 'graded';
    case 2:
      return 'returned';
    case 3:
      return 'late';
  }
}

export default function AdminAssignments() {
  const token = getToken();

  const assignmentsApi = useApi<AssignmentResponse[]>(
    () => AssignmentsApi.list(token),
    [token]
  );
  const submissionsApi = useApi<SubmissionResponse[]>(
    () => SubmissionsApi.list(token),
    [token]
  );

  const [search, setSearch] = useState('');
  const [statusF, setStatusF] = useState<'all' | AssignmentStatusCode>('all');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const list = assignmentsApi.data ?? [];
    return list.filter((a) => {
      if (statusF !== 'all' && a.status !== statusF) return false;
      if (
        search &&
        !a.title.toLowerCase().includes(search.toLowerCase()) &&
        !a.subjectName.toLowerCase().includes(search.toLowerCase())
      )
        return false;
      return true;
    });
  }, [assignmentsApi.data, statusF, search]);

  // Pick a selected assignment once data loads
  useEffect(() => {
    if (selectedId == null && filtered.length > 0) {
      setSelectedId(filtered[0].id);
    }
  }, [filtered, selectedId]);

  useEffect(() => {
    setPage(1);
  }, [search, statusF]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const visible = filtered.slice(start, start + PAGE_SIZE);

  const selected = useMemo(
    () => (assignmentsApi.data ?? []).find((a) => a.id === selectedId) ?? null,
    [assignmentsApi.data, selectedId]
  );

  // Per-assignment submission count + list
  const submissionsForSelected = useMemo(() => {
    if (!selected) return [] as SubmissionResponse[];
    return (submissionsApi.data ?? []).filter(
      (s) => s.assignmentId === selected.id
    );
  }, [submissionsApi.data, selected]);

  const submissionStats = useMemo(() => {
    if (!selected) return { count: 0 };
    return { count: submissionsForSelected.length };
  }, [submissionsForSelected, selected]);

  return (
    <div>
      <div className="flex items-center gap-3 flex-wrap">
        <h1 className="text-4xl font-bold text-gray-900">All Assignments</h1>
        <span className="pill pill-info">Read Only</span>
      </div>
      <p className="mt-2 text-gray-500">
        Global oversight of all assigned coursework across the institution.
      </p>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="card-soft p-4 flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={statusF}
                onChange={(e) =>
                  setStatusF(
                    e.target.value === 'all'
                      ? 'all'
                      : (Number(e.target.value) as AssignmentStatusCode)
                  )
                }
                className="select select-bordered select-sm"
              >
                <option value="all">Status: All</option>
                <option value={1}>Published</option>
                <option value={0}>Draft</option>
              </select>
            </div>
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search assignments..."
                className="pl-9 pr-4 py-2 border border-gray-200 rounded-full text-sm w-72 bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
              />
            </div>
          </div>

          {assignmentsApi.loading ? (
            <div className="mt-6 card-soft p-12 text-center text-gray-500">
              Loading assignments…
            </div>
          ) : assignmentsApi.error ? (
            <div className="mt-6 card-soft p-12 text-center text-rose-600">
              {assignmentsApi.error}
            </div>
          ) : (
            <div className="mt-3 card-soft overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold">Title</th>
                    <th className="text-left px-4 py-3 font-semibold">
                      Class / Subject
                    </th>
                    <th className="text-left px-4 py-3 font-semibold">Teacher</th>
                    <th className="text-left px-4 py-3 font-semibold">Deadline</th>
                    <th className="text-left px-4 py-3 font-semibold">Status</th>
                    <th className="text-left px-4 py-3 font-semibold">
                      Submissions
                    </th>
                    <th className="text-right px-4 py-3 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {visible.map((a) => (
                    <tr
                      key={a.id}
                      className={`hover:bg-gray-50 cursor-pointer ${
                        selectedId === a.id ? 'bg-blue-50/50' : ''
                      }`}
                      onClick={() => setSelectedId(a.id)}
                    >
                      <td className="px-4 py-4 font-semibold text-gray-900 max-w-[180px]">
                        {a.title}
                      </td>
                      <td className="px-4 py-4 text-gray-600">
                        <div>{a.className}</div>
                        <div className="text-xs">{a.subjectName}</div>
                      </td>
                      <td className="px-4 py-4 text-gray-600">{a.teacherName}</td>
                      <td className="px-4 py-4 text-gray-600">
                        {new Date(a.deadline).toLocaleDateString('en-US', {
                          month: 'short',
                          day: '2-digit',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="px-4 py-4">
                        <StatusPill status={statusToPill(a.status)} />
                      </td>
                      <td className="px-4 py-4 text-gray-700">
                        {
                          (submissionsApi.data ?? []).filter(
                            (s) => s.assignmentId === a.id
                          ).length
                        }
                      </td>
                      <td className="px-4 py-4 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(a.id);
                          }}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          <Eye size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {visible.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-gray-500">
                        No assignments found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {!assignmentsApi.loading && !assignmentsApi.error && (
            <div className="mt-4 flex items-center justify-between text-sm text-gray-500">
              <span>
                Showing {filtered.length === 0 ? 0 : start + 1}–
                {Math.min(start + PAGE_SIZE, filtered.length)} of{' '}
                {filtered.length} assignments
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage === 1}
                  className="px-3 py-1 border border-gray-200 rounded hover:bg-gray-50 disabled:opacity-50"
                >
                  Prev
                </button>
                <span className="px-2">
                  {safePage} / {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage === totalPages}
                  className="px-3 py-1 border border-gray-200 rounded hover:bg-gray-50 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        {selected && (
          <div className="card-soft p-6 sticky top-6 self-start">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-xl font-bold text-gray-900">{selected.title}</h3>
              <span className="pill pill-info shrink-0">Read Only</span>
            </div>
            <p className="mt-1 text-sm text-gray-600 flex items-center gap-2">
              <FileText size={14} /> {selected.className} • {selected.subjectName}
            </p>

            <div className="mt-5">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Details
              </p>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-gray-500 flex items-center gap-1">
                    <User size={12} /> Teacher:
                  </dt>
                  <dd className="font-semibold text-gray-900">
                    {selected.teacherName}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500 flex items-center gap-1">
                    <Calendar size={12} /> Deadline:
                  </dt>
                  <dd className="font-semibold text-gray-900">
                    {new Date(selected.deadline).toLocaleString('en-US', {
                      month: 'short',
                      day: '2-digit',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">Max Marks:</dt>
                  <dd className="font-semibold text-gray-900">
                    {selected.maximumMarks}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">Status:</dt>
                  <dd>
                    <StatusPill status={statusToPill(selected.status)} />
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 pt-5 border-t border-gray-100">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Submissions ({submissionStats.count})
                </p>
                <CheckCircle2
                  size={14}
                  className="text-emerald-500"
                />
              </div>
              <div className="mt-3 space-y-2 max-h-64 overflow-y-auto">
                {submissionsForSelected.length === 0 ? (
                  <p className="text-xs text-gray-500">No submissions yet.</p>
                ) : (
                  submissionsForSelected.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50"
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-blue-500 text-white text-xs font-semibold flex items-center justify-center">
                          {s.studentName
                            .split(' ')
                            .map((n) => n[0])
                            .join('')
                            .toUpperCase()}
                        </div>
                        <span className="text-sm font-medium text-gray-900">
                          {s.studentName}
                        </span>
                      </div>
                      <span
                        className={`pill ${
                          s.status === 1
                            ? 'pill-success'
                            : s.status === 0
                            ? 'pill-info'
                            : 'pill-neutral'
                        }`}
                      >
                        {submissionStatusLabel(s.status)}
                        {s.marks !== null
                          ? ` (${s.marks}/${selected.maximumMarks})`
                          : ''}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}