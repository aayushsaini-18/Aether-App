import React from 'react';

export interface AetherLogoProps {
  /** Logo height/width variant */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Whether to render the brand text "AETHER" */
  showText?: boolean;
  /** Whether to render the tagline "WEATHER. TIME. INTELLIGENCE." */
  showTagline?: boolean;
  /** Horizontal or vertical stack layout */
  layout?: 'horizontal' | 'vertical';
  /** Extra container class */
  className?: string;
  /** Custom logo height in pixels (optional override) */
  customHeight?: number;
  /** Action onClick if interactive */
  onClick?: () => void;
}

export const AetherLogo: React.FC<AetherLogoProps> = ({
  size = 'md',
  showText = true,
  showTagline = true,
  layout = 'horizontal',
  className = '',
  customHeight,
  onClick,
}) => {
  // Sizing mappings for img mark
  const logoDimensions = {
    sm: {
      gap: 'gap-1.5 min-[360px]:gap-2 sm:gap-2.5',
      img: 'h-6 min-[360px]:h-7 sm:h-8',
      text: 'text-xs min-[360px]:text-sm sm:text-base',
      tagline: 'text-[5.5px] min-[340px]:text-[6.5px] min-[375px]:text-[7.5px] min-[410px]:text-[8.5px] sm:text-[9px] tracking-[0.06em] min-[340px]:tracking-[0.08em] min-[375px]:tracking-[0.12em] min-[410px]:tracking-[0.16em] sm:tracking-[0.22em]',
      taglineStyle: undefined,
    },
    md: {
      gap: 'gap-2.5 sm:gap-3',
      img: 'h-10 sm:h-12',
      text: 'text-lg sm:text-xl',
      tagline: 'text-[9px] sm:text-[10px] tracking-[0.22em]',
      taglineStyle: { letterSpacing: '0.22em' },
    },
    lg: {
      gap: 'gap-3',
      img: 'h-12 sm:h-16',
      text: 'text-2xl sm:text-3xl',
      tagline: 'text-[10px] sm:text-xs tracking-[0.25em]',
      taglineStyle: { letterSpacing: '0.25em' },
    },
    xl: {
      gap: 'gap-3.5',
      img: 'h-16 sm:h-20',
      text: 'text-3xl sm:text-4xl',
      tagline: 'text-xs sm:text-sm tracking-[0.28em]',
      taglineStyle: { letterSpacing: '0.28em' },
    },
  }[size];

  const imgStyle = customHeight ? { height: `${customHeight}px` } : {};

  return (
    <div
      id="aether-brand-identity"
      onClick={onClick}
      className={`inline-flex items-center group select-none ${
        logoDimensions.gap
      } ${
        onClick ? 'cursor-pointer' : ''
      } ${layout === 'vertical' ? 'flex-col text-center' : 'flex-row'} ${className}`}
    >
      {/* 1. PRIMARY AETHER PNG LOGO ASSET */}
      <img
        src="/aetherlogo.png"
        alt="AETHER Logo"
        style={imgStyle}
        className={`w-auto object-contain shrink-0 transition-transform duration-300 group-hover:scale-105 filter drop-shadow-[0_4px_16px_rgba(56,189,248,0.25)] ${
          !customHeight ? logoDimensions.img : ''
        }`}
      />

      {/* 2. BRAND NAME & TAGLINE TYPOGRAPHY */}
      {(showText || showTagline) && (
        <div className={`flex flex-col min-w-0 ${layout === 'vertical' ? 'items-center' : 'items-start'}`}>
          {showText && (
            <span
              className={`font-['Outfit'] font-black uppercase tracking-[0.24em] leading-none text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-sky-200 transition-all group-hover:to-sky-400 ${logoDimensions.text}`}
              style={{ textShadow: '0 2px 10px rgba(2,132,199,0.15)' }}
            >
              AETHER
            </span>
          )}

          {showTagline && (
            <span
              className={`font-['Outfit'] font-semibold uppercase text-sky-300/80 dark:text-sky-300/90 leading-tight mt-0.5 whitespace-nowrap ${logoDimensions.tagline}`}
              style={logoDimensions.taglineStyle}
            >
              WEATHER. TIME. INTELLIGENCE.
            </span>
          )}
        </div>
      )}
    </div>
  );
};
