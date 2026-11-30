import React, { useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';
import { DailyForecastItem, HourlyForecastItem } from '../../types/weather';
import { useWeatherContext } from '../../context/WeatherContext';
import { convertTemperature, formatTemperature } from '../../utils/formatTemperature';
import { formatTime } from '../../utils/formatTime';

interface TemperatureChartProps {
  hourly: HourlyForecastItem[];
  todayDaily?: DailyForecastItem;
  timezone?: string;
}

export const TemperatureChart: React.FC<TemperatureChartProps> = ({
  hourly,
  todayDaily,
  timezone,
}) => {
  const { unit } = useWeatherContext();
  const [chartTab, setChartTab] = useState<'temp' | 'precip'>('temp');

  const next24Hours = (hourly || []).slice(0, 24);

  let maxProbability = 0;
  let maxPrecipitationHour: HourlyForecastItem | null = null;
  next24Hours.forEach((h) => {
    if (h.rainProbability > maxProbability) {
      maxProbability = h.rainProbability;
      maxPrecipitationHour = h;
    }
  });

  const chartData = next24Hours.map((item, idx) => {
    const timeLabel = idx === 0 ? 'Now' : formatTime(item.time, timezone);
    const convertedTemp = Math.round(convertTemperature(item.temperature, unit));
    return {
      time: timeLabel,
      temp: convertedTemp,
      probability: item.rainProbability,
      displayTemp: formatTemperature(item.temperature, unit),
    };
  });

  const temps = next24Hours.map((h) => h.temperature);
  const rawHigh = todayDaily?.tempMax ?? (temps.length ? Math.max(...temps) : 0);
  const rawLow = todayDaily?.tempMin ?? (temps.length ? Math.min(...temps) : 0);

  let precipSummary = 'No significant rain expected in the next 24 hours.';
  if (maxProbability >= 30 && maxPrecipitationHour) {
    const peakTime = formatTime((maxPrecipitationHour as HourlyForecastItem).time, timezone);
    precipSummary = `Peak rain probability around ${peakTime} (${maxProbability}%).`;
  } else if (maxProbability > 0) {
    precipSummary = `Slight chance of rain today (peak ${maxProbability}%).`;
  }

  const strokeColor = chartTab === 'temp' ? '#F2B866' : '#38BDF8';
  const gradId = chartTab === 'temp' ? 'atmosTempGrad' : 'atmosPrecipGrad';

  return (
    <section id="temperature-chart-section" className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="weather-mono-label">
          {chartTab === 'temp' ? 'Temperature Curve' : 'Precipitation Curve'}
        </span>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setChartTab('temp')}
            className={`font-mono text-[10px] uppercase tracking-[0.12em] pb-0.5 transition-colors cursor-pointer ${
              chartTab === 'temp'
                ? 'text-white font-bold border-b border-[#F2B866]'
                : 'text-white/50 hover:text-white'
            }`}
          >
            Temp (°{unit === 'celsius' ? 'C' : 'F'})
          </button>
          <button
            type="button"
            onClick={() => setChartTab('precip')}
            className={`font-mono text-[10px] uppercase tracking-[0.12em] pb-0.5 transition-colors cursor-pointer ${
              chartTab === 'precip'
                ? 'text-white font-bold border-b border-[#38BDF8]'
                : 'text-white/50 hover:text-white'
            }`}
          >
            Rain ({maxProbability}%)
          </button>
        </div>
      </div>

      {chartTab === 'precip' && (
        <p className="text-xs text-white/70">{precipSummary}</p>
      )}

      <div className="h-40 w-full pt-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 8, right: 6, left: -26, bottom: 0 }}>
            <defs>
              <linearGradient id="atmosTempGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#F2B866" stopOpacity={0.38} />
                <stop offset="95%" stopColor="#F2B866" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="atmosPrecipGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.42} />
                <stop offset="95%" stopColor="#38BDF8" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="2 4"
              vertical={true}
              horizontal={false}
              stroke="rgba(255,255,255,0.08)"
            />
            <XAxis
              dataKey="time"
              stroke="rgba(226,232,240,0.55)"
              fontSize={9}
              fontFamily="Space Mono, monospace"
              tickLine={false}
              axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
              interval="preserveStartEnd"
              minTickGap={36}
            />
            <YAxis
              stroke="rgba(226,232,240,0.55)"
              fontSize={9}
              fontFamily="Space Mono, monospace"
              tickLine={false}
              axisLine={false}
              domain={chartTab === 'temp' ? ['dataMin - 2', 'dataMax + 2'] : [0, 100]}
              unit={chartTab === 'precip' ? '%' : '°'}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'rgba(7, 17, 32, 0.94)',
                borderColor: 'rgba(255, 255, 255, 0.18)',
                borderRadius: '8px',
                color: '#F8FAFC',
                fontSize: '11px',
                fontFamily: 'Space Mono, monospace',
                padding: '6px 10px',
              }}
              formatter={(value: any) =>
                chartTab === 'temp'
                  ? [`${value}°${unit === 'celsius' ? 'C' : 'F'}`, 'Temp']
                  : [`${value}%`, 'Rain Risk']
              }
              labelStyle={{ color: strokeColor, fontSize: '10px', marginBottom: '2px' }}
            />
            <Area
              type="monotone"
              dataKey={chartTab === 'temp' ? 'temp' : 'probability'}
              stroke={strokeColor}
              strokeWidth={2.2}
              fillOpacity={1}
              fill={`url(#${gradId})`}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* High & Low Metric Cells */}
      <div className="grid grid-cols-2 gap-6 pt-2">
        <div className="pt-3 border-t border-white/12">
          <span className="weather-mono-label">Today&apos;s High</span>
          <div className="font-display text-[2.1rem] font-semibold leading-none text-[#F2B866] tabular-nums mt-1">
            {formatTemperature(rawHigh, unit, true)}
          </div>
        </div>
        <div className="pt-3 border-t border-white/12">
          <span className="weather-mono-label">Today&apos;s Low</span>
          <div className="font-display text-[2.1rem] font-semibold leading-none text-[#38BDF8] tabular-nums mt-1">
            {formatTemperature(rawLow, unit, true)}
          </div>
        </div>
      </div>
    </section>
  );
};
