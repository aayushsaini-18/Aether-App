import React, { useMemo } from 'react';
import { DayPeriod, SolarPhysicsResult, WeatherVisualState } from '../../utils/weatherVisualEngine';

interface AmbientTimeParticlesProps {
  solarPhysics: SolarPhysicsResult;
  visualState?: WeatherVisualState;
  isMobile?: boolean;
  layer?: 'background' | 'foreground';
}

interface DustMote {
  id: number;
  leftPct: number;
  topPct: number;
  sizePx: number;
  blurPx: number;
  durationSec: number;
  delaySec: number;
  minOpacity: number;
  peakOpacity: number;
  dx1: number;
  dy1: number;
  dx2: number;
  dy2: number;
  dx3: number;
  dy3: number;
  colorIndex: 0 | 1 | 2;
  hasHalo: boolean;
}

interface TimeOfDayAmbientProfile {
  moteColors: [string, string, string];
  moteHaloColor: string;
  primaryLeakGradient: string;
  secondaryLeakGradient: string;
  shaftGradient: string;
  leakOpacity: number;
  shaftAngleDeg: number;
  moteOpacityScale: number;
}

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getTimeOfDayProfile(
  dayPeriod: DayPeriod,
  isTwilight: boolean
): TimeOfDayAmbientProfile {
  if (dayPeriod === 'sunrise') {
    return {
      moteColors: [
        'rgba(254, 240, 199, 0.92)',
        'rgba(253, 186, 116, 0.85)',
        'rgba(252, 165, 165, 0.72)',
      ],
      moteHaloColor: 'rgba(251, 191, 128, 0.42)',
      primaryLeakGradient:
        'radial-gradient(ellipse at 50% 50%, rgba(251, 191, 128, 0.34) 0%, rgba(249, 115, 22, 0.14) 44%, transparent 74%)',
      secondaryLeakGradient:
        'radial-gradient(ellipse at 50% 50%, rgba(244, 114, 182, 0.22) 0%, rgba(251, 146, 60, 0.08) 48%, transparent 76%)',
      shaftGradient:
        'linear-gradient(128deg, rgba(254, 215, 170, 0.22) 0%, rgba(251, 146, 60, 0.08) 45%, transparent 78%)',
      leakOpacity: 0.92,
      shaftAngleDeg: -22,
      moteOpacityScale: 1.0,
    };
  }

  if (dayPeriod === 'morning') {
    return {
      moteColors: [
        'rgba(254, 249, 195, 0.92)',
        'rgba(224, 242, 254, 0.86)',
        'rgba(253, 230, 138, 0.82)',
      ],
      moteHaloColor: 'rgba(254, 243, 199, 0.36)',
      primaryLeakGradient:
        'radial-gradient(ellipse at 50% 50%, rgba(254, 243, 199, 0.28) 0%, rgba(186, 230, 253, 0.12) 48%, transparent 74%)',
      secondaryLeakGradient:
        'radial-gradient(ellipse at 50% 50%, rgba(125, 211, 252, 0.20) 0%, rgba(254, 240, 138, 0.07) 50%, transparent 76%)',
      shaftGradient:
        'linear-gradient(135deg, rgba(255, 251, 235, 0.20) 0%, rgba(186, 230, 253, 0.08) 48%, transparent 80%)',
      leakOpacity: 0.82,
      shaftAngleDeg: -16,
      moteOpacityScale: 0.94,
    };
  }

  if (dayPeriod === 'midday') {
    return {
      moteColors: [
        'rgba(248, 250, 252, 0.92)',
        'rgba(224, 242, 254, 0.84)',
        'rgba(254, 249, 195, 0.78)',
      ],
      moteHaloColor: 'rgba(224, 242, 254, 0.34)',
      primaryLeakGradient:
        'radial-gradient(ellipse at 50% 50%, rgba(224, 242, 254, 0.24) 0%, rgba(255, 251, 235, 0.10) 46%, transparent 74%)',
      secondaryLeakGradient:
        'radial-gradient(ellipse at 50% 50%, rgba(186, 230, 253, 0.18) 0%, rgba(56, 189, 248, 0.06) 50%, transparent 76%)',
      shaftGradient:
        'linear-gradient(160deg, rgba(240, 249, 255, 0.18) 0%, rgba(224, 242, 254, 0.06) 50%, transparent 80%)',
      leakOpacity: 0.72,
      shaftAngleDeg: -6,
      moteOpacityScale: 0.86,
    };
  }

  if (dayPeriod === 'afternoon') {
    return {
      moteColors: [
        'rgba(253, 230, 138, 0.94)',
        'rgba(242, 184, 102, 0.86)',
        'rgba(254, 243, 199, 0.82)',
      ],
      moteHaloColor: 'rgba(242, 184, 102, 0.42)',
      primaryLeakGradient:
        'radial-gradient(ellipse at 50% 50%, rgba(242, 184, 102, 0.30) 0%, rgba(251, 191, 36, 0.12) 48%, transparent 74%)',
      secondaryLeakGradient:
        'radial-gradient(ellipse at 50% 50%, rgba(253, 224, 155, 0.22) 0%, rgba(186, 230, 253, 0.08) 52%, transparent 76%)',
      shaftGradient:
        'linear-gradient(225deg, rgba(253, 230, 138, 0.22) 0%, rgba(242, 184, 102, 0.08) 46%, transparent 78%)',
      leakOpacity: 0.88,
      shaftAngleDeg: 18,
      moteOpacityScale: 0.96,
    };
  }

  if (dayPeriod === 'sunset' || isTwilight) {
    return {
      moteColors: [
        'rgba(253, 186, 116, 0.92)',
        'rgba(242, 184, 102, 0.88)',
        'rgba(249, 168, 212, 0.72)',
      ],
      moteHaloColor: 'rgba(251, 146, 60, 0.44)',
      primaryLeakGradient:
        'radial-gradient(ellipse at 50% 50%, rgba(251, 146, 60, 0.34) 0%, rgba(244, 63, 94, 0.14) 44%, transparent 74%)',
      secondaryLeakGradient:
        'radial-gradient(ellipse at 50% 50%, rgba(168, 85, 247, 0.20) 0%, rgba(242, 184, 102, 0.10) 48%, transparent 76%)',
      shaftGradient:
        'linear-gradient(232deg, rgba(253, 186, 116, 0.24) 0%, rgba(244, 114, 182, 0.09) 46%, transparent 78%)',
      leakOpacity: 0.95,
      shaftAngleDeg: 24,
      moteOpacityScale: 1.0,
    };
  }

  // Nighttime: Subtle cool moonbeam light leaks & ethereal night-air particulates
  return {
    moteColors: [
      'rgba(203, 213, 225, 0.78)',
      'rgba(147, 197, 253, 0.76)',
      'rgba(199, 210, 254, 0.68)',
    ],
    moteHaloColor: 'rgba(147, 197, 253, 0.32)',
    primaryLeakGradient:
      'radial-gradient(ellipse at 50% 50%, rgba(147, 197, 253, 0.20) 0%, rgba(56, 189, 248, 0.08) 46%, transparent 74%)',
    secondaryLeakGradient:
      'radial-gradient(ellipse at 50% 50%, rgba(129, 140, 248, 0.18) 0%, rgba(59, 130, 246, 0.06) 50%, transparent 76%)',
    shaftGradient:
      'linear-gradient(215deg, rgba(186, 230, 253, 0.14) 0%, rgba(129, 140, 248, 0.06) 46%, transparent 76%)',
    leakOpacity: 0.68,
    shaftAngleDeg: 14,
    moteOpacityScale: 0.78,
  };
}

