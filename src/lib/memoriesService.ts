import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, getActiveAuthToken, handleFirestoreError, OperationType } from './firebase.ts';
import {
  MEMORY_LIMITS,
  sanitizeCategory,
  sanitizeKeywords,
  validateImageFile,
  validateMemoryFields,
} from './validation.ts';
import type {
  AiOrganizeResponse,
  AiStatus,
  MemoryCategory,
  MemoryRecapResponse,
  MemoryRecord,
  SmartSearchResponse,
} from '../types/memory.ts';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const token = await getActiveAuthToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('تعذر قراءة ملف الصورة.'));
      }
    };
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة.'));
    reader.readAsDataURL(file);
  });
}

async function prepareImagePayloadForAi(file: File): Promise<{ mimeType: string; dataBase64: string }> {
  const rawMime = file.type === 'image/jpg' ? 'image/jpeg' : file.type;
  // Resize/normalize large phone camera images to <= 1280px JPEG for fast, reliable Gemini vision calls
  if (typeof document !== 'undefined' && typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      const maxDim = 1280;
      const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
      const targetW = Math.max(1, Math.round(bitmap.width * scale));
      const targetH = Math.max(1, Math.round(bitmap.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(bitmap, 0, 0, targetW, targetH);
        bitmap.close();
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        return { mimeType: 'image/jpeg', dataBase64: dataUrl };
      }
      bitmap.close();
    } catch {
      // Fallback to raw base64 below if canvas/bitmap fails
    }
  }

  const dataBase64 = await fileToBase64(file);
  return {
    mimeType: rawMime || 'image/jpeg',
    dataBase64,
  };
}

export async function uploadMemoryImage(file: File): Promise<string> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const normalizedMime = file.type === 'image/jpg' ? 'image/jpeg' : file.type;
  const dataBase64 = await fileToBase64(file);
  const headers = await getAuthHeaders();
  const response = await fetch('/api/uploads', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      filename: file.name,
      mimeType: normalizedMime,
      dataBase64,
    }),
  });

  const body = (await response.json().catch(() => ({}))) as {
    imageUrl?: string;
    error?: string;
  };

  if (!response.ok || !body.imageUrl) {
    throw new Error(body.error || 'تعذر رفع الصورة. يرجى المحاولة مرة أخرى.');
  }

  return body.imageUrl;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('تعذر قراءة ملف الصوت.'));
      }
    };
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصوت.'));
    reader.readAsDataURL(blob);
  });
}

export async function uploadMemoryAudio(blob: Blob, mimeType = 'audio/webm'): Promise<string> {
  const dataBase64 = await blobToBase64(blob);
  const headers = await getAuthHeaders();
  const response = await fetch('/api/audio-uploads', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      mimeType,
      dataBase64,
    }),
  });

  const body = (await response.json().catch(() => ({}))) as {
    audioUrl?: string;
    error?: string;
  };

  if (!response.ok || !body.audioUrl) {
    throw new Error(body.error || 'تعذر رفع التسجيل الصوتي. يرجى المحاولة مرة أخرى.');
  }

  return body.audioUrl;
}

export async function deleteUploadedImage(imageUrl: string): Promise<void> {
  if (!imageUrl.startsWith('/api/uploads/')) return;
  const filename = imageUrl.slice('/api/uploads/'.length);
  if (!filename || filename.includes('/')) return;

  try {
    const headers = await getAuthHeaders();
    await fetch(`/api/uploads/${encodeURIComponent(filename)}`, {
      method: 'DELETE',
      headers,
    });
  } catch {
    // Non-fatal cleanup
  }
}

