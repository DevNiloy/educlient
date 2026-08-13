import { Avatar } from '../../components/Avatar';
import { Mail, GraduationCap, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function StudentProfile() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900">Profile</h1>
      <div className="mt-8 card-soft p-8 flex items-center gap-6 flex-wrap">
        <Avatar name={user.fullName} size="xl" />
        <div className="flex-1 min-w-0">
          <h2 className="text-2xl font-bold text-gray-900">{user.fullName}</h2>
          <p className="text-gray-500 flex items-center gap-2 mt-1">
            <Mail size={14} /> {user.email}
          </p>
          <div className="mt-3 flex items-center gap-3 flex-wrap">
            <span className="pill pill-info">
              <GraduationCap size={12} /> {user.role}
            </span>
            {user.className && (
              <span className="pill pill-neutral">
                <User size={12} /> {user.className} ({user.classCode})
              </span>
            )}
          </div>
          <p className="mt-4 text-sm text-gray-400">
            Profile updates aren't supported in this version of the API. Contact
            your administrator to change your name or email.
          </p>
        </div>
      </div>
    </div>
  );
}