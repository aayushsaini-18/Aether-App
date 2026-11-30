import React from 'react';
import { motion } from 'motion/react';
import { DigitalClockHero } from './DigitalClockHero';
import { AnalogClock } from './AnalogClock';
import { WorldClock } from './WorldClock';
import { ClockTools } from './ClockTools';
import { useLocalStorage } from '../../hooks/useLocalStorage';

const panelMotion = (delay: number) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.44, ease: [0.16, 1, 0.3, 1] as const, delay },
});

export const ClockDashboard: React.FC = () => {
  const [is24Hour, setIs24Hour] = useLocalStorage<boolean>('aether_clock_24h', false);

  const toggleFormat = () => {
    setIs24Hour(!is24Hour);
  };

  return (
    <div
      id="clock-dashboard-container"
      className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-8 py-6 grid grid-cols-1 lg:grid-cols-[1.2fr_1fr_1.2fr] gap-5 text-white"
    >
      {/* Column 1: Digital Hero & Analog Instrument */}
      <motion.section
        {...panelMotion(0)}
        className="weather-glass p-5 sm:p-8 flex flex-col gap-8"
      >
        <DigitalClockHero is24Hour={is24Hour} onToggleFormat={toggleFormat} />

        <div className="pt-6 border-t border-white/12 flex flex-col items-center gap-5">
          <span className="weather-mono-label self-start">Analog Instrument</span>
          <AnalogClock />
        </div>
      </motion.section>

      {/* Column 2: World Clock */}
      <motion.section
        {...panelMotion(0.08)}
        className="weather-glass p-5 sm:p-8 flex flex-col"
      >
        <WorldClock is24Hour={is24Hour} />
      </motion.section>

      {/* Column 3: Clock Tools (Stopwatch, Timer, Alarms) */}
      <motion.section
        {...panelMotion(0.16)}
        className="weather-glass p-5 sm:p-8 flex flex-col"
      >
        <ClockTools is24Hour={is24Hour} />
      </motion.section>
    </div>
  );
};
