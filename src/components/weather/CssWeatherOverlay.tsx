import React, { useMemo } from 'react';
import { WeatherData } from '../../types/weather';

type OverlayCondition = 'none' | 'drizzle' | 'rain' | 'heavy-rain' | 'thunderstorm' | 'snow' | 'fog';

interface CssWeatherOverlayProps {
  weatherData?: WeatherData | null;
  isMobile?: boolean;
}

interface RainParticle {
  id: number;
  leftPct: number;
  widthPx: number;
  heightPx: number;
  durationSec: number;
  delaySec: number;
  opacity: number;
  tier: 'far' | 'mid' | 'near';
}

interface SnowParticle {
  id: number;
  leftPct: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  opacity: number;
  swayA: number;
  swayB: number;
  swayEnd: number;
  blurPx: number;
}

interface FogWisp {
  id: number;
  topPct: number;
  widthVw: number;
  heightPx: number;
  durationSec: number;
  delaySec: number;
  opacity: number;
}

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Classifies live Open-Meteo WMO weather codes and precipitation into a CSS particle overlay mode.
 */
function resolveOverlayCondition(weatherData?: WeatherData | null): OverlayCondition {
  const current = weatherData?.current;
  if (!current) return 'none';

  const code = current.weatherCode ?? 0;
  const rainMm = current.rain ?? 0;

  // WMO 95, 96, 99 — Thunderstorm
  if (code >= 95) return 'thunderstorm';

  // WMO 65, 67, 82 or intense rain — Heavy Rain
  if (code === 65 || code === 67 || code === 82 || rainMm > 4) return 'heavy-rain';

  // WMO 61, 63, 66, 80, 81 or measurable rain — Rain
  if (code === 61 || code === 63 || code === 66 || code === 80 || code === 81 || rainMm > 0.6) {
    return 'rain';
  }

  // WMO 51-57 or trace rain — Drizzle
  if ((code >= 51 && code <= 57) || rainMm > 0) return 'drizzle';

  // WMO 71-77, 85, 86 — Snow
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';

  // WMO 45, 48 — Fog / Depositing Rime Fog
  if (code === 45 || code === 48) return 'fog';

  return 'none';
}

/**
 * Pure CSS-driven weather particle overlay that dynamically injects rain, snow,
 * or fog particles into the background based on real Open-Meteo API weather conditions.
 */
