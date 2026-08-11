import React from 'react';
import { DigitalClockHero } from './DigitalClockHero';
import { AnalogClock } from './AnalogClock';
import { WorldClock } from './WorldClock';
import { ClockTools } from './ClockTools';
import { useLocalStorage } from '../../hooks/useLocalStorage';

export const ClockDashboard: React.FC = () => {
  const [is24Hour, setIs24Hour] = useLocalStorage<boolean>('aether_clock_24h', false);

  const toggleFormat = () => {
    setIs24Hour(!is24Hour);
  };

  return (
    <div id="clock-dashboard-container" className="space-y-4 sm:space-y-8 animate-fade-in pb-12 relative z-10 w-full max-w-full">
      
      {/* Top Hero: Digital Time + Analog Instrument Clock */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 items-stretch w-full">
        <div className="lg:col-span-2 w-full">
          <DigitalClockHero is24Hour={is24Hour} onToggleFormat={toggleFormat} />
        </div>
        
        <div className="glass p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-white/10 shadow-2xl backdrop-blur-2xl flex flex-col items-center justify-center relative overflow-hidden w-full">
          <div className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-3">
            ANALOG INSTRUMENT
          </div>
          <AnalogClock />
        </div>
      </div>

      {/* World Clock Section */}
      <WorldClock is24Hour={is24Hour} />

      {/* Clock Tools Section (Stopwatch, Timer, Alarms) */}
      <ClockTools is24Hour={is24Hour} />

    </div>
  );
};
