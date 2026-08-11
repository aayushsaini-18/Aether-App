import React from 'react';
import { getWeatherDetails } from '../../utils/weatherCodes';
import { WeatherAnimation, WeatherAnimationType } from './WeatherAnimation';

interface WeatherBackgroundProps {
  weatherCode?: number;
  isDay?: boolean;
}

export const WeatherBackground: React.FC<WeatherBackgroundProps> = ({
  weatherCode = 0,
  isDay = true,
}) => {
  const details = getWeatherDetails(weatherCode, isDay);

  // Determine specific animation mode considering condition and day/night
  let animType: WeatherAnimationType = details.animation as WeatherAnimationType;

  if (!isDay) {
    if (details.category === 'rain' || details.category === 'drizzle') {
      animType = 'night-rain';
    } else if (details.category === 'snow') {
      animType = 'night-snow';
    } else if (details.category === 'cloudy') {
      animType = 'night-clouds';
    } else if (details.category === 'clear') {
      animType = 'night';
    }
  } else if (details.category === 'rain' && weatherCode === 65) {
    animType = 'heavy-rain';
  }

  // Dynamic atmospheric gradient overlays for dark theme
  const darkGradients: Record<string, string> = {
    sun: 'from-[#0a1226] via-[#080f1e] to-[#050810]',
    clouds: 'from-[#0e1726] via-[#0a101d] to-[#050810]',
    fog: 'from-[#111927] via-[#0c121d] to-[#050810]',
    rain: 'from-[#0a1d33] via-[#071322] to-[#040710]',
    'heavy-rain': 'from-[#08172b] via-[#050e1c] to-[#03050d]',
    snow: 'from-[#101b2d] via-[#0c1322] to-[#050810]',
    thunder: 'from-[#11152a] via-[#0b0e1e] to-[#040610]',
    night: 'from-[#060a14] via-[#04070e] to-[#020408]',
    'night-rain': 'from-[#05101f] via-[#030a14] to-[#020408]',
    'night-clouds': 'from-[#070c18] via-[#040810] to-[#020408]',
    'night-snow': 'from-[#080d1a] via-[#040812] to-[#020408]',
  };

  const currentGradient = darkGradients[animType] || darkGradients.sun;

  return (
    <div
      id="weather-ambient-background"
      className={`fixed inset-0 pointer-events-none transition-colors duration-1000 -z-10 bg-gradient-to-b ${currentGradient}`}
    >
      <WeatherAnimation type={animType} />
    </div>
  );
};
