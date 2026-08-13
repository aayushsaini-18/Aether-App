import { WeatherData } from '../types/weather';
import { calculateMoonData } from './astronomyEngine';

export type WeatherVisualStateId =
  | 'clear-day'
  | 'clear-night'
  | 'sunrise'
  | 'sunset'
  | 'partly-cloudy-day'
  | 'partly-cloudy-night'
  | 'cloudy'
  | 'rain'
  | 'heavy-rain'
  | 'thunderstorm'
  | 'snow'
  | 'fog';

export type DayPeriod = 'morning' | 'midday' | 'afternoon' | 'sunrise' | 'sunset' | 'night';

export interface WeatherVisualState {
  id: WeatherVisualStateId;
  label: string;
  gradient: string;
  ambientLightColor: string;
  cloudDensity: 'none' | 'light' | 'medium' | 'heavy';
  precipitation: 'none' | 'light-rain' | 'heavy-rain' | 'thunder' | 'snow';
  celestial: 'sun' | 'moon' | 'rising-sun' | 'setting-sun' | 'none';
  hasFog: boolean;
  hasLightning: boolean;
  hasStars: boolean;
  hasSunRays: boolean;
  dayPeriod: DayPeriod;
}

export interface SolarPhysicsResult {
  progress: number; // 0.0 = sunrise, 0.5 = solar noon, 1.0 = sunset
  dayPeriod: DayPeriod;
  isDay: boolean;
  isSunrise: boolean;
  isSunset: boolean;
  isTwilight: boolean;
  isNight: boolean;
  sunX: number;
  sunY: number;
  sunOpacity: number;
  starOpacity: number;
  moonX: number;
  moonY: number;
  moonOpacity: number;
  moonPhaseFraction: number;
  moonIlluminationPercent: number;
  moonPhaseName: string;
  isMoonUp: boolean;
  horizonGlowOpacity: number;
  horizonGlowGradient: string;
  skyGradient: string;
  ambientLightColor: string;
}

/**
  * Computes exact solar mechanics, trajectory, sky lighting & horizon ambient
  * continuously based on real location time relative to sunrise/sunset timestamps.
  */