export async function requestImageDescription(input: {
  file?: File | null;
  imageUrl?: string;
  hint?: string;
  signal?: AbortSignal;
}): Promise<{
  description: string;
  suggestedTitle: string;
  suggestedCategory: MemoryCategory;
  aiMood: string;
  keywords: string[];
}> {
  const headers = await getAuthHeaders();
  let mimeType: string | undefined;
  let dataBase64: string | undefined;

  if (input.file) {
    const validationError = validateImageFile(input.file);
    if (validationError) {
      throw new Error(validationError);
    }
    const prepared = await prepareImagePayloadForAi(input.file);
    mimeType = prepared.mimeType;
    dataBase64 = prepared.dataBase64;
  }

  const response = await fetch('/api/ai/describe-image', {
    method: 'POST',
    headers,
    signal: input.signal,
    body: JSON.stringify({
      mimeType,
      dataBase64,
      imageUrl: input.file ? undefined : input.imageUrl,
      hint: input.hint ?? '',
    }),
  });

  const body = (await response.json().catch(() => ({}))) as {
    description?: unknown;
    suggestedTitle?: unknown;
    suggestedCategory?: unknown;
    aiMood?: unknown;
    keywords?: unknown;
    error?: string;
  };

  if (!response.ok) {
    throw new Error(body.error || 'تعذر وصف الصورة بالذكاء الاصطناعي حاليًا.');
  }

  const description =
    typeof body.description === 'string'
      ? body.description.trim().slice(0, MEMORY_LIMITS.DESCRIPTION_MAX)
      : '';
  const suggestedTitle =
    typeof body.suggestedTitle === 'string'
      ? body.suggestedTitle.trim().slice(0, MEMORY_LIMITS.TITLE_MAX)
      : '';
  const suggestedCategory = sanitizeCategory(body.suggestedCategory);
  const aiMood =
    typeof body.aiMood === 'string'
      ? body.aiMood.trim().slice(0, MEMORY_LIMITS.AI_MOOD_MAX)
      : '';
  const keywords = sanitizeKeywords(body.keywords);

  if (description.length < MEMORY_LIMITS.DESCRIPTION_MIN) {
    throw new Error('لم يُرجع الذكاء الاصطناعي وصفًا واضحًا لهذه الصورة.');
  }

  return { description, suggestedTitle, suggestedCategory, aiMood, keywords };
}

export async function requestAiOrganization(input: {
  title: string;
  description: string;
  memoryDate: string;
  category?: MemoryCategory;
  location?: string;
  imageUrl?: string;
}): Promise<AiOrganizeResponse> {
  const headers = await getAuthHeaders();
  const response = await fetch('/api/ai/organize', {
    method: 'POST',
    headers,
    body: JSON.stringify(input),
  });

  const body = (await response.json().catch(() => ({}))) as {
    aiSummary?: string;
    aiMood?: string;
    keywords?: unknown;
    suggestedCategory?: unknown;
    error?: string;
  };

  if (!response.ok) {
    throw new Error(body.error || 'تعذر تنظيم الذكرى بالذكاء الاصطناعي حاليًا.');
  }

  const aiSummary =
    typeof body.aiSummary === 'string'
      ? body.aiSummary.trim().slice(0, MEMORY_LIMITS.AI_SUMMARY_MAX)
      : '';
  const aiMood =
    typeof body.aiMood === 'string'
      ? body.aiMood.trim().slice(0, MEMORY_LIMITS.AI_MOOD_MAX)
      : '';
  const keywords = sanitizeKeywords(body.keywords);
  const suggestedCategory = sanitizeCategory(body.suggestedCategory ?? input.category);

  if (aiSummary.length < 4 || keywords.length === 0) {
    throw new Error('لم يُرجع الذكاء الاصطناعي ملخصًا وكلمات مفتاحية صالحة.');
  }

  return { aiSummary, aiMood, keywords, suggestedCategory };
}

export async function requestSmartSearch(
  queryText: string,
  memories: MemoryRecord[],
  scope?: {
    category?: MemoryCategory | 'الكل';
    favoritesOnly?: boolean;
    dateFrom?: string;
    dateTo?: string;
  }
): Promise<SmartSearchResponse> {
  const headers = await getAuthHeaders();
  const payloadMemories = memories.map((m) => ({
    id: m.id,
    title: m.title,
    description: m.description,
    memoryDate: m.memoryDate,
    category: m.category,
    location: m.location,
    isFavorite: m.isFavorite,
    aiSummary: m.aiSummary,
    aiMood: m.aiMood,
    keywords: m.keywords,
  }));

  const response = await fetch('/api/ai/search', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      query: queryText,
      memories: payloadMemories,
      scope,
    }),
  });

  const body = (await response.json().catch(() => ({}))) as Partial<SmartSearchResponse> & {
    error?: string;
  };

  if (!response.ok) {
    throw new Error(body.error || 'تعذر إتمام البحث الذكي حاليًا. يرجى المحاولة مرة أخرى.');
  }

  return {
    found: body.found === true && Array.isArray(body.matches) && body.matches.length > 0,
    answer:
      typeof body.answer === 'string' && body.answer.trim().length > 0
        ? body.answer.trim()
        : 'لم يتم العثور على ذكرى محفوظة تطابق سؤالك.',
    matches: Array.isArray(body.matches) ? body.matches : [],
  };
}

