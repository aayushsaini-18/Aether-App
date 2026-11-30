import React, { useState } from 'react';
import { Droplets } from 'lucide-react';
import { HourlyForecastItem } from '../../types/weather';
import { useWeatherContext } from '../../context/WeatherContext';
import { formatTemperature } from '../../utils/formatTemperature';
import { getWeatherDetails } from '../../utils/weatherCodes';
import { formatTime } from '../../utils/formatTime';

interface HourlyForecastProps {
  hourly: HourlyForecastItem[];
  timezone?: string;
}

export const HourlyForecast: React.FC<HourlyForecastProps> = ({ hourly, timezone }) => {
  const { unit } = useWeatherContext();
  const [showAll, setShowAll] = useState(false);

  const next24Hours = (hourly || []).slice(0, 24);
  const displayedHours = showAll ? next24Hours : next24Hours.slice(0, 12);

  return (
    <section id="hourly-forecast-timeline" className="weather-glass p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="weather-mono-label">Hourly Forecast</span>
        {next24Hours.length > 12 && (
          <button
            type="button"
            onClick={() => setShowAll(!showAll)}
            className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#F2B866] hover:text-white transition-colors cursor-pointer"
          >
            {showAll ? 'Next 12h' : 'All 24h'}
          </button>
        )}
      </div>

      <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1.5 scrollbar-none">
        {displayedHours.map((item, idx) => {
          const details = getWeatherDetails(item.weatherCode, item.isDay);
          const Icon = details.icon;
          const isCurrentHour = idx === 0;
          const timeLabel = isCurrentHour ? 'Now' : formatTime(item.time, timezone);

          return (
            <div
              key={item.time || idx}
              className={`min-w-[82px] sm:min-w-[92px] flex-1 flex flex-col items-center justify-between gap-2.5 py-3.5 px-2.5 rounded-xl border transition-colors ${
                isCurrentHour
                  ? 'bg-white/14 border-[#F2B866]/55 shadow-sm'
                  : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.09]'
              }`}
            >
              <span
                className={`font-mono text-[11px] tabular-nums whitespace-nowrap ${
                  isCurrentHour ? 'font-bold text-[#F2B866]' : 'text-white/75'
                }`}
              >
                {timeLabel}
              </span>

              <div className="flex flex-col items-center gap-1">
                <Icon
                  className={`w-5 h-5 ${
                    isCurrentHour ? 'text-[#F2B866]' : 'text-white/90'
                  }`}
                />
                {item.rainProbability > 0 ? (
                  <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-[#38BDF8] tabular-nums">
                    <Droplets className="w-2.5 h-2.5" />
                    {item.rainProbability}%
                  </span>
                ) : (
                  <span className="font-mono text-[10px] text-white/35">—</span>
                )}
              </div>

              <span className="font-display text-2xl font-semibold text-white tabular-nums leading-none">
                {formatTemperature(item.temperature, unit, true)}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
};
