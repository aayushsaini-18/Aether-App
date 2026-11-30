import React from 'react';
import { CurrentWeather, DailyForecastItem } from '../../types/weather';
import { getSmartWeatherRecommendation } from '../../utils/weatherRecommendations';

interface RecommendationTipProps {
  current: CurrentWeather;
  todayForecast?: DailyForecastItem;
}

export const RecommendationTip: React.FC<RecommendationTipProps> = ({ current, todayForecast }) => {
  const rec = getSmartWeatherRecommendation(current, todayForecast);

  return (
    <section
      id="smart-weather-recommendation-pill"
      className="weather-glass p-5 sm:p-6 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[0.65rem] uppercase tracking-[0.14em] text-[#F2B866] font-bold">
          Aether Intelligence
        </span>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('open-aether-ai'))}
          className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/80 hover:text-[#F2B866] transition-colors cursor-pointer"
        >
          Ask AI →
        </button>
      </div>
      <p className="text-sm leading-relaxed text-white/85">
        <span className="font-semibold text-white">{rec.title}:</span> {rec.message}
      </p>
    </section>
  );
};
