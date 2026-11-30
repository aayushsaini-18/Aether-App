import React, { useEffect, useMemo, useState } from 'react';
import * as SunCalc from 'suncalc';
import { calculateMoonData } from '../../utils/astronomyEngine';
import { formatTime } from '../../utils/formatTime';

interface MoonPhaseCardProps {
  latitude: number;
  longitude: number;
  currentTimeIso?: string;
  timezone?: string;
  moonriseIso?: string | null;
  moonsetIso?: string | null;
  moonPhaseName?: string;
  moonIllumination?: number;
}

const SYNODIC_MONTH_DAYS = 29.530588;

const CYCLE_STAGES: Array<{
  id: string;
  shortLabel: string;
  phaseCenter: number;
  matches: (p: number) => boolean;
}> = [
  { id: 'new', shortLabel: 'New', phaseCenter: 0.0, matches: (p) => p < 0.03 || p > 0.97 },
  { id: 'wax-cres', shortLabel: 'Wax C.', phaseCenter: 0.125, matches: (p) => p >= 0.03 && p < 0.22 },
  { id: 'first-qtr', shortLabel: '1st Qtr', phaseCenter: 0.25, matches: (p) => p >= 0.22 && p < 0.28 },
  { id: 'wax-gib', shortLabel: 'Wax G.', phaseCenter: 0.375, matches: (p) => p >= 0.28 && p < 0.47 },
  { id: 'full', shortLabel: 'Full', phaseCenter: 0.5, matches: (p) => p >= 0.47 && p <= 0.53 },
  { id: 'wan-gib', shortLabel: 'Wan G.', phaseCenter: 0.625, matches: (p) => p > 0.53 && p < 0.72 },
  { id: 'last-qtr', shortLabel: '3rd Qtr', phaseCenter: 0.75, matches: (p) => p >= 0.72 && p <= 0.78 },
  { id: 'wan-cres', shortLabel: 'Wan C.', phaseCenter: 0.875, matches: (p) => p > 0.78 && p <= 0.97 },
];

/**
 * Generates an accurate SVG path for the illuminated portion of a lunar disk
 * given phase in [0, 1] (0 = New, 0.25 = First Quarter, 0.5 = Full, 0.75 = Last Quarter).
 */
function buildLitMoonPath(cx: number, cy: number, r: number, phase: number, isSouthernHemisphere: boolean): string | null {
  const normalized = ((phase % 1) + 1) % 1;
  if (normalized < 0.015 || normalized > 0.985) return null; // New Moon (unlit)

  // Mirror horizontally in southern hemisphere
  const effectivePhase = isSouthernHemisphere ? (1 - normalized) % 1 : normalized;
  const isRightLit = effectivePhase <= 0.5;
  const rx = Math.abs(Math.cos(effectivePhase * 2 * Math.PI)) * r;

  const topY = cy - r;
  const botY = cy + r;

  // Outer semicircle from top to bottom along the lit limb
  const outerSweep = isRightLit ? 1 : 0;

  // Inner elliptical terminator returning from bottom to top
  const isGibbous = effectivePhase > 0.25 && effectivePhase < 0.75;
  const innerSweep = isRightLit ? (isGibbous ? 1 : 0) : isGibbous ? 0 : 1;

  return [
    `M ${cx} ${topY}`,
    `A ${r} ${r} 0 0 ${outerSweep} ${cx} ${botY}`,
    `A ${rx.toFixed(2)} ${r} 0 0 ${innerSweep} ${cx} ${topY}`,
    'Z',
  ].join(' ');
}

function findNextPhaseDate(startDate: Date, targetPhase: 'full' | 'new'): { date: Date; daysAway: number } {
  const stepMs = 6 * 3600 * 1000; // 6-hour precision scan
  const totalSteps = 128; // ~32 days
  let bestDate = new Date(startDate.getTime() + stepMs);
  let bestDist = Infinity;

  for (let i = 1; i <= totalSteps; i++) {
    const candidate = new Date(startDate.getTime() + i * stepMs);
    const { phase } = SunCalc.getMoonIllumination(candidate);
    const dist =
      targetPhase === 'full'
        ? Math.abs(phase - 0.5)
        : Math.min(phase, 1 - phase);

    if (dist < bestDist) {
      bestDist = dist;
      bestDate = candidate;
      if (dist < 0.008) break;
    }
  }

  const daysAway = Math.max(0, Math.round((bestDate.getTime() - startDate.getTime()) / (24 * 3600 * 1000)));
  return { date: bestDate, daysAway };
}

function formatShortDate(date: Date, timezone?: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: timezone || undefined,
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
    }).format(date);
  }
}

