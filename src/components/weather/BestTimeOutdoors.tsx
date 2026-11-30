import React from 'react';
import { HourlyForecastItem } from '../../types/weather';
import { getBestOutdoorWindow } from '../../utils/outdoorScore';
import { useWeatherContext } from '../../context/WeatherContext';
import { formatTemperature } from '../../utils/formatTemperature';

interface BestTimeOutdoorsProps {
  hourly: HourlyForecastItem[];
  timezone?: string;
}

export const BestTimeOutdoors: React.FC<BestTimeOutdoorsProps> = ({ hourly, timezone }) => {
  const { unit } = useWeatherContext();
  const info = getBestOutdoorWindow(hourly, timezone);

  const getRatingText = (rating: 'Excellent' | 'Good' | 'Fair' | 'Poor') => {
    switch (rating) {
      case 'Excellent':
        return 'Excellent Conditions';
      case 'Good':
        return 'Good Conditions';
      case 'Fair':
        return 'Fair Conditions';
      default:
        return 'Unfavorable Conditions';
    }
  };

  return (
    <section id="best-time-outdoors-card" className="weather-glass p-5 sm:p-6 space-y-3">
      <span className="weather-mono-label">Best Time Outdoors</span>

      {info.isIdeal ? (
        <div className="space-y-2.5">
          <p className="font-display text-[1.9rem] leading-tight font-semibold text-white">
            {info.bestTimeLabel}
          </p>
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.12em] text-[#F2B866] font-bold">
            {getRatingText(info.categoryRating)}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/75 font-mono tabular-nums pt-1">
            <span>{formatTemperature(info.temperature, unit)}</span>
            <span aria-hidden="true" className="text-white/30">
              ·
            </span>
            <span>Rain {info.rainProbability}%</span>
            <span aria-hidden="true" className="text-white/30">
              ·
            </span>
            <span>UV {info.uvIndex}</span>
            <span aria-hidden="true" className="text-white/30">
              ·
            </span>
            <span>{info.windSpeed} km/h</span>
          </div>
          <p className="text-xs text-white/70 leading-relaxed">{info.reason}</p>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="font-display text-2xl font-semibold text-white">
            No Ideal Window Today
          </p>
          <p className="text-xs text-white/70 leading-relaxed">{info.reason}</p>
        </div>
      )}
    </section>
  );
};
