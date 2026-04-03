import { useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';

export function useBeforeUnload() {
  const activeEntry = useAppStore(s => s.activeEntry);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (!activeEntry) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [activeEntry]);
}
