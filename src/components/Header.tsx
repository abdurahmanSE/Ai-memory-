import { LogIn, Moon, Sun } from 'lucide-react';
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
  onSignIn: () => void;
}

const TAB_TITLE_ACCENTS: Record<AppTab, string> = {
  memories: 'text-blue-700 dark:text-blue-400',
  search: 'text-emerald-700 dark:text-emerald-400',
  recap: 'text-amber-700 dark:text-amber-400',
  account: 'text-indigo-700 dark:text-indigo-400',
};

export function Header({
  user,
  authLoading,
  activeTab,
  activeTabLabel,
  activeTheme,
  onChangeTheme,
  onSignIn,
}: HeaderProps) {
  const titleAccentClass = activeTab ? TAB_TITLE_ACCENTS[activeTab] : 'text-slate-600 dark:text-slate-300';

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

        {/* Zone 2: Compact active screen title colored to match active screen */}
        {user && activeTabLabel ? (
          <span className={`text-xs sm:text-sm font-semibold truncate ${titleAccentClass}`}>
            {activeTabLabel}
          </span>
        ) : (
          <span className="text-xs font-medium text-indigo-800/80 dark:text-indigo-300 hidden sm:inline whitespace-nowrap">
            ذاكرتك الشخصية الذكية
          </span>
        )}

        {/* Zone 3: Compact theme toggle & focus email sign-in when signed out */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onChangeTheme(activeTheme === 'dark' ? 'light' : 'dark')}
            aria-label={activeTheme === 'dark' ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن'}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800/70 transition-colors shrink-0 cursor-pointer"
          >
            {activeTheme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-700" aria-hidden="true" />
            )}
          </button>

          {!user && (
            <button
              type="button"
              disabled={authLoading}
              onClick={onSignIn}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-gradient-to-l from-blue-700 to-rose-600 hover:from-blue-800 hover:to-rose-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span>دخول بالإيميل</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
