// The season calendar: 28 days, Semi first (rain often) then Panas (dry, tomatoes thrive).
// The weather for every day is rolled once from the world's seed, so tomorrow's forecast is
// always honest — the choice is whether to water today or wait for the rain.

import { RAIN_CHANCE, SEASON_DAYS } from './config.js';

export const SEASONS = {
  semi: { id: 'semi', name: 'Semi', days: 'Hari 1–14', bonus: 'Hujan sering · tomat lambat' },
  panas: { id: 'panas', name: 'Panas', days: 'Hari 15–28', bonus: 'Kering · tomat +50% cepat' },
};

/** Which season a day belongs to. */
export function seasonOf(day) {
  return day <= 14 ? SEASONS.semi : SEASONS.panas;
}

/** Roll the weather for the whole season from the world's random source. */
export function rollWeather(random) {
  const weather = [];
  for (let day = 1; day <= SEASON_DAYS; day += 1) {
    const season = seasonOf(day);
    const chance = RAIN_CHANCE[season.id];
    weather.push(random() < chance ? 'rain' : 'sun');
  }
  weather[0] = 'sun';
  return weather;
}

/** The weather on a day, and what tomorrow brings ('—' after the last day). */
export function weatherOn(weather, day) {
  return weather[day - 1];
}

export function forecastFor(weather, day) {
  if (day >= SEASON_DAYS) return '—';
  return weather[day];
}
