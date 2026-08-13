import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { WeatherData } from '../../types/weather';
import {
  computeWeatherVisualState,
  computeSolarPhysics,
  WeatherVisualState,
  SolarPhysicsResult,
} from '../../utils/weatherVisualEngine';
import { StarField } from './StarField';
import { SunElement } from './SunElement';
import { MoonElement } from './MoonElement';

interface AtmosphericEnvironmentProps {
  weatherData?: WeatherData | null;
}

export const AtmosphericEnvironment: React.FC<AtmosphericEnvironmentProps> = ({ weatherData }) => {
  const [isMobile, setIsMobile] = useState<boolean>(false);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [isVisible, setIsVisible] = useState<boolean>(true);

  // Monitor screen size and visibility for performance throttling
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    const handleVisibility = () => {
      setIsVisible(document.visibilityState === 'visible');
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('resize', checkMobile);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Reset offset on weatherData change
  useEffect(() => {
    setElapsedMs(0);
  }, [weatherData?.location?.id, weatherData?.current?.time]);

  // Continuously advance time every 15 seconds so sky updates seamlessly
  useEffect(() => {
    if (!isVisible) return;

    const interval = setInterval(() => {
      setElapsedMs((prev) => prev + 15000);
    }, 15000);

    return () => clearInterval(interval);
  }, [isVisible]);

  const visualState: WeatherVisualState = computeWeatherVisualState(weatherData);

  const solarPhysics: SolarPhysicsResult = computeSolarPhysics(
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

  const activeSkyGradient = solarPhysics.skyGradient || visualState.gradient;

  return (
    <div
      id="atmospheric-weather-environment"
      className="relative w-full h-full overflow-hidden pointer-events-none select-none"
    >
      {/* 1. SMOOTH TRANSITIONING SKY GRADIENT */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeSkyGradient}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.4, ease: 'easeInOut' }}
          className={`absolute inset-0 bg-gradient-to-b ${activeSkyGradient}`}
        />
      </AnimatePresence>

      {/* 1B. REALISTIC ATMOSPHERIC HORIZON GLOW (GOLDEN HOUR / SUNRISE / SUNSET) */}
      <div
        className={`absolute bottom-0 left-0 right-0 h-[45%] bg-gradient-to-t ${solarPhysics.horizonGlowGradient} pointer-events-none transition-opacity duration-1000 ease-out`}
        style={{ opacity: solarPhysics.horizonGlowOpacity }}
      />

      {/* 2. CELESTIAL SUN ELEMENT (POSITIONED BY REAL TIME SOLAR TRAJECTORY) */}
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
          hasRays={visualState.hasSunRays && solarPhysics.sunOpacity > 0.15}
          isMobile={isMobile}
        />
      )}

      {/* 3. MOON & STARFIELD (MOON DRIVEN BY LUNAR CYCLE, STARS DRIVEN BY NIGHT SKY) */}
      {(solarPhysics.starOpacity > 0.01 || solarPhysics.moonOpacity > 0.01) && (
        <div className="absolute inset-0 pointer-events-none">
          {/* Photorealistic Astronomical Moon Element */}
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

          {/* Twinkling Starfield */}
          {solarPhysics.starOpacity > 0.01 && (
            <div
              className="absolute inset-0 transition-opacity duration-1000 ease-out"
              style={{ opacity: solarPhysics.starOpacity }}
            >
              <StarField count={isMobile ? 42 : 85} />

              {/* Periodic Shooting Star */}
              {!isMobile && (
                <div className="absolute top-16 right-1/3 w-[120px] h-[1.5px] bg-gradient-to-l from-white via-sky-200 to-transparent animate-shooting-star" />
              )}
            </div>
          )}
        </div>
      )}

      {/* 4. CLOUD LAYERS (Volumetric Multi-layered Depth & Dynamic Speed) */}
      {(visualState.cloudDensity === 'light' ||
        visualState.cloudDensity === 'medium' ||
        visualState.cloudDensity === 'heavy') && (
        <div className="absolute inset-0">
          {/* Layer 1: High Soft Wisps */}
          <div
            className="absolute top-4 -left-28 w-[500px] sm:w-[800px] h-[180px] sm:h-[260px] bg-slate-200/12 rounded-full blur-[70px] animate-cloud-drift"
            style={{ animationDuration: '34s' }}
          />

          {/* Layer 2: Mid Volumetric Cloud Veil drifting across */}
          <div
            className="absolute top-20 right-[-15%] w-[600px] sm:w-[920px] h-[220px] sm:h-[320px] bg-sky-300/12 rounded-full blur-[90px] animate-cloud-drift"
            style={{ animationDuration: '40s', animationDelay: '-14s' }}
          />

          {/* Layer 3: Lower Ambient Cloud Base */}
          {(visualState.cloudDensity === 'medium' || visualState.cloudDensity === 'heavy') && (
            <div
              className="absolute top-44 -left-10 w-[550px] sm:w-[850px] h-[240px] sm:h-[340px] bg-slate-300/15 rounded-full blur-[80px] animate-cloud-drift"
              style={{ animationDuration: '30s', animationDelay: '-20s' }}
            />
          )}

          {/* Layer 4: Heavy Storm / Overcast Canopy Overlay */}
          {visualState.cloudDensity === 'heavy' && (
            <div
              className="absolute top-1/3 right-0 w-[600px] sm:w-[900px] h-[260px] sm:h-[380px] bg-slate-500/22 rounded-full blur-[100px] animate-cloud-drift"
              style={{ animationDuration: '25s', animationDelay: '-8s' }}
            />
          )}
        </div>
      )}

      {/* 5. RAIN & THUNDER LAYER */}
      {(visualState.precipitation === 'light-rain' ||
        visualState.precipitation === 'heavy-rain' ||
        visualState.precipitation === 'thunder') && (
        <div className="absolute inset-0">
          {/* Ambient Rain Depth Glow */}
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] sm:w-[800px] h-[400px] bg-sky-500/15 rounded-full blur-[140px]" />

          {/* Continuous Rain Drops */}
          {[...Array(isMobile ? 18 : visualState.precipitation === 'heavy-rain' || visualState.precipitation === 'thunder' ? 42 : 28)].map((_, i) => (
            <div
              key={`rain-p-${i}`}
              className="absolute w-[1.5px] bg-gradient-to-b from-sky-200/90 via-sky-400/60 to-transparent rounded-full animate-rain-fall"
              style={{
                height: `${24 + (i % 5) * 8}px`,
                left: `${(i * 3.7) % 100}%`,
                top: `-${30 + (i % 4) * 10}px`,
                animationDuration: `${0.65 + (i % 4) * 0.18}s`,
                animationDelay: `${(i * 0.1) % 1.5}s`,
              }}
            />
          ))}

          {/* Lightning Flash (Rare, subtle, atmospheric) */}
          {visualState.hasLightning && (
            <div className="absolute inset-0 bg-sky-100/15 animate-lightning pointer-events-none" />
          )}
        </div>
      )}

      {/* 6. SNOW LAYER */}
      {visualState.precipitation === 'snow' && (
        <div className="absolute inset-0">
          {[...Array(isMobile ? 16 : 32)].map((_, i) => (
            <div
              key={`snow-p-${i}`}
              className="absolute bg-white/85 rounded-full animate-snow-fall"
              style={{
                width: `${3 + (i % 3) * 2}px`,
                height: `${3 + (i % 3) * 2}px`,
                left: `${(i * 4.1) % 100}%`,
                top: `-${15 + (i % 3) * 10}px`,
                animationDuration: `${4.5 + (i % 4) * 1.2}s`,
                animationDelay: `${(i * 0.2) % 3}s`,
                boxShadow: '0 0 6px rgba(255,255,255,0.8)',
              }}
            />
          ))}
          {/* Cold Atmospheric Haze */}
          <div className="absolute bottom-0 left-0 right-0 h-1/3 bg-gradient-to-t from-sky-200/10 to-transparent blur-2xl pointer-events-none" />
        </div>
      )}

      {/* 7. FOG / MIST LAYER */}
      {visualState.hasFog && (
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-b from-slate-400/20 via-sky-500/10 to-transparent blur-3xl animate-fog-drift" />
          <div className="absolute bottom-10 left-0 right-0 h-1/2 bg-slate-300/10 blur-2xl animate-fog-drift" style={{ animationDelay: '-10s' }} />
        </div>
      )}
    </div>
  );
};
