import { useEffect, useRef, useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';

export function useNotification() {
  const activeEntry = useAppStore(s => s.activeEntry);
  const idleReminderMinutes = useAppStore(s => s.idleReminderMinutes);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const requestPermission = useCallback(async () => {
    if (!('Notification' in window)) return false;
    if (Notification.permission === 'granted') return true;
    const result = await Notification.requestPermission();
    return result === 'granted';
  }, []);

  const sendNotification = useCallback((title: string, body: string) => {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    new Notification(title, { body, icon: '/icon-192.png' });
  }, []);

  // Idle reminder: notify after X minutes of active tracking
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (!activeEntry || idleReminderMinutes <= 0) return;

    const ms = idleReminderMinutes * 60 * 1000;
    timerRef.current = setTimeout(() => {
      requestPermission().then(granted => {
        if (granted) {
          sendNotification(
            'Still tracking?',
            `You've been tracking "${activeEntry.category}" for ${idleReminderMinutes} minutes. Did you forget to stop?`
          );
        }
      });
    }, ms);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [activeEntry, idleReminderMinutes, requestPermission, sendNotification]);

  return { requestPermission, sendNotification };
}
