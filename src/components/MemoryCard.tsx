import { useEffect, useRef, useState, type MouseEvent, type TouchEvent } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Star,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { MemoryRecord } from '../types/memory.ts';

interface MemoryCardProps {
  memory: MemoryRecord;
  isExpanded: boolean;
  onToggleExpand: (memoryId: string) => void;
  onOpenDetails: (memory: MemoryRecord) => void;
  onToggleFavorite: (memory: MemoryRecord) => void;
  onDelete?: (memory: MemoryRecord) => void;
  selectionMode?: boolean;
  isSelected?: boolean;
  onLongPressSelect?: (memory: MemoryRecord) => void;
  onToggleSelect?: (memory: MemoryRecord) => void;
  matchReason?: string;
}

export function MemoryCard({
  memory,
  isExpanded,
  onToggleExpand,
  onOpenDetails,
  onToggleFavorite,
  onDelete,
  selectionMode = false,
  isSelected = false,
  onLongPressSelect,
  onToggleSelect,
  matchReason,
}: MemoryCardProps) {
  const [imageBroken, setImageBroken] = useState(false);
  const [showDeletePrompt, setShowDeletePrompt] = useState(false);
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

  function startLongPressTimer() {
    clearLongPressTimer();
    justLongPressedRef.current = false;

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      justLongPressedRef.current = true;
      window.setTimeout(() => {
        justLongPressedRef.current = false;
      }, 400);

      if (onLongPressSelect) {
        onLongPressSelect(memory);
      } else if (onDelete) {
        setShowDeletePrompt(true);
      }
    }, 500);
  }

  function handleTouchStart(e: TouchEvent<HTMLElement>) {
    if (selectionMode || (!onLongPressSelect && !onDelete)) return;
    const touch = e.touches[0];
    if (touch) {
      touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    }
    startLongPressTimer();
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

  function handleMouseDown(e: MouseEvent<HTMLElement>) {
    if (e.button !== 0 || selectionMode || (!onLongPressSelect && !onDelete)) return;
    startLongPressTimer();
  }

  function handleClickCapture(e: MouseEvent<HTMLElement>) {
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

  return (
    <article
      onContextMenu={(e) => {
        if (!onLongPressSelect && !onDelete) return;
        e.preventDefault();
        clearLongPressTimer();
        if (onLongPressSelect) {
          if (!selectionMode && !justLongPressedRef.current) {
            onLongPressSelect(memory);
          }
        } else if (onDelete) {
          setShowDeletePrompt(true);
        }
      }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseUp={clearLongPressTimer}
      onMouseLeave={clearLongPressTimer}
      onClickCapture={handleClickCapture}
      aria-selected={selectionMode ? isSelected : undefined}
      className={`relative bg-gradient-to-br from-sky-50/95 via-blue-50/85 to-indigo-100/80 dark:from-slate-900 dark:via-blue-950/50 dark:to-indigo-950/45 border rounded-xl overflow-hidden transition-all flex flex-col ${
        onLongPressSelect ? 'select-none' : ''
      } ${
        selectionMode ? 'cursor-pointer' : ''
      } ${
        selectionMode && isSelected
          ? 'border-blue-600 dark:border-blue-400 ring-2 ring-blue-500/30 dark:ring-blue-400/25'
          : isExpanded
          ? 'col-span-2 sm:col-span-1 border-blue-600 dark:border-blue-500'
          : 'border-blue-200/80 dark:border-blue-900/60 hover:border-indigo-300 dark:hover:border-indigo-700'
      }`}
    >
      {selectionMode && (
        <span
          aria-hidden="true"
          className={`absolute top-2 left-2 z-20 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors shadow-xs ${
            isSelected
              ? 'bg-blue-600 border-blue-600 text-white dark:bg-blue-500 dark:border-blue-500'
              : 'bg-white/90 dark:bg-slate-900/90 border-slate-300 dark:border-slate-600 text-transparent'
          }`}
        >
          <Check className="w-3.5 h-3.5" strokeWidth={2.75} />
        </span>
      )}

      {showDeletePrompt && !selectionMode && (
        <div className="absolute inset-0 z-30 bg-slate-900/90 backdrop-blur-[2px] flex flex-col items-center justify-center p-3 text-center space-y-2.5 text-white">
          <div className="flex items-center gap-1.5 text-rose-400 text-xs font-bold">
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>حذف هذه الذكرى؟</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowDeletePrompt(false);
                if (onDelete) onDelete(memory);
              }}
              className="px-3.5 py-1.5 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-lg cursor-pointer"
            >
              تأكيد الحذف
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowDeletePrompt(false);
              }}
              className="px-3.5 py-1.5 text-xs font-medium bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </div>
      )}
      {/* Compact Thumbnail Trigger */}
      {memory.imageUrl && (
        <button
          type="button"
          onClick={() => onToggleExpand(memory.id)}
          aria-expanded={selectionMode ? undefined : isExpanded}
          className={`w-full bg-slate-100 dark:bg-slate-800 border-b border-slate-100 dark:border-slate-800 overflow-hidden block cursor-pointer ${
            isExpanded ? 'aspect-[16/10] max-h-48' : 'aspect-[4/3] max-h-28 sm:max-h-32'
          }`}
        >
          {imageBroken ? (
            <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-slate-400 dark:text-slate-500 p-2 bg-slate-50 dark:bg-slate-800">
              <ImageIcon className="w-4 h-4" aria-hidden="true" />
              <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-full">
                {memory.title}
              </span>
            </div>
          ) : (
            <img
              src={memory.imageUrl}
              alt={`صورة ذكرى: ${memory.title}`}
              referrerPolicy="no-referrer"
              onError={() => setImageBroken(true)}
              className="w-full h-full object-cover"
            />
          )}
        </button>
      )}

      {/* Compact Title & Metadata Row */}
      <div className="p-2.5 sm:p-3 flex items-start justify-between gap-1.5">
        <button
          type="button"
          onClick={() => onToggleExpand(memory.id)}
          aria-expanded={selectionMode ? undefined : isExpanded}
          className="text-right flex-1 min-w-0 space-y-0.5 cursor-pointer"
        >
          <div className="flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[10px] text-slate-500 dark:text-slate-400">
            <time dateTime={memory.memoryDate} className="font-tabular font-medium text-slate-700 dark:text-slate-300">
              {memory.memoryDate}
            </time>
            <span aria-hidden="true">·</span>
            <span>{memory.category}</span>
            {memory.location && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-[80px]">{memory.location}</span>
              </>
            )}
          </div>

          <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug line-clamp-1">
            {memory.title}
          </h3>

          {matchReason && !isExpanded && (
            <p className="text-[10px] text-blue-700 dark:text-blue-400 line-clamp-1">
              {matchReason}
            </p>
          )}
        </button>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onToggleFavorite(memory)}
            aria-label={memory.isFavorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
            aria-pressed={memory.isFavorite}
            className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
              memory.isFavorite
                ? 'text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${memory.isFavorite ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onToggleExpand(memory.id)}
            aria-label={isExpanded ? 'إخفاء الوصف' : 'عرض الوصف'}
            aria-expanded={selectionMode ? undefined : isExpanded}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {isExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Inline Revealed Description Directly Below Selected Photo/Memory */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            key="inline-description"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="px-3 pb-3 pt-2.5 border-t border-blue-200/70 dark:border-blue-900/50 bg-gradient-to-br from-blue-100/70 via-indigo-50/85 to-violet-100/65 dark:from-slate-800/85 dark:via-indigo-950/45 dark:to-slate-900 space-y-2">
              {matchReason && (
                <p className="text-xs text-blue-700 dark:text-blue-400 font-medium">
                  سبب الصلة: {matchReason}
                </p>
              )}

              {memory.description ? (
                <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                  {memory.description}
                </p>
              ) : !memory.aiSummary ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  صورة محفوظة دون وصف مكتوب.
                </p>
              ) : null}

              {memory.aiStatus === 'ready' && memory.aiSummary && (
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed pt-1 border-t border-indigo-200/70 dark:border-slate-700/70">
                  <span className="font-semibold text-indigo-800 dark:text-indigo-300">ملخص الذكاء: </span>
                  {memory.aiSummary}
                </p>
              )}

              {(memory.aiMood || memory.keywords.length > 0) && (
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                  {memory.aiMood && <span>الطابع: {memory.aiMood}</span>}
                  {memory.aiMood && memory.keywords.length > 0 && <span aria-hidden="true"> · </span>}
                  {memory.keywords.length > 0 && <span>{memory.keywords.join(' · ')}</span>}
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
                  className="px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
}
