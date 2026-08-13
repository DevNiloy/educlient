import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Link as LinkIcon,
  Calendar,
  UploadCloud,
  Send,
} from 'lucide-react';
import {
  AssignmentsApi,
  TeacherAssignmentsApi,
  ApiClientError,
  getToken,
} from '../../api/client';
import { useApi } from '../../api/useApi';
import type {
  AssignmentResponse,
  TeacherAssignmentResponse,
  AssignmentRequest,
} from '../../api/types';

interface FormState {
  title: string;
  classId: number | '';
  subjectId: number | '';
  description: string;
  /** Local datetime-local string */
  deadline: string;
  maximumMarks: number;
  allowResubmit: boolean;
}

const EMPTY: FormState = {
  title: '',
  classId: '',
  subjectId: '',
  description: '',
  deadline: '',
  maximumMarks: 100,
  allowResubmit: true,
};

function toIsoUtc(localDateTime: string): string {
  if (!localDateTime) return '';
  // datetime-local has no timezone; we treat it as local and convert to UTC ISO.
  const d = new Date(localDateTime);
  return d.toISOString();
}

export default function TeacherCreateAssignment() {
  const navigate = useNavigate();
  const location = useLocation();
  const token = getToken();

  const editingId: number | undefined = (location.state as { editId?: number } | null)
    ?.editId;

  const assignmentsApi = useApi<AssignmentResponse[]>(
    () => AssignmentsApi.list(token),
    [token]
  );
  const myTAApi = useApi<TeacherAssignmentResponse[]>(
    () => TeacherAssignmentsApi.mine(token),
    [token]
  );

  const editing = editingId
    ? (assignmentsApi.data ?? []).find((a) => a.id === editingId)
    : undefined;

  // Derive the class/subject options from the teacher's own assignments.
  // The teacher can only create assignments in (class, subject) pairs they
  // are explicitly assigned to by the admin (enforced by the backend).
  const availableClasses = useMemo(() => {
    const map = new Map<number, { id: number; name: string }>();
    for (const ta of myTAApi.data ?? []) {
      if (!map.has(ta.classId)) {
        map.set(ta.classId, { id: ta.classId, name: ta.className });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [myTAApi.data]);

  const availableSubjects = useMemo(() => {
    const map = new Map<number, { id: number; name: string }>();
    for (const ta of myTAApi.data ?? []) {
      if (!map.has(ta.subjectId)) {
        map.set(ta.subjectId, { id: ta.subjectId, name: ta.subjectName });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [myTAApi.data]);

  // If we're editing an existing assignment whose class/subject is no longer
  // in the teacher's current assignments, still surface that option so the
  // teacher can save the record without losing its class/subject.
  const editingClassOption =
    editing &&
    !availableClasses.some((c) => c.id === editing.classId)
      ? { id: editing.classId, name: editing.className }
      : null;
  const editingSubjectOption =
    editing &&
    !availableSubjects.some((s) => s.id === editing.subjectId)
      ? { id: editing.subjectId, name: editing.subjectName }
      : null;

  const [form, setForm] = useState<FormState>(EMPTY);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Pre-fill form when editing
  useEffect(() => {
    if (editing) {
      const dt = editing.deadline
        ? new Date(editing.deadline)
        : new Date();
      // datetime-local wants YYYY-MM-DDTHH:mm in *local* time
      const local = new Date(
        dt.getTime() - dt.getTimezoneOffset() * 60000
      )
        .toISOString()
        .slice(0, 16);
      setForm({
        title: editing.title,
        classId: editing.classId,
        subjectId: editing.subjectId,
        description: editing.description,
        deadline: local,
        maximumMarks: editing.maximumMarks,
        allowResubmit: true,
      });
    }
  }, [editing?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (publishAfter: boolean) => {
    setSubmitError(null);
    if (!form.title || form.classId === '' || form.subjectId === '') {
      setSubmitError('Title, class, and subject are required.');
      return;
    }
    setSubmitting(true);
    try {
      const payload: AssignmentRequest = {
        title: form.title,
        description: form.description || ' ',
        deadline: toIsoUtc(form.deadline),
        maximumMarks: form.maximumMarks,
        classId: Number(form.classId),
        subjectId: Number(form.subjectId),
      };
      let created: AssignmentResponse;
      if (editing) {
        created = await AssignmentsApi.update(editing.id, payload, token);
      } else {
        created = await AssignmentsApi.create(payload, token);
      }
      if (publishAfter && created.status === 0) {
        await AssignmentsApi.publish(created.id, token);
      }
      navigate('/teacher/assignments');
    } catch (err) {
      setSubmitError(
        err instanceof ApiClientError ? err.message : 'Failed to save assignment.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h1 className="text-4xl font-bold text-gray-900">
        {editing ? 'Edit Assignment' : 'Create Assignment'}
      </h1>
      <p className="mt-2 text-gray-500">
        {editing
          ? 'Update the details below and re-publish.'
          : 'Design and publish a new task for your students.'}
      </p>

      <div className="mt-8 card-soft p-8 space-y-6">
        {/* Title */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Assignment Title
          </label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Midterm Project"
            className="input input-bordered w-full text-base"
          />
        </div>

        {/* Class & Subject */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Class
            </label>
            <select
              value={form.classId}
              onChange={(e) =>
                setForm({
                  ...form,
                  classId: e.target.value === '' ? '' : Number(e.target.value),
                })
              }
              className="select select-bordered w-full"
              disabled={myTAApi.loading}
            >
              <option value="">
                {myTAApi.loading
                  ? 'Loading…'
                  : availableClasses.length === 0
                    ? 'You have no class/subject assignments yet. Please contact your administrator to be assigned to classes and subjects.'
                    : 'Select a class'}
              </option>
              {editingClassOption && (
                <option key={editingClassOption.id} value={editingClassOption.id}>
                  {editingClassOption.name} (no longer assigned)
                </option>
              )}
              {availableClasses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Subject
            </label>
            <select
              value={form.subjectId}
              onChange={(e) =>
                setForm({
                  ...form,
                  subjectId:
                    e.target.value === '' ? '' : Number(e.target.value),
                })
              }
              className="select select-bordered w-full"
              disabled={myTAApi.loading}
            >
              <option value="">
                {myTAApi.loading
                  ? 'Loading…'
                  : availableSubjects.length === 0
                    ? 'You have no class/subject assignments yet. Please contact your administrator to be assigned to classes and subjects.'
                    : 'Select a subject'}
              </option>
              {editingSubjectOption && (
                <option key={editingSubjectOption.id} value={editingSubjectOption.id}>
                  {editingSubjectOption.name} (no longer assigned)
                </option>
              )}
              {availableSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Description &amp; Instructions
          </label>
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <div className="flex items-center gap-1 px-3 py-2 border-b border-gray-200 bg-gray-50 text-gray-600">
              <button type="button" className="p-1.5 hover:bg-gray-200 rounded">
                <Bold size={14} />
              </button>
              <button type="button" className="p-1.5 hover:bg-gray-200 rounded">
                <Italic size={14} />
              </button>
              <button type="button" className="p-1.5 hover:bg-gray-200 rounded">
                <Underline size={14} />
              </button>
              <span className="w-px h-4 bg-gray-300 mx-1" />
              <button type="button" className="p-1.5 hover:bg-gray-200 rounded">
                <List size={14} />
              </button>
              <button type="button" className="p-1.5 hover:bg-gray-200 rounded">
                <ListOrdered size={14} />
              </button>
              <span className="w-px h-4 bg-gray-300 mx-1" />
              <button type="button" className="p-1.5 hover:bg-gray-200 rounded">
                <LinkIcon size={14} />
              </button>
            </div>
            <textarea
              rows={6}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Detail the requirements, objectives, and any necessary resources here..."
              className="w-full p-4 text-sm focus:outline-none resize-none"
            />
          </div>
        </div>

        {/* Deadline + Marks */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 card-soft p-6 bg-gray-50/50">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Deadline
            </label>
            <div className="relative">
              <Calendar
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 z-10"
              />
              <input
                type="datetime-local"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className="input input-bordered w-full pl-10"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Maximum Marks
            </label>
            <input
              type="number"
              min={1}
              value={form.maximumMarks}
              onChange={(e) =>
                setForm({
                  ...form,
                  maximumMarks: Number(e.target.value) || 0,
                })
              }
              className="input input-bordered w-full"
            />
          </div>
          <div className="md:col-span-2 pt-2 border-t border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-gray-900">
                  Allow Resubmissions
                </p>
                <p className="text-sm text-gray-500">
                  Students can update their work before the deadline.
                </p>
              </div>
              <input
                type="checkbox"
                checked={form.allowResubmit}
                onChange={(e) =>
                  setForm({ ...form, allowResubmit: e.target.checked })
                }
                className="toggle toggle-primary"
              />
            </div>
          </div>
        </div>

        {/* Attachments (decorative — backend doesn't support uploads) */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Attachments
          </label>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-10 text-center hover:border-blue-400 cursor-not-allowed opacity-60">
            <div className="w-12 h-12 mx-auto rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
              <UploadCloud size={22} />
            </div>
            <p className="mt-3 text-sm">
              <span className="text-blue-600 font-semibold">Upload a file</span> or
              drag and drop
            </p>
            <p className="text-xs text-gray-500 mt-1">
              File uploads are not supported in this version of the API.
            </p>
          </div>
        </div>

        {submitError && (
          <div className="text-sm text-rose-600">{submitError}</div>
        )}

        <div className="border-t border-gray-100 pt-6 flex items-center justify-end gap-3">
          <button
            onClick={() => navigate('/teacher/assignments')}
            className="px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-100 rounded-lg"
          >
            Cancel
          </button>
          <button
            onClick={() => submit(false)}
            disabled={submitting || availableClasses.length === 0 || availableSubjects.length === 0}
            className="px-5 py-2.5 text-sm font-semibold border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-60"
          >
            {submitting ? 'Saving…' : 'Save as Draft'}
          </button>
          <button
            onClick={() => submit(true)}
            disabled={submitting || availableClasses.length === 0 || availableSubjects.length === 0}
            className="px-5 py-2.5 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 disabled:opacity-60"
          >
            <Send size={14} />{' '}
            {editing ? 'Update & Publish' : 'Publish'}
          </button>
        </div>
      </div>
    </div>
  );
}