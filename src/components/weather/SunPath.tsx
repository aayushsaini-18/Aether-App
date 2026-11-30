import React, { useState, useEffect } from 'react';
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
  longitude = -74.006,
}) => {
  const [activeTab, setActiveTab] = useState<'sun' | 'moon'>('sun');
  const [nowMs, setNowMs] = useState<number>(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const sunriseLabel = sunriseIso ? formatTime(sunriseIso, timezone) : '06:00 AM';
  const sunsetLabel = sunsetIso ? formatTime(sunsetIso, timezone) : '07:30 PM';
  const moonriseLabel = moonriseIso ? formatTime(moonriseIso, timezone) : 'No Moonrise';
  const moonsetLabel = moonsetIso ? formatTime(moonsetIso, timezone) : 'No Moonset';

  let sunProgress = 50;
  let sunStatusMessage = 'Daylight Active';
  let sunRemainingText = '';

  const currentMs = currentTimeIso ? new Date(currentTimeIso).getTime() : nowMs;

  if (sunriseIso && sunsetIso) {
    const sunriseMs = new Date(sunriseIso).getTime();
    const sunsetMs = new Date(sunsetIso).getTime();
    const totalDaylightMs = sunsetMs - sunriseMs;

    if (currentMs < sunriseMs) {
      sunProgress = 0;
      sunStatusMessage = 'Before Sunrise';
      const diffMs = sunriseMs - currentMs;
      const hrs = Math.floor(diffMs / (1000 * 60 * 60));
      const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      sunRemainingText = `Sunrise in ${hrs}h ${mins}m`;
    } else if (currentMs > sunsetMs) {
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
  const ry = 55;
  const cx = 140;
  const cy = 68;
  const sunX = cx - rx * Math.cos(sunAngle);
  const sunY = cy - ry * Math.sin(sunAngle);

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
    <section id="sun-moon-path-card" className="weather-glass p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="weather-mono-label">Celestial Cycles</span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('sun')}
            className={`font-mono text-[10px] uppercase tracking-[0.12em] pb-0.5 transition-colors cursor-pointer ${
              activeTab === 'sun'
                ? 'text-white font-bold border-b border-[#F2B866]'
                : 'text-white/50 hover:text-white'
            }`}
          >
            Solar
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('moon')}
            className={`font-mono text-[10px] uppercase tracking-[0.12em] pb-0.5 transition-colors cursor-pointer ${
              activeTab === 'moon'
                ? 'text-white font-bold border-b border-[#C7D2FE]'
                : 'text-white/50 hover:text-white'
            }`}
          >
            Lunar
          </button>
        </div>
      </div>

      {/* Minimalist Horizon Arc */}
      <div className="w-full py-2">
        <svg viewBox="0 0 280 80" className="w-full max-w-[280px] mx-auto h-20 overflow-visible">
          <path
            d="M 20 68 A 120 55 0 0 1 260 68"
            fill="none"
            stroke="rgba(255, 255, 255, 0.16)"
            strokeWidth="1.5"
            strokeDasharray="3 4"
          />
          <path
            d="M 20 68 A 120 55 0 0 1 260 68"
            fill="none"
            stroke={activeTab === 'sun' ? '#F2B866' : '#C7D2FE'}
            strokeWidth="2.2"
            strokeDasharray={`${((activeTab === 'sun' ? sunProgress : moonProgress) / 100) * 375} 375`}
            strokeLinecap="round"
          />
          <line x1="10" y1="68" x2="270" y2="68" stroke="rgba(255, 255, 255, 0.2)" strokeWidth="1" />
          <g transform={`translate(${activeTab === 'sun' ? sunX : moonArcX}, ${activeTab === 'sun' ? sunY : moonArcY})`}>
            <circle
              r="10"
              fill={activeTab === 'sun' ? 'rgba(242, 184, 102, 0.22)' : 'rgba(199, 210, 254, 0.22)'}
            />
            <circle r="5" fill={activeTab === 'sun' ? '#F2B866' : '#E0E7FF'} />
          </g>
        </svg>
        <p className="text-center font-mono text-[10px] uppercase tracking-[0.1em] text-white/70 mt-1">
          {activeTab === 'sun'
            ? `${sunStatusMessage} · ${sunRemainingText}`
            : `${activePhaseName} (${activeIllum}%) · ${moonData.remainingText}`}
        </p>
      </div>

      {/* 2x2 Hairline Metric Grid */}
      <div className="grid grid-cols-2 gap-x-6 gap-y-4">
        <div className="pt-3 border-t border-white/12">
          <span className="weather-mono-label">Sunrise</span>
          <div className="font-display text-xl font-semibold text-white tabular-nums mt-0.5">
            {sunriseLabel}
          </div>
        </div>
        <div className="pt-3 border-t border-white/12">
          <span className="weather-mono-label">Sunset</span>
          <div className="font-display text-xl font-semibold text-white tabular-nums mt-0.5">
            {sunsetLabel}
          </div>
        </div>
        <div className="pt-3 border-t border-white/12">
          <span className="weather-mono-label">Moonrise</span>
          <div className="font-display text-xl font-semibold text-[#E0E7FF] tabular-nums mt-0.5">
            {moonriseLabel}
          </div>
        </div>
        <div className="pt-3 border-t border-white/12">
          <span className="weather-mono-label">Moonset</span>
          <div className="font-display text-xl font-semibold text-[#E0E7FF] tabular-nums mt-0.5">
            {moonsetLabel}
          </div>
        </div>
      </div>
    </section>
  );
};
