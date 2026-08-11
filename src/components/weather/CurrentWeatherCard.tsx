import React from 'react';
import { MapPin, Star, Calendar, Clock, ArrowUp, ArrowDown, Info } from 'lucide-react';
import { WeatherData } from '../../types/weather';
import { useWeatherContext } from '../../context/WeatherContext';
import { formatTemperature, convertTemperature } from '../../utils/formatTemperature';
import { getWeatherDetails } from '../../utils/weatherCodes';
import { formatDate } from '../../utils/formatDate';
import { formatTime } from '../../utils/formatTime';
import { getFeelsLikeExplanation } from '../../utils/feelsLikeExplanation';

interface CurrentWeatherCardProps {
  data: WeatherData;
}

export const CurrentWeatherCard: React.FC<CurrentWeatherCardProps> = ({ data }) => {
  const { unit, isFavorite, addFavorite, removeFavorite } = useWeatherContext();
  const { current, location, daily, timezone } = data;

  const weatherDetails = getWeatherDetails(current.weatherCode, current.isDay);
  const IconComponent = weatherDetails.icon;

  const todayMin = daily[0]?.tempMin ?? current.temperature - 3;
  const todayMax = daily[0]?.tempMax ?? current.temperature + 4;

  const favorited = isFavorite(location.id);
  const feelsLikeReason = getFeelsLikeExplanation(current);

  const toggleFavorite = () => {
    if (favorited) {
      removeFavorite(location.id);
    } else {
      addFavorite(location);
    }
  };

  return (
    <section id="hero-weather-centerpiece" className="glass p-4 sm:p-7 md:p-8 rounded-2xl sm:rounded-3xl border border-white/10 shadow-2xl backdrop-blur-2xl relative overflow-hidden z-10">
      {/* Subtle ambient light glow for depth */}
      <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-sky-500/10 blur-[100px] pointer-events-none" />

      <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-5 sm:gap-6 relative z-10">
        
        {/* Left: Location Header & Hero Temperature */}
        <div className="space-y-3 sm:space-y-4 max-w-2xl w-full md:w-auto">
          {/* Location & Favorite Toggle Bar */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-2 px-3 py-1.5 min-h-[36px] rounded-full backdrop-blur-md border transition-all bg-white/10 hover:bg-white/15 border-white/10 text-white shadow-none max-w-full">
              <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="text-xs sm:text-sm font-bold tracking-wide text-white truncate max-w-[150px] min-[360px]:max-w-[190px] sm:max-w-none">
                {location.name}
              </span>
              <span className="text-[11px] sm:text-xs text-white/50 truncate max-w-[90px] min-[360px]:max-w-[130px] sm:max-w-none">
                {[location.admin1, location.country_code || location.country].filter(Boolean).join(', ')}
              </span>
            </div>

            <button
              onClick={toggleFavorite}
              className="p-2 rounded-full min-w-[36px] min-h-[36px] flex items-center justify-center border transition-all cursor-pointer bg-white/5 hover:bg-white/15 border-white/10 text-white shadow-none shrink-0 active:scale-95"
              title={favorited ? 'Remove from saved locations' : 'Save location'}
            >
              <Star className={`w-4 h-4 ${favorited ? 'fill-amber-400 text-amber-500' : 'text-white/40'}`} />
            </button>
          </div>

          {/* Time & Date display */}
          <div className="flex items-center gap-2.5 sm:gap-4 text-xs font-semibold tracking-wider text-white/60 flex-wrap pt-0.5">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>{formatDate(current.time, timezone, { weekday: 'short', month: 'short', day: 'numeric' })}</span>
            </span>
            <span className="text-white/20">•</span>
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>{formatTime(current.time, timezone)}</span>
            </span>
          </div>

          {/* Hero Temperature Main Typography */}
          <div className="pt-2 sm:pt-3 flex items-baseline gap-1">
            <span className="text-[64px] min-[360px]:text-[72px] sm:text-[96px] lg:text-[110px] font-extralight leading-none tracking-tight text-white drop-shadow-2xl">
              {convertTemperature(current.temperature, unit)}
            </span>
            <span className="text-2xl sm:text-3xl lg:text-4xl font-light align-top text-white/80">
              °{unit === 'celsius' ? 'C' : 'F'}
            </span>
          </div>
        </div>

        {/* Right: Weather Condition Badge & High/Low Pills + Feels Like Explanation */}
        <div className="flex flex-col items-start md:items-end justify-between gap-3.5 sm:gap-4 w-full md:w-auto pt-1 md:pt-0">
          {/* Weather Icon & Condition Header */}
          <div className="flex items-center gap-3.5 sm:gap-4 p-3.5 sm:p-4 rounded-2xl sm:rounded-3xl border backdrop-blur-md bg-white/[0.04] border-white/10 text-white w-full md:w-auto">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-sky-500/15 flex items-center justify-center border border-sky-500/20 shrink-0 shadow-sm">
              <IconComponent className="w-7 h-7 sm:w-8 sm:h-8 text-amber-400 drop-shadow-sm" />
            </div>
            <div className="min-w-0">
              <div className="text-base sm:text-lg font-bold leading-snug text-white">
                {weatherDetails.label}
              </div>
              <div className="text-xs font-semibold text-white/60">
                Feels like {formatTemperature(current.feelsLike, unit)}
              </div>
            </div>
          </div>

          {/* Feels-like explanation pill */}
          <div className="flex items-start sm:items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl border bg-sky-950/30 border-sky-800/40 text-sky-200 text-xs font-semibold w-full md:w-auto leading-relaxed">
            <Info className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5 sm:mt-0" />
            <span className="break-words">{feelsLikeReason}</span>
          </div>

          {/* High & Low Temperature Strip */}
          <div className="flex items-center gap-2.5 text-xs font-semibold text-white/80 w-full md:w-auto">
            <div className="flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-full border bg-white/5 border-white/10 shadow-none flex-1 md:flex-initial justify-center items-center">
              <ArrowUp className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="whitespace-nowrap">High {formatTemperature(todayMax, unit)}</span>
            </div>
            <div className="flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-full border bg-white/5 border-white/10 shadow-none flex-1 md:flex-initial justify-center items-center">
              <ArrowDown className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="whitespace-nowrap">Low {formatTemperature(todayMin, unit)}</span>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
};
