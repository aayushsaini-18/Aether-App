import React from 'react';

interface MoonElementProps {
  opacity?: number;
  isMobile?: boolean;
  className?: string;
}

export const MoonElement: React.FC<MoonElementProps> = ({
  opacity = 1,
  isMobile = false,
  className = '',
}) => {
  return (
    <div
      className={`absolute top-10 right-10 sm:right-28 pointer-events-none transition-opacity duration-1000 ease-out ${className}`}
      style={{ opacity }}
    >
      {/* 1. Outer Ethereal Lunar Halo (Soft Ambient Glow) */}
      <div className="absolute -translate-x-1/2 -translate-y-1/2 w-[240px] sm:w-[380px] h-[240px] sm:h-[380px] rounded-full bg-sky-200/10 blur-3xl" />

      {/* 2. Concentric Lunar Corona Ring */}
      <div className="absolute -translate-x-1/2 -translate-y-1/2 w-[110px] sm:w-[170px] h-[110px] sm:h-[170px] rounded-full bg-slate-100/10 blur-xl border border-white/15 shadow-[0_0_50px_rgba(224,242,254,0.3)] animate-sun-pulse" />

      {/* 3. Realistic Crescent / Waxing Moon Body */}
      <div className="relative -translate-x-1/2 -translate-y-1/2 w-16 h-16 sm:w-22 sm:h-22 rounded-full overflow-hidden shadow-[0_0_35px_rgba(255,255,255,0.7),inset_-4px_-4px_12px_rgba(0,0,0,0.4)]">
        {/* Moon Base Surface */}
        <div className="w-full h-full rounded-full bg-gradient-to-tr from-slate-300 via-sky-100 to-white relative">
          {/* Subtle Crater Details */}
          <div className="absolute top-[22%] left-[25%] w-3 h-3 sm:w-4 sm:h-4 rounded-full bg-slate-400/20 blur-[0.8px]" />
          <div className="absolute top-[52%] left-[40%] w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-slate-400/25 blur-[1px]" />
          <div className="absolute top-[35%] left-[60%] w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 rounded-full bg-slate-400/18 blur-[0.6px]" />
          <div className="absolute bottom-[20%] left-[30%] w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 rounded-full bg-slate-400/22 blur-[0.8px]" />

          {/* Crescent Shadow Overlay for Realistic Depth */}
          <div className="absolute inset-0 rounded-full bg-gradient-to-r from-transparent via-slate-950/40 to-slate-950/85" />
        </div>
      </div>
    </div>
  );
};
