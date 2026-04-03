import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { TimeEntry, CustomCategory, AppUser, TabName } from '../types';
import {
  saveEntry,
  deleteEntry as fbDeleteEntry,
  saveCustomCategory as fbSaveCustomCategory,
  deleteCustomCategory as fbDeleteCustomCategory
} from '../lib/firebase';
import {
  localSaveEntry,
  localDeleteEntry,
  localSaveCategory,
  localDeleteCategory
} from '../lib/db';
import { generateId } from '../lib/timeUtils';

interface AppState {
  // Auth
  user: AppUser | null;
  setUser: (user: AppUser | null) => void;

  // Entries
  entries: TimeEntry[];
  setEntries: (entries: TimeEntry[]) => void;

  // Active entry
  activeEntry: TimeEntry | null;

  // Custom categories
  customCategories: CustomCategory[];
  setCustomCategories: (cats: CustomCategory[]) => void;

  // UI state
  activeTab: TabName;
  setActiveTab: (tab: TabName) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  showSubCategoryModal: boolean;
  setShowSubCategoryModal: (v: boolean) => void;
  pendingCategory: string | null;
  setPendingCategory: (cat: string | null) => void;
  showManualEntry: boolean;
  setShowManualEntry: (v: boolean) => void;
  showEditEntry: TimeEntry | null;
  setShowEditEntry: (entry: TimeEntry | null) => void;
  idleReminderMinutes: number;
  setIdleReminderMinutes: (n: number) => void;

  // CRUD actions
  startActivity: (category: string, extra?: Partial<TimeEntry>) => Promise<TimeEntry>;
  stopActivity: () => Promise<void>;
  addManualEntry: (entry: Omit<TimeEntry, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<TimeEntry>;
  updateEntry: (id: string, updates: Partial<TimeEntry>) => Promise<void>;
  removeEntry: (id: string) => Promise<void>;

  // Custom category actions
  addCustomCategory: (cat: Omit<CustomCategory, 'id' | 'createdAt'>) => Promise<CustomCategory>;
  removeCustomCategory: (id: string) => Promise<void>;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      user: null,
      setUser: (user) => set({ user }),

      entries: [],
      setEntries: (entries) => {
        const active = entries.find(e => !e.endTime) ?? null;
        set({ entries, activeEntry: active });
      },

      activeEntry: null,

      customCategories: [],
      setCustomCategories: (cats) => set({ customCategories: cats }),

      activeTab: 'timer',
      setActiveTab: (tab) => set({ activeTab: tab }),

      darkMode: window.matchMedia('(prefers-color-scheme: dark)').matches,
      toggleDarkMode: () => set(s => ({ darkMode: !s.darkMode })),

      showSubCategoryModal: false,
      setShowSubCategoryModal: (v) => set({ showSubCategoryModal: v }),

      pendingCategory: null,
      setPendingCategory: (cat) => set({ pendingCategory: cat }),

      showManualEntry: false,
      setShowManualEntry: (v) => set({ showManualEntry: v }),

      showEditEntry: null,
      setShowEditEntry: (entry) => set({ showEditEntry: entry }),

      idleReminderMinutes: 15,
      setIdleReminderMinutes: (n) => set({ idleReminderMinutes: n }),

      startActivity: async (category, extra = {}) => {
        const { user, activeEntry } = get();
        const now = Date.now();
        const userId = user?.uid ?? 'local';

        // Auto-end current active entry
        if (activeEntry) {
          const ended: TimeEntry = { ...activeEntry, endTime: now, updatedAt: now };
          await localSaveEntry(ended);
          if (user) await saveEntry(ended);
          set(s => ({
            entries: s.entries.map(e => e.id === ended.id ? ended : e),
            activeEntry: null
          }));
        }

        const newEntry: TimeEntry = {
          id: generateId(),
          userId,
          category,
          startTime: now,
          createdAt: now,
          updatedAt: now,
          ...extra
        };

        await localSaveEntry(newEntry);
        if (user) await saveEntry(newEntry);

        set(s => ({ entries: [newEntry, ...s.entries], activeEntry: newEntry }));
        return newEntry;
      },

      stopActivity: async () => {
        const { activeEntry, user } = get();
        if (!activeEntry) return;
        const now = Date.now();
        const ended: TimeEntry = { ...activeEntry, endTime: now, updatedAt: now };
        await localSaveEntry(ended);
        if (user) await saveEntry(ended);
        set(s => ({
          entries: s.entries.map(e => e.id === ended.id ? ended : e),
          activeEntry: null
        }));
      },

      addManualEntry: async (entryData) => {
        const { user } = get();
        const now = Date.now();
        const entry: TimeEntry = {
          ...entryData,
          id: generateId(),
          userId: user?.uid ?? 'local',
          createdAt: now,
          updatedAt: now
        };
        await localSaveEntry(entry);
        if (user) await saveEntry(entry);
        set(s => ({
          entries: [entry, ...s.entries].sort((a, b) => b.startTime - a.startTime)
        }));
        return entry;
      },

      updateEntry: async (id, updates) => {
        const { user, entries, activeEntry } = get();
        const existing = entries.find(e => e.id === id);
        if (!existing) return;
        const updated: TimeEntry = { ...existing, ...updates, updatedAt: Date.now() };
        await localSaveEntry(updated);
        if (user) await saveEntry(updated);
        const newActive = activeEntry?.id === id
          ? (updated.endTime ? null : updated)
          : activeEntry;
        set(s => ({
          entries: s.entries.map(e => e.id === id ? updated : e),
          activeEntry: newActive
        }));
      },

      removeEntry: async (id) => {
        const { user, activeEntry } = get();
        await localDeleteEntry(id);
        if (user) await fbDeleteEntry(id);
        set(s => ({
          entries: s.entries.filter(e => e.id !== id),
          activeEntry: activeEntry?.id === id ? null : activeEntry
        }));
      },

      addCustomCategory: async (catData) => {
        const { user } = get();
        const cat: CustomCategory = {
          ...catData,
          id: generateId(),
          createdAt: Date.now()
        };
        await localSaveCategory(cat);
        if (user) await fbSaveCustomCategory(user.uid, cat);
        set(s => ({ customCategories: [...s.customCategories, cat] }));
        return cat;
      },

      removeCustomCategory: async (id) => {
        const { user } = get();
        await localDeleteCategory(id);
        if (user) await fbDeleteCustomCategory(user.uid, id);
        set(s => ({ customCategories: s.customCategories.filter(c => c.id !== id) }));
      }
    }),
    {
      name: 'tt-ui-state',
      partialize: (state) => ({
        darkMode: state.darkMode,
        idleReminderMinutes: state.idleReminderMinutes
      })
    }
  )
);
