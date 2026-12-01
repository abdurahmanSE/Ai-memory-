import type {
  MemoryCategory,
  MemoryValidationErrors,
  ThemePreference,
} from '../types/memory.ts';

export const MEMORY_CATEGORIES: readonly MemoryCategory[] = [
  'شخصي',
  'سفر',
  'عمل',
  'عائلة',
  'دراسة',
  'أخرى',
] as const;

export const THEME_PREFERENCES: readonly ThemePreference[] = [
  'light',
  'dark',
  'system',
] as const;

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const MEMORY_LIMITS = {
  TITLE_MIN: 2,
  TITLE_MAX: 120,
  DESCRIPTION_MIN: 5,
  DESCRIPTION_MAX: 2000,
  LOCATION_MAX: 80,
  AI_SUMMARY_MAX: 500,
  AI_MOOD_MAX: 40,
  KEYWORDS_MAX_COUNT: 10,
  KEYWORD_MAX_LEN: 60,
  IMAGE_URL_MAX: 512,
  IMAGE_MAX_BYTES: 5 * 1024 * 1024, // 5 MB
  QUERY_MIN: 2,
  QUERY_MAX: 300,
  BIO_MAX: 200,
  DISPLAY_NAME_MAX: 120,
} as const;

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const DATE_PATTERN = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export const IMAGE_URL_PATTERN = /^(|\/api\/uploads\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp))$/;

export function sanitizeCategory(raw: unknown): MemoryCategory {
  if (typeof raw === 'string') {
    const trimmed = raw.trim() as MemoryCategory;
    if (MEMORY_CATEGORIES.includes(trimmed)) {
      return trimmed;
    }
  }
  return 'شخصي';
}

export function sanitizeThemePreference(raw: unknown): ThemePreference {
  if (typeof raw === 'string') {
    const trimmed = raw.trim() as ThemePreference;
    if (THEME_PREFERENCES.includes(trimmed)) {
      return trimmed;
    }
  }
  return 'light';
}

export function isValidCalendarDate(dateStr: string): boolean {
  if (!DATE_PATTERN.test(dateStr)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (year < 1900 || year > 2100) {
    return false;
  }
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function validateMemoryFields(input: {
  title: string;
  description: string;
  memoryDate: string;
  category?: string;
  location?: string;
  isFavorite?: boolean;
  imageUrl?: string;
  hasImage?: boolean;
}): {
  valid: boolean;
  errors: MemoryValidationErrors;
  sanitized: {
    title: string;
    description: string;
    memoryDate: string;
    category: MemoryCategory;
    location: string;
    isFavorite: boolean;
    imageUrl: string;
  };
} {
  const title = input.title.trim();
  const description = input.description.trim();
  const memoryDate = input.memoryDate.trim();
  const rawCategory = (input.category ?? 'شخصي').trim();
  const category = sanitizeCategory(rawCategory);
  const location = (input.location ?? '').trim();
  const isFavorite = Boolean(input.isFavorite);
  const imageUrl = (input.imageUrl ?? '').trim();
  const hasAttachedImage = Boolean(imageUrl || input.hasImage);

  const errors: MemoryValidationErrors = {};

  if (!title) {
    errors.title = 'حقل العنوان مطلوب ولا يمكن تركه فارغًا.';
  } else if (title.length < MEMORY_LIMITS.TITLE_MIN) {
    errors.title = `يجب ألا يقل العنوان عن حرفين (${MEMORY_LIMITS.TITLE_MIN} أحرف على الأقل).`;
  } else if (title.length > MEMORY_LIMITS.TITLE_MAX) {
    errors.title = `يجب ألا يتجاوز العنوان ${MEMORY_LIMITS.TITLE_MAX} حرفًا.`;
  }

  if (!hasAttachedImage) {
    if (!description) {
      errors.description = 'حقل الوصف مطلوب ولا يمكن تركه فارغًا.';
    } else if (description.length < MEMORY_LIMITS.DESCRIPTION_MIN) {
      errors.description = `الوصف قصير جدًا؛ يرجى كتابة ${MEMORY_LIMITS.DESCRIPTION_MIN} أحرف على الأقل لتوضيح سياق الذكرى.`;
    }
  }
  if (description.length > MEMORY_LIMITS.DESCRIPTION_MAX) {
    errors.description = `يجب ألا يتجاوز الوصف ${MEMORY_LIMITS.DESCRIPTION_MAX} حرفًا.`;
  }

  if (!memoryDate) {
    errors.memoryDate = 'حقل التاريخ مطلوب.';
  } else if (!isValidCalendarDate(memoryDate)) {
    errors.memoryDate = 'يرجى إدخال تاريخ صحيح بصيغة YYYY-MM-DD (بين 1900 و 2100).';
  }

  if (input.category !== undefined && !MEMORY_CATEGORIES.includes(rawCategory as MemoryCategory)) {
    errors.category = 'التصنيف المختار غير صالح.';
  }

  if (location.length > MEMORY_LIMITS.LOCATION_MAX) {
    errors.location = `يجب ألا يتجاوز اسم المكان ${MEMORY_LIMITS.LOCATION_MAX} حرفًا.`;
  }

  if (imageUrl && (!IMAGE_URL_PATTERN.test(imageUrl) || imageUrl.length > MEMORY_LIMITS.IMAGE_URL_MAX)) {
    errors.image = 'رابط الصورة غير صالح.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      title,
      description,
      memoryDate,
      category,
      location,
      isFavorite,
      imageUrl,
    },
  };
}

export function validateImageFile(file: File): string | null {
  const normalizedType = file.type === 'image/jpg' ? 'image/jpeg' : file.type;
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(normalizedType as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
    return 'نوع الملف غير مدعوم. يُسمح فقط بصور JPEG أو PNG أو WebP.';
  }
  if (file.size <= 0) {
    return 'ملف الصورة فارغ.';
  }
  if (file.size > MEMORY_LIMITS.IMAGE_MAX_BYTES) {
    return 'حجم الصورة يتجاوز الحد المسموح به (5 ميجابايت).';
  }
  return null;
}

export function sanitizeKeywords(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const seen = new Set<string>();
  const cleaned: string[] = [];

  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, MEMORY_LIMITS.KEYWORD_MAX_LEN);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(trimmed);
    if (cleaned.length >= MEMORY_LIMITS.KEYWORDS_MAX_COUNT) break;
  }

  return cleaned;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatFileSizeArabic(bytes: number): string {
  if (bytes < 1024) return `${bytes} بايت`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} كيلوبايت`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} ميجابايت`;
}

