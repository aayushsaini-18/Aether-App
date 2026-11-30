import React, { Suspense, lazy } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { WeatherProvider, useWeatherContext } from './context/WeatherContext';
import { AlarmProvider } from './context/AlarmContext';
import { MainLayout } from './components/layout/MainLayout';
import { WeatherDashboard } from './components/weather/WeatherDashboard';
import { ClockDashboard } from './components/clock/ClockDashboard';
import { LocationsDashboard } from './components/location/LocationsDashboard';
import { useWeather } from './hooks/useWeather';

const AetherAiAssistant = lazy(() =>
  import('./components/ai/AetherAiAssistant').then((m) => ({ default: m.AetherAiAssistant }))
);

function AppContent() {
  const { activeMode, selectedLocation } = useWeatherContext();
  const { data, loading, error, loadWeather } = useWeather(selectedLocation);

  return (
    <>
      <MainLayout weatherData={data} activeMode={activeMode}>
        <AnimatePresence mode="wait">
          {activeMode === 'weather' && (
            <motion.div
              key="weather"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="flex-1 flex flex-col"
            >
              <WeatherDashboard
                data={data}
                loading={loading}
                error={error}
                loadWeather={loadWeather}
              />
            </motion.div>
          )}

          {activeMode === 'clock' && (
            <motion.div
              key="clock"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="flex-1 flex flex-col"
            >
              <ClockDashboard />
            </motion.div>
          )}

          {activeMode === 'locations' && (
            <motion.div
              key="locations"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="flex-1 flex flex-col"
            >
              <LocationsDashboard data={data} />
            </motion.div>
          )}
        </AnimatePresence>
      </MainLayout>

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
