import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { WeatherData } from '../../types/weather';
import {
  computeSolarPhysics,
  computeWeatherVisualState,
  resolveAtmosphereScene,
} from '../../utils/weatherVisualEngine';
import { StarField } from './StarField';
import { SunElement } from './SunElement';
import { MoonElement } from './MoonElement';
import { WeatherPhysicsCanvas } from './WeatherPhysicsCanvas';
import { CssWeatherOverlay } from './CssWeatherOverlay';
import { AmbientTimeParticles } from './AmbientTimeParticles';

export type AppVisualMode = 'weather' | 'clock' | 'locations';

interface AtmosphericEnvironmentProps {
  weatherData?: WeatherData | null;
  mode?: AppVisualMode;
}

export const AtmosphericEnvironment: React.FC<AtmosphericEnvironmentProps> = ({
  weatherData,
  mode = 'weather',
}) => {
  const [isMobile, setIsMobile] = useState<boolean>(false);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [clockTickIso, setClockTickIso] = useState<string>(() => new Date().toISOString());
  const [isVisible, setIsVisible] = useState<boolean>(true);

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

  useEffect(() => {
    setElapsedMs(0);
  }, [weatherData?.location?.id, weatherData?.current?.time]);

  // Continuously advance live atmosphere & clock sky alignment
  useEffect(() => {
    if (!isVisible) return;
    const interval = setInterval(() => {
      setElapsedMs((prev) => prev + 15000);
      setClockTickIso(new Date().toISOString());
    }, 15000);
    return () => clearInterval(interval);
  }, [isVisible]);

  // 1. CLOCK MODE: Strictly time-related celestial visuals (Sun, Moon, Stars, Time-of-Day Sky, Time Dial)
  // 2. LOCATIONS MODE: Strictly weather-related visuals for the selected location (Weather Sky, Clouds, Wind, CSS Rain/Snow/Fog)
  // 3. WEATHER MODE: Combined live Weather + Local Time visuals
  const liveScene = resolveAtmosphereScene(weatherData, elapsedMs, 'live');
  const pureWeatherState = computeWeatherVisualState(weatherData);

  const clockSolar = computeSolarPhysics(
    weatherData?.current?.time || clockTickIso,
    weatherData?.daily?.[0]?.sunrise,
    weatherData?.daily?.[0]?.sunset,
    weatherData?.current?.isDay ?? true,
    elapsedMs,
    weatherData?.location?.latitude,
    weatherData?.location?.longitude,
    weatherData?.daily?.[0]?.moonrise || weatherData?.current?.moonrise,
    weatherData?.daily?.[0]?.moonset || weatherData?.current?.moonset
  );

  const isClockMode = mode === 'clock';
  const isLocationsMode = mode === 'locations';

  const activeSkyGradient = isClockMode
    ? clockSolar.skyGradient
    : isLocationsMode
    ? pureWeatherState.gradient
    : liveScene.activeSkyGradient;

  const activeSolar = isClockMode ? clockSolar : liveScene.solarPhysics;
  const activeVisualState = isLocationsMode ? pureWeatherState : liveScene.visualState;

  const showWeatherElements = !isClockMode;
  const showSun =
    isClockMode
      ? activeSolar.sunOpacity > 0.01
      : isLocationsMode
      ? pureWeatherState.celestial === 'sun' ||
        pureWeatherState.celestial === 'rising-sun' ||
        pureWeatherState.celestial === 'setting-sun'
      : activeSolar.sunOpacity > 0.01;

  const showStars = isClockMode
    ? activeSolar.starOpacity > 0.01
    : isLocationsMode
    ? pureWeatherState.hasStars
    : activeSolar.starOpacity > 0.01;

  const showMoon = isClockMode
    ? activeSolar.moonOpacity > 0.01
    : isLocationsMode
    ? pureWeatherState.celestial === 'moon' && activeSolar.moonOpacity > 0.01
    : activeSolar.moonOpacity > 0.01;

  return (
    <>
      <div
        id="atmospheric-weather-environment"
        data-atmosphere-mode={mode}
        className="fixed inset-0 z-0 w-full h-full overflow-hidden pointer-events-none select-none"
      >
        {/* 1. SMOOTH TRANSITIONING SKY GRADIENT */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${mode}-${activeSkyGradient}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.1, ease: 'easeInOut' }}
            className={`absolute inset-0 bg-gradient-to-b ${activeSkyGradient}`}
          />
        </AnimatePresence>

        {/* 1B. ATMOSPHERIC HORIZON GLOW */}
        <div
          className={`absolute bottom-0 left-0 right-0 h-[48%] bg-gradient-to-t ${activeSolar.horizonGlowGradient} transition-opacity duration-1000 ease-out`}
          style={{
            opacity: isLocationsMode
              ? pureWeatherState.precipitation !== 'none' || pureWeatherState.id === 'cloudy'
                ? 0.14
                : 0.34
              : activeSolar.horizonGlowOpacity,
          }}
        />

        {/* 1C. CLOCK MODE ONLY: SUBTLE CELESTIAL TIME RINGS */}
        {isClockMode && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[680px] sm:w-[980px] h-[680px] sm:h-[980px] pointer-events-none opacity-20">
            <div className="w-full h-full rounded-full border border-white/25 animate-time-dial-rotate flex items-center justify-center">
              <div className="w-[78%] h-[78%] rounded-full border border-dashed border-sky-200/30 flex items-center justify-center">
                <div className="w-[58%] h-[58%] rounded-full border border-white/15" />
              </div>
            </div>
          </div>
        )}

        {/* 2. ASTRONOMICAL SUN */}
        {showSun && (
          <SunElement
            sunX={isLocationsMode ? 76 : activeSolar.sunX}
            sunY={isLocationsMode ? 18 : activeSolar.sunY}
            opacity={isLocationsMode ? 0.92 : activeSolar.sunOpacity}
            dayPeriod={activeSolar.dayPeriod}
            celestial={
              activeSolar.isSunrise
                ? 'rising-sun'
                : activeSolar.isSunset
                ? 'setting-sun'
                : 'sun'
            }
            hasRays={isClockMode ? true : activeVisualState.hasSunRays && activeSolar.sunOpacity > 0.2}
            isMobile={isMobile}
          />
        )}

        {/* 3. ASTRONOMICAL MOON & TWINKLING STARFIELD */}
        {(showStars || showMoon) && (
          <div className="absolute inset-0 pointer-events-none">
            {showStars && (
              <div
                className="absolute inset-0 transition-opacity duration-1000 ease-out"
                style={{ opacity: isLocationsMode ? 0.85 : activeSolar.starOpacity }}
              >
                <StarField count={isMobile ? 48 : 96} />
                {!isMobile && (
                  <div className="absolute top-20 right-1/3 w-[130px] h-[1.5px] bg-gradient-to-l from-white via-sky-200 to-transparent animate-shooting-star" />
                )}
              </div>
            )}

            {showMoon && (
              <MoonElement
                opacity={activeSolar.moonOpacity}
                moonX={activeSolar.moonX}
                moonY={activeSolar.moonY}
                phaseFraction={activeSolar.moonPhaseFraction}
                phaseName={activeSolar.moonPhaseName}
                isMobile={isMobile}
              />
            )}
          </div>
        )}

        {/* 4. WEATHER & LOCATIONS MODES ONLY: CLOUDS, WIND STREAMLINES & STORM BOLTS */}
        {showWeatherElements && (
          <WeatherPhysicsCanvas visualState={activeVisualState} isVisible={isVisible} />
        )}

        {/* 5. WEATHER & LOCATIONS MODES ONLY: DYNAMIC CSS WEATHER PARTICLE OVERLAY (RAIN / SNOW / FOG) */}
        {showWeatherElements && (
          <CssWeatherOverlay weatherData={weatherData} isMobile={isMobile} />
        )}

        {/* 5B. TIME-OF-DAY AMBIENT FLOATING DUST MOTES & VOLUMETRIC LIGHT LEAKS */}
        <AmbientTimeParticles
          solarPhysics={activeSolar}
          visualState={showWeatherElements ? activeVisualState : undefined}
          isMobile={isMobile}
          layer="background"
        />

        {/* 6. SUBTLE CINEMATIC READABILITY VIGNETTE */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at 50% 25%, rgba(7, 17, 32, 0.02) 0%, rgba(7, 17, 32, 0.28) 100%)',
          }}
        />
      </div>

      {/* 7. SUBTLE FOREGROUND PARALLAX DUST MOTES & EDGE LIGHT LEAK ABOVE FROSTED CARDS */}
      <AmbientTimeParticles
        solarPhysics={activeSolar}
        visualState={showWeatherElements ? activeVisualState : undefined}
        isMobile={isMobile}
        layer="foreground"
      />
    </>
  );
};
