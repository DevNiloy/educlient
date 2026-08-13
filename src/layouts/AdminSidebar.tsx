import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  School,
  BookOpen,
  ClipboardCheck,
  FileText,
  ListChecks,
  Info,
  LogOut,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const links = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/classes', label: 'Classes', icon: School },
  { to: '/admin/subjects', label: 'Subjects', icon: BookOpen },
  { to: '/admin/teacher-assignments', label: 'Teacher Assignments', icon: ClipboardCheck },
  { to: '/admin/assignments', label: 'All Assignments', icon: FileText },
  { to: '/admin/submissions', label: 'All Submissions', icon: ListChecks },
];

export function AdminSidebar() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col shrink-0">
      <div className="px-6 py-6 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
          <ShieldCheck size={22} className="text-white" />
        </div>
        <div>
          <p className="text-lg font-bold text-blue-600 leading-none">EduTrack</p>
          <p className="text-xs text-gray-500 mt-1">Admin Portal</p>
        </div>
      </div>

      <div className="px-4">
        <button className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-colors">
          New System Update
        </button>
      </div>

      <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4">
        <div className="card-soft p-4 border-blue-100">
          <p className="text-sm font-semibold text-blue-700 flex items-center gap-2">
            <Info size={16} /> System Update
          </p>
          <p className="text-xs text-gray-600 mt-2">
            New features available. Review release notes.
          </p>
          <button className="text-xs font-semibold text-blue-600 mt-3 hover:underline">
            View Update
          </button>
        </div>
      </div>

      <div className="px-4 pb-4 space-y-1">
        <NavLink to="/admin/settings" className="nav-link">
          <Settings size={18} />
          <span>Settings</span>
        </NavLink>
        <button
          onClick={handleLogout}
          className="nav-link w-full text-rose-600 hover:bg-rose-50"
        >
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}