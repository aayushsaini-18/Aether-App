import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, X, Loader2, Search, MapPin } from 'lucide-react';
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

  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<LocationItem[]>([]);
  const [isGeocoding, setIsGeocoding] = useState<boolean>(false);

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
    <section id="compare-cities-section" className="space-y-4">
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/12">
        <span className="weather-mono-label mb-0">Comparative Matrix</span>
        {compareLocations.length < 3 && !isSearching && (
          <button
            type="button"
            onClick={() => setIsSearching(true)}
            className="font-mono text-[10px] uppercase tracking-[0.12em] px-3 py-1.5 bg-[#F2B866] hover:bg-[#F7CA86] text-[#071120] font-bold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Add City</span>
          </button>
        )}
      </div>

      <AnimatePresence>
        {isSearching && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="p-4 bg-white/[0.06] border border-white/14 rounded-xl space-y-3"
          >
            <div className="flex items-center gap-2 border-b border-white/20 focus-within:border-[#F2B866] pb-2 transition-colors">
              <Search className="w-4 h-4 text-[#F2B866] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search city to compare..."
                className="w-full text-sm bg-transparent border-none outline-none text-white placeholder:text-white/40"
                autoFocus
              />
              {isGeocoding && <Loader2 className="w-4 h-4 animate-spin text-[#F2B866] shrink-0" />}
              <button
                type="button"
                onClick={() => {
                  setIsSearching(false);
                  setSearchQuery('');
                  setSearchResults([]);
                }}
                className="p-1 text-white/50 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {unusedFavorites.length > 0 && searchQuery.length < 2 && (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/50">
                  Saved:
                </span>
                {unusedFavorites.map((fav) => (
                  <button
                    key={fav.id}
                    type="button"
                    onClick={() => addCityToCompare(fav)}
                    className="font-mono text-[11px] text-white/80 hover:text-[#F2B866] underline underline-offset-4 decoration-white/25 cursor-pointer"
                  >
                    + {fav.name}
                  </button>
                ))}
              </div>
            )}

            {searchResults.length > 0 && (
              <div className="divide-y divide-white/10 max-h-48 overflow-y-auto">
                {searchResults.map((result) => (
                  <button
                    key={result.id}
                    type="button"
                    onClick={() => addCityToCompare(result)}
                    className="w-full text-left py-2 px-2 rounded-lg hover:bg-white/[0.08] flex items-center justify-between transition-colors cursor-pointer text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#F2B866]" />
                      <span className="font-semibold text-white">{result.name}</span>
                      <span className="text-white/55">
                        {result.admin1 ? `${result.admin1}, ` : ''}
                        {result.country}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] uppercase text-[#F2B866]">+ Add</span>
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[480px]">
          <thead>
            <tr className="border-b border-white/14">
              <th className="py-3 px-2 font-mono text-[10px] uppercase tracking-[0.12em] text-white/55 w-1/4 font-normal">
                Metric
              </th>
              {compareLocations.map((loc) => (
                <th key={loc.id} className="py-3 px-2 text-center w-1/4">
                  <div className="flex items-center justify-center gap-1.5 font-display text-lg font-semibold text-white">
                    <span>{loc.name}</span>
                    {compareLocations.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeCityFromCompare(loc.id)}
                        className="p-0.5 text-white/40 hover:text-rose-300 cursor-pointer transition-colors"
                        title="Remove city"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="font-mono text-[10px] text-white/50 font-normal">
                    {loc.country_code || loc.country}
                  </div>
                </th>
              ))}
              {compareLocations.length < 3 && (
                <th className="py-3 px-2 text-center w-1/4">
                  <button
                    type="button"
                    onClick={() => setIsSearching(true)}
                    className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#F2B866] hover:text-white cursor-pointer transition-colors"
                  >
                    + Add City
                  </button>
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10 text-xs">
            <tr className="hover:bg-white/[0.03] transition-colors">
              <td className="py-3 px-2 text-white/65">Condition</td>
              {compareLocations.map((loc) => {
                const data = comparedData[loc.id];
                if (loadingIds[loc.id] || !data) {
                  return (
                    <td key={loc.id} className="py-3 px-2 text-center">
                      <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto text-[#F2B866]" />
                    </td>
                  );
                }
                const details = getWeatherDetails(data.current.weatherCode, data.current.isDay);
                const Icon = details.icon;
                return (
                  <td key={loc.id} className="py-3 px-2 text-center text-white">
                    <span className="inline-flex items-center gap-1.5">
                      <Icon className="w-3.5 h-3.5 text-[#F2B866]" />
                      <span>{details.label}</span>
                    </span>
                  </td>
                );
              })}
              {compareLocations.length < 3 && <td className="py-3 px-2 text-center text-white/25">—</td>}
            </tr>

            <tr className="hover:bg-white/[0.03] transition-colors">
              <td className="py-3 px-2 text-white/65">Temperature</td>
              {compareLocations.map((loc) => {
                const data = comparedData[loc.id];
                return (
                  <td key={loc.id} className="py-3 px-2 text-center font-mono font-bold text-white tabular-nums">
                    {data ? formatTemperature(data.current.temperature, unit) : '—'}
                  </td>
                );
              })}
              {compareLocations.length < 3 && <td className="py-3 px-2 text-center text-white/25">—</td>}
            </tr>

            <tr className="hover:bg-white/[0.03] transition-colors">
              <td className="py-3 px-2 text-white/65">Feels Like</td>
              {compareLocations.map((loc) => {
                const data = comparedData[loc.id];
                return (
                  <td key={loc.id} className="py-3 px-2 text-center font-mono text-white/85 tabular-nums">
                    {data ? formatTemperature(data.current.feelsLike, unit) : '—'}
                  </td>
                );
              })}
              {compareLocations.length < 3 && <td className="py-3 px-2 text-center text-white/25">—</td>}
            </tr>

            <tr className="hover:bg-white/[0.03] transition-colors">
              <td className="py-3 px-2 text-white/65">Humidity</td>
              {compareLocations.map((loc) => {
                const data = comparedData[loc.id];
                return (
                  <td key={loc.id} className="py-3 px-2 text-center font-mono text-white/85 tabular-nums">
                    {data ? `${data.current.humidity}%` : '—'}
                  </td>
                );
              })}
              {compareLocations.length < 3 && <td className="py-3 px-2 text-center text-white/25">—</td>}
            </tr>

            <tr className="hover:bg-white/[0.03] transition-colors">
              <td className="py-3 px-2 text-white/65">Wind</td>
              {compareLocations.map((loc) => {
                const data = comparedData[loc.id];
                return (
                  <td key={loc.id} className="py-3 px-2 text-center font-mono text-white/85 tabular-nums">
                    {data ? `${Math.round(data.current.windSpeed)} km/h` : '—'}
                  </td>
                );
              })}
              {compareLocations.length < 3 && <td className="py-3 px-2 text-center text-white/25">—</td>}
            </tr>

            <tr className="hover:bg-white/[0.03] transition-colors">
              <td className="py-3 px-2 text-white/65">UV Index</td>
              {compareLocations.map((loc) => {
                const data = comparedData[loc.id];
                return (
                  <td key={loc.id} className="py-3 px-2 text-center font-mono text-white/85 tabular-nums">
                    {data ? data.current.uvIndex : '—'}
                  </td>
                );
              })}
              {compareLocations.length < 3 && <td className="py-3 px-2 text-center text-white/25">—</td>}
            </tr>

            <tr className="hover:bg-white/[0.03] transition-colors">
              <td className="py-3 px-2 text-white/65">Pressure</td>
              {compareLocations.map((loc) => {
                const data = comparedData[loc.id];
                return (
                  <td key={loc.id} className="py-3 px-2 text-center font-mono text-white/85 tabular-nums">
                    {data ? `${Math.round(data.current.pressure)} hPa` : '—'}
                  </td>
                );
              })}
              {compareLocations.length < 3 && <td className="py-3 px-2 text-center text-white/25">—</td>}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
};
