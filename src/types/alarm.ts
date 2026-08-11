export type AlarmSoundType = 'aether' | 'radar' | 'zen' | 'digital' | 'breeze';

export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0=Sun, 1=Mon, ..., 6=Sat

export interface AlarmItem {
  id: string;
  time: string; // 24-hour format "HH:MM", e.g. "07:30" or "14:15"
  label: string;
  enabled: boolean;
  repeatDays: DayOfWeek[]; // Empty array [] means "Once". [1,2,3,4,5] means "Weekdays", etc.
  sound: AlarmSoundType;
  vibrate: boolean;
  snoozeCount?: number;
  lastTriggeredDate?: string; // YYYY-MM-DD
}

export interface AlarmSoundOption {
  id: AlarmSoundType;
  label: string;
  description: string;
}

export const ALARM_SOUND_OPTIONS: AlarmSoundOption[] = [
  { id: 'aether', label: 'Aether Chime', description: 'Soft harmonic celestial notes' },
  { id: 'radar', label: 'Radar Ring', description: 'Alert pulse pattern' },
  { id: 'zen', label: 'Zen Bell', description: 'Deep resonant gong tone' },
  { id: 'digital', label: 'Digital Beep', description: 'Classic digital watch alert' },
  { id: 'breeze', label: 'Gentle Breeze', description: 'Ascending warm pentatonic scale' },
];

export const DAY_NAMES: { day: DayOfWeek; short: string; full: string }[] = [
  { day: 0, short: 'S', full: 'Sunday' },
  { day: 1, short: 'M', full: 'Monday' },
  { day: 2, short: 'T', full: 'Tuesday' },
  { day: 3, short: 'W', full: 'Wednesday' },
  { day: 4, short: 'T', full: 'Thursday' },
  { day: 5, short: 'F', full: 'Friday' },
  { day: 6, short: 'S', full: 'Saturday' },
];
