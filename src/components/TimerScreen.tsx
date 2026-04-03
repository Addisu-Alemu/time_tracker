import { useAppStore } from '../store/useAppStore';
import { useTimer } from '../hooks/useTimer';
import { CategoryButtons } from './CategoryButtons';
import { SubCategoryModal } from './SubCategoryModal';
import { DEFAULT_CATEGORIES, TimeEntry } from '../types';
import { formatDurationShort } from '../lib/timeUtils';

function getCategoryEmoji(categoryId: string, customCategories: Array<{ id: string; emoji: string }>): string {
  const def = DEFAULT_CATEGORIES.find(c => c.id === categoryId);
  if (def) return def.emoji;
  return customCategories.find(c => c.id === categoryId)?.emoji ?? '📌';
}

function getCategoryLabel(categoryId: string, customCategories: Array<{ id: string; name: string }>): string {
  const def = DEFAULT_CATEGORIES.find(c => c.id === categoryId);
  if (def) return def.label;
  return customCategories.find(c => c.id === categoryId)?.name ?? categoryId;
}

export function TimerScreen() {
  const activeEntry = useAppStore(s => s.activeEntry);
  const entries = useAppStore(s => s.entries);
  const customCategories = useAppStore(s => s.customCategories);
  const showSubCategoryModal = useAppStore(s => s.showSubCategoryModal);
  const stopActivity = useAppStore(s => s.stopActivity);
  const startActivity = useAppStore(s => s.startActivity);

  const { elapsed } = useTimer(activeEntry?.startTime ?? null);

  // Last 3 unique recent activities for quick-repeat
  const recentCategories = [...new Map(
    [...entries]
      .filter(e => e.id !== activeEntry?.id)
      .map(e => [e.category + JSON.stringify(e.entertainmentSub ?? '') + (e.projectName ?? ''), e])
  ).values()].slice(0, 3);

  const handleCategorySelect = async (category: string, extra?: Partial<TimeEntry>) => {
    await startActivity(category, extra);
  };

  const handleQuickRepeat = async (entry: TimeEntry) => {
    await startActivity(entry.category, {
      entertainmentSub: entry.entertainmentSub,
      projectName: entry.projectName
    });
  };

  return (
    <div className="flex flex-col h-full">
      {/* Active Activity Display */}
      <div className={`mx-4 mt-4 rounded-3xl p-5 transition-all ${
        activeEntry
          ? 'bg-gradient-to-br from-primary-600 to-primary-700 shadow-lg shadow-primary-500/20'
          : 'bg-slate-100 dark:bg-slate-800'
      }`}>
        {activeEntry ? (
          <>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">
                  {getCategoryEmoji(activeEntry.category, customCategories)}
                </span>
                <div>
                  <p className="text-white/70 text-xs font-medium uppercase tracking-wide">Now tracking</p>
                  <p className="text-white font-bold text-base">
                    {getCategoryLabel(activeEntry.category, customCategories)}
                  </p>
                  {activeEntry.projectName && (
                    <p className="text-white/80 text-xs">{activeEntry.projectName}</p>
                  )}
                  {activeEntry.entertainmentSub && (
                    <p className="text-white/80 text-xs capitalize">
                      {activeEntry.entertainmentSub.type.replace('_', ' ')}
                      {activeEntry.entertainmentSub.sport ? ` · ${activeEntry.entertainmentSub.sport.replace('_', ' ')}` : ''}
                    </p>
                  )}
                  {activeEntry.note && (
                    <p className="text-white/70 text-xs mt-0.5">{activeEntry.note}</p>
                  )}
                </div>
              </div>
              <div className="text-right">
                <span className="text-white text-3xl font-mono font-bold tabular-nums">{elapsed}</span>
              </div>
            </div>
            <button
              onClick={stopActivity}
              className="w-full py-3 rounded-2xl bg-white/20 hover:bg-white/30 text-white font-bold text-base active:scale-95 transition-all"
            >
              ⏹ Stop
            </button>
          </>
        ) : (
          <div className="text-center py-4">
            <p className="text-4xl mb-2">⏱</p>
            <p className="text-slate-600 dark:text-slate-400 font-medium">No active activity</p>
            <p className="text-slate-400 dark:text-slate-500 text-sm">Tap a category below to start</p>
          </div>
        )}
      </div>

      {/* Quick Repeat */}
      {recentCategories.length > 0 && (
        <div className="px-4 mt-4">
          <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-2">Quick Repeat</p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {recentCategories.map(entry => (
              <button
                key={entry.id}
                onClick={() => handleQuickRepeat(entry)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0 active:scale-95 transition-all"
              >
                <span className="text-lg">{getCategoryEmoji(entry.category, customCategories)}</span>
                <div className="text-left">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {getCategoryLabel(entry.category, customCategories)}
                  </p>
                  {entry.projectName && (
                    <p className="text-[10px] text-slate-400">{entry.projectName}</p>
                  )}
                  <p className="text-[10px] text-slate-400">{formatDurationShort(entry.endTime! - entry.startTime)}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Category Grid */}
      <div className="flex-1 overflow-y-auto mt-2">
        <p className="px-4 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-1">
          Start Activity
        </p>
        <CategoryButtons
          onSelect={handleCategorySelect}
          activeCategory={activeEntry?.category}
        />
      </div>

      {showSubCategoryModal && (
        <SubCategoryModal onStart={handleCategorySelect} />
      )}
    </div>
  );
}
