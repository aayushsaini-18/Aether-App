import { LocationItem } from '../types/weather';

/**
 * Geocoding service for Open-Meteo Geocoding API
 * Endpoint: https://geocoding-api.open-meteo.com/v1/search
 */
export async function searchCities(query: string, count: number = 5): Promise<LocationItem[]> {
  if (!query || query.trim().length < 2) {
    return [];
  }

  const encodedQuery = encodeURIComponent(query.trim());
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodedQuery}&count=${count}&language=en&format=json`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Geocoding search failed with status ${response.status}`);
    }

    const data = await response.json();
    if (!data.results) {
      return [];
    }

    return data.results.map((item: any) => ({
      id: item.id,
      name: item.name,
      latitude: item.latitude,
      longitude: item.longitude,
      country_code: item.country_code,
      country: item.country,
      admin1: item.admin1,
      timezone: item.timezone,
      population: item.population,
    }));
  } catch (error) {
    console.error('Error fetching geocoding results:', error);
    throw error;
  }
}

/**
 * Reverse geocoding to find city/location name from latitude and longitude.
 * Tries BigDataCloud first (fast, client CORS enabled), then OpenStreetMap Nominatim.
 */
export async function reverseGeocodeLocation(latitude: number, longitude: number): Promise<LocationItem> {
  // 1. Try BigDataCloud
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`,
      { signal: controller.signal }
    );
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      const name =
        data.city ||
        data.locality ||
        data.principalSubdivision ||
        'Current Location';
      const country = data.countryName || '';
      const country_code = (data.countryCode || '').toUpperCase();
      const admin1 = data.principalSubdivision || '';

      if (name && name !== 'Current Location') {
        return {
          id: Math.floor(Math.abs(latitude) * 10000 + Math.abs(longitude) * 10000),
          name,
          latitude,
          longitude,
          country,
          country_code,
          admin1,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        };
      }
    }
  } catch (err) {
    console.warn('BigDataCloud reverse geocode skipped:', err);
  }

  // 2. Try OpenStreetMap Nominatim
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&accept-language=en`;
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'AetherWeatherApp/1.0',
      },
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      const name =
        data.address?.city ||
        data.address?.town ||
        data.address?.village ||
        data.address?.suburb ||
        data.address?.municipality ||
        data.address?.county ||
        'Current Location';
      const country = data.address?.country || '';
      const country_code = (data.address?.country_code || '').toUpperCase();
      const admin1 = data.address?.state || '';

      return {
        id: Math.floor(Math.abs(latitude) * 10000 + Math.abs(longitude) * 10000),
        name,
        latitude,
        longitude,
        country,
        country_code,
        admin1,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      };
    }
  } catch (err) {
    console.warn('Nominatim reverse geocode skipped:', err);
  }

  // 3. Fallback
  return {
    id: Math.floor(Math.abs(latitude) * 10000 + Math.abs(longitude) * 10000),
    name: 'My Location',
    latitude,
    longitude,
    country: 'Local',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
}
