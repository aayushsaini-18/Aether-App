import React, { useEffect, useMemo, useState } from 'react';
import * as SunCalc from 'suncalc';
import { Sunrise, Sunset } from 'lucide-react';
import { formatCoordinates } from '../../utils/geographyHelpers';

interface SunriseSunsetCardProps {
  latitude: number;
  longitude: number;
  locationName?: string;
  timezone?: string;
}

interface SolarMetrics {
  sunrise: Date | null;
  sunset: Date | null;
  dawn: Date | null;
  dusk: Date | null;
  solarNoon: Date | null;
  daylightDuration: string;
  progress: number;
  isDaylight: boolean;
  statusLabel: string;
  countdownLabel: string;
  altitudeDeg: number;
}

function isValidDate(d?: Date | null): d is Date {
  return Boolean(d && !Number.isNaN(d.getTime()));
}

function formatInTimezone(date: Date | null, timezone?: string): string {
  if (!isValidDate(date)) return '—';
  try {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: timezone || undefined,
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  }
}

function formatDuration(ms: number): string {
  const safeMs = Math.max(0, ms);
  const totalMinutes = Math.round(safeMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes.toString().padStart(2, '0')}m`;
}

function getTargetSolarNoonDate(now: Date, longitude: number, timezone?: string): Date {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone || undefined,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);

    const year = Number(parts.find((p) => p.type === 'year')?.value);
    const month = Number(parts.find((p) => p.type === 'month')?.value);
    const day = Number(parts.find((p) => p.type === 'day')?.value);

    if (year && month && day) {
      const approxSolarNoonUtcMs =
        Date.UTC(year, month - 1, day, 12, 0, 0) - (longitude / 15) * 3600 * 1000;
      return new Date(approxSolarNoonUtcMs);
    }
  } catch {
    // Fallback
  }
  return now;
}

export const SunriseSunsetCard: React.FC<SunriseSunsetCardProps> = ({
  latitude,
  longitude,
  locationName,
  timezone,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(interval);
  }, []);

  const coordsText = useMemo(
    () => formatCoordinates(latitude, longitude),
    [latitude, longitude]
  );

  const solar: SolarMetrics = useMemo(() => {
    const targetDate = getTargetSolarNoonDate(now, longitude, timezone);
    const times = SunCalc.getTimes(targetDate, latitude, longitude);
    const sunPos = SunCalc.getPosition(now, latitude, longitude);
    const altitudeDeg = Number(((sunPos.altitude * 180) / Math.PI).toFixed(1));

    const sunrise = isValidDate(times.sunrise) ? times.sunrise : null;
    const sunset = isValidDate(times.sunset) ? times.sunset : null;
    const dawn = isValidDate(times.dawn) ? times.dawn : null;
    const dusk = isValidDate(times.dusk) ? times.dusk : null;
    const solarNoon = isValidDate(times.solarNoon) ? times.solarNoon : null;

    if (!sunrise || !sunset) {
      const alwaysLight = altitudeDeg >= 0;
      return {
        sunrise,
        sunset,
        dawn,
        dusk,
        solarNoon,
        daylightDuration: alwaysLight ? '24h 00m' : '0h 00m',
        progress: alwaysLight ? 50 : 0,
        isDaylight: alwaysLight,
        statusLabel: alwaysLight ? 'Midnight Sun' : 'Polar Night',
        countdownLabel: alwaysLight ? 'Sun stays above horizon' : 'Sun stays below horizon',
        altitudeDeg,
      };
    }

    const nowMs = now.getTime();
    const riseMs = sunrise.getTime();
    const setMs = sunset.getTime();
    const daylightMs = Math.max(0, setMs - riseMs);
    const daylightDuration = formatDuration(daylightMs);

    let progress = 0;
    let isDaylight = false;
    let statusLabel = 'Night';
    let countdownLabel = '';

    if (nowMs < riseMs) {
      progress = 0;
      isDaylight = false;
      statusLabel = 'Pre-Dawn';
      countdownLabel = `Sunrise in ${formatDuration(riseMs - nowMs)}`;
    } else if (nowMs > setMs) {
      progress = 100;
      isDaylight = false;
      statusLabel = 'After Sunset';
      const tomorrowTarget = new Date(targetDate.getTime() + 24 * 3600 * 1000);
      const tomorrowTimes = SunCalc.getTimes(tomorrowTarget, latitude, longitude);
      if (isValidDate(tomorrowTimes.sunrise)) {
        countdownLabel = `Next sunrise in ${formatDuration(tomorrowTimes.sunrise.getTime() - nowMs)}`;
      } else {
        countdownLabel = 'Sun below horizon';
      }
    } else {
      isDaylight = true;
      progress = daylightMs > 0 ? Math.min(100, Math.max(0, ((nowMs - riseMs) / daylightMs) * 100)) : 50;
      statusLabel = progress < 50 ? 'Ascending' : 'Descending';
      countdownLabel = `Sunset in ${formatDuration(setMs - nowMs)}`;
    }

    return {
      sunrise,
      sunset,
      dawn,
      dusk,
      solarNoon,
      daylightDuration,
      progress,
      isDaylight,
      statusLabel,
      countdownLabel,
      altitudeDeg,
    };
  }, [now, latitude, longitude, timezone]);

  const viewWidth = 320;
  const viewHeight = 104;
  const horizonY = 74;
  const startX = 28;
  const endX = 292;
  const arcWidth = endX - startX;
  const arcHeight = 56;

  const sampleCount = 48;
  const fullCurvePoints: string[] = [];
  const elapsedCurvePoints: string[] = [];
  const clampedFraction = Math.min(1, Math.max(0, solar.progress / 100));

  for (let i = 0; i <= sampleCount; i++) {
    const t = i / sampleCount;
    const x = startX + t * arcWidth;
    const y = horizonY - Math.sin(t * Math.PI) * arcHeight;
    const cmd = `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    fullCurvePoints.push(cmd);
    if (t <= clampedFraction) {
      elapsedCurvePoints.push(cmd);
    }
  }

  const sunMarkerX = startX + clampedFraction * arcWidth;
  const sunMarkerY = solar.isDaylight
    ? horizonY - Math.sin(clampedFraction * Math.PI) * arcHeight
    : horizonY + 12;

  const fullPathD = fullCurvePoints.join(' ');
  const elapsedPathD =
    solar.isDaylight && elapsedCurvePoints.length > 1
      ? `${elapsedCurvePoints.join(' ')} L ${sunMarkerX.toFixed(1)} ${sunMarkerY.toFixed(1)}`
      : '';

  const fillAreaD =
    solar.isDaylight && elapsedCurvePoints.length > 1
      ? `${elapsedPathD} L ${sunMarkerX.toFixed(1)} ${horizonY} L ${startX} ${horizonY} Z`
      : '';

  return (
    <article
      id="sunrise-sunset-coordinate-card"
      className="weather-glass p-5 sm:p-6 space-y-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="weather-mono-label block mb-1">Solar Ephemeris</span>
          <p className="font-mono text-[10px] tracking-[0.08em] text-white/60 tabular-nums">
            {locationName ? `${locationName} · ` : ''}
            {coordsText}
          </p>
        </div>

        <div className="text-right shrink-0">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#F2B866] font-bold block">
            {solar.statusLabel}
          </span>
          <span className="font-mono text-[10px] text-white/60 tabular-nums">
            Alt {solar.altitudeDeg > 0 ? `+${solar.altitudeDeg}°` : `${solar.altitudeDeg}°`}
          </span>
        </div>
      </div>

      {/* Primary Sunrise & Sunset Readout */}
      <div className="grid grid-cols-2 gap-4 pt-1">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-white/65">
            <Sunrise className="w-3.5 h-3.5 text-[#F2B866] shrink-0" />
            <span className="font-mono text-[10px] uppercase tracking-[0.12em]">Sunrise</span>
          </div>
          <div className="font-display text-3xl sm:text-[2.1rem] font-semibold leading-none text-white tabular-nums">
            {formatInTimezone(solar.sunrise, timezone)}
          </div>
          <div className="font-mono text-[10px] text-white/50 tabular-nums">
            Dawn {formatInTimezone(solar.dawn, timezone)}
          </div>
        </div>

        <div className="space-y-1 text-right">
          <div className="flex items-center justify-end gap-1.5 text-white/65">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em]">Sunset</span>
            <Sunset className="w-3.5 h-3.5 text-[#F2B866] shrink-0" />
          </div>
          <div className="font-display text-3xl sm:text-[2.1rem] font-semibold leading-none text-white tabular-nums">
            {formatInTimezone(solar.sunset, timezone)}
          </div>
          <div className="font-mono text-[10px] text-white/50 tabular-nums">
            Dusk {formatInTimezone(solar.dusk, timezone)}
          </div>
        </div>
      </div>

      {/* Coordinate Solar Horizon Visualizer */}
      <div className="w-full pt-1">
        <svg
          viewBox={`0 0 ${viewWidth} ${viewHeight}`}
          className="w-full h-[92px] overflow-visible"
          role="img"
          aria-label={`Solar arc from sunrise at ${formatInTimezone(solar.sunrise, timezone)} to sunset at ${formatInTimezone(solar.sunset, timezone)}`}
        >
          <defs>
            <linearGradient id="solarEphemerisFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F2B866" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#F2B866" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          <rect
            x="0"
            y={horizonY}
            width={viewWidth}
            height={viewHeight - horizonY}
            fill="rgba(255, 255, 255, 0.03)"
          />

          <line
            x1={viewWidth / 2}
            y1={horizonY - arcHeight - 6}
            x2={viewWidth / 2}
            y2={horizonY}
            stroke="rgba(255, 255, 255, 0.14)"
            strokeDasharray="2 3"
            strokeWidth="1"
          />

          {fillAreaD && <path d={fillAreaD} fill="url(#solarEphemerisFill)" />}

          <path
            d={fullPathD}
            fill="none"
            stroke="rgba(255, 255, 255, 0.22)"
            strokeWidth="1.25"
            strokeDasharray="3 4"
          />

          {elapsedPathD && (
            <path
              d={elapsedPathD}
              fill="none"
              stroke="#F2B866"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          )}

          <line
            x1="8"
            y1={horizonY}
            x2={viewWidth - 8}
            y2={horizonY}
            stroke="rgba(255, 255, 255, 0.25)"
            strokeWidth="1"
          />

          <circle cx={startX} cy={horizonY} r="2.5" fill="#F2B866" />
          <circle cx={endX} cy={horizonY} r="2.5" fill="#F2B866" />

          <text
            x={startX}
            y={horizonY + 15}
            textAnchor="middle"
            fill="rgba(226, 232, 240, 0.55)"
            fontSize="8.5"
            fontFamily="Space Mono, monospace"
          >
            RISE
          </text>
          <text
            x={viewWidth / 2}
            y={horizonY - arcHeight - 9}
            textAnchor="middle"
            fill="rgba(226, 232, 240, 0.65)"
            fontSize="8"
            fontFamily="Space Mono, monospace"
          >
            NOON {formatInTimezone(solar.solarNoon, timezone)}
          </text>
          <text
            x={endX}
            y={horizonY + 15}
            textAnchor="middle"
            fill="rgba(226, 232, 240, 0.55)"
            fontSize="8.5"
            fontFamily="Space Mono, monospace"
          >
            SET
          </text>

          <g transform={`translate(${sunMarkerX}, ${sunMarkerY})`}>
            <circle
              r="10"
              fill={solar.isDaylight ? 'rgba(242, 184, 102, 0.22)' : 'rgba(56, 189, 248, 0.16)'}
            />
            <circle
              r="4.5"
              fill={solar.isDaylight ? '#F2B866' : '#38BDF8'}
              stroke="#071120"
              strokeWidth="1.5"
            />
          </g>
        </svg>
      </div>

      <div className="pt-3 border-t border-white/12 flex items-center justify-between gap-2 font-mono text-[10px] text-white/70 tabular-nums">
        <span>Daylight · {solar.daylightDuration}</span>
        <span className="text-white">{solar.countdownLabel}</span>
      </div>
    </article>
  );
};
