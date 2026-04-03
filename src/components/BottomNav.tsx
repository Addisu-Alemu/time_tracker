import { useAppStore } from '../store/useAppStore';
import { TabName } from '../types';

const tabs: Array<{ id: TabName; label: string; icon: string }> = [
  { id: 'timer', label: 'Timer', icon: '⏱' },
  { id: 'entries', label: 'Entries', icon: '📋' },
  { id: 'stats', label: 'Stats', icon: '📊' },
  { id: 'settings', label: 'Settings', icon: '⚙️' }
];

export function BottomNav() {
  const activeTab = useAppStore(s => s.activeTab);
  const setActiveTab = useAppStore(s => s.setActiveTab);
  const activeEntry = useAppStore(s => s.activeEntry);

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 safe-area-pb z-50">
      <div className="flex max-w-lg mx-auto">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 flex flex-col items-center py-2 pt-2 transition-colors relative ${
              activeTab === tab.id
                ? 'text-primary-600 dark:text-primary-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <span className="text-xl">{tab.icon}</span>
            <span className="text-[10px] mt-0.5 font-medium">{tab.label}</span>
            {tab.id === 'timer' && activeEntry && (
              <span className="absolute top-1 right-1/4 w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            )}
          </button>
        ))}
      </div>
    </nav>
  );
}