export const CssWeatherOverlay: React.FC<CssWeatherOverlayProps> = ({
  weatherData,
  isMobile = false,
}) => {
  const condition = resolveOverlayCondition(weatherData);
  const windSpeed = weatherData?.current?.windSpeed ?? 12;
  const windDirection = weatherData?.current?.windDirection ?? 240;
  const isDay = weatherData?.current?.isDay ?? true;

  const isRainMode =
    condition === 'drizzle' ||
    condition === 'rain' ||
    condition === 'heavy-rain' ||
    condition === 'thunderstorm';

  // Wind-driven slant angle & drift for CSS rain streaks
  const windSign = windDirection >= 180 ? 1 : -1;
  const slantDeg = windSign * Math.min(18, Math.max(4, Math.round(windSpeed * 0.42)));
  const driftVw = windSign * Math.min(22, Math.max(5, Math.round(windSpeed * 0.55)));

  const rainParticles = useMemo<RainParticle[]>(() => {
    if (!isRainMode) return [];
    const rand = mulberry32(41029);

    const count =
      condition === 'thunderstorm' || condition === 'heavy-rain'
        ? isMobile
          ? 56
          : 118
        : condition === 'rain'
        ? isMobile
          ? 40
          : 82
        : isMobile
        ? 26
        : 52;

    const speedScale =
      condition === 'thunderstorm' || condition === 'heavy-rain'
        ? 0.72
        : condition === 'rain'
        ? 0.9
        : 1.18;

    return Array.from({ length: count }, (_, i) => {
      const r = rand();
      const tier: RainParticle['tier'] = r < 0.4 ? 'far' : r < 0.8 ? 'mid' : 'near';
      const baseHeight = tier === 'near' ? 46 : tier === 'mid' ? 32 : 20;
      const baseDuration = tier === 'near' ? 0.58 : tier === 'mid' ? 0.78 : 1.05;

      return {
        id: i,
        leftPct: rand() * 116 - 8,
        widthPx: tier === 'near' ? 1.7 : tier === 'mid' ? 1.2 : 0.85,
        heightPx: Math.round(baseHeight + rand() * 18),
        durationSec: Number(((baseDuration + rand() * 0.28) * speedScale).toFixed(2)),
        delaySec: Number((-rand() * 2.4).toFixed(2)),
        opacity:
          tier === 'near'
            ? Number((0.46 + rand() * 0.24).toFixed(2))
            : tier === 'mid'
            ? Number((0.28 + rand() * 0.2).toFixed(2))
            : Number((0.16 + rand() * 0.14).toFixed(2)),
        tier,
      };
    });
  }, [isRainMode, condition, isMobile]);

  const snowParticles = useMemo<SnowParticle[]>(() => {
    if (condition !== 'snow') return [];
    const rand = mulberry32(73917);
    const count = isMobile ? 38 : 78;

    return Array.from({ length: count }, (_, i) => {
      const depth = rand();
      const sizePx = depth > 0.8 ? 5.5 + rand() * 2.5 : depth > 0.35 ? 3 + rand() * 2.2 : 1.8 + rand() * 1.4;
      const swayBase = 16 + rand() * 32;
      const dir = rand() < 0.5 ? 1 : -1;

      return {
        id: i,
        leftPct: rand() * 104 - 2,
        sizePx: Number(sizePx.toFixed(1)),
        durationSec: Number((5.2 + (1 - depth) * 5.8 + rand() * 2.2).toFixed(2)),
        delaySec: Number((-rand() * 9.5).toFixed(2)),
        opacity: Number((0.36 + depth * 0.54).toFixed(2)),
        swayA: Math.round(dir * swayBase),
        swayB: Math.round(-dir * swayBase * 0.8),
        swayEnd: Math.round(dir * swayBase * 0.5),
        blurPx: depth > 0.84 ? 1.4 : depth < 0.25 ? 0.6 : 0,
      };
    });
  }, [condition, isMobile]);

  const fogWisps = useMemo<FogWisp[]>(() => {
    if (condition !== 'fog') return [];
    const rand = mulberry32(55213);
    const count = isMobile ? 5 : 9;

    return Array.from({ length: count }, (_, i) => ({
      id: i,
      topPct: Math.round(8 + (i / count) * 76 + (rand() - 0.5) * 10),
      widthVw: Math.round(36 + rand() * 34),
      heightPx: Math.round(110 + rand() * 120),
      durationSec: Math.round(28 + rand() * 26),
      delaySec: Math.round(-rand() * 40),
      opacity: Number((0.18 + rand() * 0.2).toFixed(2)),
    }));
  }, [condition, isMobile]);

  if (condition === 'none') {
    return null;
  }

  return (
    <div
      id="css-weather-particle-overlay"
      data-weather-overlay={condition}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none select-none"
    >
      {/* 1. CSS RAIN / DRIZZLE / THUNDERSTORM PARTICLES */}
      {isRainMode && (
        <>
          {rainParticles.map((drop) => (
            <span
              key={`css-rain-${drop.id}`}
              className="css-rain-drop"
              style={
                {
                  left: `${drop.leftPct}%`,
                  width: `${drop.widthPx}px`,
                  height: `${drop.heightPx}px`,
                  background:
                    'linear-gradient(to bottom, rgba(186, 230, 253, 0) 0%, rgba(204, 236, 255, 0.72) 72%, rgba(240, 249, 255, 0.96) 100%)',
                  animationDuration: `${drop.durationSec}s`,
                  animationDelay: `${drop.delaySec}s`,
                  '--rain-angle': `${slantDeg}deg`,
                  '--rain-drift-x': `${driftVw}vw`,
                  '--rain-opacity': drop.opacity,
                } as React.CSSProperties
              }
            />
          ))}

          {/* Subtle lower-horizon rain spray mist */}
          <div
            className="absolute bottom-0 left-0 right-0 h-32 pointer-events-none"
            style={{
              background:
                'linear-gradient(to top, rgba(186, 230, 253, 0.14) 0%, rgba(186, 230, 253, 0.04) 55%, transparent 100%)',
            }}
          />

          {/* Periodic CSS atmospheric sheet lightning on thunderstorms */}
          {condition === 'thunderstorm' && (
            <div className="absolute inset-0 bg-sky-100 css-lightning-flash pointer-events-none" />
          )}
        </>
      )}

      {/* 2. CSS SNOW PARTICLES */}
      {condition === 'snow' && (
        <>
          {snowParticles.map((flake) => (
            <span
              key={`css-snow-${flake.id}`}
              className="css-snow-flake"
              style={
                {
                  left: `${flake.leftPct}%`,
                  width: `${flake.sizePx}px`,
                  height: `${flake.sizePx}px`,
                  background:
                    'radial-gradient(circle, rgba(255,255,255,0.96) 0%, rgba(224,242,254,0.65) 55%, rgba(255,255,255,0) 100%)',
                  filter: flake.blurPx ? `blur(${flake.blurPx}px)` : undefined,
                  animationDuration: `${flake.durationSec}s`,
                  animationDelay: `${flake.delaySec}s`,
                  '--snow-opacity': flake.opacity,
                  '--snow-sway-a': `${flake.swayA}px`,
                  '--snow-sway-b': `${flake.swayB}px`,
                  '--snow-sway-end': `${flake.swayEnd}px`,
                } as React.CSSProperties
              }
            />
          ))}

          {/* Crisp winter horizon frost haze */}
          <div
            className="absolute bottom-0 left-0 right-0 h-40 pointer-events-none"
            style={{
              background:
                'linear-gradient(to top, rgba(224, 242, 254, 0.18) 0%, rgba(224, 242, 254, 0.05) 60%, transparent 100%)',
            }}
          />
        </>
      )}

      {/* 3. CSS VOLUMETRIC FOG / MIST PARTICLES & LAYERS */}
      {condition === 'fog' && (
        <>
          <div
            className="css-fog-bank -inset-x-24 top-0 h-[55%] blur-3xl"
            style={
              {
                background: isDay
                  ? 'radial-gradient(ellipse at 50% 40%, rgba(226, 232, 240, 0.42), rgba(203, 213, 225, 0.18) 55%, transparent 80%)'
                  : 'radial-gradient(ellipse at 50% 40%, rgba(148, 163, 184, 0.28), rgba(100, 116, 139, 0.14) 55%, transparent 80%)',
                animationDuration: '28s',
                '--fog-base-opacity': 0.42,
                '--fog-peak-opacity': 0.68,
              } as React.CSSProperties
            }
          />
          <div
            className="css-fog-bank -inset-x-24 bottom-0 h-[60%] blur-3xl"
            style={
              {
                background: isDay
                  ? 'linear-gradient(to top, rgba(226, 232, 240, 0.46) 0%, rgba(203, 213, 225, 0.22) 55%, transparent 100%)'
                  : 'linear-gradient(to top, rgba(148, 163, 184, 0.32) 0%, rgba(71, 85, 105, 0.16) 55%, transparent 100%)',
                animationDuration: '34s',
                animationDelay: '-12s',
                '--fog-base-opacity': 0.45,
                '--fog-peak-opacity': 0.72,
              } as React.CSSProperties
            }
          />
          {fogWisps.map((wisp) => (
            <span
              key={`css-fog-wisp-${wisp.id}`}
              className="css-fog-wisp rounded-full blur-2xl"
              style={
                {
                  top: `${wisp.topPct}%`,
                  left: 0,
                  width: `${wisp.widthVw}vw`,
                  height: `${wisp.heightPx}px`,
                  background: isDay
                    ? 'radial-gradient(ellipse at center, rgba(241, 245, 249, 0.45) 0%, rgba(203, 213, 225, 0.18) 55%, transparent 75%)'
                    : 'radial-gradient(ellipse at center, rgba(148, 163, 184, 0.32) 0%, rgba(100, 116, 139, 0.12) 55%, transparent 75%)',
                  animationDuration: `${wisp.durationSec}s`,
                  animationDelay: `${wisp.delaySec}s`,
                  '--wisp-opacity': wisp.opacity,
                } as React.CSSProperties
              }
            />
          ))}
        </>
      )}
    </div>
  );
};
