import { useEffect, useMemo, useState } from 'react';
import {
  useNavigate,
  useParams,
  Link,
} from 'react-router-dom';
import {
  ChevronRight,
  UploadCloud,
  FileText,
  Clock,
  Star,
  AlertCircle,
  Bold,
  Italic,
  List,
} from 'lucide-react';
import {
  AssignmentsApi,
  SubmissionsApi,
  ApiClientError,
  getToken,
} from '../../api/client';
import { useApi } from '../../api/useApi';
import type {
  AssignmentResponse,
  SubmissionResponse,
} from '../../api/types';

export default function StudentAssignmentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = getToken();

  const numericId = useMemo(() => {
    const n = Number(id);
    return Number.isFinite(n) ? n : null;
  }, [id]);

  const assignmentApi = useApi<AssignmentResponse | null>(
    async () => {
      if (!numericId) return null;
      return AssignmentsApi.get(numericId, token);
    },
    [numericId, token]
  );

  const subsApi = useApi<SubmissionResponse[]>(
    () => SubmissionsApi.my(token),
    [token]
  );

  const mySubmission = useMemo(() => {
    if (!numericId) return undefined;
    return (subsApi.data ?? []).find((s) => s.assignmentId === numericId);
  }, [subsApi.data, numericId]);

  const assignment = assignmentApi.data;

  const [answer, setAnswer] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Pre-fill answer when editing existing submission
  useEffect(() => {
    if (mySubmission) {
      setAnswer(mySubmission.answer);
    }
  }, [mySubmission]);

  const handleSubmit = async () => {
    if (!assignment) return;
    if (!answer.trim()) {
      setError('Please enter your answer before submitting.');
      return;
    }
    if (answer.length > 20000) {
      setError('Answer must be at most 20000 characters.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      if (mySubmission) {
        await SubmissionsApi.update(mySubmission.id, { answer }, token);
      } else {
        await SubmissionsApi.create(
          { assignmentId: assignment.id, answer },
          token
        );
      }
      navigate('/student/assignments');
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Failed to submit.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (assignmentApi.loading) {
    return (
      <div className="card-soft p-12 text-center text-gray-500">
        Loading…
      </div>
    );
  }
  if (assignmentApi.error || !assignment) {
    return (
      <div className="card-soft p-12 text-center text-rose-600">
        {assignmentApi.error ?? 'Assignment not found.'}
      </div>
    );
  }

  const dl = new Date(assignment.deadline);
  const diff = dl.getTime() - Date.now();
  const daysLeft = Math.max(0, Math.floor(diff / (24 * 60 * 60 * 1000)));
  const hoursLeft = Math.max(0, Math.floor((diff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000)));
  const isPast = diff < 0;
  const isGraded = mySubmission?.status === 1;

  return (
    <div>
      <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
        <Link to="/student/assignments" className="hover:text-blue-600">
          My Assignments
        </Link>
        <ChevronRight size={14} />
        <span className="text-gray-700">{assignment.title}</span>
      </div>

      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-3xl font-bold text-gray-900">
              {assignment.title}
            </h1>
            <span className="pill pill-success">{assignment.subjectName}</span>
            <span className="pill pill-neutral">{assignment.className}</span>
          </div>
          <p className="mt-2 text-sm text-gray-500">
            👤 Teacher: {assignment.teacherName}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="card-soft px-5 py-3 text-center">
            <p className="text-xs font-semibold text-gray-500 flex items-center gap-1 justify-center">
              <Clock size={14} className="text-rose-500" />{' '}
              {isPast ? 'PAST DUE' : 'DUE IN'}
            </p>
            <p
              className={`text-xl font-bold ${
                isPast ? 'text-gray-500' : 'text-rose-600'
              }`}
            >
              {isPast ? '0d 0h' : `${daysLeft}d ${hoursLeft}h`}
            </p>
          </div>
          <div className="card-soft px-5 py-3 text-center">
            <p className="text-xs font-semibold text-gray-500 flex items-center gap-1 justify-center">
              <Star size={14} className="text-amber-500" /> MAX MARKS
            </p>
            <p className="text-xl font-bold text-gray-900">
              {assignment.maximumMarks}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card-soft p-6 border-l-4 border-l-blue-500">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <FileText size={18} className="text-blue-600" />
            Assignment Description
          </h2>
          <p className="mt-4 text-gray-600 leading-relaxed whitespace-pre-wrap">
            {assignment.description}
          </p>

          {mySubmission && (
            <div className="mt-6">
              <p className="font-semibold text-gray-900">Your Submission</p>
              <div className="mt-3 bg-gray-50 p-4 rounded-lg text-sm whitespace-pre-wrap">
                {mySubmission.answer}
              </div>
              {isGraded && mySubmission.marks !== null && (
                <div className="mt-4">
                  <p className="font-semibold text-gray-900">Grade</p>
                  <p className="mt-1 text-2xl font-bold text-emerald-600">
                    {mySubmission.marks} / {assignment.maximumMarks}
                  </p>
                  {mySubmission.feedback && (
                    <div className="mt-3 border-l-4 border-blue-500 bg-gray-50 px-4 py-3 rounded">
                      <p className="text-gray-700 italic">
                        "{mySubmission.feedback}"
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="mt-8 bg-blue-50 border border-blue-100 rounded-lg p-4 flex gap-3">
            <AlertCircle size={18} className="text-blue-600 shrink-0 mt-0.5" />
            <p className="text-sm text-blue-700">
              File uploads are not supported yet. Please paste your answer as
              text below.
            </p>
          </div>
        </div>

        <div className="card-soft p-6">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <UploadCloud size={18} className="text-blue-600" />
            {mySubmission ? 'Update Submission' : 'Submit Work'}
          </h2>

          <div className="mt-5">
            <p className="text-sm font-medium text-gray-700 mb-2">
              Your Answer
            </p>
            <div className="border border-gray-200 rounded-lg">
              <div className="flex items-center gap-1 px-3 py-2 border-b border-gray-200 text-gray-500">
                <button className="p-1 hover:bg-gray-100 rounded">
                  <Bold size={14} />
                </button>
                <button className="p-1 hover:bg-gray-100 rounded">
                  <Italic size={14} />
                </button>
                <button className="p-1 hover:bg-gray-100 rounded">
                  <List size={14} />
                </button>
              </div>
              <textarea
                rows={8}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Type your answer here..."
                disabled={isGraded}
                className="w-full p-3 text-sm focus:outline-none resize-none disabled:bg-gray-50"
                maxLength={20000}
              />
            </div>
            <p className="text-xs text-gray-400 mt-1 text-right">
              {answer.length} / 20000 chars
            </p>
          </div>

          {error && (
            <div className="mt-4 text-sm text-rose-600">{error}</div>
          )}

          <button
            onClick={handleSubmit}
            disabled={submitting || isGraded}
            className="mt-6 w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg flex items-center justify-center gap-2 disabled:opacity-60"
          >
            ➤ {submitting ? 'Submitting…' : mySubmission ? 'Update Submission' : 'Submit Assignment'}
          </button>
          {isGraded && (
            <p className="mt-2 text-xs text-gray-500 text-center">
              This submission has been graded and can no longer be edited.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
