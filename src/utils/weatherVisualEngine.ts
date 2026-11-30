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

export type AtmospherePreviewMode =
  | 'live'
  | 'sunny'
  | 'partly-cloudy'
  | 'rain'
  | 'storm'
  | 'snow'
  | 'sunset'
  | 'night';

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
  windSpeed: number;
  windDirection: number;
  cloudTint: 'day' | 'golden' | 'storm' | 'night' | 'snow';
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
    setMs = new Date(year, month, date, 19, 30, 0).getTime();
    if (!isDayDefault && curMs >= riseMs && curMs <= setMs) {
      curMs = new Date(year, month, date, 22, 30, 0).getTime();
    }
  }

  const dayDurationMs = Math.max(36000000, setMs - riseMs);
  const TWILIGHT_MS = 50 * 60 * 1000; // 50 minutes civil twilight window

  let progress = 0;
  if (curMs >= riseMs && curMs <= setMs) {
    progress = (curMs - riseMs) / dayDurationMs; // 0.0 to 1.0
  } else if (curMs > setMs) {
    progress = 1.0 + (curMs - setMs) / TWILIGHT_MS; // 1.0 to 2.0+
  } else {
    progress = -(riseMs - curMs) / TWILIGHT_MS; // -1.0+ to 0.0
  }

  const isSunrise = progress >= -0.8 && progress < 0.14;
  const isSunset = progress >= 0.86 && progress <= 1.8;
  const isDay = progress >= 0.0 && progress <= 1.0;
  const isTwilight = (progress >= 1.0 && progress <= 1.8) || (progress >= -0.8 && progress < 0.0);
  const isNight = progress < -0.8 || progress > 1.8;

  let dayPeriod: DayPeriod = 'midday';
  if (isNight) dayPeriod = 'night';
  else if (progress < 0.08) dayPeriod = 'sunrise';
  else if (progress < 0.3) dayPeriod = 'morning';
  else if (progress < 0.72) dayPeriod = 'midday';
  else if (progress < 0.9) dayPeriod = 'afternoon';
  else dayPeriod = 'sunset';

  // Smooth arc across the upper sky
  let sunX = 50;
  let sunY = 18;

  if (progress >= 0.0 && progress <= 1.0) {
    sunX = 16 + progress * 68; // 16% to 84%
    sunY = 44 - Math.sin(progress * Math.PI) * 30; // 44% near horizon to 14% at noon
  } else if (progress < 0.0) {
    const clampedP = Math.max(-1.0, progress);
    sunX = 16 + clampedP * 8;
    sunY = 44 - clampedP * 12;
  } else {
    const clampedP = Math.min(2.0, progress);
    sunX = 84 + (clampedP - 1.0) * 8;
    sunY = 44 + (clampedP - 1.0) * 12;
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
  const lng = longitude ?? -74.006;
  const targetDate = new Date(curMs);
  const moonData = calculateMoonData(targetDate, lat, lng, undefined, moonriseStr, moonsetStr);

  // Horizon Glow Opacity & Gradient
  let horizonGlowOpacity = 0;
  let horizonGlowGradient = 'from-amber-400/35 via-orange-400/20 to-transparent';

  if (progress >= -0.8 && progress < 0.2) {
    const norm = Math.sin(((progress + 0.8) / 1.0) * Math.PI);
    horizonGlowOpacity = norm * 0.92;
    horizonGlowGradient = 'from-amber-300/50 via-orange-400/30 via-rose-400/18 to-transparent';
  } else if (progress >= 0.8 && progress <= 1.8) {
    const norm = Math.sin(((progress - 0.8) / 1.0) * Math.PI);
    horizonGlowOpacity = norm * 0.95;
    horizonGlowGradient = 'from-orange-400/50 via-rose-500/32 via-purple-600/20 to-transparent';
  } else if (progress >= 0.2 && progress < 0.8) {
    horizonGlowOpacity = 0.32;
    horizonGlowGradient = 'from-sky-200/30 via-sky-300/14 to-transparent';
  }

  // Authentic Time-of-Day Sky Gradients (Luminous Cerulean Day, Golden Hour, Velvety Midnight)
  let skyGradient = 'from-[#040917] via-[#0a1630] to-[#13254a]';
  let ambientLightColor = 'rgba(56, 189, 248, 0.2)';

  if (isNight) {
    skyGradient = 'from-[#040917] via-[#0a1630] to-[#13254a]';
    ambientLightColor = 'rgba(56, 189, 248, 0.16)';
  } else if (progress < 0.08) {
    // Dawn / Sunrise
    skyGradient = 'from-[#1a2954] via-[#7c415e] via-[#d87c54] to-[#efc07c]';
    ambientLightColor = 'rgba(251, 146, 60, 0.38)';
  } else if (progress < 0.28) {
    // Crisp Morning Sky
    skyGradient = 'from-[#125394] via-[#2b7ec4] to-[#6cb4e8]';
    ambientLightColor = 'rgba(251, 191, 36, 0.32)';
  } else if (progress < 0.72) {
    // Bright Clear Midday Azure
    skyGradient = 'from-[#0d4a8e] via-[#1f74bd] to-[#5aa5df]';
    ambientLightColor = 'rgba(56, 189, 248, 0.32)';
  } else if (progress < 0.88) {
    // Warm Golden Afternoon
    skyGradient = 'from-[#174b87] via-[#3472ad] to-[#87a9cc]';
    ambientLightColor = 'rgba(245, 158, 11, 0.32)';
  } else if (progress <= 1.15) {
    // Sunset / Golden Dusk
    skyGradient = 'from-[#17214a] via-[#6e365c] via-[#c9614b] to-[#efa65f]';
    ambientLightColor = 'rgba(244, 63, 94, 0.4)';
  } else {
    // Deep Twilight
    skyGradient = 'from-[#0b122b] via-[#1c234b] to-[#322d54]';
    ambientLightColor = 'rgba(139, 92, 246, 0.25)';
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
    moonX: moonData.moonX,
    moonY: moonData.moonY,
    moonOpacity: moonData.moonOpacity,
    moonPhaseFraction: moonData.phaseFraction,
    moonIlluminationPercent: moonData.illuminationPercent,
    moonPhaseName: moonData.phaseName,
    isMoonUp: moonData.isMoonUp,
    horizonGlowOpacity,
    horizonGlowGradient,
    skyGradient,
    ambientLightColor,
  };
}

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

    const WINDOW_MS = 45 * 60 * 1000;

    if (Math.abs(curMs - riseMs) <= WINDOW_MS) return 'sunrise';
    if (Math.abs(curMs - setMs) <= WINDOW_MS) return 'sunset';
    if (curMs > riseMs && curMs < setMs) return 'day';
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
    return {
      id: 'clear-day',
      label: 'Clear Sky',
      gradient: 'from-[#0d4a8e] via-[#1f74bd] to-[#5aa5df]',
      ambientLightColor: 'rgba(56, 189, 248, 0.25)',
      cloudDensity: 'light',
      precipitation: 'none',
      celestial: 'sun',
      hasFog: false,
      hasLightning: false,
      hasStars: false,
      hasSunRays: true,
      dayPeriod: 'midday',
      windSpeed: 10,
      windDirection: 240,
      cloudTint: 'day',
    };
  }

  const { current, daily } = weatherData;
  const code = current.weatherCode ?? 0;
  const isDay = current.isDay ?? true;
  const cloudCover = current.cloudCover ?? 0;
  const rain = current.rain ?? 0;
  const windSpeed = current.windSpeed ?? 10;
  const windDirection = current.windDirection ?? 240;

  const todayDaily = daily && daily.length > 0 ? daily[0] : null;
  const timePhase = getTimePhase(current.time, todayDaily?.sunrise, todayDaily?.sunset, isDay);
  const dayPeriod = getDayPeriod(current.time, todayDaily?.sunrise, todayDaily?.sunset, isDay);

  // 1. THUNDERSTORM (WMO 95, 96, 99)
  if (code >= 95) {
    return {
      id: 'thunderstorm',
      label: 'Thunderstorm',
      gradient: 'from-[#0c1322] via-[#182236] to-[#233148]',
      ambientLightColor: 'rgba(147, 197, 253, 0.28)',
      cloudDensity: 'heavy',
      precipitation: 'thunder',
      celestial: 'none',
      hasFog: false,
      hasLightning: true,
      hasStars: false,
      hasSunRays: false,
      dayPeriod,
      windSpeed: Math.max(windSpeed, 28),
      windDirection,
      cloudTint: 'storm',
    };
  }

  // 2. HEAVY RAIN / HEAVY SHOWERS (WMO 65, 82) OR rain > 4mm
  if (code === 65 || code === 82 || rain > 4) {
    return {
      id: 'heavy-rain',
      label: 'Heavy Rain',
      gradient: isDay
        ? 'from-[#162538] via-[#24374d] to-[#344b63]'
        : 'from-[#08101c] via-[#111e30] to-[#192b42]',
      ambientLightColor: 'rgba(56, 189, 248, 0.22)',
      cloudDensity: 'heavy',
      precipitation: 'heavy-rain',
      celestial: 'none',
      hasFog: false,
      hasLightning: false,
      hasStars: false,
      hasSunRays: false,
      dayPeriod,
      windSpeed: Math.max(windSpeed, 20),
      windDirection,
      cloudTint: 'storm',
    };
  }

  // 3. REGULAR RAIN / DRIZZLE (WMO 51-63, 80, 81) OR rain > 0
  if ((code >= 51 && code <= 63) || code === 80 || code === 81 || rain > 0) {
    return {
      id: 'rain',
      label: 'Rain',
      gradient: isDay
        ? 'from-[#1d2f45] via-[#2d455e] to-[#46617a]'
        : 'from-[#091220] via-[#112036] to-[#1b2f4a]',
      ambientLightColor: 'rgba(56, 189, 248, 0.2)',
      cloudDensity: 'heavy',
      precipitation: 'light-rain',
      celestial: isDay ? 'none' : 'moon',
      hasFog: false,
      hasLightning: false,
      hasStars: false,
      hasSunRays: false,
      dayPeriod,
      windSpeed: Math.max(windSpeed, 14),
      windDirection,
      cloudTint: 'storm',
    };
  }

  // 4. SNOW (WMO 71-77, 85, 86)
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return {
      id: 'snow',
      label: 'Snow',
      gradient: isDay
        ? 'from-[#2e4663] via-[#4d6988] to-[#7c97b3]'
        : 'from-[#0a1526] via-[#15243b] to-[#1f3352]',
      ambientLightColor: 'rgba(224, 242, 254, 0.28)',
      cloudDensity: 'medium',
      precipitation: 'snow',
      celestial: isDay ? 'none' : 'moon',
      hasFog: false,
      hasLightning: false,
      hasStars: !isDay,
      hasSunRays: false,
      dayPeriod,
      windSpeed,
      windDirection,
      cloudTint: 'snow',
    };
  }

  // 5. FOG / MIST (WMO 45, 48)
  if (code === 45 || code === 48) {
    return {
      id: 'fog',
      label: 'Foggy',
      gradient: isDay
        ? 'from-[#344454] via-[#506273] to-[#738494]'
        : 'from-[#0f1724] via-[#1b2738] to-[#28364a]',
      ambientLightColor: 'rgba(148, 163, 184, 0.24)',
      cloudDensity: 'medium',
      precipitation: 'none',
      celestial: 'none',
      hasFog: true,
      hasLightning: false,
      hasStars: false,
      hasSunRays: false,
      dayPeriod,
      windSpeed,
      windDirection,
      cloudTint: isDay ? 'day' : 'night',
    };
  }

  // 6. SUNRISE / SUNSET SPECIAL TIME PHASES
  if (timePhase === 'sunrise') {
    return {
      id: 'sunrise',
      label: 'Sunrise',
      gradient: 'from-[#1a2954] via-[#7c415e] via-[#d87c54] to-[#efc07c]',
      ambientLightColor: 'rgba(251, 146, 60, 0.38)',
      cloudDensity: cloudCover > 25 ? 'light' : 'none',
      precipitation: 'none',
      celestial: 'rising-sun',
      hasFog: false,
      hasLightning: false,
      hasStars: true,
      hasSunRays: true,
      dayPeriod: 'sunrise',
      windSpeed,
      windDirection,
      cloudTint: 'golden',
    };
  }

  if (timePhase === 'sunset') {
    return {
      id: 'sunset',
      label: 'Sunset',
      gradient: 'from-[#17214a] via-[#6e365c] via-[#c9614b] to-[#efa65f]',
      ambientLightColor: 'rgba(244, 63, 94, 0.38)',
      cloudDensity: cloudCover > 25 ? 'light' : 'none',
      precipitation: 'none',
      celestial: 'setting-sun',
      hasFog: false,
      hasLightning: false,
      hasStars: true,
      hasSunRays: true,
      dayPeriod: 'sunset',
      windSpeed,
      windDirection,
      cloudTint: 'golden',
    };
  }

  // 7. OVERCAST / CLOUDY (WMO 3, or cloudCover > 70%)
  if (code === 3 || cloudCover > 70) {
    return {
      id: 'cloudy',
      label: 'Overcast',
      gradient: isDay
        ? 'from-[#314155] via-[#4a5d73] to-[#6c7f94]'
        : 'from-[#0d1422] via-[#162033] to-[#1f2c42]',
      ambientLightColor: 'rgba(148, 163, 184, 0.2)',
      cloudDensity: 'heavy',
      precipitation: 'none',
      celestial: 'none',
      hasFog: false,
      hasLightning: false,
      hasStars: false,
      hasSunRays: false,
      dayPeriod,
      windSpeed,
      windDirection,
      cloudTint: isDay ? 'storm' : 'night',
    };
  }

  // 8. PARTLY CLOUDY (WMO 2, or cloudCover 25% - 70%)
  if (code === 2 || (cloudCover >= 25 && cloudCover <= 70)) {
    if (isDay) {
      const dayGradient =
        dayPeriod === 'morning'
          ? 'from-[#1a558c] via-[#367eb5] to-[#74a9d4]'
          : dayPeriod === 'afternoon'
          ? 'from-[#1e5082] via-[#3d76ab] to-[#87aacc]'
          : 'from-[#19538a] via-[#3579b3] to-[#72a7d4]';

      return {
        id: 'partly-cloudy-day',
        label: 'Partly Cloudy',
        gradient: dayGradient,
        ambientLightColor: 'rgba(56, 189, 248, 0.28)',
        cloudDensity: 'medium',
        precipitation: 'none',
        celestial: 'sun',
        hasFog: false,
        hasLightning: false,
        hasStars: false,
        hasSunRays: true,
        dayPeriod,
        windSpeed,
        windDirection,
        cloudTint: 'day',
      };
    }

    return {
      id: 'partly-cloudy-night',
      label: 'Partly Cloudy Night',
      gradient: 'from-[#060e1f] via-[#0e1d38] to-[#182d52]',
      ambientLightColor: 'rgba(129, 140, 248, 0.22)',
      cloudDensity: 'light',
      precipitation: 'none',
      celestial: 'moon',
      hasFog: false,
      hasLightning: false,
      hasStars: true,
      hasSunRays: false,
      dayPeriod,
      windSpeed,
      windDirection,
      cloudTint: 'night',
    };
  }

  // 9. CLEAR DAY (WMO 0, 1)
  if (isDay) {
    const dayGradient =
      dayPeriod === 'morning'
        ? 'from-[#125394] via-[#2b7ec4] to-[#6cb4e8]'
        : dayPeriod === 'afternoon'
        ? 'from-[#174b87] via-[#3472ad] to-[#87a9cc]'
        : 'from-[#0d4a8e] via-[#1f74bd] to-[#5aa5df]';

    return {
      id: 'clear-day',
      label: 'Clear Day',
      gradient: dayGradient,
      ambientLightColor: 'rgba(251, 191, 36, 0.32)',
      cloudDensity: code === 1 ? 'light' : 'none',
      precipitation: 'none',
      celestial: 'sun',
      hasFog: false,
      hasLightning: false,
      hasStars: false,
      hasSunRays: true,
      dayPeriod,
      windSpeed,
      windDirection,
      cloudTint: 'day',
    };
  }

  // 10. CLEAR NIGHT
  return {
    id: 'clear-night',
    label: 'Clear Night',
    gradient: 'from-[#040917] via-[#0a1630] to-[#13254a]',
    ambientLightColor: 'rgba(56, 189, 248, 0.16)',
    cloudDensity: 'none',
    precipitation: 'none',
    celestial: 'moon',
    hasFog: false,
    hasLightning: false,
    hasStars: true,
    hasSunRays: false,
    dayPeriod,
    windSpeed,
    windDirection,
    cloudTint: 'night',
  };
}

