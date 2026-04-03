import { useAppStore } from '../store/useAppStore';
import { EntryItem } from './EntryItem';
import { ManualEntryModal } from './ManualEntryModal';
import { EditEntryModal } from './EditEntryModal';
import { groupEntriesByDate } from '../lib/timeUtils';

export function EntriesScreen() {
  const entries = useAppStore(s => s.entries);
  const showManualEntry = useAppStore(s => s.showManualEntry);
  const setShowManualEntry = useAppStore(s => s.setShowManualEntry);
  const showEditEntry = useAppStore(s => s.showEditEntry);
  const setShowEditEntry = useAppStore(s => s.setShowEditEntry);

  const grouped = groupEntriesByDate(entries);

  return (
    <div className="flex flex-col h-full relative">
      <div className="flex items-center justify-between px-4 py-3">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Entries</h2>
        <button
          onClick={() => setShowManualEntry(true)}
          className="w-9 h-9 rounded-full bg-primary-600 text-white flex items-center justify-center text-xl font-bold shadow-lg shadow-primary-500/30 active:scale-90 transition-all"
        >
          +
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-4">
        {grouped.size === 0 && (
          <div className="text-center py-16">
            <p className="text-4xl mb-3">📋</p>
            <p className="text-slate-500 dark:text-slate-400 font-medium">No entries yet</p>
            <p className="text-slate-400 dark:text-slate-500 text-sm">Start tracking or add a manual entry</p>
          </div>
        )}

        {[...grouped.entries()].map(([dateLabel, dayEntries]) => (
          <div key={dateLabel}>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide">
                {dateLabel}
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500">
                {dayEntries.length} {dayEntries.length === 1 ? 'entry' : 'entries'}
              </p>
            </div>
            <div className="space-y-2">
              {dayEntries.map(entry => (
                <EntryItem key={entry.id} entry={entry} />
              ))}
            </div>
          </div>
        ))}
      </div>

      {showManualEntry && (
        <ManualEntryModal onClose={() => setShowManualEntry(false)} />
      )}

      {showEditEntry && (
        <EditEntryModal
          entry={showEditEntry}
          onClose={() => setShowEditEntry(null)}
        />
      )}
    </div>
  );
}
