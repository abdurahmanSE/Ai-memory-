import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { MEMORY_LIMITS, sanitizeThemePreference } from './validation.ts';
import type { ThemePreference, UserProfileRecord } from '../types/memory.ts';

const app = initializeApp(firebaseConfig);

const configWithOptionalDb = firebaseConfig as typeof firebaseConfig & {
  firestoreDatabaseId?: string;
};

export const db = configWithOptionalDb.firestoreDatabaseId
  ? getFirestore(app, configWithOptionalDb.firestoreDatabaseId)
  : null;
export const auth = getAuth(app);

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  emailVerified: boolean;
  reload?: () => Promise<void>;
}

// Strictly in-memory session for server-verified Email/Password auth (never localStorage/sessionStorage)
let inMemorySessionToken: string | null = null;
let inMemorySessionUser: AppUser | null = null;
const authSessionListeners = new Set<(user: AppUser | null) => void>();

function notifyAuthSessionListeners(user: AppUser | null) {
  for (const listener of authSessionListeners) {
    listener(user);
  }
}

export async function getActiveAuthToken(): Promise<string> {
  if (inMemorySessionToken) {
    return inMemorySessionToken;
  }
  const currentUser = auth.currentUser;
  if (currentUser) {
    return currentUser.getIdToken();
  }
  throw new Error('يرجى تسجيل الدخول أولًا.');
}

export function subscribeToAuthSession(onChange: (user: AppUser | null) => void) {
  authSessionListeners.add(onChange);
  const unsubFirebase = onAuthStateChanged(auth, (fbUser) => {
    if (fbUser) {
      inMemorySessionToken = null;
      inMemorySessionUser = null;
      onChange(fbUser);
    } else {
      onChange(inMemorySessionUser);
    }
  });

  return () => {
    authSessionListeners.delete(onChange);
    unsubFirebase();
  };
}

export async function signInWithGoogle() {
  inMemorySessionToken = null;
  inMemorySessionUser = null;
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return signInWithPopup(auth, provider);
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export async function signInWithEmail(email: string, password: string) {
  if (!db) {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), password }),
    });
    const body = (await res.json().catch(() => ({}))) as {
      token?: string;
      user?: AppUser;
      error?: string;
    };
    if (!res.ok || !body.token || !body.user) {
      throw new Error(body.error || 'البريد الإلكتروني أو كلمة المرور غير صحيحة.');
    }
    if (auth.currentUser) {
      await signOut(auth).catch(() => undefined);
    }
    inMemorySessionToken = body.token;
    inMemorySessionUser = { ...body.user, emailVerified: true };
    notifyAuthSessionListeners(inMemorySessionUser);
    return;
  }
  await signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function signUpWithEmail(email: string, password: string, name?: string) {
  if (!db) {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email.trim(),
        password,
        name: (name ?? '').trim().slice(0, MEMORY_LIMITS.DISPLAY_NAME_MAX),
      }),
    });
    const body = (await res.json().catch(() => ({}))) as {
      token?: string;
      user?: AppUser;
      error?: string;
    };
    if (!res.ok || !body.token || !body.user) {
      throw new Error(body.error || 'تعذر إنشاء الحساب حاليًا.');
    }
    if (auth.currentUser) {
      await signOut(auth).catch(() => undefined);
    }
    inMemorySessionToken = body.token;
    inMemorySessionUser = { ...body.user, emailVerified: true };
    notifyAuthSessionListeners(inMemorySessionUser);
    return;
  }

  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const trimmedName = (name ?? '').trim().slice(0, MEMORY_LIMITS.DISPLAY_NAME_MAX);
  if (trimmedName) {
    await updateProfile(credential.user, { displayName: trimmedName });
  }
  try {
    await sendEmailVerification(credential.user);
  } catch {
    // Non-fatal; user can resend from verification screen
  }
}

export async function sendVerificationEmail(user: AppUser) {
  if (auth.currentUser && auth.currentUser.uid === user.uid) {
    return sendEmailVerification(auth.currentUser);
  }
}

export async function resetPasswordWithEmail(email: string) {
  if (!db) {
    throw new Error(
      'استعادة كلمة المرور عبر البريد غير مفعّلة حاليًا؛ يمكنك إنشاء حساب جديد أو تسجيل الدخول بحساب Google.'
    );
  }
  return sendPasswordResetEmail(auth, email.trim());
}

