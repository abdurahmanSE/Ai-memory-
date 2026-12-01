import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Loader2,
  Search,
  SearchX,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { MEMORY_CATEGORIES, MEMORY_LIMITS } from '../lib/validation.ts';
import { requestSmartSearch } from '../lib/memoriesService.ts';
import type {
  MemoryCategory,
  MemoryRecord,
  SmartSearchResponse,
} from '../types/memory.ts';
import { MemoryCard } from './MemoryCard.tsx';

interface SmartSearchPanelProps {
  memories: MemoryRecord[];
  expandedId: string | null;
  onToggleExpand: (memoryId: string) => void;
  onOpenDetails: (memory: MemoryRecord) => void;
  onToggleFavorite: (memory: MemoryRecord) => void;
}

const DEFAULT_SUGGESTIONS = [
  'ما الذكرى التي حفظتها عن رحلتي إلى الجبل؟',
  'متى اجتمعت مع الفريق لتخطيط المشروع؟',
  'هل لدي ذكرى عن البحر أو الغروب؟',
];

export function SmartSearchPanel({
  memories,
  expandedId,
  onToggleExpand,
  onOpenDetails,
  onToggleFavorite,
}: SmartSearchPanelProps) {
  const [queryText, setQueryText] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [scopeCategory, setScopeCategory] = useState<MemoryCategory | 'الكل'>('الكل');
  const [scopeFavoritesOnly, setScopeFavoritesOnly] = useState(false);
  const [scopeDateFrom, setScopeDateFrom] = useState('');
  const [scopeDateTo, setScopeDateTo] = useState('');

  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SmartSearchResponse | null>(null);
  const [lastQuery, setLastQuery] = useState('');

  const memoriesById = useMemo(
    () => new Map(memories.map((m) => [m.id, m])),
    [memories]
  );

  const hasActiveScope =
    scopeCategory !== 'الكل' || scopeFavoritesOnly || Boolean(scopeDateFrom) || Boolean(scopeDateTo);

  const dynamicSuggestions = useMemo(() => {
    if (memories.length === 0) return DEFAULT_SUGGESTIONS;
    const prompts: string[] = [];
    const firstWithLocation = memories.find((m) => m.location);
    if (firstWithLocation) {
      prompts.push(`ما ذكرياتي في ${firstWithLocation.location}؟`);
    }
    const firstKeyword = memories.find((m) => m.keywords.length > 0)?.keywords[0];
    if (firstKeyword) {
      prompts.push(`اذكر لي الذكريات المتعلقة بـ ${firstKeyword}`);
    }
    if (memories.some((m) => m.isFavorite)) {
      prompts.push('ما أبرز ذكرياتي المفضلة المحفوظة؟');
    }
    for (const fallback of DEFAULT_SUGGESTIONS) {
      if (prompts.length >= 3) break;
      if (!prompts.includes(fallback)) prompts.push(fallback);
    }
    return prompts.slice(0, 3);
  }, [memories]);

  async function runSearch(rawQuery: string) {
    const trimmed = rawQuery.trim();
    if (trimmed.length < MEMORY_LIMITS.QUERY_MIN) {
      setError('يرجى كتابة سؤال واضح لا يقل عن حرفين للبحث في ذكرياتك.');
      setResult(null);
      return;
    }
    if (trimmed.length > MEMORY_LIMITS.QUERY_MAX) {
      setError(`يجب ألا يتجاوز السؤال ${MEMORY_LIMITS.QUERY_MAX} حرفًا.`);
      setResult(null);
      return;
    }

    setSearching(true);
    setError(null);
    setLastQuery(trimmed);

    try {
      const response = await requestSmartSearch(trimmed, memories, {
        category: scopeCategory,
        favoritesOnly: scopeFavoritesOnly,
        dateFrom: scopeDateFrom || undefined,
        dateTo: scopeDateTo || undefined,
      });
      setResult(response);
    } catch (err) {
      setResult(null);
      setError(
        err instanceof Error
          ? err.message
          : 'تعذر إتمام البحث الذكي حاليًا. يرجى المحاولة مرة أخرى.'
      );
    } finally {
      setSearching(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void runSearch(queryText);
  }

  function handleSuggestionClick(question: string) {
    setQueryText(question);
    void runSearch(question);
  }

  function handleClear() {
    setQueryText('');
    setResult(null);
    setError(null);
    setLastQuery('');
  }

  function resetScope() {
    setScopeCategory('الكل');
    setScopeFavoritesOnly(false);
    setScopeDateFrom('');
    setScopeDateTo('');
  }

  return (
    <section aria-labelledby="smart-search-heading" className="space-y-4">
      {/* Compact Search Bar Card */}
      <div className="bg-gradient-to-l from-emerald-100/90 via-teal-50/85 to-cyan-100/80 dark:from-emerald-950/65 dark:via-slate-900 dark:to-teal-950/55 border border-emerald-300/80 dark:border-emerald-800/70 rounded-xl p-4 sm:p-5 space-y-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <h1
            id="smart-search-heading"
            className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100"
          >
            البحث عن صورة أو ذكرى
          </h1>
          <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 font-tabular shrink-0">
            {memories.length} ذكرى
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3" noValidate>
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <label htmlFor="smart-search-input" className="sr-only">
                سؤال البحث عن صورة أو ذكرى
              </label>
              <Search
                className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="smart-search-input"
                type="text"
                value={queryText}
                onChange={(e) => {
                  setQueryText(e.target.value);
                  if (error) setError(null);
                }}
                maxLength={MEMORY_LIMITS.QUERY_MAX}
                placeholder="ابحث عن صورة أو شخص أو مكان..."
                className="w-full h-10 pr-9 pl-8 bg-white dark:bg-slate-800/70 border border-emerald-200 dark:border-slate-700 focus:border-emerald-700 dark:focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-900 rounded-lg text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors"
              />
              {queryText && (
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label="مسح البحث"
                  className="absolute left-1.5 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              aria-label="نطاق البحث"
              className={`h-10 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showFilters || hasActiveScope
                  ? 'border-emerald-700 dark:border-emerald-500 text-emerald-700 dark:text-emerald-400 bg-emerald-50/80 dark:bg-emerald-950/40'
                  : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">نطاق</span>
            </button>

            <button
              type="submit"
              disabled={searching}
              className="h-10 px-4 inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold text-white bg-gradient-to-l from-emerald-700 to-teal-600 hover:from-emerald-800 hover:to-teal-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              {searching ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>بحث...</span>
                </>
              ) : (
                <span>بحث</span>
              )}
            </button>
          </div>

          {showFilters && (
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 items-end">
              <div>
                <label
                  htmlFor="search-scope-category"
                  className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  التصنيف
                </label>
                <select
                  id="search-scope-category"
                  value={scopeCategory}
                  onChange={(e) =>
                    setScopeCategory(e.target.value as MemoryCategory | 'الكل')
                  }
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="الكل">جميع التصنيفات</option>
                  {MEMORY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="search-scope-from"
                  className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  من تاريخ
                </label>
                <input
                  id="search-scope-from"
                  type="date"
                  value={scopeDateFrom}
                  onChange={(e) => setScopeDateFrom(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-tabular text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="search-scope-to"
                  className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  إلى تاريخ
                </label>
                <input
                  id="search-scope-to"
                  type="date"
                  value={scopeDateTo}
                  onChange={(e) => setScopeDateTo(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-tabular text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex items-center justify-between gap-2 h-9">
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={scopeFavoritesOnly}
                    onChange={(e) => setScopeFavoritesOnly(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-emerald-700"
                  />
                  <Star className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  <span>المفضلة</span>
                </label>
                {hasActiveScope && (
                  <button
                    type="button"
                    onClick={resetScope}
                    className="text-xs text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    مسح
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Compact Suggested Questions */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">جرّب:</span>
            {dynamicSuggestions.map((q) => (
              <button
                key={q}
                type="button"
                disabled={searching}
                onClick={() => handleSuggestionClick(q)}
                className="text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 underline-offset-4 hover:underline transition-colors text-right cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>
        </form>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl flex items-start gap-2.5 text-xs sm:text-sm text-red-800 dark:text-red-300"
        >
          <AlertCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
          <p>{error}</p>
        </div>
      )}

      {/* Search Results */}
      {result && !searching && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              نتائج: <span className="text-slate-900 dark:text-slate-100 font-medium">«{lastQuery}»</span>
            </p>
            <button
              type="button"
              onClick={handleClear}
              className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              مسح النتائج
            </button>
          </div>

          {result.found && result.matches.length > 0 ? (
            <div className="space-y-4">
              <div className="p-3.5 bg-gradient-to-l from-emerald-100/85 via-teal-50/80 to-cyan-100/75 dark:from-emerald-950/50 dark:via-teal-950/40 dark:to-slate-900 border border-emerald-300/80 dark:border-emerald-800/60 rounded-xl">
                <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                  الإجابة المستندة إلى ذكرياتك
                </p>
                <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed">
                  {result.answer}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
                {result.matches.map((match) => {
                  const memory = memoriesById.get(match.memoryId);
                  if (!memory) return null;
                  return (
                    <MemoryCard
                      key={memory.id}
                      memory={memory}
                      isExpanded={expandedId === memory.id}
                      onToggleExpand={onToggleExpand}
                      onOpenDetails={onOpenDetails}
                      onToggleFavorite={onToggleFavorite}
                      matchReason={match.reason}
                    />
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="p-5 bg-gradient-to-l from-teal-50/90 via-emerald-50/80 to-cyan-50/80 dark:from-slate-900 dark:via-emerald-950/35 dark:to-slate-900 border border-emerald-200/80 dark:border-emerald-900/60 rounded-xl flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center justify-center shrink-0">
                <SearchX className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1">
                  لا توجد ذكرى محفوظة مطابقة
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {result.answer}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
