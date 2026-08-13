import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  AlertTriangle,
  Clock,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import { StatusPill } from '../../components/StatusPill';
import {
  AssignmentsApi,
  SubmissionsApi,
  getToken,
} from '../../api/client';
import { useApi } from '../../api/useApi';
import type {
  AssignmentResponse,
  SubmissionResponse,
} from '../../api/types';

type Filter = 'all' | 'not_submitted' | 'submitted' | 'graded' | 'overdue';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'not_submitted', label: 'Not Submitted' },
  { id: 'submitted', label: 'Submitted' },
  { id: 'graded', label: 'Graded' },
  { id: 'overdue', label: 'Overdue' },
];

type CardStatus = 'missed' | 'not_submitted' | 'submitted' | 'graded' | 'overdue';

interface Card {
  id: number;
  title: string;
  subject: string;
  teacherName: string;
  maxMarks: number;
  deadline: string;
  status: CardStatus;
  dueLabel: string;
  score?: number;
}

function classify(
  a: AssignmentResponse,
  sub: SubmissionResponse | undefined,
  now: number
): { status: CardStatus; score?: number } {
  const past = new Date(a.deadline).getTime() < now;
  if (sub) {
    if (sub.status === 1) {
      return { status: 'graded', score: sub.marks ?? undefined };
    }
    return { status: 'submitted' };
  }
  if (past) return { status: past ? 'missed' : 'not_submitted' };
  return { status: 'not_submitted' };
}

function dueLabel(a: AssignmentResponse, now: number): string {
  const dt = new Date(a.deadline).getTime();
  const diff = dt - now;
  if (diff <= 0) {
    const lateBy = Math.abs(diff);
    const days = Math.floor(lateBy / (24 * 60 * 60 * 1000));
    return days === 0 ? 'Today' : `${days}d Late`;
  }
  const days = Math.floor(diff / (24 * 60 * 60 * 1000));
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `${days}d Left`;
}

