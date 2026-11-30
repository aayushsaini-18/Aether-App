import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Trash2, Search, Sun, Moon, Loader2, MapPin, X } from 'lucide-react';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { searchCities } from '../../services/geocodingService';
import { LocationItem } from '../../types/weather';

export interface WorldClockCity {
  id: number;
  name: string;
  country: string;
  country_code?: string;
  admin1?: string;
  timezone: string;
}

const DEFAULT_WORLD_CLOCKS: WorldClockCity[] = [
  { id: 2643743, name: 'London', country: 'United Kingdom', country_code: 'GB', timezone: 'Europe/London' },
  { id: 5128581, name: 'New York', country: 'United States', country_code: 'US', admin1: 'New York', timezone: 'America/New_York' },
  { id: 1850147, name: 'Tokyo', country: 'Japan', country_code: 'JP', timezone: 'Asia/Tokyo' },
  { id: 292223, name: 'Dubai', country: 'United Arab Emirates', country_code: 'AE', timezone: 'Asia/Dubai' },
  { id: 1273294, name: 'New Delhi', country: 'India', country_code: 'IN', admin1: 'Delhi', timezone: 'Asia/Kolkata' },
];

const PRESET_SUGGESTIONS: WorldClockCity[] = [
  { id: 2643743, name: 'London', country: 'United Kingdom', country_code: 'GB', timezone: 'Europe/London' },
  { id: 5128581, name: 'New York', country: 'United States', country_code: 'US', admin1: 'New York', timezone: 'America/New_York' },
  { id: 1850147, name: 'Tokyo', country: 'Japan', country_code: 'JP', timezone: 'Asia/Tokyo' },
  { id: 292223, name: 'Dubai', country: 'United Arab Emirates', country_code: 'AE', timezone: 'Asia/Dubai' },
  { id: 1880252, name: 'Singapore', country: 'Singapore', country_code: 'SG', timezone: 'Asia/Singapore' },
  { id: 2147714, name: 'Sydney', country: 'Australia', country_code: 'AU', timezone: 'Australia/Sydney' },
];

interface WorldClockProps {
  is24Hour: boolean;
}

