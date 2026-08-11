import React, { useMemo } from 'react';

interface StarFieldProps {
  count?: number;
  className?: string;
}

interface StarData {
  id: number;
  x: number;
  y: number;
  size: number;
  baseOpacity: number;
  peakOpacity: number;
  color: string;
  glow: string;
  isTwinkling: boolean;
  duration: number;
  delay: number;
}

// Mulberry32 seeded PRNG for authentic uniform 2D astronomical distribution
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateNaturalStars(count: number): StarData[] {
  const rand = mulberry32(94821);
  const stars: StarData[] = [];

  for (let i = 0; i < count; i++) {
    // Uniform random distribution across full viewport [1%, 99%]
    const x = rand() * 97.5 + 1.2;
    const y = rand() * 95.0 + 2.0;

    const tierSeed = rand();
    let size: number;
    let baseOpacity: number;
    let peakOpacity: number;
    let color: string;
    let glow: string;
    let twinkleChance: number;

    // Star color temperature selection
    const colorSeed = rand();
    if (colorSeed < 0.65) {
      color = '#ffffff'; // Pure white (65%)
    } else if (colorSeed < 0.85) {
      color = '#e0f2fe'; // Cool sky blue-white (20%)
    } else {
      color = '#fef3c7'; // Warm amber-white (15%)
    }

    if (tierSeed < 0.62) {
      // Tier 1: Tiny, subtle background stars (62%)
      size = 0.8 + rand() * 0.5;
      baseOpacity = 0.22 + rand() * 0.25;
      peakOpacity = baseOpacity + 0.25 + rand() * 0.2;
      glow = 'none';
      twinkleChance = 0.25;
    } else if (tierSeed < 0.88) {
      // Tier 2: Medium-sized stars (26%)
      size = 1.4 + rand() * 0.5;
      baseOpacity = 0.45 + rand() * 0.2;
      peakOpacity = 0.78 + rand() * 0.2;
      glow = `0 0 5px ${color === '#ffffff' ? 'rgba(255,255,255,0.6)' : color}`;
      twinkleChance = 0.38;
    } else {
      // Tier 3: Bright featured stars (12%)
      size = 2.1 + rand() * 0.7;
      baseOpacity = 0.68 + rand() * 0.2;
      peakOpacity = 0.95 + rand() * 0.05;
      glow = `0 0 8px ${color}, 0 0 14px rgba(56,189,248,0.45)`;
      twinkleChance = 0.55;
    }

    const isTwinkling = rand() < twinkleChance;
    const duration = 2.8 + rand() * 4.5; // 2.8s to 7.3s
    const delay = rand() * 6.5; // 0s to 6.5s stagger

    stars.push({
      id: i,
      x,
      y,
      size,
      baseOpacity,
      peakOpacity,
      color,
      glow,
      isTwinkling,
      duration,
      delay,
    });
  }

  return stars;
}

export const StarField: React.FC<StarFieldProps> = ({ count = 80, className = '' }) => {
  const stars = useMemo(() => generateNaturalStars(count), [count]);

  return (
    <div className={`absolute inset-0 pointer-events-none overflow-hidden ${className}`}>
      {stars.map((star) => (
        <div
          key={`star-${star.id}`}
          className={`absolute rounded-full ${star.isTwinkling ? 'animate-star-twinkle' : ''}`}
          style={
            {
              width: `${star.size}px`,
              height: `${star.size}px`,
              left: `${star.x}%`,
              top: `${star.y}%`,
              opacity: star.isTwinkling ? undefined : star.baseOpacity,
              boxShadow: star.glow,
              backgroundColor: star.color,
              '--star-base-opacity': star.baseOpacity,
              '--star-peak-opacity': star.peakOpacity,
              animationDuration: `${star.duration}s`,
              animationDelay: `${star.delay}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};
