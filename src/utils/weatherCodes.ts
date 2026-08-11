import React from 'react';
import {
  Sun,
  SunDim,
  CloudSun,
  Cloud,
  CloudFog,
  CloudDrizzle,
  CloudRain,
  CloudRainWind,
  CloudSnow,
  Snowflake,
  CloudLightning,
  CloudHail,
  Moon,
} from 'lucide-react';

export interface WeatherCodeDetails {
  description: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  category: 'clear' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'thunderstorm';
  animation: 'sun' | 'clouds' | 'fog' | 'rain' | 'snow' | 'thunder' | 'night';
  bgGradientDark: string;
  bgGradientLight: string;
}

export const WMO_WEATHER_CODES: Record<number, WeatherCodeDetails> = {
  0: {
    description: 'Clear sky',
    label: 'Clear Sky',
    icon: Sun,
    category: 'clear',
    animation: 'sun',
    bgGradientDark: 'from-sky-900/40 via-slate-900 to-slate-950',
    bgGradientLight: 'from-amber-500/20 via-sky-100 to-slate-100',
  },
  1: {
    description: 'Mainly clear',
    label: 'Mainly Clear',
    icon: SunDim,
    category: 'clear',
    animation: 'sun',
    bgGradientDark: 'from-sky-900/30 via-slate-900 to-slate-950',
    bgGradientLight: 'from-sky-400/20 via-slate-100 to-slate-200',
  },
  2: {
    description: 'Partly cloudy',
    label: 'Partly Cloudy',
    icon: CloudSun,
    category: 'cloudy',
    animation: 'clouds',
    bgGradientDark: 'from-slate-800 via-slate-900 to-slate-950',
    bgGradientLight: 'from-sky-200/50 via-slate-100 to-slate-200',
  },
  3: {
    description: 'Overcast',
    label: 'Overcast',
    icon: Cloud,
    category: 'cloudy',
    animation: 'clouds',
    bgGradientDark: 'from-slate-800/80 via-slate-900 to-slate-950',
    bgGradientLight: 'from-slate-300/60 via-slate-200 to-slate-100',
  },
  45: {
    description: 'Foggy',
    label: 'Foggy',
    icon: CloudFog,
    category: 'fog',
    animation: 'fog',
    bgGradientDark: 'from-slate-800/60 via-zinc-900 to-slate-950',
    bgGradientLight: 'from-zinc-200/60 via-slate-200 to-slate-100',
  },
  48: {
    description: 'Depositing rime fog',
    label: 'Rime Fog',
    icon: CloudFog,
    category: 'fog',
    animation: 'fog',
    bgGradientDark: 'from-slate-800/70 via-slate-900 to-slate-950',
    bgGradientLight: 'from-slate-300/50 via-slate-200 to-slate-100',
  },
  51: {
    description: 'Light drizzle',
    label: 'Light Drizzle',
    icon: CloudDrizzle,
    category: 'drizzle',
    animation: 'rain',
    bgGradientDark: 'from-cyan-950/50 via-slate-900 to-slate-950',
    bgGradientLight: 'from-cyan-200/40 via-slate-100 to-slate-200',
  },
  53: {
    description: 'Moderate drizzle',
    label: 'Moderate Drizzle',
    icon: CloudDrizzle,
    category: 'drizzle',
    animation: 'rain',
    bgGradientDark: 'from-cyan-950/60 via-slate-900 to-slate-950',
    bgGradientLight: 'from-cyan-300/40 via-slate-100 to-slate-200',
  },
  55: {
    description: 'Dense drizzle',
    label: 'Dense Drizzle',
    icon: CloudDrizzle,
    category: 'drizzle',
    animation: 'rain',
    bgGradientDark: 'from-cyan-950/80 via-slate-900 to-slate-950',
    bgGradientLight: 'from-cyan-400/30 via-slate-200 to-slate-100',
  },
  61: {
    description: 'Slight rain',
    label: 'Slight Rain',
    icon: CloudRain,
    category: 'rain',
    animation: 'rain',
    bgGradientDark: 'from-blue-950/60 via-slate-900 to-slate-950',
    bgGradientLight: 'from-blue-200/50 via-slate-100 to-slate-200',
  },
  63: {
    description: 'Moderate rain',
    label: 'Moderate Rain',
    icon: CloudRain,
    category: 'rain',
    animation: 'rain',
    bgGradientDark: 'from-blue-950/80 via-slate-900 to-slate-950',
    bgGradientLight: 'from-blue-300/50 via-slate-200 to-slate-100',
  },
  65: {
    description: 'Heavy rain',
    label: 'Heavy Rain',
    icon: CloudRainWind,
    category: 'rain',
    animation: 'rain',
    bgGradientDark: 'from-indigo-950/90 via-slate-900 to-slate-950',
    bgGradientLight: 'from-blue-400/40 via-slate-300 to-slate-200',
  },
  71: {
    description: 'Slight snow fall',
    label: 'Slight Snow',
    icon: CloudSnow,
    category: 'snow',
    animation: 'snow',
    bgGradientDark: 'from-indigo-950/50 via-slate-900 to-slate-950',
    bgGradientLight: 'from-indigo-100/60 via-slate-100 to-slate-200',
  },
  73: {
    description: 'Moderate snow fall',
    label: 'Moderate Snow',
    icon: CloudSnow,
    category: 'snow',
    animation: 'snow',
    bgGradientDark: 'from-indigo-950/70 via-slate-900 to-slate-950',
    bgGradientLight: 'from-indigo-200/50 via-slate-100 to-slate-200',
  },
  75: {
    description: 'Heavy snow fall',
    label: 'Heavy Snow',
    icon: Snowflake,
    category: 'snow',
    animation: 'snow',
    bgGradientDark: 'from-slate-900 via-indigo-950 to-slate-950',
    bgGradientLight: 'from-indigo-300/50 via-slate-200 to-slate-100',
  },
  80: {
    description: 'Slight rain showers',
    label: 'Rain Showers',
    icon: CloudRain,
    category: 'rain',
    animation: 'rain',
    bgGradientDark: 'from-blue-950/60 via-slate-900 to-slate-950',
    bgGradientLight: 'from-sky-200/60 via-slate-100 to-slate-200',
  },
  81: {
    description: 'Moderate rain showers',
    label: 'Rain Showers',
    icon: CloudRain,
    category: 'rain',
    animation: 'rain',
    bgGradientDark: 'from-blue-950/80 via-slate-900 to-slate-950',
    bgGradientLight: 'from-sky-300/50 via-slate-200 to-slate-100',
  },
  82: {
    description: 'Violent rain showers',
    label: 'Heavy Showers',
    icon: CloudRainWind,
    category: 'rain',
    animation: 'rain',
    bgGradientDark: 'from-slate-950 via-indigo-950 to-slate-950',
    bgGradientLight: 'from-sky-400/40 via-slate-300 to-slate-200',
  },
  95: {
    description: 'Thunderstorm',
    label: 'Thunderstorm',
    icon: CloudLightning,
    category: 'thunderstorm',
    animation: 'thunder',
    bgGradientDark: 'from-purple-950/80 via-slate-900 to-slate-950',
    bgGradientLight: 'from-purple-300/40 via-slate-200 to-slate-100',
  },
  96: {
    description: 'Thunderstorm with slight hail',
    label: 'Thunderstorm & Hail',
    icon: CloudHail,
    category: 'thunderstorm',
    animation: 'thunder',
    bgGradientDark: 'from-purple-950 via-slate-900 to-slate-950',
    bgGradientLight: 'from-purple-400/40 via-slate-300 to-slate-200',
  },
  99: {
    description: 'Thunderstorm with heavy hail',
    label: 'Severe Thunderstorm',
    icon: CloudHail,
    category: 'thunderstorm',
    animation: 'thunder',
    bgGradientDark: 'from-slate-950 via-purple-950 to-slate-950',
    bgGradientLight: 'from-purple-500/40 via-slate-300 to-slate-200',
  },
};

export function getWeatherDetails(code: number, isDay: boolean = true): WeatherCodeDetails {
  const details = WMO_WEATHER_CODES[code] || {
    description: 'Unknown weather',
    label: 'Unknown',
    icon: Cloud,
    category: 'cloudy',
    animation: 'clouds',
    bgGradientDark: 'from-slate-800 via-slate-900 to-slate-950',
    bgGradientLight: 'from-slate-200 via-slate-100 to-slate-100',
  };

  if (!isDay && (code === 0 || code === 1)) {
    return {
      ...details,
      description: code === 0 ? 'Clear night' : 'Mainly clear night',
      label: code === 0 ? 'Clear Night' : 'Mainly Clear Night',
      icon: Moon,
      animation: 'night',
      bgGradientDark: 'from-indigo-950 via-slate-950 to-slate-950',
    };
  }

  return details;
}
