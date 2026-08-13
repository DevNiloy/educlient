import { useEffect, useMemo, useState } from 'react';
import { Search, Plus, Trash2, Edit2, BookOpen } from 'lucide-react';
import { SubjectsApi, ApiClientError, getToken } from '../../api/client';
import { useApi } from '../../api/useApi';
import type { SubjectResponse, SubjectRequest } from '../../api/types';

interface FormState {
  name: string;
  code: string;
  description: string;
}

const EMPTY: FormState = { name: '', code: '', description: '' };

export default function AdminSubjects() {
  const token = getToken();
  const subjectsApi = useApi<SubjectResponse[]>(
    () => SubjectsApi.list(token),
    [token]
  );

  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // edit modal
  const [editing, setEditing] = useState<SubjectResponse | null>(null);
  const [editForm, setEditForm] = useState<FormState>(EMPTY);
  const [editError, setEditError] = useState<string | null>(null);
  const [editSubmitting, setEditSubmitting] = useState(false);

  const filtered = useMemo(() => {
    const list = subjectsApi.data ?? [];
    if (!search) return list;
    const q = search.toLowerCase();
    return list.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q)
    );
  }, [subjectsApi.data, search]);

  // Reset page (none) and effects
  useEffect(() => {
    /* no-op */
  }, [search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.name || !form.code) {
      setFormError('Name and code are required.');
      return;
    }
    setSubmitting(true);
    try {
      const payload: SubjectRequest = {
        name: form.name,
        code: form.code,
        description: form.description || undefined,
      };
      await SubjectsApi.create(payload, token);
      setForm(EMPTY);
      setShowForm(false);
      subjectsApi.reload();
    } catch (err) {
      setFormError(
        err instanceof ApiClientError ? err.message : 'Failed to create subject.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (s: SubjectResponse) => {
    setEditing(s);
    setEditForm({
      name: s.name,
      code: s.code,
      description: s.description ?? '',
    });
    setEditError(null);
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setEditError(null);
    setEditSubmitting(true);
    try {
      const payload: SubjectRequest = {
        name: editForm.name,
        code: editForm.code,
        description: editForm.description || undefined,
      };
      await SubjectsApi.update(editing.id, payload, token);
      setEditing(null);
      subjectsApi.reload();
    } catch (err) {
      setEditError(
        err instanceof ApiClientError ? err.message : 'Failed to update subject.'
      );
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleDelete = async (s: SubjectResponse) => {
    if (!confirm(`Delete subject ${s.name}?`)) return;
    try {
      await SubjectsApi.remove(s.id, token);
      subjectsApi.reload();
    } catch (err) {
      alert(
        err instanceof ApiClientError ? err.message : 'Failed to delete subject.'
      );
    }
  };

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-4xl font-bold text-gray-900">Subjects</h1>
          <p className="mt-2 text-gray-500">Manage curriculum subjects.</p>
        </div>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2.5 rounded-lg flex items-center gap-2"
        >
          <Plus size={16} /> Add Subject
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {showForm && (
          <div className="lg:col-span-1">
            <form
              onSubmit={handleCreate}
              className="card-soft p-5 sticky top-6 space-y-4"
            >
              <h3 className="font-bold text-gray-900">Add Subject</h3>
              <div>
                <label className="text-xs font-semibold text-gray-500">
                  Subject Name
                </label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  placeholder="e.g. Chemistry"
                  className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500">Code</label>
                <input
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  required
                  placeholder="e.g. CHEM"
                  className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500">
                  Description
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  rows={3}
                  className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              {formError && (
                <div className="text-sm text-rose-600">{formError}</div>
              )}
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg text-sm disabled:opacity-60"
                >
                  {submitting ? 'Saving…' : 'Save Subject'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2 rounded-lg text-sm"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        <div className={showForm ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <div className="card-soft p-4 flex items-center justify-between flex-wrap gap-4">
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search subjects..."
                className="pl-9 pr-4 py-2 border border-gray-200 rounded-full text-sm w-72 bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
              />
            </div>
          </div>

          {subjectsApi.loading ? (
            <div className="mt-6 card-soft p-12 text-center text-gray-500">
              Loading subjects…
            </div>
          ) : subjectsApi.error ? (
            <div className="mt-6 card-soft p-12 text-center text-rose-600">
              {subjectsApi.error}
            </div>
          ) : (
            <div className="mt-6 card-soft overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                  <tr>
                    <th className="text-left px-6 py-4 font-semibold">Subject Name</th>
                    <th className="text-left px-6 py-4 font-semibold">Code</th>
                    <th className="text-left px-6 py-4 font-semibold">Description</th>
                    <th className="text-left px-6 py-4 font-semibold">Created</th>
                    <th className="text-right px-6 py-4 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filtered.map((s) => (
                    <tr key={s.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 font-semibold text-gray-900">
                        <span className="inline-flex items-center gap-2">
                          <span className="w-8 h-8 rounded-md bg-blue-100 text-blue-600 flex items-center justify-center">
                            <BookOpen size={16} />
                          </span>
                          {s.name}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-600">{s.code}</td>
                      <td className="px-6 py-4 text-gray-600 line-clamp-1 max-w-xs">
                        {s.description || '—'}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {new Date(s.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: '2-digit',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => openEdit(s)}
                          className="text-blue-600 hover:text-blue-800 p-1"
                          title="Edit"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(s)}
                          className="text-rose-600 hover:text-rose-800 p-1 ml-1"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-6 py-12 text-center text-gray-500"
                      >
                        No subjects found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleEdit}
            className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md"
          >
            <h3 className="text-lg font-bold text-gray-900">Edit Subject</h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-semibold text-gray-500">
                  Subject Name
                </label>
                <input
                  value={editForm.name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, name: e.target.value })
                  }
                  className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500">Code</label>
                <input
                  value={editForm.code}
                  onChange={(e) =>
                    setEditForm({ ...editForm, code: e.target.value })
                  }
                  className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500">
                  Description
                </label>
                <textarea
                  value={editForm.description}
                  onChange={(e) =>
                    setEditForm({ ...editForm, description: e.target.value })
                  }
                  rows={3}
                  className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              {editError && (
                <div className="text-sm text-rose-600">{editError}</div>
              )}
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-lg text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={editSubmitting}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-sm disabled:opacity-60"
              >
                {editSubmitting ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
