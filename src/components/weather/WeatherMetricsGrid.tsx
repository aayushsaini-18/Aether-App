import React from 'react';
import { Sun, Droplets, Wind, Eye, Gauge, Moon } from 'lucide-react';
import { CurrentWeather, DailyForecastItem } from '../../types/weather';
import { getUvDescription, getWindDirectionCompass } from '../../utils/weatherHelpers';

interface WeatherMetricsGridProps {
  current: CurrentWeather;
  dailyToday?: DailyForecastItem;
  timezone?: string;
}

export const WeatherMetricsGrid: React.FC<WeatherMetricsGridProps> = ({ current }) => {
  const uvVal = Number(current.uvIndex).toFixed(1).replace(/\.0$/, '');
  const uvDesc = getUvDescription(current.uvIndex).replace(' risk', '');
  const windCompass = getWindDirectionCompass(current.windDirection);

  const metrics = [
    {
      label: 'UV Index',
      value: uvVal,
      unit: '',
      sub: uvDesc,
      icon: Sun,
      accent: 'text-[#F2B866]',
    },
    {
      label: 'Humidity',
      value: `${current.humidity}%`,
      unit: '',
      sub: current.humidity > 65 ? 'Humid' : current.humidity < 30 ? 'Dry Air' : 'Comfortable',
      icon: Droplets,
      accent: 'text-[#38BDF8]',
    },
    {
      label: 'Wind',
      value: `${Math.round(current.windSpeed)}`,
      unit: 'km/h',
      sub: `${windCompass} · ${Math.round(current.windDirection)}°`,
      icon: Wind,
      accent: 'text-[#38BDF8]',
    },
    {
      label: 'Visibility',
      value: `${(current.visibility / 1000).toFixed(1).replace(/\.0$/, '')}`,
      unit: 'km',
      sub: current.visibility >= 10000 ? 'Crystal Clear' : 'Reduced',
      icon: Eye,
      accent: 'text-white/80',
    },
    {
      label: 'Pressure',
      value: `${Math.round(current.pressure)}`,
      unit: 'hPa',
      sub: current.pressure >= 1013 ? 'High Pressure' : 'Low Pressure',
      icon: Gauge,
      accent: 'text-[#F2B866]',
    },
    {
      label: 'Lunar Phase',
      value: `${current.moonIllumination ?? 38}%`,
      unit: '',
      sub: current.moonPhaseName || 'Lunar Cycle',
      icon: Moon,
      accent: 'text-[#C7D2FE]',
    },
  ];

  return (
    <section id="weather-metrics-grid" className="weather-glass p-5 sm:p-6 space-y-4">
      <span className="weather-mono-label">Atmospheric Conditions</span>
      <div className="grid grid-cols-2 gap-3.5">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <div
              key={m.label}
              className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/60">
                  {m.label}
                </span>
                <Icon className={`w-3.5 h-3.5 ${m.accent} shrink-0`} />
              </div>
              <div className="font-display text-[1.95rem] font-semibold leading-none text-white tabular-nums pt-0.5">
                {m.value}
                {m.unit && (
                  <small className="font-mono text-[0.65rem] font-normal text-white/55 ml-1 uppercase">
                    {m.unit}
                  </small>
                )}
              </div>
              <p className="font-mono text-[10px] text-white/60 truncate">{m.sub}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
};
