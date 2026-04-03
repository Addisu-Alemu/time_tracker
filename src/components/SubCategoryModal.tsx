import { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import {
  ENTERTAINMENT_SUB_TYPES,
  ENTERTAINMENT_SPORTS,
  EntertainmentSubType,
  EntertainmentSport,
  TimeEntry
} from '../types';

interface Props {
  onStart: (category: string, extra?: Partial<TimeEntry>) => void;
}

export function SubCategoryModal({ onStart }: Props) {
  const pendingCategory = useAppStore(s => s.pendingCategory);
  const setShowSubCategoryModal = useAppStore(s => s.setShowSubCategoryModal);
  const setPendingCategory = useAppStore(s => s.setPendingCategory);
  const entries = useAppStore(s => s.entries);

  const [projectName, setProjectName] = useState('');
  const [entSubType, setEntSubType] = useState<EntertainmentSubType | null>(null);
  const [entSport, setEntSport] = useState<EntertainmentSport | null>(null);
  const [note, setNote] = useState('');

  const close = () => {
    setShowSubCategoryModal(false);
    setPendingCategory(null);
    setProjectName('');
    setEntSubType(null);
    setEntSport(null);
    setNote('');
  };

  const handleStart = () => {
    if (!pendingCategory) return;

    if (pendingCategory === 'project') {
      if (!projectName.trim()) return;
      onStart('project', { projectName: projectName.trim(), note: note || undefined });
    } else if (pendingCategory === 'entertainment') {
      if (!entSubType) return;
      const needsSport = entSubType === 'watching' || entSubType === 'playing';
      if (needsSport && !entSport) return;
      onStart('entertainment', {
        entertainmentSub: {
          type: entSubType,
          sport: needsSport ? entSport ?? undefined : undefined
        },
        note: note || undefined
      });
    }
    close();
  };

  // Project name autosuggest
  const usedProjects = [...new Set(
    entries
      .filter(e => e.category === 'project' && e.projectName)
      .map(e => e.projectName!)
  )];

  if (!pendingCategory) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end z-[100]" onClick={close}>
      <div
        className="bg-white dark:bg-slate-900 rounded-t-3xl w-full max-w-lg mx-auto px-6 pt-6 pb-8 overflow-y-auto max-h-[80vh]"
        onClick={e => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-slate-300 dark:bg-slate-600 rounded-full mx-auto mb-6" />

        {pendingCategory === 'project' && (
          <>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Project Name</h3>
            <input
              type="text"
              value={projectName}
              onChange={e => setProjectName(e.target.value)}
              placeholder="e.g. Client website, Personal app..."
              list="project-suggestions"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500 mb-2"
              autoFocus
            />
            <datalist id="project-suggestions">
              {usedProjects.map(p => <option key={p} value={p} />)}
            </datalist>
          </>
        )}

        {pendingCategory === 'entertainment' && (
          <>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">What are you doing?</h3>
            <div className="grid grid-cols-2 gap-2 mb-4">
              {ENTERTAINMENT_SUB_TYPES.map(sub => (
                <button
                  key={sub.id}
                  onClick={() => { setEntSubType(sub.id); setEntSport(null); }}
                  className={`flex items-center gap-2 px-4 py-3 rounded-xl border-2 transition-all ${
                    entSubType === sub.id
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span>{sub.emoji}</span>
                  <span className="font-medium text-sm">{sub.label}</span>
                </button>
              ))}
            </div>

            {(entSubType === 'watching' || entSubType === 'playing') && (
              <>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">Select sport:</p>
                <div className="flex flex-wrap gap-2 mb-4">
                  {ENTERTAINMENT_SPORTS.map(s => (
                    <button
                      key={s.id}
                      onClick={() => setEntSport(s.id)}
                      className={`px-4 py-2 rounded-full text-sm font-medium border-2 transition-all ${
                        entSport === s.id
                          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {/* Optional note */}
        <input
          type="text"
          value={note}
          onChange={e => setNote(e.target.value)}
          placeholder="Add a note (optional)"
          className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500 mb-4"
        />

        <div className="flex gap-3">
          <button
            onClick={close}
            className="flex-1 py-3 rounded-xl border-2 border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-400 font-semibold"
          >
            Cancel
          </button>
          <button
            onClick={handleStart}
            disabled={
              pendingCategory === 'project' ? !projectName.trim() :
              pendingCategory === 'entertainment' ? !entSubType || ((entSubType === 'watching' || entSubType === 'playing') && !entSport) :
              false
            }
            className="flex-1 py-3 rounded-xl bg-primary-600 text-white font-semibold disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all"
          >
            Start
          </button>
        </div>
      </div>
    </div>
  );
}
