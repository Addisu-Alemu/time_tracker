import { useState } from 'react';
import { format } from 'date-fns';
import { useAppStore } from '../store/useAppStore';
import { TimeEntry } from '../types';
import { checkOverlap } from '../lib/timeUtils';

interface Props {
  entry: TimeEntry;
  onClose: () => void;
}

const toInputValue = (ts: number) => format(new Date(ts), "yyyy-MM-dd'T'HH:mm");

export function EditEntryModal({ entry, onClose }: Props) {
  const updateEntry = useAppStore(s => s.updateEntry);
  const removeEntry = useAppStore(s => s.removeEntry);
  const entries = useAppStore(s => s.entries);

  const [startVal, setStartVal] = useState(toInputValue(entry.startTime));
  const [endVal, setEndVal] = useState(entry.endTime ? toInputValue(entry.endTime) : '');
  const [note, setNote] = useState(entry.note ?? '');
  const [projectName, setProjectName] = useState(entry.projectName ?? '');
  const [overlapWarning, setOverlapWarning] = useState<string | null>(null);
  const [overlapIgnored, setOverlapIgnored] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const usedProjects = [...new Set(
    entries.filter(e => e.category === 'project' && e.projectName).map(e => e.projectName!)
  )];

  const handleSave = async () => {
    const startTime = new Date(startVal).getTime();
    const endTime = endVal ? new Date(endVal).getTime() : undefined;
    if (isNaN(startTime)) return;
    if (endTime && endTime <= startTime) return;

    if (!overlapIgnored && endTime) {
      const conflict = checkOverlap(startTime, endTime, entries, entry.id);
      if (conflict) {
        setOverlapWarning(
          `This overlaps with "${conflict.category}" (${format(new Date(conflict.startTime), 'HH:mm')}). Continue anyway?`
        );
        return;
      }
    }

    await updateEntry(entry.id, {
      startTime,
      endTime,
      note: note.trim() || undefined,
      projectName: entry.category === 'project' ? (projectName.trim() || undefined) : entry.projectName
    });
    onClose();
  };

  const handleDelete = async () => {
    await removeEntry(entry.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end z-[100]" onClick={onClose}>
      <div
        className="bg-white dark:bg-slate-900 rounded-t-3xl w-full max-w-lg mx-auto px-6 pt-6 pb-8 overflow-y-auto max-h-[80vh]"
        onClick={e => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-slate-300 dark:bg-slate-600 rounded-full mx-auto mb-6" />
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Edit Entry</h3>

        {entry.category === 'project' && (
          <>
            <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Project Name</label>
            <input
              type="text"
              value={projectName}
              onChange={e => setProjectName(e.target.value)}
              list="edit-project-suggestions"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white mb-4 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
            <datalist id="edit-project-suggestions">
              {usedProjects.map(p => <option key={p} value={p} />)}
            </datalist>
          </>
        )}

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

        <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Note</label>
        <input
          type="text"
          value={note}
          onChange={e => setNote(e.target.value)}
          className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white mb-4 focus:outline-none focus:ring-2 focus:ring-primary-500"
          placeholder="Note (optional)"
        />

        {overlapWarning && (
          <div className="mb-4 p-3 bg-amber-50 dark:bg-amber-900/30 border border-amber-300 dark:border-amber-600 rounded-xl">
            <p className="text-sm text-amber-800 dark:text-amber-200 mb-2">{overlapWarning}</p>
            <div className="flex gap-2">
              <button onClick={() => setOverlapWarning(null)} className="flex-1 py-2 rounded-lg border border-amber-400 text-amber-700 dark:text-amber-300 text-sm">
                Cancel
              </button>
              <button onClick={() => { setOverlapIgnored(true); setOverlapWarning(null); handleSave(); }} className="flex-1 py-2 rounded-lg bg-amber-500 text-white text-sm">
                Save anyway
              </button>
            </div>
          </div>
        )}

        {confirmDelete && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-300 dark:border-red-600 rounded-xl">
            <p className="text-sm text-red-800 dark:text-red-200 mb-2">Delete this entry?</p>
            <div className="flex gap-2">
              <button onClick={() => setConfirmDelete(false)} className="flex-1 py-2 rounded-lg border border-red-400 text-red-700 dark:text-red-300 text-sm">
                Cancel
              </button>
              <button onClick={handleDelete} className="flex-1 py-2 rounded-lg bg-red-500 text-white text-sm">
                Delete
              </button>
            </div>
          </div>
        )}

        <div className="flex gap-3">
          <button onClick={() => setConfirmDelete(true)} className="py-3 px-4 rounded-xl border-2 border-red-300 dark:border-red-700 text-red-500 dark:text-red-400 font-semibold">
            🗑
          </button>
          <button onClick={onClose} className="flex-1 py-3 rounded-xl border-2 border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-400 font-semibold">
            Cancel
          </button>
          <button onClick={handleSave} className="flex-1 py-3 rounded-xl bg-primary-600 text-white font-semibold active:scale-95 transition-all">
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
