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

  // Show top 2 alerts at most
  const primaryAlerts = alerts.slice(0, 2);

  const getAlertStyles = (type: string, severity: string) => {
    if (severity === 'critical' || type === 'heat') {
      return {
        cardBg: 'bg-rose-500/10 dark:bg-rose-500/15',
        badgeBg: 'bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-500/30',
        cardBorder: 'border-rose-300/80 dark:border-rose-500/30',
        titleText: 'text-rose-950 dark:text-rose-200',
      };
    }
    if (type === 'uv') {
      return {
        cardBg: 'bg-amber-500/10 dark:bg-amber-500/15',
        badgeBg: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
        cardBorder: 'border-amber-300/80 dark:border-amber-500/30',
        titleText: 'text-amber-950 dark:text-amber-200',
      };
    }
    if (type === 'rain') {
      return {
        cardBg: 'bg-sky-500/10 dark:bg-sky-500/15',
        badgeBg: 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/30',
        cardBorder: 'border-sky-300/80 dark:border-sky-500/30',
        titleText: 'text-sky-950 dark:text-sky-200',
      };
    }
    return {
      cardBg: 'bg-indigo-500/10 dark:bg-indigo-500/15',
      badgeBg: 'bg-indigo-500/15 text-indigo-800 dark:text-indigo-300 border-indigo-500/30',
      cardBorder: 'border-indigo-300/80 dark:border-indigo-500/30',
      titleText: 'text-indigo-950 dark:text-indigo-200',
    };
  };

  return (
    <div id="smart-weather-alerts-container" className="my-4 space-y-2.5">
      {primaryAlerts.map((alert) => {
        const Icon = alert.icon || AlertCircle;
        const styles = getAlertStyles(alert.type, alert.severity);

        return (
          <div
            key={alert.id}
            className={`p-4 rounded-2xl border backdrop-blur-md shadow-sm flex items-start gap-3.5 transition-all ${styles.cardBg} ${styles.cardBorder}`}
          >
            <div className={`p-2 rounded-xl shrink-0 border ${styles.badgeBg}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className={`text-xs font-bold uppercase tracking-wider mb-0.5 ${styles.titleText}`}>
                {alert.title}
              </div>
              <div className="text-xs font-semibold leading-relaxed text-slate-800 dark:text-white/90">
                {alert.message}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
