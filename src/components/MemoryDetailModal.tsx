import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  Loader2,
  Pencil,
  RefreshCw,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { MemoryRecord } from '../types/memory.ts';
import { VoicePlayer } from './VoicePlayer.tsx';

interface MemoryDetailModalProps {
  memory: MemoryRecord | null;
  retryingAi: boolean;
  onClose: () => void;
  onEdit: (memory: MemoryRecord) => void;
  onDelete: (memory: MemoryRecord) => Promise<void>;
  onRetryAi: (memory: MemoryRecord) => Promise<void>;
  onToggleFavorite: (memory: MemoryRecord) => Promise<void>;
}

export function MemoryDetailModal({
  memory,
  retryingAi,
  onClose,
  onEdit,
  onDelete,
  onRetryAi,
  onToggleFavorite,
}: MemoryDetailModalProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [imageBroken, setImageBroken] = useState(false);

  useEffect(() => {
    setConfirmingDelete(false);
    setDeleting(false);
    setImageBroken(false);
  }, [memory?.id]);

  useEffect(() => {
    if (!memory) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !deleting) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [memory, deleting, onClose]);

  async function handleConfirmDelete() {
    if (!memory) return;
    setDeleting(true);
    try {
      await onDelete(memory);
      onClose();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <AnimatePresence>
      {memory && (
        <motion.div
          key={memory.id}
          role="dialog"
          aria-modal="true"
          aria-labelledby="memory-detail-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-slate-950/75 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-gradient-to-br from-blue-50/95 via-indigo-50/85 to-purple-50/85 dark:from-slate-900 dark:via-indigo-950/45 dark:to-slate-900 border border-indigo-200/80 dark:border-indigo-900/60 rounded-2xl shadow-lg"
          >
        <div className="sticky top-0 z-10 bg-gradient-to-l from-blue-100/90 via-indigo-50/90 to-purple-100/85 dark:from-blue-950/60 dark:via-slate-900 dark:to-indigo-950/60 border-b border-indigo-200/80 dark:border-indigo-900/60 px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <time
              dateTime={memory.memoryDate}
              className="font-tabular text-slate-800 dark:text-slate-200 font-medium"
            >
              {memory.memoryDate}
            </time>
            <span aria-hidden="true">·</span>
            <span className="text-slate-700 dark:text-slate-300">{memory.category}</span>
            {memory.location && (
              <>
                <span aria-hidden="true">·</span>
                <span>{memory.location}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void onToggleFavorite(memory)}
              aria-label={memory.isFavorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
              aria-pressed={memory.isFavorite}
              className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                memory.isFavorite
                  ? 'text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Star
                className={`w-4 h-4 ${memory.isFavorite ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              disabled={deleting}
              onClick={onClose}
              aria-label="إغلاق تفاصيل الذكرى"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {memory.imageUrl && (
            <div className="w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800">
              {imageBroken ? (
                <div className="aspect-[16/9] flex flex-col items-center justify-center gap-2 text-slate-400 bg-slate-50 dark:bg-slate-800">
                  <ImageIcon className="w-8 h-8" aria-hidden="true" />
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    تعذر عرض الصورة المرفقة
                  </span>
                </div>
              ) : (
                <img
                  src={memory.imageUrl}
                  alt={`صورة مرفقة لذكرى: ${memory.title}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImageBroken(true)}
                  className="w-full max-h-80 object-cover"
                />
              )}
            </div>
          )}

          <div>
            <h2
              id="memory-detail-title"
              className="text-2xl font-bold text-slate-900 dark:text-slate-100 leading-snug mb-3"
            >
              {memory.title}
            </h2>
            {memory.description && (
              <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                {memory.description}
              </p>
            )}
            {memory.audioUrl && (
              <div className="mt-4">
                <VoicePlayer audioUrl={memory.audioUrl} />
              </div>
            )}
          </div>

          {/* AI Organization Summary Section */}
          <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {memory.aiStatus === 'ready' && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                )}
                {memory.aiStatus === 'pending' && (
                  <Clock className="w-4 h-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                )}
                {memory.aiStatus === 'failed' && (
                  <AlertCircle className="w-4 h-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                )}
                <span>التنظيم بالذكاء الاصطناعي</span>
              </div>

              {(memory.aiStatus === 'failed' || memory.aiStatus === 'skipped' || memory.aiStatus === 'ready') && (
                <button
                  type="button"
                  disabled={retryingAi}
                  onClick={() => void onRetryAi(memory)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {retryingAi ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {retryingAi
                      ? 'جاري التحليل...'
                      : memory.aiStatus === 'ready'
                      ? 'تحديث التحليل'
                      : 'تنظيم بالذكاء الاصطناعي'}
                  </span>
                </button>
              )}
            </div>

            {memory.aiStatus === 'ready' && memory.aiSummary ? (
              <div className="space-y-2.5 text-sm">
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">الملخص: </span>
                  {memory.aiSummary}
                </p>
                {memory.aiMood && (
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">الطابع العام: </span>
                    {memory.aiMood}
                  </p>
                )}
                {memory.keywords.length > 0 && (
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      الكلمات المفتاحية:{' '}
                    </span>
                    {memory.keywords.join(' · ')}
                  </p>
                )}
              </div>
            ) : memory.aiStatus === 'pending' ? (
              <p className="text-sm text-slate-600 dark:text-slate-300">
                جاري إنشاء الملخص واستخراج الكلمات المفتاحية عبر الخادم...
              </p>
            ) : memory.aiStatus === 'failed' ? (
              <p className="text-sm text-amber-800 dark:text-amber-300">
                لم يكتمل التحليل بالذكاء الاصطناعي لهذه الذكرى ولم تُحفظ نتيجة غير صالحة. ذكراك
                محفوظة بأمان ويمكنك إعادة المحاولة في أي وقت.
              </p>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                حُفظت هذه الذكرى دون تلخيص آلي. يمكنك تشغيل التنظيم بالذكاء الاصطناعي في أي وقت.
              </p>
            )}
          </div>

          {/* Actions & inline delete confirmation */}
          <div className="pt-5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            {confirmingDelete ? (
              <div className="w-full flex flex-wrap items-center justify-between gap-3 p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl">
                <span className="text-sm font-medium text-red-900 dark:text-red-200">
                  هل تريد حذف هذه الذكرى نهائيًا؟
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => setConfirmingDelete(false)}
                    className="px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => void handleConfirmDelete()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 disabled:opacity-60 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {deleting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{deleting ? 'جاري الحذف...' : 'تأكيد الحذف'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>حذف الذكرى</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEdit(memory);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Pencil className="w-4 h-4" aria-hidden="true" />
                  <span>تعديل الذكرى</span>
                </button>
              </>
            )}
            </div>
          </div>
        </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