/**
 * Pure CSS GPU-composited ambient floating particle system (dust motes & volumetric light leaks)
 * that continuously adapts its palette, light-source anchor, and drift physics to the current time of day
 * while harmonizing with live Open-Meteo weather overlays.
 */
export const AmbientTimeParticles: React.FC<AmbientTimeParticlesProps> = ({
  solarPhysics,
  visualState,
  isMobile = false,
  layer = 'background',
}) => {
  const isForeground = layer === 'foreground';
  const profile = useMemo(
    () => getTimeOfDayProfile(solarPhysics.dayPeriod, solarPhysics.isTwilight),
    [solarPhysics.dayPeriod, solarPhysics.isTwilight]
  );

  // Softly attenuate optical leaks during heavy precipitation/overcast so weather overlays remain crisp
  const weatherAttenuation = useMemo(() => {
    if (!visualState) return 1;
    if (visualState.precipitation === 'thunder' || visualState.precipitation === 'heavy-rain') {
      return 0.36;
    }
    if (visualState.precipitation === 'light-rain' || visualState.id === 'cloudy') {
      return 0.56;
    }
    if (visualState.hasFog || visualState.precipitation === 'snow') {
      return 0.65;
    }
    return 1;
  }, [visualState]);

  // Subtle horizontal drift bias derived from live wind direction/speed
  const windBiasX = useMemo(() => {
    const speed = visualState?.windSpeed ?? 8;
    const dir = visualState?.windDirection ?? 240;
    const sign = dir >= 180 ? 1 : -1;
    return sign * Math.min(28, Math.max(6, Math.round(speed * 0.65)));
  }, [visualState?.windSpeed, visualState?.windDirection]);

  const motes = useMemo<DustMote[]>(() => {
    const seed = isForeground ? 91837 : 64219;
    const rand = mulberry32(seed);
    const count = isForeground
      ? isMobile
        ? 8
        : 16
      : isMobile
      ? 22
      : 46;

    return Array.from({ length: count }, (_, i) => {
      const depth = rand();
      const sizePx = isForeground
        ? Number((2.2 + depth * 3.4).toFixed(1))
        : Number((1.4 + depth * 3.6).toFixed(1));
      const blurPx =
        depth > 0.82 ? Number((1.2 + rand() * 1.1).toFixed(1)) : depth < 0.24 ? 0.5 : 0;

      const baseDriftX = (rand() - 0.5) * 44 + windBiasX * (0.4 + depth * 0.6);
      const baseDriftY = -(14 + rand() * 34); // buoyant upward thermal drift

      const peakBase = isForeground
        ? 0.16 + depth * 0.24
        : 0.22 + depth * 0.44;

      return {
        id: i,
        leftPct: Number((rand() * 98 + 1).toFixed(2)),
        topPct: Number((rand() * 96 + 2).toFixed(2)),
        sizePx,
        blurPx,
        durationSec: Number((13 + (1 - depth) * 15 + rand() * 7).toFixed(2)),
        delaySec: Number((-rand() * 24).toFixed(2)),
        minOpacity: Number((peakBase * 0.18).toFixed(2)),
        peakOpacity: Number(peakBase.toFixed(2)),
        dx1: Math.round(baseDriftX * 0.45 + (rand() - 0.5) * 20),
        dy1: Math.round(baseDriftY * 0.42),
        dx2: Math.round(baseDriftX * 0.85 + (rand() - 0.5) * 26),
        dy2: Math.round(baseDriftY * 0.84),
        dx3: Math.round(baseDriftX * 1.15),
        dy3: Math.round(baseDriftY * 1.15),
        colorIndex: (i % 3) as 0 | 1 | 2,
        hasHalo: depth > 0.68,
      };
    });
  }, [isForeground, isMobile, windBiasX]);

  // Anchor the primary light leak toward the live celestial light source (Sun by day, Moon by night)
  const anchorX = solarPhysics.isNight
    ? Math.min(88, Math.max(12, solarPhysics.moonX || 72))
    : Math.min(88, Math.max(12, solarPhysics.sunX || 65));
  const anchorY = solarPhysics.isNight
    ? Math.min(45, Math.max(8, solarPhysics.moonY || 18))
    : Math.min(48, Math.max(8, solarPhysics.sunY || 20));

  const counterX = 100 - anchorX;
  const effectiveLeakOpacity = Number(
    (profile.leakOpacity * weatherAttenuation * (isForeground ? 0.34 : 1)).toFixed(2)
  );
  const effectiveMoteScale = Number(
    (profile.moteOpacityScale * (0.45 + weatherAttenuation * 0.55)).toFixed(2)
  );

  return (
    <div
      id={isForeground ? 'ambient-foreground-particles' : 'ambient-time-particles'}
      data-day-period={solarPhysics.dayPeriod}
      data-particle-layer={layer}
      aria-hidden="true"
      className={
        isForeground
          ? 'fixed inset-0 z-20 w-full h-full overflow-hidden pointer-events-none select-none'
          : 'absolute inset-0 w-full h-full overflow-hidden pointer-events-none select-none'
      }
    >
      {/* 1. VOLUMETRIC TIME-OF-DAY LIGHT LEAKS */}
      {!isForeground ? (
        <>
          {/* Primary Celestial-Anchored Light Leak Bloom */}
          <div
            className="ambient-light-leak rounded-full blur-3xl transition-opacity duration-1000 ease-out"
            style={
              {
                left: `${anchorX}%`,
                top: `${anchorY}%`,
                width: isMobile ? '78vw' : '54vw',
                height: isMobile ? '46vh' : '52vh',
                marginLeft: isMobile ? '-39vw' : '-27vw',
                marginTop: isMobile ? '-23vh' : '-26vh',
                background: profile.primaryLeakGradient,
                animationDuration: '24s',
                '--leak-base-opacity': Number((effectiveLeakOpacity * 0.72).toFixed(2)),
                '--leak-peak-opacity': effectiveLeakOpacity,
              } as React.CSSProperties
            }
          />

          {/* Secondary Horizon / Counter-Corner Atmospheric Edge Leak */}
          <div
            className="ambient-light-leak rounded-full blur-3xl transition-opacity duration-1000 ease-out"
            style={
              {
                left: `${counterX}%`,
                top: '76%',
                width: isMobile ? '72vw' : '48vw',
                height: isMobile ? '42vh' : '44vh',
                marginLeft: isMobile ? '-36vw' : '-24vw',
                marginTop: '-22vh',
                background: profile.secondaryLeakGradient,
                animationDuration: '31s',
                animationDelay: '-11s',
                '--leak-base-opacity': Number((effectiveLeakOpacity * 0.52).toFixed(2)),
                '--leak-peak-opacity': Number((effectiveLeakOpacity * 0.85).toFixed(2)),
              } as React.CSSProperties
            }
          />

          {/* Subtle Diagonal Atmospheric Light Shaft */}
          <div
            className="ambient-light-leak blur-2xl transition-opacity duration-1000 ease-out"
            style={
              {
                left: `${Math.max(4, anchorX - 24)}%`,
                top: '-10%',
                width: isMobile ? '54vw' : '38vw',
                height: '120vh',
                background: profile.shaftGradient,
                animationDuration: '28s',
                animationDelay: '-6s',
                '--leak-angle': `${profile.shaftAngleDeg}deg`,
                '--leak-base-opacity': Number((effectiveLeakOpacity * 0.45).toFixed(2)),
                '--leak-peak-opacity': Number((effectiveLeakOpacity * 0.78).toFixed(2)),
              } as React.CSSProperties
            }
          />
        </>
      ) : (
        /* Whisper-subtle peripheral foreground optical edge leak for lens depth */
        <div
          className="ambient-light-leak rounded-full blur-3xl transition-opacity duration-1000 ease-out"
          style={
            {
              left: `${anchorX}%`,
              top: '-8%',
              width: isMobile ? '64vw' : '42vw',
              height: '30vh',
              marginLeft: isMobile ? '-32vw' : '-21vw',
              background: profile.primaryLeakGradient,
              animationDuration: '26s',
              '--leak-base-opacity': Number((effectiveLeakOpacity * 0.6).toFixed(2)),
              '--leak-peak-opacity': effectiveLeakOpacity,
            } as React.CSSProperties
          }
        />
      )}

      {/* 2. FLOATING AMBIENT DUST MOTES */}
      {motes.map((mote) => {
        const moteColor = profile.moteColors[mote.colorIndex];
        return (
          <span
            key={`${layer}-mote-${mote.id}`}
            className="ambient-dust-mote"
            style={
              {
                left: `${mote.leftPct}%`,
                top: `${mote.topPct}%`,
                width: `${mote.sizePx}px`,
                height: `${mote.sizePx}px`,
                background: `radial-gradient(circle, ${moteColor} 0%, ${moteColor} 38%, transparent 100%)`,
                boxShadow: mote.hasHalo ? `0 0 ${Math.round(mote.sizePx * 2.8)}px ${profile.moteHaloColor}` : undefined,
                filter: mote.blurPx ? `blur(${mote.blurPx}px)` : undefined,
                animationDuration: `${mote.durationSec}s`,
                animationDelay: `${mote.delaySec}s`,
                '--mote-min-opacity': Number((mote.minOpacity * effectiveMoteScale).toFixed(2)),
                '--mote-peak-opacity': Number((mote.peakOpacity * effectiveMoteScale).toFixed(2)),
                '--mote-dx1': `${mote.dx1}px`,
                '--mote-dy1': `${mote.dy1}px`,
                '--mote-dx2': `${mote.dx2}px`,
                '--mote-dy2': `${mote.dy2}px`,
                '--mote-dx3': `${mote.dx3}px`,
                '--mote-dy3': `${mote.dy3}px`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
};
