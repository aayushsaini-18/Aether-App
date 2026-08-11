import React from 'react';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { HourlyForecastItem } from '../../types/weather';
import { useWeatherContext } from '../../context/WeatherContext';
import { convertTemperature, formatTemperature } from '../../utils/formatTemperature';
import { formatTime } from '../../utils/formatTime';
import { Thermometer } from 'lucide-react';

interface TemperatureChartProps {
  hourly: HourlyForecastItem[];
  timezone?: string;
}

export const TemperatureChart: React.FC<TemperatureChartProps> = ({ hourly, timezone }) => {
  const { unit } = useWeatherContext();

  const chartData = (hourly || []).slice(0, 24).map((item, idx) => {
    const timeLabel = idx === 0 ? 'Now' : formatTime(item.time, timezone);
    const convertedTemp = Math.round(convertTemperature(item.temperature, unit));
    return {
      time: timeLabel,
      temp: convertedTemp,
      displayTemp: formatTemperature(item.temperature, unit),
    };
  });

  return (
    <div id="temperature-chart-section" className="glass p-5 sm:p-6 space-y-4 shadow-md">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400">
            <Thermometer className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-800 dark:text-white/70">
            Temperature Curve (24h)
          </h3>
        </div>
        <span className="text-[11px] font-mono text-sky-600 dark:text-sky-400 font-bold">
          °{unit === 'celsius' ? 'C' : 'F'}
        </span>
      </div>

      <div className="h-44 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
            <defs>
              <linearGradient id="colorTempCurve" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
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
              domain={['dataMin - 2', 'dataMax + 2']}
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
              formatter={(value: any) => [`${value}°${unit === 'celsius' ? 'C' : 'F'}`, 'Temperature']}
              labelStyle={{ color: 'rgba(255,255,255,0.7)', fontSize: '10px', fontWeight: 'bold' }}
            />
            <Area
              type="monotone"
              dataKey="temp"
              stroke="#38bdf8"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#colorTempCurve)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
