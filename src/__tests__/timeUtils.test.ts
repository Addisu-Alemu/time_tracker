import {
  formatElapsed,
  formatDurationShort,
  checkOverlap,
  getEntryDurationMs,
  aggregateByCategory
} from '../lib/timeUtils';
import { TimeEntry } from '../types';

const makeEntry = (overrides: Partial<TimeEntry> = {}): TimeEntry => ({
  id: 'test-1',
  userId: 'user-1',
  category: 'project',
  startTime: 1000,
  endTime: 4600000,
  createdAt: 1000,
  updatedAt: 1000,
  ...overrides
});

describe('formatElapsed', () => {
  it('formats seconds under a minute', () => {
    expect(formatElapsed(0, 45_000)).toBe('00:45');
  });

  it('formats minutes and seconds', () => {
    expect(formatElapsed(0, 125_000)).toBe('02:05');
  });

  it('formats hours', () => {
    expect(formatElapsed(0, 3_661_000)).toBe('1:01:01');
  });
});

describe('formatDurationShort', () => {
  it('handles minutes only', () => {
    expect(formatDurationShort(45 * 60_000)).toBe('45m');
  });

  it('handles hours and minutes', () => {
    expect(formatDurationShort(90 * 60_000)).toBe('1h 30m');
  });

  it('handles exact hours', () => {
    expect(formatDurationShort(120 * 60_000)).toBe('2h');
  });
});

describe('checkOverlap', () => {
  const entries: TimeEntry[] = [
    makeEntry({ id: 'a', startTime: 1000, endTime: 5000 }),
    makeEntry({ id: 'b', startTime: 8000, endTime: 12000 })
  ];

  it('detects overlap with existing entry', () => {
    const conflict = checkOverlap(3000, 7000, entries);
    expect(conflict?.id).toBe('a');
  });

  it('returns null when no overlap', () => {
    expect(checkOverlap(6000, 7500, entries)).toBeNull();
  });

  it('excludes the entry being edited', () => {
    expect(checkOverlap(3000, 7000, entries, 'a')).toBeNull();
  });
});

describe('getEntryDurationMs', () => {
  it('returns difference when endTime is set', () => {
    const entry = makeEntry({ startTime: 0, endTime: 3600_000 });
    expect(getEntryDurationMs(entry)).toBe(3_600_000);
  });
});

describe('aggregateByCategory', () => {
  it('sums durations per category', () => {
    const entries: TimeEntry[] = [
      makeEntry({ id: '1', category: 'sleep', startTime: 0, endTime: 3_600_000 }),
      makeEntry({ id: '2', category: 'sleep', startTime: 0, endTime: 1_800_000 }),
      makeEntry({ id: '3', category: 'project', startTime: 0, endTime: 900_000 })
    ];
    const agg = aggregateByCategory(entries);
    expect(agg['sleep']).toBe(5_400_000);
    expect(agg['project']).toBe(900_000);
  });
});
