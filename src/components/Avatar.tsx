interface AvatarProps {
  name: string;
  initials?: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  ring?: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getColor(name: string): string {
  const palette = [
    'bg-blue-500',
    'bg-emerald-500',
    'bg-amber-500',
    'bg-rose-500',
    'bg-purple-500',
    'bg-cyan-500',
    'bg-indigo-500',
    'bg-pink-500',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return palette[hash % palette.length];
}

const SIZE: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-xl',
};

export function Avatar({ name, initials, src, size = 'md', ring }: AvatarProps) {
  const display = initials ?? getInitials(name);
  const color = getColor(name);

  return (
    <div
      className={`${SIZE[size]} ${color} text-white font-semibold rounded-full flex items-center justify-center overflow-hidden shrink-0 ${ring ? 'ring-2 ring-white' : ''}`}
    >
      {src ? (
        <img src={src} alt={name} className="w-full h-full object-cover" />
      ) : (
        <span>{display}</span>
      )}
    </div>
  );
}
