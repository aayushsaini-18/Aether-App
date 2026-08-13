import * as SunCalc from 'suncalc';

export interface MoonDataResult {
  moonriseIso: string | null;
  moonsetIso: string | null;
  alwaysUp: boolean;
  alwaysDown: boolean;
  phaseFraction: number; // 0.0 to 1.0 (phase angle)
  phaseName: string;
  illuminationPercent: number; // 0 to 100
  altitude: number; // in radians
  azimuth: number; // in radians
  isMoonUp: boolean;
  moonX: number; // 10 to 90 %
  moonY: number; // 12 to 85 %
  moonOpacity: number; // 0.0 to 1.0
  statusMessage: string;
  remainingText: string;
}

/**
 * Helper to safely parse ISO dates from Open-Meteo or standard dates into UNIX ms.
 */
function parseTimeMs(timeInput?: string | Date | number | null): number | null {
  if (!timeInput) return null;
  if (typeof timeInput === 'number') return timeInput;
  if (timeInput instanceof Date) return isNaN(timeInput.getTime()) ? null : timeInput.getTime();
  if (typeof timeInput === 'string') {
    if (!timeInput.endsWith('Z') && !/[+-]\d{2}:\d{2}$/.test(timeInput)) {
      const timePart = timeInput.includes('T') ? timeInput : `${timeInput}T00:00:00`;
      const parsed = new Date(`${timePart}Z`).getTime();
      return isNaN(parsed) ? null : parsed;
    }
    const parsed = new Date(timeInput).getTime();
    return isNaN(parsed) ? null : parsed;
  }
  return null;
}

/**
 * Get human-readable moon phase name from SunCalc phase value (0..1)
 */
export function getMoonPhaseName(phase: number): string {
  if (phase < 0.03 || phase > 0.97) return 'New Moon';
  if (phase < 0.22) return 'Waxing Crescent';
  if (phase < 0.28) return 'First Quarter';
  if (phase < 0.47) return 'Waxing Gibbous';
  if (phase < 0.53) return 'Full Moon';
  if (phase < 0.72) return 'Waning Gibbous';
  if (phase < 0.78) return 'Last Quarter';
  return 'Waning Crescent';
}

/**
 * Calculates exact astronomical Moonrise, Moonset, Moon Phase, Altitude, Azimuth,
 * and Live Sky Trajectory for a location and target timestamp.
 */
export function calculateMoonData(
  targetDateInput: Date | string | number,
  latitude: number,
  longitude: number,
  _timezone?: string,
  overrideMoonriseIso?: string | null,
  overrideMoonsetIso?: string | null
): MoonDataResult {
  const dateObj = typeof targetDateInput === 'string' || typeof targetDateInput === 'number'
    ? new Date(targetDateInput)
    : targetDateInput;

  const validDate = isNaN(dateObj.getTime()) ? new Date() : dateObj;
  const currentMs = parseTimeMs(targetDateInput) ?? validDate.getTime();

  // 1. Calculate Astronomical Illumination & Positions from SunCalc
  const illum = SunCalc.getMoonIllumination(validDate);
  const pos = SunCalc.getMoonPosition(validDate, latitude, longitude);

  const phaseFraction = illum.phase;
  const phaseName = getMoonPhaseName(phaseFraction);
  const illuminationPercent = Math.round(illum.fraction * 100);

  const altitude = pos.altitude; // radians
  const azimuth = pos.azimuth;   // radians

  // 2. Resolve Moonrise and Moonset ISO strings
  let moonriseIso = overrideMoonriseIso ?? null;
  let moonsetIso = overrideMoonsetIso ?? null;

  // Fallback to SunCalc if no override provided
  if (!moonriseIso || !moonsetIso) {
    const times = SunCalc.getMoonTimes(validDate, latitude, longitude);
    if (!moonriseIso && times.rise) moonriseIso = times.rise.toISOString();
    if (!moonsetIso && times.set) moonsetIso = times.set.toISOString();
  }

  const riseMs = parseTimeMs(moonriseIso);
  const setMs = parseTimeMs(moonsetIso);

  // 3. Determine Moon Visibility Status & Trajectory
  let isMoonUp = false;
  let moonProgress = 0; // 0 to 100%

  if (riseMs !== null && setMs !== null) {
    if (riseMs < setMs) {
      isMoonUp = currentMs >= riseMs && currentMs <= setMs;
      if (isMoonUp) {
        moonProgress = Math.min(100, Math.max(0, ((currentMs - riseMs) / (setMs - riseMs)) * 100));
      }
    } else {
      // Overnight lunar cycle (e.g., rises late evening, sets early morning)
      isMoonUp = currentMs >= riseMs || currentMs <= setMs;
      if (isMoonUp) {
        const fullSpan = (setMs + 24 * 3600 * 1000) - riseMs;
        const elapsed = currentMs >= riseMs ? (currentMs - riseMs) : (currentMs + 24 * 3600 * 1000 - riseMs);
        moonProgress = Math.min(100, Math.max(0, (elapsed / fullSpan) * 100));
      }
    }
  } else {
    // Altitude fallback if no explicit rise/set timestamps available
    isMoonUp = altitude > -0.05;
    if (isMoonUp) {
      moonProgress = Math.min(100, Math.max(0, ((altitude + 0.05) / 1.1) * 100));
    }
  }

  // 4. Live Trajectory Position Mapping (X: 15% to 85%, Y: 14% to 52%)
  let moonX = 50;
  let moonY = 85; // Default below horizon
  let moonOpacity = 0;

  if (isMoonUp) {
    // Trajectory arc across the sky
    const arcAngle = (moonProgress / 100) * Math.PI;
    moonX = 15 + (moonProgress / 100) * 70;
    moonY = 52 - Math.sin(arcAngle) * 38;

    // Smooth horizon fade in/out during first and last 5% of path
    if (moonProgress < 5) {
      moonOpacity = Math.max(0, moonProgress / 5);
    } else if (moonProgress > 95) {
      moonOpacity = Math.max(0, (100 - moonProgress) / 5);
    } else {
      moonOpacity = 1.0;
    }
  } else {
    moonOpacity = 0;
    moonY = 85; // Hidden below horizon
  }

  // 5. Status Message & Remaining Time Formatting
  let statusMessage = isMoonUp ? `Moon Visible (${phaseName})` : `Moon Hidden (${phaseName})`;
  let remainingText = '';

  if (riseMs !== null && setMs !== null) {
    if (currentMs < riseMs) {
      const diffMs = riseMs - currentMs;
      const hrs = Math.floor(diffMs / (1000 * 60 * 60));
      const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      remainingText = `Moonrise in ${hrs}h ${mins}m`;
    } else if (isMoonUp) {
      const remainingMs = setMs > currentMs ? (setMs - currentMs) : ((setMs + 24 * 3600 * 1000) - currentMs);
      const hrs = Math.floor(remainingMs / (1000 * 60 * 60));
      const mins = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
      remainingText = `${hrs}h ${mins}m lunar visibility remaining`;
    } else {
      remainingText = 'Moon has set for today';
    }
  } else {
    remainingText = isMoonUp ? 'Moon visible in sky' : 'Moon below horizon';
  }

  return {
    moonriseIso,
    moonsetIso,
    alwaysUp: false,
    alwaysDown: false,
    phaseFraction,
    phaseName,
    illuminationPercent,
    altitude,
    azimuth,
    isMoonUp,
    moonX,
    moonY,
    moonOpacity,
    statusMessage,
    remainingText,
  };
}
