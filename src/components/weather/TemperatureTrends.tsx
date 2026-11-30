import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
} from 'recharts';
import { HourlyForecastItem } from '../../types/weather';
import { useWeatherContext } from '../../context/WeatherContext';
import { convertTemperature } from '../../utils/formatTemperature';
import { formatTime } from '../../utils/formatTime';
import { getWeatherDetails } from '../../utils/weatherCodes';

interface TemperatureTrendsProps {
  hourly: HourlyForecastItem[];
  currentTemp?: number;
  timezone?: string;
}

interface TrendPoint {
  time: string;
  temp: number;
  deltaFromNow: number;
  hourlyChange: number;
  condition: string;
}

export const TemperatureTrends: React.FC<TemperatureTrendsProps> = ({
  hourly,
  currentTemp,
  timezone,
}) => {
  const { unit } = useWeatherContext();
  const [viewMode, setViewMode] = useState<'fluctuation' | 'delta'>('fluctuation');

  const unitSymbol = unit === 'celsius' ? '°C' : '°F';

  const { data, stats } = useMemo(() => {
    const slice = (hourly || []).slice(0, 24);
    if (slice.length === 0) {
      return {
        data: [] as TrendPoint[],
        stats: {
          min: 0,
          max: 0,
          mean: 0,
          swing: 0,
          peakTime: '--',
          troughTime: '--',
        },
      };
    }

    const baseConverted = Number(
      convertTemperature(currentTemp ?? slice[0].temperature, unit).toFixed(1)
    );

    const points: TrendPoint[] = slice.map((item, idx) => {
      const converted = Number(convertTemperature(item.temperature, unit).toFixed(1));
      const prevConverted =
        idx === 0
          ? baseConverted
          : Number(convertTemperature(slice[idx - 1].temperature, unit).toFixed(1));
      const details = getWeatherDetails(item.weatherCode, item.isDay);

      return {
        time: idx === 0 ? 'Now' : formatTime(item.time, timezone),
        temp: Math.round(converted),
        deltaFromNow: Number((converted - baseConverted).toFixed(1)),
        hourlyChange: idx === 0 ? 0 : Number((converted - prevConverted).toFixed(1)),
        condition: details.label,
      };
    });

    let minPoint = points[0];
    let maxPoint = points[0];
    let sum = 0;

    points.forEach((p) => {
      sum += p.temp;
      if (p.temp < minPoint.temp) minPoint = p;
      if (p.temp > maxPoint.temp) maxPoint = p;
    });

    const mean = Number((sum / points.length).toFixed(1));
    const swing = Math.round(maxPoint.temp - minPoint.temp);

    return {
      data: points,
      stats: {
        min: minPoint.temp,
        max: maxPoint.temp,
        mean,
        swing,
        peakTime: maxPoint.time,
        troughTime: minPoint.time,
      },
    };
  }, [hourly, currentTemp, timezone, unit]);

  if (data.length === 0) {
    return (
      <section id="temperature-trends-section" className="space-y-3 pt-5 border-t border-white/12">
        <span className="weather-mono-label">24-Hour Temperature Trends</span>
        <p className="text-xs text-white/60 italic">
          Hourly temperature trend data is unavailable for this location.
        </p>
      </section>
    );
  }

  return (
    <section
      id="temperature-trends-section"
      className="space-y-4 pt-6 border-t border-white/12"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="weather-mono-label">24h Fluctuation Trends</span>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setViewMode('fluctuation')}
            className={`font-mono text-[10px] uppercase tracking-[0.12em] pb-0.5 transition-colors cursor-pointer ${
              viewMode === 'fluctuation'
                ? 'text-white font-bold border-b border-[#F2B866]'
                : 'text-white/50 hover:text-white'
            }`}
          >
            Range &amp; Mean
          </button>
          <button
            type="button"
            onClick={() => setViewMode('delta')}
            className={`font-mono text-[10px] uppercase tracking-[0.12em] pb-0.5 transition-colors cursor-pointer ${
              viewMode === 'delta'
                ? 'text-white font-bold border-b border-[#38BDF8]'
                : 'text-white/50 hover:text-white'
            }`}
          >
            Hourly Δ
          </button>
        </div>
      </div>

      {/* Key Fluctuation Stats Strip */}
      <div className="grid grid-cols-3 gap-4 py-3 border-y border-white/12">
        <div>
          <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-white/55 block">
            24h Swing
          </span>
          <span className="font-display text-2xl font-semibold text-white tabular-nums">
            {stats.swing}°
          </span>
        </div>
        <div>
          <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-white/55 block">
            Peak ({stats.peakTime})
          </span>
          <span className="font-display text-2xl font-semibold text-[#F2B866] tabular-nums">
            {stats.max}
            <span className="text-xs font-mono ml-0.5">{unitSymbol}</span>
          </span>
        </div>
        <div>
          <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-white/55 block">
            Low ({stats.troughTime})
          </span>
          <span className="font-display text-2xl font-semibold text-[#38BDF8] tabular-nums">
            {stats.min}
            <span className="text-xs font-mono ml-0.5">{unitSymbol}</span>
          </span>
        </div>
      </div>

      {/* Recharts Trend Visualization */}
      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {viewMode === 'fluctuation' ? (
            <ComposedChart data={data} margin={{ top: 10, right: 8, left: -26, bottom: 0 }}>
              <defs>
                <linearGradient id="trendFluctuationGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F2B866" stopOpacity={0.34} />
                  <stop offset="95%" stopColor="#F2B866" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="2 4"
                vertical={true}
                horizontal={true}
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
                minTickGap={34}
              />
              <YAxis
                stroke="rgba(226,232,240,0.55)"
                fontSize={9}
                fontFamily="Space Mono, monospace"
                tickLine={false}
                axisLine={false}
                domain={['dataMin - 2', 'dataMax + 2']}
                unit="°"
              />
              <ReferenceLine
                y={stats.mean}
                stroke="#F8FAFC"
                strokeOpacity={0.42}
                strokeDasharray="4 4"
                label={{
                  value: `Mean ${stats.mean}°`,
                  position: 'insideTopRight',
                  fill: 'rgba(248,250,252,0.75)',
                  fontSize: 9,
                  fontFamily: 'Space Mono, monospace',
                }}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || !payload.length) return null;
                  const pt = payload[0].payload as TrendPoint;
                  const sign = pt.deltaFromNow > 0 ? '+' : '';
                  return (
                    <div className="bg-[#071120]/95 border border-white/18 text-white px-3 py-2 rounded-lg font-mono text-[11px] shadow-xl space-y-0.5">
                      <div className="text-[#F2B866] text-[10px]">
                        {pt.time} · {pt.condition}
                      </div>
                      <div className="font-bold">
                        {pt.temp}
                        {unitSymbol}
                      </div>
                      <div className="text-[10px] text-white/70">
                        {sign}
                        {pt.deltaFromNow}° vs Now
                      </div>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="temp"
                stroke="#F2B866"
                strokeWidth={2}
                fill="url(#trendFluctuationGrad)"
                activeDot={{ r: 4, fill: '#F8FAFC', stroke: '#F2B866', strokeWidth: 2 }}
              />
            </ComposedChart>
          ) : (
            <ComposedChart data={data} margin={{ top: 10, right: 8, left: -26, bottom: 0 }}>
              <CartesianGrid
                strokeDasharray="2 4"
                vertical={false}
                horizontal={true}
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
                minTickGap={34}
              />
              <YAxis
                stroke="rgba(226,232,240,0.55)"
                fontSize={9}
                fontFamily="Space Mono, monospace"
                tickLine={false}
                axisLine={false}
                unit="°"
              />
              <ReferenceLine y={0} stroke="rgba(255,255,255,0.3)" />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || !payload.length) return null;
                  const pt = payload[0].payload as TrendPoint;
                  const hrSign = pt.hourlyChange > 0 ? '+' : '';
                  return (
                    <div className="bg-[#071120]/95 border border-white/18 text-white px-3 py-2 rounded-lg font-mono text-[11px] shadow-xl space-y-0.5">
                      <div className="text-[#F2B866] text-[10px]">{pt.time}</div>
                      <div className="font-bold">
                        {hrSign}
                        {pt.hourlyChange}° / hr
                      </div>
                      <div className="text-[10px] text-white/70">
                        Temp: {pt.temp}
                        {unitSymbol}
                      </div>
                    </div>
                  );
                }}
              />
              <Bar dataKey="hourlyChange" radius={[2, 2, 0, 0]} maxBarSize={14}>
                {data.map((entry, idx) => (
                  <Cell
                    key={`cell-${idx}`}
                    fill={entry.hourlyChange >= 0 ? '#F2B866' : '#38BDF8'}
                    fillOpacity={0.85}
                  />
                ))}
              </Bar>
            </ComposedChart>
          )}
        </ResponsiveContainer>
      </div>

      <p className="font-mono text-[10px] text-white/60">
        {viewMode === 'fluctuation'
          ? `Dashed baseline marks the 24-hour mean (${stats.mean}${unitSymbol}) across a ${stats.swing}° diurnal span.`
          : 'Amber bars indicate warming shifts; sky-blue bars indicate cooling relative to the prior hour.'}
      </p>
    </section>
  );
};