export function computeSolarPhysics(
  currentTimeStr?: string,
  sunriseStr?: string,
  sunsetStr?: string,
  isDayDefault: boolean = true,
  elapsedMsOffset: number = 0,
  latitude?: number,
  longitude?: number,
  moonriseStr?: string,
  moonsetStr?: string
): SolarPhysicsResult {
  let curMs = 0;
  let riseMs = 0;
  let setMs = 0;
  let isValid = false;

  if (currentTimeStr && sunriseStr && sunsetStr) {
    try {
      const curDate = new Date(currentTimeStr);
      const riseDate = new Date(sunriseStr);
      const setDate = new Date(sunsetStr);

      if (!isNaN(curDate.getTime()) && !isNaN(riseDate.getTime()) && !isNaN(setDate.getTime())) {
        curMs = curDate.getTime() + elapsedMsOffset;
        riseMs = riseDate.getTime();
        setMs = setDate.getTime();
        isValid = true;
      }
    } catch {
      isValid = false;
    }
  }

  if (!isValid) {
    const now = new Date(Date.now() + elapsedMsOffset);
    const year = now.getFullYear();
    const month = now.getMonth();
    const date = now.getDate();

    curMs = now.getTime();
    riseMs = new Date(year, month, date, 6, 0, 0).getTime();
    setMs = new Date(year, month, date, 20, 0, 0).getTime();
  }

  const dayDurationMs = Math.max(36000000, setMs - riseMs);
  const TWILIGHT_MS = 50 * 60 * 1000; // 50 minutes civil twilight window

  let progress = 0;
  if (curMs >= riseMs && curMs <= setMs) {
    progress = (curMs - riseMs) / dayDurationMs; // 0.0 to 1.0
  } else if (curMs > setMs) {
    progress = 1.0 + (curMs - setMs) / TWILIGHT_MS; // 1.0 to 2.0+
  } else {
    progress = - (riseMs - curMs) / TWILIGHT_MS; // -1.0+ to 0.0
  }

  const isSunrise = progress >= -0.8 && progress < 0.12;
  const isSunset = progress >= 0.88 && progress <= 1.8;
  const isDay = progress >= 0.0 && progress <= 1.0;
  const isTwilight = (progress >= 1.0 && progress <= 1.8) || (progress >= -0.8 && progress < 0.0);
  const isNight = progress < -0.8 || progress > 1.8;

  let dayPeriod: DayPeriod = 'midday';
  if (isNight) dayPeriod = 'night';
  else if (progress < 0.05) dayPeriod = 'sunrise';
  else if (progress < 0.28) dayPeriod = 'morning';
  else if (progress < 0.72) dayPeriod = 'midday';
  else if (progress < 0.95) dayPeriod = 'afternoon';
  else dayPeriod = 'sunset';

  // Smooth arc across the sky
  let sunX = 50;
  let sunY = 18;

  if (progress >= 0.0 && progress <= 1.0) {
    sunX = 16 + progress * 68; // 16% to 84%
    sunY = 48 - Math.sin(progress * Math.PI) * 36; // 48% at horizon to 12% at noon
  } else if (progress < 0.0) {
    const clampedP = Math.max(-1.0, progress);
    sunX = 16 + clampedP * 8;
    sunY = 48 - clampedP * 12;
  } else {
    const clampedP = Math.min(2.0, progress);
    sunX = 84 + (clampedP - 1.0) * 8;
    sunY = 48 + (clampedP - 1.0) * 12;
  }

  // Sun Opacity
  let sunOpacity = 0;
  if (progress >= 0.0 && progress <= 1.0) {
    sunOpacity = 1.0;
  } else if (progress >= -0.8 && progress < 0.0) {
    sunOpacity = (progress + 0.8) / 0.8;
  } else if (progress > 1.0 && progress <= 1.8) {
    sunOpacity = 1.0 - (progress - 1.0) / 0.8;
  } else {
    sunOpacity = 0.0;
  }

  // Star Opacity
  let starOpacity = 0;
  if (isNight) {
    starOpacity = 1.0;
  } else if (progress >= -0.8 && progress < 0.0) {
    starOpacity = -progress / 0.8;
  } else if (progress > 1.0 && progress <= 1.8) {
    starOpacity = (progress - 1.0) / 0.8;
  } else {
    starOpacity = 0.0;
  }

  // Calculate Astronomical Moon Position & Trajectory
  const lat = latitude ?? 40.7128;
  const lng = longitude ?? -74.0060;
  const targetDate = new Date(curMs);
  const moonData = calculateMoonData(targetDate, lat, lng, undefined, moonriseStr, moonsetStr);

  const moonX = moonData.moonX;
  const moonY = moonData.moonY;
  const moonOpacity = moonData.moonOpacity;
  const moonPhaseFraction = moonData.phaseFraction;
  const moonIlluminationPercent = moonData.illuminationPercent;
  const moonPhaseName = moonData.phaseName;
  const isMoonUp = moonData.isMoonUp;

  // Horizon Glow Opacity & Gradient
  let horizonGlowOpacity = 0;
  let horizonGlowGradient = 'from-amber-500/30 via-rose-500/20 to-transparent';

  if (progress >= -0.8 && progress < 0.2) {
    const norm = Math.sin(((progress + 0.8) / 1.0) * Math.PI);
    horizonGlowOpacity = norm * 0.85;
    horizonGlowGradient = 'from-amber-400/40 via-orange-500/25 via-rose-500/15 to-transparent';
  } else if (progress >= 0.8 && progress <= 1.8) {
    const norm = Math.sin(((progress - 0.8) / 1.0) * Math.PI);
    horizonGlowOpacity = norm * 0.90;
    horizonGlowGradient = 'from-rose-500/45 via-amber-500/30 via-purple-600/20 to-transparent';
  } else if (progress >= 0.2 && progress < 0.8) {
    horizonGlowOpacity = 0.22;
    horizonGlowGradient = 'from-sky-300/20 via-amber-100/10 to-transparent';
  }

  // Sky Gradient
  let skyGradient = 'from-[#060a14] via-[#040810] to-[#020408]';
  let ambientLightColor = 'rgba(56, 189, 248, 0.15)';

  if (isNight) {
    skyGradient = 'from-[#060a14] via-[#040810] to-[#020408]';
    ambientLightColor = 'rgba(56, 189, 248, 0.15)';
  } else if (progress < 0.0) {
    skyGradient = 'from-[#091124] via-[#1a1738] via-[#3a1d35] to-[#080c1a]';
    ambientLightColor = 'rgba(251, 146, 60, 0.35)';
  } else if (progress < 0.25) {
    skyGradient = 'from-[#0c2242] via-[#0e2c52] to-[#061224]';
    ambientLightColor = 'rgba(251, 191, 36, 0.30)';
  } else if (progress < 0.75) {
    skyGradient = 'from-[#0f284a] via-[#0b1d36] to-[#050b18]';
    ambientLightColor = 'rgba(56, 189, 248, 0.28)';
  } else if (progress < 0.92) {
    skyGradient = 'from-[#122340] via-[#192742] to-[#08101f]';
    ambientLightColor = 'rgba(245, 158, 11, 0.32)';
  } else if (progress <= 1.15) {
    skyGradient = 'from-[#1a1738] via-[#3d1a36] via-[#4d202d] to-[#0a0d1d]';
    ambientLightColor = 'rgba(244, 63, 94, 0.38)';
  } else {
    skyGradient = 'from-[#0c1026] via-[#16122b] via-[#1e132e] to-[#060814]';
    ambientLightColor = 'rgba(168, 85, 247, 0.25)';
  }

  return {
    progress,
    dayPeriod,
    isDay,
    isSunrise,
    isSunset,
    isTwilight,
    isNight,
    sunX,
    sunY,
    sunOpacity,
    starOpacity,
    moonX,
    moonY,
    moonOpacity,
    moonPhaseFraction,
    moonIlluminationPercent,
    moonPhaseName,
    isMoonUp,
    horizonGlowOpacity,
    horizonGlowGradient,
    skyGradient,
    ambientLightColor,
  };
}

