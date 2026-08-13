import React, { useState, useEffect } from 'react';
import { Sunrise, Sunset, Sun, Moon, Clock, ArrowUpRight, ArrowDownRight, Compass } from 'lucide-react';
import { formatTime } from '../../utils/formatTime';
import { calculateMoonData, MoonDataResult } from '../../utils/astronomyEngine';

interface SunPathProps {
  sunriseIso?: string;
  sunsetIso?: string;
  moonriseIso?: string | null;
  moonsetIso?: string | null;
  moonPhaseName?: string;
  moonIllumination?: number;
  currentTimeIso?: string;
  timezone?: string;
  latitude?: number;
  longitude?: number;
}

export const SunPath: React.FC<SunPathProps> = ({
  sunriseIso,
  sunsetIso,
  moonriseIso,
  moonsetIso,
  moonPhaseName,
  moonIllumination,
  currentTimeIso,
  timezone,
  latitude = 40.7128,
  longitude = -74.0060,
}) => {
  const [activeTab, setActiveTab] = useState<'sun' | 'moon'>('sun');
  const [nowMs, setNowMs] = useState<number>(Date.now());

  // Update clock every 30s for live celestial arc tracking
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  // Format Sunrise & Sunset
  const sunriseLabel = sunriseIso ? formatTime(sunriseIso, timezone) : '06:00 AM';
  const sunsetLabel = sunsetIso ? formatTime(sunsetIso, timezone) : '07:30 PM';

  // Format Moonrise & Moonset
  const moonriseLabel = moonriseIso ? formatTime(moonriseIso, timezone) : 'No Moonrise Today';
  const moonsetLabel = moonsetIso ? formatTime(moonsetIso, timezone) : 'No Moonset Today';

  // 1. Solar Physics & Arc Calculation
  let sunProgress = 50;
  let isNight = false;
  let sunStatusMessage = 'Daylight Active';
  let sunRemainingText = '';

  const currentMs = currentTimeIso ? new Date(currentTimeIso).getTime() : nowMs;

  if (sunriseIso && sunsetIso) {
    const sunriseMs = new Date(sunriseIso).getTime();
    const sunsetMs = new Date(sunsetIso).getTime();
    const totalDaylightMs = sunsetMs - sunriseMs;

    if (currentMs < sunriseMs) {
      isNight = true;
      sunProgress = 0;
      sunStatusMessage = 'Before Sunrise';
      const diffMs = sunriseMs - currentMs;
      const hrs = Math.floor(diffMs / (1000 * 60 * 60));
      const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      sunRemainingText = `Sunrise in ${hrs}h ${mins}m`;
    } else if (currentMs > sunsetMs) {
      isNight = true;
      sunProgress = 100;
      sunStatusMessage = 'Night Time';
      sunRemainingText = 'Sun has set for today';
    } else {
      const elapsedMs = currentMs - sunriseMs;
      sunProgress = Math.min(Math.max((elapsedMs / totalDaylightMs) * 100, 0), 100);
      const remainingMs = sunsetMs - currentMs;
      const hrs = Math.floor(remainingMs / (1000 * 60 * 60));
      const mins = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
      sunRemainingText = `${hrs}h ${mins}m daylight remaining`;
    }
  }

  const sunAngle = (sunProgress / 100) * Math.PI;
  const rx = 120;
  const ry = 60;
  const cx = 140;
  const cy = 70;
  const sunX = cx - rx * Math.cos(sunAngle);
  const sunY = cy - ry * Math.sin(sunAngle);

  // 2. Astronomical Lunar Physics & Arc Calculation
  const moonData: MoonDataResult = calculateMoonData(
    currentTimeIso || new Date(nowMs),
    latitude,
    longitude,
    timezone,
    moonriseIso,
    moonsetIso
  );

  let moonProgress = 0;
  if (moonData.isMoonUp) {
    moonProgress = Math.min(100, Math.max(0, ((moonData.moonX - 15) / 70) * 100));
  } else if (moonriseIso && currentTimeIso) {
    moonProgress = currentTimeIso > moonriseIso ? 100 : 0;
  }

  const moonAngle = (moonProgress / 100) * Math.PI;
  const moonArcX = cx - rx * Math.cos(moonAngle);
  const moonArcY = cy - ry * Math.sin(moonAngle);

  const activePhaseName = moonPhaseName || moonData.phaseName;
  const activeIllum = moonIllumination !== undefined ? moonIllumination : moonData.illuminationPercent;

  return (
    <div id="sun-moon-path-card" className="glass p-5 relative overflow-hidden flex flex-col justify-between shadow-md">
      {/* Header with Mode Toggle Pills */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-1 bg-slate-200/80 dark:bg-white/10 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('sun')}
              className={`px-3 py-1 text-[11px] font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                activeTab === 'sun'
                  ? 'bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 shadow-sm'
                  : 'text-slate-600 dark:text-white/60 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Sun className="w-3.5 h-3.5" /> Sun
            </button>
            <button
              onClick={() => setActiveTab('moon')}
              className={`px-3 py-1 text-[11px] font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                activeTab === 'moon'
                  ? 'bg-white dark:bg-slate-800 text-sky-600 dark:text-sky-300 shadow-sm'
                  : 'text-slate-600 dark:text-white/60 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Moon className="w-3.5 h-3.5" /> Moon
            </button>
          </div>

          <span className="text-xs font-bold text-sky-600 dark:text-sky-400">
            {activeTab === 'sun' ? sunStatusMessage : moonData.statusMessage}
          </span>
        </div>

        {/* Countdown Subtext */}
        <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-white/70 mb-2">
          <Clock className="w-3 h-3 text-sky-600 dark:text-sky-400 shrink-0" />
          <span>
            {activeTab === 'sun'
              ? sunRemainingText
              : `${activePhaseName} (${activeIllum}% Illum) • ${moonData.remainingText}`}
          </span>
        </div>
      </div>

      {/* Celestial Arc SVG Visualizer */}
      <div className="relative w-full max-w-[280px] mx-auto h-24 flex items-center justify-center my-3">
        <svg viewBox="0 0 280 90" className="w-full h-full overflow-visible">
          {/* Base Dotted Arc */}
          <path
            d="M 20 70 A 120 60 0 0 1 260 70"
            fill="none"
            stroke="currentColor"
            className="text-slate-300 dark:text-white/10"
            strokeWidth="2"
            strokeDasharray="4 4"
          />

          {/* Active Arc Progress */}
          <path
            d="M 20 70 A 120 60 0 0 1 260 70"
            fill="none"
            stroke={activeTab === 'sun' ? 'url(#sunArcGradient)' : 'url(#moonArcGradient)'}
            strokeWidth="3.5"
            strokeDasharray={`${((activeTab === 'sun' ? sunProgress : moonProgress) / 100) * 380} 380`}
            strokeLinecap="round"
          />

          <defs>
            <linearGradient id="sunArcGradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="50%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
            <linearGradient id="moonArcGradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="50%" stopColor="#818cf8" />
              <stop offset="100%" stopColor="#c084fc" />
            </linearGradient>
          </defs>

          {/* Horizon Line */}
          <line x1="10" y1="70" x2="270" y2="70" stroke="currentColor" className="text-slate-300 dark:text-white/10" strokeWidth="1" />

          {/* Celestial Body Indicator Icon */}
          <g transform={`translate(${activeTab === 'sun' ? sunX : moonArcX}, ${activeTab === 'sun' ? sunY : moonArcY})`}>
            <circle
              r="14"
              fill={activeTab === 'sun' ? 'rgba(251, 191, 36, 0.25)' : 'rgba(56, 189, 248, 0.25)'}
              className="animate-ping opacity-75"
            />
            <circle r="10" fill={activeTab === 'sun' ? '#f59e0b' : '#38bdf8'} />
            {activeTab === 'sun' ? (
              <Sun className="w-3.5 h-3.5 text-amber-950 -ml-1.75 -mt-1.75 absolute" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-slate-950 -ml-1.75 -mt-1.75 absolute" />
            )}
          </g>
        </svg>
      </div>

      {/* Synchronized Solar & Lunar Times Table */}
      <div className="pt-3 border-t border-slate-200/80 dark:border-white/10 space-y-2.5">
        {/* Row 1: Sunrise & Sunset */}
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-amber-500/15 flex items-center justify-center text-amber-700 dark:text-amber-400 shrink-0">
              <Sunrise className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-white/50">Sunrise</div>
              <div className="font-bold text-slate-900 dark:text-white">{sunriseLabel}</div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-right">
            <div>
              <div className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-white/50">Sunset</div>
              <div className="font-bold text-slate-900 dark:text-white">{sunsetLabel}</div>
            </div>
            <div className="w-7 h-7 rounded-full bg-amber-500/15 flex items-center justify-center text-amber-700 dark:text-amber-400 shrink-0">
              <Sunset className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>

        {/* Row 2: Moonrise & Moonset */}
        <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200/50 dark:border-white/5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-sky-500/15 flex items-center justify-center text-sky-700 dark:text-sky-300 shrink-0">
              <ArrowUpRight className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-white/50">Moonrise</div>
              <div className="font-bold text-slate-900 dark:text-white">{moonriseLabel}</div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-right">
            <div>
              <div className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-white/50">Moonset</div>
              <div className="font-bold text-slate-900 dark:text-white">{moonsetLabel}</div>
            </div>
            <div className="w-7 h-7 rounded-full bg-indigo-500/15 flex items-center justify-center text-indigo-700 dark:text-indigo-300 shrink-0">
              <ArrowDownRight className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
