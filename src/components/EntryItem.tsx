import { useAppStore } from '../store/useAppStore';
import { TimeEntry, DEFAULT_CATEGORIES } from '../types';
import { formatDurationShort, formatTime, getEntryDurationMs } from '../lib/timeUtils';

interface Props {
  entry: TimeEntry;
}

function getCategoryInfo(categoryId: string, customCategories: Array<{ id: string; name: string; emoji: string }>) {
  const def = DEFAULT_CATEGORIES.find(c => c.id === categoryId);
  if (def) return { label: def.label, emoji: def.emoji };
  const custom = customCategories.find(c => c.id === categoryId);
  if (custom) return { label: custom.name, emoji: custom.emoji };
  return { label: categoryId, emoji: '📌' };
}

function getSubLabel(entry: TimeEntry): string | null {
  if (entry.category === 'project' && entry.projectName) return entry.projectName;
  if (entry.category === 'entertainment' && entry.entertainmentSub) {
    const { type, sport } = entry.entertainmentSub;
    if (sport) return `${type.charAt(0).toUpperCase() + type.slice(1)} ${sport.replace('_', ' ')}`;
    return type.charAt(0).toUpperCase() + type.slice(1).replace('_', ' ');
  }
  return null;
}

export function EntryItem({ entry }: Props) {
  const setShowEditEntry = useAppStore(s => s.setShowEditEntry);
  const customCategories = useAppStore(s => s.customCategories);
  const { label, emoji } = getCategoryInfo(entry.category, customCategories);
  const subLabel = getSubLabel(entry);
  const durationMs = getEntryDurationMs(entry);
  const isActive = !entry.endTime;

  return (
    <button
      onClick={() => setShowEditEntry(entry)}
      className="w-full flex items-center gap-3 p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-left active:scale-[0.98] transition-all"
    >
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 ${
        isActive ? 'bg-green-100 dark:bg-green-900/40' : 'bg-slate-100 dark:bg-slate-700'
      }`}>
        {emoji}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-slate-900 dark:text-white text-sm">{label}</span>
          {isActive && (
            <span className="text-[10px] font-bold uppercase tracking-wide text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/40 px-1.5 py-0.5 rounded-full">
              Active
            </span>
          )}
        </div>
        {subLabel && (
          <p className="text-xs text-primary-600 dark:text-primary-400 font-medium truncate">{subLabel}</p>
        )}
        {entry.note && (
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{entry.note}</p>
        )}
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
          {formatTime(entry.startTime)} – {entry.endTime ? formatTime(entry.endTime) : '…'}
        </p>
      </div>

      <div className="text-right shrink-0">
        <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          {formatDurationShort(durationMs)}
        </span>
      </div>
    </button>
  );
}
