import { useEffect } from 'react';
import { useAppStore } from './store/useAppStore';
import { useEntries } from './hooks/useEntries';
import { useNotification } from './hooks/useNotification';
import { useBeforeUnload } from './hooks/useBeforeUnload';
import { onAuthChange } from './lib/firebase';
import { BottomNav } from './components/BottomNav';
import { TimerScreen } from './components/TimerScreen';
import { EntriesScreen } from './components/EntriesScreen';
import { StatsScreen } from './components/StatsScreen';
import { SettingsScreen } from './components/SettingsScreen';

export default function App() {
  const activeTab = useAppStore(s => s.activeTab);
  const darkMode = useAppStore(s => s.darkMode);
  const setUser = useAppStore(s => s.setUser);

  // Sync dark mode class
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Firebase auth listener
  useEffect(() => {
    const unsub = onAuthChange(fbUser => {
      if (fbUser) {
        setUser({
          uid: fbUser.uid,
          email: fbUser.email,
          displayName: fbUser.displayName,
          photoURL: fbUser.photoURL
        });
      } else {
        setUser(null);
      }
    });
    return unsub;
  }, [setUser]);

  // Load entries & custom categories
  useEntries();

  // Idle notifications
  useNotification();

  // Warn before closing with active entry
  useBeforeUnload();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans">
      <div className="max-w-lg mx-auto h-screen flex flex-col relative overflow-hidden">
        {/* Screen content */}
        <main className="flex-1 overflow-hidden pb-16">
          {activeTab === 'timer' && <TimerScreen />}
          {activeTab === 'entries' && <EntriesScreen />}
          {activeTab === 'stats' && <StatsScreen />}
          {activeTab === 'settings' && <SettingsScreen />}
        </main>

        <BottomNav />
      </div>
    </div>
  );
}
