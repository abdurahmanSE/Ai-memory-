import { useEffect, useMemo, useRef, useState, type MouseEvent, type TouchEvent } from 'react';
import { Check, ChevronDown, ChevronUp, Image as ImageIcon, Star } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { MemoryRecord } from '../types/memory.ts';

interface MemoryTimelineViewProps {
  memories: MemoryRecord[];
  expandedId: string | null;
  onToggleExpand: (memoryId: string) => void;
  onOpenDetails: (memory: MemoryRecord) => void;
  onToggleFavorite: (memory: MemoryRecord) => void;
  selectionMode?: boolean;
  selectedIds?: Set<string>;
  onLongPressSelect?: (memory: MemoryRecord) => void;
  onToggleSelect?: (memory: MemoryRecord) => void;
}

const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

function formatMonthHeading(yyyyMm: string): string {
  const [year, monthStr] = yyyyMm.split('-');
  const monthIdx = Number(monthStr) - 1;
  const monthName = ARABIC_MONTHS[monthIdx] ?? monthStr;
  return `${monthName} ${year}`;
}

function TimelineThumb({ title, imageUrl }: { title: string; imageUrl: string }) {
  const [broken, setBroken] = useState(false);

  if (broken) {
    return (
      <div className="w-12 h-12 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 shrink-0">
        <ImageIcon className="w-4 h-4" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={`صورة ذكرى: ${title}`}
      referrerPolicy="no-referrer"
      onError={() => setBroken(true)}
      className="w-12 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
    />
  );
}

export function MemoryTimelineView({
  memories,
  expandedId,
  onToggleExpand,
  onOpenDetails,
  onToggleFavorite,
  selectionMode = false,
  selectedIds,
  onLongPressSelect,
  onToggleSelect,
}: MemoryTimelineViewProps) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const justLongPressedRef = useRef(false);

  function clearLongPressTimer() {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }

  useEffect(() => {
    return () => clearLongPressTimer();
  }, []);

  function startLongPressTimer(memory: MemoryRecord) {
    clearLongPressTimer();
    justLongPressedRef.current = false;

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      justLongPressedRef.current = true;
      window.setTimeout(() => {
        justLongPressedRef.current = false;
      }, 400);
      onLongPressSelect?.(memory);
    }, 500);
  }

  function handleTouchStart(e: TouchEvent<HTMLElement>, memory: MemoryRecord) {
    if (selectionMode || !onLongPressSelect) return;
    const touch = e.touches[0];
    if (touch) {
      touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    }
    startLongPressTimer(memory);
  }

  function handleTouchMove(e: TouchEvent<HTMLElement>) {
    if (!touchStartRef.current) return;
    const touch = e.touches[0];
    if (!touch) return;
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    if (Math.hypot(dx, dy) > 10) {
      clearLongPressTimer();
      touchStartRef.current = null;
    }
  }

  function handleTouchEnd() {
    clearLongPressTimer();
    touchStartRef.current = null;
  }

  function handleMouseDown(e: MouseEvent<HTMLElement>, memory: MemoryRecord) {
    if (e.button !== 0 || selectionMode || !onLongPressSelect) return;
    startLongPressTimer(memory);
  }

  function handleClickCapture(e: MouseEvent<HTMLElement>, memory: MemoryRecord) {
    if (justLongPressedRef.current) {
      justLongPressedRef.current = false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    if (selectionMode && onToggleSelect) {
      e.preventDefault();
      e.stopPropagation();
      onToggleSelect(memory);
    }
  }

  const grouped = useMemo(() => {
    const groups = new Map<string, MemoryRecord[]>();
    for (const memory of memories) {
      const monthKey = memory.memoryDate.slice(0, 7) || 'غير مؤرخ';
      const list = groups.get(monthKey);
      if (list) {
        list.push(memory);
      } else {
        groups.set(monthKey, [memory]);
      }
    }
    return Array.from(groups.entries());
  }, [memories]);

  return (
    <div className="space-y-6">
      {grouped.map(([monthKey, items]) => (
        <section key={monthKey} className="space-y-3">
          <div className="flex items-baseline justify-between gap-4 pb-1.5 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              {monthKey === 'غير مؤرخ' ? monthKey : formatMonthHeading(monthKey)}
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-tabular">
              {items.length} ذكرى
            </span>
          </div>

          <div className="relative pr-5 border-r border-slate-200 dark:border-slate-800 space-y-3">
            {items.map((memory) => {
              const isExpanded = expandedId === memory.id;
              const isSelected = Boolean(selectedIds?.has(memory.id));
              return (
                <article
                  key={memory.id}
                  onContextMenu={(e) => {
                    if (!onLongPressSelect) return;
                    e.preventDefault();
                    clearLongPressTimer();
                    if (!selectionMode && !justLongPressedRef.current) {
                      onLongPressSelect(memory);
                    }
                  }}
                  onTouchStart={(e) => handleTouchStart(e, memory)}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                  onTouchCancel={handleTouchEnd}
                  onMouseDown={(e) => handleMouseDown(e, memory)}
                  onMouseUp={clearLongPressTimer}
                  onMouseLeave={clearLongPressTimer}
                  onClickCapture={(e) => handleClickCapture(e, memory)}
                  aria-selected={selectionMode ? isSelected : undefined}
                  className={`relative bg-gradient-to-br from-sky-50/95 via-blue-50/85 to-indigo-100/75 dark:from-slate-900 dark:via-blue-950/45 dark:to-indigo-950/45 border rounded-xl transition-all overflow-hidden ${
                    onLongPressSelect ? 'select-none' : ''
                  } ${
                    selectionMode ? 'cursor-pointer' : ''
                  } ${
                    selectionMode && isSelected
                      ? 'border-blue-600 dark:border-blue-400 ring-2 ring-blue-500/30 dark:ring-blue-400/25'
                      : isExpanded
                      ? 'border-blue-600 dark:border-blue-500'
                      : 'border-blue-200/80 dark:border-blue-900/60 hover:border-indigo-300 dark:hover:border-indigo-700'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-full bg-blue-700 dark:bg-blue-500 ring-4 ring-slate-50 dark:ring-slate-950 absolute -right-[25px] top-5"
                  />

                  <div className="p-3.5 flex items-start justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => onToggleExpand(memory.id)}
                      aria-expanded={selectionMode ? undefined : isExpanded}
                      className="flex items-start gap-3 flex-1 min-w-0 text-right cursor-pointer"
                    >
                      {memory.imageUrl && (
                        <TimelineThumb title={memory.title} imageUrl={memory.imageUrl} />
                      )}
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          <time
                            dateTime={memory.memoryDate}
                            className="font-tabular font-medium text-slate-700 dark:text-slate-300"
                          >
                            {memory.memoryDate}
                          </time>
                          <span aria-hidden="true">·</span>
                          <span>{memory.category}</span>
                          {memory.location && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate max-w-[110px]">{memory.location}</span>
                            </>
                          )}
                        </div>

                        <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 leading-snug line-clamp-1">
                          {memory.title}
                        </h4>
                      </div>
                    </button>

                    <div className="flex items-center gap-0.5 shrink-0">
                      {selectionMode ? (
                        <span
                          aria-hidden="true"
                          className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                            isSelected
                              ? 'bg-blue-600 border-blue-600 text-white dark:bg-blue-500 dark:border-blue-500'
                              : 'bg-white/90 dark:bg-slate-900/90 border-slate-300 dark:border-slate-600 text-transparent'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" strokeWidth={2.75} />
                        </span>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(memory)}
                            aria-label={memory.isFavorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
                            aria-pressed={memory.isFavorite}
                            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                              memory.isFavorite
                                ? 'text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                                : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            <Star
                              className={`w-4 h-4 ${memory.isFavorite ? 'fill-current' : ''}`}
                              aria-hidden="true"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleExpand(memory.id)}
                            aria-label={isExpanded ? 'إخفاء الوصف' : 'عرض الوصف'}
                            aria-expanded={isExpanded}
                            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="w-4 h-4" aria-hidden="true" />
                            )}
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        key="timeline-description"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="px-3.5 pb-3.5 pt-3 border-t border-blue-200/70 dark:border-blue-900/50 bg-gradient-to-br from-blue-100/70 via-indigo-50/85 to-violet-100/65 dark:from-slate-800/85 dark:via-indigo-950/45 dark:to-slate-900 space-y-2.5">
                          {memory.description ? (
                            <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                              {memory.description}
                            </p>
                          ) : (
                            !memory.aiSummary && (
                              <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                                صورة محفوظة دون وصف مكتوب.
                              </p>
                            )
                          )}

                          {memory.aiStatus === 'ready' && memory.aiSummary && (
                            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed pt-1 border-t border-indigo-200/70 dark:border-slate-700/70">
                              <span className="font-semibold text-indigo-800 dark:text-indigo-300">
                                ملخص الذكاء:{' '}
                              </span>
                              {memory.aiSummary}
                            </p>
                          )}

                          {(memory.aiMood || memory.keywords.length > 0) && (
                            <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                              {memory.aiMood && <span>الطابع: {memory.aiMood}</span>}
                              {memory.aiMood && memory.keywords.length > 0 && (
                                <span aria-hidden="true"> · </span>
                              )}
                              {memory.keywords.length > 0 && (
                                <span>{memory.keywords.join(' · ')}</span>
                              )}
                            </p>
                          )}

                          <div className="pt-1 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenDetails(memory)}
                              className="px-3 py-1.5 text-xs font-semibold text-white bg-gradient-to-l from-blue-700 to-indigo-600 hover:from-blue-800 hover:to-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              التفاصيل الكاملة
                            </button>

                            <button
                              type="button"
                              onClick={() => onToggleExpand(memory.id)}
                              className="px-2.5 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              إخفاء
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