/**
 * Resolves the final visual state and solar physics, allowing an optional interactive
 * preview mode while keeping 'live' 100% driven by real weather & astronomical time.
 */
export function resolveAtmosphereScene(
  weatherData: WeatherData | null | undefined,
  elapsedMs: number,
  previewMode: AtmospherePreviewMode = 'live'
): {
  visualState: WeatherVisualState;
  solarPhysics: SolarPhysicsResult;
  activeSkyGradient: string;
} {
  const baseVisual = computeWeatherVisualState(weatherData);
  const baseSolar = computeSolarPhysics(
    weatherData?.current?.time,
    weatherData?.daily?.[0]?.sunrise,
    weatherData?.daily?.[0]?.sunset,
    weatherData?.current?.isDay ?? true,
    elapsedMs,
    weatherData?.location?.latitude,
    weatherData?.location?.longitude,
    weatherData?.daily?.[0]?.moonrise || weatherData?.current?.moonrise,
    weatherData?.daily?.[0]?.moonset || weatherData?.current?.moonset
  );

  if (previewMode === 'live') {
    // Use weather-specific sky gradient when clouds/rain/storm/snow/fog dominate,
    // otherwise use the continuous real-time solar sky gradient.
    const weatherOverridesSky =
      baseVisual.precipitation !== 'none' ||
      baseVisual.id === 'cloudy' ||
      baseVisual.id === 'fog' ||
      baseVisual.id === 'partly-cloudy-day';

    const activeSkyGradient = weatherOverridesSky
      ? baseVisual.gradient
      : baseSolar.skyGradient || baseVisual.gradient;

    // Attenuate sun/stars naturally when overcast, rainy, foggy, or stormy
    const skyObscured =
      baseVisual.precipitation === 'heavy-rain' ||
      baseVisual.precipitation === 'thunder' ||
      baseVisual.id === 'cloudy' ||
      baseVisual.id === 'fog';

    const partialObscured =
      baseVisual.precipitation === 'light-rain' || baseVisual.precipitation === 'snow';

    const adjustedSolar: SolarPhysicsResult = {
      ...baseSolar,
      sunOpacity: skyObscured
        ? 0
        : partialObscured
        ? baseSolar.sunOpacity * 0.22
        : baseVisual.cloudDensity === 'medium'
        ? baseSolar.sunOpacity * 0.78
        : baseSolar.sunOpacity,
      starOpacity: skyObscured || partialObscured ? 0 : baseSolar.starOpacity,
      moonOpacity: skyObscured
        ? 0
        : partialObscured
        ? baseSolar.moonOpacity * 0.35
        : baseSolar.moonOpacity,
    };

    return {
      visualState: baseVisual,
      solarPhysics: adjustedSolar,
      activeSkyGradient,
    };
  }

  // Interactive preview overrides so users can inspect every weather/time atmosphere
  if (previewMode === 'sunny') {
    const gradient = 'from-[#0d4a8e] via-[#1f74bd] to-[#5aa5df]';
    return {
      visualState: {
        ...baseVisual,
        id: 'clear-day',
        label: 'Clear Sunny',
        gradient,
        cloudDensity: 'light',
        precipitation: 'none',
        celestial: 'sun',
        hasFog: false,
        hasLightning: false,
        hasStars: false,
        hasSunRays: true,
        dayPeriod: 'midday',
        windSpeed: Math.max(baseVisual.windSpeed, 14),
        cloudTint: 'day',
      },
      solarPhysics: {
        ...baseSolar,
        dayPeriod: 'midday',
        isDay: true,
        isSunrise: false,
        isSunset: false,
        isTwilight: false,
        isNight: false,
        sunX: 74,
        sunY: 16,
        sunOpacity: 1,
        starOpacity: 0,
        moonOpacity: 0,
        horizonGlowOpacity: 0.35,
        horizonGlowGradient: 'from-sky-200/35 via-amber-100/12 to-transparent',
        skyGradient: gradient,
      },
      activeSkyGradient: gradient,
    };
  }

  if (previewMode === 'partly-cloudy') {
    const gradient = 'from-[#1b548a] via-[#3d7db0] to-[#7aaad2]';
    return {
      visualState: {
        ...baseVisual,
        id: 'partly-cloudy-day',
        label: 'Partly Cloudy & Breezy',
        gradient,
        cloudDensity: 'medium',
        precipitation: 'none',
        celestial: 'sun',
        hasFog: false,
        hasLightning: false,
        hasStars: false,
        hasSunRays: true,
        dayPeriod: 'afternoon',
        windSpeed: Math.max(baseVisual.windSpeed, 22),
        cloudTint: 'day',
      },
      solarPhysics: {
        ...baseSolar,
        dayPeriod: 'afternoon',
        isDay: true,
        isSunrise: false,
        isSunset: false,
        isNight: false,
        sunX: 72,
        sunY: 20,
        sunOpacity: 0.85,
        starOpacity: 0,
        moonOpacity: 0,
        horizonGlowOpacity: 0.25,
        horizonGlowGradient: 'from-sky-200/25 via-white/10 to-transparent',
        skyGradient: gradient,
      },
      activeSkyGradient: gradient,
    };
  }

  if (previewMode === 'rain') {
    const gradient = 'from-[#18283b] via-[#263c54] to-[#3a546e]';
    return {
      visualState: {
        ...baseVisual,
        id: 'rain',
        label: 'Steady Rainfall',
        gradient,
        cloudDensity: 'heavy',
        precipitation: 'heavy-rain',
        celestial: 'none',
        hasFog: false,
        hasLightning: false,
        hasStars: false,
        hasSunRays: false,
        windSpeed: Math.max(baseVisual.windSpeed, 24),
        cloudTint: 'storm',
      },
      solarPhysics: {
        ...baseSolar,
        sunOpacity: 0,
        starOpacity: 0,
        moonOpacity: 0,
        horizonGlowOpacity: 0.15,
        horizonGlowGradient: 'from-sky-400/20 to-transparent',
        skyGradient: gradient,
      },
      activeSkyGradient: gradient,
    };
  }

  if (previewMode === 'storm') {
    const gradient = 'from-[#0b1120] via-[#162035] to-[#22304a]';
    return {
      visualState: {
        ...baseVisual,
        id: 'thunderstorm',
        label: 'Thunderstorm',
        gradient,
        cloudDensity: 'heavy',
        precipitation: 'thunder',
        celestial: 'none',
        hasFog: false,
        hasLightning: true,
        hasStars: false,
        hasSunRays: false,
        windSpeed: Math.max(baseVisual.windSpeed, 36),
        cloudTint: 'storm',
      },
      solarPhysics: {
        ...baseSolar,
        sunOpacity: 0,
        starOpacity: 0,
        moonOpacity: 0,
        horizonGlowOpacity: 0.12,
        horizonGlowGradient: 'from-indigo-400/20 to-transparent',
        skyGradient: gradient,
      },
      activeSkyGradient: gradient,
    };
  }

  if (previewMode === 'snow') {
    const gradient = 'from-[#283f5b] via-[#456382] to-[#7492b0]';
    return {
      visualState: {
        ...baseVisual,
        id: 'snow',
        label: 'Snowfall',
        gradient,
        cloudDensity: 'medium',
        precipitation: 'snow',
        celestial: 'none',
        hasFog: false,
        hasLightning: false,
        hasStars: false,
        hasSunRays: false,
        windSpeed: Math.max(baseVisual.windSpeed, 14),
        cloudTint: 'snow',
      },
      solarPhysics: {
        ...baseSolar,
        sunOpacity: 0.18,
        sunX: 68,
        sunY: 22,
        starOpacity: 0,
        moonOpacity: 0,
        horizonGlowOpacity: 0.28,
        horizonGlowGradient: 'from-sky-100/30 to-transparent',
        skyGradient: gradient,
      },
      activeSkyGradient: gradient,
    };
  }

  if (previewMode === 'sunset') {
    const gradient = 'from-[#17214a] via-[#6e365c] via-[#c9614b] to-[#efa65f]';
    return {
      visualState: {
        ...baseVisual,
        id: 'sunset',
        label: 'Golden Sunset',
        gradient,
        cloudDensity: 'light',
        precipitation: 'none',
        celestial: 'setting-sun',
        hasFog: false,
        hasLightning: false,
        hasStars: true,
        hasSunRays: true,
        dayPeriod: 'sunset',
        windSpeed: Math.max(baseVisual.windSpeed, 12),
        cloudTint: 'golden',
      },
      solarPhysics: {
        ...baseSolar,
        dayPeriod: 'sunset',
        isDay: true,
        isSunrise: false,
        isSunset: true,
        isTwilight: true,
        isNight: false,
        sunX: 78,
        sunY: 34,
        sunOpacity: 0.95,
        starOpacity: 0.3,
        moonOpacity: 0,
        horizonGlowOpacity: 0.92,
        horizonGlowGradient: 'from-amber-400/55 via-rose-500/35 via-purple-600/18 to-transparent',
        skyGradient: gradient,
      },
      activeSkyGradient: gradient,
    };
  }

  // 'night'
  const nightGradient = 'from-[#040917] via-[#0a1630] to-[#13254a]';
  return {
    visualState: {
      ...baseVisual,
      id: 'clear-night',
      label: 'Starry Night',
      gradient: nightGradient,
      cloudDensity: 'light',
      precipitation: 'none',
      celestial: 'moon',
      hasFog: false,
      hasLightning: false,
      hasStars: true,
      hasSunRays: false,
      dayPeriod: 'night',
      windSpeed: Math.max(baseVisual.windSpeed, 10),
      cloudTint: 'night',
    },
    solarPhysics: {
      ...baseSolar,
      dayPeriod: 'night',
      isDay: false,
      isSunrise: false,
      isSunset: false,
      isTwilight: false,
      isNight: true,
      sunOpacity: 0,
      starOpacity: 1,
      moonX: 76,
      moonY: 18,
      moonOpacity: 1,
      horizonGlowOpacity: 0.14,
      horizonGlowGradient: 'from-sky-400/15 to-transparent',
      skyGradient: nightGradient,
    },
    activeSkyGradient: nightGradient,
  };
}
