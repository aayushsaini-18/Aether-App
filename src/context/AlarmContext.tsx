import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { AlarmItem, AlarmSoundType } from '../types/alarm';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { startAlarmLoop, playAlarmSoundOnce } from '../utils/audioChime';
import { formatAlarmTimeDisplay } from '../utils/alarmUtils';
import { Bell, Volume2, X } from 'lucide-react';

interface AlarmContextType {
  alarms: AlarmItem[];
  ringingAlarm: AlarmItem | null;
  notificationPermission: NotificationPermission | 'unsupported';
  addAlarm: (alarmData: Omit<AlarmItem, 'id'>) => void;
  updateAlarm: (id: string, updatedFields: Partial<AlarmItem>) => void;
  toggleAlarm: (id: string) => void;
  deleteAlarm: (id: string) => void;
  dismissRingingAlarm: () => void;
  snoozeRingingAlarm: (minutes?: number) => void;
  requestNotificationPermission: () => Promise<boolean>;
  testSound: (sound: AlarmSoundType) => void;
}

const DEFAULT_ALARMS: AlarmItem[] = [
  {
    id: 'default-1',
    time: '07:00',
    label: 'Morning Alarm',
    enabled: true,
    repeatDays: [1, 2, 3, 4, 5], // Weekdays
    sound: 'aether',
    vibrate: true,
  },
];

const AlarmContext = createContext<AlarmContextType | undefined>(undefined);

