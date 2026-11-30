import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer
      id="footer-container"
      className="relative z-20 w-full border-t border-white/12 bg-[#06101F]/55 backdrop-blur-xl px-5 sm:px-8 py-4 text-white"
    >
      <div className="max-w-[1380px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="font-mono text-[0.65rem] tracking-[0.14em] uppercase text-white/55">
          Weather · Time · Intelligence
        </div>

        <button
          id="footer-ask-ai-btn"
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('open-aether-ai'))}
          className="bg-[#F2B866] text-[#071120] hover:bg-[#F7CA86] px-6 py-2.5 rounded-lg text-[0.7rem] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-md"
        >
          Ask Aether AI
        </button>

        <div className="flex items-center gap-2 text-[0.65rem] text-white/60 uppercase tracking-[0.1em]">
          <span>© 2026 AETHER</span>
          <span aria-hidden="true">·</span>
          <a
            href="https://open-meteo.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#F2B866] transition-colors"
          >
            Data via Open-Meteo
          </a>
        </div>
      </div>
    </footer>
  );
};
