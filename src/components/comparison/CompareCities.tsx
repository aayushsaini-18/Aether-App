import React, { useState, useEffect } from 'react';
import { Columns3, Plus, X, Loader2, Search, MapPin } from 'lucide-react';
import { LocationItem, WeatherData } from '../../types/weather';
import { useWeatherContext } from '../../context/WeatherContext';
import { fetchWeatherData } from '../../services/weatherService';
import { searchCities } from '../../services/geocodingService';
import { formatTemperature } from '../../utils/formatTemperature';
import { getWeatherDetails } from '../../utils/weatherCodes';

export const CompareCities: React.FC = () => {
  const { unit, selectedLocation, favorites } = useWeatherContext();

  const [compareLocations, setCompareLocations] = useState<LocationItem[]>([]);
  const [comparedData, setComparedData] = useState<Record<number, WeatherData>>({});
  const [loadingIds, setLoadingIds] = useState<Record<number, boolean>>({});

  // Search interface state
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<LocationItem[]>([]);
  const [isGeocoding, setIsGeocoding] = useState<boolean>(false);

  // Initialize with selected location and a default favorite if available
  useEffect(() => {
    if (compareLocations.length === 0) {
      const initialList: LocationItem[] = [selectedLocation];
      if (favorites.length > 0) {
        const otherFav = favorites.find((f) => f.id !== selectedLocation.id);
        if (otherFav) initialList.push(otherFav);
      }
      setCompareLocations(initialList);
    }
  }, [selectedLocation, favorites]);

  // Keep current location synced in comparison list if it changes
  useEffect(() => {
    if (compareLocations.length > 0) {
      setCompareLocations((prev) => {
        if (!prev.some((c) => c.id === selectedLocation.id)) {
          return [selectedLocation, ...prev.slice(1)];
        }
        return prev;
      });
    }
  }, [selectedLocation]);

  // Fetch weather data for each location in compareLocations
  useEffect(() => {
    compareLocations.forEach((loc) => {
      if (!comparedData[loc.id] && !loadingIds[loc.id]) {
        setLoadingIds((prev) => ({ ...prev, [loc.id]: true }));
        fetchWeatherData(loc)
          .then((data) => {
            setComparedData((prev) => ({ ...prev, [loc.id]: data }));
          })
          .catch((err) => {
            console.error('Error fetching compared weather:', err);
          })
          .finally(() => {
            setLoadingIds((prev) => ({ ...prev, [loc.id]: false }));
          });
      }
    });
  }, [compareLocations]);

  // Handle live search input
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(() => {
      setIsGeocoding(true);
      searchCities(searchQuery)
        .then((res) => setSearchResults(res))
        .catch((err) => console.error('Compare city search error:', err))
        .finally(() => setIsGeocoding(false));
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const addCityToCompare = (loc: LocationItem) => {
    if (compareLocations.length >= 3) return;
    if (compareLocations.some((c) => c.id === loc.id)) return;
    setCompareLocations((prev) => [...prev, loc]);
    setIsSearching(false);
    setSearchQuery('');
    setSearchResults([]);
  };

  const removeCityFromCompare = (id: number) => {
    setCompareLocations((prev) => prev.filter((c) => c.id !== id));
  };

  const unusedFavorites = favorites.filter(
    (f) => !compareLocations.some((c) => c.id === f.id)
  );

  return (
    <div id="compare-cities-section" className="glass p-5 sm:p-6 my-6 space-y-4 relative shadow-md">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-white/10">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400">
            <Columns3 className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-800 dark:text-white/70">
            Compare Cities
          </h3>
        </div>

        {/* Header Action: Add City Button */}
        {compareLocations.length < 3 && !isSearching && (
          <button
            onClick={() => setIsSearching(true)}
            className="text-xs font-bold px-3 py-1.5 rounded-full bg-sky-600 text-white hover:bg-sky-500 transition-colors shadow-sm flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add City to Compare</span>
          </button>
        )}
      </div>

      {/* Search Modal/Dropdown Bar */}
      {isSearching && (
        <div className="p-3.5 rounded-2xl glass-subcard shadow-lg space-y-2 animate-fadeIn border-sky-300 dark:border-sky-500/30">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search city to add (e.g., Delhi, London, Tokyo, Mumbai)..."
              className="w-full text-xs font-semibold bg-transparent border-none outline-none text-slate-900 dark:text-white placeholder:text-slate-400"
              autoFocus
            />
            {isGeocoding && <Loader2 className="w-4 h-4 animate-spin text-sky-500 shrink-0" />}
            <button
              onClick={() => {
                setIsSearching(false);
                setSearchQuery('');
                setSearchResults([]);
              }}
              className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Add from Saved Favorites */}
          {unusedFavorites.length > 0 && searchQuery.length < 2 && (
            <div className="pt-2 border-t border-slate-200/80 dark:border-white/5 flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">Saved Cities:</span>
              {unusedFavorites.map((fav) => (
                <button
                  key={fav.id}
                  onClick={() => addCityToCompare(fav)}
                  className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-sky-500/10 text-sky-900 hover:bg-sky-500/20 dark:bg-white/5 dark:text-white/80 dark:hover:bg-sky-500/20 transition-colors cursor-pointer border border-sky-200/60 dark:border-white/5"
                >
                  + {fav.name}
                </button>
              ))}
            </div>
          )}

          {/* Search Results Dropdown */}
          {searchResults.length > 0 && (
            <div className="pt-2 divide-y divide-slate-200/60 dark:divide-white/5 max-h-48 overflow-y-auto">
              {searchResults.map((result) => (
                <button
                  key={result.id}
                  onClick={() => addCityToCompare(result)}
                  className="w-full text-left py-2 px-2 hover:bg-sky-50 dark:hover:bg-white/5 rounded-lg flex items-center justify-between transition-colors cursor-pointer text-xs"
                >
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white">{result.name}</span>
                      <span className="text-slate-500 dark:text-white/50 text-[10px] ml-1.5">
                        {result.admin1 ? `${result.admin1}, ` : ''}{result.country}
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-sky-700 dark:text-sky-400 bg-sky-500/15 px-2 py-0.5 rounded-full">
                    + Compare
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Comparison Table Grid */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[500px]">
          <thead>
            <tr className="border-b border-slate-200/80 dark:border-white/10">
              <th className="py-3 px-3 text-[11px] font-bold uppercase tracking-wider text-white/50 w-1/4">
                Weather Metric
              </th>
              {compareLocations.map((loc) => (
                <th key={loc.id} className="py-3 px-3 text-center w-1/4">
                  <div className="flex items-center justify-center gap-1.5 font-bold text-sm text-white">
                    <span>{loc.name}</span>
                    {compareLocations.length > 1 && (
                      <button
                        onClick={() => removeCityFromCompare(loc.id)}
                        className="p-1 rounded-full hover:bg-white/10 text-white/40 cursor-pointer"
                        title="Remove city"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="text-[10px] text-white/50 font-medium">
                    {loc.admin1 ? `${loc.admin1}, ` : ''}{loc.country_code || loc.country}
                  </div>
                </th>
              ))}

              {/* Add City Card Slot if fewer than 3 cities */}
              {compareLocations.length < 3 && (
                <th className="py-3 px-3 text-center w-1/4">
                  <button
                    onClick={() => setIsSearching(true)}
                    className="w-full py-2 px-3 rounded-xl border border-dashed border-sky-300 dark:border-sky-500/30 text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-500/10 transition-colors flex flex-col items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    <span className="text-[11px] font-bold">Add City to Compare</span>
                  </button>
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70 dark:divide-white/5 text-xs font-semibold">
            {/* Condition */}
            <tr>
              <td className="py-3 px-3 text-slate-700 dark:text-white/70">Condition</td>
              {compareLocations.map((loc) => {
                const data = comparedData[loc.id];
                if (loadingIds[loc.id] || !data) {
                  return (
                    <td key={loc.id} className="py-3 px-3 text-center">
                      <Loader2 className="w-4 h-4 animate-spin mx-auto text-sky-500" />
                    </td>
                  );
                }
                const details = getWeatherDetails(data.current.weatherCode, data.current.isDay);
                const Icon = details.icon;
                return (
                  <td key={loc.id} className="py-3 px-3 text-center text-slate-900 dark:text-white">
                    <div className="flex items-center justify-center gap-1.5">
                      <Icon className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                      <span>{details.label}</span>
                    </div>
                  </td>
                );
              })}
              {compareLocations.length < 3 && <td className="py-3 px-3 text-center text-slate-400">-</td>}
            </tr>

            {/* Temperature */}
            <tr>
              <td className="py-3 px-3 text-slate-700 dark:text-white/70">Temperature</td>
              {compareLocations.map((loc) => {
                const data = comparedData[loc.id];
                if (!data) return <td key={loc.id} className="py-3 px-3 text-center">-</td>;
                return (
                  <td key={loc.id} className="py-3 px-3 text-center font-bold text-sm text-slate-900 dark:text-white">
                    {formatTemperature(data.current.temperature, unit)}
                  </td>
                );
              })}
              {compareLocations.length < 3 && <td className="py-3 px-3 text-center text-slate-400">-</td>}
            </tr>

            {/* Feels Like */}
            <tr>
              <td className="py-3 px-3 text-slate-700 dark:text-white/70">Feels Like</td>
              {compareLocations.map((loc) => {
                const data = comparedData[loc.id];
                if (!data) return <td key={loc.id} className="py-3 px-3 text-center">-</td>;
                return (
                  <td key={loc.id} className="py-3 px-3 text-center text-slate-800 dark:text-white/90">
                    {formatTemperature(data.current.feelsLike, unit)}
                  </td>
                );
              })}
              {compareLocations.length < 3 && <td className="py-3 px-3 text-center text-slate-400">-</td>}
            </tr>

            {/* Humidity */}
            <tr>
              <td className="py-3 px-3 text-slate-700 dark:text-white/70">Humidity</td>
              {compareLocations.map((loc) => {
                const data = comparedData[loc.id];
                if (!data) return <td key={loc.id} className="py-3 px-3 text-center">-</td>;
                return (
                  <td key={loc.id} className="py-3 px-3 text-center text-slate-800 dark:text-white/90">
                    {data.current.humidity}%
                  </td>
                );
              })}
              {compareLocations.length < 3 && <td className="py-3 px-3 text-center text-slate-400">-</td>}
            </tr>

            {/* Rain Probability */}
            <tr>
              <td className="py-3 px-3 text-slate-700 dark:text-white/70">Rain Probability</td>
              {compareLocations.map((loc) => {
                const data = comparedData[loc.id];
                if (!data) return <td key={loc.id} className="py-3 px-3 text-center">-</td>;
                const maxRain = data.daily[0]?.rainProbability || 0;
                return (
                  <td key={loc.id} className="py-3 px-3 text-center font-bold text-sky-600 dark:text-sky-400">
                    {maxRain}%
                  </td>
                );
              })}
              {compareLocations.length < 3 && <td className="py-3 px-3 text-center text-slate-400">-</td>}
            </tr>

            {/* Wind */}
            <tr>
              <td className="py-3 px-3 text-slate-700 dark:text-white/70">Wind Speed</td>
              {compareLocations.map((loc) => {
                const data = comparedData[loc.id];
                if (!data) return <td key={loc.id} className="py-3 px-3 text-center">-</td>;
                return (
                  <td key={loc.id} className="py-3 px-3 text-center text-slate-800 dark:text-white/90">
                    {Math.round(data.current.windSpeed)} km/h
                  </td>
                );
              })}
              {compareLocations.length < 3 && <td className="py-3 px-3 text-center text-slate-400">-</td>}
            </tr>

            {/* UV Index */}
            <tr>
              <td className="py-3 px-3 text-slate-700 dark:text-white/70">UV Index</td>
              {compareLocations.map((loc) => {
                const data = comparedData[loc.id];
                if (!data) return <td key={loc.id} className="py-3 px-3 text-center">-</td>;
                return (
                  <td key={loc.id} className="py-3 px-3 text-center text-slate-800 dark:text-white/90">
                    {data.current.uvIndex}
                  </td>
                );
              })}
              {compareLocations.length < 3 && <td className="py-3 px-3 text-center text-slate-400">-</td>}
            </tr>

            {/* Pressure */}
            <tr>
              <td className="py-3 px-3 text-slate-700 dark:text-white/70">Pressure</td>
              {compareLocations.map((loc) => {
                const data = comparedData[loc.id];
                if (!data) return <td key={loc.id} className="py-3 px-3 text-center">-</td>;
                return (
                  <td key={loc.id} className="py-3 px-3 text-center text-slate-800 dark:text-white/90">
                    {Math.round(data.current.pressure)} hPa
                  </td>
                );
              })}
              {compareLocations.length < 3 && <td className="py-3 px-3 text-center text-slate-400">-</td>}
            </tr>

            {/* Visibility */}
            <tr>
              <td className="py-3 px-3 text-slate-700 dark:text-white/70">Visibility</td>
              {compareLocations.map((loc) => {
                const data = comparedData[loc.id];
                if (!data) return <td key={loc.id} className="py-3 px-3 text-center">-</td>;
                return (
                  <td key={loc.id} className="py-3 px-3 text-center text-slate-800 dark:text-white/90">
                    {(data.current.visibility / 1000).toFixed(1)} km
                  </td>
                );
              })}
              {compareLocations.length < 3 && <td className="py-3 px-3 text-center text-slate-400">-</td>}
            </tr>
          </tbody>
        </table>
      </div>

      {compareLocations.length === 1 && (
        <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/20 text-center text-xs font-semibold text-sky-800 dark:text-sky-300">
          💡 Add another city to compare weather conditions side-by-side.
        </div>
      )}
    </div>
  );
};
