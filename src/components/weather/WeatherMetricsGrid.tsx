import React from 'react';
import { Droplets, Wind, Sun, Eye, Gauge, Compass, Moon } from 'lucide-react';
import { CurrentWeather, DailyForecastItem } from '../../types/weather';
import { getUvDescription, getWindDirectionName, getUvColorClass } from '../../utils/weatherHelpers';

interface WeatherMetricsGridProps {
  current: CurrentWeather;
  dailyToday?: DailyForecastItem;
  timezone?: string;
}

export const WeatherMetricsGrid: React.FC<WeatherMetricsGridProps> = ({ current }) => {
  const uvVal = current.uvIndex;
  const uvDesc = getUvDescription(uvVal);
  const uvPercent = Math.min(Math.round((uvVal / 11) * 100), 100);

  const windDirName = getWindDirectionName(current.windDirection);

  const metrics = [
    {
      title: 'UV INDEX',
      value: `${uvVal}`,
      sub: uvDesc,
      progress: `${uvPercent}%`,
      color: getUvColorClass(uvVal),
      icon: Sun,
    },
    {
      title: 'WIND',
      value: `${Math.round(current.windSpeed)} km/h`,
      sub: `${windDirName} (${Math.round(current.windDirection)}°)`,
      icon: Wind,
    },
    {
      title: 'HUMIDITY',
      value: `${current.humidity}%`,
      sub: current.humidity > 60 ? 'High Moisture' : 'Comfortable',
      progress: `${current.humidity}%`,
      color: 'bg-sky-500',
      icon: Droplets,
    },
    {
      title: 'MOON PHASE',
      value: current.moonPhaseName || 'Lunar Cycle',
      sub: `${current.moonIllumination ?? 38}% Illumination`,
      progress: `${current.moonIllumination ?? 38}%`,
      color: 'bg-indigo-400',
      icon: Moon,
    },
    {
      title: 'VISIBILITY',
      value: `${(current.visibility / 1000).toFixed(1)} km`,
      sub: current.visibility >= 10000 ? 'Clear Vision' : 'Reduced Visibility',
      icon: Eye,
    },
    {
      title: 'PRESSURE',
      value: `${current.pressure} hPa`,
      sub: current.pressure >= 1013 ? 'High Pressure' : 'Low Pressure',
      icon: Gauge,
    },
    {
      title: 'WIND DIRECTION',
      value: `${Math.round(current.windDirection)}°`,
      sub: windDirName,
      icon: Compass,
    },
  ];

  return (
    <div id="weather-metrics-grid" className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 my-6">
      {metrics.map((m) => {
        const Icon = m.icon;
        return (
          <div
            key={m.title}
            className="glass-subcard p-4 transition-all flex flex-col justify-between min-h-[115px] hover:border-sky-300 dark:hover:border-white/20 shadow-sm"
          >
            <div className="flex items-center justify-between mb-2 text-slate-600 dark:text-white/50">
              <span className="text-[10px] font-bold uppercase tracking-wider">{m.title}</span>
              <Icon className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            </div>

            <div>
              <div className="text-xl sm:text-2xl font-bold mb-1 text-slate-900 dark:text-white">
                {m.value}
              </div>

              {m.progress && (
                <div className="h-1.5 w-full rounded-full overflow-hidden my-1.5 bg-slate-300/80 dark:bg-white/10">
                  <div className={`h-full ${m.color} rounded-full`} style={{ width: m.progress }} />
                </div>
              )}

              <div className="text-[10px] tracking-wide font-bold text-slate-800 dark:text-white/70">
                {m.sub}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
