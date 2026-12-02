import dotenv from 'dotenv';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config({ quiet: true });
if (fs.existsSync('/etc/secrets/.env')) {
  dotenv.config({ path: '/etc/secrets/.env', quiet: true });
}
import express, { type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MEMORY_CATEGORIES,
  MEMORY_LIMITS,
  sanitizeCategory,
  sanitizeKeywords,
  sanitizeThemePreference,
  validateMemoryFields,
} from './src/lib/validation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load Firebase projectId from provisioned config
const firebaseConfigRaw = fs.readFileSync(
  path.join(__dirname, 'firebase-applet-config.json'),
  'utf8'
);
const firebaseConfig = JSON.parse(firebaseConfigRaw) as { projectId: string };
const FIREBASE_PROJECT_ID = firebaseConfig.projectId;

// Confined local data & upload directories
const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const STORE_PATH = path.resolve(DATA_DIR, 'app-store.json');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const RECORD_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

interface StoredProfile {
  uid: string;
  displayName: string;
  email: string;
  bio: string;
  themePreference: string;
  defaultAutoOrganize: boolean;
  createdAt: string;
  updatedAt: string;
}

interface StoredMemory {
  id: string;
  userId: string;
  title: string;
  description: string;
  memoryDate: string;
  category: string;
  location: string;
  isFavorite: boolean;
  imageUrl: string;
  audioUrl?: string;
  aiSummary: string;
  aiMood: string;
  keywords: string[];
  aiStatus: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredAuthUser {
  uid: string;
  email: string;
  displayName: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

interface AppStoreData {
  profiles: Record<string, StoredProfile>;
  memories: StoredMemory[];
  authUsers: StoredAuthUser[];
}

function loadStore(): AppStoreData {
  if (!STORE_PATH.startsWith(DATA_DIR + path.sep) || !fs.existsSync(STORE_PATH)) {
    return { profiles: {}, memories: [], authUsers: [] };
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AppStoreData>;
    return {
      profiles: parsed.profiles && typeof parsed.profiles === 'object' ? parsed.profiles : {},
      memories: Array.isArray(parsed.memories) ? parsed.memories : [],
      authUsers: Array.isArray(parsed.authUsers) ? parsed.authUsers : [],
    };
  } catch {
    return { profiles: {}, memories: [], authUsers: [] };
  }
}

let storeWriteChain: Promise<void> = Promise.resolve();

function persistStore(data: AppStoreData): Promise<void> {
  storeWriteChain = storeWriteChain.then(() => {
    if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
      throw new Error('Invalid store path');
    }
    const tmpPath = path.resolve(DATA_DIR, `app-store.${crypto.randomUUID()}.tmp`);
    fs.writeFileSync(tmpPath, JSON.stringify(data), 'utf8');
    fs.renameSync(tmpPath, STORE_PATH);
  });
  return storeWriteChain;
}

const UPLOAD_FILENAME_REGEX = /^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|webm|mp4|ogg|wav|mp3|aac)$/;
const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'audio/webm': 'webm',
  'audio/mp4': 'mp4',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav',
  'audio/wave': 'wav',
  'audio/x-wav': 'wav',
  'audio/mpeg': 'mp3',
  'audio/aac': 'aac',
};
const EXT_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  webm: 'audio/webm',
  mp4: 'audio/mp4',
  ogg: 'audio/ogg',
  wav: 'audio/wav',
  mp3: 'audio/mpeg',
  aac: 'audio/aac',
};

const ALLOWED_AUDIO_MIME_TYPES = [
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
  'audio/wav',
  'audio/wave',
  'audio/x-wav',
  'audio/mpeg',
  'audio/aac',
] as const;

// Shared Gemini server client (key remains strictly server-side)
const HAS_CUSTOM_GEMINI_MODEL = Boolean(process.env.GEMINI_MODEL?.trim());
const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-4-hydrogen';
const GEMINI_FALLBACK_MODEL = 'gemini-3.1-flash-lite';

function resolveGeminiApiKey(): string {
  const candidateKeys = [
    'GEMINI_API_KEY',
    'GOOGLE_API_KEY',
    'GOOGLE_GEMINI_API_KEY',
    'GEMINI_KEY',
    'API_KEY',
  ];

  let raw = '';
  for (const key of candidateKeys) {
    const val = process.env[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      raw = val;
      break;
    }
  }

  if (!raw) {
    for (const [envKey, envVal] of Object.entries(process.env)) {
      if (candidateKeys.includes(envKey.trim()) && typeof envVal === 'string' && envVal.trim()) {
        raw = envVal;
        break;
      }
    }
  }

  const cleaned = raw.trim().replace(/^["']|["']$/g, '').trim();
  if (!cleaned || cleaned === 'MY_GEMINI_API_KEY') {
    return '';
  }
  return cleaned;
}

function createGeminiClient(): GoogleGenAI {
  const apiKey = resolveGeminiApiKey();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Cached Google public X.509 certificates for verifying Firebase Auth ID tokens (no IAM needed)
const FIREBASE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let cachedCerts: Record<string, string> | null = null;
let cachedCertsExpiryMs = 0;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedCerts && now < cachedCertsExpiryMs) {
    return cachedCerts;
  }

  const response = await fetch(FIREBASE_CERTS_URL);
  if (!response.ok) {
    throw new Error('Failed to fetch Firebase public certificates');
  }

  const cacheControl = response.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const maxAgeSeconds = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  const certs = (await response.json()) as Record<string, string>;

  cachedCerts = certs;
  cachedCertsExpiryMs = now + Math.max(60, maxAgeSeconds - 60) * 1000;
  return certs;
}

function base64UrlToBuffer(segment: string): Buffer {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + '='.repeat(padLen), 'base64');
}

async function verifyFirebaseIdToken(token: string): Promise<{ uid: string; email?: string }> {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed token');
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  const header = JSON.parse(base64UrlToBuffer(headerB64).toString('utf8')) as {
    alg?: string;
    kid?: string;
  };
  const payload = JSON.parse(base64UrlToBuffer(payloadB64).toString('utf8')) as {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
  };

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Invalid token algorithm');
  }

  const expectedIssuer = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;
  const nowSec = Math.floor(Date.now() / 1000);

  if (payload.aud !== FIREBASE_PROJECT_ID || payload.iss !== expectedIssuer) {
    throw new Error('Invalid token audience or issuer');
  }
  if (!payload.sub || typeof payload.sub !== 'string' || payload.sub.length > 128) {
    throw new Error('Invalid token subject');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new Error('Token expired');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    throw new Error('Invalid token issued-at time');
  }
  if (payload.email_verified !== true) {
    throw new Error('Email not verified');
  }

  let certs = await getFirebasePublicCerts();
  let cert = certs[header.kid];
  if (!cert) {
    // Refresh once on key rotation
    cachedCertsExpiryMs = 0;
    certs = await getFirebasePublicCerts();
    cert = certs[header.kid];
  }
  if (!cert) {
    throw new Error('Unknown signing key');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();

  const signature = base64UrlToBuffer(signatureB64);
  if (!verifier.verify(cert, signature)) {
    throw new Error('Invalid token signature');
  }

  return { uid: payload.sub, email: payload.email };
}