export const AlarmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [alarms, setAlarms] = useLocalStorage<AlarmItem[]>('aether_alarms_v2', DEFAULT_ALARMS);
  const [ringingAlarm, setRingingAlarm] = useState<AlarmItem | null>(null);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | 'unsupported'>('default');

  // Active audio loop cleanup handle
  const audioStopRef = useRef<(() => void) | null>(null);
  // Track last triggered minute string per alarm ID ("alarmId_YYYY-MM-DD_HH:MM")
  const triggeredSetRef = useRef<Set<string>>(new Set());

  // Check notification permission status on mount
  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotificationPermission(Notification.permission);
    } else {
      setNotificationPermission('unsupported');
    }
  }, []);

  // Request browser notification permission
  const requestNotificationPermission = async (): Promise<boolean> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      return false;
    }

    try {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
      return permission === 'granted';
    } catch (err) {
      console.warn('Failed to request notification permission:', err);
      return false;
    }
  };

  // Helper to trigger browser notification
  const sendBrowserNotification = (alarm: AlarmItem) => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        const { timeString, period } = formatAlarmTimeDisplay(alarm.time);
        const title = `AETHER Alarm: ${alarm.label || 'Alarm'}`;
        const body = `It's ${timeString} ${period || ''}! Tap to dismiss or snooze.`;

        const notif = new Notification(title, {
          body,
          icon: '/favicon.ico',
          tag: `aether-alarm-${alarm.id}`,
          requireInteraction: true,
        });

        notif.onclick = () => {
          window.focus();
          dismissRingingAlarm();
        };
      } catch (err) {
        console.warn('Browser notification error:', err);
      }
    }
  };

  // Global background ticker: runs every 1 second continuously across all tabs/views
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const hStr = now.getHours().toString().padStart(2, '0');
      const mStr = now.getMinutes().toString().padStart(2, '0');
      const currentHHMM = `${hStr}:${mStr}`;
      const currentSeconds = now.getSeconds();
      const currentDay = now.getDay(); // 0=Sun, 1=Mon...
      const dateISO = now.toISOString().split('T')[0];

      // Only evaluate on zero second mark (or if minute changed)
      if (currentSeconds === 0) {
        alarms.forEach((alarm) => {
          if (!alarm.enabled) return;
          if (alarm.time !== currentHHMM) return;

          // Check repeat days condition
          const matchesDay =
            !alarm.repeatDays ||
            alarm.repeatDays.length === 0 ||
            alarm.repeatDays.includes(currentDay as any);

          if (!matchesDay) return;

          // Check duplicate trigger guard
          const triggerKey = `${alarm.id}_${dateISO}_${currentHHMM}`;
          if (triggeredSetRef.current.has(triggerKey)) return;

          // Mark as triggered
          triggeredSetRef.current.add(triggerKey);

          // Trigger Ringing state
          setRingingAlarm(alarm);

          // Stop previous audio loop if any
          if (audioStopRef.current) {
            audioStopRef.current();
          }

          // Start continuous sound loop
          audioStopRef.current = startAlarmLoop(alarm.sound);

          // Trigger vibration if enabled and supported
          if (alarm.vibrate && typeof window !== 'undefined' && 'vibrate' in navigator) {
            try {
              navigator.vibrate([400, 200, 400, 200, 400, 200, 600]);
            } catch (err) {
              // Ignore vibration error
            }
          }

          // Send browser notification
          sendBrowserNotification(alarm);

          // If non-repeating "Once" alarm, auto-disable it for future
          if (!alarm.repeatDays || alarm.repeatDays.length === 0) {
            setAlarms((prev) =>
              prev.map((item) => (item.id === alarm.id ? { ...item, enabled: false } : item))
            );
          }
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [alarms]);

  // Clean up audio loop on unmount
  useEffect(() => {
    return () => {
      if (audioStopRef.current) {
        audioStopRef.current();
      }
    };
  }, []);

  const dismissRingingAlarm = () => {
    if (audioStopRef.current) {
      audioStopRef.current();
      audioStopRef.current = null;
    }
    setRingingAlarm(null);
  };

  const snoozeRingingAlarm = (snoozeMinutes: number = 5) => {
    if (!ringingAlarm) return;

    if (audioStopRef.current) {
      audioStopRef.current();
      audioStopRef.current = null;
    }

    const now = new Date();
    now.setMinutes(now.getMinutes() + snoozeMinutes);

    const hStr = now.getHours().toString().padStart(2, '0');
    const mStr = now.getMinutes().toString().padStart(2, '0');
    const snoozedTime = `${hStr}:${mStr}`;

    const snoozedItem: AlarmItem = {
      id: `snooze-${Date.now()}`,
      time: snoozedTime,
      label: `${ringingAlarm.label || 'Alarm'} (Snoozed ${snoozeMinutes}m)`,
      enabled: true,
      repeatDays: [], // Rings once at snoozed time
      sound: ringingAlarm.sound,
      vibrate: ringingAlarm.vibrate,
    };

    setAlarms((prev) => [...prev, snoozedItem]);
    setRingingAlarm(null);
  };

  const addAlarm = (alarmData: Omit<AlarmItem, 'id'>) => {
    const newAlarm: AlarmItem = {
      ...alarmData,
      id: Date.now().toString(),
    };
    setAlarms((prev) => [...prev, newAlarm]);
  };

  const updateAlarm = (id: string, updatedFields: Partial<AlarmItem>) => {
    setAlarms((prev) =>
      prev.map((a) => (a.id === id ? { ...a, ...updatedFields } : a))
    );
  };

  const toggleAlarm = (id: string) => {
    setAlarms((prev) =>
      prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a))
    );
  };

  const deleteAlarm = (id: string) => {
    setAlarms((prev) => prev.filter((a) => a.id !== id));
  };

  const testSound = (sound: AlarmSoundType) => {
    playAlarmSoundOnce(sound);
  };

  return (
    <AlarmContext.Provider
      value={{
        alarms,
        ringingAlarm,
        notificationPermission,
        addAlarm,
        updateAlarm,
        toggleAlarm,
        deleteAlarm,
        dismissRingingAlarm,
        snoozeRingingAlarm,
        requestNotificationPermission,
        testSound,
      }}
    >
      {children}

      {/* GLOBAL RINGING ALARM MODAL OVERLAY */}
      {ringingAlarm && (
        <div
          id="global-ringing-alarm-overlay"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xl animate-fade-in"
        >
          <div className="glass p-6 sm:p-8 rounded-3xl border border-sky-400/50 shadow-[0_0_80px_rgba(56,189,248,0.3)] max-w-sm w-full text-center space-y-5 relative">
            <button
              onClick={dismissRingingAlarm}
              className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition-all cursor-pointer min-w-[44px] min-h-[44px] flex items-center justify-center"
              title="Dismiss"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-20 h-20 rounded-full bg-sky-500/20 border-2 border-sky-400 flex items-center justify-center mx-auto animate-bounce shadow-lg shadow-sky-500/30">
              <Bell className="w-10 h-10 text-sky-400" />
            </div>

            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-sky-400/80 mb-1">
                ALARM RINGING
              </div>
              <h3 className="text-4xl font-extrabold text-white tracking-tight font-mono">
                {formatAlarmTimeDisplay(ringingAlarm.time).timeString}{' '}
                <span className="text-xl text-sky-400">
                  {formatAlarmTimeDisplay(ringingAlarm.time).period || ''}
                </span>
              </h3>
              <p className="text-base font-semibold text-sky-200 mt-2">
                {ringingAlarm.label || 'Alarm'}
              </p>
            </div>

            <div className="space-y-2.5 pt-2">
              <div className="text-[10px] font-bold uppercase tracking-widest text-white/40">
                Snooze Options
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[5, 10, 15].map((mins) => (
                  <button
                    key={mins}
                    onClick={() => snoozeRingingAlarm(mins)}
                    className="py-2.5 px-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-white/10 transition-all cursor-pointer min-h-[44px]"
                  >
                    +{mins}m
                  </button>
                ))}
              </div>

              <button
                onClick={dismissRingingAlarm}
                className="w-full py-3 px-6 rounded-2xl text-sm font-extrabold bg-sky-500 hover:bg-sky-400 text-[#05060B] shadow-lg shadow-sky-500/30 transition-all cursor-pointer min-h-[48px] mt-3"
              >
                Dismiss Alarm
              </button>
            </div>
          </div>
        </div>
      )}
    </AlarmContext.Provider>
  );
};

export const useAlarmContext = (): AlarmContextType => {
  const context = useContext(AlarmContext);
  if (!context) {
    throw new Error('useAlarmContext must be used within an AlarmProvider');
  }
  return context;
};
