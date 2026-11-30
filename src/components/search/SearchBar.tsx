import React, { useState, useEffect, useRef } from 'react';
import { Navigation, X, MapPin, Loader2, History, Search } from 'lucide-react';
import { useWeatherContext } from '../../context/WeatherContext';
import { useDebounce } from '../../hooks/useDebounce';
import { searchCities } from '../../services/geocodingService';
import { LocationItem } from '../../types/weather';

interface SearchBarProps {
  variant?: 'atmosphere' | 'light';
}

export const SearchBar: React.FC<SearchBarProps> = ({ variant = 'atmosphere' }) => {
  const {
    selectLocation,
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
    isLocating,
    requestCurrentLocation,
    locationError,
    clearLocationError,
  } = useWeatherContext();

  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 300);
  const [results, setResults] = useState<LocationItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const isAtmos = variant === 'atmosphere';

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.trim().length < 2) {
      setResults([]);
      setIsSearching(false);
      setSearchError(null);
      return;
    }

    let isMounted = true;
    setIsSearching(true);
    setSearchError(null);

    searchCities(debouncedQuery)
      .then((data) => {
        if (isMounted) {
          setResults(data);
          setIsOpen(true);
          setIsSearching(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setSearchError('Failed to search locations. Please check your network.');
          setIsSearching(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [debouncedQuery]);

  const handleSelectCity = (location: LocationItem) => {
    selectLocation(location, 'search');
    addRecentSearch(location);
    setQuery('');
    setResults([]);
    setIsOpen(false);
  };

  return (
    <div id="search-bar-wrapper" ref={dropdownRef} className="relative w-full z-30">
      <div
        className={
          isAtmos
            ? 'flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#071222]/52 backdrop-blur-xl border border-white/16 focus-within:border-[#F2B866]/70 transition-colors'
            : 'flex items-center gap-2 border-b-[1.5px] border-[#1A1A1A] pb-1.5 transition-colors focus-within:border-[#B28B67]'
        }
      >
        {isAtmos && <Search className="w-4 h-4 text-white/55 shrink-0" />}
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder="Search city or region..."
          className={
            isAtmos
              ? 'w-full bg-transparent text-sm text-white placeholder:text-white/55 focus:outline-none py-0.5 truncate'
              : 'w-full bg-transparent font-display text-xl text-[#1A1A1A] placeholder:text-[#1A1A1A]/40 focus:outline-none py-1 truncate'
          }
        />

        <div className="flex items-center gap-1 shrink-0">
          {isSearching && (
            <Loader2
              className={`w-4 h-4 animate-spin ${isAtmos ? 'text-[#F2B866]' : 'text-[#B28B67]'}`}
            />
          )}

          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setResults([]);
              }}
              className={`p-1.5 transition-colors cursor-pointer ${
                isAtmos
                  ? 'text-white/55 hover:text-white'
                  : 'text-[#1A1A1A]/50 hover:text-[#1A1A1A]'
              }`}
              title="Clear input"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              clearLocationError();
              requestCurrentLocation();
            }}
            disabled={isLocating}
            title="Use current GPS location"
            className={`px-2 py-1 rounded-lg font-mono text-[10px] uppercase tracking-[0.1em] disabled:opacity-40 flex items-center gap-1 transition-colors cursor-pointer shrink-0 ${
              isAtmos
                ? 'bg-white/10 hover:bg-white/18 text-white/85 hover:text-[#F2B866]'
                : 'text-[#1A1A1A]/65 hover:text-[#B28B67]'
            }`}
          >
            {isLocating ? (
              <Loader2 className={`w-3.5 h-3.5 animate-spin ${isAtmos ? 'text-[#F2B866]' : 'text-[#B28B67]'}`} />
            ) : (
              <Navigation className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">GPS</span>
          </button>
        </div>
      </div>

      {locationError && (
        <div
          className={`mt-2 text-xs flex items-center justify-between gap-2 px-3 py-2 rounded-lg border ${
            isAtmos
              ? 'border-[#F2B866]/45 bg-[#071222]/85 text-white backdrop-blur-xl'
              : 'border-[#B28B67]/40 bg-[#F0EEE9] text-[#1A1A1A]'
          }`}
        >
          <span>{locationError}</span>
          <button
            type="button"
            onClick={clearLocationError}
            className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
            title="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {isOpen && (results.length > 0 || recentSearches.length > 0 || searchError || (query.trim().length >= 2 && !isSearching)) && (
        <div
          className={
            isAtmos
              ? 'absolute top-full left-0 right-0 mt-1.5 bg-[#081529]/92 backdrop-blur-2xl border border-white/16 rounded-xl shadow-2xl max-h-80 overflow-y-auto z-50 divide-y divide-white/10'
              : 'absolute top-full left-0 right-0 mt-1 bg-[#FBFBF9] border border-[#1A1A1A]/15 shadow-xl max-h-80 overflow-y-auto z-50 divide-y divide-[#1A1A1A]/10'
          }
        >
          {results.length > 0 && (
            <div className="py-1">
              <div
                className={`font-mono text-[10px] uppercase tracking-[0.12em] px-3.5 py-2 ${
                  isAtmos ? 'text-white/50' : 'text-[#1A1A1A]/45'
                }`}
              >
                Search Results
              </div>
              {results.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => handleSelectCity(loc)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 transition-colors text-left cursor-pointer ${
                    isAtmos ? 'hover:bg-white/10' : 'hover:bg-[#F0EEE9]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <MapPin
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isAtmos ? 'text-[#F2B866]' : 'text-[#B28B67]'
                      }`}
                    />
                    <div className="min-w-0">
                      <div
                        className={`text-sm font-medium truncate ${
                          isAtmos ? 'text-white' : 'text-[#1A1A1A]'
                        }`}
                      >
                        {loc.name}
                      </div>
                      <div
                        className={`text-xs truncate ${
                          isAtmos ? 'text-white/60' : 'text-[#1A1A1A]/55'
                        }`}
                      >
                        {[loc.admin1, loc.country].filter(Boolean).join(', ')}
                      </div>
                    </div>
                  </div>
                  {loc.country_code && (
                    <span
                      className={`font-mono text-[10px] shrink-0 ml-2 ${
                        isAtmos ? 'text-white/50' : 'text-[#1A1A1A]/50'
                      }`}
                    >
                      {loc.country_code}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          {query.trim().length >= 2 && !isSearching && results.length === 0 && !searchError && (
            <div
              className={`p-4 text-center text-xs ${
                isAtmos ? 'text-white/65' : 'text-[#1A1A1A]/55'
              }`}
            >
              No results found for &quot;{query}&quot;
            </div>
          )}

          {searchError && (
            <div
              className={`p-4 text-center text-xs font-medium ${
                isAtmos ? 'text-rose-300' : 'text-rose-700'
              }`}
            >
              {searchError}
            </div>
          )}

          {recentSearches.length > 0 && results.length === 0 && (
            <div className="py-1">
              <div className="flex items-center justify-between px-3.5 py-2">
                <span
                  className={`font-mono text-[10px] uppercase tracking-[0.12em] flex items-center gap-1.5 ${
                    isAtmos ? 'text-white/55' : 'text-[#1A1A1A]/50'
                  }`}
                >
                  <History
                    className={`w-3 h-3 ${isAtmos ? 'text-[#F2B866]' : 'text-[#B28B67]'}`}
                  />{' '}
                  Recent Searches
                </span>
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  className={`font-mono text-[10px] uppercase tracking-[0.1em] cursor-pointer ${
                    isAtmos
                      ? 'text-white/55 hover:text-white'
                      : 'text-[#1A1A1A]/50 hover:text-[#1A1A1A]'
                  }`}
                >
                  Clear
                </button>
              </div>
              {recentSearches.map((rec) => (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => handleSelectCity(rec)}
                  className={`w-full flex items-center justify-between px-3.5 py-2 transition-colors text-left cursor-pointer ${
                    isAtmos ? 'hover:bg-white/10' : 'hover:bg-[#F0EEE9]'
                  }`}
                >
                  <div
                    className={`flex items-center gap-2 text-xs truncate ${
                      isAtmos ? 'text-white/85' : 'text-[#1A1A1A]/80'
                    }`}
                  >
                    <MapPin
                      className={`w-3 h-3 shrink-0 ${
                        isAtmos ? 'text-white/45' : 'text-[#1A1A1A]/40'
                      }`}
                    />
                    <span className="truncate">
                      {rec.name}, {[rec.admin1, rec.country].filter(Boolean).join(', ')}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
