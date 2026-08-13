import { useEffect, useMemo, useState } from 'react';
import { Search, UserPlus, Edit2, Power, Trash2, X } from 'lucide-react';
import { Avatar } from '../../components/Avatar';
import { StatusPill } from '../../components/StatusPill';
import { UsersApi, ClassesApi, ApiClientError } from '../../api/client';
import { useApi } from '../../api/useApi';
import { getToken } from '../../api/client';
import type {
  UserResponse as ApiUser,
  CreateUserRequest,
  UpdateUserRequest,
  ClassResponse,
  UserRole,
} from '../../api/types';

interface CreateFormState {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  classId: number | '';
}

interface EditFormState {
  fullName: string;
  email: string;
  role: UserRole;
  classId: number | '';
}

const EMPTY_CREATE: CreateFormState = {
  fullName: '',
  email: '',
  password: '',
  role: 2,
  classId: '',
};

const ROLE_LABEL: Record<UserRole, string> = {
  0: 'Admin',
  1: 'Teacher',
  2: 'Student',
};

export default function AdminUsers() {
  const token = getToken();

  // ---- fetch users ----
  const usersApi = useApi<ApiUser[]>(() => UsersApi.list(token), [token]);
  const classesApi = useApi<ClassResponse[]>(() => ClassesApi.list(token), [token]);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>(
    'all'
  );
  const [page, setPage] = useState(1);

  // ---- add form ----
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState<CreateFormState>(EMPTY_CREATE);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // ---- edit modal ----
  const [editing, setEditing] = useState<ApiUser | null>(null);
  const [editForm, setEditForm] = useState<EditFormState>({
    fullName: '',
    email: '',
    role: 2,
    classId: '',
  });
  const [editError, setEditError] = useState<string | null>(null);
  const [editSubmitting, setEditSubmitting] = useState(false);

  const PAGE_SIZE = 10;

  const filtered = useMemo(() => {
    const list = usersApi.data ?? [];
    return list.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter === 'active' && !u.isActive) return false;
      if (statusFilter === 'inactive' && u.isActive) return false;
      if (
        search &&
        !`${u.fullName} ${u.email}`.toLowerCase().includes(search.toLowerCase())
      )
        return false;
      return true;
    });
  }, [usersApi.data, roleFilter, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const visible = filtered.slice(start, start + PAGE_SIZE);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [search, roleFilter, statusFilter]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.fullName || !form.email || !form.password) {
      setFormError('Name, email, and password are required.');
      return;
    }
    setSubmitting(true);
    try {
      const payload: CreateUserRequest = {
        fullName: form.fullName,
        email: form.email,
        password: form.password,
        role: form.role,
        classId: form.role === 2 && form.classId !== '' ? Number(form.classId) : null,
      };
      await UsersApi.create(payload, token);
      setForm(EMPTY_CREATE);
      setShowAdd(false);
      usersApi.reload();
    } catch (err) {
      setFormError(
        err instanceof ApiClientError ? err.message : 'Failed to create user.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (u: ApiUser) => {
    setEditing(u);
    setEditForm({
      fullName: u.fullName,
      email: u.email,
      role: u.role,
      classId: u.classId ?? '',
    });
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setEditError(null);
    setEditSubmitting(true);
    try {
      const payload: UpdateUserRequest = {
        fullName: editForm.fullName,
        email: editForm.email,
        role: editForm.role,
        classId:
          editForm.role === 2 && editForm.classId !== ''
            ? Number(editForm.classId)
            : null,
      };
      await UsersApi.update(editing.id, payload, token);
      setEditing(null);
      usersApi.reload();
    } catch (err) {
      setEditError(
        err instanceof ApiClientError ? err.message : 'Failed to save user.'
      );
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleToggleStatus = async (u: ApiUser) => {
    try {
      await UsersApi.setStatus(u.id, !u.isActive, token);
      usersApi.reload();
    } catch (err) {
      alert(
        err instanceof ApiClientError ? err.message : 'Failed to update status.'
      );
    }
  };

  const handleDelete = async (u: ApiUser) => {
    if (!confirm(`Delete user ${u.fullName}?`)) return;
    try {
      await UsersApi.remove(u.id, token);
      usersApi.reload();
    } catch (err) {
      alert(
        err instanceof ApiClientError ? err.message : 'Failed to delete user.'
      );
    }
  };

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-4xl font-bold text-gray-900">Users</h1>
          <p className="mt-2 text-gray-500">Manage system users, roles, and access.</p>
        </div>
        <button
          onClick={() => setShowAdd((s) => !s)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2.5 rounded-lg flex items-center gap-2"
        >
          <UserPlus size={16} /> Add User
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
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              required
              className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-500">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
              className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-500">Password</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              minLength={6}
              className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-500">Role</label>
            <select
              value={form.role}
              onChange={(e) =>
                setForm({ ...form, role: Number(e.target.value) as UserRole })
              }
              className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
            >
              <option value={0}>Admin</option>
              <option value={1}>Teacher</option>
              <option value={2}>Student</option>
            </select>
          </div>
          {form.role === 2 && (
            <div>
              <label className="text-xs font-semibold text-gray-500">Class</label>
              <select
                value={form.classId}
                onChange={(e) =>
                  setForm({
                    ...form,
                    classId: e.target.value === '' ? '' : Number(e.target.value),
                  })
                }
                required
                className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="">Select class</option>
                {(classesApi.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>
          )}
          {formError && (
            <div className="md:col-span-3 text-sm text-rose-600">{formError}</div>
          )}
          <div className="flex gap-2">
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

      <div className="mt-8 card-soft p-4 flex items-center justify-between flex-wrap gap-4">
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="pl-9 pr-4 py-2 border border-gray-200 rounded-full text-sm w-80 bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
          />
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <select
            value={roleFilter}
            onChange={(e) =>
              setRoleFilter(
                e.target.value === 'all' ? 'all' : (Number(e.target.value) as UserRole)
              )
            }
            className="select select-bordered select-sm"
          >
            <option value="all">All Roles</option>
            <option value={0}>Admin</option>
            <option value={1}>Teacher</option>
            <option value={2}>Student</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')
            }
            className="select select-bordered select-sm"
          >
            <option value="all">Status: All</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {usersApi.loading ? (
        <div className="mt-6 card-soft p-12 text-center text-gray-500">
          Loading users…
        </div>
      ) : usersApi.error ? (
        <div className="mt-6 card-soft p-12 text-center text-rose-600">
          {usersApi.error}
        </div>
      ) : (
        <div className="mt-6 card-soft overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="text-left px-6 py-4 font-semibold">User</th>
                <th className="text-left px-6 py-4 font-semibold">Role</th>
                <th className="text-left px-6 py-4 font-semibold">Class</th>
                <th className="text-left px-6 py-4 font-semibold">Status</th>
                <th className="text-left px-6 py-4 font-semibold">Created Date</th>
                <th className="text-right px-6 py-4 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visible.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={u.fullName} size="md" />
                      <div>
                        <p className="font-semibold text-gray-900">{u.fullName}</p>
                        <p className="text-xs text-gray-500">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 capitalize">
                    <span className="pill pill-info">{ROLE_LABEL[u.role]}</span>
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {u.className ? `${u.className} (${u.classCode})` : '—'}
                  </td>
                  <td className="px-6 py-4">
                    <StatusPill status={u.isActive ? 'active' : 'inactive'} />
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {new Date(u.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: '2-digit',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => openEdit(u)}
                        className="text-gray-400 hover:text-blue-600 p-1"
                        title="Edit"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => handleToggleStatus(u)}
                        className="text-gray-400 hover:text-emerald-600 p-1"
                        title="Toggle status"
                      >
                        <Power size={16} />
                      </button>
                      <button
                        onClick={() => handleDelete(u)}
                        className="text-gray-400 hover:text-rose-600 p-1"
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    No users match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {!usersApi.loading && !usersApi.error && (
        <div className="mt-4 flex items-center justify-between text-sm text-gray-500">
          <span>
            Showing {filtered.length === 0 ? 0 : start + 1} to{' '}
            {Math.min(start + PAGE_SIZE, filtered.length)} of {filtered.length}{' '}
            results
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="px-3 py-1 border border-gray-200 rounded hover:bg-gray-50 disabled:opacity-50"
            >
              Previous
            </button>
            <span className="px-2">
              Page {safePage} / {totalPages}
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

      {editing && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">Edit user</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={18} />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-semibold text-gray-500">Name</label>
                <input
                  value={editForm.fullName}
                  onChange={(e) =>
                    setEditForm({ ...editForm, fullName: e.target.value })
                  }
                  className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500">Email</label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) =>
                    setEditForm({ ...editForm, email: e.target.value })
                  }
                  className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500">Role</label>
                <select
                  value={editForm.role}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      role: Number(e.target.value) as UserRole,
                    })
                  }
                  className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value={0}>Admin</option>
                  <option value={1}>Teacher</option>
                  <option value={2}>Student</option>
                </select>
              </div>
              {editForm.role === 2 && (
                <div>
                  <label className="text-xs font-semibold text-gray-500">Class</label>
                  <select
                    value={editForm.classId}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        classId: e.target.value === '' ? '' : Number(e.target.value),
                      })
                    }
                    required
                    className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
                  >
                    <option value="">Select class</option>
                    {(classesApi.data ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>
              )}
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
