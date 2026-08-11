import React from 'react';
import { ClockAtmosphericEnvironment } from './ClockAtmosphericEnvironment';

interface ClockBackgroundProps {
  locationTimezone?: string;
}

export const ClockBackground: React.FC<ClockBackgroundProps> = ({ locationTimezone }) => {
  return (
    <div
      id="clock-ambient-background"
      className="fixed inset-0 pointer-events-none -z-50 overflow-hidden"
    >
      <ClockAtmosphericEnvironment locationTimezone={locationTimezone} />
    </div>
  );
};
