import { Bell, HelpCircle, LogOut, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Avatar } from '../components/Avatar';
import { useNavigate } from 'react-router-dom';

interface TopbarProps {
  title?: string;
  compact?: boolean;
}

export function Topbar({ title, compact }: TopbarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  if (!user) {
    return null;
  }

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between gap-4 sticky top-0 z-30">
      {compact ? (
        <div className="flex-1 max-w-2xl mx-auto">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              placeholder="Search..."
              className="w-full pl-11 pr-4 py-2.5 rounded-full border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
            />
          </div>
        </div>
      ) : (
        <>
          <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                placeholder={`Search ${user.role === 'Student' ? 'EduPortal' : 'EduTrack'}...`}
                className="w-full pl-11 pr-4 py-2.5 rounded-full border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
              />
            </div>
          </div>
        </>
      )}

      <div className="flex items-center gap-3">
        <button className="relative p-2 rounded-full hover:bg-gray-100 text-gray-600">
          <Bell size={20} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full" />
        </button>
        <button className="p-2 rounded-full hover:bg-gray-100 text-gray-600">
          <HelpCircle size={20} />
        </button>
        <div className="flex items-center gap-2 pl-2">
          <Avatar name={user.fullName} size="md" ring />
          <div className="hidden md:block leading-tight">
            <p className="text-sm font-semibold text-gray-900">
              {user.fullName}
            </p>
            <p className="text-xs text-gray-500">{user.role}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="ml-2 inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-gray-700 rounded-full bg-gray-100 hover:bg-gray-200"
          title="Sign out"
        >
          <LogOut size={14} /> Logout
        </button>
      </div>
    </header>
  );
}