export default function StudentAssignments() {
  const navigate = useNavigate();
  const token = getToken();

  const assignmentsApi = useApi<AssignmentResponse[]>(
    () => AssignmentsApi.listForStudent(token),
    [token]
  );
  const subsApi = useApi<SubmissionResponse[]>(
    () => SubmissionsApi.my(token),
    [token]
  );

  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<'date' | 'title' | 'subject'>('date');

  const submissionsByAssignment = useMemo(() => {
    const map = new Map<number, SubmissionResponse>();
    (subsApi.data ?? []).forEach((s) => map.set(s.assignmentId, s));
    return map;
  }, [subsApi.data]);

  const cards: Card[] = useMemo(() => {
    const now = Date.now();
    const list = assignmentsApi.data ?? [];
    return list.map((a) => {
      const sub = submissionsByAssignment.get(a.id);
      const cls = classify(a, sub, now);
      const dl = dueLabel(a, now);
      return {
        id: a.id,
        title: a.title,
        subject: a.subjectName,
        teacherName: a.teacherName,
        maxMarks: a.maximumMarks,
        deadline: a.deadline,
        status: cls.status,
        dueLabel: dl,
        score: cls.score,
      };
    });
  }, [assignmentsApi.data, submissionsByAssignment]);

  const filtered = useMemo(() => {
    let list = cards;
    if (filter !== 'all') list = list.filter((c) => c.status === filter);
    list = [...list].sort((a, b) => {
      if (sort === 'title') return a.title.localeCompare(b.title);
      if (sort === 'subject') return a.subject.localeCompare(b.subject);
      return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
    });
    return list;
  }, [cards, filter, sort]);

  const className = (assignmentsApi.data ?? [])[0]?.className;

  return (
    <div>
      <h1 className="text-4xl font-bold text-gray-900">My Assignments</h1>
      <p className="mt-2 text-gray-500">
        {className ? `Class ${className}` : 'Your class assignments'}
      </p>

      <div className="mt-8 flex items-center justify-between flex-wrap gap-4">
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
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span>Sort by:</span>
          <select
            value={sort}
            onChange={(e) =>
              setSort(e.target.value as 'date' | 'title' | 'subject')
            }
            className="border border-gray-200 rounded-lg px-3 py-2 bg-white text-sm font-medium"
          >
            <option value="date">Date</option>
            <option value="title">Title</option>
            <option value="subject">Subject</option>
          </select>
        </div>
      </div>

      {assignmentsApi.loading ? (
        <div className="mt-8 card-soft p-12 text-center text-gray-500">
          Loading…
        </div>
      ) : assignmentsApi.error ? (
        <div className="mt-8 card-soft p-12 text-center text-rose-600">
          {assignmentsApi.error}
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((a) => {
            const pillKey =
              a.status === 'graded'
                ? 'graded'
                : a.status === 'submitted'
                ? 'submitted'
                : a.status === 'missed'
                ? 'missed'
                : a.status === 'overdue'
                ? 'overdue'
                : 'not_submitted';

            const dueColor = a.dueLabel.includes('Late')
              ? 'text-rose-500'
              : a.dueLabel.includes('Tomorrow') || a.dueLabel.includes('Left')
              ? 'text-amber-600'
              : 'text-emerald-600';

            const dueIcon = a.dueLabel.includes('Late') ? (
              <AlertTriangle size={14} />
            ) : a.dueLabel.includes('Tomorrow') || a.dueLabel.includes('Left') ? (
              <Clock size={14} />
            ) : (
              <CheckCircle2 size={14} />
            );

            return (
              <div key={a.id} className="card-soft p-6 flex flex-col">
                <div className="flex items-center justify-between gap-2">
                  <StatusPill status={pillKey} />
                  <span
                    className={`text-xs font-medium flex items-center gap-1 ${dueColor}`}
                  >
                    {dueIcon}
                    {a.dueLabel}
                  </span>
                </div>

                <h3 className="mt-4 text-xl font-bold text-gray-900">
                  {a.title}
                </h3>
                <p className="mt-1 text-sm text-gray-500">{a.subject}</p>
                <p className="mt-1 text-xs text-gray-400">
                  By {a.teacherName}
                </p>

                <div className="mt-6 pt-6 border-t border-gray-100 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-500">
                      {a.status === 'graded' ? 'Score' : 'Max Marks'}
                    </p>
                    <p className="text-2xl font-bold text-gray-900">
                      {a.status === 'graded' && a.score !== undefined ? (
                        <>
                          <span className="text-emerald-600">{a.score}</span>
                          <span className="text-gray-400 text-base">
                            {' '}
                            / {a.maxMarks}
                          </span>
                        </>
                      ) : (
                        a.maxMarks
                      )}
                    </p>
                  </div>
                  {(a.status === 'not_submitted' ||
                    a.status === 'missed' ||
                    a.status === 'overdue') && (
                    <button
                      onClick={() => navigate(`/student/assignments/${a.id}`)}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-1"
                    >
                      {a.status === 'missed' ? 'Submit Late' : 'Start'}{' '}
                      <ArrowRight size={16} />
                    </button>
                  )}
                  {a.status === 'submitted' && (
                    <button
                      onClick={() => navigate(`/student/assignments/${a.id}`)}
                      className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-gray-50"
                    >
                      View Submission
                    </button>
                  )}
                  {a.status === 'graded' && (
                    <button
                      onClick={() => navigate('/student/grades')}
                      className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-gray-50"
                    >
                      View Feedback
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!assignmentsApi.loading &&
        !assignmentsApi.error &&
        filtered.length === 0 && (
          <div className="card-soft p-12 text-center mt-8">
            <BookOpen size={36} className="text-gray-300 mx-auto" />
            <p className="mt-4 text-gray-500">
              No assignments in this category.
            </p>
          </div>
        )}
    </div>
  );
}