export const MoonPhaseCard: React.FC<MoonPhaseCardProps> = ({
  latitude,
  longitude,
  currentTimeIso,
  timezone,
  moonriseIso,
  moonsetIso,
  moonPhaseName,
  moonIllumination,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const targetDate = useMemo(() => {
    if (currentTimeIso) {
      const parsed = new Date(currentTimeIso);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    return now;
  }, [currentTimeIso, now]);

  const lunar = useMemo(() => {
    const data = calculateMoonData(
      targetDate,
      latitude,
      longitude,
      timezone,
      moonriseIso,
      moonsetIso
    );
    const pos = SunCalc.getMoonPosition(targetDate, latitude, longitude);
    const altitudeDeg = Number(((pos.altitude * 180) / Math.PI).toFixed(1));
    const distanceKm = Math.round(pos.distance);
    const lunarAgeDays = Number((data.phaseFraction * SYNODIC_MONTH_DAYS).toFixed(1));

    const nextFull = findNextPhaseDate(targetDate, 'full');
    const nextNew = findNextPhaseDate(targetDate, 'new');

    let cycleTrend = 'Waxing · Illumination Rising';
    if (data.phaseFraction < 0.03 || data.phaseFraction > 0.97) {
      cycleTrend = 'New Lunar Cycle Beginning';
    } else if (data.phaseFraction >= 0.47 && data.phaseFraction <= 0.53) {
      cycleTrend = 'Peak Full Illumination';
    } else if (data.phaseFraction > 0.53) {
      cycleTrend = 'Waning · Illumination Declining';
    }

    return {
      ...data,
      phaseName: moonPhaseName || data.phaseName,
      illuminationPercent:
        moonIllumination !== undefined ? moonIllumination : data.illuminationPercent,
      altitudeDeg,
      distanceKm,
      lunarAgeDays,
      cycleTrend,
      nextFull,
      nextNew,
    };
  }, [targetDate, latitude, longitude, timezone, moonriseIso, moonsetIso, moonPhaseName, moonIllumination]);

  const isSouthern = latitude < 0;
  const litPath = buildLitMoonPath(60, 60, 44, lunar.phaseFraction, isSouthern);
  const isFullDisc = lunar.phaseFraction >= 0.485 && lunar.phaseFraction <= 0.515;

  const moonriseLabel = lunar.moonriseIso ? formatTime(lunar.moonriseIso, timezone) : '—';
  const moonsetLabel = lunar.moonsetIso ? formatTime(lunar.moonsetIso, timezone) : '—';

  return (
    <article id="moon-phase-indicator-card" className="weather-glass p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="weather-mono-label block mb-1">Lunar Cycle Intelligence</span>
          <h3 className="font-display text-2xl sm:text-[1.85rem] font-semibold text-white leading-tight">
            {lunar.phaseName}
          </h3>
          <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#C7D2FE]/80 mt-0.5">
            {lunar.cycleTrend}
          </p>
        </div>

        <div className="text-right shrink-0">
          <div className="font-display text-3xl font-semibold text-[#E0E7FF] leading-none tabular-nums">
            {lunar.illuminationPercent}%
          </div>
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/55 block mt-1">
            Illuminated
          </span>
        </div>
      </div>

      {/* Main Lunar Phase Disk + Live Orbital Telemetry */}
      <div className="flex items-center gap-5">
        {/* Geometric Lunar Disk SVG */}
        <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 flex items-center justify-center">
          <svg
            viewBox="0 0 120 120"
            className="w-full h-full overflow-visible"
            role="img"
            aria-label={`${lunar.phaseName} at ${lunar.illuminationPercent}% illumination`}
          >
            <defs>
              <radialGradient id="lunarHaloGrad" cx="50%" cy="50%" r="50%">
                <stop offset="55%" stopColor="#C7D2FE" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#C7D2FE" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="lunarLitGrad" cx="38%" cy="34%" r="70%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="58%" stopColor="#E2E8F0" />
                <stop offset="100%" stopColor="#94A3B8" />
              </radialGradient>
              <clipPath id="lunarDiskClip">
                <circle cx="60" cy="60" r="44" />
              </clipPath>
            </defs>

            {/* Ethereal Cool Lunar Halo */}
            <circle cx="60" cy="60" r="58" fill="url(#lunarHaloGrad)" />

            {/* Unlit Earthshine Sphere */}
            <circle
              cx="60"
              cy="60"
              r="44"
              fill="#0B1528"
              stroke="rgba(224, 231, 255, 0.24)"
              strokeWidth="1"
            />

            {/* Illuminated Hemisphere with Exact Elliptical Terminator */}
            <g clipPath="url(#lunarDiskClip)">
              {isFullDisc ? (
                <circle cx="60" cy="60" r="44" fill="url(#lunarLitGrad)" />
              ) : (
                litPath && <path d={litPath} fill="url(#lunarLitGrad)" />
              )}

              {/* Subtle Lunar Maria / Crater Texture */}
              <circle cx="46" cy="44" r="9" fill="rgba(15, 23, 42, 0.12)" />
              <circle cx="71" cy="54" r="11" fill="rgba(15, 23, 42, 0.1)" />
              <circle cx="52" cy="74" r="7.5" fill="rgba(15, 23, 42, 0.11)" />
              <circle cx="75" cy="76" r="5" fill="rgba(15, 23, 42, 0.09)" />
              <circle cx="38" cy="63" r="4.5" fill="rgba(15, 23, 42, 0.1)" />
            </g>
          </svg>
        </div>

        {/* Key Synodic & Orbital Readouts */}
        <div className="flex-1 grid grid-cols-2 gap-x-4 gap-y-3 min-w-0">
          <div>
            <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/50 block">
              Lunar Age
            </span>
            <span className="font-mono text-sm font-semibold text-white tabular-nums">
              {lunar.lunarAgeDays}d
              <span className="text-[10px] text-white/45 font-normal"> / 29.5d</span>
            </span>
          </div>

          <div>
            <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/50 block">
              Sky Altitude
            </span>
            <span className="font-mono text-sm font-semibold text-white tabular-nums">
              {lunar.altitudeDeg > 0 ? `+${lunar.altitudeDeg}°` : `${lunar.altitudeDeg}°`}
              <span className="text-[10px] text-[#C7D2FE]/75 font-normal ml-1">
                {lunar.isMoonUp ? 'Up' : 'Set'}
              </span>
            </span>
          </div>

          <div>
            <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/50 block">
              Earth Distance
            </span>
            <span className="font-mono text-xs text-white/90 tabular-nums">
              {lunar.distanceKm.toLocaleString()} km
            </span>
          </div>

          <div>
            <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/50 block">
              Rise / Set
            </span>
            <span className="font-mono text-xs text-white/90 tabular-nums truncate block">
              {moonriseLabel} · {moonsetLabel}
            </span>
          </div>
        </div>
      </div>

      {/* 8-Stage Synodic Lunar Cycle Strip */}
      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/50">
            Synodic Cycle Progression
          </span>
          <span className="font-mono text-[10px] text-white/65 tabular-nums">
            {Math.round(lunar.phaseFraction * 100)}% complete
          </span>
        </div>

        <div className="grid grid-cols-8 gap-1">
          {CYCLE_STAGES.map((stage) => {
            const isActive = stage.matches(lunar.phaseFraction);
            const miniPath = buildLitMoonPath(12, 12, 9, stage.phaseCenter, isSouthern);
            const isMiniFull = stage.id === 'full';

            return (
              <div
                key={stage.id}
                className={`flex flex-col items-center gap-1 py-2 px-0.5 rounded-lg border transition-colors ${
                  isActive
                    ? 'bg-white/14 border-[#C7D2FE]/60'
                    : 'bg-white/[0.03] border-white/8 opacity-65'
                }`}
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                  <circle
                    cx="12"
                    cy="12"
                    r="9"
                    fill="#0B1528"
                    stroke="rgba(224,231,255,0.35)"
                    strokeWidth="0.9"
                  />
                  {isMiniFull ? (
                    <circle cx="12" cy="12" r="9" fill="#E0E7FF" />
                  ) : (
                    miniPath && <path d={miniPath} fill="#E0E7FF" />
                  )}
                </svg>
                <span
                  className={`font-mono text-[8px] tracking-tight whitespace-nowrap ${
                    isActive ? 'text-[#F2B866] font-bold' : 'text-white/60'
                  }`}
                >
                  {stage.shortLabel}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Upcoming Key Lunar Milestones */}
      <div className="pt-3 border-t border-white/12 flex items-center justify-between gap-3 font-mono text-[10px] text-white/70 tabular-nums">
        <span>
          Next Full:{' '}
          <strong className="text-white font-semibold">
            {formatShortDate(lunar.nextFull.date, timezone)}
          </strong>{' '}
          ({lunar.nextFull.daysAway === 0 ? 'Today' : `in ${lunar.nextFull.daysAway}d`})
        </span>
        <span className="text-right">
          Next New:{' '}
          <strong className="text-white font-semibold">
            {formatShortDate(lunar.nextNew.date, timezone)}
          </strong>{' '}
          ({lunar.nextNew.daysAway === 0 ? 'Today' : `in ${lunar.nextNew.daysAway}d`})
        </span>
      </div>
    </article>
  );
};
