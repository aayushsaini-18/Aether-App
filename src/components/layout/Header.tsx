import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useWeatherContext } from '../../context/WeatherContext';

export const Header: React.FC = () => {
  const { activeMode, setActiveMode, unit, toggleUnit, selectedLocation, locationMode } = useWeatherContext();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: 'weather' | 'clock' | 'locations'; label: string }[] = [
    { id: 'weather', label: 'Weather' },
    { id: 'clock', label: 'Clock' },
    { id: 'locations', label: 'Locations' },
  ];

  return (
    <header
      id="header-container"
      className="sticky top-0 z-50 w-full bg-[#071222]/45 backdrop-blur-xl border-b border-white/12 text-white"
    >
      <div className="max-w-[1380px] mx-auto px-5 sm:px-8 py-3.5 sm:py-4 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Editorial Wordmark */}
        <button
          type="button"
          onClick={() => setActiveMode('weather')}
          className="font-display font-semibold text-2xl sm:text-[1.85rem] tracking-[-0.01em] leading-none text-white whitespace-nowrap shrink-0 cursor-pointer hover:text-[#F2B866] transition-colors"
        >
          AETHER
        </button>

        {/* Zone 2: Clean Single-Line Nav Links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => {
            const isActive = activeMode === item.id;
            return (
              <button
                key={item.id}
                id={`${item.id}-mode-btn`}
                type="button"
                onClick={() => setActiveMode(item.id)}
                className={`text-xs font-semibold uppercase tracking-[0.12em] pb-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-white border-b-2 border-[#F2B866]'
                    : 'text-white/65 hover:text-white border-b-2 border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Temperature Unit Action (Desktop) */}
        <div className="hidden md:flex items-center shrink-0">
          <button
            id="unit-toggle-btn-desktop"
            type="button"
            onClick={toggleUnit}
            title="Switch between Celsius and Fahrenheit"
            className="font-mono text-xs tracking-[0.06em] px-3 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/14 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className={unit === 'celsius' ? 'font-bold text-[#F2B866]' : 'opacity-55'}>
              °C
            </span>
            <span className="mx-1.5 opacity-35">/</span>
            <span className={unit === 'fahrenheit' ? 'font-bold text-[#F2B866]' : 'opacity-55'}>
              °F
            </span>
          </button>
        </div>

        {/* Mobile Controls */}
        <div className="flex md:hidden items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleUnit}
            className="font-mono text-xs min-h-[40px] px-2.5 flex items-center text-white/90 hover:text-[#F2B866] cursor-pointer"
            title="Toggle °C / °F"
          >
            {unit === 'celsius' ? '°C / °F' : '°F / °C'}
          </button>

          <button
            id="mobile-menu-trigger"
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center border border-white/18 bg-white/8 rounded-lg text-white cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden border-t border-white/12 bg-[#071222]/92 backdrop-blur-2xl px-5 py-5 space-y-4"
          >
            <div className="flex flex-col divide-y divide-white/10">
              {navItems.map((item) => {
                const isActive = activeMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveMode(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`py-3 text-left text-xs font-semibold uppercase tracking-[0.12em] flex items-center justify-between cursor-pointer ${
                      isActive ? 'text-white' : 'text-white/60'
                    }`}
                  >
                    <span>{item.label}</span>
                    {isActive && <span className="font-mono text-[10px] text-[#F2B866]">Active</span>}
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs">
              <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-white/65">
                {selectedLocation.name} {locationMode === 'current' ? '· GPS' : ''}
              </span>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  window.dispatchEvent(new CustomEvent('open-aether-ai'));
                }}
                className="bg-[#F2B866] text-[#071120] px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-[0.14em] cursor-pointer"
              >
                Ask Aether AI
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
