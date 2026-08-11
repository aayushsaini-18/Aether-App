import React, { Suspense, lazy } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { WeatherProvider, useWeatherContext } from './context/WeatherContext';
import { AlarmProvider } from './context/AlarmContext';
import { MainLayout } from './components/layout/MainLayout';
import { WeatherDashboard } from './components/weather/WeatherDashboard';
import { ClockDashboard } from './components/clock/ClockDashboard';
import { BackgroundAnimation } from './components/weather/BackgroundAnimation';
import { ClockBackground } from './components/clock/ClockBackground';
import { useWeather } from './hooks/useWeather';

const AetherAiAssistant = lazy(() =>
  import('./components/ai/AetherAiAssistant').then((m) => ({ default: m.AetherAiAssistant }))
);


function AppContent() {
  const { activeMode, selectedLocation } = useWeatherContext();
  const { data, loading, error, loadWeather } = useWeather(selectedLocation);

  return (
    <>
      {/* TRUE FULL-VIEWPORT ATMOSPHERIC BACKGROUND LAYER */}
      {/* Unconstrained by max-width or transformed parent containers */}
      <div id="global-viewport-background" className="fixed inset-0 w-screen h-screen pointer-events-none -z-50 overflow-hidden">
        <AnimatePresence mode="wait">
          {activeMode === 'weather' ? (
            <motion.div
              key="weather-env"
              initial={{ opacity: 0, scale: 1.02, filter: 'blur(8px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.98, filter: 'blur(8px)' }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 w-full h-full"
            >
              <BackgroundAnimation
                weatherData={data}
                weatherCode={data?.current?.weatherCode}
                isDay={data?.current?.isDay}
              />
            </motion.div>
          ) : (
            <motion.div
              key="clock-env"
              initial={{ opacity: 0, scale: 1.02, filter: 'blur(8px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.98, filter: 'blur(8px)' }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 w-full h-full"
            >
              <ClockBackground locationTimezone={selectedLocation?.timezone} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <MainLayout>
        <AnimatePresence mode="wait">
          {activeMode === 'weather' ? (
            <motion.div
              key="weather"
              initial={{ opacity: 0, y: 12, scale: 0.99, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -12, scale: 0.99, filter: 'blur(4px)' }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            >
              <WeatherDashboard
                data={data}
                loading={loading}
                error={error}
                loadWeather={loadWeather}
              />
            </motion.div>
          ) : (
            <motion.div
              key="clock"
              initial={{ opacity: 0, y: 12, scale: 0.99, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -12, scale: 0.99, filter: 'blur(4px)' }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            >
              <ClockDashboard />
            </motion.div>
          )}
        </AnimatePresence>
      </MainLayout>

      {/* FLOATING AETHER AI ASSISTANT */}
      <Suspense fallback={null}>
        <AetherAiAssistant weatherData={data} weatherLoading={loading} />
      </Suspense>
    </>
  );
}

export default function App() {
  return (
    <WeatherProvider>
      <AlarmProvider>
        <AppContent />
      </AlarmProvider>
    </WeatherProvider>
  );
}

