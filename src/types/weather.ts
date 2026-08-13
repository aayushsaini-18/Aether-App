import React from 'react';

export type TemperatureUnit = 'celsius' | 'fahrenheit';
export type SpeedUnit = 'kmh' | 'mph';

export interface LocationItem {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  elevation?: number;
  feature_code?: string;
  country_code?: string;
  country?: string;
  admin1?: string; // State / Region
  timezone?: string;
  population?: number;
}

export interface CurrentWeather {
  temperature: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  windDirection: number;
  weatherCode: number;
  isDay: boolean;
  uvIndex: number;
  visibility: number;
  pressure: number;
  cloudCover: number;
  rain: number;
  time: string;
  moonrise?: string | null;
  moonset?: string | null;
  moonPhase?: number;
  moonIllumination?: number;
  moonPhaseName?: string;
  isMoonUp?: boolean;
}

export interface HourlyForecastItem {
  time: string;
  temperature: number;
  weatherCode: number;
  rainProbability: number;
  precipitation: number; // in mm
  windSpeed: number;
  isDay: boolean;
  uvIndex: number;
}

export interface DailyForecastItem {
  date: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  rainProbability: number;
  uvIndexMax: number;
  sunrise: string;
  sunset: string;
  moonrise?: string | null;
  moonset?: string | null;
  moonPhase?: number;
  moonIllumination?: number;
  moonPhaseName?: string;
}

export interface WeatherData {
  location: LocationItem;
  current: CurrentWeather;
  hourly: HourlyForecastItem[];
  daily: DailyForecastItem[];
  timezone: string;
  timezoneAbbreviation: string;
}

export interface WeatherRecommendation {
  type: 'rain' | 'hot' | 'cold' | 'uv' | 'wind' | 'visibility' | 'normal';
  title: string;
  message: string;
  icon: React.ComponentType<{ className?: string }>;
  severity: 'low' | 'medium' | 'high';
}

export interface OutdoorWindowInfo {
  bestTimeLabel: string;
  startTime: string;
  endTime: string;
  temperature: number;
  rainProbability: number;
  uvIndex: number;
  windSpeed: number;
  weatherCode: number;
  score: number;
  reason: string;
  isIdeal: boolean;
  categoryRating: 'Excellent' | 'Good' | 'Fair' | 'Poor';
}
