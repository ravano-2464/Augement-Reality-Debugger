import type { ReactNode } from 'react';

const toneClassMap = {
  neutral:
    'border-slate-300/70 bg-white/80 text-slate-600 dark:border-slate-700/80 dark:bg-slate-950/60 dark:text-slate-300',
  success:
    'border-emerald-400/60 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-200',
  warning:
    'border-amber-400/60 bg-amber-500/10 text-amber-700 dark:border-amber-400/40 dark:bg-amber-400/10 dark:text-amber-200',
  danger:
    'border-rose-400/60 bg-rose-500/10 text-rose-700 dark:border-rose-400/40 dark:bg-rose-400/10 dark:text-rose-200',
  accent:
    'border-cyan-400/60 bg-cyan-500/10 text-cyan-800 dark:border-cyan-400/40 dark:bg-cyan-400/10 dark:text-cyan-100',
} as const;

interface StatusBadgeProps {
  tone?: keyof typeof toneClassMap;
  children: ReactNode;
}

export const StatusBadge = ({ tone = 'neutral', children }: StatusBadgeProps) => (
  <span
    className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-medium uppercase tracking-[0.22em] ${toneClassMap[tone]}`}
  >
    {children}
  </span>
);
