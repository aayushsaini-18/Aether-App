export function getWindDirectionCompass(degrees: number): string {
  const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const index = Math.round(degrees / 22.5) % 16;
  return directions[index] || 'N';
}

export function getWindDirectionName(degrees: number): string {
  const compass = getWindDirectionCompass(degrees);
  const names: Record<string, string> = {
    N: 'North',
    NNE: 'North-Northeast',
    NE: 'Northeast',
    ENE: 'East-Northeast',
    E: 'East',
    ESE: 'East-Southeast',
    SE: 'Southeast',
    SSE: 'South-Southeast',
    S: 'South',
    SSW: 'South-Southwest',
    SW: 'Southwest',
    WSW: 'West-Southwest',
    W: 'West',
    WNW: 'West-Northwest',
    NW: 'Northwest',
    NNW: 'North-Northwest',
  };
  return names[compass] || compass;
}

export function getUvIndexCategory(uvIndex: number): { label: string; colorClass: string } {
  if (uvIndex <= 2) return { label: 'Low risk', colorClass: 'bg-emerald-400' };
  if (uvIndex <= 5) return { label: 'Moderate risk', colorClass: 'bg-amber-400' };
  if (uvIndex <= 7) return { label: 'High risk', colorClass: 'bg-orange-500' };
  if (uvIndex <= 10) return { label: 'Very High risk', colorClass: 'bg-rose-500' };
  return { label: 'Extreme risk', colorClass: 'bg-purple-500' };
}

export function getUvDescription(uvIndex: number): string {
  return getUvIndexCategory(uvIndex).label;
}

export function getUvColorClass(uvIndex: number): string {
  return getUvIndexCategory(uvIndex).colorClass;
}

export function getVisibilityDescription(meters: number): string {
  const km = meters / 1000;
  if (km >= 10) return 'Excellent';
  if (km >= 5) return 'Good';
  if (km >= 2) return 'Moderate';
  if (km >= 1) return 'Poor';
  return 'Very Poor';
}
