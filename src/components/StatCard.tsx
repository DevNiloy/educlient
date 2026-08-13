import { Users, BookOpen, FileText, CheckCircle } from 'lucide-react';

export interface DashboardStat {
  label: string;
  value: string | number;
  iconKey: 'users' | 'book-open' | 'file-text' | 'check-circle';
  accent: 'blue' | 'amber' | 'green' | 'purple';
  helper?: string;
  trend?: { value: string; positive: boolean };
}

const ICON_MAP = {
  users: Users,
  'book-open': BookOpen,
  'file-text': FileText,
  'check-circle': CheckCircle,
};

const ACCENT_BG: Record<string, string> = {
  blue: 'bg-blue-100 text-blue-600',
  amber: 'bg-amber-100 text-amber-600',
  green: 'bg-emerald-100 text-emerald-600',
  purple: 'bg-purple-100 text-purple-600',
};

export function StatCard({ stat }: { stat: DashboardStat }) {
  const Icon = ICON_MAP[stat.iconKey];
  return (
    <div className="card-soft p-6">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-bold tracking-wide text-gray-500 uppercase">
          {stat.label}
        </p>
        <div className={`p-2 rounded-lg ${ACCENT_BG[stat.accent]}`}>
          <Icon size={18} />
        </div>
      </div>
      <p className="mt-4 text-4xl font-bold text-gray-900">{stat.value}</p>
      {stat.helper && (
        <p className="mt-1 text-sm text-gray-500">{stat.helper}</p>
      )}
      {stat.trend && (
        <p
          className={`mt-2 text-sm font-medium flex items-center gap-1 ${stat.trend.positive ? 'text-emerald-600' : 'text-rose-600'}`}
        >
          <span>{stat.trend.positive ? '↗' : '↘'}</span>
          {stat.trend.value}
        </p>
      )}
    </div>
  );
}
