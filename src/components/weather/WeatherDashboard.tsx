import React from 'react';
import { useWeatherContext } from '../../context/WeatherContext';
import { useWeather } from '../../hooks/useWeather';
import { WeatherData } from '../../types/weather';
import { SearchBar } from '../search/SearchBar';
import { FavoriteCities } from '../favorites/FavoriteCities';
import { CurrentWeatherCard } from './CurrentWeatherCard';
import { SmartAlerts } from '../alerts/SmartAlerts';
import { BestTimeOutdoors } from './BestTimeOutdoors';
import { HourlyForecast } from './HourlyForecast';
import { PrecipitationTimeline } from './PrecipitationTimeline';
import { TemperatureChart } from './TemperatureChart';
import { WeatherMetricsGrid } from './WeatherMetricsGrid';
import { LocationGeography } from '../location/LocationGeography';
import { CompareCities } from '../comparison/CompareCities';
import { DailyForecast } from './DailyForecast';
import { SunPath } from './SunPath';
import { WeatherSkeleton } from '../ui/WeatherSkeleton';
import { ErrorState } from '../ui/ErrorState';
import { Compass } from 'lucide-react';

interface WeatherDashboardProps {
  data?: WeatherData | null;
  loading?: boolean;
  error?: string | null;
  loadWeather?: () => void;
}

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

  return (
    <div id="app-dashboard-container" className="space-y-3.5 sm:space-y-6 relative z-10">
      {/* Top Search Bar & Saved Cities Strip */}
      <SearchBar />
      <FavoriteCities />

      {/* Locating / Loading Skeleton */}
      {showSkeleton && (
        <div className="space-y-4">
          {isLocating && (
            <div className="flex items-center justify-center gap-2 py-2 text-xs font-semibold text-sky-600 dark:text-sky-400 bg-sky-500/10 rounded-xl border border-sky-500/20 max-w-xs mx-auto animate-pulse">
              <Compass className="w-4 h-4 animate-spin" />
              <span>Detecting your location...</span>
            </div>
          )}
          <WeatherSkeleton />
        </div>
      )}

      {/* Error State with Retry Button */}
      {!showSkeleton && error && (
        <ErrorState message={error} onRetry={loadWeather} />
      )}

      {/* Main Weather Dashboard */}
      {!showSkeleton && !error && data && (
        <div className="animate-fadeIn space-y-4 sm:space-y-6">
          {/* Hero Current Weather Centerpiece */}
          <CurrentWeatherCard data={data} />

          {/* Smart Weather Alerts Banner */}
          <SmartAlerts data={data} />

          {/* Best Time Outdoors Smart Card */}
          <BestTimeOutdoors hourly={data.hourly} timezone={data.timezone} />

          {/* 24-Hour Forecast Timeline */}
          <HourlyForecast hourly={data.hourly} timezone={data.timezone} />

          {/* Precipitation Timeline (24h) */}
          <PrecipitationTimeline hourly={data.hourly} timezone={data.timezone} />

          {/* Dashboard Multi-Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2">
            {/* Main Column (2 Cols wide on Desktop) */}
            <div className="lg:col-span-2 space-y-6">
              <TemperatureChart hourly={data.hourly} timezone={data.timezone} />
              <WeatherMetricsGrid
                current={data.current}
                dailyToday={data.daily?.[0]}
                timezone={data.timezone}
              />
              <LocationGeography location={data.location} timezone={data.timezone} />
              <CompareCities />
            </div>

            {/* Side Column (1 Col wide on Desktop) */}
            <div className="space-y-6">
              <SunPath
                sunriseIso={data.daily?.[0]?.sunrise}
                sunsetIso={data.daily?.[0]?.sunset}
                moonriseIso={data.daily?.[0]?.moonrise || data.current?.moonrise}
                moonsetIso={data.daily?.[0]?.moonset || data.current?.moonset}
                moonPhaseName={data.current?.moonPhaseName}
                moonIllumination={data.current?.moonIllumination}
                currentTimeIso={data.current?.time}
                timezone={data.timezone}
                latitude={data.location?.latitude}
                longitude={data.location?.longitude}
              />
              <DailyForecast daily={data.daily} timezone={data.timezone} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
