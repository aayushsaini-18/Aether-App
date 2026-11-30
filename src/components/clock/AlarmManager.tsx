import React, { useState } from 'react';
import {
  Bell,
  Plus,
  Trash2,
  Edit3,
  Clock,
  Volume2,
  Vibrate,
  Check,
  AlertTriangle,
  ShieldCheck,
  X,
  Play,
  Smartphone,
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

  const [formHour, setFormHour] = useState<number>(7);
  const [formMinute, setFormMinute] = useState<number>(30);
  const [formAmpm, setFormAmpm] = useState<'AM' | 'PM'>('AM');
  const [formTime24, setFormTime24] = useState<string>('07:30');
  const [formLabel, setFormLabel] = useState<string>('');
  const [formRepeatDays, setFormRepeatDays] = useState<DayOfWeek[]>([1, 2, 3, 4, 5]);
  const [formSound, setFormSound] = useState<AlarmSoundType>('aether');
  const [formVibrate, setFormVibrate] = useState<boolean>(true);

  const [nativeResult, setNativeResult] = useState<NativeClockResult | null>(null);
  const [copiedTime, setCopiedTime] = useState<boolean>(false);
  const [lastTargetTime, setLastTargetTime] = useState<string>('07:30');
  const [lastTargetLabel, setLastTargetLabel] = useState<string>('Alarm');

  const handleTriggerNativeClock = (time24: string, label: string) => {
    setLastTargetTime(time24);
    setLastTargetLabel(label || 'Alarm');
    const result = openNativeClockAlarm(time24, label);
    setNativeResult(result);
  };

  const handleCopyAlarmInfo = (time24: string, label: string) => {
    const formatted = formatAlarmTimeDisplay(time24, is24Hour);
    const textToCopy = `${formatted.timeString} ${formatted.period || ''} (${label || 'Alarm'})`;
    navigator.clipboard?.writeText(textToCopy);
    setCopiedTime(true);
    setTimeout(() => setCopiedTime(false), 2000);
  };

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
    setFormRepeatDays([1, 2, 3, 4, 5]);
    setFormSound('aether');
    setFormVibrate(true);
    setIsFormOpen(true);
  };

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

  const handleToggleDay = (day: DayOfWeek) => {
    if (formRepeatDays.includes(day)) {
      setFormRepeatDays(formRepeatDays.filter((d) => d !== day));
    } else {
      setFormRepeatDays([...formRepeatDays, day]);
    }
  };

  const handleSetPresetRepeat = (preset: 'once' | 'everyday' | 'weekdays' | 'weekends') => {
    if (preset === 'once') setFormRepeatDays([]);
    else if (preset === 'everyday') setFormRepeatDays([0, 1, 2, 3, 4, 5, 6]);
    else if (preset === 'weekdays') setFormRepeatDays([1, 2, 3, 4, 5]);
    else if (preset === 'weekends') setFormRepeatDays([0, 6]);
  };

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
    <div id="aether-alarm-manager" className="space-y-5 w-full">
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="weather-mono-label mb-0">Alarms ({activeCount} Active)</span>
        </div>
        <button
          type="button"
          onClick={handleOpenCreateForm}
          className="px-4 py-2 bg-[#F2B866] hover:bg-[#F7CA86] text-[#071120] font-bold rounded-lg font-mono text-[10px] uppercase tracking-[0.12em] flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Alarm</span>
        </button>
      </div>

      {/* Permission notice */}
      <div className="p-3 bg-white/[0.06] border border-white/12 rounded-xl flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          {notificationPermission === 'granted' ? (
            <ShieldCheck className="w-4 h-4 text-[#F2B866] shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-[#F2B866] shrink-0" />
          )}
          <span className="text-white/80 truncate">
            {notificationPermission === 'granted'
              ? 'Browser alerts active'
              : currentPlatform === 'android'
              ? 'Web & Android Clock sync ready'
              : 'Enable browser notifications for background alerts'}
          </span>
        </div>
        {notificationPermission !== 'granted' && notificationPermission !== 'unsupported' && (
          <button
            type="button"
            onClick={requestNotificationPermission}
            className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#F2B866] hover:text-white shrink-0 cursor-pointer"
          >
            Enable
          </button>
        )}
      </div>

      {/* Form Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040B16]/75 backdrop-blur-md overflow-y-auto">
          <div className="bg-[#081529]/95 backdrop-blur-2xl border border-white/18 p-6 sm:p-7 rounded-2xl shadow-2xl max-w-lg w-full space-y-5 relative my-auto text-white">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="absolute top-4 right-4 p-2 text-white/50 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <span className="weather-mono-label">Alarm Configuration</span>
              <h4 className="font-display text-2xl font-semibold text-white">
                {editingId ? 'Edit Alarm' : 'Create New Alarm'}
              </h4>
            </div>

            <form onSubmit={(e) => handleSaveAlarm(e, false)} className="space-y-5">
              <div className="space-y-2">
                <label className="weather-mono-label block">Time</label>
                {!is24Hour ? (
                  <div className="flex items-center justify-center gap-2 bg-white/[0.06] p-3 border border-white/12 rounded-xl">
                    <select
                      value={formHour}
                      onChange={(e) => setFormHour(parseInt(e.target.value, 10))}
                      className="min-h-[40px] px-3 py-1.5 bg-[#0C1D36] border border-white/18 rounded-lg font-mono text-lg font-bold text-white cursor-pointer"
                    >
                      {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                        <option key={h} value={h} className="bg-[#0C1D36] text-white">
                          {h.toString().padStart(2, '0')}
                        </option>
                      ))}
                    </select>
                    <span className="font-mono font-bold text-white/70">:</span>
                    <select
                      value={formMinute}
                      onChange={(e) => setFormMinute(parseInt(e.target.value, 10))}
                      className="min-h-[40px] px-3 py-1.5 bg-[#0C1D36] border border-white/18 rounded-lg font-mono text-lg font-bold text-white cursor-pointer"
                    >
                      {Array.from({ length: 60 }, (_, i) => i).map((m) => (
                        <option key={m} value={m} className="bg-[#0C1D36] text-white">
                          {m.toString().padStart(2, '0')}
                        </option>
                      ))}
                    </select>
                    <div className="flex border border-white/18 rounded-lg overflow-hidden ml-2">
                      {(['AM', 'PM'] as const).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setFormAmpm(p)}
                          className={`px-3 py-2 font-mono text-xs font-bold cursor-pointer transition-colors ${
                            formAmpm === p
                              ? 'bg-[#F2B866] text-[#071120]'
                              : 'bg-[#0C1D36] text-white/65 hover:text-white'
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <input
                    type="time"
                    value={formTime24}
                    onChange={(e) => setFormTime24(e.target.value)}
                    required
                    className="w-full min-h-[44px] px-4 py-2 bg-white/[0.08] border border-white/18 rounded-xl font-mono text-xl font-bold text-white"
                  />
                )}
              </div>

              <div className="space-y-2">
                <label className="weather-mono-label block">Label</label>
                <input
                  type="text"
                  placeholder="e.g. Morning Workout, Medication..."
                  value={formLabel}
                  onChange={(e) => setFormLabel(e.target.value)}
                  className="w-full border-b border-white/25 focus:border-[#F2B866] bg-transparent py-2 text-sm text-white placeholder:text-white/40 focus:outline-none"
                />
                <div className="flex flex-wrap gap-3 pt-1">
                  {['Morning Wakeup', 'Workout', 'Medication', 'Work Shift'].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setFormLabel(tag)}
                      className="font-mono text-[10px] text-white/65 hover:text-[#F2B866] cursor-pointer"
                    >
                      + {tag}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="weather-mono-label mb-0">Repeat</label>
                  <span className="font-mono text-[10px] text-[#F2B866]">
                    {formatRepeatDays(formRepeatDays)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-3 text-xs">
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
                      className="font-mono text-[11px] underline underline-offset-4 decoration-white/20 text-white/75 hover:text-[#F2B866] cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1.5 pt-1">
                  {DAY_NAMES.map((d) => {
                    const selected = formRepeatDays.includes(d.day);
                    return (
                      <button
                        key={d.day}
                        type="button"
                        onClick={() => handleToggleDay(d.day)}
                        className={`min-h-[38px] font-mono text-[11px] font-bold border rounded-lg transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#F2B866] border-[#F2B866] text-[#071120]'
                            : 'bg-white/[0.06] border-white/14 text-white/60 hover:text-white'
                        }`}
                      >
                        {d.short}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="weather-mono-label block">Tone</label>
                  <div className="flex items-center gap-1.5">
                    <select
                      value={formSound}
                      onChange={(e) => setFormSound(e.target.value as AlarmSoundType)}
                      className="flex-1 min-h-[40px] px-3 bg-[#0C1D36] border border-white/18 rounded-lg text-xs text-white cursor-pointer"
                    >
                      {ALARM_SOUND_OPTIONS.map((s) => (
                        <option key={s.id} value={s.id} className="bg-[#0C1D36] text-white">
                          {s.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => testSound(formSound)}
                      className="min-h-[40px] min-w-[40px] bg-white/[0.08] border border-white/18 hover:border-[#F2B866] rounded-lg flex items-center justify-center text-white cursor-pointer"
                      title="Preview Sound"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="weather-mono-label block">Haptics</label>
                  <button
                    type="button"
                    onClick={() => setFormVibrate(!formVibrate)}
                    className={`w-full min-h-[40px] px-3 border rounded-lg flex items-center justify-between text-xs font-medium cursor-pointer transition-colors ${
                      formVibrate
                        ? 'bg-[#F2B866]/14 border-[#F2B866]/60 text-white'
                        : 'bg-white/[0.05] border-white/15 text-white/55'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Vibrate className="w-3.5 h-3.5" />
                      {formVibrate ? 'Vibration On' : 'Vibration Off'}
                    </span>
                    {formVibrate && <Check className="w-3.5 h-3.5 text-[#F2B866]" />}
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-3 border-t border-white/12">
                <button
                  type="button"
                  onClick={(e) => handleSaveAlarm(e, true)}
                  className="px-3.5 py-2.5 bg-white/[0.06] border border-white/18 hover:border-[#F2B866] rounded-lg text-[10px] font-mono uppercase tracking-[0.1em] text-white flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Smartphone className="w-3.5 h-3.5 text-[#F2B866]" />
                  <span>Save &amp; Phone Clock</span>
                </button>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="px-4 py-2.5 border border-white/18 hover:bg-white/[0.08] rounded-lg text-[10px] font-mono uppercase tracking-[0.1em] text-white/75 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-[#F2B866] hover:bg-[#F7CA86] text-[#071120] rounded-lg text-[10px] font-mono uppercase tracking-[0.12em] font-bold cursor-pointer"
                  >
                    {editingId ? 'Save' : 'Create'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Native Device Clock Feedback */}
      {nativeResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040B16]/75 backdrop-blur-md">
          <div className="bg-[#081529]/95 backdrop-blur-2xl border border-white/18 p-6 rounded-2xl shadow-2xl max-w-md w-full space-y-4 relative text-center text-white">
            <button
              type="button"
              onClick={() => setNativeResult(null)}
              className="absolute top-4 right-4 p-1.5 text-white/50 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <Smartphone className="w-7 h-7 text-[#F2B866] mx-auto" />
            <h4 className="font-display text-2xl font-semibold">
              {nativeResult.platform === 'android'
                ? 'Opening Android Clock'
                : nativeResult.platform === 'ios'
                ? 'iOS Device Notice'
                : 'Desktop Browser Notice'}
            </h4>
            <p className="text-xs text-white/70 leading-relaxed">{nativeResult.message}</p>

            <div className="p-3 bg-white/[0.06] border border-white/12 rounded-xl flex items-center justify-between text-left">
              <div>
                <span className="weather-mono-label mb-0">Target Time</span>
                <div className="font-mono text-base font-bold text-white">
                  {formatAlarmTimeDisplay(lastTargetTime, is24Hour).timeString}{' '}
                  {formatAlarmTimeDisplay(lastTargetTime, is24Hour).period || ''}
                </div>
                <div className="text-xs text-white/60">{lastTargetLabel}</div>
              </div>
              <button
                type="button"
                onClick={() => handleCopyAlarmInfo(lastTargetTime, lastTargetLabel)}
                className="px-3 py-2 border border-white/18 hover:border-[#F2B866] rounded-lg font-mono text-[10px] uppercase tracking-[0.1em] flex items-center gap-1.5 cursor-pointer text-white"
              >
                {copiedTime ? <Check className="w-3.5 h-3.5 text-[#F2B866]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedTime ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setNativeResult(null)}
              className="w-full py-2.5 bg-[#F2B866] hover:bg-[#F7CA86] text-[#071120] rounded-lg font-mono text-[11px] uppercase tracking-[0.12em] font-bold cursor-pointer"
            >
              Acknowledge
            </button>
          </div>
        </div>
      )}

      {/* Alarms List */}
      {alarms.length === 0 ? (
        <div className="py-8 text-center border border-white/12 bg-white/[0.04] rounded-xl space-y-3">
          <Bell className="w-5 h-5 text-white/40 mx-auto" />
          <div className="font-display text-xl font-semibold text-white">No Alarms Configured</div>
          <button
            type="button"
            onClick={handleOpenCreateForm}
            className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#F2B866] hover:text-white cursor-pointer"
          >
            + Create First Alarm
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-white/10">
          {alarms.map((alarm) => {
            const timeFormatted = formatAlarmTimeDisplay(alarm.time, is24Hour);
            const repeatText = formatRepeatDays(alarm.repeatDays);
            const countdownText = getAlarmCountdownText(alarm);

            return (
              <li
                key={alarm.id}
                className={`py-4 flex items-center justify-between gap-3 transition-opacity ${
                  alarm.enabled ? 'opacity-100' : 'opacity-45'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleAlarm(alarm.id)}
                    className={`mt-1 w-8 h-8 border rounded-lg flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                      alarm.enabled
                        ? 'bg-[#F2B866] border-[#F2B866] text-[#071120]'
                        : 'bg-white/[0.05] border-white/20 text-white/45'
                    }`}
                    title={alarm.enabled ? 'Disable alarm' : 'Enable alarm'}
                  >
                    <Bell className="w-3.5 h-3.5" />
                  </button>

                  <div className="min-w-0">
                    <div className="flex items-baseline gap-1.5 tabular-nums">
                      <span className="font-mono text-2xl font-bold text-white">
                        {timeFormatted.timeString}
                      </span>
                      {timeFormatted.period && (
                        <span className="font-mono text-xs text-[#F2B866] uppercase">
                          {timeFormatted.period}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-white/80 truncate">
                      {alarm.label || 'Alarm'} ·{' '}
                      <span className="font-mono text-[10px] text-white/55">{repeatText}</span>
                    </div>
                    {alarm.enabled && (
                      <div className="font-mono text-[10px] text-[#F2B866] flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" />
                        <span>{countdownText}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => testSound(alarm.sound)}
                    className="p-2 text-white/45 hover:text-[#F2B866] cursor-pointer"
                    title="Preview sound"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenEditForm(alarm)}
                    className="p-2 text-white/45 hover:text-white cursor-pointer"
                    title="Edit alarm"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteAlarm(alarm.id)}
                    className="p-2 text-white/45 hover:text-rose-300 cursor-pointer"
                    title="Delete alarm"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
