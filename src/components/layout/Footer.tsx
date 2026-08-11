import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer
      id="footer-container"
      className="relative z-20 w-full mt-10 py-6 sm:py-8 px-4 border-t border-slate-200/80 dark:border-white/10 transition-colors duration-300 bg-slate-50/40 dark:bg-[#060d1b]/50 backdrop-blur-md"
    >
      <div className="max-w-2xl mx-auto flex flex-col items-center justify-center text-center space-y-3.5">
        {/* Brand Section: Logo + Title + Tagline */}
        <div className="flex flex-col items-center justify-center space-y-1">
          <img
            src="/aetherlogo.png"
            alt="AETHER Logo"
            className="h-6 sm:h-7 w-auto object-contain filter drop-shadow-[0_2px_10px_rgba(56,189,248,0.25)] transition-transform duration-300 hover:scale-105"
          />
          <h2 className="font-['Outfit'] font-black text-base sm:text-lg tracking-[0.24em] uppercase text-slate-900 dark:text-white leading-tight">
            AETHER
          </h2>
          <p className="font-['Outfit'] font-semibold text-[9px] sm:text-[10.5px] tracking-[0.22em] uppercase text-sky-600 dark:text-sky-400/90">
            WEATHER. TIME. INTELLIGENCE.
          </p>
        </div>

        {/* Data Attribution */}
        <div>
          <a
            href="https://open-meteo.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] sm:text-xs font-medium text-slate-500 hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-300 transition-colors duration-200"
          >
            Weather data by Open-Meteo
          </a>
        </div>

        {/* Legal & Credits */}
        <div className="flex flex-col items-center justify-center space-y-0.5 pt-2 border-t border-slate-200/60 dark:border-white/10 w-full max-w-xs">
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
            © 2026 AETHER. All rights reserved.
          </p>
          <a
            href="https://www.instagram.com/built.by.aayush/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] sm:text-xs font-semibold text-slate-700 hover:text-sky-600 dark:text-slate-300 dark:hover:text-sky-400 transition-colors duration-200"
          >
            Designed &amp; Developed by Aayush Saini
          </a>
        </div>
      </div>
    </footer>
  );
};
