import { NavLink } from 'react-router-dom';
import { ClipboardList, Star, User, GraduationCap } from 'lucide-react';

const links = [
  { to: '/student/assignments', label: 'My Assignments', icon: ClipboardList },
  { to: '/student/grades', label: 'My Grades', icon: Star },
  { to: '/student/profile', label: 'Profile', icon: User },
];

export function StudentSidebar() {
  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col shrink-0">
      <div className="px-6 py-6 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center">
          <GraduationCap size={22} className="text-white" />
        </div>
        <div>
          <p className="text-lg font-bold text-blue-600 leading-none">EduPortal</p>
          <p className="text-xs text-gray-500 mt-1">Student Access</p>
        </div>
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

      <div className="p-4 border-t border-gray-100">
        <div className="card-soft p-4">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
            Upcoming Deadline
          </p>
          <p className="text-sm font-semibold text-gray-900">Biology Lab Report</p>
          <div className="mt-3 h-1.5 rounded-full bg-blue-100 overflow-hidden">
            <div className="h-full w-3/4 bg-blue-500 rounded-full" />
          </div>
          <p className="text-xs text-gray-500 mt-2">Tomorrow, 11:59 PM</p>
        </div>
      </div>
    </aside>
  );
}