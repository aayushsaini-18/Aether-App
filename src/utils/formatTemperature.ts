import { TemperatureUnit } from '../types/weather';

export function celsiusToFahrenheit(celsius: number): number {
  return Math.round((celsius * 9) / 5 + 32);
}

export function convertTemperature(tempCelsius: number, unit: TemperatureUnit = 'celsius'): number {
  return unit === 'fahrenheit' ? celsiusToFahrenheit(tempCelsius) : Math.round(tempCelsius);
}

export function formatTemperature(
  tempCelsius: number,
  unit: TemperatureUnit = 'celsius',
  showUnit: boolean = true
): string {
  const rounded = convertTemperature(tempCelsius, unit);
  const symbol = unit === 'fahrenheit' ? '°F' : '°C';
  return showUnit ? `${rounded}${symbol}` : `${rounded}°`;
}
