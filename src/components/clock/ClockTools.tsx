import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Pause, RotateCcw, Flag, Volume2 } from 'lucide-react';
import { playAetherChime } from '../../utils/audioChime';
import { AlarmManager } from './AlarmManager';

interface ClockToolsProps {
  is24Hour?: boolean;
}

export const ClockTools: React.FC<ClockToolsProps> = ({ is24Hour = false }) => {
  const [activeTab, setActiveTab] = useState<'stopwatch' | 'timer' | 'alarm'>('stopwatch');

  // 1. STOPWATCH
  const [swTime, setSwTime] = useState<number>(0);
  const [swRunning, setSwRunning] = useState<boolean>(false);
  const [swLaps, setSwLaps] = useState<number[]>([]);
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
    if (swTime > 0) setSwLaps([swTime, ...swLaps]);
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

  // 2. COUNTDOWN TIMER
  const [timerHours, setTimerHours] = useState<number>(0);
  const [timerMinutes, setTimerMinutes] = useState<number>(5);
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [timerTotalSecs, setTimerTotalSecs] = useState<number>(300);
  const [timerRemainingSecs, setTimerRemainingSecs] = useState<number>(300);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [timerFinished, setTimerFinished] = useState<boolean>(false);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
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
    <section id="clock-tools-section" className="space-y-6 w-full">
      <div className="flex items-center justify-between border-b border-white/12 pb-3 gap-3">
        <span className="weather-mono-label mb-0">Instruments</span>

        <div className="flex items-center gap-4">
          {(['stopwatch', 'timer', 'alarm'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`font-mono text-[10px] uppercase tracking-[0.12em] pb-1 transition-colors cursor-pointer ${
                activeTab === tab
                  ? 'text-white font-bold border-b-2 border-[#F2B866]'
                  : 'text-white/50 hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'stopwatch' && (
          <motion.div
            key="stopwatch-tab"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col items-center space-y-6 py-4"
          >
            <div className="font-mono text-5xl sm:text-6xl font-normal text-white tracking-tight tabular-nums flex items-baseline justify-center weather-hero-text-shadow">
              <span>
                {formattedSw.mins}:{formattedSw.secs}
              </span>
              <span className="text-xl text-[#F2B866] ml-1.5">.{formattedSw.hundredths}</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 w-full">
              <button
                type="button"
                onClick={handleSwToggle}
                className={`min-h-[44px] px-6 py-2.5 rounded-lg text-[11px] font-bold uppercase tracking-[0.12em] transition-all cursor-pointer flex items-center gap-2 ${
                  swRunning
                    ? 'bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#071120]'
                    : 'bg-[#F2B866] hover:bg-[#F7CA86] text-[#071120]'
                }`}
              >
                {swRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                <span>{swRunning ? 'Pause' : swTime > 0 ? 'Resume' : 'Start'}</span>
              </button>

              {swRunning && (
                <button
                  type="button"
                  onClick={handleSwLap}
                  className="min-h-[44px] px-5 py-2.5 rounded-lg text-[11px] font-bold uppercase tracking-[0.12em] bg-white/[0.08] hover:bg-white/[0.15] border border-white/18 text-white transition-all cursor-pointer flex items-center gap-2"
                >
                  <Flag className="w-3.5 h-3.5 text-[#F2B866]" />
                  <span>Lap</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleSwReset}
                disabled={swTime === 0}
                className="min-h-[44px] px-5 py-2.5 rounded-lg text-[11px] font-bold uppercase tracking-[0.12em] bg-white/[0.06] hover:bg-white/[0.14] border border-white/15 disabled:opacity-35 text-white/85 transition-all cursor-pointer flex items-center gap-2"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>

            {swLaps.length > 0 && (
              <div className="w-full pt-4 border-t border-white/12 space-y-2 max-h-56 overflow-y-auto">
                <span className="weather-mono-label">Laps Record</span>
                <ul className="divide-y divide-white/10">
                  {swLaps.map((lapMs, idx) => {
                    const f = formatSwTime(lapMs);
                    return (
                      <li key={idx} className="flex items-center justify-between py-2 text-xs font-mono tabular-nums">
                        <span className="text-white/55">Lap {swLaps.length - idx}</span>
                        <span className="text-white font-bold">
                          {f.mins}:{f.secs}.<span className="text-[#F2B866]">{f.hundredths}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'timer' && (
          <motion.div
            key="timer-tab"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col items-center space-y-6 py-4"
          >
            <div className="flex flex-wrap items-center justify-center gap-3">
              {[1, 5, 10, 15, 25, 30, 60].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => handleSetPreset(mins)}
                  className="font-mono text-[11px] text-white/70 hover:text-[#F2B866] underline underline-offset-4 decoration-white/20 transition-colors cursor-pointer"
                >
                  {mins}m
                </button>
              ))}
            </div>

            {!timerRunning && timerRemainingSecs === timerTotalSecs && (
              <div className="flex items-center justify-center gap-2 text-xs font-mono text-white">
                <div className="flex flex-col items-center">
                  <label className="font-mono text-[9px] uppercase text-white/50 mb-1">Hrs</label>
                  <input
                    type="number"
                    min="0"
                    max="23"
                    value={timerHours}
                    onChange={(e) => setTimerHours(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-14 min-h-[40px] text-center bg-white/[0.08] border border-white/18 rounded-lg font-mono text-base font-bold text-white focus:outline-none focus:border-[#F2B866]"
                  />
                </div>
                <span className="pt-4 text-white/60">:</span>
                <div className="flex flex-col items-center">
                  <label className="font-mono text-[9px] uppercase text-white/50 mb-1">Min</label>
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={timerMinutes}
                    onChange={(e) => setTimerMinutes(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-14 min-h-[40px] text-center bg-white/[0.08] border border-white/18 rounded-lg font-mono text-base font-bold text-white focus:outline-none focus:border-[#F2B866]"
                  />
                </div>
                <span className="pt-4 text-white/60">:</span>
                <div className="flex flex-col items-center">
                  <label className="font-mono text-[9px] uppercase text-white/50 mb-1">Sec</label>
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={timerSeconds}
                    onChange={(e) => setTimerSeconds(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-14 min-h-[40px] text-center bg-white/[0.08] border border-white/18 rounded-lg font-mono text-base font-bold text-white focus:outline-none focus:border-[#F2B866]"
                  />
                </div>
              </div>
            )}

            <div className="w-full max-w-sm flex flex-col items-center space-y-3">
              <div className="font-mono text-5xl font-normal text-white tracking-tight tabular-nums text-center weather-hero-text-shadow">
                {formatTimerDisplay(timerRemainingSecs)}
              </div>
              <div className="w-full h-[3px] bg-white/12 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#F2B866] transition-all duration-1000 rounded-full"
                  style={{ width: `${timerProgress}%` }}
                />
              </div>
            </div>

            {timerFinished && (
              <div className="flex items-center gap-2 px-4 py-2 bg-[#F2B866]/15 border border-[#F2B866]/50 rounded-lg text-white font-mono text-xs uppercase tracking-[0.1em]">
                <Volume2 className="w-4 h-4 text-[#F2B866]" />
                <span>Timer Finished</span>
              </div>
            )}

            <div className="flex items-center justify-center gap-3 w-full">
              <button
                type="button"
                onClick={timerRunning ? handlePauseTimer : handleStartTimer}
                className="min-h-[44px] px-6 py-2.5 rounded-lg text-[11px] font-bold uppercase tracking-[0.12em] bg-[#F2B866] hover:bg-[#F7CA86] text-[#071120] transition-all cursor-pointer flex items-center gap-2"
              >
                {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                <span>{timerRunning ? 'Pause' : 'Start'}</span>
              </button>

              <button
                type="button"
                onClick={handleResetTimer}
                className="min-h-[44px] px-5 py-2.5 rounded-lg text-[11px] font-bold uppercase tracking-[0.12em] bg-white/[0.06] hover:bg-white/[0.14] border border-white/15 text-white/85 transition-all cursor-pointer flex items-center gap-2"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </motion.div>
        )}

        {activeTab === 'alarm' && (
          <motion.div
            key="alarm-tab"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="pt-1"
          >
            <AlarmManager is24Hour={is24Hour} />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
