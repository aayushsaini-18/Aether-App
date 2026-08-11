import React, { useState, useEffect, useRef } from 'react';
import { Globe, Plus, Trash2, Search, Sun, Moon, Loader2, MapPin, X } from 'lucide-react';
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
  { id: 1273294, name: 'New Delhi', country: 'India', country_code: 'IN', admin1: 'Delhi', timezone: 'Asia/Kolkata' },
];

interface WorldClockProps {
  is24Hour: boolean;
}

export const WorldClock: React.FC<WorldClockProps> = ({ is24Hour }) => {
  const [cities, setCities] = useLocalStorage<WorldClockCity[]>('aether_world_clocks', DEFAULT_WORLD_CLOCKS);
  const [now, setNow] = useState<Date>(new Date());
  
  // Search state
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<LocationItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Handle city search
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

  // Helper to compute local time string and day/night for a specific timezone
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

      // Get 24-hour hour for day/night check
      const h24Str = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        hour: 'numeric',
        hour12: false,
      }).format(now);
      const hour24 = parseInt(h24Str, 10);
      const isCityDay = hour24 >= 6 && hour24 < 18;

      // Compute relative offset in hours vs user local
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
      if (diffHours > 0) diffLabel = `+${diffHours}h ahead`;
      if (diffHours < 0) diffLabel = `${diffHours}h behind`;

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
    <section id="world-clock-section" className="space-y-4 my-4 sm:my-8 w-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 w-full">
        <div className="flex items-center gap-2">
          <Globe className="w-5 h-5 text-sky-400 shrink-0" />
          <h2 className="text-base sm:text-lg font-bold text-white tracking-wide">WORLD CLOCK</h2>
          <span className="text-xs text-white/50 font-medium">({cities.length} Cities)</span>
        </div>

        {/* Add City Trigger */}
        <button
          onClick={() => setShowSearch(!showSearch)}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer bg-sky-500/15 hover:bg-sky-500/25 border-sky-400/40 text-sky-300 shadow-sm min-h-[36px]"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add City</span>
        </button>
      </div>

      {/* Preset Quick Add Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none w-full">
        <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest shrink-0 mr-1">
          Quick Add:
        </span>
        {PRESET_SUGGESTIONS.map((preset) => {
          const isAdded = cities.some((c) => c.name.toLowerCase() === preset.name.toLowerCase());
          return (
            <button
              key={preset.id}
              disabled={isAdded}
              onClick={() => addCity(preset)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all shrink-0 cursor-pointer min-h-[32px] ${
                isAdded
                  ? 'bg-white/5 border-white/10 text-white/30 cursor-not-allowed'
                  : 'bg-white/[0.03] hover:bg-white/10 border-white/10 text-white/80'
              }`}
            >
              + {preset.name}
            </button>
          );
        })}
      </div>

      {/* Search Input Dropdown */}
      {showSearch && (
        <div ref={dropdownRef} className="relative w-full max-w-xl my-2 z-20">
          <div className="backdrop-blur-md px-3.5 py-2.5 flex items-center gap-2.5 border rounded-2xl bg-white/[0.04] border-white/10 text-white">
            {isSearching ? (
              <Loader2 className="w-4 h-4 text-sky-400 animate-spin shrink-0" />
            ) : (
              <Search className="w-4 h-4 text-white/40 shrink-0" />
            )}
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search world city (e.g. Paris, Sydney, Tokyo)..."
              className="w-full bg-transparent text-sm focus:outline-none text-white placeholder-white/40 font-semibold"
              autoFocus
            />
            {query && (
              <button onClick={() => setQuery('')} className="p-1 text-white/40 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Results list */}
          {searchResults.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 backdrop-blur-xl p-2 border rounded-2xl bg-[#090b13]/95 border-white/10 shadow-2xl z-30 divide-y divide-white/5">
              {searchResults.map((loc) => (
                <button
                  key={loc.id}
                  onClick={() => addCity(loc)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-left hover:bg-white/10 text-white transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <div>
                      <div className="text-sm font-bold">{loc.name}</div>
                      <div className="text-xs text-white/50">
                        {[loc.admin1, loc.country].filter(Boolean).join(', ')}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-sky-300 bg-white/5 px-2 py-0.5 rounded shrink-0">
                    {loc.timezone || 'UTC'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* World Clock Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 w-full">
        {cities.map((city) => {
          const { formattedTime, seconds, ampm, isCityDay, diffLabel } = getCityTimeData(city.timezone);

          return (
            <div
              key={city.id}
              className="glass p-3.5 sm:p-5 rounded-2xl border border-white/10 shadow-md relative group hover:border-sky-400/30 transition-all flex flex-col justify-between w-full"
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm sm:text-base font-bold text-white tracking-wide truncate">{city.name}</h3>
                  <p className="text-xs text-white/50 font-medium truncate">
                    {[city.admin1, city.country].filter(Boolean).join(', ')}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {/* Day / Night pill */}
                  <div
                    className={`p-1.5 rounded-full border ${
                      isCityDay
                        ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                        : 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300'
                    }`}
                    title={isCityDay ? 'Daytime in location' : 'Nighttime in location'}
                  >
                    {isCityDay ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  </div>

                  {/* Remove Button */}
                  <button
                    onClick={() => removeCity(city.id)}
                    className="p-1.5 rounded-full hover:bg-rose-500/20 text-white/30 hover:text-rose-400 transition-colors cursor-pointer min-w-[32px] min-h-[32px] flex items-center justify-center"
                    title={`Remove ${city.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Time Display */}
              <div className="pt-3 flex items-baseline justify-between w-full">
                <div className="flex items-baseline gap-1 font-mono">
                  <span className="text-2xl sm:text-4xl font-light text-white tracking-tight">
                    {formattedTime}
                  </span>
                  <span className="text-xs font-semibold text-sky-400">
                    :{seconds}
                  </span>
                  {ampm && (
                    <span className="text-[10px] sm:text-xs font-bold text-white/60 ml-0.5 sm:ml-1 uppercase">
                      {ampm}
                    </span>
                  )}
                </div>

                <span className="text-[10px] sm:text-[11px] font-semibold text-sky-300 bg-sky-500/10 px-2 sm:px-2.5 py-1 rounded-full border border-sky-400/20 shrink-0">
                  {diffLabel}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