export const WorldClock: React.FC<WorldClockProps> = ({ is24Hour }) => {
  const [cities, setCities] = useLocalStorage<WorldClockCity[]>('aether_world_clocks', DEFAULT_WORLD_CLOCKS);
  const [now, setNow] = useState<Date>(new Date());

  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<LocationItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!query.trim() || query.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await searchCities(query.trim(), 5);
        setSearchResults(results);
      } catch (err) {
        console.error('World clock search error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const addCity = (item: WorldClockCity | LocationItem) => {
    const newCity: WorldClockCity = {
      id: item.id || Date.now(),
      name: item.name,
      country: item.country || '',
      country_code: item.country_code,
      admin1: item.admin1,
      timezone: item.timezone || 'UTC',
    };

    setCities((prev) => {
      if (prev.some((c) => c.name.toLowerCase() === newCity.name.toLowerCase())) {
        return prev;
      }
      return [...prev, newCity];
    });

    setQuery('');
    setSearchResults([]);
    setShowSearch(false);
  };

  const removeCity = (id: number) => {
    setCities((prev) => prev.filter((c) => c.id !== id));
  };

  const getCityTimeData = (timezone: string) => {
    try {
      const timeFormatter = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: !is24Hour,
      });

      const parts = timeFormatter.formatToParts(now);
      let hourVal = 0;
      let minuteVal = '';
      let secondVal = '';
      let dayPeriod = '';

      parts.forEach((p) => {
        if (p.type === 'hour') hourVal = parseInt(p.value, 10);
        if (p.type === 'minute') minuteVal = p.value;
        if (p.type === 'second') secondVal = p.value;
        if (p.type === 'dayPeriod') dayPeriod = p.value;
      });

      const h24Str = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        hour: 'numeric',
        hour12: false,
      }).format(now);
      const hour24 = parseInt(h24Str, 10);
      const isCityDay = hour24 >= 6 && hour24 < 18;

      const cityDateStr = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        hour12: false,
      }).format(now);

      const localDateStr = new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        hour12: false,
      }).format(now);

      const cityTime = new Date(cityDateStr).getTime();
      const localTime = new Date(localDateStr).getTime();
      const diffHours = Math.round((cityTime - localTime) / (1000 * 60 * 60));

      let diffLabel = 'Same time';
      if (diffHours > 0) diffLabel = `+${diffHours}h`;
      if (diffHours < 0) diffLabel = `${diffHours}h`;

      return {
        formattedTime: `${hourVal.toString().padStart(2, '0')}:${minuteVal}`,
        seconds: secondVal,
        ampm: dayPeriod,
        isCityDay,
        diffLabel,
      };
    } catch {
      return {
        formattedTime: '--:--',
        seconds: '00',
        ampm: '',
        isCityDay: true,
        diffLabel: 'Local',
      };
    }
  };

  return (
    <section id="world-clock-section" className="space-y-5 w-full">
      <div className="flex items-center justify-between gap-3">
        <span className="weather-mono-label mb-0">World Clock ({cities.length})</span>
        <button
          type="button"
          onClick={() => setShowSearch(!showSearch)}
          className="font-mono text-[10px] uppercase tracking-[0.12em] px-3 py-1.5 bg-white/[0.07] hover:bg-white/[0.14] border border-white/18 hover:border-[#F2B866]/70 rounded-lg text-white flex items-center gap-1 cursor-pointer transition-all"
        >
          <Plus className="w-3 h-3 text-[#F2B866]" />
          <span>Add City</span>
        </button>
      </div>

      {/* Quick Add Atmospheric Links */}
      <div className="flex items-center gap-x-2.5 gap-y-1 flex-wrap text-xs">
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/45">
          Quick Add:
        </span>
        {PRESET_SUGGESTIONS.map((preset) => {
          const isAdded = cities.some((c) => c.name.toLowerCase() === preset.name.toLowerCase());
          return (
            <button
              key={preset.id}
              type="button"
              disabled={isAdded}
              onClick={() => addCity(preset)}
              className={`font-mono text-[11px] transition-colors ${
                isAdded
                  ? 'text-white/25 cursor-not-allowed'
                  : 'text-white/75 hover:text-[#F2B866] cursor-pointer'
              }`}
            >
              +{preset.name}
            </button>
          );
        })}
      </div>

      <AnimatePresence>
        {showSearch && (
          <motion.div
            ref={dropdownRef}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="relative w-full z-20"
          >
            <div className="flex items-center gap-2 border-b border-white/30 focus-within:border-[#F2B866] pb-1.5 transition-colors">
              {isSearching ? (
                <Loader2 className="w-4 h-4 text-[#F2B866] animate-spin shrink-0" />
              ) : (
                <Search className="w-4 h-4 text-white/50 shrink-0" />
              )}
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search world city..."
                className="w-full bg-transparent text-sm focus:outline-none text-white placeholder:text-white/40"
                autoFocus
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="p-1 text-white/45 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-[#081529]/95 backdrop-blur-2xl border border-white/18 rounded-xl shadow-2xl z-30 divide-y divide-white/10 overflow-hidden">
                {searchResults.map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => addCity(loc)}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 text-left hover:bg-white/[0.08] text-white transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <MapPin className="w-3.5 h-3.5 text-[#F2B866] shrink-0" />
                      <div>
                        <div className="text-sm font-medium text-white">{loc.name}</div>
                        <div className="text-xs text-white/55">
                          {[loc.admin1, loc.country].filter(Boolean).join(', ')}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono text-[10px] text-white/50 shrink-0">
                      {loc.timezone || 'UTC'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* World Clock Hairline List */}
      <ul className="divide-y divide-white/10">
        {cities.map((city, idx) => {
          const { formattedTime, seconds, ampm, isCityDay, diffLabel } = getCityTimeData(city.timezone);

          return (
            <motion.li
              key={city.id}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.28, delay: idx * 0.04 }}
              className="py-4 px-2 -mx-2 rounded-xl flex items-center justify-between gap-3 group hover:bg-white/[0.05] transition-colors"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  {isCityDay ? (
                    <Sun className="w-3.5 h-3.5 text-[#F2B866] shrink-0" />
                  ) : (
                    <Moon className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                  )}
                  <h3 className="font-display text-xl font-semibold text-white truncate">
                    {city.name}
                  </h3>
                </div>
                <p className="font-mono text-[10px] text-white/55 mt-0.5 truncate">
                  {[city.admin1, city.country].filter(Boolean).join(', ')} · {diffLabel}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="font-mono text-right tabular-nums">
                  <span className="text-lg font-bold text-white">{formattedTime}</span>
                  <span className="text-xs text-[#F2B866]">:{seconds}</span>
                  {ampm && (
                    <span className="text-[10px] text-white/55 ml-1 uppercase">{ampm}</span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => removeCity(city.id)}
                  className="p-1 text-white/30 hover:text-rose-300 transition-colors cursor-pointer"
                  title={`Remove ${city.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.li>
          );
        })}
      </ul>
    </section>
  );
};
