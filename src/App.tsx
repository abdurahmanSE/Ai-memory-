import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarRange,
  CheckCircle2,
  LayoutGrid,
  Loader2,
  Plus,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import {
  auth,
  ensureUserProfile,
  mapEmailAuthError,
  resetPasswordWithEmail,
  sendVerificationEmail,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
  signUpWithEmail,
  subscribeToAuthSession,
  subscribeToUserProfile,
  updateUserPreferences,
  type AppUser,
} from './lib/firebase.ts';
import {
  cleanupLegacySampleMemories,
  createMemoryDocument,
  deleteMemoryDocument,
  deleteUploadedImage,
  isLegacySyntheticMemory,
  requestAiOrganization,
  subscribeToUserMemories,
  toggleMemoryFavorite,
  updateMemoryAiResult,
  updateMemoryContent,
  uploadMemoryImage,
} from './lib/memoriesService.ts';
import { sanitizeThemePreference } from './lib/validation.ts';
import { shareSelectedMemories } from './lib/shareMemories.ts';
import type {
  MemoryCategory,
  MemoryRecord,
  ThemePreference,
  UserProfileRecord,
} from './types/memory.ts';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Header } from './components/Header.tsx';
import { BottomNav, type AppTab } from './components/BottomNav.tsx';
import { LandingView } from './components/LandingView.tsx';
import { SmartSearchPanel } from './components/SmartSearchPanel.tsx';
import { ArchiveRecapView } from './components/ArchiveRecapView.tsx';
import { AccountView } from './components/AccountView.tsx';
import { MemoryCard } from './components/MemoryCard.tsx';
import { MemoryTimelineView } from './components/MemoryTimelineView.tsx';
import { MemoryFormModal } from './components/MemoryFormModal.tsx';
import { MemoryDetailModal } from './components/MemoryDetailModal.tsx';

type ViewMode = 'grid' | 'timeline';

interface NoticeBanner {
  kind: 'success' | 'warning' | 'error';
  message: string;
}

const TAB_LABELS: Record<AppTab, string> = {
  memories: 'الذكريات والصور',
  search: 'البحث عن صورة',
  recap: 'قراءة الأرشيف',
  account: 'حسابي',
};

const TAB_TITLE_ACCENTS: Record<AppTab, string> = {
  memories: 'text-blue-700 dark:text-blue-400',
  search: 'text-emerald-700 dark:text-emerald-400',
  recap: 'text-amber-700 dark:text-amber-400',
  account: 'text-indigo-700 dark:text-indigo-400',
};

