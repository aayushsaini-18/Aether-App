import React from 'react';
import { AtmosphericEnvironment } from './AtmosphericEnvironment';
import { WeatherData } from '../../types/weather';

interface BackgroundAnimationProps {
  weatherData?: WeatherData | null;
  weatherCode?: number;
  isDay?: boolean;
}

export const BackgroundAnimation: React.FC<BackgroundAnimationProps> = ({
  weatherData,
  weatherCode = 0,
  isDay = true,
}) => {
  // If full weatherData object is passed, use it directly.
  // Otherwise construct a minimal weatherData structure for backwards compatibility.
  const effectiveData: WeatherData | null = weatherData ?? (weatherCode !== undefined ? {
    location: { id: 0, name: 'Local', latitude: 0, longitude: 0 },
    current: {
      temperature: 20,
      feelsLike: 20,
      humidity: 50,
      windSpeed: 10,
      windDirection: 0,
      weatherCode,
      isDay,
      uvIndex: 3,
      visibility: 10000,
      pressure: 1013,
      cloudCover: weatherCode === 2 ? 50 : weatherCode === 3 ? 90 : 0,
      rain: weatherCode >= 51 && weatherCode <= 65 ? 2 : 0,
      time: new Date().toISOString(),
    },
    hourly: [],
    daily: [],
    timezone: 'UTC',
    timezoneAbbreviation: 'UTC',
  } : null);

  return (
    <div
      id="weather-background-animation-container"
      className="fixed inset-0 w-screen h-screen pointer-events-none -z-50 overflow-hidden"
    >
      <AtmosphericEnvironment weatherData={effectiveData} />
    </div>
  );
};
