import type { AppUser } from '../lib/firebase.ts';
import type { ThemePreference } from '../types/memory.ts';
import type { AppTab } from './BottomNav.tsx';

interface HeaderProps {
  user: AppUser | null;
  authLoading: boolean;
  activeTab?: AppTab;
  activeTabLabel?: string;
  activeTheme: 'light' | 'dark';
  onChangeTheme: (pref: ThemePreference) => void;
}

export function Header({
  user,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-12 sm:h-14 bg-gradient-to-l from-blue-100/90 via-indigo-50/90 to-rose-100/85 dark:from-slate-900/95 dark:via-indigo-950/85 dark:to-rose-950/45 backdrop-blur-md border-b border-indigo-200/80 dark:border-indigo-900/70">
      <div className="max-w-5xl mx-auto h-full px-3 sm:px-5 flex items-center justify-between gap-4">
        {/* Zone 1: Colorful Brand wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="text-base font-bold tracking-tight bg-gradient-to-l from-blue-700 via-indigo-600 to-rose-600 dark:from-sky-400 dark:via-indigo-400 dark:to-rose-400 bg-clip-text text-transparent whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          AI Memory
        </a>

        {/* Zone 2: Subtitle only when signed out */}
        {!user && (
          <span className="text-xs font-medium text-indigo-800/80 dark:text-indigo-300 hidden sm:inline whitespace-nowrap">
            ذاكرتك الشخصية الذكية
          </span>
        )}

        {/* Zone 3: Spacer */}
        <div className="w-4 shrink-0" />
      </div>
    </header>
  );
}

