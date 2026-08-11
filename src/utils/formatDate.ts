/**
 * Helper to safely format Open-Meteo local dates without browser timezone offset bugs.
 * Open-Meteo timestamps (e.g., "2026-08-09T18:00" or "2026-08-09") represent the local time
 * at the target location.
 */
function parseOpenMeteoDate(isoString: string): Date {
  if (!isoString) return new Date();
  
  // If string contains no 'Z' or offset (+/-), append 'Z' so JS treats it as UTC local representation
  if (!isoString.endsWith('Z') && !/[+-]\d{2}:\d{2}$/.test(isoString)) {
    const timePart = isoString.includes('T') ? isoString : `${isoString}T00:00:00`;
    return new Date(`${timePart}Z`);
  }
  return new Date(isoString);
}

export function formatDate(
  isoDateString: string,
  timeZone?: string,
  options?: Intl.DateTimeFormatOptions
): string {
  try {
    const date = parseOpenMeteoDate(isoDateString);
    const defaultOpts: Intl.DateTimeFormatOptions = {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    };

    const finalOptions = options ? { timeZone: 'UTC', ...options } : defaultOpts;

    return new Intl.DateTimeFormat('en-US', finalOptions).format(date);
  } catch (error) {
    return isoDateString;
  }
}

export function formatDayName(isoDateString: string, _timeZone?: string): string {
  try {
    const date = parseOpenMeteoDate(isoDateString);
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      timeZone: 'UTC',
    }).format(date);
  } catch (error) {
    return isoDateString;
  }
}
