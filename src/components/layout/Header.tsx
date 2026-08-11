import React, { useState } from 'react';
import { Thermometer, MapPin, CloudSun, Clock, Menu, X, Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useWeatherContext } from '../../context/WeatherContext';
import { AetherLogo } from '../common/AetherLogo';

export const Header: React.FC = () => {
  const { activeMode, setActiveMode, unit, toggleUnit, selectedLocation, locationMode } = useWeatherContext();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header
      id="header-container"
      className="sticky top-0 z-50 px-3 sm:px-6 lg:px-10 py-2 sm:py-3 border-b transition-all duration-300 backdrop-blur-2xl bg-[#091326]/85 border-white/10 text-white shadow-lg shadow-sky-950/30"
    >
      {/* 1. DESKTOP HEADER LAYOUT (md:grid) */}
      <div className="hidden md:grid max-w-7xl mx-auto grid-cols-3 items-center gap-2">
        {/* Brand Logo - LEFT */}
        <div id="brand-logo-desktop" className="flex items-center justify-start min-w-0">
          <AetherLogo size="md" showText={true} showTagline={true} />
        </div>

        {/* Top Mode Switcher - CENTER (Mathematically centered) */}
        <div id="mode-switcher-container-desktop" className="flex items-center justify-center min-w-0">
          <div className="flex items-center p-1 rounded-full bg-white/[0.04] border border-white/10 backdrop-blur-md shadow-inner">
            <button
              id="weather-mode-btn"
              onClick={() => setActiveMode('weather')}
              className={`relative px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-300 flex items-center gap-2 cursor-pointer ${
                activeMode === 'weather'
                  ? 'bg-gradient-to-r from-sky-500/30 to-blue-600/30 text-white border border-sky-400/50 shadow-md shadow-sky-500/20'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              <CloudSun className={`w-3.5 h-3.5 ${activeMode === 'weather' ? 'text-sky-400' : 'text-white/50'}`} />
              <span>Weather</span>
            </button>

            <button
              id="clock-mode-btn"
              onClick={() => setActiveMode('clock')}
              className={`relative px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-300 flex items-center gap-2 cursor-pointer ${
                activeMode === 'clock'
                  ? 'bg-gradient-to-r from-sky-500/30 to-blue-600/30 text-white border border-sky-400/50 shadow-md shadow-sky-500/20'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              <Clock className={`w-3.5 h-3.5 ${activeMode === 'clock' ? 'text-sky-400' : 'text-white/50'}`} />
              <span>Clock</span>
            </button>
          </div>
        </div>

        {/* Controls & Location Info - RIGHT */}
        <div id="header-right-info-desktop" className="flex items-center justify-end gap-2.5 min-w-0">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors bg-white/5 border-white/10 text-white/80 truncate max-w-[200px] lg:max-w-[260px]">
            <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span className="truncate">{selectedLocation.name}</span>
            {locationMode === 'current' && (
              <span className="text-[10px] font-bold text-sky-400 bg-sky-500/20 px-1.5 py-0.5 rounded-full uppercase tracking-wider shrink-0">
                GPS
              </span>
            )}
          </div>

          {/* Unit Toggle Button (for Weather) */}
          <button
            id="unit-toggle-btn-desktop"
            onClick={toggleUnit}
            aria-hidden={activeMode !== 'weather'}
            tabIndex={activeMode === 'weather' ? 0 : -1}
            className={`px-3 py-1.5 rounded-full border flex items-center gap-1.5 text-xs font-bold transition-all cursor-pointer bg-white/5 hover:bg-white/10 border-white/10 text-white shrink-0 ${
              activeMode === 'weather' ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none invisible'
            }`}
            title="Toggle °C / °F"
          >
            <Thermometer className="w-3.5 h-3.5 text-sky-400" />
            <span>{unit === 'celsius' ? '°C' : '°F'}</span>
          </button>
        </div>
      </div>

      {/* 2. MOBILE HEADER LAYOUT (md:hidden) */}
      <div className="flex md:hidden items-center justify-between w-full max-w-7xl mx-auto gap-1.5 sm:gap-2">
        {/* Brand Logo - LEFT */}
        <div id="brand-logo-mobile" className="flex items-center min-w-0 shrink">
          <AetherLogo size="sm" showText={true} showTagline={true} />
        </div>

        {/* Controls on FAR RIGHT: Unit Toggle (if Weather) + Menu Button */}
        <div id="mobile-header-actions" className="flex items-center gap-1.5 shrink-0">
          {activeMode === 'weather' && (
            <button
              onClick={toggleUnit}
              className="px-2.5 py-1.5 min-h-[38px] rounded-full border bg-white/5 hover:bg-white/10 border-white/10 text-white text-xs font-bold flex items-center gap-1 transition-all cursor-pointer active:scale-95"
              title="Toggle unit"
            >
              <Thermometer className="w-3.5 h-3.5 text-sky-400" />
              <span>{unit === 'celsius' ? '°C' : '°F'}</span>
            </button>
          )}

          <button
            id="mobile-menu-trigger"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="px-3 py-1.5 min-h-[38px] rounded-full border bg-white/10 hover:bg-white/20 border-white/20 text-white text-xs font-bold flex items-center gap-1.5 backdrop-blur-md shadow-md transition-all cursor-pointer active:scale-95"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? (
              <X className="w-4 h-4 text-sky-400" />
            ) : (
              <Menu className="w-4 h-4 text-sky-400" />
            )}
            <span>Menu</span>
          </button>
        </div>
      </div>

      {/* 3. MOBILE MENU DROPDOWN PANEL */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            {/* Full-viewport backdrop overlay with strong dark dimming and heavy backdrop blur */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 w-screen h-screen -top-0 -left-0 z-40 bg-[#020814]/70 backdrop-blur-xl md:hidden cursor-pointer"
            />

            {/* Sharp Glass Dropdown Card */}
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.97 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="absolute top-full right-3 left-3 mt-2 p-4 rounded-2xl bg-[#0a152b]/95 border border-white/15 backdrop-blur-3xl shadow-2xl shadow-sky-950/50 z-50 flex flex-col gap-3 text-white md:hidden overflow-hidden"
            >
              <div className="flex items-center justify-between pb-2 border-b border-white/10 text-[11px] font-bold tracking-wider text-white/50 uppercase">
                <span>Navigation &amp; Preferences</span>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 rounded-full text-white/60 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Mode Selection Cards */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    setActiveMode('weather');
                    setMobileMenuOpen(false);
                  }}
                  className={`p-3 rounded-xl border flex items-center justify-center gap-2 font-bold text-xs transition-all cursor-pointer ${
                    activeMode === 'weather'
                      ? 'bg-gradient-to-r from-sky-500/30 to-blue-600/30 text-white border-sky-400/50 shadow-lg shadow-sky-500/20'
                      : 'bg-white/5 border-white/10 text-white/70 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <CloudSun className={`w-4 h-4 ${activeMode === 'weather' ? 'text-sky-400' : 'text-white/50'}`} />
                  <span>Weather</span>
                </button>

                <button
                  onClick={() => {
                    setActiveMode('clock');
                    setMobileMenuOpen(false);
                  }}
                  className={`p-3 rounded-xl border flex items-center justify-center gap-2 font-bold text-xs transition-all cursor-pointer ${
                    activeMode === 'clock'
                      ? 'bg-gradient-to-r from-sky-500/30 to-blue-600/30 text-white border-sky-400/50 shadow-lg shadow-sky-500/20'
                      : 'bg-white/5 border-white/10 text-white/70 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Clock className={`w-4 h-4 ${activeMode === 'clock' ? 'text-sky-400' : 'text-white/50'}`} />
                  <span>Clock</span>
                </button>
              </div>

              {/* Current Location Row */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10 text-xs font-medium">
                <div className="flex items-center gap-2 min-w-0">
                  <MapPin className="w-4 h-4 text-sky-400 shrink-0" />
                  <span className="truncate font-semibold text-white">{selectedLocation.name}</span>
                </div>
                {locationMode === 'current' && (
                  <span className="text-[10px] font-bold text-sky-400 bg-sky-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0">
                    GPS
                  </span>
                )}
              </div>

              {/* Temperature Unit Row (for Weather) */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold">
                <div className="flex items-center gap-2">
                  <Thermometer className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>Temperature Unit</span>
                </div>
                <button
                  onClick={toggleUnit}
                  className="px-3 py-1 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-300 font-bold text-xs hover:bg-sky-500/30 transition-all cursor-pointer"
                >
                  {unit === 'celsius' ? '°C (Celsius)' : '°F (Fahrenheit)'}
                </button>
              </div>

              {/* AI Weather Assistant Active Item */}
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  window.dispatchEvent(new CustomEvent('open-aether-ai'));
                }}
                className="flex items-center justify-between p-3 rounded-xl bg-gradient-to-r from-sky-500/15 to-indigo-500/15 border border-sky-400/30 text-xs text-sky-200 font-semibold cursor-pointer hover:bg-sky-500/25 transition-all text-left"
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-sky-400 shrink-0 animate-pulse" />
                  <span>AI Weather Assistant</span>
                </div>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/30 text-sky-300">
                  Ask AI
                </span>
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
};

