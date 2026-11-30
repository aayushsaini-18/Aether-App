import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { HourlyForecastItem } from '../../types/weather';
import { formatTime } from '../../utils/formatTime';

interface WindSpeedTrendsProps {
  hourly: HourlyForecastItem[];
  timezone?: string;
}

interface WindPoint {
  time: string;
  speed: number;
  condition: string;
}

function getWindLabel(kmh: number): string {
  if (kmh < 6) return 'Calm';
  if (kmh < 12) return 'Light Breeze';
  if (kmh < 20) return 'Gentle Breeze';
  if (kmh < 30) return 'Moderate Wind';
  if (kmh < 40) return 'Fresh Wind';
  return 'Strong Wind';
}

export const WindSpeedTrends: React.FC<WindSpeedTrendsProps> = ({ hourly, timezone }) => {
  const { data, peakSpeed, peakTime, avgSpeed } = useMemo(() => {
    const slice = (hourly || []).slice(0, 24);
    if (slice.length === 0) {
      return {
        data: [] as WindPoint[],
        peakSpeed: 0,
        peakTime: '--',
        avgSpeed: 0,
      };
    }

    const points: WindPoint[] = slice.map((item, idx) => {
      const speed = Math.round(item.windSpeed || 0);
      return {
        time: idx === 0 ? 'Now' : formatTime(item.time, timezone),
        speed,
        condition: getWindLabel(speed),
      };
    });

    let maxPt = points[0];
    let total = 0;
    points.forEach((p) => {
      total += p.speed;
      if (p.speed > maxPt.speed) maxPt = p;
    });

    return {
      data: points,
      peakSpeed: maxPt.speed,
      peakTime: maxPt.time,
      avgSpeed: Math.round(total / points.length),
    };
  }, [hourly, timezone]);

  if (data.length === 0) {
    return (
      <section id="wind-speed-trends-section" className="space-y-2">
        <span className="weather-mono-label">24h Wind Speed Trends</span>
        <p className="text-xs text-white/60 italic">Hourly wind speed data is unavailable.</p>
      </section>
    );
  }

  return (
    <section id="wind-speed-trends-section" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="weather-mono-label">24h Wind Speed Trends</span>
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/70 tabular-nums">
          Peak <strong className="text-[#38BDF8]">{peakSpeed} km/h</strong> ({peakTime}) · Avg{' '}
          {avgSpeed} km/h
        </span>
      </div>

      <div className="h-36 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 6, left: -26, bottom: 0 }}>
            <defs>
              <linearGradient id="windTrendGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.38} />
                <stop offset="95%" stopColor="#38BDF8" stopOpacity={0.02} />
              </linearGradient>
            </defs>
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
              minTickGap={36}
            />
            <YAxis
              stroke="rgba(226,232,240,0.55)"
              fontSize={9}
              fontFamily="Space Mono, monospace"
              tickLine={false}
              axisLine={false}
              domain={[0, 'dataMax + 4']}
            />
            <ReferenceLine
              y={avgSpeed}
              stroke="#F2B866"
              strokeDasharray="3 3"
              strokeOpacity={0.75}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || !payload.length) return null;
                const pt = payload[0].payload as WindPoint;
                return (
                  <div className="bg-[#071120]/95 border border-white/18 text-white px-3 py-2 rounded-lg font-mono text-[11px] shadow-xl space-y-0.5">
                    <div className="text-[#38BDF8] text-[10px]">
                      {pt.time} · {pt.condition}
                    </div>
                    <div className="font-bold">{pt.speed} km/h</div>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="speed"
              stroke="#38BDF8"
              strokeWidth={2}
              fill="url(#windTrendGrad)"
              activeDot={{ r: 4, fill: '#F8FAFC', stroke: '#38BDF8', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};
