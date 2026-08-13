import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../../components/Avatar';
import { Mail, Save, X } from 'lucide-react';

export default function TeacherProfile() {
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: user?.fullName ?? '',
    email: user?.email ?? '',
  });

  if (!user) return null;

  const startEdit = () => {
    setForm({ name: user.fullName, email: user.email });
    setEditing(true);
  };

  // Profile updates are not in the API spec — this only resets local state.
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setEditing(false);
  };

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900">Profile</h1>
      <div className="mt-8 card-soft p-8 flex items-center gap-6 flex-wrap">
        <Avatar name={user.fullName} size="xl" />
        {!editing ? (
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-bold text-gray-900">
              {user.fullName}
            </h2>
            <p className="text-gray-500 mt-1 flex items-center gap-2">
              <Mail size={14} /> {user.email}
            </p>
            <span className="mt-3 inline-block pill pill-info">{user.role}</span>
            <div className="mt-4">
              <button
                onClick={startEdit}
                className="px-4 py-2 text-sm border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Edit Profile
              </button>
            </div>
            <p className="text-xs text-gray-400 mt-3">
              Profile updates aren't supported in this version of the API. Contact
              your administrator to change your name or email.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSave} className="flex-1 min-w-0 space-y-3">
            <div>
              <label className="text-xs font-semibold text-gray-500">Name</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-1"
              >
                <Save size={14} /> Save
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-4 py-2 text-sm border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 flex items-center gap-1"
              >
                <X size={14} /> Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}