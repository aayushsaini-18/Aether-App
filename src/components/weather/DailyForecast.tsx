import React from 'react';
import { Droplets } from 'lucide-react';
import { DailyForecastItem } from '../../types/weather';
import { useWeatherContext } from '../../context/WeatherContext';
import { formatTemperature } from '../../utils/formatTemperature';
import { getWeatherDetails } from '../../utils/weatherCodes';
import { formatDate } from '../../utils/formatDate';

interface DailyForecastProps {
  daily: DailyForecastItem[];
  timezone?: string;
}

export const DailyForecast: React.FC<DailyForecastProps> = ({ daily, timezone }) => {
  const { unit } = useWeatherContext();
  const forecastDays = (daily || []).slice(0, 7);

  // Compute weekly thermal envelope for iconic weather-app temperature range bars
  const weekMin = forecastDays.length
    ? Math.min(...forecastDays.map((d) => d.tempMin))
    : 0;
  const weekMax = forecastDays.length
    ? Math.max(...forecastDays.map((d) => d.tempMax))
    : 30;
  const weekSpan = Math.max(1, weekMax - weekMin);

  return (
    <section id="daily-forecast-section" className="weather-glass p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="weather-mono-label">7-Day Forecast</span>
        <span className="font-mono text-[10px] text-white/55 tabular-nums">
          Low / Range / High
        </span>
      </div>

      <ul className="divide-y divide-white/10">
        {forecastDays.map((d, idx) => {
          const details = getWeatherDetails(d.weatherCode, true);
          const Icon = details.icon;
          const isToday = idx === 0;
          const dayName = isToday ? 'Today' : formatDate(d.date, timezone, { weekday: 'short' });
          const shortDate = formatDate(d.date, timezone, { month: 'short', day: 'numeric' });

          const leftPct = Math.max(0, ((d.tempMin - weekMin) / weekSpan) * 100);
          const widthPct = Math.max(8, ((d.tempMax - d.tempMin) / weekSpan) * 100);

          return (
            <li
              key={d.date}
              className="grid grid-cols-[88px_1fr_auto] sm:grid-cols-[110px_130px_1fr_140px] items-center gap-3 py-3.5"
            >
              {/* Day + Date */}
              <div className="flex flex-col">
                <span
                  className={`text-sm font-semibold ${
                    isToday ? 'text-[#F2B866]' : 'text-white'
                  }`}
                >
                  {dayName}
                </span>
                <span className="font-mono text-[10px] text-white/50">{shortDate}</span>
              </div>

              {/* Icon + Condition + Rain % */}
              <div className="flex items-center gap-2 min-w-0">
                <Icon className="w-4 h-4 text-[#F2B866] shrink-0" />
                <span className="text-xs text-white/75 truncate hidden sm:inline">
                  {details.label}
                </span>
                {d.rainProbability > 0 && (
                  <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-[#38BDF8] tabular-nums shrink-0">
                    <Droplets className="w-2.5 h-2.5" />
                    {d.rainProbability}%
                  </span>
                )}
              </div>

              {/* Visual Temperature Range Bar (Desktop/Tablet) */}
              <div className="hidden sm:flex items-center gap-2.5">
                <span className="font-mono text-xs text-white/60 tabular-nums w-8 text-right">
                  {formatTemperature(d.tempMin, unit, true)}
                </span>
                <div className="flex-1 h-1.5 rounded-full bg-white/12 relative overflow-hidden">
                  <div
                    className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-[#38BDF8] via-[#A7D7C5] to-[#F2B866]"
                    style={{
                      left: `${leftPct}%`,
                      width: `${Math.min(100 - leftPct, widthPct)}%`,
                    }}
                  />
                </div>
                <span className="font-mono text-xs font-bold text-white tabular-nums w-8">
                  {formatTemperature(d.tempMax, unit, true)}
                </span>
              </div>

              {/* Compact High/Low (Mobile) or Summary */}
              <div className="sm:hidden font-mono text-xs text-white tabular-nums text-right">
                <span className="font-bold">{formatTemperature(d.tempMax, unit, true)}</span>
                <span className="text-white/35 mx-1">/</span>
                <span className="text-white/65">{formatTemperature(d.tempMin, unit, true)}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
