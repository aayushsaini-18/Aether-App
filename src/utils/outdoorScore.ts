import { HourlyForecastItem, OutdoorWindowInfo } from '../types/weather';
import { formatTime } from './formatTime';

/**
 * Determines the best 2-hour daytime outdoor window over the next 24 hours.
 * Strictly ignores overnight hours (midnight, 1am, 2am, 3am, etc).
 */
export function getBestOutdoorWindow(
  hourly: HourlyForecastItem[],
  timezone?: string
): OutdoorWindowInfo {
  if (!hourly || hourly.length === 0) {
    return {
      bestTimeLabel: 'N/A',
      startTime: '',
      endTime: '',
      temperature: 20,
      rainProbability: 0,
      uvIndex: 0,
      windSpeed: 0,
      weatherCode: 0,
      score: 0,
      reason: 'No forecast data available.',
      isIdeal: false,
      categoryRating: 'Poor',
    };
  }

  const daytimeWindows: {
    startIdx: number;
    score: number;
    reasons: string[];
  }[] = [];

  // Evaluate continuous 2-hour windows ONLY during daylight hours
  for (let i = 0; i < hourly.length - 1; i++) {
    const h1 = hourly[i];
    const h2 = hourly[i + 1];

    // Check if both hours are daytime (or hour between 6 AM and 8 PM if flag is missing)
    const hour1Number = new Date(h1.time).getHours();
    const isDaytimeHour = (h1.isDay && h2.isDay) || (hour1Number >= 6 && hour1Number <= 19);

    if (!isDaytimeHour) {
      continue; // Strictly skip overnight/midnight hours
    }

    const avgTemp = (h1.temperature + h2.temperature) / 2;
    const avgRain = Math.max(h1.rainProbability, h2.rainProbability);
    const avgUv = Math.max(h1.uvIndex, h2.uvIndex);
    const avgWind = (h1.windSpeed + h2.windSpeed) / 2;

    let score = 70; // Base daytime score
    const positiveReasons: string[] = [];

    // 1. Rain Penalty / Bonus
    if (avgRain >= 60) {
      score -= 50;
    } else if (avgRain >= 30) {
      score -= 25;
    } else {
      score += 10;
      positiveReasons.push('low rain probability');
    }

    // 2. Temperature Comfort
    if (avgTemp >= 18 && avgTemp <= 26) {
      score += 20;
      positiveReasons.push('comfortable temperature');
    } else if (avgTemp > 26 && avgTemp <= 32) {
      score -= 10;
    } else if (avgTemp > 32) {
      score -= 35;
    } else if (avgTemp < 12) {
      score -= 25;
    }

    // 3. UV Index
    if (avgUv >= 8) {
      score -= 25;
    } else if (avgUv >= 6) {
      score -= 10;
    } else {
      positiveReasons.push('manageable UV');
    }

    // 4. Wind Speed
    if (avgWind > 25) {
      score -= 20;
    } else if (avgWind <= 15) {
      score += 10;
      positiveReasons.push('light wind');
    }

    // Cap score between 0 and 100
    const finalScore = Math.min(Math.max(score, 0), 100);

    daytimeWindows.push({
      startIdx: i,
      score: finalScore,
      reasons: positiveReasons,
    });
  }

  // If no daytime window found at all in the 24h array
  if (daytimeWindows.length === 0) {
    return {
      bestTimeLabel: 'N/A',
      startTime: '',
      endTime: '',
      temperature: 20,
      rainProbability: 0,
      uvIndex: 0,
      windSpeed: 0,
      weatherCode: 0,
      score: 0,
      reason: 'No suitable daytime window available in the 24-hour forecast.',
      isIdeal: false,
      categoryRating: 'Poor',
    };
  }

  // Sort by highest score
  daytimeWindows.sort((a, b) => b.score - a.score);

  const best = daytimeWindows[0];
  const item1 = hourly[best.startIdx];
  const item2 = hourly[best.startIdx + 1];

  const startTimeLabel = formatTime(item1.time, timezone);
  const endTimeLabel = formatTime(item2.time, timezone);

  const avgTemp = Math.round((item1.temperature + item2.temperature) / 2);
  const maxRain = Math.max(item1.rainProbability, item2.rainProbability);
  const maxUv = Math.max(item1.uvIndex, item2.uvIndex);
  const avgWind = Math.round((item1.windSpeed + item2.windSpeed) / 2);

  let categoryRating: 'Excellent' | 'Good' | 'Fair' | 'Poor' = 'Fair';
  if (best.score >= 80) categoryRating = 'Excellent';
  else if (best.score >= 60) categoryRating = 'Good';
  else if (best.score >= 45) categoryRating = 'Fair';
  else categoryRating = 'Poor';

  const isIdeal = best.score >= 50;

  let reasonText = best.reasons.length > 0
    ? best.reasons.join(', ') + '.'
    : 'Daytime window with moderate weather conditions.';

  if (!isIdeal) {
    reasonText = 'Rain, harsh UV, strong winds, or extreme temperatures make outdoor conditions unfavorable today.';
  }

  return {
    bestTimeLabel: `${startTimeLabel} – ${endTimeLabel}`,
    startTime: startTimeLabel,
    endTime: endTimeLabel,
    temperature: avgTemp,
    rainProbability: maxRain,
    uvIndex: maxUv,
    windSpeed: avgWind,
    weatherCode: item1.weatherCode,
    score: best.score,
    reason: reasonText,
    isIdeal,
    categoryRating,
  };
}
