import React from 'react';
import { HourlyForecastItem } from '../../types/weather';
import { useWeatherContext } from '../../context/WeatherContext';
import { formatTemperature } from '../../utils/formatTemperature';
import { getWeatherDetails } from '../../utils/weatherCodes';
import { formatTime } from '../../utils/formatTime';
import { Clock } from 'lucide-react';

interface HourlyForecastProps {
  hourly: HourlyForecastItem[];
  timezone?: string;
}

export const HourlyForecast: React.FC<HourlyForecastProps> = ({ hourly, timezone }) => {
  const { unit } = useWeatherContext();
  const next24Hours = (hourly || []).slice(0, 24);

  return (
    <section id="hourly-forecast-timeline" className="glass p-5 sm:p-6 my-6 space-y-4 shadow-md">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400">
            <Clock className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-800 dark:text-white/70">
            24-Hour Timeline
          </h3>
        </div>
        <span className="text-[11px] font-bold text-sky-600 dark:text-sky-400">Hourly Trend</span>
      </div>

      <div className="flex items-center gap-2.5 overflow-x-auto pb-2 pt-1 scrollbar-none snap-x">
        {next24Hours.map((item, idx) => {
          const details = getWeatherDetails(item.weatherCode, item.isDay);
          const Icon = details.icon;
          const isCurrentHour = idx === 0;
          const timeLabel = isCurrentHour ? 'Now' : formatTime(item.time, timezone);

          return (
            <div
              key={idx}
              className={`snap-start flex-shrink-0 flex flex-col items-center justify-between py-3.5 px-3 min-w-[72px] sm:min-w-[80px] rounded-2xl border transition-all ${
                isCurrentHour
                  ? 'bg-sky-500/20 border-sky-400/50 text-white shadow-md shadow-sky-500/10'
                  : 'bg-white/[0.03] hover:bg-white/[0.08] border-white/5 text-white/80 shadow-none'
              }`}
            >
              <span className={`text-[11px] font-bold tracking-wide ${isCurrentHour ? 'text-sky-400' : 'text-white/50'}`}>
                {timeLabel}
              </span>

              <div className="my-2.5">
                <Icon className={`w-6 h-6 ${isCurrentHour ? 'text-amber-400 scale-110' : 'text-amber-400/90'}`} />
              </div>

              <span className="text-sm font-bold text-white">
                {formatTemperature(item.temperature, unit, true)}
              </span>

              {item.rainProbability > 0 ? (
                <span className="mt-1 text-[9px] font-extrabold text-sky-700 bg-sky-500/20 dark:text-sky-400 px-1.5 py-0.5 rounded-full">
                  {item.rainProbability}%
                </span>
              ) : (
                <span className="mt-1 h-4"></span>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
