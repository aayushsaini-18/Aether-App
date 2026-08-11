import React from 'react';
import { Compass, Sparkles, Thermometer, Droplets, Sun, Wind, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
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

  const getRatingBadge = (rating: 'Excellent' | 'Good' | 'Fair' | 'Poor') => {
    switch (rating) {
      case 'Excellent':
        return (
          <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-500/15 px-3 py-1 rounded-full border border-emerald-500/30">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Excellent Conditions</span>
          </span>
        );
      case 'Good':
        return (
          <span className="flex items-center gap-1.5 text-xs font-bold text-sky-800 dark:text-sky-300 bg-sky-500/15 px-3 py-1 rounded-full border border-sky-500/30">
            <CheckCircle2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span>Good Conditions</span>
          </span>
        );
      case 'Fair':
        return (
          <span className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300 bg-amber-500/15 px-3 py-1 rounded-full border border-amber-500/30">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>Fair Conditions</span>
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1.5 text-xs font-bold text-rose-800 dark:text-rose-300 bg-rose-500/15 px-3 py-1 rounded-full border border-rose-500/30">
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <span>Unfavorable Conditions</span>
          </span>
        );
    }
  };

  return (
    <div id="best-time-outdoors-card" className="glass p-5 sm:p-6 my-6 relative overflow-hidden transition-all shadow-md">
      {/* Decorative ambient subtle blue glow */}
      <div className="absolute top-0 right-0 w-40 h-40 bg-sky-400/10 dark:bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400">
            <Compass className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-800 dark:text-white/70">
            Best Time Outdoors
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-sky-500/15 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300">
          <Sparkles className="w-3 h-3 text-sky-600 dark:text-sky-400" /> Smart Daytime Analysis
        </span>
      </div>

      {info.isIdeal ? (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl glass-subcard shadow-sm">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-white/40 mb-0.5">
                Optimal Window Today (Daylight)
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                {info.bestTimeLabel}
              </div>
            </div>

            <div className="self-start sm:self-auto">
              {getRatingBadge(info.categoryRating)}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="p-3 rounded-xl glass-subcard flex items-center gap-2.5">
              <Thermometer className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <div>
                <div className="text-[10px] text-slate-500 dark:text-white/40 font-semibold">Avg Temp</div>
                <div className="font-bold text-slate-900 dark:text-white">{formatTemperature(info.temperature, unit)}</div>
              </div>
            </div>

            <div className="p-3 rounded-xl glass-subcard flex items-center gap-2.5">
              <Droplets className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <div>
                <div className="text-[10px] text-slate-500 dark:text-white/40 font-semibold">Rain Risk</div>
                <div className="font-bold text-slate-900 dark:text-white">{info.rainProbability}%</div>
              </div>
            </div>

            <div className="p-3 rounded-xl glass-subcard flex items-center gap-2.5">
              <Sun className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0" />
              <div>
                <div className="text-[10px] text-slate-500 dark:text-white/40 font-semibold">Max UV</div>
                <div className="font-bold text-slate-900 dark:text-white">{info.uvIndex}</div>
              </div>
            </div>

            <div className="p-3 rounded-xl glass-subcard flex items-center gap-2.5">
              <Wind className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <div>
                <div className="text-[10px] text-slate-500 dark:text-white/40 font-semibold">Wind</div>
                <div className="font-bold text-slate-900 dark:text-white">{info.windSpeed} km/h</div>
              </div>
            </div>
          </div>

          <div className="text-xs font-semibold text-sky-950 dark:text-white/80 leading-relaxed bg-sky-500/10 border border-sky-500/20 p-3 rounded-xl dark:bg-white/5 dark:border-white/5">
            💡 {info.reason}
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-2xl glass-subcard space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-600 dark:text-amber-400">
            <AlertTriangle className="w-4 h-4" />
            <span>No Ideal Outdoor Window Today</span>
          </div>
          <p className="text-xs font-medium text-slate-700 dark:text-white/70 leading-relaxed">
            {info.reason}
          </p>
        </div>
      )}
    </div>
  );
};
