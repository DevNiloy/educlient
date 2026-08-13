import { useState } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ApiClientError } from '../api/client';
import { ShieldCheck, Eye, EyeOff } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, initializing, login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [errors, setErrors] = useState<{
    email?: string;
    password?: string;
    form?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);

  // If already logged in, redirect to the role's home
  if (!initializing && user) {
    const home =
      user.role === 'Admin'
        ? '/admin/dashboard'
        : user.role === 'Teacher'
        ? '/teacher/assignments'
        : '/student/assignments';
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from ?? home} replace />;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!email) next.email = 'Invalid email format';
    else if (!email.includes('@')) next.email = 'Invalid email format';
    if (!password) next.password = 'Password required';
    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const u = await login(email, password);
      const home =
        u.role === 'Admin'
          ? '/admin/dashboard'
          : u.role === 'Teacher'
          ? '/teacher/assignments'
          : '/student/assignments';
      navigate(home, { replace: true });
    } catch (err) {
      let message = 'Login failed. Please try again.';
      if (err instanceof ApiClientError) {
        message = err.message || message;
      } else if (err instanceof Error) {
        message = err.message;
      }
      setErrors({ form: message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-cover bg-center"
      style={{
        backgroundImage:
          'radial-gradient(circle at 20% 30%, #dbeafe 0%, transparent 40%), radial-gradient(circle at 80% 70%, #cffafe 0%, transparent 40%), linear-gradient(135deg, #f1f5f9 0%, #e0f2fe 100%)',
      }}
    >
      <div className="card-soft w-full max-w-md p-10">
        <div className="flex flex-col items-center mb-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
              <ShieldCheck size={22} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">EduTrack</h1>
          </div>
          <p className="text-sm text-gray-500">
            Sign in to continue to your dashboard
          </p>
        </div>

        {errors.form && (
          <div className="bg-rose-50 text-rose-700 text-sm font-medium px-4 py-3 rounded-lg mb-5 flex items-center gap-2">
            <span>ⓘ</span>
            {errors.form}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1.5 block">
              Email
            </label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              placeholder="you@school.edu"
              className={`input input-bordered w-full ${
                errors.email ? 'border-rose-400' : ''
              }`}
            />
            {errors.email && (
              <p className="text-rose-600 text-xs mt-1.5 flex items-center gap-1">
                <span>⚠</span> {errors.email}
              </p>
            )}
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-1.5 block">
              Password
            </label>
            <div className="relative">
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type={showPwd ? 'text' : 'password'}
                placeholder="••••••••"
                className={`input input-bordered w-full pr-10 ${
                  errors.password ? 'border-rose-400' : ''
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPwd((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.password && (
              <p className="text-rose-600 text-xs mt-1.5 flex items-center gap-1">
                <span>⚠</span> {errors.password}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between text-sm">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" className="checkbox checkbox-sm" />
              <span className="text-gray-700">Remember me</span>
            </label>
            <a href="#" className="text-blue-600 font-medium hover:underline">
              Forgot password?
            </a>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn bg-blue-600 hover:bg-blue-700 text-white border-none w-full disabled:opacity-60"
          >
            {submitting ? 'Signing in…' : 'Log in'}
          </button>
        </form>

        <div className="mt-6 text-xs text-gray-500 text-center border-t border-gray-100 pt-4">
          <p className="font-semibold text-gray-600 mb-1">Demo Credentials</p>
          <p>Admin: admin@example.com / Admin@12345</p>
          <p>Teacher: teacher@example.com / Teacher@12345</p>
          <p>Student: student@example.com / Student@12345</p>
        </div>
      </div>
    </div>
  );
}
