import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Loader2,
  Lock,
  Mail,
  User as UserIcon,
} from 'lucide-react';
import { GoogleSignInButton } from './GoogleSignInButton.tsx';

interface LandingViewProps {
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailSignUp: (email: string, password: string, name?: string) => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
  onGoogleSignIn: () => Promise<void>;
  authLoading: boolean;
  authError: string | null;
  onClearAuthError: () => void;
}

const MOUNTAIN_IMAGE_URL = '/src/assets/images/landing_mountain_memory_1795837707860.jpg';

export function LandingView({
  onEmailSignIn,
  onEmailSignUp,
  onResetPassword,
  onGoogleSignIn,
  authLoading,
  authError,
  onClearAuthError,
}: LandingViewProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [imgBroken, setImgBroken] = useState(false);

  function switchMode(nextMode: 'login' | 'signup') {
    setMode(nextMode);
    setLocalError(null);
    setResetNotice(null);
    onClearAuthError();
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLocalError(null);
    setResetNotice(null);
    onClearAuthError();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setLocalError('يرجى إدخال بريد إلكتروني صحيح.');
      return;
    }
    if (password.length < 6) {
      setLocalError('كلمة المرور يجب أن تكون 6 أحرف على الأقل.');
      return;
    }

    if (mode === 'signup') {
      await onEmailSignUp(trimmedEmail, password, name);
    } else {
      await onEmailSignIn(trimmedEmail, password);
    }
  }

  async function handleForgotPassword() {
    setLocalError(null);
    setResetNotice(null);
    onClearAuthError();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setLocalError('أدخل بريدك الإلكتروني أولًا لإرسال رابط استعادة كلمة المرور.');
      return;
    }

    setResetting(true);
    try {
      await onResetPassword(trimmedEmail);
      setResetNotice('تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.');
    } catch {
      // Error surfaced via authError
    } finally {
      setResetting(false);
    }
  }

  const displayedError = localError || authError;

  return (
    <main className="min-h-[calc(100vh-3.5rem)] max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 flex items-center">
      <div className="w-full bg-gradient-to-br from-blue-100/80 via-indigo-50/80 to-rose-100/80 dark:from-slate-900 dark:via-indigo-950/60 dark:to-rose-950/35 border border-indigo-200/80 dark:border-indigo-900/60 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch shadow-sm">
        {/* Email-only Auth & Colorful Welcome */}
        <div className="md:col-span-6 p-5 sm:p-7 flex flex-col justify-between gap-5 bg-gradient-to-br from-sky-100/85 via-indigo-50/85 to-rose-100/75 dark:from-slate-900/95 dark:via-indigo-950/75 dark:to-purple-950/45">
          <div className="space-y-2">
            <p className="text-xs font-bold text-rose-600 dark:text-rose-400">
              أرشيف صور وذكريات ذكي
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 leading-snug tracking-tight [text-wrap:balance]">
              احفظ صورك وذكرياتك واسترجعها بسؤال بسيط
            </h1>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              سجّل الدخول ببريدك الإلكتروني فقط للوصول إلى صورك ووصفها بالذكاء الاصطناعي.
            </p>
          </div>

          <form id="email-auth-form" onSubmit={handleSubmit} className="space-y-3" noValidate>
            {/* Mode Switch */}
            <div
              role="group"
              aria-label="نوع العملية"
              className="grid grid-cols-2 p-1 bg-white/75 dark:bg-slate-900/70 border border-indigo-200/70 dark:border-indigo-900/50 rounded-xl"
            >
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-gradient-to-l from-blue-700 to-indigo-600 text-white shadow-xs'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                تسجيل الدخول
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-gradient-to-l from-rose-600 to-orange-500 text-white shadow-xs'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                حساب جديد
              </button>
            </div>

            {mode === 'signup' && (
              <div className="relative">
                <label htmlFor="auth-name-input" className="sr-only">
                  الاسم (اختياري)
                </label>
                <UserIcon
                  className="w-4 h-4 text-indigo-600 dark:text-indigo-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="auth-name-input"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="الاسم (اختياري)"
                  className="w-full h-10 pr-9 pl-3 bg-white/90 dark:bg-slate-900/80 border border-indigo-200 dark:border-indigo-800/70 focus:border-indigo-600 dark:focus:border-indigo-400 rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 transition-colors"
                />
              </div>
            )}

            <div className="relative">
              <label htmlFor="auth-email-input" className="sr-only">
                البريد الإلكتروني
              </label>
              <Mail
                className="w-4 h-4 text-blue-700 dark:text-blue-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="auth-email-input"
                type="email"
                dir="ltr"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (localError) setLocalError(null);
                }}
                placeholder="name@example.com"
                className="w-full h-10 pr-9 pl-3 bg-white/90 dark:bg-slate-900/80 border border-indigo-200 dark:border-indigo-800/70 focus:border-blue-700 dark:focus:border-blue-400 rounded-xl text-sm text-right text-slate-900 dark:text-slate-100 placeholder:text-slate-400 transition-colors"
              />
            </div>

            <div className="relative">
              <label htmlFor="auth-password-input" className="sr-only">
                كلمة المرور
              </label>
              <Lock
                className="w-4 h-4 text-rose-600 dark:text-rose-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="auth-password-input"
                type={showPassword ? 'text' : 'password'}
                dir="ltr"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (localError) setLocalError(null);
                }}
                placeholder="كلمة المرور (6 أحرف فأكثر)"
                className="w-full h-10 pr-9 pl-10 bg-white/90 dark:bg-slate-900/80 border border-indigo-200 dark:border-indigo-800/70 focus:border-blue-700 dark:focus:border-blue-400 rounded-xl text-sm text-right text-slate-900 dark:text-slate-100 placeholder:text-slate-400 transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>

            {displayedError && (
              <div
                role="alert"
                className="p-2.5 bg-red-50/95 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg text-xs text-red-800 dark:text-red-300"
              >
                {displayedError}
              </div>
            )}

            {resetNotice && (
              <div
                role="status"
                className="p-2.5 bg-emerald-50/95 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 rounded-lg flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{resetNotice}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full h-10 inline-flex items-center justify-center gap-2 px-5 text-sm font-semibold text-white bg-gradient-to-l from-blue-700 via-indigo-600 to-rose-600 hover:from-blue-800 hover:via-indigo-700 hover:to-rose-700 disabled:opacity-60 rounded-xl transition-colors cursor-pointer shadow-sm"
            >
              {authLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>{mode === 'signup' ? 'جاري إنشاء الحساب...' : 'جاري الدخول...'}</span>
                </>
              ) : (
                <>
                  <span>{mode === 'signup' ? 'إنشاء حساب بالبريد الإلكتروني' : 'دخول بالبريد الإلكتروني'}</span>
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>

            {mode === 'login' && (
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={resetting}
                  onClick={() => void handleForgotPassword()}
                  className="text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  {resetting ? 'جاري الإرسال...' : 'نسيت كلمة المرور؟'}
                </button>
              </div>
            )}
          </form>

          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="flex-1 h-px bg-indigo-200/70 dark:bg-indigo-900/50" />
              <span>أو تسجيل الدخول بحساب Google</span>
              <span className="flex-1 h-px bg-indigo-200/70 dark:bg-indigo-900/50" />
            </div>
            <div className="flex justify-center">
              <GoogleSignInButton
                onClick={() => void onGoogleSignIn()}
                disabled={authLoading}
                label="Sign in with Google"
              />
            </div>
          </div>

          <div className="pt-2.5 border-t border-indigo-200/70 dark:border-indigo-900/50 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <Lock className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span>صورك وذكرياتك خاصة بك وحدك ولا تُعرض للعامة.</span>
          </div>
        </div>

        {/* Colorful Blended Preview Card */}
        <div className="md:col-span-6 bg-gradient-to-bl from-emerald-100/80 via-teal-50/80 to-amber-100/75 dark:from-emerald-950/50 dark:via-slate-900/90 dark:to-amber-950/40 border-t md:border-t-0 md:border-r border-indigo-200/70 dark:border-indigo-900/50 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="aspect-[16/10] w-full rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-800 border border-emerald-200/80 dark:border-emerald-900/60">
            {imgBroken ? (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-400">
                <ImageIcon className="w-6 h-6" aria-hidden="true" />
                <span className="text-xs">رحلة إلى الجبل</span>
              </div>
            ) : (
              <img
                src={MOUNTAIN_IMAGE_URL}
                alt="لقطة لذكرى رحلة إلى الجبل"
                referrerPolicy="no-referrer"
                onError={() => setImgBroken(true)}
                className="w-full h-full object-cover"
              />
            )}
          </div>

          <div className="bg-gradient-to-l from-white/90 via-emerald-50/85 to-amber-50/85 dark:from-slate-900/90 dark:via-emerald-950/35 dark:to-amber-950/30 border border-emerald-200/80 dark:border-emerald-800/60 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
              <span className="font-semibold text-teal-700 dark:text-teal-400">مثال الاسترجاع الذكي</span>
              <span className="font-tabular">سفر · 2026-11-20</span>
            </div>
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              «ما الذكرى التي حفظتها عن رحلتي إلى الجبل؟»
            </p>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              رحلة إلى الجبل — استمتعنا بالمنظر الطبيعي والهواء العليل وأعددنا القهوة عند القمة.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
