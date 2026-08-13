import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  Calendar,
  BookOpen,
  School,
} from 'lucide-react';
import { ProgressBar } from '../../components/ProgressBar';
import { AssignmentsApi, SubmissionsApi, ApiClientError, getToken } from '../../api/client';
import { useApi } from '../../api/useApi';
import type {
  AssignmentResponse,
  SubmissionResponse,
  AssignmentStatusCode,
} from '../../api/types';

type Filter = 'all' | 'draft' | 'published' | 'past_due';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'draft', label: 'Draft' },
  { id: 'published', label: 'Published' },
  { id: 'past_due', label: 'Past Due' },
];

function classifyStatus(
  a: AssignmentResponse,
  now: number
): AssignmentStatusCode | 'past_due' {
  if (a.status === 0) return 0;
  if (new Date(a.deadline).getTime() < now) return 'past_due';
  return 1;
}

export default function TeacherAssignments() {
  const navigate = useNavigate();
  const token = getToken();

  const assignmentsApi = useApi<AssignmentResponse[]>(
    () => AssignmentsApi.list(token),
    [token]
  );
  const submissionsApi = useApi<SubmissionResponse[]>(
    () => SubmissionsApi.list(token),
    [token]
  );

  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');

  const submissionsByAssignment = useMemo(() => {
    const map = new Map<number, number>();
    (submissionsApi.data ?? []).forEach((s) => {
      map.set(s.assignmentId, (map.get(s.assignmentId) ?? 0) + 1);
    });
    return map;
  }, [submissionsApi.data]);

  const filtered = useMemo(() => {
    const now = Date.now();
    const list = assignmentsApi.data ?? [];
    return list.filter((a) => {
      const cs = classifyStatus(a, now);
      if (filter === 'all') return true;
      if (filter === 'draft') return cs === 0;
      if (filter === 'published') return cs === 1;
      if (filter === 'past_due') return cs === 'past_due';
      return true;
    }).filter((a) => {
      if (
        query &&
        !a.title.toLowerCase().includes(query.toLowerCase()) &&
        !a.subjectName.toLowerCase().includes(query.toLowerCase())
      )
        return false;
      return true;
    });
  }, [assignmentsApi.data, filter, query]);

  // Reset to first page / reset filters if data changes
  useEffect(() => {
    /* no-op */
  }, [filter]);

  const handlePublish = async (a: AssignmentResponse) => {
    try {
      await AssignmentsApi.publish(a.id, token);
      assignmentsApi.reload();
    } catch (err) {
      alert(
        err instanceof ApiClientError ? err.message : 'Failed to publish.'
      );
    }
  };

  const handleDelete = async (a: AssignmentResponse) => {
    if (!confirm(`Delete assignment "${a.title}"?`)) return;
    try {
      await AssignmentsApi.remove(a.id, token);
      assignmentsApi.reload();
    } catch (err) {
      alert(
        err instanceof ApiClientError ? err.message : 'Failed to delete.'
      );
    }
  };

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-4xl font-bold text-gray-900">My Assignments</h1>
          <p className="mt-2 text-gray-500">
            Manage and track your classroom assignments.
          </p>
        </div>
        <button
          onClick={() => navigate('/teacher/assignments/create')}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-3 rounded-xl flex items-center gap-2"
        >
          + Create Assignment
        </button>
      </div>

      <div className="mt-8 card-soft p-4 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-2 flex-wrap">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                filter === f.id
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search assignments..."
              className="pl-9 pr-4 py-2 border border-gray-200 rounded-full text-sm w-72 bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
            />
          </div>
          <button
            onClick={() => setFilter('all')}
            className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600"
            title="Clear filters"
          >
            <SlidersHorizontal size={16} />
          </button>
        </div>
      </div>

      {assignmentsApi.loading ? (
        <div className="mt-6 card-soft p-12 text-center text-gray-500">
          Loading…
        </div>
      ) : assignmentsApi.error ? (
        <div className="mt-6 card-soft p-12 text-center text-rose-600">
          {assignmentsApi.error}
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((a) => {
            const cs = classifyStatus(a, Date.now());
            const isDraft = cs === 0;
            const isPublished = cs === 1;
            const isPast = cs === 'past_due';
            const submittedCount = submissionsByAssignment.get(a.id) ?? 0;
            const totalStudents = 0; // backend does not return totalStudents; submissions-only

            return (
              <div
                key={a.id}
                className={`card-soft p-6 ${isPast ? 'border-rose-200' : ''}`}
              >
                <div className="flex items-center justify-between">
                  {isDraft ? (
                    <span className="pill pill-neutral">● Draft</span>
                  ) : isPublished ? (
                    <span className="pill pill-success">● Published</span>
                  ) : (
                    <span className="pill pill-error">● Past Due</span>
                  )}
                </div>

                <h3 className="mt-4 text-xl font-bold text-gray-900">{a.title}</h3>

                <div className="mt-3 space-y-2 text-sm text-gray-600">
                  <p className="flex items-center gap-2">
                    <School size={14} className="text-gray-400" />
                    Class: {a.className}
                  </p>
                  <p className="flex items-center gap-2">
                    <BookOpen size={14} className="text-gray-400" />
                    Subject: {a.subjectName}
                  </p>
                  <p
                    className={`flex items-center gap-2 ${
                      isPast ? 'text-rose-600' : 'text-gray-600'
                    }`}
                  >
                    <Calendar size={14} />
                    Due:{' '}
                    {new Date(a.deadline).toLocaleDateString('en-US', {
                      month: 'short',
                      day: '2-digit',
                      year: 'numeric',
                    })}
                  </p>
                </div>

                <div className="mt-6">
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="text-gray-600">Submissions</span>
                    <span className="font-semibold text-gray-900">
                      {submittedCount}
                      {totalStudents > 0 ? `/${totalStudents}` : ''}
                    </span>
                  </div>
                  <ProgressBar
                    value={isPublished ? 50 : 0}
                    color={isPublished ? 'blue' : isPast ? 'green' : 'gray'}
                  />
                </div>

                <div className="mt-6 flex items-center gap-2">
                  {isPublished && (
                    <>
                      <button
                        onClick={() =>
                          navigate('/teacher/submissions', {
                            state: { assignmentId: a.id },
                          })
                        }
                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold"
                      >
                        View Submissions
                      </button>
                    </>
                  )}
                  {isDraft && (
                    <>
                      <button
                        onClick={() => handlePublish(a)}
                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold"
                      >
                        Publish
                      </button>
                      <button
                        onClick={() => handleDelete(a)}
                        className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-50"
                      >
                        Delete
                      </button>
                    </>
                  )}
                  {isPast && (
                    <>
                      <button
                        onClick={() =>
                          navigate('/teacher/submissions', {
                            state: { assignmentId: a.id },
                          })
                        }
                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold"
                      >
                        View Grades
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="col-span-full card-soft p-12 text-center">
              <p className="text-gray-500">
                No assignments in this category.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