export async function requestMemoryRecap(
  memories: MemoryRecord[]
): Promise<MemoryRecapResponse> {
  const headers = await getAuthHeaders();
  const payloadMemories = memories.map((m) => ({
    id: m.id,
    title: m.title,
    description: m.description,
    memoryDate: m.memoryDate,
    category: m.category,
    location: m.location,
    isFavorite: m.isFavorite,
    aiSummary: m.aiSummary,
    aiMood: m.aiMood,
    keywords: m.keywords,
  }));

  const response = await fetch('/api/ai/recap', {
    method: 'POST',
    headers,
    body: JSON.stringify({ memories: payloadMemories }),
  });

  const body = (await response.json().catch(() => ({}))) as Partial<MemoryRecapResponse> & {
    error?: string;
  };

  if (!response.ok) {
    throw new Error(body.error || 'تعذر توليد ملخص الأرشيف حاليًا.');
  }

  return {
    available: body.available === true,
    summary: typeof body.summary === 'string' ? body.summary.trim() : '',
    themes: Array.isArray(body.themes) ? body.themes.filter((t): t is string => typeof t === 'string') : [],
    highlights: Array.isArray(body.highlights) ? body.highlights : [],
  };
}

function mapTimestamp(value: unknown): Date | null {
  if (value instanceof Timestamp) {
    return value.toDate();
  }
  if (typeof value === 'string') {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

function mapApiMemory(data: Record<string, unknown>): MemoryRecord {
  return {
    id: String(data.id ?? ''),
    userId: String(data.userId ?? ''),
    title: String(data.title ?? ''),
    description: String(data.description ?? ''),
    memoryDate: String(data.memoryDate ?? ''),
    category: sanitizeCategory(data.category),
    location: typeof data.location === 'string' ? data.location : '',
    isFavorite: typeof data.isFavorite === 'boolean' ? data.isFavorite : false,
    imageUrl: String(data.imageUrl ?? ''),
    audioUrl: typeof data.audioUrl === 'string' ? data.audioUrl : undefined,
    aiSummary: String(data.aiSummary ?? ''),
    aiMood: typeof data.aiMood === 'string' ? data.aiMood : '',
    keywords: sanitizeKeywords(data.keywords),
    aiStatus: (['pending', 'ready', 'failed', 'skipped'].includes(String(data.aiStatus))
      ? data.aiStatus
      : 'skipped') as AiStatus,
    createdAt: mapTimestamp(data.createdAt),
    updatedAt: mapTimestamp(data.updatedAt),
  };
}

const memoryListeners = new Set<() => Promise<void>>();

async function refreshServerMemoryListeners() {
  await Promise.all(Array.from(memoryListeners).map((fn) => fn()));
}

export function subscribeToUserMemories(
  userId: string,
  onData: (memories: MemoryRecord[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  if (!db) {
    let active = true;
    const loadFromServer = async () => {
      try {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/memories', { headers });
        const body = (await res.json().catch(() => ({}))) as {
          memories?: Array<Record<string, unknown>>;
          error?: string;
        };
        if (!res.ok) {
          throw new Error(body.error || 'تعذر تحميل الذكريات المحفوظة.');
        }
        if (!active) return;
        const records = Array.isArray(body.memories)
          ? body.memories.map(mapApiMemory).filter((m) => m.id)
          : [];
        onData(records);
      } catch (err) {
        if (active) {
          onError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    };

    memoryListeners.add(loadFromServer);
    void loadFromServer();

    return () => {
      active = false;
      memoryListeners.delete(loadFromServer);
    };
  }

  const path = 'memories';
  const q = query(collection(db, path), where('userId', '==', userId));

  return onSnapshot(
    q,
    (snapshot) => {
      const records: MemoryRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          userId: String(data.userId ?? ''),
          title: String(data.title ?? ''),
          description: String(data.description ?? ''),
          memoryDate: String(data.memoryDate ?? ''),
          category: sanitizeCategory(data.category),
          location: typeof data.location === 'string' ? data.location : '',
          isFavorite: typeof data.isFavorite === 'boolean' ? data.isFavorite : false,
          imageUrl: String(data.imageUrl ?? ''),
          audioUrl: typeof data.audioUrl === 'string' ? data.audioUrl : undefined,
          aiSummary: String(data.aiSummary ?? ''),
          aiMood: typeof data.aiMood === 'string' ? data.aiMood : '',
          keywords: sanitizeKeywords(data.keywords),
          aiStatus: (['pending', 'ready', 'failed', 'skipped'].includes(String(data.aiStatus))
            ? data.aiStatus
            : 'skipped') as AiStatus,
          createdAt: mapTimestamp(data.createdAt),
          updatedAt: mapTimestamp(data.updatedAt),
        };
      });

      // Client-side sort by memoryDate descending, then createdAt descending (avoids composite index dependency)
      records.sort((a, b) => {
        const dateCmp = b.memoryDate.localeCompare(a.memoryDate);
        if (dateCmp !== 0) return dateCmp;
        const timeA = a.createdAt?.getTime() ?? 0;
        const timeB = b.createdAt?.getTime() ?? 0;
        return timeB - timeA;
      });

      onData(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createMemoryDocument(input: {
  userId: string;
  title: string;
  description: string;
  memoryDate: string;
  category: MemoryCategory;
  location: string;
  isFavorite: boolean;
  imageUrl: string;
  audioUrl?: string;
  aiStatus: AiStatus;
  aiSummary?: string;
  aiMood?: string;
  keywords?: string[];
}): Promise<string> {
  const validation = validateMemoryFields(input);
  if (!validation.valid) {
    const firstError = Object.values(validation.errors)[0] ?? 'بيانات الذكرى غير صالحة.';
    throw new Error(firstError);
  }

  if (!db) {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/memories', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        title: validation.sanitized.title,
        description: validation.sanitized.description,
        memoryDate: validation.sanitized.memoryDate,
        category: validation.sanitized.category,
        location: validation.sanitized.location,
        isFavorite: validation.sanitized.isFavorite,
        imageUrl: validation.sanitized.imageUrl,
        audioUrl: input.audioUrl || undefined,
        aiSummary: (input.aiSummary ?? '').trim().slice(0, MEMORY_LIMITS.AI_SUMMARY_MAX),
        aiMood: (input.aiMood ?? '').trim().slice(0, MEMORY_LIMITS.AI_MOOD_MAX),
        keywords: sanitizeKeywords(input.keywords ?? []),
        aiStatus: input.aiStatus,
      }),
    });
    const body = (await res.json().catch(() => ({}))) as { id?: string; error?: string };
    if (!res.ok || !body.id) {
      throw new Error(body.error || 'تعذر حفظ الذكرى على الخادم.');
    }
    await refreshServerMemoryListeners();
    return body.id;
  }

  const path = 'memories';
  try {
    const docRef = await addDoc(collection(db, path), {
      userId: input.userId,
      title: validation.sanitized.title,
      description: validation.sanitized.description,
      memoryDate: validation.sanitized.memoryDate,
      category: validation.sanitized.category,
      location: validation.sanitized.location,
      isFavorite: validation.sanitized.isFavorite,
      imageUrl: validation.sanitized.imageUrl,
      audioUrl: input.audioUrl || undefined,
      aiSummary: (input.aiSummary ?? '').trim().slice(0, MEMORY_LIMITS.AI_SUMMARY_MAX),
      aiMood: (input.aiMood ?? '').trim().slice(0, MEMORY_LIMITS.AI_MOOD_MAX),
      keywords: sanitizeKeywords(input.keywords ?? []),
      aiStatus: input.aiStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMemoryAiResult(
  memoryId: string,
  payload: {
    aiSummary: string;
    aiMood: string;
    keywords: string[];
    aiStatus: AiStatus;
    category?: MemoryCategory;
  }
): Promise<void> {
  if (!db) {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/memories/${encodeURIComponent(memoryId)}/ai`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        aiSummary: payload.aiSummary.trim().slice(0, MEMORY_LIMITS.AI_SUMMARY_MAX),
        aiMood: payload.aiMood.trim().slice(0, MEMORY_LIMITS.AI_MOOD_MAX),
        keywords: sanitizeKeywords(payload.keywords),
        aiStatus: payload.aiStatus,
        category: payload.category ? sanitizeCategory(payload.category) : undefined,
      }),
    });
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      throw new Error(body.error || 'تعذر تحديث نتائج التحليل.');
    }
    await refreshServerMemoryListeners();
    return;
  }

  const path = `memories/${memoryId}`;
  const updateBody: Record<string, unknown> = {
    aiSummary: payload.aiSummary.trim().slice(0, MEMORY_LIMITS.AI_SUMMARY_MAX),
    aiMood: payload.aiMood.trim().slice(0, MEMORY_LIMITS.AI_MOOD_MAX),
    keywords: sanitizeKeywords(payload.keywords),
    aiStatus: payload.aiStatus,
    updatedAt: serverTimestamp(),
  };
  if (payload.category) {
    updateBody.category = sanitizeCategory(payload.category);
  }

  try {
    await updateDoc(doc(db, 'memories', memoryId), updateBody);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateMemoryContent(
  memoryId: string,
  input: {
    title: string;
    description: string;
    memoryDate: string;
    category: MemoryCategory;
    location: string;
    isFavorite: boolean;
    imageUrl: string;
    audioUrl?: string;
    aiSummary: string;
    aiMood: string;
    keywords: string[];
    aiStatus: AiStatus;
  }
): Promise<void> {
  const validation = validateMemoryFields(input);
  if (!validation.valid) {
    const firstError = Object.values(validation.errors)[0] ?? 'بيانات الذكرى غير صالحة.';
    throw new Error(firstError);
  }

  if (!db) {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/memories/${encodeURIComponent(memoryId)}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        title: validation.sanitized.title,
        description: validation.sanitized.description,
        memoryDate: validation.sanitized.memoryDate,
        category: validation.sanitized.category,
        location: validation.sanitized.location,
        isFavorite: validation.sanitized.isFavorite,
        imageUrl: validation.sanitized.imageUrl,
        audioUrl: input.audioUrl !== undefined ? input.audioUrl : null,
        aiSummary: input.aiSummary.trim().slice(0, MEMORY_LIMITS.AI_SUMMARY_MAX),
        aiMood: input.aiMood.trim().slice(0, MEMORY_LIMITS.AI_MOOD_MAX),
        keywords: sanitizeKeywords(input.keywords),
        aiStatus: input.aiStatus,
      }),
    });
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      throw new Error(body.error || 'تعذر تحديث الذكرى.');
    }
    await refreshServerMemoryListeners();
    return;
  }

  const path = `memories/${memoryId}`;
  try {
    const updatePayload: Record<string, unknown> = {
      title: validation.sanitized.title,
      description: validation.sanitized.description,
      memoryDate: validation.sanitized.memoryDate,
      category: validation.sanitized.category,
      location: validation.sanitized.location,
      isFavorite: validation.sanitized.isFavorite,
      imageUrl: validation.sanitized.imageUrl,
      aiSummary: input.aiSummary.trim().slice(0, MEMORY_LIMITS.AI_SUMMARY_MAX),
      aiMood: input.aiMood.trim().slice(0, MEMORY_LIMITS.AI_MOOD_MAX),
      keywords: sanitizeKeywords(input.keywords),
      aiStatus: input.aiStatus,
      updatedAt: serverTimestamp(),
    };
    if (input.audioUrl !== undefined) {
      updatePayload.audioUrl = input.audioUrl || null;
    }
    await updateDoc(doc(db, 'memories', memoryId), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleMemoryFavorite(memory: MemoryRecord): Promise<void> {
  if (!db) {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/memories/${encodeURIComponent(memory.id)}/favorite`, {
      method: 'POST',
      headers,
    });
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      throw new Error(body.error || 'تعذر تحديث المفضلة.');
    }
    await refreshServerMemoryListeners();
    return;
  }

  const path = `memories/${memory.id}`;
  try {
    await updateDoc(doc(db, 'memories', memory.id), {
      isFavorite: !memory.isFavorite,
      category: sanitizeCategory(memory.category),
      location: (memory.location ?? '').trim().slice(0, MEMORY_LIMITS.LOCATION_MAX),
      aiMood: (memory.aiMood ?? '').trim().slice(0, MEMORY_LIMITS.AI_MOOD_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMemoryDocument(memory: MemoryRecord): Promise<void> {
  if (!db) {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/memories/${encodeURIComponent(memory.id)}`, {
      method: 'DELETE',
      headers,
    });
    if (!res.ok && res.status !== 204) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || 'تعذر حذف الذكرى.');
    }
    await refreshServerMemoryListeners();
    if (memory.imageUrl) {
      await deleteUploadedImage(memory.imageUrl);
    }
    return;
  }

  const path = `memories/${memory.id}`;
  try {
    await deleteDoc(doc(db, 'memories', memory.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }

  if (memory.imageUrl) {
    await deleteUploadedImage(memory.imageUrl);
  }
}

const LEGACY_SYNTHETIC_TITLES = new Set([
  'رحلة إلى الجبل',
  'ورشة عمل مشروع شراع 2026',
  'قراءة كتاب في المكتبة الهادئة',
  'نزهة مسائية على شاطئ البحر',
]);

export function isLegacySyntheticMemory(memory: MemoryRecord): boolean {
  return !memory.imageUrl && LEGACY_SYNTHETIC_TITLES.has(memory.title.trim());
}

export async function cleanupLegacySampleMemories(
  memories: MemoryRecord[],
  attemptedIds: Set<string>
): Promise<void> {
  const firestore = db;
  if (!firestore) return;
  const toDelete = memories.filter(
    (m) => isLegacySyntheticMemory(m) && !attemptedIds.has(m.id)
  );
  for (const memory of toDelete) {
    attemptedIds.add(memory.id);
    try {
      await deleteDoc(doc(firestore, 'memories', memory.id));
    } catch {
      // Ignore if already deleted or lacking permission
    }
  }
}

