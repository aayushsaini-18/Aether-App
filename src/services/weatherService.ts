import { LocationItem, WeatherData } from '../types/weather';
import { calculateMoonData } from '../utils/astronomyEngine';

const weatherCache = new Map<string, { data: WeatherData; timestamp: number }>();
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes cache TTL

export function getCachedWeatherData(location: LocationItem): WeatherData | null {
  if (!location) return null;
  const key = `aether_wx_${location.latitude.toFixed(2)}_${location.longitude.toFixed(2)}`;

  // 1. Memory cache check
  const inMem = weatherCache.get(key);
  if (inMem && Date.now() - inMem.timestamp < CACHE_TTL_MS) {
    return inMem.data;
  }

  // 2. SessionStorage cache check
  try {
    const raw = sessionStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.data && parsed.timestamp && Date.now() - parsed.timestamp < CACHE_TTL_MS) {
        weatherCache.set(key, parsed);
        return parsed.data;
      }
    }
  } catch (e) {
    // Ignore storage errors
  }

  return null;
}

export function setCachedWeatherData(location: LocationItem, data: WeatherData): void {
  if (!location || !data) return;
  const key = `aether_wx_${location.latitude.toFixed(2)}_${location.longitude.toFixed(2)}`;
  const entry = { data, timestamp: Date.now() };
  weatherCache.set(key, entry);
  try {
    sessionStorage.setItem(key, JSON.stringify(entry));
  } catch (e) {
    // Ignore storage quota errors
  }
}

/**
 * Weather service for Open-Meteo Weather Forecast API
 * Endpoint: https://api.open-meteo.com/v1/forecast
 */
export async function fetchWeatherData(
  location: LocationItem
): Promise<WeatherData> {
  const { latitude, longitude } = location;

  const params = new URLSearchParams({
    latitude: latitude.toString(),
    longitude: longitude.toString(),
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,rain,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m',
    hourly: 'temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,is_day,uv_index',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,moonrise,moonset,precipitation_probability_max,uv_index_max',
    timezone: location.timezone || 'auto',
  });

  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;

  try {
    let response: Response | null = null;
    let lastError: any = null;

    // Retry up to 3 times for network resilience
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout
        response = await fetch(url, { signal: controller.signal });
        clearTimeout(timeoutId);
        if (response.ok) break;
      } catch (err) {
        lastError = err;
        if (attempt < 2) {
          await new Promise((resolve) => setTimeout(resolve, 600));
        }
      }
    }

    if (!response || !response.ok) {
      if (lastError?.name === 'AbortError') {
        throw new Error('Weather request timed out. Please check your connection and try again.');
      }
      if (lastError && !response) {
        throw new Error('Unable to connect to weather service. Please check your network connection.');
      }
      throw new Error(`Weather API failed with status ${response?.status || 'unknown'}`);
    }

    const data = await response.json();

    const currentMoonrise = data.daily?.moonrise?.[0] ?? null;
    const currentMoonset = data.daily?.moonset?.[0] ?? null;

    const currentMoon = calculateMoonData(
      data.current.time || new Date(),
      latitude,
      longitude,
      data.timezone,
      currentMoonrise,
      currentMoonset
    );

    // Normalizing raw API response into our internal WeatherData contract
    const weatherData: WeatherData = {
      location,
      current: {
        temperature: data.current.temperature_2m,
        feelsLike: data.current.apparent_temperature,
        humidity: data.current.relative_humidity_2m,
        windSpeed: data.current.wind_speed_10m,
        windDirection: data.current.wind_direction_10m,
        weatherCode: data.current.weather_code,
        isDay: data.current.is_day === 1,
        uvIndex: data.daily?.uv_index_max?.[0] ?? (data.hourly?.uv_index?.[0] || 3),
        visibility: 10000, // Open-Meteo default estimate if not provided
        pressure: Math.round(data.current.pressure_msl || data.current.surface_pressure || 1013),
        cloudCover: data.current.cloud_cover || 0,
        rain: data.current.rain || 0,
        time: data.current.time,
        moonrise: currentMoonrise || currentMoon.moonriseIso,
        moonset: currentMoonset || currentMoon.moonsetIso,
        moonPhase: currentMoon.phaseFraction,
        moonIllumination: currentMoon.illuminationPercent,
        moonPhaseName: currentMoon.phaseName,
        isMoonUp: currentMoon.isMoonUp,
      },
      hourly: (data.hourly?.time || []).slice(0, 24).map((time: string, idx: number) => ({
        time,
        temperature: data.hourly.temperature_2m[idx],
        weatherCode: data.hourly.weather_code[idx],
        rainProbability: data.hourly.precipitation_probability[idx] || 0,
        precipitation: data.hourly.precipitation?.[idx] || 0,
        windSpeed: data.hourly.wind_speed_10m[idx],
        isDay: data.hourly.is_day[idx] === 1,
        uvIndex: data.hourly.uv_index?.[idx] || 0,
      })),
      daily: (data.daily?.time || []).map((date: string, idx: number) => {
        const dMoonrise = data.daily?.moonrise?.[idx] ?? null;
        const dMoonset = data.daily?.moonset?.[idx] ?? null;
        const dMoon = calculateMoonData(date, latitude, longitude, data.timezone, dMoonrise, dMoonset);
        return {
          date,
          weatherCode: data.daily.weather_code[idx],
          tempMax: data.daily.temperature_2m_max[idx],
          tempMin: data.daily.temperature_2m_min[idx],
          rainProbability: data.daily.precipitation_probability_max[idx] || 0,
          uvIndexMax: data.daily.uv_index_max[idx] || 0,
          sunrise: data.daily.sunrise[idx],
          sunset: data.daily.sunset[idx],
          moonrise: dMoonrise || dMoon.moonriseIso,
          moonset: dMoonset || dMoon.moonsetIso,
          moonPhase: dMoon.phaseFraction,
          moonIllumination: dMoon.illuminationPercent,
          moonPhaseName: dMoon.phaseName,
        };
      }),
      timezone: data.timezone,
      timezoneAbbreviation: data.timezone_abbreviation,
    };

    setCachedWeatherData(location, weatherData);
    return weatherData;
  } catch (error) {
    console.error('Error fetching weather data:', error);
    throw error;
  }
}

