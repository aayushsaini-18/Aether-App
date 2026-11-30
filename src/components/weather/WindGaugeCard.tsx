import React, { useEffect, useMemo, useRef, useState } from 'react';
import { HourlyForecastItem } from '../../types/weather';

type WindDisplayUnit = 'kmh' | 'mph' | 'kt';

interface WindGaugeCardProps {
  windSpeed: number; // in km/h from Open-Meteo
  windDirection: number; // meteorological bearing in degrees (0-360, wind blowing FROM)
  hourly?: HourlyForecastItem[];
}

const COMPASS_16 = [
  'N', 'NNE', 'NE', 'ENE',
  'E', 'ESE', 'SE', 'SSE',
  'S', 'SSW', 'SW', 'WSW',
  'W', 'WNW', 'NW', 'NNW',
] as const;

interface BeaufortInfo {
  force: number;
  label: string;
  description: string;
  spinClass: string;
  accentHex: string;
}

function getCardinal16(degrees: number): string {
  const normalized = ((degrees % 360) + 360) % 360;
  const idx = Math.round(normalized / 22.5) % 16;
  return COMPASS_16[idx];
}

function getOppositeCardinal(degrees: number): string {
  return getCardinal16(degrees + 180);
}

function getBeaufortInfo(kmh: number): BeaufortInfo {
  if (kmh < 1) {
    return {
      force: 0,
      label: 'Calm',
      description: 'Still air; smoke rises vertically',
      spinClass: 'animate-[spin_40s_linear_infinite]',
      accentHex: '#94A3B8',
    };
  }
  if (kmh < 6) {
    return {
      force: 1,
      label: 'Light Air',
      description: 'Direction shown by gentle drift',
      spinClass: 'animate-[spin_28s_linear_infinite]',
      accentHex: '#7DD3FC',
    };
  }
  if (kmh < 12) {
    return {
      force: 2,
      label: 'Light Breeze',
      description: 'Wind felt lightly on face; leaves rustle',
      spinClass: 'animate-[spin_20s_linear_infinite]',
      accentHex: '#38BDF8',
    };
  }
  if (kmh < 20) {
    return {
      force: 3,
      label: 'Gentle Breeze',
      description: 'Leaves & small twigs in steady motion',
      spinClass: 'animate-[spin_14s_linear_infinite]',
      accentHex: '#38BDF8',
    };
  }
  if (kmh < 29) {
    return {
      force: 4,
      label: 'Moderate Breeze',
      description: 'Small branches sway; light dust lifts',
      spinClass: 'animate-[spin_10s_linear_infinite]',
      accentHex: '#60A5FA',
    };
  }
  if (kmh < 39) {
    return {
      force: 5,
      label: 'Fresh Breeze',
      description: 'Small leafy trees begin to sway',
      spinClass: 'animate-[spin_7s_linear_infinite]',
      accentHex: '#F2B866',
    };
  }
  if (kmh < 50) {
    return {
      force: 6,
      label: 'Strong Breeze',
      description: 'Large branches move; whistling overhead',
      spinClass: 'animate-[spin_5s_linear_infinite]',
      accentHex: '#F59E0B',
    };
  }
  if (kmh < 62) {
    return {
      force: 7,
      label: 'Near Gale',
      description: 'Whole trees sway; resistance walking',
      spinClass: 'animate-[spin_3.8s_linear_infinite]',
      accentHex: '#FB923C',
    };
  }
  return {
    force: Math.min(12, Math.floor(kmh / 10) + 2),
    label: 'Gale Force',
    description: 'High atmospheric shear; avoid exposed areas',
    spinClass: 'animate-[spin_2.6s_linear_infinite]',
    accentHex: '#F87171',
  };
}

function convertWindSpeed(kmh: number, unit: WindDisplayUnit): number {
  if (unit === 'mph') return kmh * 0.621371;
  if (unit === 'kt') return kmh * 0.539957;
  return kmh;
}