function resolveEffectiveTheme(pref: ThemePreference): 'light' | 'dark' {
  if (pref === 'dark') return 'dark';
  if (pref === 'light') return 'light';
  if (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

function MemoryWorkspace() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [themePreference, setThemePreference] = useState<ThemePreference>(() => {
    if (typeof window === 'undefined') return 'light';
    return sanitizeThemePreference(window.localStorage.getItem('ai-memory-theme'));
  });
  const [effectiveTheme, setEffectiveTheme] = useState<'light' | 'dark'>(() =>
    resolveEffectiveTheme(themePreference)
  );

  const [activeTab, setActiveTab] = useState<AppTab>('memories');
  const [expandedMemoryId, setExpandedMemoryId] = useState<string | null>(null);

  const [memories, setMemories] = useState<MemoryRecord[]>([]);
  const [memoriesLoading, setMemoriesLoading] = useState(false);
  const [memoriesError, setMemoriesError] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingMemory, setEditingMemory] = useState<MemoryRecord | null>(null);
  const [selectedMemoryId, setSelectedMemoryId] = useState<string | null>(null);
  const [retryingAiId, setRetryingAiId] = useState<string | null>(null);
  const [notice, setNotice] = useState<NoticeBanner | null>(null);
  const [resendingVerify, setResendingVerify] = useState(false);
  const [checkingVerify, setCheckingVerify] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedMemoryIds, setSelectedMemoryIds] = useState<Set<string>>(() => new Set());
  const [sharingSelected, setSharingSelected] = useState(false);
  const [deletingSelected, setDeletingSelected] = useState(false);
  const [confirmingDeleteSelected, setConfirmingDeleteSelected] = useState(false);
  const cleanedSamplesRef = useRef<Set<string>>(new Set());

  // Sync themePreference to <html> class & localStorage
  useEffect(() => {
    const applyTheme = () => {
      const resolved = resolveEffectiveTheme(themePreference);
      setEffectiveTheme(resolved);
      if (resolved === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      try {
        window.localStorage.setItem('ai-memory-theme', themePreference);
      } catch {
        // Ignore storage errors
      }
    };

    applyTheme();

    if (themePreference === 'system' && window.matchMedia) {
      const mql = window.matchMedia('(prefers-color-scheme: dark)');
      mql.addEventListener('change', applyTheme);
      return () => mql.removeEventListener('change', applyTheme);
    }
  }, [themePreference]);

  useEffect(() => {
    const unsubscribe = subscribeToAuthSession(async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);

      if (nextUser) {
        if (!nextUser.emailVerified) {
          setProfile(null);
          setProfileReady(false);
        } else {
          try {
            const synced = await ensureUserProfile(nextUser);
            setProfile(synced);
            setThemePreference(synced.themePreference);
            setProfileReady(true);
          } catch (err) {
            console.error('Failed to sync profile:', err);
            setAuthError('تعذر تهيئة ملف الحساب في قاعدة البيانات. يرجى إعادة المحاولة.');
            setProfileReady(false);
          }
        }
      } else {
        setProfile(null);
        setProfileReady(false);
        setMemories([]);
        setSelectedMemoryId(null);
        setExpandedMemoryId(null);
        setSelectionMode(false);
        setSelectedMemoryIds(new Set());
        setConfirmingDeleteSelected(false);
        setActiveTab('memories');
      }

      setAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authReady || !user || !profileReady) {
      return;
    }

    setMemoriesLoading(true);
    setMemoriesError(null);

    const unsubMemories = subscribeToUserMemories(
      user.uid,
      (records) => {
        void cleanupLegacySampleMemories(records, cleanedSamplesRef.current);
        setMemories(records.filter((record) => !isLegacySyntheticMemory(record)));
        setMemoriesLoading(false);
      },
      (err) => {
        console.error('Memories subscription error:', err);
        setMemoriesError(
          'تعذر تحميل ذكرياتك المحفوظة حاليًا. يرجى تحديث الصفحة أو إعادة تسجيل الدخول.'
        );
        setMemoriesLoading(false);
      }
    );

    const unsubProfile = subscribeToUserProfile(
      user.uid,
      (nextProfile) => {
        if (nextProfile) {
          setProfile(nextProfile);
          setThemePreference(nextProfile.themePreference);
        }
      },
      (err) => {
        console.error('Profile subscription error:', err);
      }
    );

    return () => {
      unsubMemories();
      unsubProfile();
    };
  }, [authReady, user, profileReady]);

  const selectedMemory = useMemo(
    () => (selectedMemoryId ? memories.find((m) => m.id === selectedMemoryId) ?? null : null),
    [memories, selectedMemoryId]
  );

  const photoMemories = useMemo(
    () => memories.filter((memory) => Boolean(memory.imageUrl)),
    [memories]
  );

  const validSelectedIds = useMemo(() => {
    const valid = new Set<string>();
    for (const memory of photoMemories) {
      if (selectedMemoryIds.has(memory.id)) {
        valid.add(memory.id);
      }
    }
    return valid;
  }, [photoMemories, selectedMemoryIds]);

  const selectedMemoriesList = useMemo(
    () => photoMemories.filter((memory) => validSelectedIds.has(memory.id)),
    [photoMemories, validSelectedIds]
  );

  function handleToggleExpand(memoryId: string) {
    setExpandedMemoryId((prev) => (prev === memoryId ? null : memoryId));
  }

  function handleSelectTab(tab: AppTab) {
    setActiveTab(tab);
    setExpandedMemoryId(null);
    if (tab !== 'memories') {
      setSelectionMode(false);
      setSelectedMemoryIds(new Set());
      setConfirmingDeleteSelected(false);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleEnterSelectionMode(memory: MemoryRecord) {
    setSelectionMode(true);
    setExpandedMemoryId(null);
    setConfirmingDeleteSelected(false);
    setSelectedMemoryIds(new Set([memory.id]));
  }

  function handleToggleSelectMemory(memory: MemoryRecord) {
    setConfirmingDeleteSelected(false);
    setSelectedMemoryIds((prev) => {
      const next = new Set(prev);
      if (next.has(memory.id)) {
        next.delete(memory.id);
      } else {
        next.add(memory.id);
      }
      return next;
    });
  }

  function handleSelectAllMemories() {
    setConfirmingDeleteSelected(false);
    setSelectedMemoryIds(new Set(photoMemories.map((m) => m.id)));
  }

  function handleCancelSelectionMode() {
    setSelectionMode(false);
    setConfirmingDeleteSelected(false);
    setSelectedMemoryIds(new Set());
  }

  async function handleDeleteSelectedMemories() {
    if (selectedMemoriesList.length === 0 || deletingSelected) return;
    setDeletingSelected(true);
    setNotice(null);

    try {
      const targets = [...selectedMemoriesList];
      const results = await Promise.allSettled(
        targets.map((memory) => deleteMemoryDocument(memory))
      );

      let deletedCount = 0;
      const failedIds = new Set<string>();
      results.forEach((result, idx) => {
        if (result.status === 'fulfilled') {
          deletedCount += 1;
          if (expandedMemoryId === targets[idx].id) {
            setExpandedMemoryId(null);
          }
        } else {
          failedIds.add(targets[idx].id);
        }
      });

      if (failedIds.size === 0) {
        handleCancelSelectionMode();
        setNotice({
          kind: 'success',
          message:
            deletedCount === 1
              ? 'تم حذف الصورة والذكرى بنجاح.'
              : `تم حذف ${deletedCount} صور وذكريات بنجاح.`,
        });
      } else {
        setConfirmingDeleteSelected(false);
        setSelectedMemoryIds(failedIds);
        setNotice({
          kind: 'warning',
          message:
            deletedCount > 0
              ? `تم حذف ${deletedCount} صور، وتعذر حذف ${failedIds.size}.`
              : 'تعذر حذف الصور المحددة حاليًا.',
        });
      }
    } finally {
      setDeletingSelected(false);
    }
  }

  async function handleShareSelectedMemories() {
    if (selectedMemoriesList.length === 0 || sharingSelected) return;
    setSharingSelected(true);
    setNotice(null);

    try {
      const outcome = await shareSelectedMemories(selectedMemoriesList);
      if (outcome.status === 'shared-native') {
        handleCancelSelectionMode();
        setNotice({
          kind: 'success',
          message:
            outcome.count === 1
              ? 'تمت مشاركة الذكرى بنجاح.'
              : `تمت مشاركة ${outcome.count} ذكريات بنجاح.`,
        });
      } else if (outcome.status === 'copied-clipboard') {
        handleCancelSelectionMode();
        setNotice({
          kind: 'success',
          message:
            outcome.count === 1
              ? 'تم نسخ تفاصيل الذكرى ورابط الصورة إلى الحافظة للمشاركة.'
              : `تم نسخ تفاصيل ${outcome.count} ذكريات وروابط صورها إلى الحافظة للمشاركة.`,
        });
      }
    } catch (err) {
      setNotice({
        kind: 'error',
        message:
          err instanceof Error ? err.message : 'تعذر مشاركة الذكريات المختارة حاليًا.',
      });
    } finally {
      setSharingSelected(false);
    }
  }

  async function handleEmailSignIn(email: string, password: string) {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithEmail(email, password);
    } catch (err) {
      setAuthError(mapEmailAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleEmailSignUp(email: string, password: string, name?: string) {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signUpWithEmail(email, password, name);
    } catch (err) {
      setAuthError(mapEmailAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleResetPassword(email: string) {
    setAuthError(null);
    try {
      await resetPasswordWithEmail(email);
    } catch (err) {
      setAuthError(mapEmailAuthError(err));
      throw err;
    }
  }

  async function handleGoogleSignIn() {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(mapEmailAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleResendVerification() {
    if (!user || resendingVerify) return;
    setResendingVerify(true);
    setNotice(null);
    try {
      await sendVerificationEmail(user);
      setNotice({
        kind: 'success',
        message: `تم إرسال رابط التفعيل إلى ${user.email}. تحقق من البريد الوارد أو الرسائل غير المرغوب فيها.`,
      });
    } catch (err) {
      setNotice({
        kind: 'error',
        message: mapEmailAuthError(err),
      });
    } finally {
      setResendingVerify(false);
    }
  }

  async function handleRefreshVerification() {
    if (!user || checkingVerify) return;
    setCheckingVerify(true);
    setNotice(null);
    try {
      await user.reload?.();
      if (auth.currentUser?.emailVerified) {
        const synced = await ensureUserProfile(auth.currentUser);
        setProfile(synced);
        setThemePreference(synced.themePreference);
        setProfileReady(true);
      } else {
        setNotice({
          kind: 'warning',
          message: 'لم يتم تأكيد البريد الإلكتروني بعد. افتح الرابط المرسل لبريدك ثم اضغط تحديث.',
        });
      }
    } catch (err) {
      setNotice({
        kind: 'error',
        message:
          err instanceof Error ? err.message : 'تعذر التحقق من حالة التفعيل حاليًا.',
      });
    } finally {
      setCheckingVerify(false);
    }
  }

  async function handleSignOut() {
    setNotice(null);
    await signOutUser();
  }

  async function handleChangeTheme(nextPref: ThemePreference) {
    setThemePreference(nextPref);
    if (user && profile) {
      try {
        await updateUserPreferences(user.uid, {
          displayName: profile.displayName,
          bio: profile.bio,
          themePreference: nextPref,
          defaultAutoOrganize: profile.defaultAutoOrganize,
        });
      } catch (err) {
        console.error('Failed to persist theme preference:', err);
      }
    }
  }

  async function handleSaveAccountPreferences(payload: {
    displayName: string;
    bio: string;
    themePreference: ThemePreference;
    defaultAutoOrganize: boolean;
  }) {
    if (!user) return;
    setThemePreference(payload.themePreference);
    await updateUserPreferences(user.uid, payload);
    setNotice({
      kind: 'success',
      message: 'تم حفظ إعدادات حسابك وتفضيلاتك بنجاح.',
    });
  }

  async function handleSaveMemory(payload: {
    title: string;
    description: string;
    memoryDate: string;
    category: MemoryCategory;
    location: string;
    isFavorite: boolean;
    imageFile: File | null;
    existingImageUrl: string;
    removeExistingImage: boolean;
    autoOrganize: boolean;
  }) {
    if (!user) {
      throw new Error('يرجى تسجيل الدخول أولًا.');
    }

    let finalImageUrl = payload.removeExistingImage ? '' : payload.existingImageUrl;

    if (payload.imageFile) {
      finalImageUrl = await uploadMemoryImage(payload.imageFile);
    }

    const oldImageToClean =
      payload.existingImageUrl &&
      (payload.removeExistingImage ||
        (payload.imageFile && finalImageUrl !== payload.existingImageUrl))
        ? payload.existingImageUrl
        : '';

    const initialAiStatus = payload.autoOrganize ? 'pending' : 'skipped';
    let targetId = '';

    if (editingMemory) {
      targetId = editingMemory.id;
      await updateMemoryContent(targetId, {
        title: payload.title,
        description: payload.description,
        memoryDate: payload.memoryDate,
        category: payload.category,
        location: payload.location,
        isFavorite: payload.isFavorite,
        imageUrl: finalImageUrl,
        aiSummary: payload.autoOrganize ? '' : editingMemory.aiSummary,
        aiMood: payload.autoOrganize ? '' : editingMemory.aiMood,
        keywords: payload.autoOrganize ? [] : editingMemory.keywords,
        aiStatus: payload.autoOrganize
          ? 'pending'
          : editingMemory.aiStatus === 'ready'
          ? 'ready'
          : 'skipped',
      });
    } else {
      targetId = await createMemoryDocument({
        userId: user.uid,
        title: payload.title,
        description: payload.description,
        memoryDate: payload.memoryDate,
        category: payload.category,
        location: payload.location,
        isFavorite: payload.isFavorite,
        imageUrl: finalImageUrl,
        aiStatus: initialAiStatus,
      });
    }

    if (oldImageToClean) {
      await deleteUploadedImage(oldImageToClean);
    }

    setEditingMemory(null);

    setNotice({
      kind: 'success',
      message: payload.autoOrganize
        ? 'تم حفظ الذكرى بنجاح، وجاري تنظيمها بالذكاء الاصطناعي في الخلفية...'
        : 'تم حفظ الذكرى بنجاح في أرشيفك الخاص.',
    });

    if (payload.autoOrganize) {
      void (async () => {
        try {
          const aiResult = await requestAiOrganization({
            title: payload.title,
            description: payload.description,
            memoryDate: payload.memoryDate,
            category: payload.category,
            location: payload.location,
            imageUrl: finalImageUrl,
          });

          await updateMemoryAiResult(targetId, {
            aiSummary: aiResult.aiSummary,
            aiMood: aiResult.aiMood,
            keywords: aiResult.keywords,
            aiStatus: 'ready',
          });
        } catch (aiErr) {
          await updateMemoryAiResult(targetId, {
            aiSummary: '',
            aiMood: '',
            keywords: [],
            aiStatus: 'failed',
          }).catch(() => {});
        }
      })();
    }
  }

  async function handleRetryAi(memory: MemoryRecord) {
    setRetryingAiId(memory.id);
    setNotice(null);

    try {
      await updateMemoryAiResult(memory.id, {
        aiSummary: memory.aiSummary,
        aiMood: memory.aiMood,
        keywords: memory.keywords,
        aiStatus: 'pending',
      });

      const aiResult = await requestAiOrganization({
        title: memory.title,
        description: memory.description,
        memoryDate: memory.memoryDate,
        category: memory.category,
        location: memory.location,
        imageUrl: memory.imageUrl,
      });

      await updateMemoryAiResult(memory.id, {
        aiSummary: aiResult.aiSummary,
        aiMood: aiResult.aiMood,
        keywords: aiResult.keywords,
        aiStatus: 'ready',
      });

      setNotice({
        kind: 'success',
        message: 'تم تحديث الملخص والطابع العام والكلمات المفتاحية بنجاح.',
      });
    } catch (err) {
      await updateMemoryAiResult(memory.id, {
        aiSummary: '',
        aiMood: '',
        keywords: [],
        aiStatus: 'failed',
      });
      setNotice({
        kind: 'warning',
        message:
          err instanceof Error
            ? err.message
            : 'تعذر تنظيم الذكرى بالذكاء الاصطناعي حاليًا.',
      });
    } finally {
      setRetryingAiId(null);
    }
  }

  async function handleToggleFavorite(memory: MemoryRecord) {
    try {
      await toggleMemoryFavorite(memory);
    } catch (err) {
      setNotice({
        kind: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'تعذر تحديث حالة المفضلة حاليًا.',
      });
    }
  }

  async function handleDeleteMemory(memory: MemoryRecord) {
    await deleteMemoryDocument(memory);
    if (expandedMemoryId === memory.id) {
      setExpandedMemoryId(null);
    }
    setNotice({
      kind: 'success',
      message: `تم حذف الذكرى «${memory.title}» بنجاح.`,
    });
  }

  return (
    <div
      id="top"
      className="min-h-screen flex flex-col bg-gradient-to-br from-sky-100/80 via-indigo-50/75 to-rose-100/75 dark:from-slate-950 dark:via-indigo-950/70 dark:to-rose-950/35 text-slate-900 dark:text-slate-100"
    >
      <Header
        user={user}
        authLoading={authLoading || !authReady}
        activeTab={user ? activeTab : undefined}
        activeTabLabel={user ? TAB_LABELS[activeTab] : undefined}
        activeTheme={effectiveTheme}
        onChangeTheme={(pref) => void handleChangeTheme(pref)}
      />

      {!authReady ? (
        <main className="flex-1 flex items-center justify-center p-8">
          <div className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
            <Loader2 className="w-5 h-5 animate-spin text-blue-700 dark:text-blue-400" aria-hidden="true" />
            <span>جاري التحقق من الجلسة...</span>
          </div>
        </main>
      ) : !user ? (
        <div className="flex-1">
          <LandingView
            onEmailSignIn={handleEmailSignIn}
            onEmailSignUp={handleEmailSignUp}
            onResetPassword={handleResetPassword}
            onGoogleSignIn={handleGoogleSignIn}
            authLoading={authLoading}
            authError={authError}
            onClearAuthError={() => setAuthError(null)}
          />
        </div>
      ) : !user.emailVerified ? (
        <main className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-md p-6 bg-gradient-to-br from-blue-100/90 via-indigo-50/85 to-rose-100/80 dark:from-slate-900 dark:via-indigo-950/60 dark:to-rose-950/35 border border-indigo-200/80 dark:border-indigo-900/60 rounded-2xl space-y-4 text-center shadow-sm">
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              تأكيد البريد الإلكتروني
            </h1>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              أرسلنا رابط تفعيل إلى{' '}
              <span className="font-semibold text-indigo-700 dark:text-indigo-400 font-tabular">
                {user.email}
              </span>
              . يرجى فتح الرسالة وتأكيد بريدك ثم الضغط على «تم التأكيد».
            </p>
            {notice && (
              <div
                role="status"
                className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-indigo-200 dark:border-indigo-800 text-xs text-slate-800 dark:text-slate-200"
              >
                {notice.message}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                disabled={checkingVerify}
                onClick={() => void handleRefreshVerification()}
                className="px-4 py-2 text-xs font-semibold text-white bg-gradient-to-l from-blue-700 to-indigo-600 hover:from-blue-800 hover:to-indigo-700 disabled:opacity-60 rounded-lg cursor-pointer"
              >
                {checkingVerify ? 'جاري التحقق...' : 'تم التأكيد — دخول'}
              </button>
              <button
                type="button"
                disabled={resendingVerify}
                onClick={() => void handleResendVerification()}
                className="px-4 py-2 text-xs font-medium text-indigo-800 dark:text-indigo-200 bg-white/80 dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800 rounded-lg cursor-pointer"
              >
                {resendingVerify ? 'جاري الإرسال...' : 'إعادة إرسال الرابط'}
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="px-3 py-2 text-xs font-medium text-red-700 dark:text-red-400 hover:underline cursor-pointer"
              >
                تغيير البريد
              </button>
            </div>
          </div>
        </main>
      ) : (
        <>
          <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-5 pt-3 sm:pt-5 pb-20 space-y-3.5">
            {/* Active Tab Label at the start of the workspace interface */}
            <div className="flex items-center">
              <span
                className={`text-sm sm:text-base font-bold tracking-tight ${TAB_TITLE_ACCENTS[activeTab]}`}
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {TAB_LABELS[activeTab]}
              </span>
            </div>

            {/* Compact Status / Feedback Banner */}
            <AnimatePresence>
              {notice && (
                <motion.div
                  key="app-notice-banner"
                  role="status"
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18 }}
                  className={`p-3 rounded-xl border flex items-start justify-between gap-2.5 text-xs sm:text-sm ${
                    notice.kind === 'success'
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-900 dark:text-emerald-200'
                      : notice.kind === 'warning'
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-200'
                      : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-900 dark:text-red-200'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {notice.kind === 'success' ? (
                      <CheckCircle2
                        className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    ) : (
                      <AlertCircle
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          notice.kind === 'warning'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-red-700 dark:text-red-400'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    <span>{notice.message}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNotice(null)}
                    aria-label="إغلاق التنبيه"
                    className="text-current opacity-60 hover:opacity-100 transition-opacity cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              >

            {activeTab === 'memories' && (
              <section aria-labelledby="archive-heading" className="space-y-3.5">
                <div className="bg-gradient-to-l from-blue-100/90 via-sky-100/80 to-indigo-100/85 dark:from-blue-950/65 dark:via-slate-900 dark:to-indigo-950/60 border border-blue-300/80 dark:border-blue-800/70 rounded-xl p-3 sm:p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h1
                        id="archive-heading"
                        className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 leading-tight"
                      >
                        جميع الصور
                      </h1>
                      <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-400 mt-0.5">
                        الذكريات
                      </p>
                    </div>

                    <div
                      role="group"
                      aria-label="طريقة عرض الذكريات"
                      className="inline-flex items-center p-0.5 bg-white/70 dark:bg-slate-800/80 border border-blue-200/70 dark:border-blue-900/50 rounded-lg shrink-0"
                    >
                      <button
                        type="button"
                        onClick={() => setViewMode('grid')}
                        aria-pressed={viewMode === 'grid'}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          viewMode === 'grid'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>شبكة</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('timeline')}
                        aria-pressed={viewMode === 'timeline'}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          viewMode === 'timeline'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <CalendarRange className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>زمني</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Selection Mode Toolbar above Memories List */}
                <AnimatePresence>
                  {selectionMode && photoMemories.length > 0 && (
                    <motion.div
                      key="memories-selection-toolbar"
                      role="region"
                      aria-label="أدوات تحديد ومشاركة الذكريات"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                      className="bg-gradient-to-l from-blue-100/95 via-indigo-50/95 to-sky-100/90 dark:from-blue-950/80 dark:via-slate-900 dark:to-indigo-950/75 border border-blue-300/90 dark:border-blue-700/80 rounded-xl p-2.5 sm:px-3.5 sm:py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-xs"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <CheckCircle2
                          className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="text-xs sm:text-sm font-bold text-blue-900 dark:text-blue-200 font-tabular whitespace-nowrap">
                          {confirmingDeleteSelected
                            ? `حذف ${validSelectedIds.size}؟`
                            : `${validSelectedIds.size} محددة`}
                        </span>
                      </div>

                      {confirmingDeleteSelected ? (
                        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                          <button
                            type="button"
                            disabled={deletingSelected || validSelectedIds.size === 0}
                            onClick={() => void handleDeleteSelectedMemories()}
                            className="min-h-[36px] px-3 py-1.5 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                          >
                            {deletingSelected ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>{deletingSelected ? 'جاري الحذف...' : 'تأكيد الحذف'}</span>
                          </button>

                          <button
                            type="button"
                            disabled={deletingSelected}
                            onClick={() => setConfirmingDeleteSelected(false)}
                            className="min-h-[36px] px-3 py-1.5 inline-flex items-center justify-center text-xs font-medium text-slate-700 dark:text-slate-300 bg-white/75 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            تراجع
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                          <button
                            type="button"
                            disabled={validSelectedIds.size === 0 || sharingSelected || deletingSelected}
                            onClick={() => void handleShareSelectedMemories()}
                            className="min-h-[36px] px-3 py-1.5 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-gradient-to-l from-blue-700 to-indigo-600 hover:from-blue-800 hover:to-indigo-700 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                          >
                            {sharingSelected ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>{sharingSelected ? 'جاري التجهيز...' : 'مشاركة'}</span>
                          </button>

                          <button
                            type="button"
                            disabled={validSelectedIds.size === 0 || sharingSelected || deletingSelected}
                            onClick={() => setConfirmingDeleteSelected(true)}
                            className="min-h-[36px] px-3 py-1.5 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>حذف</span>
                          </button>

                          <button
                            type="button"
                            disabled={deletingSelected}
                            onClick={handleSelectAllMemories}
                            className="min-h-[36px] px-3 py-1.5 inline-flex items-center justify-center text-xs font-semibold text-blue-800 dark:text-blue-200 bg-white/85 dark:bg-slate-800 border border-blue-200 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            تحديد الكل
                          </button>

                          <button
                            type="button"
                            disabled={deletingSelected}
                            onClick={handleCancelSelectionMode}
                            className="min-h-[36px] px-3 py-1.5 inline-flex items-center justify-center text-xs font-medium text-slate-700 dark:text-slate-300 bg-white/75 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            إلغاء
                          </button>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {memoriesError && (
                  <div
                    role="alert"
                    className="p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl flex items-start gap-2.5 text-xs sm:text-sm text-red-800 dark:text-red-300"
                  >
                    <AlertCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <p>{memoriesError}</p>
                  </div>
                )}

                {memoriesLoading ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
                    {[1, 2, 3, 4].map((slot) => (
                      <div
                        key={slot}
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-2 animate-pulse"
                      >
                        <div className="h-20 w-full bg-slate-100 dark:bg-slate-800/70 rounded-lg" />
                        <div className="h-2.5 w-16 bg-slate-200 dark:bg-slate-800 rounded" />
                        <div className="h-3.5 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
                      </div>
                    ))}
                  </div>
                ) : photoMemories.length === 0 ? (
                  <div className="bg-gradient-to-br from-blue-100/85 via-indigo-50/85 to-rose-100/75 dark:from-slate-900 dark:via-blue-950/45 dark:to-indigo-950/45 border border-blue-200/80 dark:border-blue-900/60 rounded-2xl p-6 sm:p-10 text-center max-w-lg mx-auto">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center mx-auto mb-3 shadow-sm">
                      <BookOpen className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-1.5">
                      لا توجد صور محفوظة بعد
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed mb-5">
                      أضف صورتك وذكراك الأولى لتظهر هنا في ألبومك الشخصي.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingMemory(null);
                        setFormModalOpen(true);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-gradient-to-l from-rose-600 to-orange-500 hover:from-rose-700 hover:to-orange-600 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>إضافة صورة</span>
                    </button>
                  </div>
                ) : (
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={viewMode}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {viewMode === 'timeline' ? (
                        <MemoryTimelineView
                          memories={photoMemories}
                          expandedId={expandedMemoryId}
                          onToggleExpand={handleToggleExpand}
                          onOpenDetails={(mem) => setSelectedMemoryId(mem.id)}
                          onToggleFavorite={(mem) => void handleToggleFavorite(mem)}
                          selectionMode={selectionMode}
                          selectedIds={validSelectedIds}
                          onLongPressSelect={handleEnterSelectionMode}
                          onToggleSelect={handleToggleSelectMemory}
                        />
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3 items-start">
                          {photoMemories.map((memory) => (
                            <MemoryCard
                              key={memory.id}
                              memory={memory}
                              isExpanded={expandedMemoryId === memory.id}
                              onToggleExpand={handleToggleExpand}
                              onOpenDetails={(mem) => setSelectedMemoryId(mem.id)}
                              onToggleFavorite={(mem) => void handleToggleFavorite(mem)}
                              onDelete={(mem) => void handleDeleteMemory(mem)}
                              selectionMode={selectionMode}
                              isSelected={validSelectedIds.has(memory.id)}
                              onLongPressSelect={handleEnterSelectionMode}
                              onToggleSelect={handleToggleSelectMemory}
                            />
                          ))}
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                )}
              </section>
            )}

            {activeTab === 'search' && (
              <SmartSearchPanel
                memories={memories}
                expandedId={expandedMemoryId}
                onToggleExpand={handleToggleExpand}
                onOpenDetails={(mem) => setSelectedMemoryId(mem.id)}
                onToggleFavorite={(mem) => void handleToggleFavorite(mem)}
              />
            )}

            {activeTab === 'recap' && (
              <ArchiveRecapView
                memories={memories}
                expandedId={expandedMemoryId}
                onToggleExpand={handleToggleExpand}
                onOpenDetails={(mem) => setSelectedMemoryId(mem.id)}
                onToggleFavorite={(mem) => void handleToggleFavorite(mem)}
              />
            )}

            {activeTab === 'account' && (
              <AccountView
                user={user}
                profile={profile}
                memories={memories}
                activeThemePreference={themePreference}
                onChangeTheme={(pref) => void handleChangeTheme(pref)}
                onSavePreferences={handleSaveAccountPreferences}
                onSignOut={handleSignOut}
              />
            )}
              </motion.div>
            </AnimatePresence>
          </main>

          <BottomNav
            activeTab={activeTab}
            onSelectTab={handleSelectTab}
            onOpenAddPhoto={() => {
              setEditingMemory(null);
              setFormModalOpen(true);
            }}
          />
        </>
      )}

      <MemoryFormModal
        isOpen={formModalOpen}
        editingMemory={editingMemory}
        defaultAutoOrganize={profile?.defaultAutoOrganize ?? true}
        onClose={() => {
          setFormModalOpen(false);
          setEditingMemory(null);
        }}
        onSubmit={handleSaveMemory}
      />

      <MemoryDetailModal
        memory={selectedMemory}
        retryingAi={Boolean(selectedMemory && retryingAiId === selectedMemory.id)}
        onClose={() => setSelectedMemoryId(null)}
        onEdit={(mem) => {
          setEditingMemory(mem);
          setFormModalOpen(true);
        }}
        onDelete={handleDeleteMemory}
        onRetryAi={handleRetryAi}
        onToggleFavorite={handleToggleFavorite}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <MemoryWorkspace />
      </MotionConfig>
    </ErrorBoundary>
  );
}
