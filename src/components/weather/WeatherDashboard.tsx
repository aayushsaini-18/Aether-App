import React from 'react';
import { motion } from 'motion/react';
import { useWeatherContext } from '../../context/WeatherContext';
import { useWeather } from '../../hooks/useWeather';
import { WeatherData } from '../../types/weather';
import { SearchBar } from '../search/SearchBar';
import { FavoriteCities } from '../favorites/FavoriteCities';
import { CurrentWeatherCard } from './CurrentWeatherCard';
import { SmartAlerts } from '../alerts/SmartAlerts';
import { BestTimeOutdoors } from './BestTimeOutdoors';
import { SunriseSunsetCard } from './SunriseSunsetCard';
import { MoonPhaseCard } from './MoonPhaseCard';
import { HourlyForecast } from './HourlyForecast';
import { TemperatureChart } from './TemperatureChart';
import { TemperatureTrends } from './TemperatureTrends';
import { WeatherMetricsGrid } from './WeatherMetricsGrid';
import { WindGaugeCard } from './WindGaugeCard';
import { WindSpeedTrends } from './WindSpeedTrends';
import { LocationGeography } from '../location/LocationGeography';
import { DailyForecast } from './DailyForecast';
import { RecommendationTip } from './RecommendationTip';
import { WeatherSkeleton } from '../ui/WeatherSkeleton';
import { ErrorState } from '../ui/ErrorState';

interface WeatherDashboardProps {
  data?: WeatherData | null;
  loading?: boolean;
  error?: string | null;
  loadWeather?: () => void;
}

const cardMotion = (delay = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.42, ease: [0.16, 1, 0.3, 1] as const, delay },
});

export const WeatherDashboard: React.FC<WeatherDashboardProps> = ({
  data: passedData,
  loading: passedLoading,
  error: passedError,
  loadWeather: passedLoadWeather,
}) => {
  const { selectedLocation, isLocating } = useWeatherContext();
  const weatherHook = useWeather(selectedLocation);

  const data = passedData !== undefined ? passedData : weatherHook.data;
  const loading = passedLoading !== undefined ? passedLoading : weatherHook.loading;
  const error = passedError !== undefined ? passedError : weatherHook.error;
  const loadWeather = passedLoadWeather || weatherHook.loadWeather;

  const showSkeleton = loading || (isLocating && !data);

  if (showSkeleton) {
    return (
      <div
        id="app-dashboard-container"
        className="flex-1 flex flex-col max-w-[1380px] w-full mx-auto px-4 sm:px-8 py-6"
      >
        {isLocating && (
          <div className="mb-4 px-5 py-2.5 weather-glass-subtle font-mono text-[11px] uppercase tracking-[0.12em] text-white/80 text-center">
            Detecting current coordinates...
          </div>
        )}
        <WeatherSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div
        id="app-dashboard-container"
        className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-8 py-10"
      >
        <div className="max-w-md mx-auto mb-8 weather-glass p-4">
          <SearchBar variant="atmosphere" />
          <FavoriteCities />
        </div>
        <ErrorState message={error} onRetry={loadWeather} />
      </div>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <div
      id="app-dashboard-container"
      className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-8 py-5 sm:py-7 space-y-6"
    >
      {/* Top Location Search & Saved Cities */}
      <motion.div {...cardMotion(0)} className="w-full max-w-md space-y-2">
        <SearchBar variant="atmosphere" />
        <FavoriteCities />
      </motion.div>

      {/* Open-Sky Atmospheric Weather Hero */}
      <motion.div {...cardMotion(0.05)}>
        <CurrentWeatherCard data={data} />
      </motion.div>

      {/* Smart Weather Alerts (if active) */}
      <SmartAlerts data={data} />

      {/* Full-Width Horizontal Hourly Forecast Strip */}
      <motion.div {...cardMotion(0.1)}>
        <HourlyForecast hourly={data.hourly} timezone={data.timezone} />
      </motion.div>

      {/* Main Frosted Atmospheric Weather Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left/Primary Forecast & Charts Column (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          <motion.div {...cardMotion(0.14)}>
            <DailyForecast daily={data.daily} timezone={data.timezone} />
          </motion.div>

          <motion.div {...cardMotion(0.2)} className="weather-glass p-5 sm:p-6 space-y-6">
            <TemperatureChart
              hourly={data.hourly}
              todayDaily={data.daily?.[0]}
              timezone={data.timezone}
            />
            <TemperatureTrends
              hourly={data.hourly}
              currentTemp={data.current.temperature}
              timezone={data.timezone}
            />
          </motion.div>

          <motion.div {...cardMotion(0.24)}>
            <WindGaugeCard
              windSpeed={data.current.windSpeed}
              windDirection={data.current.windDirection}
              hourly={data.hourly}
            />
          </motion.div>

          <motion.div {...cardMotion(0.28)} className="weather-glass p-5 sm:p-6">
            <WindSpeedTrends hourly={data.hourly} timezone={data.timezone} />
          </motion.div>
        </div>

        {/* Right/Atmosphere Telemetry, Solar/Lunar & Map Column (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          <motion.div {...cardMotion(0.16)}>
            <WeatherMetricsGrid
              current={data.current}
              dailyToday={data.daily?.[0]}
              timezone={data.timezone}
            />
          </motion.div>

          <motion.div {...cardMotion(0.22)}>
            <SunriseSunsetCard
              latitude={data.location.latitude}
              longitude={data.location.longitude}
              locationName={data.location.name}
              timezone={data.timezone || data.location.timezone}
            />
          </motion.div>

          <motion.div {...cardMotion(0.28)}>
            <MoonPhaseCard
              latitude={data.location.latitude}
              longitude={data.location.longitude}
              currentTimeIso={data.current?.time}
              timezone={data.timezone || data.location.timezone}
              moonriseIso={data.daily?.[0]?.moonrise || data.current?.moonrise}
              moonsetIso={data.daily?.[0]?.moonset || data.current?.moonset}
              moonPhaseName={data.current?.moonPhaseName}
              moonIllumination={data.current?.moonIllumination}
            />
          </motion.div>

          <motion.div {...cardMotion(0.32)}>
            <BestTimeOutdoors hourly={data.hourly} timezone={data.timezone} />
          </motion.div>

          <motion.div {...cardMotion(0.36)}>
            <RecommendationTip current={data.current} todayForecast={data.daily?.[0]} />
          </motion.div>

          <motion.div {...cardMotion(0.4)}>
            <LocationGeography
              location={data.location}
              timezone={data.timezone}
              compact={true}
              variant="atmosphere"
            />
          </motion.div>
        </div>
      </div>
    </div>
  );
};
