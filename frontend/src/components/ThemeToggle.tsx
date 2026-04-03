import type { ThemeMode } from '../types/debug';

interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
}

export const ThemeToggle = ({ theme, onToggle }: ThemeToggleProps) => (
  <button
    type="button"
    onClick={onToggle}
    className="inline-flex items-center gap-3 rounded-full border border-slate-300/70 bg-white/80 px-4 py-2 text-sm font-medium text-slate-700 shadow-panel transition hover:-translate-y-0.5 hover:border-cyan-300 hover:text-slate-950 dark:border-slate-700/80 dark:bg-slate-950/70 dark:text-slate-100 dark:hover:border-cyan-500/60"
  >
    <span
      className={`flex h-8 w-8 items-center justify-center rounded-full ${
        theme === 'dark' ? 'bg-slate-900 text-cyan-100' : 'bg-amber-100 text-amber-700'
      }`}
    >
      {theme === 'dark' ? 'DM' : 'LM'}
    </span>
    <span>{theme === 'dark' ? 'Dark mode' : 'Light mode'}</span>
  </button>
);
