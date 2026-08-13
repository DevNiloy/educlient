import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Search, Clock, ChevronDown } from 'lucide-react';
import { StatusPill } from '../../components/StatusPill';
import { Avatar } from '../../components/Avatar';
import {
  AssignmentsApi,
  SubmissionsApi,
  getToken,
} from '../../api/client';
import { useApi } from '../../api/useApi';
import type {
  AssignmentResponse,
  SubmissionResponse,
  SubmissionStatusCode,
} from '../../api/types';

type StatusFilter = 'all' | SubmissionStatusCode;

const FILTERS: { id: StatusFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 0, label: 'Submitted' },
  { id: 3, label: 'Late' },
  { id: 1, label: 'Graded' },
];

function statusKey(s: SubmissionStatusCode) {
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

export default function TeacherSubmissions() {
  const navigate = useNavigate();
  const location = useLocation();
  const token = getToken();

  // Pull assignments owned by this teacher
  const assignmentsApi = useApi<AssignmentResponse[]>(
    () => AssignmentsApi.list(token),
    [token]
  );

  const [selectedAssignmentId, setSelectedAssignmentId] = useState<
    number | null
  >(
    (location.state as { assignmentId?: number } | null)?.assignmentId ?? null
  );

  // When assignments load, pick the first or honor passed id
  useEffect(() => {
    if (assignmentsApi.data && assignmentsApi.data.length > 0) {
      if (
        selectedAssignmentId == null ||
        !assignmentsApi.data.some((a) => a.id === selectedAssignmentId)
      ) {
        setSelectedAssignmentId(assignmentsApi.data[0].id);
      }
    }
  }, [assignmentsApi.data, selectedAssignmentId]);

  const submissionsApi = useApi<SubmissionResponse[]>(
    () =>
      selectedAssignmentId
        ? SubmissionsApi.forAssignment(selectedAssignmentId, token)
        : Promise.resolve([] as SubmissionResponse[]),
    [selectedAssignmentId, token]
  );

  const [filter, setFilter] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const list = submissionsApi.data ?? [];
    return list.filter((s) => {
      if (filter !== 'all' && s.status !== filter) return false;
      if (query && !s.studentName.toLowerCase().includes(query.toLowerCase()))
        return false;
      return true;
    });
  }, [submissionsApi.data, filter, query]);

  const submitted = (submissionsApi.data ?? []).filter(
    (s) => s.status !== 3 || true
  ).length;
  const total = submissionsApi.data?.length ?? 0;

  const sampleAssignment = useMemo(
    () =>
      (assignmentsApi.data ?? []).find(
        (a) => a.id === selectedAssignmentId
      ) ?? null,
    [assignmentsApi.data, selectedAssignmentId]
  );

  return (
    <div>
      <div className="card-soft p-6 flex items-center justify-between flex-wrap gap-4">
        <div className="flex-1 min-w-0">
          <h1 className="text-3xl font-bold text-gray-900">
            {sampleAssignment?.title ?? 'Submissions'}
          </h1>
          <div className="mt-3 flex items-center gap-6 text-sm text-gray-600 flex-wrap">
            <span className="flex items-center gap-1.5">
              🏫 {sampleAssignment?.className ?? '—'}
            </span>
            <span className="flex items-center gap-1.5">
              📘 {sampleAssignment?.subjectName ?? '—'}
            </span>
            <span className="flex items-center gap-1.5 text-rose-600">
              📅{' '}
              {sampleAssignment
                ? new Date(sampleAssignment.deadline).toLocaleDateString(
                    'en-US',
                    { month: 'short', day: '2-digit', year: 'numeric' }
                  )
                : '—'}
            </span>
            <span className="flex items-center gap-1.5">
              🏆 Max Marks {sampleAssignment?.maximumMarks ?? '—'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <select
              value={selectedAssignmentId ?? ''}
              onChange={(e) =>
                setSelectedAssignmentId(Number(e.target.value) || null)
              }
              className="appearance-none bg-white border border-gray-200 rounded-lg pl-4 pr-10 py-2 text-sm font-semibold text-gray-700"
            >
              {(assignmentsApi.data ?? []).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            />
          </div>
          <div className="card-soft bg-blue-50/50 border-blue-100 px-5 py-3 text-center">
            <p className="text-2xl font-bold text-blue-700">
              {submitted} / {total}
            </p>
            <p className="text-xs font-semibold text-gray-500 tracking-wider">
              SUBMITTED
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 card-soft p-4 flex items-center justify-between flex-wrap gap-4">
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by student name..."
            className="pl-9 pr-4 py-2 border border-gray-200 rounded-full text-sm w-80 bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
          />
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm text-gray-600">Filter Status:</span>
          {FILTERS.map((f) => (
            <button
              key={String(f.id)}
              onClick={() => setFilter(f.id)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                filter === f.id
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
              }`}
            >
              {f.label}
            </button>
          ))}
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
        <div className="mt-6 space-y-3">
          {filtered.map((s) => (
            <div
              key={s.id}
              className="card-soft p-5 flex items-center justify-between flex-wrap gap-4"
            >
              <div className="flex items-center gap-4">
                <Avatar name={s.studentName} size="md" />
                <div>
                  <p className="font-bold text-gray-900">{s.studentName}</p>
                  <p className="text-sm text-gray-500 flex items-center gap-1.5">
                    <Clock size={14} />
                    {new Date(s.submittedAt).toLocaleString('en-US', {
                      month: 'short',
                      day: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <StatusPill status={statusKey(s.status)} />
                  {s.status === 1 && s.marks !== null && (
                    <p className="mt-1 text-lg font-bold text-emerald-600">
                      {s.marks}/{sampleAssignment?.maximumMarks ?? 100}
                    </p>
                  )}
                </div>
                <button
                  onClick={() =>
                    navigate(
                      `/teacher/submissions/${s.assignmentId}/${s.studentId}`,
                      { state: { submissionId: s.id } }
                    )
                  }
                  className={
                    s.status === 1
                      ? 'px-5 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-50'
                      : 'px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold'
                  }
                >
                  {s.status === 1 ? 'View' : 'Grade'}
                </button>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="card-soft p-12 text-center text-gray-500">
              No submissions match these filters.
            </div>
          )}
        </div>
      )}
    </div>
  );
}