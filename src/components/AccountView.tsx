import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Download,
  Image as ImageIcon,
  Loader2,
  LogOut,
  Moon,
  Sun,
} from 'lucide-react';
import type { AppUser } from '../lib/firebase.ts';
import type { MemoryRecord, ThemePreference, UserProfileRecord } from '../types/memory.ts';

interface AccountViewProps {
  user: AppUser;
  profile: UserProfileRecord | null;
  memories: MemoryRecord[];
  activeThemePreference: ThemePreference;
  onChangeTheme: (pref: ThemePreference) => void;
  onSavePreferences: (payload: {
    displayName: string;
    bio: string;
    themePreference: ThemePreference;
    defaultAutoOrganize: boolean;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function AccountView({
  user,
  profile,
  memories,
  activeThemePreference,
  onChangeTheme,
  onSavePreferences,
  onSignOut,
}: AccountViewProps) {
  const [themePreference, setThemePreference] = useState<'light' | 'dark'>(
    activeThemePreference === 'dark' ? 'dark' : 'light'
  );
  const [defaultAutoOrganize, setDefaultAutoOrganize] = useState(
    profile?.defaultAutoOrganize ?? true
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDefaultAutoOrganize(profile?.defaultAutoOrganize ?? true);
  }, [profile]);

  useEffect(() => {
    setThemePreference(activeThemePreference === 'dark' ? 'dark' : 'light');
  }, [activeThemePreference]);

  const accountName = profile?.displayName || user.displayName || 'مستخدم AI Memory';
  const photoCount = memories.filter((m) => Boolean(m.imageUrl)).length;
  const isDark = themePreference === 'dark';

  function handleSelectTheme(nextTheme: 'light' | 'dark') {
    setThemePreference(nextTheme);
    onChangeTheme(nextTheme);
  }

  function handleExportJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      account: {
        displayName: accountName,
        email: user.email || '',
      },
      count: memories.length,
      memories: memories.map((m) => ({
        title: m.title,
        description: m.description,
        memoryDate: m.memoryDate,
        category: m.category,
        location: m.location,
        isFavorite: m.isFavorite,
        aiSummary: m.aiSummary,
        aiMood: m.aiMood,
        keywords: m.keywords,
        aiStatus: m.aiStatus,
      })),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ai-memory-export-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSavePreferences({
        displayName: accountName,
        bio: '',
        themePreference,
        defaultAutoOrganize,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'تعذر حفظ تفضيلات الحساب. يرجى المحاولة مرة أخرى.'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="account-view-title" className="max-w-xl mx-auto space-y-4">
      {/* Vibrant Account Card: Account -> Name (second color) -> Photo Count */}
      <div className="p-4 sm:p-5 bg-gradient-to-l from-indigo-100/95 via-purple-50/85 to-rose-100/80 dark:from-indigo-950/70 dark:via-purple-950/45 dark:to-slate-900 border border-indigo-300/80 dark:border-indigo-800/70 rounded-xl space-y-2.5">
        <p className="text-xs text-slate-600 dark:text-slate-300 font-tabular">
          <span className="font-semibold text-indigo-800 dark:text-indigo-300">الحساب: </span>
          {user.email}
        </p>

        {/* Name directly under Account in a distinct secondary color */}
        <h1
          id="account-view-title"
          className="text-lg sm:text-xl font-bold text-indigo-700 dark:text-indigo-400 leading-snug"
        >
          {accountName}
        </h1>

        {/* Only Photo Count directly underneath in a distinct accent color */}
        <div className="pt-2.5 border-t border-indigo-200/70 dark:border-indigo-900/50 flex items-center gap-2 text-sm">
          <ImageIcon className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" aria-hidden="true" />
          <span className="text-xs font-medium text-slate-700 dark:text-slate-300">عدد الصور:</span>
          <span className="text-base font-bold font-tabular text-rose-600 dark:text-rose-400">
            {photoCount}
          </span>
        </div>
      </div>

      {/* Preferences Form */}
      <form
        onSubmit={handleSubmit}
        className="p-4 sm:p-5 bg-gradient-to-br from-indigo-50/90 via-violet-50/80 to-sky-100/75 dark:from-slate-900 dark:via-indigo-950/45 dark:to-slate-900 border border-indigo-200/80 dark:border-indigo-900/60 rounded-xl space-y-4"
      >
        {error && (
          <div
            role="alert"
            className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg flex items-start gap-2.5 text-xs sm:text-sm text-red-800 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
            <p>{error}</p>
          </div>
        )}

        {/* Wi-Fi Style Light / Dark Toggle Switch (System option removed) */}
        <div className="p-3.5 bg-gradient-to-l from-amber-50/85 via-white/75 to-indigo-100/80 dark:from-slate-800/75 dark:via-indigo-950/50 dark:to-slate-800/75 border border-indigo-200/80 dark:border-indigo-900/60 rounded-xl flex items-center justify-between gap-3">
          <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
            مظهر الواجهة
          </span>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectTheme('light')}
              className={`inline-flex items-center gap-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                !isDark
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
              <span>فاتح</span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={isDark}
              aria-label={isDark ? 'المظهر داكن، اضغط للتبديل إلى الفاتح' : 'المظهر فاتح، اضغط للتبديل إلى الداكن'}
              onClick={() => handleSelectTheme(isDark ? 'light' : 'dark')}
              className={`relative w-14 h-8 rounded-full transition-colors duration-200 cursor-pointer shrink-0 ${
                isDark
                  ? 'bg-indigo-600 dark:bg-indigo-500'
                  : 'bg-amber-400'
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute top-1 w-6 h-6 rounded-full bg-white shadow-sm flex items-center justify-center transition-all duration-200 ${
                  isDark ? 'right-7' : 'right-1'
                }`}
              >
                {isDark ? (
                  <Moon className="w-3.5 h-3.5 text-indigo-700" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-amber-600" />
                )}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTheme('dark')}
              className={`inline-flex items-center gap-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                isDark
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>داكن</span>
            </button>
          </div>
        </div>

        <label className="flex items-start gap-2.5 p-3 bg-white/70 dark:bg-slate-800/50 border border-indigo-200/70 dark:border-indigo-900/50 rounded-lg cursor-pointer">
          <input
            type="checkbox"
            checked={defaultAutoOrganize}
            onChange={(e) => setDefaultAutoOrganize(e.target.checked)}
            className="mt-0.5 w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-indigo-700"
          />
          <span className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
            تفعيل التنظيم التلقائي بالذكاء الاصطناعي افتراضيًا عند إضافة أو تعديل أي ذكرى
          </span>
        </label>

        <button
          type="submit"
          disabled={saving}
          className="w-full h-10 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-gradient-to-l from-indigo-700 to-purple-600 hover:from-indigo-800 hover:to-purple-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer shadow-sm"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>جاري الحفظ...</span>
            </>
          ) : (
            <span>حفظ التفضيلات</span>
          )}
        </button>
      </form>

      {/* Data Tools & Sign Out */}
      <div className="p-4 bg-gradient-to-l from-violet-50/90 via-indigo-50/80 to-rose-50/80 dark:from-slate-900 dark:via-indigo-950/40 dark:to-rose-950/30 border border-indigo-200/80 dark:border-indigo-900/60 rounded-xl flex flex-wrap items-center justify-between gap-2.5">
        <button
          type="button"
          disabled={memories.length === 0}
          onClick={handleExportJson}
          className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-800 dark:text-indigo-200 bg-white/80 dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>تصدير JSON</span>
        </button>

        <button
          type="button"
          onClick={() => void onSignOut()}
          className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>تسجيل الخروج</span>
        </button>
      </div>
    </section>
  );
}
