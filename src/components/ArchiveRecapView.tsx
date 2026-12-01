import { useMemo, useState } from 'react';
import { AlertCircle, BookOpenText, Loader2, Sparkles } from 'lucide-react';
import { requestMemoryRecap } from '../lib/memoriesService.ts';
import type { MemoryRecapResponse, MemoryRecord } from '../types/memory.ts';
import { MemoryCard } from './MemoryCard.tsx';

interface ArchiveRecapViewProps {
  memories: MemoryRecord[];
  expandedId: string | null;
  onToggleExpand: (memoryId: string) => void;
  onOpenDetails: (memory: MemoryRecord) => void;
  onToggleFavorite: (memory: MemoryRecord) => void;
}

export function ArchiveRecapView({
  memories,
  expandedId,
  onToggleExpand,
  onOpenDetails,
  onToggleFavorite,
}: ArchiveRecapViewProps) {
  const [recapLoading, setRecapLoading] = useState(false);
  const [recapError, setRecapError] = useState<string | null>(null);
  const [recap, setRecap] = useState<MemoryRecapResponse | null>(null);

  const memoriesById = useMemo(
    () => new Map(memories.map((m) => [m.id, m])),
    [memories]
  );

  const quickStats = useMemo(() => {
    const withImages = memories.filter((m) => Boolean(m.imageUrl)).length;
    const categoryCounts = new Map<string, number>();
    for (const m of memories) {
      categoryCounts.set(m.category, (categoryCounts.get(m.category) ?? 0) + 1);
    }
    let topCategory = '—';
    let maxCount = 0;
    for (const [cat, count] of categoryCounts.entries()) {
      if (count > maxCount) {
        maxCount = count;
        topCategory = cat;
      }
    }
    return {
      total: memories.length,
      withImages,
      topCategory,
    };
  }, [memories]);

  async function handleGenerateRecap() {
    if (memories.length === 0) {
      setRecapError('أضف صورة أو ذكرى واحدة على الأقل أولًا ليتمكن التحليل من قراءة أرشيفك.');
      return;
    }
    setRecapLoading(true);
    setRecapError(null);
    try {
      const data = await requestMemoryRecap(memories);
      setRecap(data);
    } catch (err) {
      setRecapError(
        err instanceof Error ? err.message : 'تعذر تحليل الأرشيف حاليًا. يرجى المحاولة لاحقًا.'
      );
    } finally {
      setRecapLoading(false);
    }
  }

  return (
    <section aria-labelledby="recap-heading" className="space-y-4">
      <div className="bg-gradient-to-l from-amber-100/90 via-orange-50/85 to-rose-100/75 dark:from-amber-950/60 dark:via-slate-900 dark:to-orange-950/45 border border-amber-300/80 dark:border-amber-800/70 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <BookOpenText className="w-4 h-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
              <h1 id="recap-heading" className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                تحليل الأرشيف الشخصي
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              يقرأ جميع صورك وذكرياتك المحفوظة معًا بالذكاء الاصطناعي ليستخلص أهم الموضوعات والأماكن
              المتكررة وأبرز اللحظات في أرشيفك.
            </p>
          </div>

          <button
            type="button"
            disabled={recapLoading}
            onClick={() => void handleGenerateRecap()}
            className="h-10 px-4 inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold text-white bg-gradient-to-l from-amber-700 to-orange-600 hover:from-amber-800 hover:to-orange-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            {recapLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>جاري التحليل...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>{recap ? 'تحديث التحليل' : 'بدء التحليل بالذكاء'}</span>
              </>
            )}
          </button>
        </div>

        {/* Immediate Live Archive Breakdown */}
        <div className="grid grid-cols-3 gap-2 pt-3 border-t border-amber-200/60 dark:border-amber-900/40 text-center">
          <div>
            <p className="text-base font-bold font-tabular text-amber-700 dark:text-amber-400">
              {quickStats.total}
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">إجمالي الذكريات</p>
          </div>
          <div>
            <p className="text-base font-bold font-tabular text-orange-700 dark:text-orange-400">
              {quickStats.withImages}
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">صور محفوظة</p>
          </div>
          <div>
            <p className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
              {quickStats.topCategory}
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">أكثر تصنيف</p>
          </div>
        </div>
      </div>

      {recapError && (
        <div
          role="alert"
          className="p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl flex items-start gap-2.5 text-xs sm:text-sm text-red-800 dark:text-red-300"
        >
          <AlertCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
          <p>{recapError}</p>
        </div>
      )}

      {recap && !recapLoading && (
        <div className="space-y-4">
          <div className="p-4 sm:p-5 bg-gradient-to-l from-amber-100/85 via-orange-50/80 to-rose-100/65 dark:from-amber-950/45 dark:via-orange-950/35 dark:to-slate-900 border border-amber-300/80 dark:border-amber-800/60 rounded-xl space-y-2.5">
            <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
              ملخص التحليل
            </p>
            <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed">
              {recap.summary}
            </p>
            {recap.themes.length > 0 && (
              <p className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="font-medium text-slate-700 dark:text-slate-300">المحاور: </span>
                <span>{recap.themes.join(' · ')}</span>
              </p>
            )}
          </div>

          {recap.available && recap.highlights.length > 0 && (
            <div className="space-y-2.5">
              <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 px-1">
                أبرز الذكريات المختارة
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 items-start">
                {recap.highlights.map((item) => {
                  const memory = memoriesById.get(item.memoryId);
                  if (!memory) return null;
                  return (
                    <MemoryCard
                      key={memory.id}
                      memory={memory}
                      isExpanded={expandedId === memory.id}
                      onToggleExpand={onToggleExpand}
                      onOpenDetails={onOpenDetails}
                      onToggleFavorite={onToggleFavorite}
                      matchReason={item.note}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
