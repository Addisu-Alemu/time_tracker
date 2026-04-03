import { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { signInWithGoogle, signOut, isFirebaseConfigured } from '../lib/firebase';
import { localClearAll, isFallbackMode } from '../lib/db';
import { TimeEntry, CustomCategory } from '../types';
import { useNotification } from '../hooks/useNotification';
import { safeValidateEntry } from '../lib/validation';

export function SettingsScreen() {
  const user = useAppStore(s => s.user);
  const setUser = useAppStore(s => s.setUser);
  const darkMode = useAppStore(s => s.darkMode);
  const toggleDarkMode = useAppStore(s => s.toggleDarkMode);
  const entries = useAppStore(s => s.entries);
  const customCategories = useAppStore(s => s.customCategories);
  const setEntries = useAppStore(s => s.setEntries);
  const setCustomCategories = useAppStore(s => s.setCustomCategories);
  const idleReminderMinutes = useAppStore(s => s.idleReminderMinutes);
  const setIdleReminderMinutes = useAppStore(s => s.setIdleReminderMinutes);

  const [confirmClear, setConfirmClear] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState(false);
  const { requestPermission } = useNotification();

  const handleSignIn = async () => {
    try {
      const fbUser = await signInWithGoogle();
      setUser({
        uid: fbUser.uid,
        email: fbUser.email,
        displayName: fbUser.displayName,
        photoURL: fbUser.photoURL
      });
    } catch (e) {
      console.error('Sign in failed', e);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    setUser(null);
  };

  const exportJSON = () => {
    const data = JSON.stringify({ entries, customCategories, exportedAt: Date.now() }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `time-tracker-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportCSV = () => {
    const rows = [
      ['id', 'category', 'subCategory', 'projectName', 'note', 'startTime', 'endTime', 'duration_minutes']
    ];
    entries.forEach(e => {
      const sub = e.entertainmentSub ? `${e.entertainmentSub.type}${e.entertainmentSub.sport ? '-' + e.entertainmentSub.sport : ''}` : '';
      const durationMin = e.endTime ? Math.round((e.endTime - e.startTime) / 60_000) : '';
      rows.push([e.id, e.category, sub, e.projectName ?? '', e.note ?? '', String(e.startTime), String(e.endTime ?? ''), String(durationMin)]);
    });
    const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `time-tracker-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    setImportSuccess(false);

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target?.result as string) as { entries?: unknown[]; customCategories?: unknown[] };
        if (!parsed.entries || !Array.isArray(parsed.entries)) {
          throw new Error('Invalid format: missing entries array');
        }
        const validEntries = parsed.entries
          .map(safeValidateEntry)
          .filter(Boolean) as TimeEntry[];

        const validCats = (parsed.customCategories ?? []) as CustomCategory[];
        setEntries([...entries, ...validEntries].sort((a, b) => b.startTime - a.startTime));
        if (validCats.length > 0) setCustomCategories([...customCategories, ...validCats]);
        setImportSuccess(true);
      } catch (err) {
        setImportError(err instanceof Error ? err.message : 'Failed to parse file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleClearAll = async () => {
    await localClearAll();
    setEntries([]);
    setCustomCategories([]);
    setConfirmClear(false);
  };

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="bg-white dark:bg-slate-800 rounded-3xl overflow-hidden mb-4">
      <p className="px-4 py-3 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide border-b border-slate-100 dark:border-slate-700">
        {title}
      </p>
      {children}
    </div>
  );

  const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-700 last:border-b-0">
      <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</span>
      {children}
    </div>
  );

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="px-4 py-3">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Settings</h2>
      </div>

      <div className="px-4 pb-24">
        {/* Account */}
        <Section title="Account">
          {isFirebaseConfigured() ? (
            user ? (
              <div className="px-4 py-3">
                <div className="flex items-center gap-3 mb-3">
                  {user.photoURL && (
                    <img src={user.photoURL} alt="" className="w-10 h-10 rounded-full" />
                  )}
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white text-sm">{user.displayName}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
                  </div>
                </div>
                <button
                  onClick={handleSignOut}
                  className="w-full py-2.5 rounded-xl border-2 border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm font-semibold"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="px-4 py-3">
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">
                  Sign in to sync your data across devices.
                </p>
                <button
                  onClick={handleSignIn}
                  className="w-full py-2.5 rounded-xl bg-primary-600 text-white text-sm font-semibold flex items-center justify-center gap-2"
                >
                  <span>🔑</span> Sign in with Google
                </button>
              </div>
            )
          ) : (
            <div className="px-4 py-3">
              <p className="text-sm text-amber-600 dark:text-amber-400">
                Firebase not configured. Add your credentials to .env.local to enable sync.
              </p>
            </div>
          )}
        </Section>

        {/* Appearance */}
        <Section title="Appearance">
          <Row label="Dark Mode">
            <button
              onClick={toggleDarkMode}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                darkMode ? 'bg-primary-600' : 'bg-slate-300 dark:bg-slate-600'
              }`}
            >
              <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                darkMode ? 'translate-x-6' : 'translate-x-0.5'
              }`} />
            </button>
          </Row>
        </Section>

        {/* Notifications */}
        <Section title="Notifications">
          <Row label="Idle Reminder">
            <select
              value={idleReminderMinutes}
              onChange={e => {
                setIdleReminderMinutes(Number(e.target.value));
                if (Number(e.target.value) > 0) requestPermission();
              }}
              className="text-sm border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-300"
            >
              <option value={0}>Off</option>
              <option value={15}>15 min</option>
              <option value={30}>30 min</option>
              <option value={60}>1 hour</option>
            </select>
          </Row>
        </Section>

        {/* Data */}
        <Section title="Data">
          {isFallbackMode() && (
            <div className="px-4 py-2">
              <p className="text-xs text-amber-600 dark:text-amber-400">
                ⚠️ IndexedDB unavailable — using localStorage fallback
              </p>
            </div>
          )}
          <Row label={`${entries.length} entries`}>
            <span className="text-xs text-slate-400 dark:text-slate-500" />
          </Row>
          <div className="px-4 py-3 grid grid-cols-2 gap-2">
            <button
              onClick={exportJSON}
              className="py-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-sm font-semibold"
            >
              Export JSON
            </button>
            <button
              onClick={exportCSV}
              className="py-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-sm font-semibold"
            >
              Export CSV
            </button>
          </div>
          <div className="px-4 pb-3">
            <label className="flex items-center justify-center py-2.5 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-600 cursor-pointer">
              <span className="text-sm font-medium text-slate-600 dark:text-slate-400">📥 Import JSON backup</span>
              <input type="file" accept=".json" onChange={handleImport} className="hidden" />
            </label>
            {importError && (
              <p className="mt-2 text-xs text-red-500 dark:text-red-400">{importError}</p>
            )}
            {importSuccess && (
              <p className="mt-2 text-xs text-green-600 dark:text-green-400">Import successful!</p>
            )}
          </div>
        </Section>

        {/* Danger Zone */}
        <Section title="Danger Zone">
          {confirmClear ? (
            <div className="px-4 py-3">
              <p className="text-sm text-slate-700 dark:text-slate-300 mb-3">
                This will delete all entries and categories. This cannot be undone.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setConfirmClear(false)}
                  className="flex-1 py-2.5 rounded-xl border-2 border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-400 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleClearAll}
                  className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-sm font-semibold"
                >
                  Delete All
                </button>
              </div>
            </div>
          ) : (
            <div className="px-4 py-3">
              <button
                onClick={() => setConfirmClear(true)}
                className="w-full py-2.5 rounded-xl border-2 border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm font-semibold"
              >
                Clear All Data
              </button>
            </div>
          )}
        </Section>
      </div>
    </div>
  );
}
