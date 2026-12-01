import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { LocationItem, TemperatureUnit } from '../types/weather';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { reverseGeocodeLocation } from '../services/geocodingService';

export const DEFAULT_LOCATION: LocationItem = {
  id: 1273294,
  name: 'New Delhi',
  latitude: 28.6139,
  longitude: 77.2090,
  country: 'India',
  country_code: 'IN',
  admin1: 'Delhi',
  timezone: 'Asia/Kolkata',
};

export type AppMode = 'weather' | 'clock' | 'locations';

export interface UserCoordinates {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

interface WeatherContextType {
  activeMode: AppMode;
  setActiveMode: (mode: AppMode) => void;
  unit: TemperatureUnit;
  setUnit: (unit: TemperatureUnit) => void;
  toggleUnit: () => void;
  selectedLocation: LocationItem;
  setSelectedLocation: (loc: LocationItem) => void;
  selectLocation: (loc: LocationItem, mode?: 'current' | 'search') => void;
  locationMode: 'current' | 'search';
  userCoordinates: UserCoordinates | null;
  setUserCoordinates: (coords: UserCoordinates | null) => void;
  isLocating: boolean;
  locationError: string | null;
  requestCurrentLocation: () => Promise<void>;
  clearLocationError: () => void;
  favorites: LocationItem[];
  addFavorite: (loc: LocationItem) => void;
  removeFavorite: (id: number) => void;
  isFavorite: (id: number) => boolean;
  recentSearches: LocationItem[];
  addRecentSearch: (loc: LocationItem) => void;
  clearRecentSearches: () => void;
}

const WeatherContext = createContext<WeatherContextType | undefined>(undefined);

export const WeatherProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [activeMode, setActiveMode] = useState<AppMode>('weather');
  const [unit, setUnit] = useLocalStorage<TemperatureUnit>('aether_unit', 'celsius');

  const [savedLocation, setSavedLocation] = useLocalStorage<LocationItem | null>('aether_selected_location', null);
  const [locationMode, setLocationMode] = useLocalStorage<'current' | 'search'>('aether_location_mode', 'current');
  const [userCoordinates, setUserCoordinates] = useLocalStorage<UserCoordinates | null>('aether_user_coords', null);

  const [selectedLocation, setSelectedLocationState] = useState<LocationItem>(savedLocation || DEFAULT_LOCATION);
  const [isLocating, setIsLocating] = useState<boolean>(!savedLocation);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [favorites, setFavorites] = useLocalStorage<LocationItem[]>('aether_favorites', [DEFAULT_LOCATION]);
  const [recentSearches, setRecentSearches] = useLocalStorage<LocationItem[]>('aether_recents', [DEFAULT_LOCATION]);

  // Apply warm ivory editorial theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark');
    root.classList.add('light');
    root.setAttribute('data-theme', 'light');
  }, []);

  const toggleUnit = () => {
    setUnit(unit === 'celsius' ? 'fahrenheit' : 'celsius');
  };

  const selectLocation = useCallback((loc: LocationItem, mode: 'current' | 'search' = 'search') => {
    setSelectedLocationState(loc);
    setSavedLocation(loc);
    setLocationMode(mode);
    setLocationError(null);
  }, [setSavedLocation, setLocationMode]);

  const setSelectedLocation = useCallback((loc: LocationItem) => {
    selectLocation(loc, 'search');
  }, [selectLocation]);

  // Get current browser location via Geolocation API
  const requestCurrentLocation = useCallback(async () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser. Please search for a city.');
      setIsLocating(false);
      return;
    }

    setIsLocating(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude, accuracy } = position.coords;
          setUserCoordinates({ latitude, longitude, accuracy });
          const loc = await reverseGeocodeLocation(latitude, longitude);
          selectLocation(loc, 'current');
        } catch (err) {
          console.error('Error processing current location:', err);
          setLocationError('Unable to resolve city name for your GPS location.');
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        let msg = 'Location access is unavailable. Search for a city to get weather.';
        if (err.code === err.PERMISSION_DENIED) {
          msg = 'Location permission denied. Search for a city to get weather.';
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          msg = 'GPS location is currently unavailable.';
        } else if (err.code === err.TIMEOUT) {
          msg = 'Location request timed out.';
        }
        setLocationError(msg);
        setIsLocating(false);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  }, [selectLocation, setUserCoordinates]);

  // Initial location setup flow: Auto-locate on first load if no saved location
  useEffect(() => {
    if (!savedLocation) {
      requestCurrentLocation();
    }
  }, [savedLocation, requestCurrentLocation]);

  const clearLocationError = () => {
    setLocationError(null);
  };

  const addFavorite = (loc: LocationItem) => {
    setFavorites((prev) => {
      if (prev.some((f) => f.id === loc.id)) return prev;
      return [loc, ...prev];
    });
  };

  const removeFavorite = (id: number) => {
    setFavorites((prev) => prev.filter((f) => f.id !== id));
  };

  const isFavorite = (id: number) => {
    return favorites.some((f) => f.id === id);
  };

  const addRecentSearch = (loc: LocationItem) => {
    setRecentSearches((prev) => {
      const filtered = prev.filter((r) => r.id !== loc.id);
      return [loc, ...filtered].slice(0, 5);
    });
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
  };

  return (
    <WeatherContext.Provider
      value={{
        activeMode,
        setActiveMode,
        unit,
        setUnit,
        toggleUnit,
        selectedLocation,
        setSelectedLocation,
        selectLocation,
        locationMode,
        userCoordinates,
        setUserCoordinates,
        isLocating,
        locationError,
        requestCurrentLocation,
        clearLocationError,
        favorites,
        addFavorite,
        removeFavorite,
        isFavorite,
        recentSearches,
        addRecentSearch,
        clearRecentSearches,
      }}
    >
      {children}
    </WeatherContext.Provider>
  );
};

export function useWeatherContext() {
  const context = useContext(WeatherContext);
  if (!context) {
    throw new Error('useWeatherContext must be used within a WeatherProvider');
  }
  return context;
}
