import React from 'react';
import { DayPeriod } from '../../utils/weatherVisualEngine';

interface SunElementProps {
  dayPeriod?: DayPeriod;
  celestial?: 'sun' | 'rising-sun' | 'setting-sun' | 'moon' | 'none';
  hasRays?: boolean;
  isMobile?: boolean;
  sunX?: number;
  sunY?: number;
  opacity?: number;
}

export const SunElement: React.FC<SunElementProps> = ({
  dayPeriod = 'midday',
  celestial = 'sun',
  hasRays = true,
  isMobile = false,
  sunX,
  sunY,
  opacity = 1,
}) => {
  // Determine Sun style profile based on time of day / celestial phase
  let positionClass = 'top-[10%] right-[24%] sm:right-[28%]'; // Midday default fallback
  let coreGradient = 'from-white via-amber-100 to-amber-300';
  let coreShadow = 'shadow-[0_0_40px_rgba(251,191,36,0.9),0_0_80px_rgba(251,191,36,0.4)]';
  let coronaGlow = 'bg-amber-300/20 border-amber-200/20';
  let haloGlow = 'bg-amber-400/15';

  if (celestial === 'rising-sun' || dayPeriod === 'sunrise') {
    positionClass = 'top-[30%] left-[20%] sm:left-[24%]';
    coreGradient = 'from-[#fff8f0] via-amber-200 to-orange-400';
    coreShadow = 'shadow-[0_0_45px_rgba(251,146,60,0.95),0_0_90px_rgba(251,146,60,0.5)]';
    coronaGlow = 'bg-orange-400/25 border-amber-300/25';
    haloGlow = 'bg-rose-500/15';
  } else if (celestial === 'setting-sun' || dayPeriod === 'sunset') {
    positionClass = 'top-[36%] right-[18%] sm:right-[22%]';
    coreGradient = 'from-[#fff0f3] via-rose-300 to-amber-400';
    coreShadow = 'shadow-[0_0_45px_rgba(244,63,94,0.95),0_0_95px_rgba(244,63,94,0.5)]';
    coronaGlow = 'bg-rose-400/25 border-amber-300/25';
    haloGlow = 'bg-amber-500/20';
  } else if (dayPeriod === 'morning') {
    positionClass = 'top-[18%] left-[18%] sm:left-[22%]';
    coreGradient = 'from-[#fffef5] via-amber-200 to-orange-300';
    coreShadow = 'shadow-[0_0_38px_rgba(251,191,36,0.85),0_0_75px_rgba(251,191,36,0.35)]';
    coronaGlow = 'bg-amber-300/22 border-amber-200/20';
    haloGlow = 'bg-amber-300/15';
  } else if (dayPeriod === 'afternoon') {
    positionClass = 'top-[20%] right-[16%] sm:right-[20%]';
    coreGradient = 'from-[#fffdf0] via-amber-200 to-amber-400';
    coreShadow = 'shadow-[0_0_40px_rgba(245,158,11,0.88),0_0_80px_rgba(245,158,11,0.4)]';
    coronaGlow = 'bg-amber-400/22 border-amber-300/20';
    haloGlow = 'bg-amber-500/15';
  }

  const useExactCoords = sunX !== undefined && sunY !== undefined;

  return (
    <div
      className={`absolute pointer-events-none transition-all duration-1000 ease-out ${
        useExactCoords ? '' : positionClass
      }`}
      style={{
        ...(useExactCoords ? { left: `${sunX}%`, top: `${sunY}%` } : {}),
        opacity: opacity,
      }}
    >
      {/* 1. Outer Atmospheric Halo (Soft & Ambient) */}
      <div
        className={`absolute -translate-x-1/2 -translate-y-1/2 w-[280px] sm:w-[460px] h-[280px] sm:h-[460px] rounded-full blur-3xl opacity-60 transition-all duration-1000 ${haloGlow}`}
      />

      {/* 2. Concentric Inner Corona Ring */}
      <div
        className={`absolute -translate-x-1/2 -translate-y-1/2 w-[120px] sm:w-[200px] h-[120px] sm:h-[200px] rounded-full blur-md border backdrop-blur-[2px] animate-sun-pulse ${coronaGlow}`}
      />

      {/* 3. Clearly Defined Circular Sun Core */}
      <div
        className={`relative -translate-x-1/2 -translate-y-1/2 w-14 h-14 sm:w-20 sm:h-20 rounded-full bg-gradient-to-tr ${coreGradient} ${coreShadow} animate-sun-pulse`}
      />

      {/* 4. Subtle Radiating Sunlight Rays */}
      {hasRays && (
        <div
          className={`absolute -translate-x-1/2 -translate-y-1/2 w-[320px] sm:w-[520px] h-[320px] sm:h-[520px] pointer-events-none animate-ray-rotate ${
            isMobile ? 'opacity-10' : 'opacity-18'
          }`}
        >
          <div
            className="w-full h-full rounded-full"
            style={{
              background:
                'conic-gradient(from 0deg at 50% 50%, rgba(254, 240, 138, 0.22) 0deg, transparent 24deg, rgba(251, 191, 36, 0.18) 48deg, transparent 80deg, rgba(254, 240, 138, 0.2) 130deg, transparent 170deg, rgba(251, 191, 36, 0.16) 230deg, transparent 290deg)',
              maskImage: 'radial-gradient(circle at center, rgba(0,0,0,1) 15%, rgba(0,0,0,0) 70%)',
              WebkitMaskImage:
                'radial-gradient(circle at center, rgba(0,0,0,1) 15%, rgba(0,0,0,0) 70%)',
            }}
          />
        </div>
      )}
    </div>
  );
};
