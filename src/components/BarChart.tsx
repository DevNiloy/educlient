interface BarChartProps {
  data: { week: string; submissions: number }[];
}

export function BarChart({ data }: BarChartProps) {
  const max = Math.max(...data.map((d) => d.submissions), 100);
  const ticks = [0, 100, 200, 300, 400];

  return (
    <div className="card-soft p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-gray-900">
          Submissions Over Last 30 Days
        </h3>
        <button className="text-gray-400 hover:text-gray-600" aria-label="more">
          ⋮
        </button>
      </div>
      <div className="flex gap-6">
        <div className="flex flex-col justify-between text-xs text-gray-400 py-2">
          {ticks.reverse().map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
        <div className="flex-1">
          <div className="grid grid-cols-4 gap-6 items-end h-64 pb-6 border-b border-gray-200">
            {data.map((d, i) => {
              const heightPct = (d.submissions / max) * 100;
              const isLast = i === data.length - 1;
              return (
                <div key={d.week} className="flex flex-col items-center justify-end h-full">
                  <div
                    className={`w-full rounded-t-md ${isLast ? 'bg-blue-600' : 'bg-blue-300'}`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="grid grid-cols-4 gap-6 mt-2 text-xs text-gray-500">
            {data.map((d) => (
              <div key={d.week} className="text-center">
                {d.week}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
