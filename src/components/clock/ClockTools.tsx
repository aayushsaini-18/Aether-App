import React, { useState, useEffect, useRef } from 'react';
import { Timer as TimerIcon, StopCircle, Bell, Play, Pause, RotateCcw, Flag, Volume2 } from 'lucide-react';
import { playAetherChime } from '../../utils/audioChime';
import { AlarmManager } from './AlarmManager';

interface ClockToolsProps {
  is24Hour?: boolean;
}

export const ClockTools: React.FC<ClockToolsProps> = ({ is24Hour = false }) => {
  const [activeTab, setActiveTab] = useState<'stopwatch' | 'timer' | 'alarm'>('stopwatch');

  // ==========================================
  // 1. STOPWATCH STATE
  // ==========================================
  const [swTime, setSwTime] = useState<number>(0); // elapsed milliseconds
  const [swRunning, setSwRunning] = useState<boolean>(false);
  const [swLaps, setSwLaps] = useState<number[]>([]);
  const swRef = useRef<number | null>(null);
  const swStartRef = useRef<number>(0);

  useEffect(() => {
    if (swRunning) {
      swStartRef.current = Date.now() - swTime;
      const interval = setInterval(() => {
        setSwTime(Date.now() - swStartRef.current);
      }, 10);
      return () => clearInterval(interval);
    }
  }, [swRunning]);

  const handleSwToggle = () => setSwRunning(!swRunning);
  const handleSwReset = () => {
    setSwRunning(false);
    setSwTime(0);
    setSwLaps([]);
  };
  const handleSwLap = () => {
    if (swTime > 0) {
      setSwLaps([swTime, ...swLaps]);
    }
  };

  const formatSwTime = (ms: number) => {
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    const hundredths = Math.floor((ms % 1000) / 10);
    return {
      mins: mins.toString().padStart(2, '0'),
      secs: secs.toString().padStart(2, '0'),
      hundredths: hundredths.toString().padStart(2, '0'),
    };
  };

  // ==========================================
  // 2. COUNTDOWN TIMER STATE
  // ==========================================
  const [timerHours, setTimerHours] = useState<number>(0);
  const [timerMinutes, setTimerMinutes] = useState<number>(5);
  const [timerSeconds, setTimerSeconds] = useState<number>(0);

  const [timerTotalSecs, setTimerTotalSecs] = useState<number>(300);
  const [timerRemainingSecs, setTimerRemainingSecs] = useState<number>(300);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [timerFinished, setTimerFinished] = useState<boolean>(false);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timerRunning && timerRemainingSecs > 0) {
      interval = setInterval(() => {
        setTimerRemainingSecs((prev) => {
          if (prev <= 1) {
            setTimerRunning(false);
            setTimerFinished(true);
            playAetherChime();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerRunning, timerRemainingSecs]);

  const handleSetPreset = (mins: number) => {
    setTimerRunning(false);
    setTimerFinished(false);
    setTimerHours(0);
    setTimerMinutes(mins);
    setTimerSeconds(0);
    const total = mins * 60;
    setTimerTotalSecs(total);
    setTimerRemainingSecs(total);
  };

  const handleStartTimer = () => {
    if (timerRemainingSecs <= 0) {
      const total = timerHours * 3600 + timerMinutes * 60 + timerSeconds;
      if (total <= 0) return;
      setTimerTotalSecs(total);
      setTimerRemainingSecs(total);
    }
    setTimerFinished(false);
    setTimerRunning(true);
  };

  const handlePauseTimer = () => setTimerRunning(false);

  const handleResetTimer = () => {
    setTimerRunning(false);
    setTimerFinished(false);
    const total = timerHours * 3600 + timerMinutes * 60 + timerSeconds;
    setTimerTotalSecs(total > 0 ? total : 300);
    setTimerRemainingSecs(total > 0 ? total : 300);
  };

  const formatTimerDisplay = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const timerProgress = timerTotalSecs > 0 ? (timerRemainingSecs / timerTotalSecs) * 100 : 0;

  const formattedSw = formatSwTime(swTime);

  return (
    <section id="clock-tools-section" className="my-4 sm:my-8 w-full">
      {/* Tools Card */}
      <div className="glass p-3.5 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl border border-white/10 shadow-2xl backdrop-blur-2xl space-y-5 sm:space-y-6 w-full max-w-full overflow-hidden">
        
        {/* Navigation Tabs Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-white/10 pb-4 gap-3 w-full">
          <h2 className="text-base sm:text-lg font-bold text-white tracking-wide shrink-0">CLOCK TOOLS</h2>

          <div className="w-full sm:w-auto overflow-x-auto scrollbar-none py-0.5 -mx-1 px-1">
            <div className="flex items-center gap-1.5 p-1 rounded-full bg-white/[0.04] border border-white/10 min-w-max">
              <button
                onClick={() => setActiveTab('stopwatch')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer min-h-[40px] shrink-0 ${
                  activeTab === 'stopwatch'
                    ? 'bg-sky-500/20 border border-sky-400/50 text-sky-300 shadow-sm'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                <StopCircle className="w-4 h-4 text-sky-400" />
                <span>Stopwatch</span>
              </button>

              <button
                onClick={() => setActiveTab('timer')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer min-h-[40px] shrink-0 ${
                  activeTab === 'timer'
                    ? 'bg-sky-500/20 border border-sky-400/50 text-sky-300 shadow-sm'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                <TimerIcon className="w-4 h-4 text-sky-400" />
                <span>Timer</span>
              </button>

              <button
                onClick={() => setActiveTab('alarm')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer min-h-[40px] shrink-0 ${
                  activeTab === 'alarm'
                    ? 'bg-sky-500/20 border border-sky-400/50 text-sky-300 shadow-sm'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                <Bell className="w-4 h-4 text-sky-400" />
                <span>Alarm</span>
              </button>
            </div>
          </div>
        </div>

        {/* =========================================
            TAB 1: STOPWATCH
           ========================================= */}
        {activeTab === 'stopwatch' && (
          <div className="flex flex-col items-center space-y-6 py-2 sm:py-4">
            {/* Stopwatch Time Display */}
            <div className="font-mono text-4xl sm:text-6xl md:text-7xl font-extralight text-white tracking-wider drop-shadow-xl flex items-baseline justify-center">
              <span>{formattedSw.mins}:{formattedSw.secs}</span>
              <span className="text-lg sm:text-2xl text-sky-400 font-semibold ml-1.5 sm:ml-2">
                .{formattedSw.hundredths}
              </span>
            </div>

            {/* Stopwatch Controls */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 w-full">
              <button
                onClick={handleSwToggle}
                className={`min-h-[48px] px-6 py-3 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-lg flex items-center gap-2 ${
                  swRunning
                    ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/40 shadow-amber-500/10'
                    : 'bg-sky-500 hover:bg-sky-400 text-[#05060B] shadow-sky-500/25'
                }`}
              >
                {swRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                <span>{swRunning ? 'Pause' : swTime > 0 ? 'Resume' : 'Start'}</span>
              </button>

              {swRunning && (
                <button
                  onClick={handleSwLap}
                  className="min-h-[48px] px-5 py-3 rounded-full text-xs sm:text-sm font-bold bg-white/5 hover:bg-white/15 text-white border border-white/10 transition-all cursor-pointer flex items-center gap-2"
                >
                  <Flag className="w-4 h-4 text-sky-400" />
                  <span>Lap</span>
                </button>
              )}

              <button
                onClick={handleSwReset}
                disabled={swTime === 0}
                className="min-h-[48px] px-5 py-3 rounded-full text-xs sm:text-sm font-bold bg-white/5 hover:bg-white/15 disabled:opacity-40 text-white/80 border border-white/10 transition-all cursor-pointer flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </button>
            </div>

            {/* Laps Record List */}
            {swLaps.length > 0 && (
              <div className="w-full max-w-md pt-4 border-t border-white/10 space-y-2 max-h-48 overflow-y-auto pr-1">
                <div className="text-[10px] font-bold text-white/40 uppercase tracking-widest px-2">
                  Laps Record
                </div>
                {swLaps.map((lapMs, idx) => {
                  const f = formatSwTime(lapMs);
                  return (
                    <div
                      key={idx}
                      className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-white/[0.02] border border-white/5 text-xs font-mono"
                    >
                      <span className="text-white/50 font-sans font-semibold">
                        Lap {swLaps.length - idx}
                      </span>
                      <span className="text-white font-bold">
                        {f.mins}:{f.secs}.<span className="text-sky-400">{f.hundredths}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* =========================================
            TAB 2: COUNTDOWN TIMER
           ========================================= */}
        {activeTab === 'timer' && (
          <div className="flex flex-col items-center space-y-6 py-2">
            
            {/* Quick Preset Timer Pills */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 max-w-full">
              {[1, 5, 10, 15, 25, 30, 60].map((mins) => (
                <button
                  key={mins}
                  onClick={() => handleSetPreset(mins)}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white/5 hover:bg-sky-500/20 hover:text-sky-300 border border-white/10 hover:border-sky-400/40 text-white/80 transition-all cursor-pointer"
                >
                  {mins} min
                </button>
              ))}
            </div>

            {/* Manual Time Input (when not running) */}
            {!timerRunning && timerRemainingSecs === timerTotalSecs && (
              <div className="flex items-center justify-center gap-1.5 sm:gap-2 text-xs font-semibold text-white/70 w-full">
                <div className="flex flex-col items-center">
                  <label className="text-[10px] uppercase text-white/40 mb-1">Hrs</label>
                  <input
                    type="number"
                    min="0"
                    max="23"
                    value={timerHours}
                    onChange={(e) => setTimerHours(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-14 sm:w-16 min-h-[44px] text-center py-2 bg-white/5 border border-white/10 rounded-xl font-mono text-base font-bold text-white focus:outline-none focus:border-sky-400"
                  />
                </div>
                <span className="text-xl font-bold pt-4">:</span>
                <div className="flex flex-col items-center">
                  <label className="text-[10px] uppercase text-white/40 mb-1">Min</label>
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={timerMinutes}
                    onChange={(e) => setTimerMinutes(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-14 sm:w-16 min-h-[44px] text-center py-2 bg-white/5 border border-white/10 rounded-xl font-mono text-base font-bold text-white focus:outline-none focus:border-sky-400"
                  />
                </div>
                <span className="text-xl font-bold pt-4">:</span>
                <div className="flex flex-col items-center">
                  <label className="text-[10px] uppercase text-white/40 mb-1">Sec</label>
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={timerSeconds}
                    onChange={(e) => setTimerSeconds(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-14 sm:w-16 min-h-[44px] text-center py-2 bg-white/5 border border-white/10 rounded-xl font-mono text-base font-bold text-white focus:outline-none focus:border-sky-400"
                  />
                </div>
              </div>
            )}

            {/* Timer Display with Visual Progress Bar */}
            <div className="w-full max-w-sm flex flex-col items-center space-y-3">
              <div className="font-mono text-4xl sm:text-6xl font-light text-white tracking-widest drop-shadow-lg text-center">
                {formatTimerDisplay(timerRemainingSecs)}
              </div>

              {/* Progress Bar */}
              <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-400 to-indigo-500 transition-all duration-1000"
                  style={{ width: `${timerProgress}%` }}
                />
              </div>
            </div>

            {/* Timer Completed Notification */}
            {timerFinished && (
              <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold animate-pulse">
                <Volume2 className="w-4 h-4 text-amber-400" />
                <span>Timer Finished!</span>
              </div>
            )}

            {/* Timer Controls */}
            <div className="flex items-center justify-center gap-3 w-full">
              <button
                onClick={timerRunning ? handlePauseTimer : handleStartTimer}
                className="min-h-[48px] px-6 py-3 rounded-full text-xs sm:text-sm font-bold bg-sky-500 hover:bg-sky-400 text-[#05060B] shadow-lg shadow-sky-500/25 transition-all cursor-pointer flex items-center gap-2"
              >
                {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                <span>{timerRunning ? 'Pause' : 'Start'}</span>
              </button>

              <button
                onClick={handleResetTimer}
                className="min-h-[48px] px-5 py-3 rounded-full text-xs sm:text-sm font-bold bg-white/5 hover:bg-white/15 text-white/80 border border-white/10 transition-all cursor-pointer flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        )}

        {/* =========================================
            TAB 3: ALARM
           ========================================= */}
        {activeTab === 'alarm' && (
          <div className="pt-2">
            <AlarmManager is24Hour={is24Hour} />
          </div>
        )}

      </div>
    </section>
  );
};