/**
 * Calculates whether the current time is around sunrise or sunset.
 * Sunrise window: [-45 min, +45 min] around sunrise time.
 * Sunset window: [-45 min, +45 min] around sunset time.
 */
export function getTimePhase(
  currentTimeStr?: string,
  sunriseStr?: string,
  sunsetStr?: string,
  isDayDefault: boolean = true
): 'sunrise' | 'sunset' | 'day' | 'night' {
  if (!currentTimeStr || !sunriseStr || !sunsetStr) {
    return isDayDefault ? 'day' : 'night';
  }

  try {
    const curDate = new Date(currentTimeStr);
    const riseDate = new Date(sunriseStr);
    const setDate = new Date(sunsetStr);

    if (isNaN(curDate.getTime()) || isNaN(riseDate.getTime()) || isNaN(setDate.getTime())) {
      return isDayDefault ? 'day' : 'night';
    }

    const curMs = curDate.getTime();
    const riseMs = riseDate.getTime();
    const setMs = setDate.getTime();

    const WINDOW_MS = 45 * 60 * 1000; // 45 minutes

    if (Math.abs(curMs - riseMs) <= WINDOW_MS) {
      return 'sunrise';
    }
    if (Math.abs(curMs - setMs) <= WINDOW_MS) {
      return 'sunset';
    }

    if (curMs > riseMs && curMs < setMs) {
      return 'day';
    }
    return 'night';
  } catch {
    return isDayDefault ? 'day' : 'night';
  }
}

export function getDayPeriod(
  currentTimeStr?: string,
  sunriseStr?: string,
  sunsetStr?: string,
  isDayDefault: boolean = true
): DayPeriod {
  const phase = getTimePhase(currentTimeStr, sunriseStr, sunsetStr, isDayDefault);
  if (phase === 'sunrise') return 'sunrise';
  if (phase === 'sunset') return 'sunset';
  if (phase === 'night') return 'night';

  if (currentTimeStr) {
    try {
      const d = new Date(currentTimeStr);
      if (!isNaN(d.getTime())) {
        const hour = d.getHours();
        if (hour >= 5 && hour < 10) return 'morning';
        if (hour >= 10 && hour < 15) return 'midday';
        if (hour >= 15 && hour < 20) return 'afternoon';
      }
    } catch {
      // fallback
    }
  }
  return 'midday';
}

