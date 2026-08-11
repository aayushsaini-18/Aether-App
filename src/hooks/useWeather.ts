import { useState, useCallback, useEffect, useRef } from 'react';
import { LocationItem, WeatherData } from '../types/weather';
import { fetchWeatherData, getCachedWeatherData } from '../services/weatherService';

export function useWeather(selectedLocation: LocationItem) {
  const [data, setData] = useState<WeatherData | null>(() => getCachedWeatherData(selectedLocation));
  const [loading, setLoading] = useState<boolean>(() => !getCachedWeatherData(selectedLocation));
  const [error, setError] = useState<string | null>(null);
  const [lastFetched, setLastFetched] = useState<number>(0);
  const isInitialMount = useRef(true);

  const loadWeather = useCallback(async (location: LocationItem, silent = false) => {
    if (!location) return;

    // Check if cached data exists
    const cached = getCachedWeatherData(location);

    if (cached) {
      setData(cached);
      setLoading(false);
    } else if (!silent) {
      setLoading(true);
    }

    setError(null);
    try {
      const weatherResult = await fetchWeatherData(location);
      setData(weatherResult);
      setLastFetched(Date.now());
    } catch (err: any) {
      // If we already have data, don't clear it on background refresh error
      if (!cached) {
        setError(err?.message || 'Failed to fetch weather data.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch weather whenever selected location changes
  useEffect(() => {
    if (!selectedLocation) return;

    // Synchronously check cache on location change
    const cached = getCachedWeatherData(selectedLocation);
    if (cached) {
      setData(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }

    loadWeather(selectedLocation, !!cached);
  }, [selectedLocation, loadWeather]);

  // Periodic weather auto-refresh every 10 minutes
  useEffect(() => {
    const TEN_MINUTES_MS = 10 * 60 * 1000;

    const interval = setInterval(() => {
      if (selectedLocation) {
        loadWeather(selectedLocation, true);
      }
    }, TEN_MINUTES_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastFetched > TEN_MINUTES_MS) {
        if (selectedLocation) {
          loadWeather(selectedLocation, true);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [selectedLocation, lastFetched, loadWeather]);

  return {
    data,
    loading,
    error,
    loadWeather: () => selectedLocation && loadWeather(selectedLocation, false),
  };
}

