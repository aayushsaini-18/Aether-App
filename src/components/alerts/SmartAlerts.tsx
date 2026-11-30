import React from 'react';
import { AlertCircle } from 'lucide-react';
import { WeatherData } from '../../types/weather';
import { getSmartWeatherAlerts } from '../../utils/weatherAlerts';

interface SmartAlertsProps {
  data: WeatherData;
}

export const SmartAlerts: React.FC<SmartAlertsProps> = ({ data }) => {
  const alerts = getSmartWeatherAlerts(data);

  if (alerts.length === 0) return null;

  const primaryAlerts = alerts.slice(0, 2);

  return (
    <div id="smart-weather-alerts-container" className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {primaryAlerts.map((alert) => {
        const Icon = alert.icon || AlertCircle;
        const isCritical = alert.severity === 'critical' || alert.type === 'heat';

        return (
          <div
            key={alert.id}
            className={`px-4 py-3.5 rounded-xl backdrop-blur-xl border flex items-start gap-3 ${
              isCritical
                ? 'bg-[#3B1D1A]/65 border-[#F2B866]/55 text-white'
                : 'bg-[#09182E]/58 border-white/18 text-white'
            }`}
          >
            <Icon className="w-4 h-4 text-[#F2B866] shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#F2B866]">
                {alert.title}
              </div>
              <div className="text-xs leading-relaxed text-white/85 mt-0.5">
                {alert.message}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
