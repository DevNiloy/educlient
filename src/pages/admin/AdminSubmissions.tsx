import { useMemo, useState } from 'react';
import { Search, Download, Eye } from 'lucide-react';
import { Avatar } from '../../components/Avatar';
import { StatusPill } from '../../components/StatusPill';
import {
  SubmissionsApi,
  AssignmentsApi,
  getToken,
} from '../../api/client';
import { useApi } from '../../api/useApi';
import type {
  SubmissionResponse,
  AssignmentResponse,
  SubmissionStatusCode,
} from '../../api/types';

const PAGE_SIZE = 5;

function statusToKey(s: SubmissionStatusCode) {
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

export default function AdminSubmissions() {
  const token = getToken();

  const submissionsApi = useApi<SubmissionResponse[]>(
    () => SubmissionsApi.list(token),
    [token]
  );
  const assignmentsApi = useApi<AssignmentResponse[]>(
    () => AssignmentsApi.list(token),
    [token]
  );

  const [search, setSearch] = useState('');
  const [assignmentF, setAssignmentF] = useState<string>('all');
  const [statusF, setStatusF] = useState<'all' | SubmissionStatusCode>('all');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const list = submissionsApi.data ?? [];
    return list.filter((s) => {
      if (search && !s.studentName.toLowerCase().includes(search.toLowerCase()))
        return false;
      if (statusF !== 'all' && s.status !== statusF) return false;
      if (assignmentF !== 'all' && String(s.assignmentId) !== assignmentF)
        return false;
      return true;
    });
  }, [submissionsApi.data, search, statusF, assignmentF]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const visible = filtered.slice(start, start + PAGE_SIZE);

  const handleExport = () => {
    const headers = [
      'Student',
      'Assignment',
      'Class',
      'Submitted At',
      'Status',
      'Marks',
    ];
    const rows = filtered.map((s) => [
      s.studentName,
      s.assignmentTitle,
      s.className ?? '',
      new Date(s.submittedAt).toISOString(),
      statusToKey(s.status),
      s.marks !== null ? `${s.marks}` : '',
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `submissions-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-4xl font-bold text-gray-900">All Submissions</h1>
          <p className="mt-2 text-gray-500">
            Global oversight of all student work across the institution.
          </p>
        </div>
        <button
          onClick={handleExport}
          className="border border-gray-300 text-gray-700 font-semibold px-4 py-2.5 rounded-lg flex items-center gap-2 hover:bg-gray-50"
        >
          <Download size={16} /> Export CSV
        </button>
      </div>

      <div className="mt-8 card-soft p-4 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={assignmentF}
            onChange={(e) => {
              setAssignmentF(e.target.value);
              setPage(1);
            }}
            className="select select-bordered select-sm"
          >
            <option value="all">All Assignments</option>
            {(assignmentsApi.data ?? []).map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
          </select>
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by student..."
              className="pl-9 pr-4 py-2 border border-gray-200 rounded-full text-sm w-64 bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
            />
          </div>
          <select
            value={statusF}
            onChange={(e) => {
              setStatusF(
                e.target.value === 'all'
                  ? 'all'
                  : (Number(e.target.value) as SubmissionStatusCode)
              );
              setPage(1);
            }}
            className="select select-bordered select-sm"
          >
            <option value="all">All Statuses</option>
            <option value={1}>Graded</option>
            <option value={0}>Submitted</option>
            <option value={3}>Late</option>
            <option value={2}>Returned</option>
          </select>
        </div>
      </div>

      {submissionsApi.loading ? (
        <div className="mt-6 card-soft p-12 text-center text-gray-500">
          Loading…
        </div>
      ) : submissionsApi.error ? (
        <div className="mt-6 card-soft p-12 text-center text-rose-600">
          {submissionsApi.error}
        </div>
      ) : (
        <div className="mt-6 card-soft overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="text-left px-6 py-4 font-semibold">Student</th>
                <th className="text-left px-6 py-4 font-semibold">Assignment</th>
                <th className="text-left px-6 py-4 font-semibold">Class</th>
                <th className="text-left px-6 py-4 font-semibold">Submitted</th>
                <th className="text-left px-6 py-4 font-semibold">Status</th>
                <th className="text-left px-6 py-4 font-semibold">Marks</th>
                <th className="text-right px-6 py-4 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visible.map((s) => (
                <tr key={s.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={s.studentName} size="md" />
                      <span className="font-semibold text-gray-900">
                        {s.studentName}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-700">
                    {s.assignmentTitle}
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {s.className ?? '—'}
                    {s.classCode ? ` (${s.classCode})` : ''}
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {new Date(s.submittedAt).toLocaleString('en-US', {
                      month: 'short',
                      day: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="px-6 py-4">
                    <StatusPill status={statusToKey(s.status)} />
                  </td>
                  <td className="px-6 py-4 font-semibold text-gray-900">
                    {s.marks !== null ? (
                      s.marks
                    ) : (
                      <span className="text-gray-400">--</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-blue-600 hover:text-blue-800">
                      <Eye size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    No submissions match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {!submissionsApi.loading && !submissionsApi.error && (
        <div className="mt-4 flex items-center justify-between text-sm text-gray-500">
          <span>
            Showing {filtered.length === 0 ? 0 : start + 1} to{' '}
            {Math.min(start + PAGE_SIZE, filtered.length)} of {filtered.length}{' '}
            entries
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
  );
}
