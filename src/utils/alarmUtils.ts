import { AlarmItem, DayOfWeek, DAY_NAMES } from '../types/alarm';

/**
 * Returns human-readable label for repeat days configuration.
 */
export function formatRepeatDays(repeatDays: DayOfWeek[]): string {
  if (!repeatDays || repeatDays.length === 0) return 'Once';
  if (repeatDays.length === 7) return 'Everyday';
  if (
    repeatDays.length === 5 &&
    [1, 2, 3, 4, 5].every((d) => repeatDays.includes(d as DayOfWeek))
  ) {
    return 'Weekdays';
  }
  if (
    repeatDays.length === 2 &&
    repeatDays.includes(0) &&
    repeatDays.includes(6)
  ) {
    return 'Weekends';
  }

  // Custom days list sorted Sun -> Sat
  const sorted = [...repeatDays].sort((a, b) => a - b);
  return sorted.map((d) => DAY_NAMES.find((item) => item.day === d)?.short || '').join(', ');
}

/**
 * Formats a 24-hour time string ("14:30") into 12-hour format ("2:30 PM") or 24-hour.
 */
export function formatAlarmTimeDisplay(time24: string, use24Hour: boolean = false): { timeString: string; period?: string } {
  if (!time24 || !time24.includes(':')) {
    return { timeString: '12:00', period: 'AM' };
  }

  const [hStr, mStr] = time24.split(':');
  let h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);

  if (isNaN(h)) h = 0;
  const minutesFormatted = isNaN(m) ? '00' : m.toString().padStart(2, '0');

  if (use24Hour) {
    return { timeString: `${h.toString().padStart(2, '0')}:${minutesFormatted}` };
  }

  const period = h >= 12 ? 'PM' : 'AM';
  let h12 = h % 12;
  if (h12 === 0) h12 = 12;

  return { timeString: `${h12}:${minutesFormatted}`, period };
}

/**
 * Converts 12-hour parameters (hour 1-12, minute 0-59, ampm 'AM'/'PM') to 24-hour "HH:MM" format.
 */
export function convertTo24HourTime(hour12: number, minute: number, ampm: 'AM' | 'PM'): string {
  let h = hour12 % 12;
  if (ampm === 'PM') h += 12;
  const hStr = h.toString().padStart(2, '0');
  const mStr = Math.max(0, Math.min(59, minute)).toString().padStart(2, '0');
  return `${hStr}:${mStr}`;
}

/**
 * Computes the exact next occurrence Date for an alarm based on current local time.
 */
export function getNextAlarmDate(alarm: AlarmItem, now: Date = new Date()): Date | null {
  if (!alarm || !alarm.time) return null;

  const [hStr, mStr] = alarm.time.split(':');
  const targetHour = parseInt(hStr, 10);
  const targetMin = parseInt(mStr, 10);

  if (isNaN(targetHour) || isNaN(targetMin)) return null;

  const currentDay = now.getDay() as DayOfWeek;

  // Case 1: Non-repeating ("Once")
  if (!alarm.repeatDays || alarm.repeatDays.length === 0) {
    const candidate = new Date(now);
    candidate.setHours(targetHour, targetMin, 0, 0);

    if (candidate.getTime() > now.getTime()) {
      return candidate;
    } else {
      // Moves to tomorrow
      candidate.setDate(candidate.getDate() + 1);
      return candidate;
    }
  }

  // Case 2: Repeating days
  // Check next 7 days starting from today
  for (let offset = 0; offset < 7; offset++) {
    const checkDayIndex = ((currentDay + offset) % 7) as DayOfWeek;
    if (alarm.repeatDays.includes(checkDayIndex)) {
      const candidate = new Date(now);
      candidate.setDate(now.getDate() + offset);
      candidate.setHours(targetHour, targetMin, 0, 0);

      if (candidate.getTime() > now.getTime()) {
        return candidate;
      }
    }
  }

  return null;
}

/**
 * Computes a human-readable countdown string for when the alarm will ring next.
 */
export function getAlarmCountdownText(alarm: AlarmItem, now: Date = new Date()): string {
  if (!alarm.enabled) return 'Disabled';

  const nextDate = getNextAlarmDate(alarm, now);
  if (!nextDate) return 'Disabled';

  const diffMs = nextDate.getTime() - now.getTime();
  if (diffMs <= 0) return 'Ringing soon';

  const totalMins = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;

  if (hours === 0 && mins === 0) {
    return 'Rings in less than a minute';
  }

  if (hours === 0) {
    return `Rings in ${mins} minute${mins === 1 ? '' : 's'}`;
  }

  if (hours < 24) {
    if (mins === 0) {
      return `Rings in ${hours} hour${hours === 1 ? '' : 's'}`;
    }
    return `Rings in ${hours}h ${mins}m`;
  }

  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  const dayName = DAY_NAMES.find((d) => d.day === nextDate.getDay())?.full || '';

  if (remHours === 0) {
    return `Rings ${dayName} (${days}d)`;
  }
  return `Rings ${dayName} in ${days}d ${remHours}h`;
}

export type PlatformType = 'android' | 'ios' | 'desktop';

/**
 * Detects whether the current device is Android, iOS, or Desktop.
 */
export function detectPlatform(): PlatformType {
  if (typeof window === 'undefined' || !navigator) return 'desktop';

  const ua = navigator.userAgent || navigator.vendor || (window as any).opera || '';

  if (/android/i.test(ua)) {
    return 'android';
  }

  if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
    return 'ios';
  }

  return 'desktop';
}

export interface NativeClockResult {
  success: boolean;
  platform: PlatformType;
  message: string;
}

/**
 * Attempts to launch the native device Clock app / Intent on supported mobile platforms.
 */
export function openNativeClockAlarm(time24: string, label: string = 'Alarm'): NativeClockResult {
  const platform = detectPlatform();

  if (!time24 || !time24.includes(':')) {
    return {
      success: false,
      platform,
      message: 'Invalid time specified.',
    };
  }

  const [hStr, mStr] = time24.split(':');
  const hour = parseInt(hStr, 10);
  const minute = parseInt(mStr, 10);

  if (isNaN(hour) || isNaN(minute)) {
    return {
      success: false,
      platform,
      message: 'Invalid hour or minute value.',
    };
  }

  const encodedMessage = encodeURIComponent(label || 'AETHER Alarm');

  if (platform === 'android') {
    try {
      // Android Intent URI for SET_ALARM
      // Pre-fills hour, minute, and message in the system default Clock app
      const intentUri = `intent:#Intent;action=android.intent.action.SET_ALARM;i.android.intent.extra.alarm.HOUR=${hour};i.android.intent.extra.alarm.MINUTES=${minute};S.android.intent.extra.alarm.MESSAGE=${encodedMessage};b.android.intent.extra.alarm.SKIP_UI=false;end`;

      window.location.href = intentUri;

      return {
        success: true,
        platform: 'android',
        message: 'Opening your Android Clock app to pre-fill alarm. Please confirm inside your Clock app.',
      };
    } catch (err) {
      return {
        success: false,
        platform: 'android',
        message: 'Could not open Android Clock app automatically. Please verify intent permissions.',
      };
    }
  }

  if (platform === 'ios') {
    return {
      success: false,
      platform: 'ios',
      message: 'iOS browser security restricts direct system alarm creation from web pages. AETHER Web Alarm is active. You can also open your iOS Clock app to set a native alarm.',
    };
  }

  return {
    success: false,
    platform: 'desktop',
    message: 'Native phone clock sync is designed for Android mobile devices. On desktop, AETHER Web Alarm + Desktop Notifications are active.',
  };
}
