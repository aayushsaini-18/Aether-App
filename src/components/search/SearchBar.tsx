import React, { useState, useEffect, useRef } from 'react';
import { Search, Navigation, X, MapPin, Loader2, History } from 'lucide-react';
import { useWeatherContext } from '../../context/WeatherContext';
import { useDebounce } from '../../hooks/useDebounce';
import { searchCities } from '../../services/geocodingService';
import { LocationItem } from '../../types/weather';

export const SearchBar: React.FC = () => {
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

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch geocoding search results when debounced query changes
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
    <div id="search-bar-wrapper" ref={dropdownRef} className="relative w-full my-2.5 sm:my-4 z-30">
      <div className="backdrop-blur-md px-3.5 sm:px-4 py-2.5 sm:py-3 flex items-center gap-2.5 sm:gap-3 border rounded-2xl transition-all focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-500/20 bg-white/[0.04] border-white/10 text-white shadow-xl min-h-[46px]">
        {isSearching ? (
          <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 text-sky-400 animate-spin shrink-0" />
        ) : (
          <Search className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 text-white/40" />
        )}

        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder="Search city, region or country..."
          className="w-full bg-transparent text-xs sm:text-sm focus:outline-none text-white placeholder-white/40 font-semibold truncate"
        />

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {query && (
            <button
              onClick={() => {
                setQuery('');
                setResults([]);
              }}
              className="p-1 rounded-full transition-colors hover:bg-white/10 text-white/50 cursor-pointer min-w-[28px] min-h-[28px] flex items-center justify-center"
              title="Clear input"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <button
            onClick={() => {
              clearLocationError();
              requestCurrentLocation();
            }}
            disabled={isLocating}
            title="Use current GPS location"
            className="p-2 min-w-[36px] min-h-[36px] bg-sky-500/15 hover:bg-sky-500/25 text-sky-400 rounded-xl transition-all disabled:opacity-50 flex items-center justify-center border border-sky-500/30 cursor-pointer shrink-0 active:scale-95"
          >
            {isLocating ? (
              <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
            ) : (
              <Navigation className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {locationError && (
        <div className="mt-2 text-xs flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl border bg-amber-950/40 border-amber-800/40 text-amber-200 shadow-sm">
          <span className="font-semibold">{locationError}</span>
          <button
            onClick={clearLocationError}
            className="p-1 hover:opacity-75 font-bold"
            title="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Dropdown for Search Results / History */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 backdrop-blur-xl p-3 border rounded-2xl shadow-2xl max-h-80 overflow-y-auto z-50 divide-y bg-[#090b13]/95 border-white/10 divide-white/5 text-white">
          {results.length > 0 && (
            <div className="pb-2">
              <div className="text-[10px] font-bold uppercase tracking-widest px-3 py-1 text-white/40">
                Search Results
              </div>
              {results.map((loc) => (
                <button
                  key={loc.id}
                  onClick={() => handleSelectCity(loc)}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors text-left group cursor-pointer hover:bg-white/10"
                >
                  <div className="flex items-center gap-2.5">
                    <MapPin className="w-4 h-4 text-sky-400 group-hover:scale-110 transition-transform" />
                    <div>
                      <div className="text-sm font-bold text-white">{loc.name}</div>
                      <div className="text-xs text-white/50 font-medium">
                        {[loc.admin1, loc.country].filter(Boolean).join(', ')}
                      </div>
                    </div>
                  </div>
                  {loc.country_code && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded text-white/40 bg-white/5 font-semibold">
                      {loc.country_code}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          {query.trim().length >= 2 && !isSearching && results.length === 0 && !searchError && (
            <div className="p-4 text-center text-xs text-white/50 font-medium">
              No results found for &quot;{query}&quot;
            </div>
          )}

          {searchError && (
            <div className="p-4 text-center text-xs text-rose-400 font-semibold">{searchError}</div>
          )}

          {recentSearches.length > 0 && results.length === 0 && (
            <div className="pt-2">
              <div className="flex items-center justify-between px-3 py-1 mb-1">
                <span className="text-[10px] font-bold uppercase tracking-widest flex items-center gap-1 text-white/40">
                  <History className="w-3 h-3 text-sky-400" /> Recent Searches
                </span>
                <button
                  onClick={clearRecentSearches}
                  className="text-[10px] font-bold transition-colors text-white/40 hover:text-white cursor-pointer"
                >
                  Clear
                </button>
              </div>
              {recentSearches.map((rec) => (
                <button
                  key={rec.id}
                  onClick={() => handleSelectCity(rec)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl transition-colors text-left cursor-pointer hover:bg-white/10"
                >
                  <div className="flex items-center gap-2.5 text-xs font-semibold text-white/80">
                    <MapPin className="w-3.5 h-3.5 text-white/40" />
                    <span>{rec.name}, {[rec.admin1, rec.country].filter(Boolean).join(', ')}</span>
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
