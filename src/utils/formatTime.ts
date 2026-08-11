/**
 * Helper to safely format Open-Meteo local times without browser timezone offset bugs.
 */
function parseOpenMeteoDate(isoString: string): Date {
  if (!isoString) return new Date();
  
  if (!isoString.endsWith('Z') && !/[+-]\d{2}:\d{2}$/.test(isoString)) {
    const timePart = isoString.includes('T') ? isoString : `${isoString}T00:00:00`;
    return new Date(`${timePart}Z`);
  }
  return new Date(isoString);
}

export function formatTime(
  isoTimeString: string,
  _timeZone?: string,
  options?: Intl.DateTimeFormatOptions
): string {
  try {
    const date = parseOpenMeteoDate(isoTimeString);
    const defaultOptions: Intl.DateTimeFormatOptions = {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: 'UTC', // Parse UTC string so original local time representation is preserved
    };

    return new Intl.DateTimeFormat('en-US', { ...defaultOptions, ...options }).format(date);
  } catch (error) {
    return isoTimeString;
  }
}

export function formatHourOnly(isoTimeString: string, _timeZone?: string): string {
  try {
    const date = parseOpenMeteoDate(isoTimeString);
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      hour12: true,
      timeZone: 'UTC',
    }).format(date);
  } catch (error) {
    return isoTimeString;
  }
}

export function getHour24(isoTimeString: string): number {
  try {
    const date = parseOpenMeteoDate(isoTimeString);
    return date.getUTCHours();
  } catch (error) {
    return 12;
  }
}
