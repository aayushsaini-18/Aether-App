import React from 'react';
import { motion } from 'motion/react';
import { Star, Trash2, MapPin } from 'lucide-react';
import { useWeatherContext } from '../../context/WeatherContext';
import { WeatherData } from '../../types/weather';
import { SearchBar } from '../search/SearchBar';
import { LocationGeography } from './LocationGeography';
import { CompareCities } from '../comparison/CompareCities';

interface LocationsDashboardProps {
  data?: WeatherData | null;
}

const panelMotion = (delay: number) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.44, ease: [0.16, 1, 0.3, 1] as const, delay },
});

export const LocationsDashboard: React.FC<LocationsDashboardProps> = ({ data }) => {
  const {
    selectedLocation,
    setSelectedLocation,
    setActiveMode,
    favorites,
    addFavorite,
    removeFavorite,
    isFavorite,
  } = useWeatherContext();

  const currentFavorited = isFavorite(selectedLocation.id);

  return (
    <div
      id="locations-dashboard-container"
      className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-8 py-6 grid grid-cols-1 lg:grid-cols-[1fr_1.6fr] gap-5 text-white"
    >
      {/* Left Pane: Search & Saved Locations Directory */}
      <motion.section
        {...panelMotion(0)}
        className="weather-glass p-5 sm:p-8 flex flex-col gap-7"
      >
        <div className="space-y-4">
          <span className="weather-mono-label block">Location Directory</span>
          <SearchBar variant="atmosphere" />
        </div>

        <div className="pb-5 border-b border-white/12 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="weather-mono-label block">Active Selection</span>
            <h2 className="font-display text-3xl font-semibold text-white weather-hero-text-shadow">
              {selectedLocation.name}
            </h2>
            <p className="text-xs text-white/65 mt-0.5">
              {[selectedLocation.admin1, selectedLocation.country].filter(Boolean).join(', ')}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                currentFavorited
                  ? removeFavorite(selectedLocation.id)
                  : addFavorite(selectedLocation)
              }
              className="px-3 py-2 bg-white/[0.07] hover:bg-white/[0.14] border border-white/18 hover:border-[#F2B866]/70 rounded-lg font-mono text-[10px] uppercase tracking-[0.1em] text-white flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <Star
                className={`w-3.5 h-3.5 ${
                  currentFavorited ? 'fill-[#F2B866] text-[#F2B866]' : 'text-white/60'
                }`}
              />
              <span>{currentFavorited ? 'Saved' : 'Save'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('weather')}
              className="px-3.5 py-2 bg-[#F2B866] hover:bg-[#F7CA86] text-[#071120] font-bold rounded-lg font-mono text-[10px] uppercase tracking-[0.12em] cursor-pointer transition-colors"
            >
              Open Forecast
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <span className="weather-mono-label block">Saved Cities ({favorites.length})</span>
          {favorites.length === 0 ? (
            <p className="text-xs text-white/55 italic py-4">
              No saved cities yet. Search above to bookmark locations.
            </p>
          ) : (
            <ul className="divide-y divide-white/10">
              {favorites.map((city, idx) => {
                const isSelected = city.id === selectedLocation.id;
                return (
                  <motion.li
                    key={city.id}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.25, delay: idx * 0.04 }}
                    className="py-3.5 px-2 -mx-2 rounded-xl flex items-center justify-between gap-3 hover:bg-white/[0.05] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedLocation(city)}
                      className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer group"
                    >
                      <MapPin
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected ? 'text-[#F2B866]' : 'text-white/40 group-hover:text-white'
                        }`}
                      />
                      <div className="min-w-0">
                        <div
                          className={`text-sm font-semibold truncate ${
                            isSelected
                              ? 'text-white underline decoration-[#F2B866] decoration-2 underline-offset-4'
                              : 'text-white/85 group-hover:text-white'
                          }`}
                        >
                          {city.name}
                        </div>
                        <div className="font-mono text-[10px] text-white/55 truncate">
                          {[city.admin1, city.country].filter(Boolean).join(', ')}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => removeFavorite(city.id)}
                      className="p-1.5 text-white/35 hover:text-rose-300 transition-colors cursor-pointer"
                      title={`Remove ${city.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </motion.li>
                );
              })}
            </ul>
          )}
        </div>
      </motion.section>

      {/* Right Pane: Full Geographic Dossier & City Comparison */}
      <motion.section
        {...panelMotion(0.1)}
        className="weather-glass p-5 sm:p-8 flex flex-col gap-10"
      >
        <LocationGeography
          location={selectedLocation}
          timezone={data?.timezone || selectedLocation.timezone}
          compact={false}
          variant="atmosphere"
        />

        <CompareCities />
      </motion.section>
    </div>
  );
};
