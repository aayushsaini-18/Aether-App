import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { StarField } from '../weather/StarField';

interface ClockAtmosphericEnvironmentProps {
  locationTimezone?: string;
}

type ClockTimePhase = 'clock-dawn' | 'clock-day' | 'clock-dusk' | 'clock-night';

export const ClockAtmosphericEnvironment: React.FC<ClockAtmosphericEnvironmentProps> = ({
  locationTimezone,
}) => {
  const [isMobile, setIsMobile] = useState<boolean>(false);
  const [phase, setPhase] = useState<ClockTimePhase>('clock-night');

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    const calculateTimePhase = () => {
      try {
        const now = new Date();
        let hours = now.getHours();

        if (locationTimezone) {
          const tzDateStr = now.toLocaleString('en-US', { timeZone: locationTimezone });
          const tzDate = new Date(tzDateStr);
          if (!isNaN(tzDate.getTime())) {
            hours = tzDate.getHours();
          }
        }

        if (hours >= 5 && hours < 8) {
          setPhase('clock-dawn');
        } else if (hours >= 8 && hours < 17.5) {
          setPhase('clock-day');
        } else if (hours >= 17.5 && hours < 20) {
          setPhase('clock-dusk');
        } else {
          setPhase('clock-night');
        }
      } catch {
        setPhase('clock-night');
      }
    };

    calculateTimePhase();
    const interval = setInterval(calculateTimePhase, 30000); // Check every 30s
    return () => clearInterval(interval);
  }, [locationTimezone]);

  const gradients: Record<ClockTimePhase, string> = {
    'clock-dawn': 'from-[#161026] via-[#2f1830] via-[#5c2438] to-[#0a0f1d]',
    'clock-day': 'from-[#091b36] via-[#061228] to-[#02050e]',
    'clock-dusk': 'from-[#1a0f28] via-[#33152f] via-[#612234] to-[#080c18]',
    'clock-night': 'from-[#060a14] via-[#040710] to-[#020408]',
  };

  return (
    <div
      id="atmospheric-clock-environment"
      className="relative w-full h-full overflow-hidden pointer-events-none select-none"
    >
      {/* 1. SKY GRADIENT CROSSFADE */}
      <AnimatePresence mode="wait">
        <motion.div
          key={phase}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9, ease: 'easeInOut' }}
          className={`absolute inset-0 bg-gradient-to-b ${gradients[phase]}`}
        />
      </AnimatePresence>

      {/* 2. COSMIC TIME RING DIAL (SYMBOL OF TIME PASSAGE) */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] sm:w-[1000px] h-[700px] sm:h-[1000px] pointer-events-none opacity-15">
        <div className="w-full h-full rounded-full border border-sky-400/20 animate-time-dial-rotate flex items-center justify-center">
          <div className="w-[80%] h-[80%] rounded-full border border-dashed border-sky-300/20" />
          <div className="w-[60%] h-[60%] rounded-full border border-sky-500/10" />
        </div>
      </div>

      {/* 3. DAWN / SUNRISE IN CLOCK MODE */}
      {phase === 'clock-dawn' && (
        <div className="absolute inset-0">
          {/* Ethereal Rising Sun Orb */}
          <div className="absolute top-1/3 left-1/3 w-[300px] sm:w-[480px] h-[300px] sm:h-[480px] bg-gradient-to-tr from-amber-500/35 via-rose-400/25 to-yellow-200/10 rounded-full blur-[90px]" />
          {/* Fading Stars */}
          <StarField count={isMobile ? 18 : 35} className="opacity-60" />
        </div>
      )}

      {/* 4. DAY IN CLOCK MODE */}
      {phase === 'clock-day' && (
        <div className="absolute inset-0">
          <div className="absolute top-10 right-12 sm:right-28 w-[350px] sm:w-[500px] h-[350px] sm:h-[500px] bg-amber-400/20 rounded-full blur-[110px] animate-sun-pulse" />
          {!isMobile && (
            <div className="absolute top-[-10%] right-[5%] w-[650px] h-[650px] pointer-events-none animate-ray-rotate opacity-15">
              <div
                className="w-full h-full"
                style={{
                  background:
                    'conic-gradient(from 0deg at 50% 50%, rgba(56, 189, 248, 0.15) 0deg, transparent 30deg, rgba(56, 189, 248, 0.1) 60deg, transparent 120deg, rgba(56, 189, 248, 0.12) 180deg, transparent 240deg)',
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* 5. DUSK / SUNSET IN CLOCK MODE */}
      {phase === 'clock-dusk' && (
        <div className="absolute inset-0">
          <div className="absolute top-1/2 right-12 sm:right-1/4 w-[320px] sm:w-[480px] h-[320px] sm:h-[480px] bg-gradient-to-tr from-rose-500/35 via-amber-500/25 to-yellow-100/10 rounded-full blur-[100px]" />
          <StarField count={isMobile ? 18 : 35} className="opacity-70" />
        </div>
      )}

      {/* 6. NIGHT IN CLOCK MODE */}
      {phase === 'clock-night' && (
        <div className="absolute inset-0">
          {/* Moon Aura */}
          <div className="absolute top-14 right-10 sm:right-28 w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-slate-100/10 blur-[40px] border border-white/20 shadow-[0_0_60px_rgba(255,255,255,0.25)] flex items-center justify-center">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-tr from-slate-200/90 via-sky-100/80 to-white shadow-[inset_-6px_-6px_12px_rgba(0,0,0,0.3)] opacity-90" />
          </div>

          {/* Twinkling Star Field */}
          <StarField count={isMobile ? 42 : 85} />

          {/* Shooting Star */}
          {!isMobile && (
            <div className="absolute top-20 right-1/3 w-[140px] h-[1.5px] bg-gradient-to-l from-white via-sky-200 to-transparent animate-shooting-star" />
          )}
        </div>
      )}
    </div>
  );
};
