import React from 'react';
import { DailyForecastItem } from '../../types/weather';
import { useWeatherContext } from '../../context/WeatherContext';
import { formatTemperature } from '../../utils/formatTemperature';
import { getWeatherDetails } from '../../utils/weatherCodes';
import { formatDate } from '../../utils/formatDate';
import { Calendar } from 'lucide-react';

interface DailyForecastProps {
  daily: DailyForecastItem[];
  timezone?: string;
}

export const DailyForecast: React.FC<DailyForecastProps> = ({ daily, timezone }) => {
  const { unit } = useWeatherContext();
  const forecastDays = (daily || []).slice(0, 7);

  return (
    <div
      id="daily-forecast-section"
      className="glass p-5 space-y-3 w-full max-w-full overflow-hidden shadow-md"
    >
      <div className="flex items-center justify-between pb-2 border-b border-slate-200/80 dark:border-white/10">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400">
            <Calendar className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-white/70">
            7-Day Outlook
          </h3>
        </div>
        <span className="text-[11px] text-sky-600 dark:text-sky-400 font-bold">Daily Forecast</span>
      </div>

      <div className="divide-y divide-slate-200/80 dark:divide-white/5">
        {forecastDays.map((d, idx) => {
          const details = getWeatherDetails(d.weatherCode, true);
          const Icon = details.icon;
          const isToday = idx === 0;
          const dayName = isToday ? 'Today' : formatDate(d.date, timezone, { weekday: 'short' });
          const fullDate = formatDate(d.date, timezone, { month: 'short', day: 'numeric' });

          return (
            <div
              key={d.date}
              className={`py-3 flex items-center justify-between gap-2 transition-colors ${
                isToday ? 'text-slate-900 dark:text-white' : 'text-slate-800 dark:text-slate-200'
              }`}
            >
              {/* LEFT: Day & Date */}
              <div className="w-20 shrink-0">
                <div className={`text-xs sm:text-sm font-bold ${isToday ? 'text-sky-600 dark:text-sky-400' : 'text-slate-800 dark:text-slate-100'}`}>
                  {dayName}
                </div>
                <div className="text-[10px] text-slate-600 dark:text-slate-400 font-semibold">{fullDate}</div>
              </div>

              {/* CENTER: Weather icon & rain probability */}
              <div className="flex items-center justify-center gap-1.5 flex-1 min-w-0">
                <Icon className="w-5 h-5 text-amber-500 dark:text-amber-400 shrink-0" />
                <span className="text-xs text-slate-700 dark:text-slate-300 truncate hidden xl:inline font-medium">{details.label}</span>
                {d.rainProbability > 0 && (
                  <span className="text-[10px] text-sky-700 dark:text-sky-400 font-extrabold bg-sky-500/15 px-1.5 py-0.5 rounded-full shrink-0">
                    {d.rainProbability}%
                  </span>
                )}
              </div>

              {/* RIGHT: High & Low Temperatures */}
              <div className="text-right font-semibold text-xs sm:text-sm shrink-0 whitespace-nowrap min-w-[75px]">
                <span className="text-slate-900 dark:text-white font-bold">{formatTemperature(d.tempMax, unit, true)}</span>
                <span className="text-slate-600 dark:text-slate-400 font-semibold ml-2">{formatTemperature(d.tempMin, unit, true)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
