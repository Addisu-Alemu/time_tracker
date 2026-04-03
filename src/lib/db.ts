// IndexedDB offline cache using idb library
import { openDB, IDBPDatabase } from 'idb';
import { TimeEntry, CustomCategory } from '../types';
import { safeValidateEntry } from './validation';

const DB_NAME = 'time-tracker-db';
const DB_VERSION = 1;

let dbInstance: IDBPDatabase | null = null;
let fallbackMode = false;

async function getDB(): Promise<IDBPDatabase | null> {
  if (fallbackMode) return null;
  if (dbInstance) return dbInstance;
  try {
    dbInstance = await openDB(DB_NAME, DB_VERSION, {
      upgrade(database) {
        if (!database.objectStoreNames.contains('entries')) {
          const store = database.createObjectStore('entries', { keyPath: 'id' });
          store.createIndex('userId', 'userId');
          store.createIndex('startTime', 'startTime');
        }
        if (!database.objectStoreNames.contains('categories')) {
          database.createObjectStore('categories', { keyPath: 'id' });
        }
      }
    });
    return dbInstance;
  } catch {
    fallbackMode = true;
    console.warn('IndexedDB unavailable, falling back to localStorage');
    return null;
  }
}

// ---- localStorage fallback ----
const LS_ENTRIES_KEY = 'tt_entries';
const LS_CATS_KEY = 'tt_categories';

function lsGetEntries(): TimeEntry[] {
  try {
    const raw = localStorage.getItem(LS_ENTRIES_KEY);
    return raw ? (JSON.parse(raw) as unknown[]).filter(Boolean).map(safeValidateEntry).filter(Boolean) as TimeEntry[] : [];
  } catch { return []; }
}

function lsSaveEntries(entries: TimeEntry[]): void {
  try { localStorage.setItem(LS_ENTRIES_KEY, JSON.stringify(entries)); } catch { /* quota */ }
}

function lsGetCats(): CustomCategory[] {
  try {
    const raw = localStorage.getItem(LS_CATS_KEY);
    return raw ? JSON.parse(raw) as CustomCategory[] : [];
  } catch { return []; }
}

function lsSaveCats(cats: CustomCategory[]): void {
  try { localStorage.setItem(LS_CATS_KEY, JSON.stringify(cats)); } catch { /* quota */ }
}

// ---- Public API ----

export async function localSaveEntry(entry: TimeEntry): Promise<void> {
  const database = await getDB();
  if (database) {
    await database.put('entries', entry);
  } else {
    const all = lsGetEntries().filter(e => e.id !== entry.id);
    lsSaveEntries([...all, entry]);
  }
}

export async function localDeleteEntry(entryId: string): Promise<void> {
  const database = await getDB();
  if (database) {
    await database.delete('entries', entryId);
  } else {
    lsSaveEntries(lsGetEntries().filter(e => e.id !== entryId));
  }
}

export async function localGetEntries(userId: string): Promise<TimeEntry[]> {
  const database = await getDB();
  if (database) {
    const all = await database.getAllFromIndex('entries', 'userId', userId);
    return (all as unknown[]).map(safeValidateEntry).filter(Boolean) as TimeEntry[];
  }
  return lsGetEntries().filter(e => e.userId === userId);
}

export async function localSaveCategory(cat: CustomCategory): Promise<void> {
  const database = await getDB();
  if (database) {
    await database.put('categories', cat);
  } else {
    const all = lsGetCats().filter(c => c.id !== cat.id);
    lsSaveCats([...all, cat]);
  }
}

export async function localDeleteCategory(catId: string): Promise<void> {
  const database = await getDB();
  if (database) {
    await database.delete('categories', catId);
  } else {
    lsSaveCats(lsGetCats().filter(c => c.id !== catId));
  }
}

export async function localGetCategories(): Promise<CustomCategory[]> {
  const database = await getDB();
  if (database) {
    return database.getAll('categories') as Promise<CustomCategory[]>;
  }
  return lsGetCats();
}

export async function localClearAll(): Promise<void> {
  const database = await getDB();
  if (database) {
    await database.clear('entries');
    await database.clear('categories');
  } else {
    localStorage.removeItem(LS_ENTRIES_KEY);
    localStorage.removeItem(LS_CATS_KEY);
  }
}

export function isFallbackMode(): boolean {
  return fallbackMode;
}
