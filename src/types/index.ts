export type DefaultCategory =
  | 'sleep'
  | 'friends'
  | 'food'
  | 'chores'
  | 'project'
  | 'reading'
  | 'listening'
  | 'entertainment';

export type EntertainmentSubType = 'watching' | 'playing' | 'social_media' | 'other';

export type EntertainmentSport = 'football' | 'tennis' | 'other_sports';

export interface EntertainmentSubCategory {
  type: EntertainmentSubType;
  sport?: EntertainmentSport; // for watching/playing
}

export interface CustomCategory {
  id: string;
  name: string;
  emoji: string;
  createdAt: number;
}

export interface TimeEntry {
  id: string;
  userId: string;
  category: string; // DefaultCategory or customCategory.id
  entertainmentSub?: EntertainmentSubCategory;
  projectName?: string; // for 'project' category
  note?: string; // free-text note for any entry
  startTime: number; // unix ms timestamp
  endTime?: number; // undefined = currently active
  createdAt: number;
  updatedAt: number;
}

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

export type TabName = 'timer' | 'entries' | 'stats' | 'settings';

export interface UIState {
  activeTab: TabName;
  darkMode: boolean;
  showSubCategoryModal: boolean;
  pendingCategory: string | null;
  showManualEntry: boolean;
  showEditEntry: TimeEntry | null;
  idleReminderMinutes: number; // 0 = disabled
}

export const DEFAULT_CATEGORIES: Array<{
  id: DefaultCategory;
  label: string;
  emoji: string;
}> = [
  { id: 'sleep', label: 'Sleep', emoji: '😴' },
  { id: 'friends', label: 'Friends', emoji: '👥' },
  { id: 'food', label: 'Food', emoji: '🍽️' },
  { id: 'chores', label: 'Chores', emoji: '🧹' },
  { id: 'project', label: 'Project', emoji: '💼' },
  { id: 'reading', label: 'Reading', emoji: '📚' },
  { id: 'listening', label: 'Listening', emoji: '🎧' },
  { id: 'entertainment', label: 'Entertainment', emoji: '🎮' }
];

export const ENTERTAINMENT_SUB_TYPES: Array<{ id: EntertainmentSubType; label: string; emoji: string }> = [
  { id: 'watching', label: 'Watching', emoji: '📺' },
  { id: 'playing', label: 'Playing', emoji: '⚽' },
  { id: 'social_media', label: 'Social Media', emoji: '📱' },
  { id: 'other', label: 'Other', emoji: '🎲' }
];

export const ENTERTAINMENT_SPORTS: Array<{ id: EntertainmentSport; label: string }> = [
  { id: 'football', label: 'Football' },
  { id: 'tennis', label: 'Tennis' },
  { id: 'other_sports', label: 'Other Sports' }
];
