import { useEffect, useMemo, useState } from 'react';
import { Search, Users, BookOpen, Plus, Trash2, School } from 'lucide-react';
import { ClassesApi, TeacherAssignmentsApi, ApiClientError, getToken } from '../../api/client';
import { useApi } from '../../api/useApi';
import type {
  ClassResponse,
  ClassRequest,
  TeacherAssignmentResponse,
} from '../../api/types';

export default function AdminClasses() {
  const token = getToken();

  const classesApi = useApi<ClassResponse[]>(() => ClassesApi.list(token), [token]);
  const taApi = useApi<TeacherAssignmentResponse[]>(
    () => TeacherAssignmentsApi.list(token),
    [token]
  );

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState<ClassRequest>({
    name: '',
    code: '',
    description: '',
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // When classes load, pick the first
  useEffect(() => {
    if (selectedId == null && classesApi.data && classesApi.data.length > 0) {
      setSelectedId(classesApi.data[0].id);
    }
  }, [classesApi.data, selectedId]);

  const filtered = useMemo(() => {
    const list = classesApi.data ?? [];
    return list.filter((c) =>
      !search || c.name.toLowerCase().includes(search.toLowerCase())
    );
  }, [classesApi.data, search]);

  const selected = useMemo(
    () => (classesApi.data ?? []).find((c) => c.id === selectedId) ?? null,
    [classesApi.data, selectedId]
  );

  // Derived: subject-teacher associations for the selected class
  const subjectTeachers = useMemo(() => {
    if (!selected) return [];
    return (taApi.data ?? []).filter((t) => t.classId === selected.id);
  }, [taApi.data, selected]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.name || !form.code) {
      setFormError('Name and code are required.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await ClassesApi.create(form, token);
      setForm({ name: '', code: '', description: '' });
      setShowAdd(false);
      classesApi.reload();
      setSelectedId(created.id);
    } catch (err) {
      setFormError(
        err instanceof ApiClientError ? err.message : 'Failed to create class.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (c: ClassResponse) => {
    if (!confirm(`Delete class ${c.name}?`)) return;
    try {
      await ClassesApi.remove(c.id, token);
      classesApi.reload();
      taApi.reload();
      if (selectedId === c.id) setSelectedId(null);
    } catch (err) {
      alert(
        err instanceof ApiClientError ? err.message : 'Failed to delete class.'
      );
    }
  };

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-4xl font-bold text-gray-900">Classes &amp; Courses</h1>
          <p className="mt-2 text-gray-500">Manage all classes and course offerings.</p>
        </div>
        <button
          onClick={() => setShowAdd((s) => !s)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2.5 rounded-lg flex items-center gap-2"
        >
          <Plus size={16} /> Add Class
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="mt-6 card-soft p-4 grid grid-cols-1 md:grid-cols-3 gap-3 items-end"
        >
          <div>
            <label className="text-xs font-semibold text-gray-500">Name</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              placeholder="e.g. Class 11A"
              className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-500">Code</label>
            <input
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              required
              placeholder="e.g. 11A"
              className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-500">Description</label>
            <input
              value={form.description ?? ''}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          {formError && (
            <div className="md:col-span-3 text-sm text-rose-600">{formError}</div>
          )}
          <div className="flex gap-2 md:col-span-3">
            <button
              type="submit"
              disabled={submitting}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-lg text-sm disabled:opacity-60"
            >
              {submitting ? 'Saving…' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold px-4 py-2 rounded-lg text-sm"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <div className="card-soft p-4 sticky top-6">
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by class name..."
                className="pl-9 pr-4 py-2 border border-gray-200 rounded-full text-sm w-full bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
              />
            </div>
            <div className="mt-4 space-y-2 max-h-[600px] overflow-y-auto">
              {classesApi.loading ? (
                <p className="text-center text-gray-500 text-sm py-4">
                  Loading…
                </p>
              ) : filtered.length === 0 ? (
                <p className="text-center text-gray-500 text-sm py-4">
                  No classes found.
                </p>
              ) : (
                filtered.map((c) => (
                  <div
                    key={c.id}
                    className={`w-full text-left p-3 rounded-lg border transition-colors ${
                      selectedId === c.id
                        ? 'bg-blue-50 border-blue-300'
                        : 'border-gray-100 hover:bg-gray-50'
                    }`}
                  >
                    <button
                      onClick={() => setSelectedId(c.id)}
                      className="w-full text-left"
                    >
                      <p className="font-semibold text-gray-900">{c.name}</p>
                      <p className="text-xs text-gray-500">
                        Code: {c.code}
                      </p>
                      {c.description && (
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                          {c.description}
                        </p>
                      )}
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(c);
                      }}
                      className="mt-2 text-xs text-rose-500 hover:text-rose-700 flex items-center gap-1"
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          {selected ? (
            <div className="card-soft p-6">
              <h2 className="text-2xl font-bold text-gray-900">
                {selected.name} Details
              </h2>
              <p className="text-gray-500 text-sm">
                Code: {selected.code}
                {selected.description ? ` • ${selected.description}` : ''}
              </p>

              <div className="mt-6">
                <div className="flex items-center justify-between mb-3">
                  <p className="font-semibold text-gray-900 flex items-center gap-2">
                    <BookOpen size={16} className="text-blue-600" />
                    Subjects &amp; Teachers
                  </p>
                </div>
                {subjectTeachers.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    No teacher assignments yet. Create them in{' '}
                    <span className="font-semibold">Teacher Assignments</span>.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {subjectTeachers.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between p-3 card-soft"
                      >
                        <div>
                          <p className="font-semibold text-gray-900 text-sm">
                            {t.subjectName}{' '}
                            <span className="text-xs text-gray-400 font-normal">
                              ({t.subjectCode})
                            </span>
                          </p>
                          <p className="text-xs text-gray-500">
                            <Users size={12} className="inline mr-1" />
                            {t.teacherName}
                          </p>
                        </div>
                        <span className="pill pill-success">Active</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
                <div className="card-soft p-4">
                  <p className="text-xs text-gray-500">Subjects</p>
                  <p className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <BookOpen size={18} className="text-blue-500" />
                    {subjectTeachers.length}
                  </p>
                </div>
                <div className="card-soft p-4">
                  <p className="text-xs text-gray-500">Active Teachers</p>
                  <p className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <School size={18} className="text-emerald-500" />
                    {new Set(subjectTeachers.map((t) => t.teacherId)).size}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="card-soft p-12 text-center">
              <p className="text-gray-500">
                {classesApi.loading
                  ? 'Loading…'
                  : 'Select or add a class to view details.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