export function computeWeatherVisualState(weatherData?: WeatherData | null): WeatherVisualState {
  if (!weatherData || !weatherData.current) {
    // Default fallback state: clear night
    return {
      id: 'clear-night',
      label: 'Clear Sky',
      gradient: 'from-[#060a14] via-[#040810] to-[#020408]',
      ambientLightColor: 'rgba(56, 189, 248, 0.15)',
      cloudDensity: 'none',
      precipitation: 'none',
      celestial: 'moon',
      hasFog: false,
      hasLightning: false,
      hasStars: true,
      hasSunRays: false,
      dayPeriod: 'night',
    };
  }

  const { current, daily } = weatherData;
  const code = current.weatherCode ?? 0;
  const isDay = current.isDay ?? true;
  const cloudCover = current.cloudCover ?? 0;
  const rain = current.rain ?? 0;

  const todayDaily = daily && daily.length > 0 ? daily[0] : null;
  const timePhase = getTimePhase(current.time, todayDaily?.sunrise, todayDaily?.sunset, isDay);
  const dayPeriod = getDayPeriod(current.time, todayDaily?.sunrise, todayDaily?.sunset, isDay);

  // 1. THUNDERSTORM (WMO 95, 96, 99)
  if (code >= 95) {
    return {
      id: 'thunderstorm',
      label: 'Thunderstorm',
      gradient: 'from-[#0f1122] via-[#090b16] to-[#04050a]',
      ambientLightColor: 'rgba(168, 85, 247, 0.25)',
      cloudDensity: 'heavy',
      precipitation: 'thunder',
      celestial: 'none',
      hasFog: false,
      hasLightning: true,
      hasStars: false,
      hasSunRays: false,
      dayPeriod,
    };
  }

  // 2. HEAVY RAIN / HEAVY SHOWERS (WMO 65, 82) OR rain > 4mm
  if (code === 65 || code === 82 || rain > 4) {
    return {
      id: 'heavy-rain',
      label: 'Heavy Rain',
      gradient: 'from-[#08182d] via-[#050f1d] to-[#02060c]',
      ambientLightColor: 'rgba(56, 189, 248, 0.2)',
      cloudDensity: 'heavy',
      precipitation: 'heavy-rain',
      celestial: 'none',
      hasFog: false,
      hasLightning: false,
      hasStars: false,
      hasSunRays: false,
      dayPeriod,
    };
  }

  // 3. REGULAR RAIN / DRIZZLE (WMO 51-63, 80, 81) OR rain > 0
  if ((code >= 51 && code <= 63) || code === 80 || code === 81 || rain > 0) {
    const stateId = isDay ? 'rain' : 'rain';
    return {
      id: stateId,
      label: 'Rain',
      gradient: isDay
        ? 'from-[#0c223a] via-[#081728] to-[#040a12]'
        : 'from-[#051120] via-[#030b15] to-[#020509]',
      ambientLightColor: 'rgba(56, 189, 248, 0.18)',
      cloudDensity: 'medium',
      precipitation: 'light-rain',
      celestial: isDay ? 'none' : 'moon',
      hasFog: false,
      hasLightning: false,
      hasStars: !isDay,
      hasSunRays: false,
      dayPeriod,
    };
  }

  // 4. SNOW (WMO 71-75)
  if (code >= 71 && code <= 75) {
    return {
      id: 'snow',
      label: 'Snow',
      gradient: isDay
        ? 'from-[#12233b] via-[#0d1a2c] to-[#060c15]'
        : 'from-[#0a1222] via-[#060b15] to-[#020408]',
      ambientLightColor: 'rgba(224, 242, 254, 0.25)',
      cloudDensity: 'medium',
      precipitation: 'snow',
      celestial: isDay ? 'none' : 'moon',
      hasFog: false,
      hasLightning: false,
      hasStars: !isDay,
      hasSunRays: false,
      dayPeriod,
    };
  }

  // 5. FOG / MIST (WMO 45, 48)
  if (code === 45 || code === 48) {
    return {
      id: 'fog',
      label: 'Foggy',
      gradient: 'from-[#151f2e] via-[#0f1723] to-[#060a10]',
      ambientLightColor: 'rgba(148, 163, 184, 0.2)',
      cloudDensity: 'medium',
      precipitation: 'none',
      celestial: 'none',
      hasFog: true,
      hasLightning: false,
      hasStars: false,
      hasSunRays: false,
      dayPeriod,
    };
  }

  // 6. SUNRISE / SUNSET SPECIAL TIME PHASES
  if (timePhase === 'sunrise') {
    return {
      id: 'sunrise',
      label: 'Sunrise',
      gradient: 'from-[#1e1328] via-[#3a1d33] via-[#73303c] to-[#0c1326]',
      ambientLightColor: 'rgba(251, 146, 60, 0.35)',
      cloudDensity: cloudCover > 40 ? 'light' : 'none',
      precipitation: 'none',
      celestial: 'rising-sun',
      hasFog: false,
      hasLightning: false,
      hasStars: true,
      hasSunRays: true,
      dayPeriod: 'sunrise',
    };
  }

  if (timePhase === 'sunset') {
    return {
      id: 'sunset',
      label: 'Sunset',
      gradient: 'from-[#181026] via-[#34182f] via-[#652636] to-[#080d1a]',
      ambientLightColor: 'rgba(244, 63, 94, 0.35)',
      cloudDensity: cloudCover > 40 ? 'light' : 'none',
      precipitation: 'none',
      celestial: 'setting-sun',
      hasFog: false,
      hasLightning: false,
      hasStars: true,
      hasSunRays: true,
      dayPeriod: 'sunset',
    };
  }

  // 7. OVERCAST / CLOUDY (WMO 3, or cloudCover > 70%)
  if (code === 3 || cloudCover > 70) {
    return {
      id: 'cloudy',
      label: 'Overcast',
      gradient: isDay
        ? 'from-[#131f32] via-[#0d1624] to-[#050910]'
        : 'from-[#080d18] via-[#050810] to-[#020408]',
      ambientLightColor: 'rgba(56, 189, 248, 0.12)',
      cloudDensity: 'heavy',
      precipitation: 'none',
      celestial: 'none',
      hasFog: false,
      hasLightning: false,
      hasStars: false,
      hasSunRays: false,
      dayPeriod,
    };
  }

  // 8. PARTLY CLOUDY (WMO 2, or cloudCover 25% - 70%)
  if (code === 2 || (cloudCover >= 25 && cloudCover <= 70)) {
    if (isDay) {
      const dayGradient =
        dayPeriod === 'morning'
          ? 'from-[#0b1e38] via-[#0e2746] to-[#06101e]'
          : dayPeriod === 'afternoon'
          ? 'from-[#0f223f] via-[#142644] to-[#06101e]'
          : 'from-[#0e1d35] via-[#0a1426] to-[#040810]';

      return {
        id: 'partly-cloudy-day',
        label: 'Partly Cloudy',
        gradient: dayGradient,
        ambientLightColor: 'rgba(56, 189, 248, 0.25)',
        cloudDensity: 'light',
        precipitation: 'none',
        celestial: 'sun',
        hasFog: false,
        hasLightning: false,
        hasStars: false,
        hasSunRays: true,
        dayPeriod,
      };
    } else {
      return {
        id: 'partly-cloudy-night',
        label: 'Partly Cloudy Night',
        gradient: 'from-[#0a1224] via-[#060b17] to-[#020408]',
        ambientLightColor: 'rgba(129, 140, 248, 0.2)',
        cloudDensity: 'light',
        precipitation: 'none',
        celestial: 'moon',
        hasFog: false,
        hasLightning: false,
        hasStars: true,
        hasSunRays: false,
        dayPeriod,
      };
    }
  }

  // 9. CLEAR DAY (WMO 0, 1)
  if (isDay) {
    const dayGradient =
      dayPeriod === 'morning'
        ? 'from-[#0b1e38] via-[#0e2746] to-[#06101e]'
        : dayPeriod === 'afternoon'
        ? 'from-[#0f223f] via-[#142644] to-[#06101e]'
        : 'from-[#0f2442] via-[#0b1a30] to-[#050910]';

    return {
      id: 'clear-day',
      label: 'Clear Day',
      gradient: dayGradient,
      ambientLightColor: 'rgba(251, 191, 36, 0.28)',
      cloudDensity: 'none',
      precipitation: 'none',
      celestial: 'sun',
      hasFog: false,
      hasLightning: false,
      hasStars: false,
      hasSunRays: true,
      dayPeriod,
    };
  }

  // 10. CLEAR NIGHT
  return {
    id: 'clear-night',
    label: 'Clear Night',
    gradient: 'from-[#060b18] via-[#040710] to-[#020408]',
    ambientLightColor: 'rgba(56, 189, 248, 0.15)',
    cloudDensity: 'none',
    precipitation: 'none',
    celestial: 'moon',
    hasFog: false,
    hasLightning: false,
    hasStars: true,
    hasSunRays: false,
    dayPeriod,
  };
}
