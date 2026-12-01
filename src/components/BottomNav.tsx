import { BookOpenText, ImagePlus, Images, Search, User } from 'lucide-react';
import { motion } from 'motion/react';

export type AppTab = 'memories' | 'search' | 'recap' | 'account';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenAddPhoto: () => void;
}

export function BottomNav({ activeTab, onSelectTab, onOpenAddPhoto }: BottomNavProps) {
  return (
    <nav
      aria-label="التنقل السفلي"
      className="fixed bottom-0 left-0 right-0 z-40 h-14 bg-gradient-to-l from-blue-100/95 via-indigo-50/95 to-emerald-100/90 dark:from-slate-900/95 dark:via-indigo-950/90 dark:to-emerald-950/45 backdrop-blur-md border-t border-indigo-200/80 dark:border-indigo-900/70"
    >
      <div className="max-w-2xl mx-auto h-full grid grid-cols-5 items-center px-1.5 sm:px-3">
        {/* Tab 1: Memories (Blue) */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() => onSelectTab('memories')}
          aria-current={activeTab === 'memories' ? 'page' : undefined}
          className={`relative h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'memories'
              ? 'text-blue-700 dark:text-blue-400 font-semibold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          {activeTab === 'memories' && (
            <motion.span
              layoutId="bottom-nav-active-bar"
              transition={{ type: 'spring', stiffness: 460, damping: 34 }}
              aria-hidden="true"
              className="absolute top-0 w-7 h-0.5 bg-blue-700 dark:bg-blue-400 rounded-full"
            />
          )}
          <Images className="w-[18px] h-[18px]" strokeWidth={activeTab === 'memories' ? 2.2 : 1.8} aria-hidden="true" />
          <span className="text-[10px] leading-none">الذكريات</span>
        </motion.button>

        {/* Tab 2: Photo Search (Emerald) */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() => onSelectTab('search')}
          aria-current={activeTab === 'search' ? 'page' : undefined}
          className={`relative h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'search'
              ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          {activeTab === 'search' && (
            <motion.span
              layoutId="bottom-nav-active-bar"
              transition={{ type: 'spring', stiffness: 460, damping: 34 }}
              aria-hidden="true"
              className="absolute top-0 w-7 h-0.5 bg-emerald-700 dark:bg-emerald-400 rounded-full"
            />
          )}
          <Search className="w-[18px] h-[18px]" strokeWidth={activeTab === 'search' ? 2.2 : 1.8} aria-hidden="true" />
          <span className="text-[10px] leading-none">البحث عن صورة</span>
        </motion.button>

        {/* Tab 3 (CENTER & LARGEST MARK): Add Photo (Vibrant Rose-Orange) */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.92 }}
          onClick={onOpenAddPhoto}
          aria-label="إضافة صورة وذكرى جديدة"
          className="relative h-full min-h-[44px] flex flex-col items-center justify-end pb-1.5 group cursor-pointer"
        >
          <span className="w-12 h-12 -mt-5 rounded-2xl bg-gradient-to-br from-rose-600 to-orange-500 group-hover:from-rose-700 group-hover:to-orange-600 text-white shadow-md ring-4 ring-indigo-50 dark:ring-slate-950 flex items-center justify-center transition-colors">
            <ImagePlus className="w-6 h-6" strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 leading-none mt-1 whitespace-nowrap">
            إضافة صورة
          </span>
        </motion.button>

        {/* Tab 4: Archive Recap (Amber) */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() => onSelectTab('recap')}
          aria-current={activeTab === 'recap' ? 'page' : undefined}
          className={`relative h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'recap'
              ? 'text-amber-700 dark:text-amber-400 font-semibold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          {activeTab === 'recap' && (
            <motion.span
              layoutId="bottom-nav-active-bar"
              transition={{ type: 'spring', stiffness: 460, damping: 34 }}
              aria-hidden="true"
              className="absolute top-0 w-7 h-0.5 bg-amber-700 dark:bg-amber-400 rounded-full"
            />
          )}
          <BookOpenText className="w-[18px] h-[18px]" strokeWidth={activeTab === 'recap' ? 2.2 : 1.8} aria-hidden="true" />
          <span className="text-[10px] leading-none">التحليل</span>
        </motion.button>

        {/* Tab 5: Account (Indigo) */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() => onSelectTab('account')}
          aria-current={activeTab === 'account' ? 'page' : undefined}
          className={`relative h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'account'
              ? 'text-indigo-700 dark:text-indigo-400 font-semibold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          {activeTab === 'account' && (
            <motion.span
              layoutId="bottom-nav-active-bar"
              transition={{ type: 'spring', stiffness: 460, damping: 34 }}
              aria-hidden="true"
              className="absolute top-0 w-7 h-0.5 bg-indigo-700 dark:bg-indigo-400 rounded-full"
            />
          )}
          <User className="w-[18px] h-[18px]" strokeWidth={activeTab === 'account' ? 2.2 : 1.8} aria-hidden="true" />
          <span className="text-[10px] leading-none">حسابي</span>
        </motion.button>
      </div>
    </nav>
  );
}
