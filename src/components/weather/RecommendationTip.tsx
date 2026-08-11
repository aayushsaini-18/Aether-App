import React from 'react';
import { CurrentWeather, DailyForecastItem } from '../../types/weather';
import { getSmartWeatherRecommendation } from '../../utils/weatherRecommendations';

interface RecommendationTipProps {
  current: CurrentWeather;
  todayForecast?: DailyForecastItem;
}

export const RecommendationTip: React.FC<RecommendationTipProps> = ({ current, todayForecast }) => {
  const rec = getSmartWeatherRecommendation(current, todayForecast);
  const Icon = rec.icon;

  const severityStyles = {
    high: 'bg-rose-500/10 border-rose-300/80 text-rose-950 dark:bg-rose-950/40 dark:border-rose-800/40 dark:text-rose-200',
    medium: 'bg-amber-500/10 border-amber-300/80 text-amber-950 dark:bg-amber-950/40 dark:border-amber-800/40 dark:text-amber-200',
    low: 'bg-sky-500/10 border-sky-300/80 text-sky-950 dark:bg-sky-950/40 dark:border-sky-800/40 dark:text-sky-200',
  };

  const iconColors = {
    high: 'text-rose-700 dark:text-rose-400 bg-rose-500/20',
    medium: 'text-amber-700 dark:text-amber-400 bg-amber-500/20',
    low: 'text-sky-700 dark:text-sky-400 bg-sky-500/20',
  };

  return (
    <div id="smart-weather-recommendation-pill" className="my-4">
      <div className={`flex items-center gap-3.5 px-4 sm:px-5 py-3 rounded-2xl border backdrop-blur-md transition-all shadow-sm ${severityStyles[rec.severity]}`}>
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconColors[rec.severity]}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-xs font-bold uppercase tracking-wider">
            {rec.title}
          </div>
          <div className="text-xs opacity-90 truncate sm:whitespace-normal font-semibold">
            {rec.message}
          </div>
        </div>
      </div>
    </div>
  );
};
