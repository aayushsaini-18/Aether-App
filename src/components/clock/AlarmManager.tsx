import React, { useState } from 'react';
import {
  Bell,
  Plus,
  Trash2,
  Edit3,
  Clock,
  Volume2,
  VolumeX,
  Vibrate,
  Check,
  AlertTriangle,
  Info,
  ShieldCheck,
  X,
  Play,
  RotateCcw,
  Smartphone,
  ExternalLink,
  Copy,
} from 'lucide-react';
import { useAlarmContext } from '../../context/AlarmContext';
import {
  AlarmItem,
  AlarmSoundType,
  ALARM_SOUND_OPTIONS,
  DayOfWeek,
  DAY_NAMES,
} from '../../types/alarm';
import {
  formatRepeatDays,
  formatAlarmTimeDisplay,
  convertTo24HourTime,
  getAlarmCountdownText,
  detectPlatform,
  openNativeClockAlarm,
  NativeClockResult,
} from '../../utils/alarmUtils';

export const AlarmManager: React.FC<{ is24Hour?: boolean }> = ({ is24Hour = false }) => {
  const {
    alarms,
    notificationPermission,
    addAlarm,
    updateAlarm,
    toggleAlarm,
    deleteAlarm,
    requestNotificationPermission,
    testSound,
  } = useAlarmContext();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form State
  const [formHour, setFormHour] = useState<number>(7);
  const [formMinute, setFormMinute] = useState<number>(30);
  const [formAmpm, setFormAmpm] = useState<'AM' | 'PM'>('AM');
  const [formTime24, setFormTime24] = useState<string>('07:30');
  const [formLabel, setFormLabel] = useState<string>('');
  const [formRepeatDays, setFormRepeatDays] = useState<DayOfWeek[]>([1, 2, 3, 4, 5]);
  const [formSound, setFormSound] = useState<AlarmSoundType>('aether');
  const [formVibrate, setFormVibrate] = useState<boolean>(true);

  // Native Device Clock State
  const [nativeResult, setNativeResult] = useState<NativeClockResult | null>(null);
  const [copiedTime, setCopiedTime] = useState<boolean>(false);
  const [lastTargetTime, setLastTargetTime] = useState<string>('07:30');
  const [lastTargetLabel, setLastTargetLabel] = useState<string>('Alarm');

  // Trigger Native Alarm Sync
  const handleTriggerNativeClock = (time24: string, label: string) => {
    setLastTargetTime(time24);
    setLastTargetLabel(label || 'Alarm');
    const result = openNativeClockAlarm(time24, label);
    setNativeResult(result);
  };

  // Copy Alarm Time to Clipboard
  const handleCopyAlarmInfo = (time24: string, label: string) => {
    const formatted = formatAlarmTimeDisplay(time24, is24Hour);
    const textToCopy = `${formatted.timeString} ${formatted.period || ''} (${label || 'Alarm'})`;
    navigator.clipboard?.writeText(textToCopy);
    setCopiedTime(true);
    setTimeout(() => setCopiedTime(false), 2000);
  };

  // Open Form for Creation
  const handleOpenCreateForm = () => {
    setEditingId(null);
    const now = new Date();
    const curH = now.getHours();
    const curM = now.getMinutes();

    let h12 = curH % 12;
    if (h12 === 0) h12 = 12;
    const ampm = curH >= 12 ? 'PM' : 'AM';

    setFormHour(h12);
    setFormMinute(curM);
    setFormAmpm(ampm);
    setFormTime24(`${curH.toString().padStart(2, '0')}:${curM.toString().padStart(2, '0')}`);
    setFormLabel('');
    setFormRepeatDays([1, 2, 3, 4, 5]); // Default weekdays
    setFormSound('aether');
    setFormVibrate(true);
    setIsFormOpen(true);
  };

  // Open Form for Editing
  const handleOpenEditForm = (alarm: AlarmItem) => {
    setEditingId(alarm.id);

    const [hStr, mStr] = alarm.time.split(':');
    const h24 = parseInt(hStr, 10);
    const m = parseInt(mStr, 10);

    let h12 = h24 % 12;
    if (h12 === 0) h12 = 12;
    const ampm = h24 >= 12 ? 'PM' : 'AM';

    setFormHour(h12);
    setFormMinute(m);
    setFormAmpm(ampm);
    setFormTime24(alarm.time);
    setFormLabel(alarm.label);
    setFormRepeatDays(alarm.repeatDays || []);
    setFormSound(alarm.sound || 'aether');
    setFormVibrate(alarm.vibrate ?? true);
    setIsFormOpen(true);
  };

  // Toggle Day Selection in Form
  const handleToggleDay = (day: DayOfWeek) => {
    if (formRepeatDays.includes(day)) {
      setFormRepeatDays(formRepeatDays.filter((d) => d !== day));
    } else {
      setFormRepeatDays([...formRepeatDays, day]);
    }
  };

  // Set Preset Repeat Group
  const handleSetPresetRepeat = (preset: 'once' | 'everyday' | 'weekdays' | 'weekends') => {
    if (preset === 'once') setFormRepeatDays([]);
    else if (preset === 'everyday') setFormRepeatDays([0, 1, 2, 3, 4, 5, 6]);
    else if (preset === 'weekdays') setFormRepeatDays([1, 2, 3, 4, 5]);
    else if (preset === 'weekends') setFormRepeatDays([0, 6]);
  };

  // Save Alarm (Create or Update)
  const handleSaveAlarm = (e: React.FormEvent, openPhoneClock: boolean = false) => {
    e.preventDefault();

    let finalTime = formTime24;
    if (!is24Hour) {
      finalTime = convertTo24HourTime(formHour, formMinute, formAmpm);
    }

    const labelClean = formLabel.trim() || 'Alarm';

    const alarmPayload = {
      time: finalTime,
      label: labelClean,
      enabled: true,
      repeatDays: formRepeatDays,
      sound: formSound,
      vibrate: formVibrate,
    };

    if (editingId) {
      updateAlarm(editingId, alarmPayload);
    } else {
      addAlarm(alarmPayload);
    }

    setIsFormOpen(false);

    if (openPhoneClock) {
      handleTriggerNativeClock(finalTime, labelClean);
    }
  };

  const activeCount = alarms.filter((a) => a.enabled).length;
  const currentPlatform = detectPlatform();

  return (
    <div id="aether-alarm-manager" className="space-y-6 w-full">
      {/* 1. TOP HEADER & PERMISSION STATUS */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/[0.03] p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-white/10">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-sky-500/20 border border-sky-400/40 text-sky-400">
              <Bell className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-extrabold text-white tracking-wide">AETHER ALARMS</h3>
            <span className="px-2.5 py-1 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30 text-[10px] font-bold">
              {activeCount} Active
            </span>
          </div>
          <p className="text-xs text-white/60 font-medium">
            Accurate device-time alarms with custom soundscapes, phone clock sync & background alerts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleOpenCreateForm}
            className="min-h-[48px] px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold bg-sky-500 hover:bg-sky-400 text-[#05060B] shadow-lg shadow-sky-500/25 transition-all cursor-pointer flex items-center justify-center gap-2 shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Set New Alarm</span>
          </button>
        </div>
      </div>

      {/* 2. NOTIFICATION PERMISSION & NATIVE CLOCK STATUS NOTICE */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Permission Card */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-white/[0.02] border border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {notificationPermission === 'granted' ? (
              <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
            ) : (
              <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">
                {notificationPermission === 'granted'
                  ? 'System Notifications Active'
                  : notificationPermission === 'denied'
                  ? 'Notifications Blocked'
                  : 'Desktop Notifications Disabled'}
              </div>
              <div className="text-[11px] text-white/50 font-medium truncate">
                {notificationPermission === 'granted'
                  ? 'Alarms will pop up even if tab is in background'
                  : 'Requires browser permission to alert in background'}
              </div>
            </div>
          </div>

          {notificationPermission !== 'granted' && notificationPermission !== 'unsupported' && (
            <button
              onClick={requestNotificationPermission}
              className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-white/10 hover:bg-white/20 text-sky-300 border border-white/10 transition-all cursor-pointer shrink-0 min-h-[38px]"
            >
              Enable
            </button>
          )}
        </div>

        {/* Native Clock Integration Status Card */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-white/[0.02] border border-white/10 flex items-start gap-3">
          <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-400/20 shrink-0">
            <Smartphone className="w-4 h-4" />
          </div>
          <div className="text-[11px] text-white/60 font-medium leading-relaxed">
            <strong className="text-white font-semibold">Phone Clock Integration:</strong>{' '}
            {currentPlatform === 'android' ? (
              <span>
                Android Chrome supported. Tap <strong className="text-sky-300">Open in Phone Clock</strong> on any alarm to open your device Clock app with pre-filled time.
              </span>
            ) : currentPlatform === 'ios' ? (
              <span>
                iOS browser security restricts direct system alarm setting. AETHER Web Alarm is active as a live backup in your tab.
              </span>
            ) : (
              <span>
                Native phone clock sync triggers Android device Clock apps. On desktop, AETHER Web Alarm + Browser Notifications provide reliable alerts.
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 3. ALARM CREATION / EDIT MODAL FORM */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xl animate-fade-in overflow-y-auto">
          <div className="glass p-5 sm:p-7 rounded-3xl border border-white/20 shadow-2xl max-w-lg w-full space-y-5 relative my-auto">
            <button
              onClick={() => setIsFormOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition-all cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-sky-500/20 border border-sky-400/40 text-sky-400">
                <Clock className="w-5 h-5" />
              </div>
              <h4 className="text-lg font-bold text-white">
                {editingId ? 'Edit Alarm' : 'Create New Alarm'}
              </h4>
            </div>

            <form onSubmit={(e) => handleSaveAlarm(e, false)} className="space-y-5">
              {/* Time Selector */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-white/50">
                  Alarm Time
                </label>

                {!is24Hour ? (
                  <div className="flex items-center justify-center gap-2 bg-white/[0.03] p-3 rounded-2xl border border-white/10">
                    <div className="flex flex-col items-center">
                      <span className="text-[9px] uppercase text-white/40 mb-1">Hour</span>
                      <select
                        value={formHour}
                        onChange={(e) => setFormHour(parseInt(e.target.value, 10))}
                        className="min-h-[44px] px-3 py-2 bg-white/10 border border-white/10 rounded-xl font-mono text-xl font-bold text-white focus:outline-none focus:border-sky-400 cursor-pointer"
                      >
                        {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                          <option key={h} value={h} className="bg-[#0b101d] text-white">
                            {h.toString().padStart(2, '0')}
                          </option>
                        ))}
                      </select>
                    </div>

                    <span className="text-2xl font-bold text-white pt-3">:</span>

                    <div className="flex flex-col items-center">
                      <span className="text-[9px] uppercase text-white/40 mb-1">Minute</span>
                      <select
                        value={formMinute}
                        onChange={(e) => setFormMinute(parseInt(e.target.value, 10))}
                        className="min-h-[44px] px-3 py-2 bg-white/10 border border-white/10 rounded-xl font-mono text-xl font-bold text-white focus:outline-none focus:border-sky-400 cursor-pointer"
                      >
                        {Array.from({ length: 60 }, (_, i) => i).map((m) => (
                          <option key={m} value={m} className="bg-[#0b101d] text-white">
                            {m.toString().padStart(2, '0')}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col items-center pl-2">
                      <span className="text-[9px] uppercase text-white/40 mb-1">AM/PM</span>
                      <div className="flex p-1 rounded-xl bg-white/10 border border-white/10">
                        <button
                          type="button"
                          onClick={() => setFormAmpm('AM')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all min-h-[36px] ${
                            formAmpm === 'AM'
                              ? 'bg-sky-500 text-[#05060B]'
                              : 'text-white/60 hover:text-white'
                          }`}
                        >
                          AM
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormAmpm('PM')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all min-h-[36px] ${
                            formAmpm === 'PM'
                              ? 'bg-sky-500 text-[#05060B]'
                              : 'text-white/60 hover:text-white'
                          }`}
                        >
                          PM
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <input
                    type="time"
                    value={formTime24}
                    onChange={(e) => setFormTime24(e.target.value)}
                    required
                    className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl bg-white/10 border border-white/10 font-mono text-xl font-bold text-white focus:outline-none focus:border-sky-400"
                  />
                )}
              </div>

              {/* Alarm Label */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-white/50">
                  Alarm Label
                </label>
                <input
                  type="text"
                  placeholder="e.g. Morning Workout, Take Medicine..."
                  value={formLabel}
                  onChange={(e) => setFormLabel(e.target.value)}
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-xs font-semibold text-white placeholder-white/40 focus:outline-none focus:border-sky-400"
                />

                {/* Quick Presets */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {['Morning Wakeup', 'Workout', 'Medication', 'Work Shift', 'Tea Time'].map(
                    (tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setFormLabel(tag)}
                        className="px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-white/5 hover:bg-white/15 text-white/70 border border-white/10 transition-all cursor-pointer"
                      >
                        + {tag}
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Repeat Days */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-white/50">
                    Repeat Schedule
                  </label>
                  <span className="text-[11px] text-sky-400 font-bold">
                    {formatRepeatDays(formRepeatDays)}
                  </span>
                </div>

                {/* Preset Pills */}
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'once', label: 'Once' },
                    { id: 'everyday', label: 'Everyday' },
                    { id: 'weekdays', label: 'Weekdays' },
                    { id: 'weekends', label: 'Weekends' },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSetPresetRepeat(p.id as any)}
                      className="px-3 py-1 rounded-full text-[11px] font-semibold bg-white/5 hover:bg-sky-500/20 text-white/80 hover:text-sky-300 border border-white/10 transition-all cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                {/* Day Buttons */}
                <div className="grid grid-cols-7 gap-1.5 pt-1">
                  {DAY_NAMES.map((d) => {
                    const selected = formRepeatDays.includes(d.day);
                    return (
                      <button
                        key={d.day}
                        type="button"
                        onClick={() => handleToggleDay(d.day)}
                        className={`min-h-[40px] py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          selected
                            ? 'bg-sky-500/20 border-sky-400/60 text-sky-300 shadow-sm'
                            : 'bg-white/5 border-white/10 text-white/40 hover:text-white'
                        }`}
                      >
                        {d.short}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sound & Vibration Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {/* Sound Selector */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-white/50">
                    Alarm Tone
                  </label>
                  <div className="flex items-center gap-1.5">
                    <select
                      value={formSound}
                      onChange={(e) => setFormSound(e.target.value as AlarmSoundType)}
                      className="flex-1 min-h-[44px] px-3 py-2 bg-white/10 border border-white/10 rounded-xl text-xs font-semibold text-white focus:outline-none focus:border-sky-400 cursor-pointer"
                    >
                      {ALARM_SOUND_OPTIONS.map((s) => (
                        <option key={s.id} value={s.id} className="bg-[#0b101d] text-white">
                          {s.label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => testSound(formSound)}
                      className="p-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-300 min-h-[44px] min-w-[44px] flex items-center justify-center transition-all cursor-pointer shrink-0"
                      title="Preview Sound"
                    >
                      <Play className="w-4 h-4 fill-current" />
                    </button>
                  </div>
                </div>

                {/* Vibration Toggle */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-white/50">
                    Vibration
                  </label>
                  <button
                    type="button"
                    onClick={() => setFormVibrate(!formVibrate)}
                    className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border flex items-center justify-between text-xs font-bold transition-all cursor-pointer ${
                      formVibrate
                        ? 'bg-sky-500/20 border-sky-400/50 text-sky-300'
                        : 'bg-white/5 border-white/10 text-white/40'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Vibrate className="w-4 h-4" />
                      <span>{formVibrate ? 'Vibration On' : 'Vibration Off'}</span>
                    </div>
                    {formVibrate && <Check className="w-4 h-4 text-sky-400" />}
                  </button>
                </div>
              </div>

              {/* Submit Controls & Device Integration */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={(e) => handleSaveAlarm(e, true)}
                  className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-sky-500/20 text-sky-300 border border-sky-400/30 transition-all cursor-pointer flex items-center justify-center gap-2"
                  title="Save alarm in AETHER and open phone's Clock app to pre-fill"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>Save & Open Phone Clock</span>
                </button>

                <div className="flex items-center justify-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold bg-white/5 hover:bg-white/15 text-white/80 border border-white/10 transition-all cursor-pointer min-h-[44px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl text-xs font-extrabold bg-sky-500 hover:bg-sky-400 text-[#05060B] shadow-lg shadow-sky-500/25 transition-all cursor-pointer min-h-[44px]"
                  >
                    {editingId ? 'Save Changes' : 'Create Alarm'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. NATIVE DEVICE CLOCK FEEDBACK MODAL */}
      {nativeResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="glass p-6 sm:p-7 rounded-3xl border border-sky-400/40 shadow-2xl max-w-md w-full space-y-4 relative text-center">
            <button
              onClick={() => setNativeResult(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition-all cursor-pointer min-w-[36px] min-h-[36px] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-14 h-14 rounded-2xl bg-sky-500/20 border border-sky-400/50 text-sky-400 flex items-center justify-center mx-auto">
              <Smartphone className="w-7 h-7" />
            </div>

            <div className="space-y-1">
              <h4 className="text-base sm:text-lg font-extrabold text-white">
                {nativeResult.platform === 'android'
                  ? 'Opening Android Clock App'
                  : nativeResult.platform === 'ios'
                  ? 'iOS Device Restriction'
                  : 'Desktop Browser Notice'}
              </h4>
              <p className="text-xs text-white/60 font-medium leading-relaxed px-2">
                {nativeResult.message}
              </p>
            </div>

            {/* Time Card Summary */}
            <div className="p-3 bg-white/5 rounded-2xl border border-white/10 flex items-center justify-between gap-3 text-left">
              <div>
                <div className="text-[10px] uppercase font-bold text-white/40">Target Time</div>
                <div className="text-lg font-mono font-extrabold text-sky-400">
                  {formatAlarmTimeDisplay(lastTargetTime, is24Hour).timeString}{' '}
                  {formatAlarmTimeDisplay(lastTargetTime, is24Hour).period || ''}
                </div>
                <div className="text-xs font-semibold text-white/70">{lastTargetLabel}</div>
              </div>

              <button
                onClick={() => handleCopyAlarmInfo(lastTargetTime, lastTargetLabel)}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-sky-300 border border-white/10 transition-all flex items-center gap-1.5 shrink-0 cursor-pointer min-h-[40px]"
              >
                {copiedTime ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copiedTime ? 'Copied' : 'Copy Time'}</span>
              </button>
            </div>

            {/* Platform Notes */}
            {nativeResult.platform === 'android' && (
              <div className="p-3 rounded-2xl bg-sky-500/10 border border-sky-400/20 text-[11px] text-sky-200 font-medium text-left leading-relaxed">
                <strong className="text-white font-bold block mb-0.5">Confirmation Required:</strong>
                Android Clock app receives the pre-filled time ({formatAlarmTimeDisplay(lastTargetTime, is24Hour).timeString}). You must tap <strong>Save</strong> in your Android Clock app to save the system alarm.
              </div>
            )}

            {nativeResult.platform === 'ios' && (
              <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-200 font-medium text-left leading-relaxed">
                <strong className="text-white font-bold block mb-0.5">iOS Background Alert Active:</strong>
                AETHER Web Alarm is active with chime and browser notifications. For native iOS system alarms, open the iOS Clock app manually.
              </div>
            )}

            <div className="pt-2 flex items-center justify-center gap-3">
              <button
                onClick={() => setNativeResult(null)}
                className="w-full py-2.5 rounded-xl text-xs font-extrabold bg-sky-500 hover:bg-sky-400 text-[#05060B] shadow-lg shadow-sky-500/20 transition-all cursor-pointer min-h-[44px]"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. ACTIVE ALARMS CARDS LIST */}
      <div className="space-y-3">
        {alarms.length === 0 ? (
          <div className="glass p-8 rounded-3xl border border-white/10 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-white/30">
              <Bell className="w-6 h-6" />
            </div>
            <div className="text-sm font-bold text-white">No Alarms Configured</div>
            <p className="text-xs text-white/50 max-w-sm mx-auto font-medium">
              You haven&apos;t created any alarms yet. Click &quot;Set New Alarm&quot; to configure your first alarm.
            </p>
            <button
              onClick={handleOpenCreateForm}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-sky-500/20 text-sky-300 border border-sky-400/30 hover:bg-sky-500/30 transition-all cursor-pointer min-h-[40px]"
            >
              + Create First Alarm
            </button>
          </div>
        ) : (
          alarms.map((alarm) => {
            const timeFormatted = formatAlarmTimeDisplay(alarm.time, is24Hour);
            const repeatText = formatRepeatDays(alarm.repeatDays);
            const countdownText = getAlarmCountdownText(alarm);

            return (
              <div
                key={alarm.id}
                className={`glass p-4 sm:p-5 rounded-2xl sm:rounded-3xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  alarm.enabled
                    ? 'bg-white/[0.04] border-sky-400/30 shadow-lg shadow-sky-500/5'
                    : 'bg-white/[0.015] border-white/5 opacity-60'
                }`}
              >
                {/* Left Section: Time & Info */}
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  {/* Enable / Disable Toggle Button */}
                  <button
                    onClick={() => toggleAlarm(alarm.id)}
                    className={`min-w-[48px] min-h-[48px] flex items-center justify-center rounded-2xl border transition-all cursor-pointer shrink-0 mt-0.5 sm:mt-0 ${
                      alarm.enabled
                        ? 'bg-sky-500/20 border-sky-400/50 text-sky-400 shadow-md shadow-sky-500/20'
                        : 'bg-white/5 border-white/10 text-white/30'
                    }`}
                    title={alarm.enabled ? 'Disable alarm' : 'Enable alarm'}
                  >
                    <Bell className="w-5 h-5" />
                  </button>

                  <div className="min-w-0 space-y-1">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                        {timeFormatted.timeString}
                      </span>
                      {timeFormatted.period && (
                        <span className="text-xs sm:text-sm font-bold text-sky-400 uppercase">
                          {timeFormatted.period}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-white/70">
                      <span className="text-white font-bold truncate max-w-[180px] sm:max-w-[240px]">
                        {alarm.label || 'Alarm'}
                      </span>
                      <span className="text-white/20">•</span>
                      <span className="px-2 py-0.5 rounded-md bg-white/5 text-white/60 border border-white/10 text-[10px] font-bold">
                        {repeatText}
                      </span>
                      {alarm.sound && (
                        <span className="px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-300 border border-sky-400/20 text-[10px] font-bold capitalize">
                          {alarm.sound}
                        </span>
                      )}
                    </div>

                    {/* Next Alarm Countdown Pill */}
                    {alarm.enabled && (
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-sky-300/90 pt-0.5">
                        <Clock className="w-3 h-3 text-sky-400" />
                        <span>{countdownText}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Section: Action Controls */}
                <div className="flex items-center justify-end gap-2 border-t sm:border-t-0 border-white/10 pt-3 sm:pt-0 shrink-0 flex-wrap">
                  {/* Phone Clock Sync Button */}
                  <button
                    onClick={() => handleTriggerNativeClock(alarm.time, alarm.label)}
                    className="px-3 py-2 rounded-xl bg-white/5 hover:bg-sky-500/20 text-sky-300 hover:text-sky-200 border border-white/10 hover:border-sky-400/40 transition-all cursor-pointer min-h-[40px] flex items-center gap-1.5 text-xs font-semibold"
                    title="Open in Phone Clock app"
                  >
                    <Smartphone className="w-4 h-4 text-sky-400" />
                    <span className="hidden sm:inline">Open in Phone Clock</span>
                    <span className="sm:hidden">Phone Clock</span>
                  </button>

                  <button
                    onClick={() => testSound(alarm.sound)}
                    className="p-2.5 rounded-xl bg-white/5 hover:bg-white/15 text-white/60 hover:text-sky-300 transition-all cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
                    title="Preview sound"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => handleOpenEditForm(alarm)}
                    className="p-2.5 rounded-xl bg-white/5 hover:bg-white/15 text-white/60 hover:text-white transition-all cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
                    title="Edit alarm"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => deleteAlarm(alarm.id)}
                    className="p-2.5 rounded-xl bg-white/5 hover:bg-rose-500/20 text-white/40 hover:text-rose-400 transition-all cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
                    title="Delete alarm"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
