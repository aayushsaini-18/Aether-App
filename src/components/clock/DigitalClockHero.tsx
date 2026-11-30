import React, { useState, useEffect } from 'react';
import { useWeatherContext } from '../../context/WeatherContext';

interface DigitalClockHeroProps {
  is24Hour: boolean;
  onToggleFormat: () => void;
}

export const DigitalClockHero: React.FC<DigitalClockHeroProps> = ({
  is24Hour,
  onToggleFormat,
}) => {
  const { selectedLocation } = useWeatherContext();
  const [time, setTime] = useState<Date>(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const hoursRaw = time.getHours();
  const minutes = time.getMinutes().toString().padStart(2, '0');
  const seconds = time.getSeconds().toString().padStart(2, '0');

  let hoursDisplay = '';
  let ampm = '';

  if (is24Hour) {
    hoursDisplay = hoursRaw.toString().padStart(2, '0');
  } else {
    const h12 = hoursRaw % 12 || 12;
    hoursDisplay = h12.toString().padStart(2, '0');
    ampm = hoursRaw >= 12 ? 'PM' : 'AM';
  }

  const isDay = hoursRaw >= 6 && hoursRaw < 18;

  const dateFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(time);

  const systemTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local';
  const offsetMin = -time.getTimezoneOffset();
  const offsetHours = Math.floor(Math.abs(offsetMin) / 60);
  const offsetMins = Math.abs(offsetMin) % 60;
  const offsetSign = offsetMin >= 0 ? '+' : '-';
  const utcOffsetStr = `UTC${offsetSign}${offsetHours.toString().padStart(2, '0')}:${offsetMins.toString().padStart(2, '0')}`;

  return (
    <section id="digital-clock-hero" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="weather-mono-label mb-0">
          Chronometry · {isDay ? 'Daytime' : 'Nighttime'} · {selectedLocation?.name || 'Local'}
        </span>

        <button
          type="button"
          onClick={onToggleFormat}
          className="font-mono text-[10px] uppercase tracking-[0.12em] px-3 py-1.5 bg-white/[0.07] hover:bg-white/[0.14] border border-white/18 hover:border-[#F2B866]/70 rounded-lg text-white/90 transition-all cursor-pointer"
        >
          {is24Hour ? '24-Hour Format' : '12-Hour Format'}
        </button>
      </div>

      <div className="py-2 flex flex-wrap items-baseline gap-2 tabular-nums">
        <span className="font-display font-light text-6xl sm:text-[6.2rem] xl:text-[7.2rem] leading-none tracking-[-0.04em] text-white weather-hero-text-shadow">
          {hoursDisplay}:{minutes}
        </span>
        <span className="font-mono text-2xl sm:text-3xl text-[#F2B866]">:{seconds}</span>
        {!is24Hour && (
          <span className="font-mono text-sm sm:text-lg uppercase tracking-[0.15em] text-white/60 ml-2">
            {ampm}
          </span>
        )}
      </div>

      <div className="pt-4 border-t border-white/12 flex flex-wrap items-center justify-between gap-3 text-xs">
        <span className="text-white/95 font-medium">{dateFormatted}</span>
        <span className="font-mono text-[11px] text-white/60">
          {systemTimezone} · {utcOffsetStr}
        </span>
      </div>
    </section>
  );
};
