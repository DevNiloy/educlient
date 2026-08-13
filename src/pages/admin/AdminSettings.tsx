import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { AuthApi, getToken } from '../../api/client';

export default function AdminSettings() {
  const { user, logout } = useAuth();
  const [testing, setTesting] = useState<null | string>(null);

  const ping = async (kind: 'admin' | 'teacher' | 'student') => {
    setTesting('Pinging…');
    try {
      const res =
        kind === 'admin'
          ? await AuthApi.adminPing(getToken())
          : kind === 'teacher'
          ? await AuthApi.teacherPing(getToken())
          : await AuthApi.studentPing(getToken());
      setTesting(res.message || `OK (${res.role})`);
    } catch (err) {
      setTesting(err instanceof Error ? err.message : 'Failed');
    }
  };

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
      <p className="mt-2 text-gray-500">Session diagnostics &amp; utility panel.</p>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card-soft p-6">
          <h2 className="text-lg font-bold text-gray-900">Current Session</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-500">Name</dt>
              <dd className="font-semibold text-gray-900">{user?.fullName}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Email</dt>
              <dd className="font-semibold text-gray-900">{user?.email}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Role</dt>
              <dd className="font-semibold text-gray-900">{user?.role}</dd>
            </div>
          </dl>
          <button
            onClick={logout}
            className="mt-6 px-4 py-2 text-sm bg-rose-600 hover:bg-rose-700 text-white rounded-lg"
          >
            Sign out
          </button>
        </div>

        <div className="card-soft p-6">
          <h2 className="text-lg font-bold text-gray-900">Backend Connectivity</h2>
          <p className="text-sm text-gray-500 mt-1">
            Sanity-check the role-protected endpoints.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={() => ping('admin')}
              className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
            >
              /api/Auth/admin
            </button>
            <button
              onClick={() => ping('teacher')}
              className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
            >
              /api/Auth/teacher
            </button>
            <button
              onClick={() => ping('student')}
              className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
            >
              /api/Auth/student
            </button>
          </div>
          {testing && (
            <p className="mt-4 text-sm text-gray-700">{testing}</p>
          )}
        </div>
      </div>
    </div>
  );
}
