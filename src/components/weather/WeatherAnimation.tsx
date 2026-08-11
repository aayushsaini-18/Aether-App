import React from 'react';

export type WeatherAnimationType =
  | 'sun'
  | 'clouds'
  | 'fog'
  | 'rain'
  | 'heavy-rain'
  | 'thunder'
  | 'snow'
  | 'night'
  | 'night-rain'
  | 'night-clouds'
  | 'night-snow';

interface WeatherAnimationProps {
  type: WeatherAnimationType;
}

export const WeatherAnimation: React.FC<WeatherAnimationProps> = ({ type }) => {
  return (
    <div
      id="weather-ambient-animation-layer"
      className="absolute inset-0 pointer-events-none overflow-hidden z-0 motion-reduce:hidden"
      aria-hidden="true"
    >
      {/* 1. SUN / CLEAR DAY */}
      {type === 'sun' && (
        <>
          <div className="absolute -top-32 -right-32 w-[700px] h-[700px] bg-amber-400/25 rounded-full blur-[140px] animate-sun-pulse" />
          <div className="absolute top-24 right-1/4 w-[500px] h-[500px] bg-sky-400/20 rounded-full blur-[120px] animate-float-slow" />
          <div className="absolute top-1/3 left-10 w-[350px] h-[350px] bg-amber-200/15 rounded-full blur-[100px] animate-pulse-subtle" />
        </>
      )}

      {/* 2. CLOUDS / OVERCAST */}
      {(type === 'clouds' || type === 'night-clouds') && (
        <>
          <div className="absolute top-8 -left-28 w-[700px] h-[260px] bg-slate-400/15 rounded-full blur-[100px] animate-cloud-drift" />
          <div
            className="absolute top-36 right-0 w-[800px] h-[320px] bg-sky-500/10 rounded-full blur-[130px] animate-cloud-drift"
            style={{ animationDelay: '-8s' }}
          />
          <div
            className="absolute top-2/3 -left-10 w-[600px] h-[220px] bg-indigo-500/10 rounded-full blur-[110px] animate-cloud-drift"
            style={{ animationDelay: '-14s' }}
          />
        </>
      )}

      {/* 3. FOG */}
      {type === 'fog' && (
        <div className="absolute inset-0 bg-gradient-to-b from-slate-400/20 via-sky-500/10 to-transparent blur-3xl animate-pulse-subtle" />
      )}

      {/* 4. RAIN / NIGHT-RAIN / THUNDER */}
      {(type === 'rain' || type === 'heavy-rain' || type === 'night-rain' || type === 'thunder') && (
        <div className="absolute inset-0">
          {/* Enhanced Ambient Rain Lighting Glow */}
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-sky-500/15 rounded-full blur-[150px] animate-pulse-subtle" />
          <div className="absolute top-10 right-10 w-[400px] h-[400px] bg-blue-600/10 rounded-full blur-[120px] animate-float-slow" />

          {/* Continuous Rain Drops Layer 1 (Foreground) */}
          {[...Array(type === 'heavy-rain' || type === 'thunder' ? 36 : 24)].map((_, i) => (
            <div
              key={`rain-fg-${i}`}
              className="absolute w-[1.5px] bg-gradient-to-b from-sky-200/90 via-sky-400/50 to-transparent rounded-full animate-rain-fall"
              style={{
                height: `${28 + (i % 6) * 10}px`,
                left: `${(i * 4.1) % 100}%`,
                top: `-${30 + (i % 4) * 12}px`,
                animationDuration: `${0.7 + (i % 5) * 0.2}s`,
                animationDelay: `${(i * 0.12) % 1.6}s`,
              }}
            />
          ))}

          {/* Continuous Rain Drops Layer 2 (Background Mist) */}
          {[...Array(20)].map((_, i) => (
            <div
              key={`rain-bg-${i}`}
              className="absolute w-[1px] bg-gradient-to-b from-sky-300/40 to-transparent rounded-full animate-rain-fall opacity-60"
              style={{
                height: `${18 + (i % 4) * 6}px`,
                left: `${(i * 5.3 + 2) % 100}%`,
                top: `-${20 + (i % 3) * 10}px`,
                animationDuration: `${1.1 + (i % 4) * 0.25}s`,
                animationDelay: `${(i * 0.18) % 2}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* 5. THUNDERSTORM (LIGHTNING FLASH) */}
      {type === 'thunder' && (
        <div className="absolute inset-0 bg-sky-100/20 animate-lightning" />
      )}

      {/* 6. SNOW / NIGHT-SNOW */}
      {(type === 'snow' || type === 'night-snow') && (
        <div className="absolute inset-0">
          {[...Array(26)].map((_, i) => (
            <div
              key={`snow-${i}`}
              className="absolute bg-white/80 rounded-full blur-[0.6px] animate-snow-fall"
              style={{
                width: `${3 + (i % 4) * 2}px`,
                height: `${3 + (i % 4) * 2}px`,
                left: `${(i * 4.2) % 100}%`,
                top: `-${15 + (i % 3) * 10}px`,
                animationDuration: `${4.5 + (i % 5) * 1.2}s`,
                animationDelay: `${(i * 0.25) % 3}s`,
                boxShadow: '0 0 6px rgba(255,255,255,0.7)',
              }}
            />
          ))}
          <div className="absolute top-1/3 right-1/4 w-[500px] h-[500px] bg-indigo-300/15 rounded-full blur-[130px] animate-pulse-subtle" />
        </div>
      )}

      {/* 7. NIGHT / STARS / MOON */}
      {(type === 'night' || type === 'night-rain' || type === 'night-clouds' || type === 'night-snow') && (
        <>
          {/* Subtle Moon & Deep Sky Ambient Glow */}
          <div className="absolute -top-16 right-1/4 w-[500px] h-[500px] bg-indigo-500/15 rounded-full blur-[140px] animate-pulse-subtle" />
          <div className="absolute top-1/2 left-10 w-[400px] h-[400px] bg-sky-600/10 rounded-full blur-[120px] animate-float-slow" />
          
          {/* Twinkling Stars */}
          {[...Array(24)].map((_, i) => (
            <div
              key={`star-${i}`}
              className="absolute bg-white rounded-full animate-star-twinkle"
              style={{
                width: `${1.5 + (i % 2)}px`,
                height: `${1.5 + (i % 2)}px`,
                left: `${(i * 4.3 + 2) % 96}%`,
                top: `${(i * 4.1 + 5) % 75}%`,
                animationDelay: `${(i * 0.3) % 3.5}s`,
                boxShadow: '0 0 8px rgba(255,255,255,0.9)',
              }}
            />
          ))}
        </>
      )}
    </div>
  );
};
