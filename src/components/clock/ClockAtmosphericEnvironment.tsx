import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { StarField } from '../weather/StarField';
import { SunElement } from '../weather/SunElement';
import { MoonElement } from '../weather/MoonElement';
import { computeSolarPhysics, SolarPhysicsResult } from '../../utils/weatherVisualEngine';

interface ClockAtmosphericEnvironmentProps {
  locationTimezone?: string;
}

export const ClockAtmosphericEnvironment: React.FC<ClockAtmosphericEnvironmentProps> = ({
  locationTimezone,
}) => {
  const [isMobile, setIsMobile] = useState<boolean>(false);
  const [currentTimeIso, setCurrentTimeIso] = useState<string>(new Date().toISOString());

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Update current time continuously every 10 seconds for real-time sky alignment
  useEffect(() => {
    const updateTime = () => {
      try {
        const now = new Date();
        if (locationTimezone) {
          const tzStr = now.toLocaleString('en-US', { timeZone: locationTimezone });
          const tzDate = new Date(tzStr);
          if (!isNaN(tzDate.getTime())) {
            setCurrentTimeIso(tzDate.toISOString());
            return;
          }
        }
        setCurrentTimeIso(now.toISOString());
      } catch {
        setCurrentTimeIso(new Date().toISOString());
      }
    };

    updateTime();
    const interval = setInterval(updateTime, 10000);
    return () => clearInterval(interval);
  }, [locationTimezone]);

  const solarPhysics: SolarPhysicsResult = computeSolarPhysics(
    currentTimeIso,
    undefined,
    undefined,
    true,
    0
  );

  const activeSkyGradient = solarPhysics.skyGradient;

  return (
    <div
      id="atmospheric-clock-environment"
      className="relative w-full h-full overflow-hidden pointer-events-none select-none"
    >
      {/* 1. SKY GRADIENT CROSSFADE */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeSkyGradient}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.2, ease: 'easeInOut' }}
          className={`absolute inset-0 bg-gradient-to-b ${activeSkyGradient}`}
        />
      </AnimatePresence>

      {/* 2. HORIZON GLOW FOR GOLDEN HOUR / TWILIGHT */}
      <div
        className={`absolute bottom-0 left-0 right-0 h-[45%] bg-gradient-to-t ${solarPhysics.horizonGlowGradient} pointer-events-none transition-opacity duration-1000 ease-out`}
        style={{ opacity: solarPhysics.horizonGlowOpacity }}
      />

      {/* 3. COSMIC TIME RING DIAL (Ethereal Symbol of Continuous Time) */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] sm:w-[1000px] h-[700px] sm:h-[1000px] pointer-events-none opacity-15">
        <div className="w-full h-full rounded-full border border-sky-400/20 animate-time-dial-rotate flex items-center justify-center">
          <div className="w-[80%] h-[80%] rounded-full border border-dashed border-sky-300/20" />
          <div className="w-[60%] h-[60%] rounded-full border border-sky-500/10" />
        </div>
      </div>

      {/* 4. DAYTIME / CELESTIAL SUN IN CLOCK MODE */}
      {solarPhysics.sunOpacity > 0.01 && (
        <SunElement
          sunX={solarPhysics.sunX}
          sunY={solarPhysics.sunY}
          opacity={solarPhysics.sunOpacity}
          dayPeriod={solarPhysics.dayPeriod}
          celestial={
            solarPhysics.isSunrise
              ? 'rising-sun'
              : solarPhysics.isSunset
              ? 'setting-sun'
              : 'sun'
          }
          hasRays={true}
          isMobile={isMobile}
        />
      )}

      {/* 5. NIGHTTIME / MOON & STARS IN CLOCK MODE */}
      {(solarPhysics.starOpacity > 0.01 || solarPhysics.moonOpacity > 0.01) && (
        <div className="absolute inset-0 pointer-events-none">
          {/* Photorealistic Moon */}
          {solarPhysics.moonOpacity > 0.01 && (
            <MoonElement
              opacity={solarPhysics.moonOpacity}
              moonX={solarPhysics.moonX}
              moonY={solarPhysics.moonY}
              phaseFraction={solarPhysics.moonPhaseFraction}
              phaseName={solarPhysics.moonPhaseName}
              isMobile={isMobile}
            />
          )}

          {/* Twinkling Star Field */}
          {solarPhysics.starOpacity > 0.01 && (
            <div
              className="absolute inset-0 transition-opacity duration-1000 ease-out"
              style={{ opacity: solarPhysics.starOpacity }}
            >
              <StarField count={isMobile ? 42 : 85} />

              {/* Shooting Star */}
              {!isMobile && (
                <div className="absolute top-20 right-1/3 w-[140px] h-[1.5px] bg-gradient-to-l from-white via-sky-200 to-transparent animate-shooting-star" />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
