import { useEffect, useRef } from 'react';
import { useAppStore } from '../store/useAppStore';
import {
  subscribeToEntries,
  fetchCustomCategories,
  isFirebaseConfigured
} from '../lib/firebase';
import { localGetEntries, localGetCategories, localSaveEntry } from '../lib/db';

export function useEntries() {
  const user = useAppStore(s => s.user);
  const setEntries = useAppStore(s => s.setEntries);
  const setCustomCategories = useAppStore(s => s.setCustomCategories);
  const unsubRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const userId = user?.uid ?? 'local';

    async function loadLocal() {
      const [localEntries, localCats] = await Promise.all([
        localGetEntries(userId),
        localGetCategories()
      ]);
      setEntries(localEntries);
      setCustomCategories(localCats);
    }

    loadLocal();

    if (user && isFirebaseConfigured()) {
      // Also subscribe to Firestore for real-time updates
      unsubRef.current = subscribeToEntries(user.uid, (entries) => {
        setEntries(entries);
        // Sync to local cache
        entries.forEach(e => localSaveEntry(e));
      });

      fetchCustomCategories(user.uid).then(setCustomCategories);
    }

    return () => {
      unsubRef.current?.();
      unsubRef.current = null;
    };
  }, [user, setEntries, setCustomCategories]);
}
