import React from 'react';
import { X } from 'lucide-react';
import { useWeatherContext } from '../../context/WeatherContext';

export const FavoriteCities: React.FC = () => {
  const { favorites, selectedLocation, setSelectedLocation, removeFavorite } = useWeatherContext();

  if (!favorites || favorites.length === 0) {
    return null;
  }

  return (
    <div id="favorite-cities-strip" className="flex items-center gap-2 flex-wrap pt-1">
      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/60 shrink-0">
        Saved:
      </span>
      <div className="flex items-center flex-wrap gap-x-2 gap-y-1">
        {favorites.map((city, idx) => {
          const isSelected = selectedLocation.id === city.id;
          return (
            <React.Fragment key={city.id}>
              {idx > 0 && (
                <span aria-hidden="true" className="text-white/30 text-xs">
                  ·
                </span>
              )}
              <span className="inline-flex items-center gap-1 group">
                <button
                  type="button"
                  onClick={() => setSelectedLocation(city)}
                  className={`text-xs transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'font-semibold text-white underline decoration-[#F2B866] decoration-2 underline-offset-4'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  {city.name}
                </button>
                {favorites.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFavorite(city.id);
                    }}
                    className="opacity-45 hover:opacity-100 text-white/70 hover:text-white transition-opacity cursor-pointer"
                    title={`Remove ${city.name}`}
                    aria-label={`Remove ${city.name}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </span>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
