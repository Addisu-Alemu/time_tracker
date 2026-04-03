import { useState, useEffect, useRef, useCallback } from 'react';
import { formatElapsed } from '../lib/timeUtils';

interface UseTimerReturn {
  elapsed: string;
  elapsedMs: number;
  isRunning: boolean;
}

export function useTimer(startTime: number | null): UseTimerReturn {
  const [now, setNow] = useState(Date.now());
  const rafRef = useRef<number | null>(null);
  const isRunning = startTime !== null;

  const tick = useCallback(() => {
    setNow(Date.now());
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    if (!isRunning) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      return;
    }
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isRunning, tick]);

  if (!startTime) return { elapsed: '00:00', elapsedMs: 0, isRunning: false };

  const elapsedMs = now - startTime;
  return {
    elapsed: formatElapsed(startTime, now),
    elapsedMs,
    isRunning: true
  };
}
