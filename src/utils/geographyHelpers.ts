import { LocationItem } from '../types/weather';

/**
 * Format Latitude & Longitude to standard readable coordinates (e.g., 29.96° N · 77.55° E)
 */
export function formatCoordinates(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}° ${latDir} · ${Math.abs(lng).toFixed(2)}° ${lngDir}`;
}

/**
 * Determine Northern / Southern Hemisphere from latitude
 */
export function getHemisphere(lat: number): string {
  if (lat > 0) return 'Northern Hemisphere';
  if (lat < 0) return 'Southern Hemisphere';
  return 'Equator';
}

/**
 * Get country flag emoji from 2-letter ISO country code
 */
export function getCountryFlagEmoji(countryCode?: string): string {
  if (!countryCode || countryCode.length !== 2) return '🌐';
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map((char) => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}

/**
 * Estimate or format UTC Offset string from timezone string
 */
export function getUtcOffsetString(timezoneStr?: string): string {
  if (!timezoneStr) return 'UTC';
  try {
    const now = new Date();
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezoneStr,
      timeZoneName: 'shortOffset',
    });
    const parts = formatter.formatToParts(now);
    const tzPart = parts.find((p) => p.type === 'timeZoneName');
    return tzPart ? tzPart.value : timezoneStr;
  } catch (e) {
    return 'UTC';
  }
}
