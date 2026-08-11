import React, { useState, useEffect } from 'react';
import { Sunrise, Sunset, Sun, Moon, Clock } from 'lucide-react';
import { formatTime } from '../../utils/formatTime';

interface SunPathProps {
  sunriseIso?: string;
  sunsetIso?: string;
  currentTimeIso?: string;
  timezone?: string;
}

export const SunPath: React.FC<SunPathProps> = ({
  sunriseIso,
  sunsetIso,
  currentTimeIso,
  timezone,
}) => {
  const [nowMs, setNowMs] = useState<number>(Date.now());

  // Update clock every minute for live progress
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const sunriseLabel = sunriseIso ? formatTime(sunriseIso, timezone) : '06:00 AM';
  const sunsetLabel = sunsetIso ? formatTime(sunsetIso, timezone) : '07:30 PM';

  let sunProgress = 50; // default middle
  let isNight = false;
  let statusMessage = 'Daylight Active';
  let remainingText = '';

  if (sunriseIso && sunsetIso) {
    const sunriseMs = new Date(sunriseIso).getTime();
    const sunsetMs = new Date(sunsetIso).getTime();
    const currentMs = currentTimeIso ? new Date(currentTimeIso).getTime() : nowMs;

    const totalDaylightMs = sunsetMs - sunriseMs;

    if (currentMs < sunriseMs) {
      isNight = true;
      sunProgress = 0;
      statusMessage = 'Before Sunrise';
      const msUntilSunrise = sunriseMs - currentMs;
      const hrs = Math.floor(msUntilSunrise / (1000 * 60 * 60));
      const mins = Math.floor((msUntilSunrise % (1000 * 60 * 60)) / (1000 * 60));
      remainingText = `Sunrise in ${hrs}h ${mins}m`;
    } else if (currentMs > sunsetMs) {
      isNight = true;
      sunProgress = 100;
      statusMessage = 'Night Time';
      remainingText = 'Sun has set for today';
    } else {
      const elapsedMs = currentMs - sunriseMs;
      sunProgress = Math.min(Math.max((elapsedMs / totalDaylightMs) * 100, 0), 100);

      const remainingMs = sunsetMs - currentMs;
      const hrs = Math.floor(remainingMs / (1000 * 60 * 60));
      const mins = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
      remainingText = `${hrs}h ${mins}m daylight remaining`;
    }
  }

  // Calculate arc position (SVG coordinate offset)
  const angle = (sunProgress / 100) * Math.PI; // 0 to PI
  const rx = 120;
  const ry = 60;
  const cx = 140;
  const cy = 70;

  const sunX = cx - rx * Math.cos(angle);
  const sunY = cy - ry * Math.sin(angle);

  return (
    <div id="sun-path-card" className="glass p-6 relative overflow-hidden flex flex-col justify-between shadow-md">
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-800 dark:text-white/70 flex items-center gap-1.5">
            <Sun className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" /> Sun &amp; Daylight
          </span>
          <span className="text-xs text-sky-600 dark:text-sky-400 font-bold">
            {statusMessage}
          </span>
        </div>

        {remainingText && (
          <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-white/70 mb-2">
            <Clock className="w-3 h-3 text-sky-600 dark:text-sky-400" />
            <span>{remainingText}</span>
          </div>
        )}
      </div>

      {/* Solar Arc SVG */}
      <div className="relative w-full max-w-[280px] mx-auto h-24 flex items-center justify-center my-3">
        <svg viewBox="0 0 280 90" className="w-full h-full overflow-visible">
          {/* Dotted Arc Path */}
          <path
            d="M 20 70 A 120 60 0 0 1 260 70"
            fill="none"
            stroke="currentColor"
            className="text-slate-300 dark:text-white/10"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
          {/* Active Arc Path */}
          <path
            d="M 20 70 A 120 60 0 0 1 260 70"
            fill="none"
            stroke="url(#sunArcGradient)"
            strokeWidth="3.5"
            strokeDasharray={`${(sunProgress / 100) * 380} 380`}
            strokeLinecap="round"
          />
          <defs>
            <linearGradient id="sunArcGradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="50%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>

          {/* Horizon Line */}
          <line x1="10" y1="70" x2="270" y2="70" stroke="currentColor" className="text-slate-300 dark:text-white/10" strokeWidth="1" />

          {/* Sun / Moon Indicator */}
          <g transform={`translate(${sunX}, ${sunY})`}>
            <circle r="14" fill="rgba(251, 191, 36, 0.25)" className="animate-ping opacity-75" />
            <circle r="10" fill={isNight ? '#6366f1' : '#f59e0b'} />
            {isNight ? (
              <Moon className="w-3 h-3 text-white -ml-1.5 -mt-1.5 absolute" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-amber-950 -ml-1.75 -mt-1.75 absolute" />
            )}
          </g>
        </svg>
      </div>

      {/* Sunrise & Sunset Time Labels */}
      <div className="flex items-center justify-between text-xs pt-3 border-t border-slate-200/80 dark:border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-amber-500/15 flex items-center justify-center text-amber-800 dark:text-amber-400">
            <Sunrise className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="text-[10px] uppercase font-bold tracking-wider text-slate-600 dark:text-white/50">Sunrise</div>
            <div className="font-bold text-slate-900 dark:text-white">{sunriseLabel}</div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-right">
          <div>
            <div className="text-[10px] uppercase font-bold tracking-wider text-slate-600 dark:text-white/50">Sunset</div>
            <div className="font-bold text-slate-900 dark:text-white">{sunsetLabel}</div>
          </div>
          <div className="w-7 h-7 rounded-full bg-indigo-500/15 flex items-center justify-center text-indigo-800 dark:text-indigo-400">
            <Sunset className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>
    </div>
  );
};
