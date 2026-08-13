import React from 'react';

interface MoonElementProps {
  opacity?: number;
  isMobile?: boolean;
  className?: string;
  moonX?: number;
  moonY?: number;
  phaseFraction?: number;
  phaseName?: string;
}

export const MoonElement: React.FC<MoonElementProps> = ({
  opacity = 1,
  isMobile = false,
  className = '',
  moonX,
  moonY,
  phaseFraction = 0.25,
  phaseName,
}) => {
  // Safe default positioning if not passed
  const topPos = moonY !== undefined ? `${moonY}%` : '15%';
  const leftPos = moonX !== undefined ? `${moonX}%` : '78%';

  // Phase shadow angle calculation based on astronomical phaseFraction (0 = New Moon, 0.5 = Full Moon)
  // Full moon (0.45..0.55): minimal shadow overlay
  const isFullMoon = phaseFraction >= 0.44 && phaseFraction <= 0.56;
  const isNewMoon = phaseFraction < 0.05 || phaseFraction > 0.95;

  return (
    <div
      className={`absolute pointer-events-none transition-all duration-1000 ease-out ${className}`}
      style={{
        top: topPos,
        left: leftPos,
        opacity,
        transform: 'translate(-50%, -50%)',
      }}
    >
      {/* 1. Outer Ethereal Lunar Halo (Subtle Cool Lunar Glow) */}
      <div
        className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-300/15 blur-3xl ${
          isMobile ? 'w-[180px] h-[180px]' : 'w-[320px] h-[320px]'
        }`}
      />

      {/* 2. Concentric Lunar Corona Ring */}
      <div
        className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-100/10 blur-xl border border-white/20 shadow-[0_0_40px_rgba(224,242,254,0.35)] animate-sun-pulse ${
          isMobile ? 'w-[90px] h-[90px]' : 'w-[140px] h-[140px]'
        }`}
      />

      {/* 3. Refined Photorealistic Moon Body */}
      <div
        className={`relative -translate-x-1/2 -translate-y-1/2 rounded-full overflow-hidden shadow-[0_0_30px_rgba(255,255,255,0.7),inset_-3px_-3px_10px_rgba(0,0,0,0.5)] ${
          isMobile ? 'w-12 h-12' : 'w-18 h-18'
        }`}
      >
        {/* Moon Base Surface Gradient */}
        <div className="w-full h-full rounded-full bg-gradient-to-tr from-slate-300 via-sky-100 to-white relative">
          {/* Subtle Crater Details */}
          <div className="absolute top-[22%] left-[25%] w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 rounded-full bg-slate-400/22 blur-[0.6px]" />
          <div className="absolute top-[50%] left-[38%] w-3 h-3 sm:w-4 sm:h-4 rounded-full bg-slate-400/25 blur-[0.8px]" />
          <div className="absolute top-[35%] left-[62%] w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-slate-400/18 blur-[0.5px]" />
          <div className="absolute bottom-[22%] left-[30%] w-3 h-3 sm:w-4 sm:h-4 rounded-full bg-slate-400/20 blur-[0.7px]" />

          {/* Dynamic Lunar Phase Shadow Overlay */}
          {!isFullMoon && (
            <div
              className={`absolute inset-0 rounded-full bg-gradient-to-r ${
                isNewMoon
                  ? 'from-slate-950/90 via-slate-950/85 to-slate-950/90'
                  : phaseFraction < 0.5
                  ? 'from-slate-950/85 via-slate-950/50 to-transparent'
                  : 'from-transparent via-slate-950/50 to-slate-950/85'
              }`}
            />
          )}
        </div>
      </div>
    </div>
  );
};
