import { useMemo, useState } from 'react';
import { ArrowRight, Search, BarChart3, ListChecks } from 'lucide-react';
import { StatusPill } from '../../components/StatusPill';
import { SubmissionsApi, getToken } from '../../api/client';
import { useApi } from '../../api/useApi';
import { useAuth } from '../../context/AuthContext';
import type { SubmissionResponse, SubmissionStatusCode } from '../../api/types';

type Filter = 'all' | 'graded' | SubmissionStatusCode;

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 1, label: 'Graded' },
  { id: 0, label: 'Submitted' },
  { id: 3, label: 'Late' },
];

function statusToPill(s: SubmissionStatusCode) {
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

export default function StudentGrades() {
  const { user } = useAuth();
  const token = getToken();

  const subsApi = useApi<SubmissionResponse[]>(
    () => SubmissionsApi.my(token),
    [token]
  );

  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const list = subsApi.data ?? [];
    return list.filter((s) => {
      if (filter !== 'all' && s.status !== filter) return false;
      if (
        query &&
        !s.assignmentTitle.toLowerCase().includes(query.toLowerCase())
      )
        return false;
      return true;
    });
  }, [subsApi.data, filter, query]);

  // Aggregate stats
  const gradedScored = (subsApi.data ?? []).filter(
    (s) => s.status === 1 && s.marks !== null
  );

  // Look up max marks per assignment from deadline / no info — we don't have
  // an aggregate field; use the submission itself if backend fills it later.
  const avg = useMemo(() => {
    if (gradedScored.length === 0) return 0;
    const total = gradedScored.reduce(
      (sum, s) => sum + (s.marks ?? 0),
      0
    );
    const totalMax = gradedScored.reduce((sum) => {
      // Without per-submission max marks, assume 100 for ratio. Better: backend
      // could expose maximumMarks on the response. Using simple ratio of marks vs 100.
      return sum + 100;
    }, 0);
    return Math.round((total / totalMax) * 100);
  }, [gradedScored]);

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-4xl font-bold text-gray-900">
            My Submissions &amp; Grades
          </h1>
          <p className="mt-2 text-gray-500">
            Track your academic progress and recent feedback,{' '}
            {user?.fullName.split(' ')[0] ?? 'student'}.
          </p>
        </div>
        <div className="flex items-stretch gap-4">
          <div className="card-soft px-6 py-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
              <BarChart3 size={20} />
            </div>
            <div>
              <p className="text-xs text-gray-500">Average Score</p>
              <p className="text-2xl font-bold text-gray-900">{avg}%</p>
            </div>
          </div>
          <div className="card-soft px-6 py-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <ListChecks size={20} />
            </div>
            <div>
              <p className="text-xs text-gray-500">Assignments Graded</p>
              <p className="text-2xl font-bold text-gray-900">
                {gradedScored.length}{' '}
                <span className="text-sm text-gray-400 font-normal">
                  of {subsApi.data?.length ?? 0}
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 card-soft p-4 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-2 flex-wrap">
          {FILTERS.map((f) => (
            <button
              key={String(f.id)}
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
      </div>

      {subsApi.loading ? (
        <div className="mt-6 card-soft p-12 text-center text-gray-500">
          Loading…
        </div>
      ) : subsApi.error ? (
        <div className="mt-6 card-soft p-12 text-center text-rose-600">
          {subsApi.error}
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {filtered.map((s) => (
            <div key={s.id} className="card-soft p-6">
              <div className="flex items-start justify-between flex-wrap gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <StatusPill status={statusToPill(s.status)} />
                    <span className="text-sm text-gray-500">
                      Submitted{' '}
                      {new Date(s.submittedAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: '2-digit',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <h3 className="mt-3 text-xl font-bold text-gray-900">
                    {s.assignmentTitle}
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {s.className ? `${s.className} • ` : ''}
                    {s.subjectName ?? ''}
                  </p>
                  {s.status === 1 && s.feedback && (
                    <div className="mt-4 border-l-4 border-blue-500 bg-gray-50 px-4 py-3 rounded">
                      <p className="text-gray-700 italic">"{s.feedback}"</p>
                    </div>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <p className="text-4xl font-bold text-gray-900">
                    {s.marks ?? '--'}
                    <span className="text-base text-gray-400 font-normal">
                      /100
                    </span>
                  </p>
                  <button className="mt-2 text-blue-600 font-semibold text-sm flex items-center gap-1 hover:underline ml-auto">
                    View Details <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="card-soft p-12 text-center text-gray-500">
              No grades match these filters yet.
            </div>
          )}
        </div>
      )}
    </div>
  );
}