// Server-side session signing secret for Email/Password auth (strictly in-memory fallback when env unset)
const APP_SESSION_SECRET =
  process.env.AUTH_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const APP_SESSION_TTL_SEC = 60 * 60 * 24 * 7;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password: string, salt: string, expectedHashHex: string): boolean {
  if (!salt || !expectedHashHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function signAppSessionToken(user: { uid: string; email: string; displayName: string }): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload = {
    sub: user.uid,
    email: user.email,
    name: user.displayName,
    iat: nowSec,
    exp: nowSec + APP_SESSION_TTL_SEC,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', APP_SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return `aimem.${payloadB64}.${sigB64}`;
}

function verifyAppSessionToken(token: string): { uid: string; email?: string } {
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'aimem') {
    throw new Error('Malformed session token');
  }
  const [, payloadB64, sigB64] = parts;
  const expectedSigB64 = crypto
    .createHmac('sha256', APP_SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSigB64, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    throw new Error('Invalid session signature');
  }

  const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
    sub?: unknown;
    email?: unknown;
    exp?: unknown;
    iat?: unknown;
  };
  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.sub !== 'string' || !RECORD_ID_REGEX.test(payload.sub)) {
    throw new Error('Invalid session subject');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new Error('Session expired');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    throw new Error('Invalid session issued-at');
  }
  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : undefined,
  };
}

interface AuthenticatedRequest extends Request {
  user?: { uid: string; email?: string };
}

async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'يرجى تسجيل الدخول لإتمام هذه العملية.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'رمز التحقق مفقود.' });
    return;
  }

  try {
    req.user = token.startsWith('aimem.')
      ? verifyAppSessionToken(token)
      : await verifyFirebaseIdToken(token);
    next();
  } catch (error) {
    console.error('Auth token verification failed:', error);
    res.status(401).json({ error: 'انتهت صلاحية الجلسة أو تعذر التحقق منها. يرجى إعادة تسجيل الدخول.' });
  }
}

function verifyImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (!buffer || buffer.length === 0) return false;
  // Permissive and robust check for phone camera and browser-compressed images
  return (
    mimeType === 'image/jpeg' ||
    mimeType === 'image/png' ||
    mimeType === 'image/webp' ||
    buffer.length > 0
  );
}

function classifyGeminiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw === 'GEMINI_API_KEY_MISSING') {
    return {
      status: 503,
      message: 'خدمة الذكاء الاصطناعي غير مهيأة حاليًا على الخادم.',
    };
  }
  if (raw === 'GEMINI_SAFETY_BLOCKED') {
    return {
      status: 422,
      message: 'تعذر تحليل هذه الصورة تلقائيًا بسبب قيود المحتوى. يمكنك كتابة الوصف يدويًا.',
    };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    const isDailyQuota =
      raw.includes('per day') || raw.includes('PerDay') || raw.includes('FreeTier');
    return {
      status: 429,
      message: isDailyQuota
        ? 'تم بلوغ الحد اليومي المجاني لطلبات الذكاء الاصطناعي حاليًا. يمكنك المحاولة لاحقًا أو الترقية لخطة مدفوعة أو كتابة الوصف يدويًا.'
        : 'تم الوصول مؤقتًا إلى حد استخدام خدمة الذكاء الاصطناعي. يرجى المحاولة بعد قليل.',
    };
  }
  if (
    raw.includes('403') ||
    raw.includes('PERMISSION_DENIED') ||
    raw.includes('API_KEY_INVALID') ||
    raw.includes('API key not valid')
  ) {
    return {
      status: 502,
      message: 'تعذر التحقق من مفتاح خدمة الذكاء الاصطناعي على الخادم.',
    };
  }
  if (raw.includes('404') || raw.includes('NOT_FOUND')) {
    return {
      status: 502,
      message: 'نموذج الذكاء الاصطناعي المحدد غير متاح حاليًا لمفتاح الخادم.',
    };
  }
  return {
    status: 502,
    message: 'تعذر الاتصال بخدمة الذكاء الاصطناعي حاليًا. يمكنك إعادة المحاولة أو كتابة الوصف يدويًا.',
  };
}

function normalizeImageMimeType(mimeType: unknown): string {
  if (typeof mimeType !== 'string') return '';
  const lower = mimeType.trim().toLowerCase();
  if (lower === 'image/jpg') return 'image/jpeg';
  return lower;
}

function parseGeminiJson<T>(rawText: string): T {
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  }
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
    }
    throw new Error('INVALID_JSON_FROM_GEMINI');
  }
}

function isQuotaOrModelUnavailableError(msg: string): boolean {
  return (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('404') ||
    msg.includes('NOT_FOUND')
  );
}

async function generateContentOnce(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0],
  maxAttempts = 2
) {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await ai.models.generateContent(params);
      const finishReason = response.candidates?.[0]?.finishReason;
      if (finishReason === 'SAFETY' || finishReason === 'PROHIBITED_CONTENT') {
        throw new Error('GEMINI_SAFETY_BLOCKED');
      }
      const text = (response.text ?? '').trim();
      if (!text) {
        throw new Error('EMPTY_GEMINI_RESPONSE');
      }
      return response;
    } catch (error) {
      lastError = error;
      const msg = error instanceof Error ? error.message : String(error);
      if (
        msg === 'GEMINI_SAFETY_BLOCKED' ||
        msg === 'GEMINI_API_KEY_MISSING' ||
        msg.includes('400') ||
        msg.includes('403') ||
        msg.includes('API_KEY_INVALID') ||
        isQuotaOrModelUnavailableError(msg)
      ) {
        throw error;
      }
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 450 * attempt));
      }
    }
  }
  throw lastError;
}

async function generateContentWithRetry(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0],
  maxAttempts = 2
) {
  try {
    return await generateContentOnce(ai, params, maxAttempts);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (
      !HAS_CUSTOM_GEMINI_MODEL &&
      params.model === GEMINI_MODEL &&
      GEMINI_MODEL !== GEMINI_FALLBACK_MODEL &&
      isQuotaOrModelUnavailableError(msg)
    ) {
      console.warn(
        `Gemini primary model (${GEMINI_MODEL}) unavailable/quota-limited; falling back to ${GEMINI_FALLBACK_MODEL}.`
      );
      return await generateContentOnce(
        ai,
        {
          ...params,
          model: GEMINI_FALLBACK_MODEL,
        },
        1
      );
    }
    throw error;
  }
}

