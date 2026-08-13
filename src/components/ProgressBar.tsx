interface ProgressBarProps {
  value: number;
  max?: number;
  color?: 'blue' | 'green' | 'gray';
}

const COLOR_MAP = {
  blue: 'bg-blue-600',
  green: 'bg-emerald-600',
  gray: 'bg-gray-300',
};

export function ProgressBar({ value, max = 100, color = 'blue' }: ProgressBarProps) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
      <div
        className={`h-full rounded-full transition-all ${COLOR_MAP[color]}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
