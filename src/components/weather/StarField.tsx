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
  glow: string;
  isTwinkling: boolean;
  duration: number;
  delay: number;
}

// Mulberry32 seeded pseudorandom generator for authentic uniform 2D distribution
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateNaturalStars(count: number): StarData[] {
  const rand = mulberry32(73921);
  const stars: StarData[] = [];

  for (let i = 0; i < count; i++) {
    // Generate uniform random coordinates across the full 2D area [1%, 99%]
    const x = rand() * 97 + 1.2;
    const y = rand() * 95 + 2.0;

    const tierSeed = rand();
    let size: number;
    let baseOpacity: number;
    let peakOpacity: number;
    let glow: string;
    let twinkleChance: number;

    if (tierSeed < 0.60) {
      // Tier 1: Many tiny, dim background stars (60%)
      size = 0.9 + rand() * 0.4;
      baseOpacity = 0.2 + rand() * 0.25;
      peakOpacity = baseOpacity + 0.25 + rand() * 0.2;
      glow = 'none';
      twinkleChance = 0.22;
    } else if (tierSeed < 0.88) {
      // Tier 2: Medium-sized stars with moderate brightness (28%)
      size = 1.4 + rand() * 0.5;
      baseOpacity = 0.45 + rand() * 0.2;
      peakOpacity = 0.75 + rand() * 0.2;
      glow = '0 0 4px rgba(255,255,255,0.6)';
      twinkleChance = 0.35;
    } else {
      // Tier 3: Bright featured stars (12%)
      size = 2.2 + rand() * 0.7;
      baseOpacity = 0.65 + rand() * 0.2;
      peakOpacity = 0.9 + rand() * 0.1;
      glow = '0 0 8px rgba(255,255,255,0.9), 0 0 12px rgba(186,230,253,0.5)';
      twinkleChance = 0.50;
    }

    const isTwinkling = rand() < twinkleChance;
    const duration = 2.6 + rand() * 4.2; // 2.6s to 6.8s
    const delay = rand() * 6.0; // 0s to 6s stagger

    stars.push({
      id: i,
      x,
      y,
      size,
      baseOpacity,
      peakOpacity,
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
              backgroundColor: '#ffffff',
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
