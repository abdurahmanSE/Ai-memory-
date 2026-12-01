import { useState } from 'react';
import { CheckSquare, Square, CheckCircle2, Sparkles, RefreshCw } from 'lucide-react';
import { INITIAL_CHECKLIST } from '../data/examScript';
import type { ChecklistItem } from '../types/examGuide';

export function ExamChecklistView() {
  const [items, setItems] = useState<ChecklistItem[]>(INITIAL_CHECKLIST);

  function handleToggle(id: string) {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item))
    );
  }

  function handleReset() {
    setItems(INITIAL_CHECKLIST.map((i) => ({ ...i, completed: false })));
  }

  const completedCount = items.filter((i) => i.completed).length;
  const progressPercent = Math.round((completedCount / items.length) * 100);

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-l from-teal-600 to-emerald-700 text-white p-6 rounded-2xl shadow-lg space-y-3">
        <div className="flex items-center justify-between">
          <div className="inline-flex p-2.5 bg-white/20 rounded-xl">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/20 hover:bg-white/30 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>إعادة ضبط</span>
          </button>
        </div>

        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-black">قائمة المهام للاستعداد لـ بكرة</h2>
          <p className="text-xs sm:text-sm text-white/90">
            أشر على المهام التي أنجزتها لكي تطمئن بأنك جاهز 100% للاختبار.
          </p>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5 pt-2">
          <div className="flex items-center justify-between text-xs font-bold text-white/95">
            <span>نسبة الاستعداد</span>
            <span>{completedCount} من {items.length} ({progressPercent}%)</span>
          </div>
          <div className="w-full h-2.5 bg-black/20 rounded-full overflow-hidden p-0.5">
            <div
              className="h-full bg-white rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Checklist items */}
      <div className="space-y-2.5">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleToggle(item.id)}
            className={`w-full text-right p-4 rounded-2xl border transition-all flex items-start gap-3.5 cursor-pointer ${
              item.completed
                ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200 shadow-2xs'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 hover:border-indigo-300 shadow-xs'
            }`}
          >
            <div className="shrink-0 mt-0.5">
              {item.completed ? (
                <CheckSquare className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Square className="w-5 h-5 text-slate-400 dark:text-slate-600" />
              )}
            </div>
            <div className="space-y-1 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className={`text-sm font-bold ${item.completed ? 'line-through opacity-80' : ''}`}>
                  {item.title}
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                  {item.category === 'laptop'
                    ? 'اللابتوب'
                    : item.category === 'environment'
                    ? 'البيئة'
                    : item.category === 'rules'
                    ? 'القواعد'
                    : 'استعداد'}
                </span>
              </div>
              <p className={`text-xs leading-relaxed ${item.completed ? 'opacity-70' : 'text-slate-600 dark:text-slate-300'}`}>
                {item.description}
              </p>
            </div>
          </button>
        ))}
      </div>

      {progressPercent === 100 && (
        <div className="bg-gradient-to-l from-emerald-600 to-teal-700 text-white p-5 rounded-2xl text-center space-y-2 shadow-lg">
          <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-200 animate-bounce" />
          <h3 className="text-base font-bold">أنت جاهز تماماً لامتحان بكرة!</h3>
          <p className="text-xs text-emerald-100">
            أكملت جميع خطوات التحضير. خذ قسطاً كافياً من النوم ونراكم غداً في قمة التألق للقبول بالمنحة الروسية.
          </p>
        </div>
      )}
    </div>
  );
}