function getUnitLabel(unit: WindDisplayUnit): string {
  if (unit === 'mph') return 'mph';
  if (unit === 'kt') return 'kt';
  return 'km/h';
}

export const WindGaugeCard: React.FC<WindGaugeCardProps> = ({
  windSpeed,
  windDirection,
  hourly = [],
}) => {
  const [speedUnit, setSpeedUnit] = useState<WindDisplayUnit>('kmh');
  const [displayAngle, setDisplayAngle] = useState<number>(0);
  const prevAngleRef = useRef<number>(0);

  const safeSpeedKmh = Number.isFinite(windSpeed) ? Math.max(0, windSpeed) : 0;
  const normalizedDirection = Number.isFinite(windDirection)
    ? ((Math.round(windDirection) % 360) + 360) % 360
    : 0;

  // Shortest-path angular interpolation so the compass vane smoothly settles via Tailwind CSS transition-transform
  useEffect(() => {
    const prev = prevAngleRef.current;
    const prevMod = ((prev % 360) + 360) % 360;
    let delta = normalizedDirection - prevMod;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    const nextAngle = prev + delta;
    prevAngleRef.current = nextAngle;
    const frameId = requestAnimationFrame(() => {
      setDisplayAngle(nextAngle);
    });
    return () => cancelAnimationFrame(frameId);
  }, [normalizedDirection]);

  const beaufort = useMemo(() => getBeaufortInfo(safeSpeedKmh), [safeSpeedKmh]);
  const cardinalFrom = useMemo(() => getCardinal16(normalizedDirection), [normalizedDirection]);
  const cardinalTo = useMemo(() => getOppositeCardinal(normalizedDirection), [normalizedDirection]);

  const { peak24hKmh, avg24hKmh } = useMemo(() => {
    const slice = (hourly || []).slice(0, 24);
    if (slice.length === 0) {
      return { peak24hKmh: safeSpeedKmh, avg24hKmh: safeSpeedKmh };
    }
    let peak = safeSpeedKmh;
    let sum = 0;
    slice.forEach((item) => {
      const s = Number.isFinite(item.windSpeed) ? item.windSpeed : 0;
      if (s > peak) peak = s;
      sum += s;
    });
    return {
      peak24hKmh: peak,
      avg24hKmh: sum / slice.length,
    };
  }, [hourly, safeSpeedKmh]);

  const displayedSpeed = Math.round(convertWindSpeed(safeSpeedKmh, speedUnit));
  const displayedPeak = Math.round(convertWindSpeed(peak24hKmh, speedUnit));
  const displayedAvg = Math.round(convertWindSpeed(avg24hKmh, speedUnit));
  const unitLabel = getUnitLabel(speedUnit);

  // Speed arc geometry (0 - 60 km/h reference ring)
  const arcRadius = 74;
  const circumference = 2 * Math.PI * arcRadius;
  const speedFraction = Math.min(1, safeSpeedKmh / 60);
  const strokeDashoffset = circumference * (1 - speedFraction);

  return (
    <article id="wind-direction-speed-gauge" className="weather-glass p-5 sm:p-6 space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="weather-mono-label block mb-0.5">Wind Compass &amp; Velocity</span>
          <p className="font-mono text-[10px] tracking-[0.08em] text-white/60 tabular-nums">
            Beaufort {beaufort.force} · {beaufort.label}
          </p>
        </div>

        {/* Interactive Speed Unit Segmented Control */}
        <div
          className="inline-flex items-center p-0.5 rounded-lg bg-white/[0.06] border border-white/12"
          role="group"
          aria-label="Wind speed units"
        >
          {(['kmh', 'mph', 'kt'] as const).map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => setSpeedUnit(u)}
              className={`px-2.5 py-1 rounded-md font-mono text-[10px] uppercase tracking-[0.08em] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                speedUnit === u
                  ? 'bg-[#F2B866] text-[#071120] font-bold'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              {getUnitLabel(u)}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Circular Instrument Dial + Telemetry Readouts */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
        {/* Left: Circular Wind Direction & Speed Gauge */}
        <div className="sm:col-span-6 flex items-center justify-center">
          <div
            className="relative w-52 h-52 sm:w-56 sm:h-56 flex items-center justify-center select-none"
            role="img"
            aria-label={`Wind speed ${displayedSpeed} ${unitLabel}, blowing from ${cardinalFrom} at ${normalizedDirection} degrees`}
          >
            {/* Outer Airflow Rotor Ring (Tailwind CSS continuous spin scaled by Beaufort wind velocity) */}
            <div
              className={`absolute inset-0 rounded-full border border-dashed border-sky-300/20 pointer-events-none motion-reduce:animate-none ${beaufort.spinClass}`}
            />

            {/* Main Compass Bezel & Speed Progress Ring SVG */}
            <svg viewBox="0 0 220 220" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="windSpeedArcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#F2B866" />
                </linearGradient>
                <radialGradient id="windDialCenterBg" cx="50%" cy="45%" r="55%">
                  <stop offset="0%" stopColor="rgba(15, 32, 58, 0.72)" />
                  <stop offset="100%" stopColor="rgba(6, 15, 30, 0.88)" />
                </radialGradient>
              </defs>

              {/* Outer Instrument Bezel */}
              <circle
                cx="110"
                cy="110"
                r="98"
                fill="rgba(7, 17, 32, 0.36)"
                stroke="rgba(255, 255, 255, 0.14)"
                strokeWidth="1"
              />

              {/* 36 Precision Degree Tick Marks (every 10°) */}
              {Array.from({ length: 36 }).map((_, idx) => {
                const deg = idx * 10;
                const isCardinal = deg % 90 === 0;
                const isIntercardinal = deg % 45 === 0 && !isCardinal;
                const rad = ((deg - 90) * Math.PI) / 180;
                const outerR = 96;
                const innerR = isCardinal ? 85 : isIntercardinal ? 88 : 91;
                const x1 = 110 + Math.cos(rad) * innerR;
                const y1 = 110 + Math.sin(rad) * innerR;
                const x2 = 110 + Math.cos(rad) * outerR;
                const y2 = 110 + Math.sin(rad) * outerR;

                return (
                  <line
                    key={deg}
                    x1={x1.toFixed(1)}
                    y1={y1.toFixed(1)}
                    x2={x2.toFixed(1)}
                    y2={y2.toFixed(1)}
                    stroke={
                      isCardinal
                        ? deg === 0
                          ? '#F2B866'
                          : 'rgba(255, 255, 255, 0.75)'
                        : isIntercardinal
                        ? 'rgba(255, 255, 255, 0.42)'
                        : 'rgba(255, 255, 255, 0.18)'
                    }
                    strokeWidth={isCardinal ? 1.8 : isIntercardinal ? 1.2 : 0.9}
                    strokeLinecap="round"
                  />
                );
              })}

              {/* Speed Progress Track */}
              <circle
                cx="110"
                cy="110"
                r={arcRadius}
                fill="none"
                stroke="rgba(255, 255, 255, 0.08)"
                strokeWidth="4.5"
              />

              {/* Animated Wind Speed Progress Arc */}
              <circle
                cx="110"
                cy="110"
                r={arcRadius}
                fill="none"
                stroke="url(#windSpeedArcGrad)"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                transform="rotate(-90 110 110)"
                className="transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
              />

              {/* Inner Hub Dial */}
              <circle
                cx="110"
                cy="110"
                r="57"
                fill="url(#windDialCenterBg)"
                stroke="rgba(255, 255, 255, 0.12)"
                strokeWidth="1"
              />

              {/* Cardinal Letters (N, E, S, W) */}
              <text
                x="110"
                y="34"
                textAnchor="middle"
                fill="#F2B866"
                fontSize="10"
                fontWeight="700"
                fontFamily="Space Mono, monospace"
              >
                N
              </text>
              <text
                x="189"
                y="113.5"
                textAnchor="middle"
                fill="rgba(226, 232, 240, 0.72)"
                fontSize="9.5"
                fontFamily="Space Mono, monospace"
              >
                E
              </text>
              <text
                x="110"
                y="194"
                textAnchor="middle"
                fill="rgba(226, 232, 240, 0.72)"
                fontSize="9.5"
                fontFamily="Space Mono, monospace"
              >
                S
              </text>
              <text
                x="31"
                y="113.5"
                textAnchor="middle"
                fill="rgba(226, 232, 240, 0.72)"
                fontSize="9.5"
                fontFamily="Space Mono, monospace"
              >
                W
              </text>
            </svg>

            {/* Rotating Wind Direction Vane Layer (Tailwind CSS smooth rotation animation) */}
            <div
              className="absolute inset-0 pointer-events-none transition-transform duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none will-change-transform"
              style={{ transform: `rotate(${displayAngle}deg)` }}
            >
              <svg viewBox="0 0 220 220" className="w-full h-full overflow-visible">
                {/* Warm Gold Origin Fin (indicates direction wind blows FROM on compass perimeter) */}
                <polygon
                  points="110,13 104,28 110,24 116,28"
                  fill="#F2B866"
                />
                <circle
                  cx="110"
                  cy="28"
                  r="2.4"
                  fill="#071120"
                  stroke="#F2B866"
                  strokeWidth="1.4"
                />

                {/* Opposite Sky-Cyan Downwind Tail Pointer (indicates airflow destination) */}
                <polygon
                  points="110,206 105.5,193 114.5,193"
                  fill="#38BDF8"
                  fillOpacity="0.9"
                />
                <line
                  x1="110"
                  y1="173"
                  x2="110"
                  y2="195"
                  stroke="#38BDF8"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeOpacity="0.85"
                />
              </svg>
            </div>

            {/* Center Speed & Direction Hub Readout */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
              <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#F2B866]">
                {cardinalFrom} · {normalizedDirection}°
              </span>
              <span className="font-display text-4xl sm:text-[2.75rem] font-semibold leading-none text-white tabular-nums mt-1 weather-hero-text-shadow">
                {displayedSpeed}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/65 mt-1">
                {unitLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Structured Meteorological Telemetry */}
        <div className="sm:col-span-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="pt-2.5 border-t border-white/12">
              <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/50 block">
                Airflow Vector
              </span>
              <div className="font-mono text-sm font-semibold text-white tabular-nums mt-1">
                {cardinalFrom} → {cardinalTo}
              </div>
              <span className="font-mono text-[10px] text-white/55 block mt-0.5 tabular-nums">
                From {normalizedDirection}° true
              </span>
            </div>

            <div className="pt-2.5 border-t border-white/12">
              <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/50 block">
                Beaufort Scale
              </span>
              <div className="font-mono text-sm font-semibold text-white tabular-nums mt-1">
                Force {beaufort.force}
                <span className="text-[10px] text-white/45 font-normal"> / 12</span>
              </div>
              <span
                className="font-mono text-[10px] block mt-0.5 truncate"
                style={{ color: beaufort.accentHex }}
              >
                {beaufort.label}
              </span>
            </div>

            <div className="pt-2.5 border-t border-white/12">
              <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/50 block">
                24h Peak Wind
              </span>
              <div className="font-mono text-sm font-semibold text-[#38BDF8] tabular-nums mt-1">
                {displayedPeak} <span className="text-[10px] text-white/55 font-normal">{unitLabel}</span>
              </div>
            </div>

            <div className="pt-2.5 border-t border-white/12">
              <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/50 block">
                24h Average
              </span>
              <div className="font-mono text-sm font-semibold text-white tabular-nums mt-1">
                {displayedAvg} <span className="text-[10px] text-white/55 font-normal">{unitLabel}</span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-white/12">
            <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/50 block mb-1">
              Surface Condition
            </span>
            <p className="text-xs text-white/80 leading-relaxed">{beaufort.description}</p>
          </div>
        </div>
      </div>
    </article>
  );
};
