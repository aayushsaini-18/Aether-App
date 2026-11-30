import React from 'react';

export const WeatherSkeleton: React.FC = () => {
  return (
    <div id="weather-skeleton-container" className="space-y-6 flex-1 animate-fadeIn">
      {/* Hero Skeleton */}
      <div className="weather-glass p-7 sm:p-10 space-y-5">
        <div className="h-3 w-48 bg-white/15 rounded animate-pulse" />
        <div className="h-14 w-64 bg-white/15 rounded animate-pulse" />
        <div className="flex items-center gap-6">
          <div className="h-24 w-40 bg-white/15 rounded animate-pulse" />
          <div className="space-y-2.5">
            <div className="h-6 w-36 bg-white/15 rounded animate-pulse" />
            <div className="h-4 w-52 bg-white/10 rounded animate-pulse" />
          </div>
        </div>
      </div>

      {/* Hourly Strip Skeleton */}
      <div className="weather-glass p-5 sm:p-6">
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-3">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="h-24 bg-white/10 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>

      {/* Bento Grid Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 weather-glass p-6 space-y-4">
          <div className="h-4 w-36 bg-white/15 rounded animate-pulse" />
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-10 w-full bg-white/10 rounded animate-pulse" />
          ))}
        </div>
        <div className="lg:col-span-5 weather-glass p-6 space-y-4">
          <div className="h-4 w-40 bg-white/15 rounded animate-pulse" />
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-20 bg-white/10 rounded-xl animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
