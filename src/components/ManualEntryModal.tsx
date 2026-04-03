import { useState } from 'react';
import { format } from 'date-fns';
import { useAppStore } from '../store/useAppStore';
import { DEFAULT_CATEGORIES, TimeEntry } from '../types';
import { checkOverlap } from '../lib/timeUtils';

interface Props {
  onClose: () => void;
}

const toInputValue = (ts: number) => format(new Date(ts), "yyyy-MM-dd'T'HH:mm");

export function ManualEntryModal({ onClose }: Props) {
  const entries = useAppStore(s => s.entries);
  const customCategories = useAppStore(s => s.customCategories);
  const addManualEntry = useAppStore(s => s.addManualEntry);

  const now = Date.now();
  const [category, setCategory] = useState('');
  const [startVal, setStartVal] = useState(toInputValue(now - 3600_000));
  const [endVal, setEndVal] = useState(toInputValue(now));
  const [note, setNote] = useState('');
  const [projectName, setProjectName] = useState('');
  const [overlapWarning, setOverlapWarning] = useState<string | null>(null);
  const [overlapIgnored, setOverlapIgnored] = useState(false);

  const allCategories = [
    ...DEFAULT_CATEGORIES,
    ...customCategories.map(c => ({ id: c.id, label: c.name, emoji: c.emoji }))
  ];

  const usedProjects = [...new Set(
    entries.filter(e => e.category === 'project' && e.projectName).map(e => e.projectName!)
  )];

  const handleSubmit = async () => {
    if (!category) return;
    const startTime = new Date(startVal).getTime();
    const endTime = new Date(endVal).getTime();
    if (isNaN(startTime) || isNaN(endTime) || endTime <= startTime) return;

    if (!overlapIgnored) {
      const conflict = checkOverlap(startTime, endTime, entries);
      if (conflict) {
        setOverlapWarning(
          `This overlaps with "${conflict.category}" (${format(new Date(conflict.startTime), 'HH:mm')} – ${conflict.endTime ? format(new Date(conflict.endTime), 'HH:mm') : 'active'}). Continue anyway?`
        );
        return;
      }
    }

    const extra: Partial<TimeEntry> = {};
    if (category === 'project' && projectName.trim()) extra.projectName = projectName.trim();
    if (note.trim()) extra.note = note.trim();

    await addManualEntry({ category, startTime, endTime, ...extra });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end z-[100]" onClick={onClose}>
      <div
        className="bg-white dark:bg-slate-900 rounded-t-3xl w-full max-w-lg mx-auto px-6 pt-6 pb-8 overflow-y-auto max-h-[80vh]"
        onClick={e => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-slate-300 dark:bg-slate-600 rounded-full mx-auto mb-6" />
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Add Entry</h3>

        {/* Category */}
        <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Category</label>
        <div className="grid grid-cols-3 gap-2 mb-4">
          {allCategories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setCategory(cat.id)}
              className={`flex flex-col items-center p-2 rounded-xl border-2 text-xs transition-all ${
                category === cat.id
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <span className="text-xl">{cat.emoji}</span>
              <span className="text-slate-700 dark:text-slate-300 mt-0.5">{cat.label}</span>
            </button>
          ))}
        </div>

        {category === 'project' && (
          <>
            <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Project Name</label>
            <input
              type="text"
              value={projectName}
              onChange={e => setProjectName(e.target.value)}
              list="manual-project-suggestions"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white mb-4 focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Project name"
            />
            <datalist id="manual-project-suggestions">
              {usedProjects.map(p => <option key={p} value={p} />)}
            </datalist>
          </>
        )}

        {/* Times */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div>
            <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Start</label>
            <input
              type="datetime-local"
              value={startVal}
              onChange={e => { setStartVal(e.target.value); setOverlapWarning(null); setOverlapIgnored(false); }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">End</label>
            <input
              type="datetime-local"
              value={endVal}
              onChange={e => { setEndVal(e.target.value); setOverlapWarning(null); setOverlapIgnored(false); }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>

        {/* Note */}
        <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Note (optional)</label>
        <input
          type="text"
          value={note}
          onChange={e => setNote(e.target.value)}
          placeholder="What did you do?"
          className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white mb-4 focus:outline-none focus:ring-2 focus:ring-primary-500"
        />

        {/* Overlap warning */}
        {overlapWarning && (
          <div className="mb-4 p-3 bg-amber-50 dark:bg-amber-900/30 border border-amber-300 dark:border-amber-600 rounded-xl">
            <p className="text-sm text-amber-800 dark:text-amber-200 mb-2">{overlapWarning}</p>
            <div className="flex gap-2">
              <button
                onClick={() => setOverlapWarning(null)}
                className="flex-1 py-2 rounded-lg border border-amber-400 text-amber-700 dark:text-amber-300 text-sm font-medium"
              >
                Go back
              </button>
              <button
                onClick={() => { setOverlapIgnored(true); setOverlapWarning(null); handleSubmit(); }}
                className="flex-1 py-2 rounded-lg bg-amber-500 text-white text-sm font-medium"
              >
                Add anyway
              </button>
            </div>
          </div>
        )}

        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 rounded-xl border-2 border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-400 font-semibold">
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!category}
            className="flex-1 py-3 rounded-xl bg-primary-600 text-white font-semibold disabled:opacity-40 active:scale-95 transition-all"
          >
            Add Entry
          </button>
        </div>
      </div>
    </div>
  );
}
