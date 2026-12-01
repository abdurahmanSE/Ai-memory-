import type { MemoryRecord } from '../types/memory.ts';

export type ShareMemoriesOutcome =
  | { status: 'shared-native'; count: number; filesCount: number }
  | { status: 'copied-clipboard'; count: number }
  | { status: 'cancelled' };

function getExtensionFromMime(mimeType: string): string {
  const lower = mimeType.toLowerCase();
  if (lower.includes('png')) return 'png';
  if (lower.includes('webp')) return 'webp';
  if (lower.includes('gif')) return 'gif';
  if (lower.includes('heic')) return 'heic';
  return 'jpg';
}

function resolveAbsoluteImageUrl(imageUrl: string): string {
  if (!imageUrl) return '';
  try {
    return new URL(imageUrl, window.location.origin).href;
  } catch {
    return imageUrl;
  }
}

function formatSingleMemoryBlock(
  memory: MemoryRecord,
  index?: number,
  includeImageUrl = false
): string {
  const prefix = typeof index === 'number' ? `${index + 1}. ` : '';
  const metaParts = [memory.memoryDate, memory.category];
  if (memory.location) {
    metaParts.push(memory.location);
  }

  const lines: string[] = [
    `${prefix}${memory.title}`,
    `التفاصيل: ${metaParts.join(' · ')}`,
  ];

  const bodyText = (memory.description || memory.aiSummary || '').trim();
  if (bodyText) {
    lines.push(`الوصف: ${bodyText}`);
  }

  if (includeImageUrl && memory.imageUrl) {
    lines.push(`الصورة: ${resolveAbsoluteImageUrl(memory.imageUrl)}`);
  }

  return lines.join('\n');
}

export function buildMemoriesShareText(
  memories: MemoryRecord[],
  includeImageUrls = false
): string {
  if (memories.length === 1) {
    return formatSingleMemoryBlock(memories[0], undefined, includeImageUrls);
  }

  const header = `ذكريات من AI Memory (${memories.length} ذكريات):`;
  const blocks = memories.map((memory, idx) =>
    formatSingleMemoryBlock(memory, idx, includeImageUrls)
  );
  return `${header}\n\n${blocks.join('\n\n──────────\n\n')}`;
}

async function fetchImageAsFile(
  memory: MemoryRecord,
  index: number
): Promise<File | null> {
  if (!memory.imageUrl) return null;

  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 5000);
    const response = await fetch(memory.imageUrl, { signal: controller.signal });
    window.clearTimeout(timeoutId);

    if (!response.ok) return null;
    const blob = await response.blob();
    if (!blob.size || (blob.type && !blob.type.startsWith('image/'))) {
      return null;
    }

    const mimeType = blob.type || 'image/jpeg';
    const ext = getExtensionFromMime(mimeType);
    const filename = `memory-${index + 1}.${ext}`;
    return new File([blob], filename, { type: mimeType });
  } catch {
    return null;
  }
}

export async function shareSelectedMemories(
  memories: MemoryRecord[]
): Promise<ShareMemoriesOutcome> {
  if (memories.length === 0) {
    throw new Error('اختر ذكرى واحدة على الأقل للمشاركة.');
  }

  const shareTitle =
    memories.length === 1
      ? memories[0].title
      : `${memories.length} ذكريات من AI Memory`;

  const textWithoutUrls = buildMemoriesShareText(memories, false);
  const textWithUrls = buildMemoriesShareText(memories, true);

  const fetchedFiles = (
    await Promise.all(memories.map((memory, idx) => fetchImageAsFile(memory, idx)))
  ).filter((file): file is File => file !== null);

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    // 1. Try native share with all image files + organized descriptions
    if (
      fetchedFiles.length > 0 &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: fetchedFiles })
    ) {
      try {
        await navigator.share({
          title: shareTitle,
          text: textWithoutUrls,
          files: fetchedFiles,
        });
        return {
          status: 'shared-native',
          count: memories.length,
          filesCount: fetchedFiles.length,
        };
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return { status: 'cancelled' };
        }
        // Fall through to text share or clipboard
      }
    }

    // 2. Fallback to native share with organized text + image URLs
    try {
      await navigator.share({
        title: shareTitle,
        text: textWithUrls,
      });
      return {
        status: 'shared-native',
        count: memories.length,
        filesCount: 0,
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { status: 'cancelled' };
      }
      // Fall through to clipboard
    }
  }

  // 3. Clipboard fallback if native share is unavailable or blocked
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(textWithUrls);
    return {
      status: 'copied-clipboard',
      count: memories.length,
    };
  }

  throw new Error('المشاركة غير مدعومة على هذا المتصفح حاليًا.');
}