export function mapEmailAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-email':
      return 'صيغة البريد الإلكتروني غير صحيحة.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
    case 'auth/email-already-in-use':
      return 'هذا البريد الإلكتروني مسجّل مسبقًا؛ يمكنك تسجيل الدخول مباشرة.';
    case 'auth/weak-password':
      return 'كلمة المرور قصيرة جدًا؛ يرجى إدخال 6 أحرف على الأقل.';
    case 'auth/too-many-requests':
      return 'تمت محاولات كثيرة متتالية؛ يرجى الانتظار قليلًا ثم المحاولة مجددًا.';
    case 'auth/operation-not-allowed':
      return 'تسجيل الدخول بالبريد الإلكتروني غير مفعّل بعد في لوحة تحكم Firebase (Email/Password).';
    case 'auth/unauthorized-domain':
      return 'هذا النطاق غير مضاف بعد في قائمة النطاقات المصرح بها (Authorized domains) في Firebase.';
    case 'auth/network-request-failed':
      return 'تعذر الاتصال بخدمة المصادقة حاليًا. تحقق من اتصال الإنترنت أو الشبكة.';
    case 'auth/popup-closed-by-user':
      return 'تم إغلاق نافذة تسجيل الدخول بحساب Google قبل إكمال الربط.';
    case 'auth/popup-blocked':
      return 'منع المتصفح فتح نافذة Google المنبثقة. يرجى السماح بالنوافذ المنبثقة ثم المحاولة مجددًا.';
    default:
      return error instanceof Error && error.message
        ? error.message
        : 'تعذر إتمام العملية حاليًا. يرجى المحاولة مرة أخرى.';
  }
}

export async function signOutUser() {
  inMemorySessionToken = null;
  inMemorySessionUser = null;
  notifyAuthSessionListeners(null);
  if (auth.currentUser) {
    await signOut(auth);
  }
}

