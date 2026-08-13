import { NavLink, useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  PencilLine,
  Inbox,
  User,
  Plus,
  GraduationCap,
} from 'lucide-react';

const links = [
  { to: '/teacher/assignments', label: 'My Assignments', icon: ClipboardList },
  { to: '/teacher/assignments/create', label: 'Create Assignment', icon: PencilLine },
  { to: '/teacher/submissions', label: 'Submissions', icon: Inbox },
  { to: '/teacher/profile', label: 'Profile', icon: User },
];

export function TeacherSidebar() {
  const navigate = useNavigate();
  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col shrink-0">
      <div className="px-6 py-6 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
          <GraduationCap size={22} className="text-white" />
        </div>
        <div>
          <p className="text-lg font-bold text-blue-600 leading-none">EduTrack</p>
          <p className="text-xs text-gray-500 mt-1">Teacher Portal</p>
        </div>
      </div>

      <div className="px-4">
        <button
          onClick={() => navigate('/teacher/assignments/create')}
          className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-colors"
        >
          <Plus size={18} />
          New Class
        </button>
      </div>

      <nav className="flex-1 px-4 py-4 space-y-1">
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
    </aside>
  );
}