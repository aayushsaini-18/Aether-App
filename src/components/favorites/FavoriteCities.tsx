import React from 'react';
import { Bookmark, MapPin, X } from 'lucide-react';
import { useWeatherContext } from '../../context/WeatherContext';

export const FavoriteCities: React.FC = () => {
  const { favorites, selectedLocation, setSelectedLocation, removeFavorite } = useWeatherContext();

  if (!favorites || favorites.length === 0) {
    return null;
  }

  return (
    <div id="favorite-cities-strip" className="my-3">
      <div className="flex items-center gap-1.5 mb-2 px-1 text-white/50">
        <Bookmark className="w-3.5 h-3.5 text-sky-400" />
        <span className="text-[10px] font-bold uppercase tracking-widest">Saved Cities</span>
      </div>
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {favorites.map((city) => {
          const isSelected = selectedLocation.id === city.id;
          return (
            <div
              key={city.id}
              className={`group flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-all shrink-0 ${
                isSelected
                  ? 'bg-sky-500/20 border-sky-400/50 text-white shadow-sm font-bold'
                  : 'bg-white/[0.03] hover:bg-white/[0.08] border-white/10 text-white/70 shadow-none'
              }`}
            >
              <button
                onClick={() => setSelectedLocation(city)}
                className="flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <MapPin className={`w-3.5 h-3.5 ${isSelected ? 'text-sky-400' : 'text-white/40'}`} />
                <span>{city.name}</span>
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeFavorite(city.id);
                }}
                className="p-0.5 rounded-full hover:bg-white/20 text-white/30 hover:text-white transition-colors cursor-pointer"
                title={`Remove ${city.name}`}
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
