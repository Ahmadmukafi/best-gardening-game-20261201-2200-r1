// The game's rules and state, with no drawing and no browser in it: the garden plots,
// the seed inventory, the coins, the day counter and the weather. step() advances the
// clock; plantAt/waterAt/harvestAt/endDay() are the player's verbs and return what
// happened as bit flags, so the caller can react (and play sounds) without the world
// knowing about screens or sound. Nothing here allocates after createWorld returns.

import { CROPS, growthRate, harvestValue, isReady, stageOf } from './crops.js';
import { GRID, SEASON_DAYS, START } from './config.js';
import { buildBees, isPollinated } from './bees.js';
import { forecastFor, rollWeather, seasonOf, weatherOn } from './calendar.js';
import { canGrow, dryNight, rainAll, waterPlot } from './soil.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_DAY = 8;
export const EVENT_OVER = 16;
export const EVENT_BUY = 32;
export const EVENT_DENIED = 64;

/** The plot under a field point, or -1 when the point is not on any plot. */
export function plotIndexAt(x, y) {
  const relX = x - GRID.x;
  const relY = y - GRID.y;
  if (relX < 0 || relY < 0) return -1;
  const col = Math.floor(relX / (GRID.plotWidth + GRID.gapX));
  const row = Math.floor(relY / (GRID.plotHeight + GRID.gapY));
  if (col >= GRID.cols || row >= GRID.rows) return -1;
  const inX = relX - col * (GRID.plotWidth + GRID.gapX);
  const inY = relY - row * (GRID.plotHeight + GRID.gapY);
  if (inX > GRID.plotWidth || inY > GRID.plotHeight) return -1;
  return row * GRID.cols + col;
}

/** The centre of a plot, in field coordinates. */
export function plotCentre(index) {
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  return {
    x: GRID.x + col * (GRID.plotWidth + GRID.gapX) + GRID.plotWidth / 2,
    y: GRID.y + row * (GRID.plotHeight + GRID.gapY) + GRID.plotHeight / 2,
  };
}

export function createWorld(random) {
  const plots = [];
  for (let index = 0; index < GRID.cols * GRID.rows; index += 1) {
    const centre = plotCentre(index);
    plots.push({ crop: null, stage: 0, moisture: 0, cx: centre.x, cy: centre.y });
  }
  const state = {
    plots,
    day: 1,
    weather: [],
    coins: START.coins,
    seeds: { ...START.seeds },
    harvested: { total: 0, byCrop: {} },
    bees: [],
    beesVisited: 0,
    selected: 'lobak',
    hover: -1,
    cursor: { x: 0, y: 0, inside: false },
    message: '',
    messageT: 0,
    time: 0,
    over: false,
  };

  function reset() {
    for (const plot of plots) {
      plot.crop = null;
      plot.stage = 0;
      plot.moisture = 0;
    }
    state.day = 1;
    state.weather = rollWeather(random);
    state.coins = START.coins;
    state.seeds = { ...START.seeds };
    state.harvested = { total: 0, byCrop: {} };
    state.bees = [];
    state.beesVisited = 0;
    state.selected = 'lobak';
    state.hover = -1;
    state.message = '';
    state.messageT = 0;
    state.time = 0;
    state.over = false;
  }

  function refreshBees() {
    state.bees = buildBees(state.plots);
  }

  /** Choose a seed (1-5) or the watering can (6 / W). */
  function select(tool) {
    state.selected = tool;
  }

  /** Plant the selected seed on an empty plot. Buys one seed first when out of stock. */
  function plantAt(index) {
    const plot = plots[index];
    const crop = CROPS[state.selected];
    if (!crop || plot.crop) return 0;
    let events = 0;
    if (state.seeds[crop.id] > 0) {
      state.seeds[crop.id] -= 1;
    } else if (state.coins >= crop.seedPrice) {
      state.coins -= crop.seedPrice;
      events |= EVENT_BUY;
    } else {
      state.message = 'Koin tidak cukup untuk benih ' + crop.name + '!';
      state.messageT = 2.5;
      return EVENT_DENIED;
    }
    plot.crop = { id: crop.id, progress: 0 };
    plot.stage = 0;
    return events | EVENT_PLANT;
  }

  /** Pour the can on a plot. */
  function waterAt(index) {
    waterPlot(plots[index]);
    return EVENT_WATER;
  }

  /** Pick a ripe crop: coins now, and the basket count grows. */
  function harvestAt(index) {
    const plot = plots[index];
    if (!plot.crop) return 0;
    const crop = CROPS[plot.crop.id];
    if (!isReady(crop, plot.crop.progress)) return 0;
    const bonus = isPollinated(plots, GRID.cols, GRID.rows, index) ? 1 : 0;
    const value = harvestValue(crop, bonus);
    state.coins += value;
    state.harvested.total += 1 + bonus;
    state.harvested.byCrop[crop.id] = (state.harvested.byCrop[crop.id] || 0) + 1 + bonus;
    plot.crop = null;
    plot.stage = 0;
    refreshBees();
    return EVENT_HARVEST;
  }

  /** One click on the garden: harvest a ripe crop, water, or plant — in that order. */
  function actAt(index) {
    const plot = plots[index];
    if (plot.crop && isReady(CROPS[plot.crop.id], plot.crop.progress)) return harvestAt(index);
    if (state.selected === 'water') return waterAt(index);
    return plantAt(index);
  }

  /** End the day: rain falls, watered crops grow, the soil dries, the calendar turns. */
  function endDay() {
    const season = seasonOf(state.day);
    const today = weatherOn(state.weather, state.day);
    if (today === 'rain') rainAll(plots);
    for (let index = 0; index < plots.length; index += 1) {
      const plot = plots[index];
      if (!plot.crop || !canGrow(plot)) continue;
      const crop = CROPS[plot.crop.id];
      const boost = isPollinated(plots, GRID.cols, GRID.rows, index) ? 1 : 0;
      plot.crop.progress += growthRate(crop, season.id) + boost;
      plot.stage = stageOf(crop, plot.crop.progress);
    }
    dryNight(plots);
    refreshBees();
    state.beesVisited += state.bees.length;
    state.day += 1;
    if (state.day > SEASON_DAYS) {
      state.over = true;
      return EVENT_DAY | EVENT_OVER;
    }
    const next = seasonOf(state.day);
    state.message =
      today === 'rain'
        ? 'Hari ' + state.day + ' · ' + next.name + ' — hujan semalam menyiram semua petak!'
        : 'Hari ' + state.day + ' · ' + next.name + (forecastFor(state.weather, state.day) === 'rain' ? ' — besok hujan!' : '');
    state.messageT = 3;
    return EVENT_DAY;
  }

  /** The clock ticks: the message fades and the bees keep flying. */
  function step(dt) {
    state.time += dt;
    if (state.messageT > 0) state.messageT = Math.max(0, state.messageT - dt);
  }

  /** The crop the season favours right now, for the calendar bar. */
  function seasonBonus() {
    return seasonOf(state.day).id === 'panas' ? 'Tomat' : 'Lobak';
  }

  reset();
  return {
    state,
    reset,
    select,
    plantAt,
    waterAt,
    harvestAt,
    actAt,
    endDay,
    step,
    seasonBonus,
  };
}
