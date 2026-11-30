import React from 'react';
import { Star, ArrowUp, ArrowDown, Wind, Droplets } from 'lucide-react';
import { WeatherData } from '../../types/weather';
import { useWeatherContext } from '../../context/WeatherContext';
import { formatTemperature, convertTemperature } from '../../utils/formatTemperature';
import { getWeatherDetails } from '../../utils/weatherCodes';
import { formatDate } from '../../utils/formatDate';
import { formatTime } from '../../utils/formatTime';
import { getFeelsLikeExplanation } from '../../utils/feelsLikeExplanation';
import { getWindDirectionCompass } from '../../utils/weatherHelpers';

interface CurrentWeatherCardProps {
  data: WeatherData;
}

export const CurrentWeatherCard: React.FC<CurrentWeatherCardProps> = ({ data }) => {
  const { unit, isFavorite, addFavorite, removeFavorite } = useWeatherContext();
  const { current, location, timezone, daily } = data;

  const weatherDetails = getWeatherDetails(current.weatherCode, current.isDay);
  const IconComponent = weatherDetails.icon;

  const favorited = isFavorite(location.id);
  const feelsLikeReason = getFeelsLikeExplanation(current);
  const todayDaily = daily?.[0];
  const windCompass = getWindDirectionCompass(current.windDirection);

  const toggleFavorite = () => {
    if (favorited) {
      removeFavorite(location.id);
    } else {
      addFavorite(location);
    }
  };

  const regionLabel = [location.admin1, location.country].filter(Boolean).join(', ');
  const localTimeStr = formatTime(current.time, timezone);
  const localDateStr = formatDate(current.time, timezone, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  return (
    <section
      id="hero-weather-centerpiece"
      className="relative rounded-2xl px-5 sm:px-8 py-7 sm:py-10 overflow-hidden border border-white/15 bg-gradient-to-br from-[#071326]/58 via-[#08172E]/34 to-[#071326]/18 backdrop-blur-[10px]"
    >
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
        {/* Left: Location, Date/Time & Iconic Temperature */}
        <div className="space-y-5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-[#F2B866]">
              {current.isDay ? 'Daytime Observation' : 'Nighttime Observation'}
            </span>
            <span aria-hidden="true" className="text-white/30">
              ·
            </span>
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-white/80 tabular-nums">
              {localTimeStr} · {localDateStr}
            </span>
            <button
              type="button"
              onClick={toggleFavorite}
              className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-white/75 hover:text-[#F2B866] transition-colors cursor-pointer ml-auto sm:ml-2"
              title={favorited ? 'Remove from saved locations' : 'Save location'}
            >
              <Star
                className={`w-3.5 h-3.5 ${
                  favorited ? 'fill-[#F2B866] text-[#F2B866]' : 'text-white/55'
                }`}
              />
              <span>{favorited ? 'Saved' : 'Save'}</span>
            </button>
          </div>

          <div>
            <h1 className="font-display font-semibold text-5xl sm:text-6xl lg:text-[4.25rem] leading-[0.95] text-white weather-hero-text-shadow text-balance">
              {location.name}
            </h1>
            {regionLabel && (
              <p className="text-sm text-white/75 mt-2 tracking-wide">{regionLabel}</p>
            )}
          </div>

          {/* Primary Temperature + Condition Anchor */}
          <div className="flex flex-wrap items-center gap-6 sm:gap-8 pt-1">
            <div className="font-display font-light text-[5.4rem] sm:text-[7.2rem] lg:text-[8.25rem] leading-[0.88] tracking-[-0.04em] text-white weather-hero-text-shadow flex items-start tabular-nums">
              <span>{convertTemperature(current.temperature, unit)}</span>
              <span className="text-[2rem] sm:text-[2.6rem] mt-2 ml-1 text-white/65 font-normal">
                °{unit === 'celsius' ? 'C' : 'F'}
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-[#F2B866] shrink-0">
                  <IconComponent className="w-7 h-7 stroke-[1.6]" />
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-medium text-white leading-tight weather-hero-text-shadow">
                    {weatherDetails.label}
                  </p>
                  <p className="text-sm text-white/75 tabular-nums mt-0.5">
                    Feels like {formatTemperature(current.feelsLike, unit)}
                  </p>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-white/75 leading-relaxed max-w-md">
                {feelsLikeReason}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Clean Live Atmospheric Telemetry Summary */}
        <div className="flex flex-wrap lg:flex-col items-start lg:items-end justify-between gap-4 pt-4 lg:pt-0 border-t lg:border-t-0 border-white/12 shrink-0">
          {todayDaily && (
            <div className="flex items-center gap-5 font-mono text-sm text-white tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <ArrowUp className="w-3.5 h-3.5 text-[#F2B866]" />
                <span className="text-white/65 text-xs uppercase">H</span>
                <span className="font-bold">{formatTemperature(todayDaily.tempMax, unit, true)}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ArrowDown className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span className="text-white/65 text-xs uppercase">L</span>
                <span className="font-bold">{formatTemperature(todayDaily.tempMin, unit, true)}</span>
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-xs text-white/80 tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <Wind className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>
                {Math.round(current.windSpeed)} km/h {windCompass}
              </span>
            </span>
            <span aria-hidden="true" className="text-white/30">
              ·
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Droplets className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>Humidity {current.humidity}%</span>
            </span>
            {typeof current.cloudCover === 'number' && (
              <>
                <span aria-hidden="true" className="text-white/30">
                  ·
                </span>
                <span>Clouds {Math.round(current.cloudCover)}%</span>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
