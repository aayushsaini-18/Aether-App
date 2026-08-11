import React, { useState, useEffect } from 'react';
import { Sun, Moon, Globe, MapPin, Calendar, Clock as ClockIcon } from 'lucide-react';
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

  // Format hours, minutes, seconds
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

  // Day or Night determination
  const isDay = hoursRaw >= 6 && hoursRaw < 18;

  // Date String
  const dateFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(time);

  // Timezone Details
  const systemTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local';
  let tzLongName = '';
  try {
    const formattedTZ = new Intl.DateTimeFormat('en-US', {
      timeZoneName: 'long',
    }).format(time);
    tzLongName = formattedTZ.split(', ').pop() || systemTimezone;
  } catch {
    tzLongName = systemTimezone;
  }

  // Offset
  const offsetMin = -time.getTimezoneOffset();
  const offsetHours = Math.floor(Math.abs(offsetMin) / 60);
  const offsetMins = Math.abs(offsetMin) % 60;
  const offsetSign = offsetMin >= 0 ? '+' : '-';
  const utcOffsetStr = `UTC${offsetSign}${offsetHours.toString().padStart(2, '0')}:${offsetMins.toString().padStart(2, '0')}`;

  return (
    <section id="digital-clock-hero" className="relative py-1 sm:py-6 z-10 w-full">
      <div className="glass p-3.5 sm:p-8 lg:p-10 rounded-2xl sm:rounded-3xl border border-white/10 shadow-2xl relative overflow-hidden backdrop-blur-2xl w-full">
        {/* Subtle ambient light glow */}
        <div
          className={`absolute -top-24 -right-24 w-72 h-72 rounded-full blur-[100px] pointer-events-none transition-colors duration-1000 ${
            isDay ? 'bg-amber-500/15' : 'bg-indigo-500/15'
          }`}
        />

        <div className="flex flex-col lg:flex-row items-center justify-between gap-6 sm:gap-8 relative z-10 w-full">
          
          {/* Main Time Display */}
          <div className="flex flex-col items-center lg:items-start text-center lg:text-left space-y-3 sm:space-y-4 max-w-2xl w-full">
            
            {/* Top Badges: Day/Night + 12h/24h toggle */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 sm:gap-2.5 max-w-full">
              
              {/* Day / Night Indicator */}
              <div
                className={`flex items-center gap-1.5 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold border transition-all ${
                  isDay
                    ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                    : 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300'
                }`}
              >
                {isDay ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-amber-400" />
                    <span>DAYTIME</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5 text-indigo-400" />
                    <span>NIGHTTIME</span>
                  </>
                )}
              </div>

              {/* Location Tag */}
              <div className="flex items-center gap-1.5 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold border bg-white/5 border-white/10 text-white/80 max-w-full truncate">
                <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span className="truncate">{selectedLocation?.name || 'Local Time'}</span>
              </div>

              {/* Format Switcher Pill */}
              <button
                onClick={onToggleFormat}
                className="flex items-center gap-1.5 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold border bg-sky-500/15 hover:bg-sky-500/25 border-sky-400/40 text-sky-300 transition-all cursor-pointer shadow-sm"
                title="Click to toggle 12-hour or 24-hour time format"
              >
                <ClockIcon className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>{is24Hour ? '24-HOUR FORMAT' : '12-HOUR FORMAT'}</span>
              </button>
            </div>

            {/* Giant Digital Clock Numbers */}
            <div className="pt-1 sm:pt-2 flex flex-wrap items-baseline justify-center lg:justify-start tracking-tight w-full">
              <span className="text-5xl sm:text-[105px] lg:text-[120px] font-extralight leading-none text-white drop-shadow-2xl font-mono">
                {hoursDisplay}:{minutes}
              </span>
              <span className="text-xl sm:text-4xl font-light text-sky-400 ml-1.5 sm:ml-2 font-mono">
                :{seconds}
              </span>
              {!is24Hour && (
                <span className="text-lg sm:text-2xl font-bold text-white/70 ml-2 sm:ml-3 tracking-widest uppercase align-top">
                  {ampm}
                </span>
              )}
            </div>

            {/* Date Display */}
            <div className="flex items-center gap-2 text-xs sm:text-base font-semibold text-white/80">
              <Calendar className="w-4 h-4 text-sky-400 shrink-0" />
              <span>{dateFormatted}</span>
            </div>

            {/* Timezone Information */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-1.5 sm:gap-2 pt-1 text-[11px] sm:text-xs text-white/60 font-medium max-w-full">
              <span className="flex items-center gap-1.5 bg-white/[0.03] px-2.5 py-1 rounded-xl border border-white/5 max-w-full truncate">
                <Globe className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span className="truncate">{tzLongName}</span>
              </span>
              <span className="bg-white/[0.03] px-2.5 py-1 rounded-xl border border-white/5 font-mono text-sky-300">
                {utcOffsetStr}
              </span>
            </div>

          </div>

        </div>
      </div>
    </section>
  );
};
