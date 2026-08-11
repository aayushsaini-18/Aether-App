import { CurrentWeather } from '../types/weather';

/**
 * Returns a brief, natural language explanation of why the feels-like temperature differs from actual temperature.
 */
export function getFeelsLikeExplanation(current: CurrentWeather): string {
  const diff = current.feelsLike - current.temperature;
  const absDiff = Math.abs(diff);

  if (absDiff < 1.5) {
    return 'Feels close to the actual temperature.';
  }

  if (diff >= 1.5) {
    if (current.humidity >= 65) {
      return 'Feels warmer due to high humidity and moisture.';
    }
    if (current.uvIndex >= 6) {
      return 'Feels warmer due to strong sun exposure.';
    }
    return 'Feels warmer due to atmospheric humidity.';
  }

  // diff <= -1.5 (Feels cooler)
  if (current.windSpeed >= 15) {
    return 'Feels cooler due to wind chill.';
  }
  if (current.humidity < 35) {
    return 'Feels cooler due to dry air conditions.';
  }

  return 'Feels cooler due to wind and low humidity.';
}
