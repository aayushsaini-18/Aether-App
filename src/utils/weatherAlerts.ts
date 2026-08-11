import {
  Umbrella,
  Sun,
  ThermometerSun,
  ThermometerSnowflake,
  Wind,
  EyeOff,
  AlertOctagon,
} from 'lucide-react';
import { WeatherData } from '../types/weather';
import { formatTime } from './formatTime';

export interface SmartAlert {
  id: string;
  type: 'rain' | 'uv' | 'heat' | 'cold' | 'wind' | 'visibility';
  title: string;
  message: string;
  icon: any;
  severity: 'warning' | 'critical' | 'info';
}

export function getSmartWeatherAlerts(data: WeatherData): SmartAlert[] {
  const alerts: SmartAlert[] = [];
  const { current, hourly, timezone } = data;

  // 1. Heavy Rain / Thunderstorm Alert
  const heavyRainHour = (hourly || []).find(
    (h) => h.rainProbability >= 60 || h.precipitation >= 2 || (h.weatherCode >= 80 && h.weatherCode <= 99)
  );
  if (heavyRainHour) {
    const rainTime = formatTime(heavyRainHour.time, timezone);
    alerts.push({
      id: 'rain-alert',
      type: 'rain',
      title: 'Rain & Precipitation Alert',
      message: `Rain is expected around ${rainTime} (${heavyRainHour.rainProbability}% chance). Keep an umbrella handy!`,
      icon: Umbrella,
      severity: heavyRainHour.rainProbability >= 80 ? 'critical' : 'warning',
    });
  }

  // 2. High UV Alert
  const peakUvHour = (hourly || []).find((h) => h.uvIndex >= 7);
  if (peakUvHour) {
    const uvTime = formatTime(peakUvHour.time, timezone);
    alerts.push({
      id: 'uv-alert',
      type: 'uv',
      title: 'Very High UV Radiation',
      message: `UV index will peak at ${peakUvHour.uvIndex} around ${uvTime}. Wear sunscreen, hat & sunglasses.`,
      icon: Sun,
      severity: peakUvHour.uvIndex >= 9 ? 'critical' : 'warning',
    });
  }

  // 3. Extreme Heat Alert
  if (current.temperature >= 35) {
    alerts.push({
      id: 'heat-alert',
      type: 'heat',
      title: 'Extreme Heat Warning',
      message: `High temperatures reaching ${Math.round(current.temperature)}°C today. Stay hydrated and avoid direct sunlight during peak afternoon hours.`,
      icon: ThermometerSun,
      severity: 'critical',
    });
  } else if (current.temperature <= 0) {
    alerts.push({
      id: 'cold-alert',
      type: 'cold',
      title: 'Freezing Temperature Warning',
      message: `Freezing temperatures of ${Math.round(current.temperature)}°C. Dress in insulated layers to prevent frostbite and cold exposure.`,
      icon: ThermometerSnowflake,
      severity: 'warning',
    });
  }

  // 4. Strong Wind Alert
  if (current.windSpeed >= 30) {
    alerts.push({
      id: 'wind-alert',
      type: 'wind',
      title: 'High Wind Advisory',
      message: `Wind gusts reaching ${Math.round(current.windSpeed)} km/h. Secure loose outdoor objects and take extra caution while driving.`,
      icon: Wind,
      severity: 'warning',
    });
  }

  // 5. Low Visibility Alert
  if (current.visibility <= 2000) {
    alerts.push({
      id: 'visibility-alert',
      type: 'visibility',
      title: 'Reduced Visibility Advisory',
      message: 'Visibility is severely limited due to fog or atmospheric haze. Exercise caution on roads.',
      icon: EyeOff,
      severity: 'warning',
    });
  }

  return alerts;
}
