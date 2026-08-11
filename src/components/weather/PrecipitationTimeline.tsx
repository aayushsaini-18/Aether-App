import React from 'react';
import { CloudRain, Info } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { HourlyForecastItem } from '../../types/weather';
import { formatTime } from '../../utils/formatTime';

interface PrecipitationTimelineProps {
  hourly: HourlyForecastItem[];
  timezone?: string;
}

export const PrecipitationTimeline: React.FC<PrecipitationTimelineProps> = ({
  hourly,
  timezone,
}) => {
  const next24Hours = (hourly || []).slice(0, 24);

  // Find peak precipitation / rain probability
  let maxProbability = 0;
  let maxPrecipitationHour: HourlyForecastItem | null = null;

  next24Hours.forEach((h) => {
    if (h.rainProbability > maxProbability) {
      maxProbability = h.rainProbability;
      maxPrecipitationHour = h;
    }
  });

  let summaryText = 'No significant rain expected in the next 24 hours.';
  if (maxProbability >= 30 && maxPrecipitationHour) {
    const peakTime = formatTime((maxPrecipitationHour as HourlyForecastItem).time, timezone);
    summaryText = `Rain is most likely around ${peakTime} (${maxProbability}% probability).`;
  } else if (maxProbability > 0 && maxProbability < 30) {
    summaryText = `Slight chance of rain today (peak ${maxProbability}%).`;
  }

  const chartData = next24Hours.map((item, idx) => ({
    time: idx === 0 ? 'Now' : formatTime(item.time, timezone),
    probability: item.rainProbability,
    precipitation: item.precipitation || 0,
  }));

  return (
    <div id="precipitation-timeline-card" className="glass p-5 sm:p-6 my-6 space-y-4 shadow-md">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400">
            <CloudRain className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-800 dark:text-white/70">
            Precipitation Timeline (24h)
          </h3>
        </div>
        <span className="text-[11px] font-bold text-sky-600 dark:text-sky-400">
          Peak Risk: {maxProbability}%
        </span>
      </div>

      {/* Natural language summary pill */}
      <div className="flex items-center gap-2 p-3 rounded-xl bg-sky-500/10 border border-sky-200/80 text-sky-950 dark:bg-sky-950/30 dark:border-sky-800/40 dark:text-sky-200 text-xs font-semibold">
        <Info className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
        <span>{summaryText}</span>
      </div>

      {/* Precipitation Bar / Area Chart */}
      <div className="h-44 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
            <defs>
              <linearGradient id="colorPrecipGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0284c7" stopOpacity={0.6} />
                <stop offset="95%" stopColor="#0284c7" stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="time"
              stroke="rgba(255,255,255,0.5)"
              fontSize={10}
              fontWeight={600}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="rgba(255,255,255,0.5)"
              fontSize={10}
              fontWeight={600}
              tickLine={false}
              axisLine={false}
              unit="%"
              domain={[0, 100]}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'rgba(12, 20, 36, 0.95)',
                borderColor: 'rgba(255,255,255,0.15)',
                borderRadius: '14px',
                color: '#fff',
                fontSize: '12px',
                boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.15)',
              }}
              formatter={(val: any) => [`${val}%`, 'Rain Probability']}
              labelStyle={{
                color: 'rgba(255,255,255,0.7)',
                fontSize: '10px',
                fontWeight: 'bold',
              }}
            />
            <Area
              type="monotone"
              dataKey="probability"
              stroke="#0284c7"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#colorPrecipGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