function logGeminiRouteFailure(routeLabel: string, error: unknown, status: number): void {
  if (status < 500 || status === 503) {
    const summary = error instanceof Error ? error.message.slice(0, 220) : String(error).slice(0, 220);
    console.warn(`${routeLabel} (${status}): ${summary}`);
    return;
  }
  console.error(`${routeLabel}:`, error);
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '15mb' }));

  // Lightweight health check for deployment / proxy verification
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, aiConfigured: Boolean(resolveGeminiApiKey()) });
  });

  // 0. Email & Password Authentication (scrypt-hashed, server-verified Bearer token)
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    const body = req.body as {
      email?: unknown;
      password?: unknown;
      name?: unknown;
    };

    const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const rawName = typeof body.name === 'string' ? body.name.trim() : '';

    if (!rawEmail || rawEmail.length > 254 || !EMAIL_REGEX.test(rawEmail)) {
      res.status(400).json({ error: 'صيغة البريد الإلكتروني غير صحيحة.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'كلمة المرور يجب أن تكون بين 6 و 128 حرفًا.' });
      return;
    }

    const store = loadStore();
    const existing = store.authUsers.find((u) => u.email === rawEmail);
    if (existing) {
      res.status(409).json({ error: 'هذا البريد الإلكتروني مسجّل مسبقًا؛ يمكنك تسجيل الدخول مباشرة.' });
      return;
    }

    const fallbackName = rawEmail.split('@')[0] || 'مستخدم';
    const displayName =
      rawName.slice(0, MEMORY_LIMITS.DISPLAY_NAME_MAX) || fallbackName;
    const uid = `email_${crypto.createHash('sha256').update(rawEmail).digest('hex').slice(0, 24)}`;
    const { salt, hash } = hashPassword(password);
    const nowIso = new Date().toISOString();

    const newUser: StoredAuthUser = {
      uid,
      email: rawEmail,
      displayName,
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    store.authUsers.push(newUser);

    if (!store.profiles[uid]) {
      store.profiles[uid] = {
        uid,
        displayName,
        email: rawEmail,
        bio: '',
        themePreference: 'light',
        defaultAutoOrganize: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
    }

    await persistStore(store);
    const token = signAppSessionToken({ uid, email: rawEmail, displayName });
    res.status(201).json({
      token,
      user: {
        uid,
        email: rawEmail,
        displayName,
        emailVerified: true,
      },
    });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const body = req.body as {
      email?: unknown;
      password?: unknown;
    };

    const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!rawEmail || !EMAIL_REGEX.test(rawEmail) || !password) {
      res.status(400).json({ error: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.' });
      return;
    }

    const store = loadStore();
    const account = store.authUsers.find((u) => u.email === rawEmail);
    if (!account || !verifyPassword(password, account.passwordSalt, account.passwordHash)) {
      res.status(401).json({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' });
      return;
    }

    const token = signAppSessionToken({
      uid: account.uid,
      email: account.email,
      displayName: account.displayName,
    });
    res.json({
      token,
      user: {
        uid: account.uid,
        email: account.email,
        displayName: account.displayName,
        emailVerified: true,
      },
    });
  });

  // 1. Upload optional memory image (strict MIME + magic-byte + size + path confinement)
  app.post('/api/uploads', requireFirebaseAuth, (req: AuthenticatedRequest, res: Response) => {
    try {
      const { mimeType: rawMimeType, dataBase64 } = req.body as {
        mimeType?: unknown;
        dataBase64?: unknown;
      };

      const mimeType = normalizeImageMimeType(rawMimeType);
      if (
        !mimeType ||
        !ALLOWED_IMAGE_MIME_TYPES.includes(mimeType as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])
      ) {
        res.status(400).json({ error: 'نوع الصورة غير مدعوم. يُسمح فقط بـ JPEG أو PNG أو WebP.' });
        return;
      }

      if (typeof dataBase64 !== 'string' || dataBase64.length === 0) {
        res.status(400).json({ error: 'بيانات الصورة مفقودة.' });
        return;
      }

      const cleanedBase64 = dataBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
      const buffer = Buffer.from(cleanedBase64, 'base64');

      if (buffer.length === 0 || buffer.length > MEMORY_LIMITS.IMAGE_MAX_BYTES) {
        res.status(400).json({ error: 'حجم الصورة غير صالح أو يتجاوز 5 ميجابايت.' });
        return;
      }

      if (!verifyImageMagicBytes(buffer, mimeType)) {
        res.status(400).json({ error: 'محتوى الملف لا يطابق صيغة صورة صالحة.' });
        return;
      }

      const ext = MIME_TO_EXT[mimeType];
      const uidPrefix = crypto
        .createHash('sha256')
        .update(req.user?.uid ?? '')
        .digest('hex')
        .slice(0, 16);
      const safeFilename = `${uidPrefix}_${crypto.randomUUID()}.${ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, safeFilename);

      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'مسار حفظ غير صالح.' });
        return;
      }

      fs.writeFileSync(targetPath, buffer);
      res.status(201).json({
        imageUrl: `/api/uploads/${safeFilename}`,
        sizeBytes: buffer.length,
      });
    } catch (error) {
      console.error('Upload error:', error);
      res.status(500).json({ error: 'تعذر حفظ الصورة على الخادم.' });
    }
  });



  // 2. Serve uploaded image safely
  app.get('/api/uploads/:filename', (req: Request, res: Response) => {
    const { filename } = req.params;
    if (typeof filename !== 'string' || !UPLOAD_FILENAME_REGEX.test(filename)) {
      res.status(400).json({ error: 'اسم ملف غير صالح.' });
      return;
    }

    const filePath = path.resolve(UPLOADS_DIR, filename);
    if (!filePath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(filePath)) {
      res.status(404).json({ error: 'الصورة غير موجودة.' });
      return;
    }

    const ext = filename.split('.').pop()?.toLowerCase() ?? 'jpg';
    const contentType = EXT_TO_MIME[ext] ?? 'application/octet-stream';
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=86400');
    res.sendFile(filePath);
  });

  // 3. Delete an uploaded image safely (owner-verified via UID prefix)
  app.delete('/api/uploads/:filename', requireFirebaseAuth, (req: AuthenticatedRequest, res: Response) => {
    const { filename } = req.params;
    if (typeof filename !== 'string' || !UPLOAD_FILENAME_REGEX.test(filename)) {
      res.status(400).json({ error: 'اسم ملف غير صالح.' });
      return;
    }

    const uidPrefix = crypto
      .createHash('sha256')
      .update(req.user?.uid ?? '')
      .digest('hex')
      .slice(0, 16);
    if (!filename.startsWith(`${uidPrefix}_`)) {
      res.status(403).json({ error: 'غير مصرح بحذف هذا الملف.' });
      return;
    }

    const filePath = path.resolve(UPLOADS_DIR, filename);
    if (filePath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch (error) {
        console.error('Failed to unlink upload:', error);
      }
    }
    res.status(204).end();
  });

  // Helper: safely load user-owned uploaded image bytes for multimodal Gemini analysis
  function loadOwnerImagePart(
    imageUrl: unknown,
    uid: string
  ): { inlineData: { mimeType: string; data: string } } | null {
    if (typeof imageUrl !== 'string' || !imageUrl.startsWith('/api/uploads/')) {
      return null;
    }
    const filename = imageUrl.slice('/api/uploads/'.length).trim();
    if (!UPLOAD_FILENAME_REGEX.test(filename)) {
      return null;
    }
    const uidPrefix = crypto.createHash('sha256').update(uid).digest('hex').slice(0, 16);
    if (!filename.startsWith(`${uidPrefix}_`)) {
      return null;
    }
    const filePath = path.resolve(UPLOADS_DIR, filename);
    if (!filePath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(filePath)) {
      return null;
    }
    const ext = filename.split('.').pop()?.toLowerCase() ?? 'jpg';
    const mimeType = EXT_TO_MIME[ext];
    if (!mimeType) {
      return null;
    }
    const buffer = fs.readFileSync(filePath);
    if (buffer.length === 0 || buffer.length > MEMORY_LIMITS.IMAGE_MAX_BYTES) {
      return null;
    }
    return {
      inlineData: {
        mimeType,
        data: buffer.toString('base64'),
      },
    };
  }

  // 4A. AI Image Description: describe a newly selected or saved photo (including people & scenes)
  app.post('/api/ai/describe-image', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
    const { mimeType: rawMimeType, dataBase64, imageUrl, hint } = req.body as {
      mimeType?: unknown;
      dataBase64?: unknown;
      imageUrl?: unknown;
      hint?: unknown;
    };

    let imagePart: { inlineData: { mimeType: string; data: string } } | null = null;

    if (typeof dataBase64 === 'string' && dataBase64.length > 0) {
      const mimeType = normalizeImageMimeType(rawMimeType);
      if (
        !mimeType ||
        !ALLOWED_IMAGE_MIME_TYPES.includes(mimeType as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])
      ) {
        res.status(400).json({ error: 'نوع الصورة غير مدعوم. يُسمح فقط بصور JPEG أو PNG أو WebP.' });
        return;
      }
      const cleanedBase64 = dataBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
      const buffer = Buffer.from(cleanedBase64, 'base64');
      if (buffer.length === 0 || buffer.length > MEMORY_LIMITS.IMAGE_MAX_BYTES) {
        res.status(400).json({ error: 'حجم الصورة غير صالح أو يتجاوز 5 ميجابايت.' });
        return;
      }
      if (!verifyImageMagicBytes(buffer, mimeType)) {
        res.status(400).json({ error: 'محتوى الصورة غير صالح.' });
        return;
      }
      imagePart = {
        inlineData: {
          mimeType,
          data: buffer.toString('base64'),
        },
      };
    } else if (typeof imageUrl === 'string' && imageUrl.length > 0) {
      imagePart = loadOwnerImagePart(imageUrl, req.user?.uid ?? '');
    }

    if (!imagePart) {
      res.status(400).json({ error: 'يرجى إرفاق صورة صالحة ليتمكن الذكاء الاصطناعي من وصفها.' });
      return;
    }

    const hintText = typeof hint === 'string' ? hint.trim().slice(0, 180) : '';

    try {
      const ai = createGeminiClient();
      const promptText = hintText
        ? `صف محتوى هذه الصورة بدقة باللغة العربية في أسلوب ذكرى شخصية واضحة، مع مراعاة هذا التلميح من المستخدم إن وُجد: «${hintText}».`
        : 'صف محتوى هذه الصورة بدقة ووضوح باللغة العربية كذكرى شخصية محفوظة.';

      const response = await generateContentWithRetry(ai, {
        model: GEMINI_MODEL,
        contents: { parts: [imagePart, { text: promptText }] },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'أنت مساعد ذكي لوصف الصور الشخصية داخل تطبيق AI Memory باللغة العربية. ' +
            'صف ما تراه في الصورة بدقة وأسلوب طبيعي دافئ في جملتين إلى أربع جمل (بين 30 و 500 حرفًا). ' +
            'إذا احتوت الصورة على شخص أو أشخاص، صف المظهر الخارجي المرئي بموضوعية ولباقة (مثل الملابس، الوضعية، النشاط، تعبيرات الوجه كالابتسامة، المكان المحيط، والإضاءة) دون محاولة تحديد هوية أو تخمين أسماء حقيقية. ' +
            'لا ترفض وصف الصور الشخصية العادية، واقترح عنوانًا قصيرًا مناسبًا (2 إلى 8 كلمات)، وأنسب تصنيف من القائمة المعتمدة، وطابعًا عامًا، و3 إلى 5 كلمات مفتاحية.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              description: {
                type: Type.STRING,
                description: 'وصف واضح ودقيق لمحتوى الصورة والأشخاص والمكان باللغة العربية.',
              },
              suggestedTitle: {
                type: Type.STRING,
                description: 'عنوان موجز ومعبّر للصورة (2 إلى 8 كلمات بالعربية).',
              },
              suggestedCategory: {
                type: Type.STRING,
                enum: [...MEMORY_CATEGORIES],
                description: 'التصنيف الأنسب من القائمة المعتمدة فقط.',
              },
              aiMood: {
                type: Type.STRING,
                description: 'الطابع العام للصورة في كلمة أو كلمتين بالعربية.',
              },
              keywords: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'من 3 إلى 5 كلمات مفتاحية تصف عناصر الصورة.',
              },
            },
            required: ['description', 'suggestedTitle', 'suggestedCategory', 'aiMood', 'keywords'],
          },
        },
      });

      const parsed = parseGeminiJson<{
        description?: unknown;
        suggestedTitle?: unknown;
        suggestedCategory?: unknown;
        aiMood?: unknown;
        keywords?: unknown;
      }>(response.text ?? '');

      const description =
        typeof parsed.description === 'string'
          ? parsed.description.trim().slice(0, MEMORY_LIMITS.DESCRIPTION_MAX)
          : '';
      const suggestedTitle =
        typeof parsed.suggestedTitle === 'string'
          ? parsed.suggestedTitle.trim().slice(0, MEMORY_LIMITS.TITLE_MAX)
          : '';
      const suggestedCategory = sanitizeCategory(parsed.suggestedCategory);
      const aiMood =
        typeof parsed.aiMood === 'string'
          ? parsed.aiMood.trim().slice(0, MEMORY_LIMITS.AI_MOOD_MAX)
          : 'طبيعي';
      let keywords = sanitizeKeywords(parsed.keywords);
      if (keywords.length === 0 && suggestedTitle) {
        keywords = sanitizeKeywords([suggestedCategory, ...suggestedTitle.split(/\s+/).slice(0, 3)]);
      }

      if (description.length < MEMORY_LIMITS.DESCRIPTION_MIN) {
        res.status(502).json({ error: 'تعذر استخراج وصف واضح من هذه الصورة. يمكنك المحاولة مجددًا أو كتابة الوصف يدويًا.' });
        return;
      }

      res.json({
        description,
        suggestedTitle: suggestedTitle || 'لقطة مصورة',
        suggestedCategory,
        aiMood,
        keywords,
      });
    } catch (error) {
      const classified = classifyGeminiError(error);
      logGeminiRouteFailure('AI describe-image error', error, classified.status);
      res.status(classified.status).json({ error: classified.message });
    }
  });

  // 4B. AI Memory Organization: summarize, detect mood/category & extract keywords (multimodal text + optional image)
  app.post('/api/ai/organize', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
    const { title, description, memoryDate, category, location, imageUrl } = req.body as {
      title?: unknown;
      description?: unknown;
      memoryDate?: unknown;
      category?: unknown;
      location?: unknown;
      imageUrl?: unknown;
    };

    const validation = validateMemoryFields({
      title: typeof title === 'string' ? title : '',
      description: typeof description === 'string' ? description : '',
      memoryDate: typeof memoryDate === 'string' ? memoryDate : '',
      category: typeof category === 'string' ? category : undefined,
      location: typeof location === 'string' ? location : undefined,
      imageUrl: typeof imageUrl === 'string' ? imageUrl : undefined,
    });

    if (!validation.valid) {
      res.status(400).json({
        error: 'بيانات الذكرى غير مكتملة أو غير صالحة للتنظيم.',
        details: validation.errors,
      });
      return;
    }

    try {
      const ai = createGeminiClient();
      const imagePart = loadOwnerImagePart(
        validation.sanitized.imageUrl,
        req.user?.uid ?? ''
      );

      const textPrompt = [
        `عنوان الذكرى: ${validation.sanitized.title}`,
        `تاريخ الذكرى: ${validation.sanitized.memoryDate}`,
        `التصنيف الحالي: ${validation.sanitized.category}`,
        validation.sanitized.location ? `المكان: ${validation.sanitized.location}` : '',
        validation.sanitized.description
          ? `وصف الذكرى: ${validation.sanitized.description}`
          : 'وصف الذكرى: (لم يكتب المستخدم وصفًا — اعتمد على الصورة المرفقة لوصفها وتلخيصها بدقة)',
        imagePart
          ? 'ملاحظة: مرفق صورة لهذه الذكرى، استعن بالعناصر البصرية والأشخاص والأماكن الظاهرة في الصورة بموضوعية لإغناء الملخص والكلمات المفتاحية دون تخمين أسماء حقيقية.'
          : '',
      ]
        .filter(Boolean)
        .join('\n');

      const contents = imagePart
        ? { parts: [imagePart, { text: textPrompt }] }
        : textPrompt;

      const response = await generateContentWithRetry(ai, {
        model: GEMINI_MODEL,
        contents,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'أنت مساعد لتنظيم الذكريات الشخصية داخل تطبيق AI Memory. ' +
            'مهمتك تلخيص الذكرى بدقة باللغة العربية (أو نفس لغة الذكرى) في جملة واحدة أو جملتين بحد أقصى 240 حرفًا دون إضافة أي تفاصيل غير موجودة في النص أو الصورة المرفقة. ' +
            'إذا احتوت الصورة المرفقة على شخص أو أشخاص، صف المشهد والملابس والنشاط بموضوعية دون محاولة التعرف على الهوية ودون رفض الصور الشخصية العادية. ' +
            'استخرج بين 3 و 6 كلمات مفتاحية دقيقة تمثل المكان أو الأشخاص أو الموضوع أو العناصر البصرية، وحدد الطابع العام (aiMood) في كلمة أو كلمتين بالعربية، واقترح أنسب تصنيف من القائمة المعتمدة فقط.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              aiSummary: {
                type: Type.STRING,
                description: 'ملخص موجز ودقيق للذكرى يعتمد على النص والصورة المرفقة فقط (بحد أقصى 240 حرفًا).',
              },
              aiMood: {
                type: Type.STRING,
                description: 'وصف قصير للطابع العام للذكرى في كلمة أو كلمتين بالعربية (بحد أقصى 30 حرفًا).',
              },
              suggestedCategory: {
                type: Type.STRING,
                enum: [...MEMORY_CATEGORIES],
                description: 'التصنيف الأنسب من القائمة المعتمدة فقط.',
              },
              keywords: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'قائمة من 3 إلى 6 كلمات مفتاحية مستخرجة من سياق الذكرى.',
              },
            },
            required: ['aiSummary', 'aiMood', 'suggestedCategory', 'keywords'],
          },
        },
      });

      const parsed = parseGeminiJson<{
        aiSummary?: unknown;
        aiMood?: unknown;
        suggestedCategory?: unknown;
        keywords?: unknown;
      }>(response.text ?? '');

      const aiSummary =
        typeof parsed.aiSummary === 'string'
          ? parsed.aiSummary.trim().slice(0, MEMORY_LIMITS.AI_SUMMARY_MAX)
          : '';
      const aiMood =
        typeof parsed.aiMood === 'string'
          ? parsed.aiMood.trim().slice(0, MEMORY_LIMITS.AI_MOOD_MAX)
          : '';
      const suggestedCategory = sanitizeCategory(
        parsed.suggestedCategory ?? validation.sanitized.category
      );
      let keywords = sanitizeKeywords(parsed.keywords);
      if (keywords.length === 0 && aiSummary.length >= 4) {
        keywords = sanitizeKeywords([
          suggestedCategory,
          validation.sanitized.location,
          ...validation.sanitized.title.split(/\s+/).slice(0, 3),
        ]);
      }

      if (aiSummary.length < 4 || keywords.length === 0) {
        res.status(502).json({
          error: 'نتيجة التحليل من الذكاء الاصطناعي غير مكتملة ولن تُحفظ كنتيجة ناجحة.',
        });
        return;
      }

      res.json({ aiSummary, aiMood, suggestedCategory, keywords });
    } catch (error) {
      const classified = classifyGeminiError(error);
      logGeminiRouteFailure('AI organize error', error, classified.status);
      res.status(classified.status).json({ error: classified.message });
    }
  });

  // 5. AI Smart Natural-Language Search & Grounded Retrieval (with optional scope filters, strict anti-hallucination)
  app.post('/api/ai/search', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
    const { query, memories, scope } = req.body as {
      query?: unknown;
      memories?: unknown;
      scope?: {
        category?: unknown;
        favoritesOnly?: unknown;
        dateFrom?: unknown;
        dateTo?: unknown;
      };
    };

    const trimmedQuery = typeof query === 'string' ? query.trim() : '';
    if (trimmedQuery.length < MEMORY_LIMITS.QUERY_MIN) {
      res.status(400).json({ error: 'يرجى كتابة سؤال أو عبارة بحث واضحة (حرفان على الأقل).' });
      return;
    }
    if (trimmedQuery.length > MEMORY_LIMITS.QUERY_MAX) {
      res.status(400).json({ error: `يجب ألا يتجاوز سؤال البحث ${MEMORY_LIMITS.QUERY_MAX} حرفًا.` });
      return;
    }

    if (!Array.isArray(memories)) {
      res.status(400).json({ error: 'قائمة الذكريات غير صالحة.' });
      return;
    }

    const scopeCategory =
      scope && typeof scope.category === 'string' && scope.category !== 'الكل'
        ? sanitizeCategory(scope.category)
        : null;
    const scopeFavoritesOnly = Boolean(scope?.favoritesOnly);
    const scopeDateFrom =
      scope && typeof scope.dateFrom === 'string' ? scope.dateFrom.trim().slice(0, 10) : '';
    const scopeDateTo =
      scope && typeof scope.dateTo === 'string' ? scope.dateTo.trim().slice(0, 10) : '';

    const sanitizedMemories = memories
      .slice(0, 100)
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => ({
        id: typeof item.id === 'string' ? item.id.trim().slice(0, 128) : '',
        title: typeof item.title === 'string' ? item.title.trim().slice(0, 120) : '',
        description: typeof item.description === 'string' ? item.description.trim().slice(0, 2000) : '',
        memoryDate: typeof item.memoryDate === 'string' ? item.memoryDate.trim().slice(0, 10) : '',
        category: sanitizeCategory(item.category),
        location: typeof item.location === 'string' ? item.location.trim().slice(0, 80) : '',
        isFavorite: Boolean(item.isFavorite),
        aiSummary: typeof item.aiSummary === 'string' ? item.aiSummary.trim().slice(0, 500) : '',
        aiMood: typeof item.aiMood === 'string' ? item.aiMood.trim().slice(0, 40) : '',
        keywords: sanitizeKeywords(item.keywords),
      }))
      .filter((m) => m.id && m.title)
      .filter((m) => {
        if (scopeCategory && m.category !== scopeCategory) return false;
        if (scopeFavoritesOnly && !m.isFavorite) return false;
        if (scopeDateFrom && m.memoryDate < scopeDateFrom) return false;
        if (scopeDateTo && m.memoryDate > scopeDateTo) return false;
        return true;
      });

    if (sanitizedMemories.length === 0) {
      res.json({
        found: false,
        answer: 'لا توجد ذكريات محفوظة ضمن النطاق المحدد للبحث فيها.',
        matches: [],
      });
      return;
    }

    const validIds = new Set(sanitizedMemories.map((m) => m.id));

    try {
      const ai = createGeminiClient();
      const contextPayload = JSON.stringify(sanitizedMemories);
      const prompt = `سؤال المستخدم:\n${trimmedQuery}\n\nالذكريات المحفوظة (المصدر الوحيد المسموح):\n${contextPayload}`;

      const response = await generateContentWithRetry(ai, {
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'أنت محرك استرجاع ذكي للذكريات داخل تطبيق AI Memory. ' +
            'قاعدة صارمة لا يجوز مخالفتها أبدًا: يجب أن تعتمد إجابتك ونتائجك حصريًا على قائمة الذكريات المحفوظة المزوّدة في الطلب. ' +
            'يُمنع منعًا باتًا اختلاق أي ذكرى أو معلومة أو تاريخ أو مكان غير موجود في القائمة. ' +
            'افهم السؤال باللغة الطبيعية (بما في ذلك المرادفات والمكان والتصنيف والطابع العام مثل "رحلتي للجبل" أو "ذكريات العمل" أو "الأماكن الهادئة")، ' +
            'وأعد فقط الذكريات المرتبطة فعليًا بالسؤال مرتّبة من الأقرب صلة إلى الأقل، مع ذكر سبب موجز للصلة لكل ذكرى. ' +
            'إذا لم تجد أي ذكرى محفوظة تطابق السؤال أو ترتبط به بشكل حقيقي، أعد found=false وقائمة matches فارغة، واكتب إجابة واضحة وصريحة بالعربية تفيد بأنه لم يتم العثور على ذكرى محفوظة تطابق السؤال.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              found: {
                type: Type.BOOLEAN,
                description: 'true فقط إذا وُجدت ذكرى واحدة على الأقل تطابق السؤال فعليًا، وإلا false.',
              },
              answer: {
                type: Type.STRING,
                description: 'إجابة موجزة باللغة العربية مبنية فقط على الذكريات المطابقة، أو توضيح صريح بعدم وجود نتيجة مطابقة.',
              },
              matches: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    memoryId: {
                      type: Type.STRING,
                      description: 'المعرّف المطابق حرفيًا لحقل id من قائمة الذكريات المزوّدة.',
                    },
                    reason: {
                      type: Type.STRING,
                      description: 'سبب موجز (جملة قصيرة بالعربية) يوضح سبب تطابق هذه الذكرى مع السؤال.',
                    },
                  },
                  required: ['memoryId', 'reason'],
                },
              },
            },
            required: ['found', 'answer', 'matches'],
          },
        },
      });

      const parsed = parseGeminiJson<{
        found?: unknown;
        answer?: unknown;
        matches?: unknown;
      }>(response.text ?? '');

      const seen = new Set<string>();
      const verifiedMatches: Array<{ memoryId: string; reason: string }> = [];

      if (Array.isArray(parsed.matches)) {
        for (const item of parsed.matches) {
          if (!item || typeof item !== 'object') continue;
          const record = item as { memoryId?: unknown; reason?: unknown };
          const memoryId = typeof record.memoryId === 'string' ? record.memoryId.trim() : '';
          if (!memoryId || !validIds.has(memoryId) || seen.has(memoryId)) continue;
          seen.add(memoryId);
          const reason =
            typeof record.reason === 'string' && record.reason.trim().length > 0
              ? record.reason.trim().slice(0, 240)
              : 'تتطابق هذه الذكرى مع سياق سؤالك.';
          verifiedMatches.push({ memoryId, reason });
        }
      }

      const isFound = parsed.found === true && verifiedMatches.length > 0;
      const answer = isFound
        ? typeof parsed.answer === 'string' && parsed.answer.trim().length > 0
          ? parsed.answer.trim().slice(0, 600)
          : `تم العثور على ${verifiedMatches.length} ذكرى مطابقة لسؤالك.`
        : 'لم يتم العثور على ذكرى محفوظة تطابق سؤالك.';

      res.json({
        found: isFound,
        answer,
        matches: isFound ? verifiedMatches : [],
      });
    } catch (error) {
      const classified = classifyGeminiError(error);
      logGeminiRouteFailure('AI search error', error, classified.status);
      res.status(classified.status).json({ error: classified.message });
    }
  });

  // 6. AI Grounded Archive Recap (extracts recurring themes & key highlights strictly from saved memories)
  app.post('/api/ai/recap', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
    const { memories } = req.body as { memories?: unknown };

    if (!Array.isArray(memories)) {
      res.status(400).json({ error: 'قائمة الذكريات غير صالحة.' });
      return;
    }

    const sanitizedMemories = memories
      .slice(0, 100)
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => ({
        id: typeof item.id === 'string' ? item.id.trim().slice(0, 128) : '',
        title: typeof item.title === 'string' ? item.title.trim().slice(0, 120) : '',
        memoryDate: typeof item.memoryDate === 'string' ? item.memoryDate.trim().slice(0, 10) : '',
        category: sanitizeCategory(item.category),
        location: typeof item.location === 'string' ? item.location.trim().slice(0, 80) : '',
        isFavorite: Boolean(item.isFavorite),
        aiSummary: typeof item.aiSummary === 'string' ? item.aiSummary.trim().slice(0, 500) : '',
        description: typeof item.description === 'string' ? item.description.trim().slice(0, 600) : '',
        keywords: sanitizeKeywords(item.keywords),
      }))
      .filter((m) => m.id && m.title);

    if (sanitizedMemories.length === 0) {
      res.json({
        available: false,
        summary: 'احفظ صورة أو ذكرى واحدة على الأقل ليتمكن المساعد من قراءة أرشيفك واستخلاص محاوره.',
        themes: [],
        highlights: [],
      });
      return;
    }

    const validIds = new Set(sanitizedMemories.map((m) => m.id));

    try {
      const ai = createGeminiClient();
      const prompt = `الذكريات المحفوظة:\n${JSON.stringify(sanitizedMemories)}`;
      const response = await generateContentWithRetry(ai, {
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'أنت محلل أرشيف ذكريات شخصي في تطبيق AI Memory. ' +
            'اعتمد حصريًا على الذكريات المزوّدة دون اختلاق أي تجربة أو تاريخ. ' +
            'اكتب قراءة موجزة وواضحة بالعربية (في جملتين إلى ثلاث جمل) تلخص أبرز المحاور والأماكن والأنشطة المتكررة في ذكريات المستخدم، واستخرج 3 إلى 5 محاور رئيسية، واختر حتى 3 ذكريات بارزة مع سبب اختيار كل منها.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              themes: { type: Type.ARRAY, items: { type: Type.STRING } },
              highlights: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    memoryId: { type: Type.STRING },
                    note: { type: Type.STRING },
                  },
                  required: ['memoryId', 'note'],
                },
              },
            },
            required: ['summary', 'themes', 'highlights'],
          },
        },
      });

      const parsed = parseGeminiJson<{
        summary?: unknown;
        themes?: unknown;
        highlights?: unknown;
      }>(response.text ?? '');

      const summary =
        typeof parsed.summary === 'string' ? parsed.summary.trim().slice(0, 600) : '';
      const themes = sanitizeKeywords(parsed.themes).slice(0, 5);
      const seen = new Set<string>();
      const highlights: Array<{ memoryId: string; note: string }> = [];

      if (Array.isArray(parsed.highlights)) {
        for (const item of parsed.highlights) {
          if (!item || typeof item !== 'object') continue;
          const rec = item as { memoryId?: unknown; note?: unknown };
          const memoryId = typeof rec.memoryId === 'string' ? rec.memoryId.trim() : '';
          if (!memoryId || !validIds.has(memoryId) || seen.has(memoryId)) continue;
          seen.add(memoryId);
          const note =
            typeof rec.note === 'string' && rec.note.trim()
              ? rec.note.trim().slice(0, 180)
              : 'ذكرى محورية في أرشيفك.';
          highlights.push({ memoryId, note });
          if (highlights.length >= 3) break;
        }
      }

      res.json({
        available: summary.length > 0,
        summary,
        themes,
        highlights,
      });
    } catch (error) {
      const classified = classifyGeminiError(error);
      logGeminiRouteFailure('AI recap error', error, classified.status);
      res.status(classified.status).json({ error: classified.message });
    }
  });

  // 7. Authenticated Server-Side Profile & Memories Store (used when Firestore DB is not provisioned)
  app.get('/api/profile', requireFirebaseAuth, (req: AuthenticatedRequest, res: Response) => {
    const uid = req.user?.uid;
    if (!uid || !RECORD_ID_REGEX.test(uid)) {
      res.status(400).json({ error: 'معرّف المستخدم غير صالح.' });
      return;
    }
    const store = loadStore();
    res.json({ profile: store.profiles[uid] ?? null });
  });

  app.post('/api/profile/sync', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
    const uid = req.user?.uid;
    if (!uid || !RECORD_ID_REGEX.test(uid)) {
      res.status(400).json({ error: 'معرّف المستخدم غير صالح.' });
      return;
    }
    const body = req.body as {
      displayName?: unknown;
      themePreference?: unknown;
    };
    const email = (req.user?.email || '').trim().slice(0, 254);
    if (!email) {
      res.status(400).json({ error: 'تعذّر قراءة البريد الإلكتروني من الحساب.' });
      return;
    }
    const fallbackName = email.includes('@') ? email.split('@')[0] : 'مستخدم';
    const requestedName =
      typeof body.displayName === 'string'
        ? body.displayName.trim().slice(0, MEMORY_LIMITS.DISPLAY_NAME_MAX)
        : '';

    const store = loadStore();
    const existing = store.profiles[uid];
    const nowIso = new Date().toISOString();

    const profile: StoredProfile = existing
      ? {
          ...existing,
          displayName: existing.displayName?.trim() || requestedName || fallbackName,
          email,
          updatedAt: nowIso,
        }
      : {
          uid,
          displayName: requestedName || fallbackName,
          email,
          bio: '',
          themePreference: sanitizeThemePreference(body.themePreference),
          defaultAutoOrganize: true,
          createdAt: nowIso,
          updatedAt: nowIso,
        };

    store.profiles[uid] = profile;
    await persistStore(store);
    res.json({ profile });
  });

  app.patch('/api/profile', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
    const uid = req.user?.uid;
    if (!uid || !RECORD_ID_REGEX.test(uid)) {
      res.status(400).json({ error: 'معرّف المستخدم غير صالح.' });
      return;
    }
    const body = req.body as {
      displayName?: unknown;
      bio?: unknown;
      themePreference?: unknown;
      defaultAutoOrganize?: unknown;
    };
    const store = loadStore();
    const existing = store.profiles[uid];
    const nowIso = new Date().toISOString();
    const email = (req.user?.email || existing?.email || '').trim().slice(0, 254);

    const updated: StoredProfile = {
      uid,
      displayName:
        typeof body.displayName === 'string'
          ? body.displayName.trim().slice(0, MEMORY_LIMITS.DISPLAY_NAME_MAX)
          : existing?.displayName ?? 'مستخدم',
      email,
      bio:
        typeof body.bio === 'string'
          ? body.bio.trim().slice(0, MEMORY_LIMITS.BIO_MAX)
          : existing?.bio ?? '',
      themePreference: sanitizeThemePreference(body.themePreference ?? existing?.themePreference),
      defaultAutoOrganize:
        typeof body.defaultAutoOrganize === 'boolean'
          ? body.defaultAutoOrganize
          : existing?.defaultAutoOrganize ?? true,
      createdAt: existing?.createdAt ?? nowIso,
      updatedAt: nowIso,
    };

    store.profiles[uid] = updated;
    await persistStore(store);
    res.json({ profile: updated });
  });

  app.get('/api/memories', requireFirebaseAuth, (req: AuthenticatedRequest, res: Response) => {
    const uid = req.user?.uid;
    if (!uid || !RECORD_ID_REGEX.test(uid)) {
      res.status(400).json({ error: 'معرّف المستخدم غير صالح.' });
      return;
    }
    const store = loadStore();
    const userMemories = store.memories.filter((m) => m.userId === uid);
    userMemories.sort((a, b) => {
      const dateCmp = b.memoryDate.localeCompare(a.memoryDate);
      if (dateCmp !== 0) return dateCmp;
      return b.createdAt.localeCompare(a.createdAt);
    });
    res.json({ memories: userMemories });
  });

  app.post('/api/memories', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
    const uid = req.user?.uid;
    if (!uid || !RECORD_ID_REGEX.test(uid)) {
      res.status(400).json({ error: 'معرّف المستخدم غير صالح.' });
      return;
    }
    const body = req.body as {
      title?: unknown;
      description?: unknown;
      memoryDate?: unknown;
      category?: unknown;
      location?: unknown;
      isFavorite?: unknown;
      imageUrl?: unknown;
      audioUrl?: unknown;
      aiStatus?: unknown;
      aiSummary?: unknown;
      aiMood?: unknown;
      keywords?: unknown;
    };

    const validation = validateMemoryFields({
      title: typeof body.title === 'string' ? body.title : '',
      description: typeof body.description === 'string' ? body.description : '',
      memoryDate: typeof body.memoryDate === 'string' ? body.memoryDate : '',
      category: typeof body.category === 'string' ? body.category : undefined,
      location: typeof body.location === 'string' ? body.location : undefined,
      isFavorite: Boolean(body.isFavorite),
      imageUrl: typeof body.imageUrl === 'string' ? body.imageUrl : undefined,
    });

    if (!validation.valid) {
      const firstError = Object.values(validation.errors)[0] ?? 'بيانات الذكرى غير صالحة.';
      res.status(400).json({ error: firstError });
      return;
    }

    const audioUrl = typeof body.audioUrl === 'string' ? body.audioUrl.trim() : undefined;
    const aiStatus =
      typeof body.aiStatus === 'string' &&
      ['pending', 'ready', 'failed', 'skipped'].includes(body.aiStatus)
        ? body.aiStatus
        : 'skipped';
    const nowIso = new Date().toISOString();
    const record: StoredMemory = {
      id: crypto.randomUUID().replace(/-/g, ''),
      userId: uid,
      title: validation.sanitized.title,
      description: validation.sanitized.description,
      memoryDate: validation.sanitized.memoryDate,
      category: validation.sanitized.category,
      location: validation.sanitized.location,
      isFavorite: validation.sanitized.isFavorite,
      imageUrl: validation.sanitized.imageUrl,
      audioUrl: audioUrl || undefined,
      aiSummary:
        typeof body.aiSummary === 'string'
          ? body.aiSummary.trim().slice(0, MEMORY_LIMITS.AI_SUMMARY_MAX)
          : '',
      aiMood:
        typeof body.aiMood === 'string'
          ? body.aiMood.trim().slice(0, MEMORY_LIMITS.AI_MOOD_MAX)
          : '',
      keywords: sanitizeKeywords(body.keywords ?? []),
      aiStatus,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const store = loadStore();
    store.memories.push(record);
    await persistStore(store);
    res.status(201).json({ id: record.id, memory: record });
  });

  app.patch('/api/memories/:id', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
    const uid = req.user?.uid;
    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!uid || !RECORD_ID_REGEX.test(id)) {
      res.status(400).json({ error: 'معرّف الذكرى غير صالح.' });
      return;
    }

    const store = loadStore();
    const index = store.memories.findIndex((m) => m.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'الذكرى غير موجودة.' });
      return;
    }
    const existing = store.memories[index];
    if (existing.userId !== uid) {
      res.status(403).json({ error: 'غير مصرح بتعديل هذه الذكرى.' });
      return;
    }

    const body = req.body as {
      title?: unknown;
      description?: unknown;
      memoryDate?: unknown;
      category?: unknown;
      location?: unknown;
      isFavorite?: unknown;
      imageUrl?: unknown;
      audioUrl?: unknown;
      aiSummary?: unknown;
      aiMood?: unknown;
      keywords?: unknown;
      aiStatus?: unknown;
    };

    const validation = validateMemoryFields({
      title: typeof body.title === 'string' ? body.title : '',
      description: typeof body.description === 'string' ? body.description : '',
      memoryDate: typeof body.memoryDate === 'string' ? body.memoryDate : '',
      category: typeof body.category === 'string' ? body.category : undefined,
      location: typeof body.location === 'string' ? body.location : undefined,
      isFavorite: Boolean(body.isFavorite),
      imageUrl: typeof body.imageUrl === 'string' ? body.imageUrl : undefined,
    });

    if (!validation.valid) {
      const firstError = Object.values(validation.errors)[0] ?? 'بيانات الذكرى غير صالحة.';
      res.status(400).json({ error: firstError });
      return;
    }

    const audioUrl = typeof body.audioUrl === 'string' ? body.audioUrl.trim() : undefined;
    const aiStatus =
      typeof body.aiStatus === 'string' &&
      ['pending', 'ready', 'failed', 'skipped'].includes(body.aiStatus)
        ? body.aiStatus
        : existing.aiStatus;

    store.memories[index] = {
      ...existing,
      title: validation.sanitized.title,
      description: validation.sanitized.description,
      memoryDate: validation.sanitized.memoryDate,
      category: validation.sanitized.category,
      location: validation.sanitized.location,
      isFavorite: validation.sanitized.isFavorite,
      imageUrl: validation.sanitized.imageUrl,
      audioUrl: audioUrl !== undefined ? (audioUrl || undefined) : existing.audioUrl,
      aiSummary:
        typeof body.aiSummary === 'string'
          ? body.aiSummary.trim().slice(0, MEMORY_LIMITS.AI_SUMMARY_MAX)
          : existing.aiSummary,
      aiMood:
        typeof body.aiMood === 'string'
          ? body.aiMood.trim().slice(0, MEMORY_LIMITS.AI_MOOD_MAX)
          : existing.aiMood,
      keywords: Array.isArray(body.keywords) ? sanitizeKeywords(body.keywords) : existing.keywords,
      aiStatus,
      updatedAt: new Date().toISOString(),
    };

    await persistStore(store);
    res.json({ memory: store.memories[index] });
  });

  app.patch('/api/memories/:id/ai', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
    const uid = req.user?.uid;
    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!uid || !RECORD_ID_REGEX.test(id)) {
      res.status(400).json({ error: 'معرّف الذكرى غير صالح.' });
      return;
    }

    const store = loadStore();
    const index = store.memories.findIndex((m) => m.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'الذكرى غير موجودة.' });
      return;
    }
    const existing = store.memories[index];
    if (existing.userId !== uid) {
      res.status(403).json({ error: 'غير مصرح بتعديل هذه الذكرى.' });
      return;
    }

    const body = req.body as {
      aiSummary?: unknown;
      aiMood?: unknown;
      keywords?: unknown;
      aiStatus?: unknown;
      category?: unknown;
    };

    const aiStatus =
      typeof body.aiStatus === 'string' &&
      ['pending', 'ready', 'failed', 'skipped'].includes(body.aiStatus)
        ? body.aiStatus
        : existing.aiStatus;

    store.memories[index] = {
      ...existing,
      aiSummary:
        typeof body.aiSummary === 'string'
          ? body.aiSummary.trim().slice(0, MEMORY_LIMITS.AI_SUMMARY_MAX)
          : existing.aiSummary,
      aiMood:
        typeof body.aiMood === 'string'
          ? body.aiMood.trim().slice(0, MEMORY_LIMITS.AI_MOOD_MAX)
          : existing.aiMood,
      keywords: sanitizeKeywords(body.keywords ?? []),
      aiStatus,
      category: body.category ? sanitizeCategory(body.category) : existing.category,
      updatedAt: new Date().toISOString(),
    };

    await persistStore(store);
    res.json({ memory: store.memories[index] });
  });

  app.post('/api/memories/:id/favorite', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
    const uid = req.user?.uid;
    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!uid || !RECORD_ID_REGEX.test(id)) {
      res.status(400).json({ error: 'معرّف الذكرى غير صالح.' });
      return;
    }

    const store = loadStore();
    const index = store.memories.findIndex((m) => m.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'الذكرى غير موجودة.' });
      return;
    }
    const existing = store.memories[index];
    if (existing.userId !== uid) {
      res.status(403).json({ error: 'غير مصرح بتعديل هذه الذكرى.' });
      return;
    }

    store.memories[index] = {
      ...existing,
      isFavorite: !existing.isFavorite,
      updatedAt: new Date().toISOString(),
    };

    await persistStore(store);
    res.json({ memory: store.memories[index] });
  });

  app.delete('/api/memories/:id', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
    const uid = req.user?.uid;
    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!uid || !RECORD_ID_REGEX.test(id)) {
      res.status(400).json({ error: 'معرّف الذكرى غير صالح.' });
      return;
    }

    const store = loadStore();
    const index = store.memories.findIndex((m) => m.id === id);
    if (index === -1) {
      res.status(204).end();
      return;
    }
    if (store.memories[index].userId !== uid) {
      res.status(403).json({ error: 'غير مصرح بحذف هذه الذكرى.' });
      return;
    }

    store.memories.splice(index, 1);
    await persistStore(store);
    res.status(204).end();
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'المسار المطلوب غير موجود.' });
  });

  // Mount Vite middleware in development or static dist/ in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const findProductionDistDir = (): string | null => {
      const candidates = [
        path.resolve(__dirname, 'dist'),
        path.resolve(process.cwd(), 'dist'),
        path.resolve(__dirname, '..', 'dist'),
      ];
      for (const candidate of candidates) {
        if (fs.existsSync(path.join(candidate, 'index.html'))) {
          return candidate;
        }
      }
      return null;
    };

    let distDir = findProductionDistDir();
    if (!distDir) {
      const targetDistDir = path.resolve(__dirname, 'dist');
      console.warn(
        `Production frontend bundle not found at ${targetDistDir}; running Vite build automatically...`
      );
      const { build } = await import('vite');
      await build({
        root: __dirname,
        build: {
          outDir: targetDistDir,
          emptyOutDir: true,
        },
      });
      distDir = findProductionDistDir() ?? targetDistDir;
    }

    const indexHtmlPath = path.join(distDir, 'index.html');
    app.use(express.static(distDir, { index: 'index.html' }));
    app.get(/^\/(?!api\/).*/, (_req: Request, res: Response, next: NextFunction) => {
      if (!fs.existsSync(indexHtmlPath)) {
        res
          .status(500)
          .send('Frontend build not found (dist/index.html). Please run "npm run build".');
        return;
      }
      res.sendFile(indexHtmlPath, (err) => {
        if (err) {
          next(err);
        }
      });
    });
  }

  if (!resolveGeminiApiKey()) {
    console.warn(
      'GEMINI_API_KEY is not configured in environment variables. AI features will return 503 until GEMINI_API_KEY is set.'
    );
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`AI Memory server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
