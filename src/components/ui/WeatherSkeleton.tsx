import React from 'react';
import { Card } from './Card';
import { Skeleton } from './Skeleton';

export const WeatherSkeleton: React.FC = () => {
  return (
    <div id="weather-skeleton-container" className="space-y-6 my-4 animate-fadeIn">
      {/* Hero Current Weather Skeleton */}
      <Card className="p-8 lg:p-10">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8">
          <div className="space-y-4 w-full lg:w-2/3">
            <div className="flex items-center gap-3">
              <Skeleton className="h-6 w-32 rounded-full" />
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>
            <Skeleton className="h-28 w-64 rounded-2xl" />
            <Skeleton className="h-6 w-48 rounded-lg" />
          </div>
          <Skeleton className="w-32 h-32 rounded-3xl shrink-0" />
        </div>
      </Card>

      {/* Hourly Forecast Skeleton */}
      <Card className="p-6">
        <Skeleton className="h-5 w-36 mb-4 rounded-lg" />
        <div className="flex gap-3 overflow-x-auto pb-2">
          {[1, 2, 3, 4, 5, 6, 7].map((i) => (
            <Skeleton key={i} className="h-28 min-w-[75px] rounded-2xl shrink-0" />
          ))}
        </div>
      </Card>

      {/* Grid & Chart Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <Skeleton className="h-5 w-40 mb-4 rounded-lg" />
          <Skeleton className="h-44 w-full rounded-2xl" />
        </Card>
        <Card className="p-6">
          <Skeleton className="h-5 w-40 mb-4 rounded-lg" />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
