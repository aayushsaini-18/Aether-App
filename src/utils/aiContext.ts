import { WeatherData, TemperatureUnit } from '../types/weather';
import { getWeatherDetails } from './weatherCodes';
import { formatTemperature } from './formatTemperature';

/**
 * Builds a structured, clean weather context string to pass to AETHER Gemini AI.
 */
export function buildWeatherContextPayload(
  data: WeatherData | null | undefined,
  unit: TemperatureUnit,
  selectedLocationName?: string,
  isWeatherLoading?: boolean
): string {
  if (isWeatherLoading) {
    return `LOCATION SELECTED: ${selectedLocationName || 'Unknown'}\nSTATUS: Live weather data for ${selectedLocationName || 'the selected location'} is currently updating/loading. Advise the user that live data is currently updating.`;
  }

  if (!data || !data.current || !data.location) {
    return `LOCATION SELECTED: ${selectedLocationName || 'Unknown'}\nSTATUS: Live weather context for ${selectedLocationName || 'the selected location'} is currently unavailable. State clearly that live weather data is unavailable.`;
  }

  const current = data.current;
  const location = data.location;
  const weatherDetails = getWeatherDetails(current.weatherCode, current.isDay);

  const formatTemp = (val: number) => formatTemperature(val, unit);
  const nowStr = new Date().toLocaleString([], {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  let summary = `TIMESTAMP: ${nowStr}\n`;
  summary += `ACTIVE TEMPERATURE UNIT: ${unit === 'celsius' ? 'Celsius (°C)' : 'Fahrenheit (°F)'}\n`;
  summary += `📍 LOCATION: ${location.name}${location.admin1 ? `, ${location.admin1}` : ''}${location.country ? `, ${location.country}` : ''} (Lat: ${location.latitude.toFixed(2)}, Lon: ${location.longitude.toFixed(2)})\n`;
  summary += `🌤 CURRENT CONDITION: ${weatherDetails.label} (${weatherDetails.description})\n`;
  summary += `🌡 CURRENT TEMP: ${formatTemp(current.temperature)} (Feels like ${formatTemp(current.feelsLike)})\n`;
  summary += `💧 HUMIDITY: ${current.humidity}%\n`;
  summary += `💨 WIND: ${current.windSpeed} km/h (Direction: ${current.windDirection}°)\n`;
  summary += `☀️ UV INDEX: ${current.uvIndex} / 11\n`;
  summary += `☁️ CLOUD COVER: ${current.cloudCover}%\n`;
  summary += `👁 VISIBILITY: ${(current.visibility / 1000).toFixed(1)} km\n`;
  summary += `🧭 PRESSURE: ${current.pressure} hPa\n`;

  // Daily Forecast Breakdown
  if (data.daily && data.daily.length > 0) {
    summary += `\n📊 DAILY FORECAST BREAKDOWN:\n`;
    const relativeLabels = ['Today (Aaj)', 'Tomorrow (Kal)', 'Day After Tomorrow (Parso)', 'In 3 Days', 'In 4 Days', 'In 5 Days', 'In 6 Days'];
    data.daily.slice(0, 6).forEach((dayItem, idx) => {
      const relLabel = relativeLabels[idx] || `Day ${idx + 1}`;
      const dayName = new Date(dayItem.date).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
      const dayCond = getWeatherDetails(dayItem.weatherCode, true).label;
      const sunriseTime = dayItem.sunrise ? new Date(dayItem.sunrise).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
      const sunsetTime = dayItem.sunset ? new Date(dayItem.sunset).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
      summary += `- [${relLabel} - ${dayName} (${dayItem.date})]: Condition: ${dayCond}, High: ${formatTemp(dayItem.tempMax)}, Low: ${formatTemp(dayItem.tempMin)}, Rain Chance: ${dayItem.rainProbability}%, Max UV: ${dayItem.uvIndexMax}${sunriseTime ? `, Sunrise: ${sunriseTime}, Sunset: ${sunsetTime}` : ''}\n`;
    });
  }

  // Hourly Forecast (Next 8 hours)
  if (data.hourly && data.hourly.length > 0) {
    summary += `\n⏱ UPCOMING HOURLY FORECAST:\n`;
    const upcoming = data.hourly.slice(0, 8);
    upcoming.forEach((h) => {
      const timeStr = new Date(h.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const hCond = getWeatherDetails(h.weatherCode, h.isDay).label;
      summary += `- ${timeStr}: ${hCond}, ${formatTemp(h.temperature)} | Rain: ${h.rainProbability}% | Wind: ${h.windSpeed} km/h\n`;
    });
  }

  if (data.timezone) {
    summary += `\n🌐 TIMEZONE: ${data.timezone}\n`;
  }

  return summary;
}


