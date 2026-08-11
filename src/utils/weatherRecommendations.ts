import {
  Umbrella,
  Sun,
  ThermometerSun,
  ThermometerSnowflake,
  Wind,
  EyeOff,
  Smile,
} from 'lucide-react';
import { CurrentWeather, DailyForecastItem, WeatherRecommendation } from '../types/weather';

export function getSmartWeatherRecommendation(
  current: CurrentWeather,
  todayForecast?: DailyForecastItem
): WeatherRecommendation {
  const rainProb = todayForecast?.rainProbability || current.rain || 0;

  // Priority 1: Heavy Rain / Thunderstorm
  if (
    rainProb >= 60 ||
    (current.weatherCode >= 51 && current.weatherCode <= 67) ||
    (current.weatherCode >= 80 && current.weatherCode <= 99)
  ) {
    return {
      type: 'rain',
      title: 'Rain Expected',
      message: 'Carry an umbrella or raincoat before heading out today.',
      icon: Umbrella,
      severity: 'high',
    };
  }

  // Priority 2: High UV Level
  if (current.uvIndex >= 6 || (todayForecast?.uvIndexMax && todayForecast.uvIndexMax >= 6)) {
    return {
      type: 'uv',
      title: 'High UV Radiation',
      message: 'UV levels are high today. Apply sunscreen and wear sunglasses.',
      icon: Sun,
      severity: 'medium',
    };
  }

  // Priority 3: Extreme Heat
  if (current.temperature >= 32) {
    return {
      type: 'hot',
      title: 'Hot Weather Alert',
      message: 'It is going to be hot today. Stay hydrated and avoid peak sun hours.',
      icon: ThermometerSun,
      severity: 'high',
    };
  }

  // Priority 4: Cold Temperatures
  if (current.temperature <= 10) {
    return {
      type: 'cold',
      title: 'Chilly Temperatures',
      message: 'Cool temperatures today. Consider an extra layer or coat.',
      icon: ThermometerSnowflake,
      severity: 'medium',
    };
  }

  // Priority 5: Strong Winds
  if (current.windSpeed >= 25) {
    return {
      type: 'wind',
      title: 'Breezy & Windy',
      message: 'Strong winds expected. Secure outdoor items and take care outdoors.',
      icon: Wind,
      severity: 'medium',
    };
  }

  // Priority 6: Reduced Visibility / Fog
  if (current.visibility <= 2000) {
    return {
      type: 'visibility',
      title: 'Low Visibility',
      message: 'Visibility is significantly reduced. Take extra care while travelling.',
      icon: EyeOff,
      severity: 'high',
    };
  }

  // Default: Pleasant Weather
  return {
    type: 'normal',
    title: 'Pleasant Conditions',
    message: 'Conditions look pleasant today. Enjoy your day outside!',
    icon: Smile,
    severity: 'low',
  };
}
