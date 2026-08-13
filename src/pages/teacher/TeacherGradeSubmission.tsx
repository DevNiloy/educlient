import { useEffect, useMemo, useState } from 'react';
import {
  useParams,
  useLocation,
  Link,
  useNavigate,
} from 'react-router-dom';
import {
  ZoomIn,
  ZoomOut,
  Printer,
  Save,
  Sparkles,
  ChevronLeft,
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

export default function TeacherGradeSubmission() {
  const { assignmentId, studentId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const token = getToken();

  const passedId: number | undefined = (location.state as { submissionId?: number } | null)
    ?.submissionId;

  // Optionally pre-load the full submissions for the assignment to find ours
  const assignmentsApi = useApi<AssignmentResponse[]>(
    () => AssignmentsApi.list(token),
    [token]
  );
  const assignment = useMemo(
    () =>
      (assignmentsApi.data ?? []).find(
        (a) => String(a.id) === String(assignmentId)
      ),
    [assignmentsApi.data, assignmentId]
  );

  const subsApi = useApi<SubmissionResponse[]>(
    () =>
      assignmentId
        ? SubmissionsApi.forAssignment(Number(assignmentId), token)
        : Promise.resolve([] as SubmissionResponse[]),
    [assignmentId, token]
  );

  const sub = useMemo(() => {
    const list = subsApi.data ?? [];
    return (
      list.find((s) => s.id === passedId) ??
      list.find(
        (s) =>
          String(s.studentId) === String(studentId) &&
          String(s.assignmentId) === String(assignmentId)
      ) ??
      list[0]
    );
  }, [subsApi.data, passedId, studentId, assignmentId]);

  const [score, setScore] = useState<string>('');
  const [feedback, setFeedback] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [zoom, setZoom] = useState(100);

  // Pre-fill when sub loads
  useEffect(() => {
    if (sub) {
      setScore(sub.marks !== null ? String(sub.marks) : '');
      setFeedback(sub.feedback ?? '');
    }
  }, [sub?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (subsApi.loading && !sub) {
    return (
      <div className="card-soft p-12 text-center text-gray-500">
        Loading submission…
      </div>
    );
  }

  if (!sub) {
    return (
      <div className="card-soft p-12 text-center text-gray-500">
        Submission not found.{' '}
        <Link to="/teacher/submissions" className="text-blue-600">
          Go back
        </Link>
      </div>
    );
  }

  const maxMarks = assignment?.maximumMarks ?? 100;

  const handleSave = async () => {
    setError(null);
    const marks = Number(score);
    if (Number.isNaN(marks)) {
      setError('Please enter a numeric score.');
      return;
    }
    if (marks < 0 || marks > maxMarks) {
      setError(`Marks must be between 0 and ${maxMarks}.`);
      return;
    }
    setSubmitting(true);
    try {
      await SubmissionsApi.review(sub.id, { marks, feedback }, token);
      navigate('/teacher/submissions');
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Failed to save grade.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const insertQuickComment = (text: string) => {
    setFeedback((prev) => (prev ? `${prev}\n${text}` : text));
  };

  return (
    <div>
      <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
        <Link
          to="/teacher/submissions"
          className="hover:text-blue-600 flex items-center gap-1"
        >
          <ChevronLeft size={14} /> Submissions
        </Link>
        <span>/</span>
        <span>{sub.studentName}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* "PDF viewer" — replaced with the actual student answer */}
        <div className="lg:col-span-2 card-soft overflow-hidden">
          <div className="px-4 py-2 border-b border-gray-200 flex items-center justify-between">
            <span className="text-sm text-gray-700">
              {assignment?.title ?? sub.assignmentTitle}
            </span>
            <div className="flex items-center gap-2 text-gray-600">
              <button
                onClick={() => setZoom((z) => Math.max(50, z - 10))}
                className="p-1.5 hover:bg-gray-100 rounded"
              >
                <ZoomOut size={16} />
              </button>
              <span className="text-sm">{zoom}%</span>
              <button
                onClick={() => setZoom((z) => Math.min(200, z + 10))}
                className="p-1.5 hover:bg-gray-100 rounded"
              >
                <ZoomIn size={16} />
              </button>
              <button
                onClick={() => window.print()}
                className="p-1.5 hover:bg-gray-100 rounded"
                title="Print"
              >
                <Printer size={16} />
              </button>
            </div>
          </div>

          <div className="p-6 bg-gray-100 max-h-[700px] overflow-y-auto">
            <div
              className="bg-white mx-auto shadow-md p-10 max-w-2xl"
              style={{
                transform: `scale(${zoom / 100})`,
                transformOrigin: 'top center',
              }}
            >
              <h1 className="text-2xl font-bold text-gray-900">
                {sub.assignmentTitle}
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                {sub.studentName} —{' '}
                {sub.className ? `${sub.className} • ` : ''}
                Submitted:{' '}
                {new Date(sub.submittedAt).toLocaleString('en-US', {
                  month: 'short',
                  day: '2-digit',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
              <hr className="my-6" />

              <div className="space-y-4">
                <h3 className="font-bold text-gray-900">Student Answer</h3>
                <p className="whitespace-pre-wrap text-gray-800 leading-relaxed">
                  {sub.answer}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Grading panel */}
        <div className="space-y-4">
          <div className="card-soft p-6">
            <h3 className="text-xl font-bold text-gray-900">Grading</h3>
            <div className="mt-4">
              <label className="text-sm font-semibold text-gray-700">
                Score
              </label>
              <div className="flex items-center gap-2">
                <input
                  value={score}
                  onChange={(e) => setScore(e.target.value)}
                  type="number"
                  min={0}
                  max={maxMarks}
                  className="input input-bordered w-full mt-2"
                  placeholder="—"
                />
                <span className="text-sm text-gray-400">/ {maxMarks}</span>
              </div>
            </div>
            <div className="mt-4">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-gray-700">
                  Feedback
                </label>
                <button
                  onClick={() =>
                    insertQuickComment(
                      'Great work overall. Pay attention to constants of integration and product-rule steps.'
                    )
                  }
                  className="text-xs flex items-center gap-1 text-blue-600 font-semibold"
                  title="Insert sample feedback"
                >
                  <Sparkles size={14} /> AI Assist
                </button>
              </div>
              <textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                rows={4}
                placeholder="Write feedback for the student..."
                className="textarea textarea-bordered w-full mt-2 text-sm"
                maxLength={2000}
              />
            </div>
            <div className="mt-4">
              <p className="text-sm font-semibold text-gray-700">
                Quick Comments
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {[
                  '+ Great effort',
                  '+ Watch formatting',
                  '+ Review section 2',
                ].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => insertQuickComment(c)}
                    className="pill pill-neutral hover:bg-gray-100 cursor-pointer"
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
            {error && (
              <div className="mt-4 text-sm text-rose-600">{error}</div>
            )}
            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                onClick={() => navigate('/teacher/submissions')}
                className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={submitting}
                className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-1 disabled:opacity-60"
              >
                <Save size={14} />{' '}
                {submitting ? 'Saving…' : 'Save Grade'}
              </button>
            </div>
          </div>

          <div className="card-soft p-6">
            <h3 className="font-bold text-gray-900 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-600" />
              Submission History
            </h3>
            <div className="mt-4 relative pl-4 border-l-2 border-gray-200">
              <div className="absolute -left-[5px] top-0 w-2 h-2 rounded-full bg-blue-600" />
              <p className="text-sm font-semibold text-gray-900">
                {sub.status === 1 ? 'Reviewed' : 'Current Review'}
              </p>
              <p className="text-xs text-gray-500">
                {sub.gradedAt
                  ? new Date(sub.gradedAt).toLocaleString('en-US', {
                      month: 'short',
                      day: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'In progress'}
              </p>
              <div className="absolute -left-[5px] top-12 w-2 h-2 rounded-full bg-gray-300" />
              <p className="mt-4 text-sm font-semibold text-gray-900">
                Submitted
              </p>
              <p className="text-xs text-gray-500">
                {new Date(sub.submittedAt).toLocaleString('en-US', {
                  month: 'short',
                  day: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
