import { formatDuration, intervalToDuration, format, isToday, isYesterday, startOfDay, endOfDay } from 'date-fns';
import { TimeEntry } from '../types';

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function formatElapsed(startTime: number, now: number = Date.now()): string {
  const totalSeconds = Math.floor((now - startTime) / 1000);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatDurationMs(ms: number): string {
  if (ms < 60_000) return `${Math.floor(ms / 1000)}s`;
  const duration = intervalToDuration({ start: 0, end: ms });
  if ((duration.hours ?? 0) > 0) {
    return formatDuration(duration, { format: ['hours', 'minutes'] });
  }
  return formatDuration(duration, { format: ['minutes'] });
}

export function formatDurationShort(ms: number): string {
  const totalMinutes = Math.floor(ms / 60_000);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

export function formatTime(ts: number): string {
  return format(new Date(ts), 'HH:mm');
}

export function formatDateLabel(ts: number): string {
  const date = new Date(ts);
  if (isToday(date)) return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  return format(date, 'EEEE, MMM d');
}

export function getEntryDurationMs(entry: TimeEntry): number {
  const end = entry.endTime ?? Date.now();
  return end - entry.startTime;
}

export function groupEntriesByDate(entries: TimeEntry[]): Map<string, TimeEntry[]> {
  const map = new Map<string, TimeEntry[]>();
  const sorted = [...entries].sort((a, b) => b.startTime - a.startTime);
  for (const entry of sorted) {
    const label = formatDateLabel(entry.startTime);
    if (!map.has(label)) map.set(label, []);
    map.get(label)!.push(entry);
  }
  return map;
}

export function checkOverlap(
  newStart: number,
  newEnd: number,
  existing: TimeEntry[],
  excludeId?: string
): TimeEntry | null {
  for (const entry of existing) {
    if (entry.id === excludeId) continue;
    const eEnd = entry.endTime ?? Date.now();
    // overlap if newStart < eEnd && newEnd > entry.startTime
    if (newStart < eEnd && newEnd > entry.startTime) {
      return entry;
    }
  }
  return null;
}

export function getEntriesForDay(entries: TimeEntry[], date: Date): TimeEntry[] {
  const start = startOfDay(date).getTime();
  const end = endOfDay(date).getTime();
  return entries.filter(e => e.startTime >= start && e.startTime <= end);
}

export function aggregateByCategory(entries: TimeEntry[]): Record<string, number> {
  const result: Record<string, number> = {};
  for (const entry of entries) {
    const ms = getEntryDurationMs(entry);
    result[entry.category] = (result[entry.category] ?? 0) + ms;
  }
  return result;
}

export function getLastNDays(n: number): Date[] {
  const days: Date[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d);
  }
  return days;
}

export function averageSleepMs(entries: TimeEntry[], days = 7): number {
  const sleepEntries = entries.filter(e => e.category === 'sleep' && e.endTime);
  if (sleepEntries.length === 0) return 0;
  const recent = sleepEntries
    .filter(e => e.startTime >= Date.now() - days * 86_400_000)
    .map(e => getEntryDurationMs(e));
  if (recent.length === 0) return 0;
  return recent.reduce((a, b) => a + b, 0) / recent.length;
}
