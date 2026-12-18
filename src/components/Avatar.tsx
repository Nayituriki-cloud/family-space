import { useState } from 'react';

interface AvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  online?: boolean;
}

const SIZE_CLASSES = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-16 h-16 text-lg',
};

const TONE_PALETTES = [
  'bg-emerald-900/10 text-emerald-900 dark:bg-emerald-400/15 dark:text-emerald-200',
  'bg-slate-900/10 text-slate-800 dark:bg-slate-400/15 dark:text-slate-200',
  'bg-amber-900/10 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200',
  'bg-sky-900/10 text-sky-900 dark:bg-sky-400/15 dark:text-sky-200',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function Avatar({ name, src, size = 'md', online }: AvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const colorIdx = name.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % TONE_PALETTES.length;

  return (
    <div className={`relative shrink-0 inline-flex items-center justify-center rounded-full font-semibold ${SIZE_CLASSES[size]} ${!src || imgFailed ? TONE_PALETTES[colorIdx] : 'bg-slate-200 dark:bg-slate-800'}`}>
      {src && !imgFailed ? (
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover rounded-full"
        />
      ) : (
        <span>{getInitials(name)}</span>
      )}
      {online && (
        <span
          title="Online now"
          className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-600 ring-2 ring-white dark:ring-slate-900"
        />
      )}
    </div>
  );
}