function mapTimestamp(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (typeof value === 'string') {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

const profileListeners = new Set<(profile: UserProfileRecord | null) => void>();

function notifyProfileListeners(profile: UserProfileRecord | null) {
  for (const listener of profileListeners) {
    listener(profile);
  }
}

function mapApiProfile(raw: Record<string, unknown>, fallbackUid: string): UserProfileRecord {
  return {
    uid: String(raw.uid ?? fallbackUid),
    displayName: String(raw.displayName ?? ''),
    email: String(raw.email ?? ''),
    bio: typeof raw.bio === 'string' ? raw.bio : '',
    themePreference: sanitizeThemePreference(raw.themePreference),
    defaultAutoOrganize:
      typeof raw.defaultAutoOrganize === 'boolean' ? raw.defaultAutoOrganize : true,
    createdAt: mapTimestamp(raw.createdAt),
    updatedAt: mapTimestamp(raw.updatedAt),
  };
}

export async function ensureUserProfile(user: AppUser): Promise<UserProfileRecord> {
  const email = (user.email ?? '').trim().slice(0, 254);
  const fallbackName = email.includes('@') ? email.split('@')[0] : 'مستخدم';
  const displayName =
    (user.displayName ?? '').trim().slice(0, MEMORY_LIMITS.DISPLAY_NAME_MAX) || fallbackName;

  if (!email) {
    throw new Error('تعذّر قراءة البريد الإلكتروني من الحساب.');
  }

  const localPref =
    typeof window !== 'undefined'
      ? sanitizeThemePreference(window.localStorage.getItem('ai-memory-theme'))
      : 'light';

  if (!db) {
    try {
      const token = await getActiveAuthToken();
      const res = await fetch('/api/profile/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          displayName,
          themePreference: localPref,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        profile?: Record<string, unknown>;
        error?: string;
      };
      if (res.ok && data.profile) {
        const mapped = mapApiProfile(data.profile, user.uid);
        notifyProfileListeners(mapped);
        return mapped;
      }
    } catch {
      // Fallback
    }
    return {
      uid: user.uid,
      displayName,
      email,
      bio: '',
      themePreference: localPref,
      defaultAutoOrganize: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);

  try {
    const snap = (await Promise.race([
      getDoc(ref),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Firestore timeout')), 3500)),
    ])) as any;

    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        email,
        bio: '',
        themePreference: localPref,
        defaultAutoOrganize: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch(() => {});

      return {
        uid: user.uid,
        displayName,
        email,
        bio: '',
        themePreference: localPref,
        defaultAutoOrganize: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    }

    const existing = snap.data();
    const resolvedDisplayName =
      typeof existing.displayName === 'string' && existing.displayName.trim()
        ? existing.displayName.trim().slice(0, MEMORY_LIMITS.DISPLAY_NAME_MAX)
        : displayName;
    const bio = typeof existing.bio === 'string' ? existing.bio.slice(0, MEMORY_LIMITS.BIO_MAX) : '';
    const themePreference = sanitizeThemePreference(existing.themePreference);
    const defaultAutoOrganize =
      typeof existing.defaultAutoOrganize === 'boolean' ? existing.defaultAutoOrganize : true;

    await updateDoc(ref, {
      displayName: resolvedDisplayName,
      email,
      bio,
      themePreference,
      defaultAutoOrganize,
      updatedAt: serverTimestamp(),
    }).catch(() => {});

    return {
      uid: user.uid,
      displayName: resolvedDisplayName,
      email,
      bio,
      themePreference,
      defaultAutoOrganize,
      createdAt: mapTimestamp(existing.createdAt) || new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    console.warn('Profile sync fallback used due to network/firestore delay:', error);
    return {
      uid: user.uid,
      displayName,
      email,
      bio: '',
      themePreference: localPref,
      defaultAutoOrganize: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }
}

export function subscribeToUserProfile(
  userId: string,
  onData: (profile: UserProfileRecord | null) => void,
  onError: (error: Error) => void
): Unsubscribe {
  if (!db) {
    const listener = (nextProfile: UserProfileRecord | null) => {
      onData(nextProfile);
    };
    profileListeners.add(listener);

    void (async () => {
      try {
        const token = await getActiveAuthToken();
        const res = await fetch('/api/profile', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json().catch(() => ({}))) as {
          profile?: Record<string, unknown> | null;
        };
        if (res.ok && data.profile) {
          onData(mapApiProfile(data.profile, userId));
        }
      } catch (err) {
        onError(err instanceof Error ? err : new Error(String(err)));
      }
    })();

    return () => {
      profileListeners.delete(listener);
    };
  }

  const path = `users/${userId}`;
  return onSnapshot(
    doc(db, 'users', userId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data();
      onData({
        uid: String(data.uid ?? userId),
        displayName: String(data.displayName ?? ''),
        email: String(data.email ?? ''),
        bio: typeof data.bio === 'string' ? data.bio : '',
        themePreference: sanitizeThemePreference(data.themePreference),
        defaultAutoOrganize:
          typeof data.defaultAutoOrganize === 'boolean' ? data.defaultAutoOrganize : true,
        createdAt: mapTimestamp(data.createdAt),
        updatedAt: mapTimestamp(data.updatedAt),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function updateUserPreferences(
  userId: string,
  payload: {
    displayName: string;
    bio: string;
    themePreference: ThemePreference;
    defaultAutoOrganize: boolean;
  }
): Promise<void> {
  if (!db) {
    const token = await getActiveAuthToken();
    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        displayName: payload.displayName.trim().slice(0, MEMORY_LIMITS.DISPLAY_NAME_MAX),
        bio: payload.bio.trim().slice(0, MEMORY_LIMITS.BIO_MAX),
        themePreference: sanitizeThemePreference(payload.themePreference),
        defaultAutoOrganize: Boolean(payload.defaultAutoOrganize),
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      profile?: Record<string, unknown>;
      error?: string;
    };
    if (!res.ok || !data.profile) {
      throw new Error(data.error || 'تعذر حفظ تفضيلات الحساب.');
    }
    notifyProfileListeners(mapApiProfile(data.profile, userId));
    return;
  }

  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      displayName: payload.displayName.trim().slice(0, MEMORY_LIMITS.DISPLAY_NAME_MAX),
      bio: payload.bio.trim().slice(0, MEMORY_LIMITS.BIO_MAX),
      themePreference: sanitizeThemePreference(payload.themePreference),
      defaultAutoOrganize: Boolean(payload.defaultAutoOrganize),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
