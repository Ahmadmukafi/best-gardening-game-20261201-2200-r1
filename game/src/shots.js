// The screenshot scenes behind ?shot=start|play|water|end. Each one plays the real rules
// forward from a fresh world for a fixed number of days, steered by a scripted gardener
// (harvest what is ripe, plant a fixed rotation on empty plots, water everything, end
// the day), so the frame is what a real game looks like and the same seed always gives
// the same frame. The water scene finds the first Panas day whose forecast is rain.

import { GRID, STEP } from './config.js';
import { forecastFor } from './calendar.js';
import { plotCentre } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const ROTATION = ['lobak', 'wortel', 'tomat', 'labu', 'bunga'];

/** One scripted day: harvest, plant the rotation, water everything, end the day. */
function playDay(world) {
  const state = world.state;
  for (let index = 0; index < state.plots.length; index += 1) {
    if (state.plots[index].crop) world.harvestAt(index);
  }
  for (let index = 0; index < state.plots.length; index += 1) {
    if (state.plots[index].crop) continue;
    let id = ROTATION[(state.day * 5 + index) % ROTATION.length];
    if (id === 'labu' && state.coins < 30) id = 'lobak';
    if (id === 'bunga' && state.seeds.bunga === 0 && state.coins < 10) id = 'lobak';
    world.select(id);
    world.plantAt(index);
  }
  world.select('water');
  for (let index = 0; index < state.plots.length; index += 1) world.waterAt(index);
  world.select('lobak');
  world.endDay();
}

/** Run the scripted gardener until the garden reaches `day` (day is 1-based). */
function reachDay(world, day) {
  while (world.state.day < day && !world.state.over) playDay(world);
}

/** Let the world idle so the bees fly and the crops sway before the frame is painted. */
function idle(world, seconds) {
  for (let i = 0; i < seconds / STEP; i += 1) world.step(STEP);
}

/**
 * Set `world` to the named scene (start, play, water or end) and return the screen to
 * draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'water') {
    // The first Panas day whose forecast promises rain: the calendar really says so.
    let target = 16;
    for (let day = 15; day < 28; day += 1) {
      if (forecastFor(world.state.weather, day) === 'rain') {
        target = day;
        break;
      }
    }
    reachDay(world, target);
    // Water one growing plot by hand: wet soil, droplets, the can over the plot.
    const centre = plotCentre(10);
    world.select('water');
    world.waterAt(10);
    world.state.cursor.x = centre.x;
    world.state.cursor.y = centre.y;
    world.state.cursor.inside = true;
    world.state.hover = 10;
    idle(world, 2);
    return { screen: SCREEN_PLAY, best: world.state.coins };
  }
  if (name === 'end') {
    reachDay(world, 28);
    world.endDay();
    idle(world, 2);
    return { screen: SCREEN_OVER, best: world.state.coins };
  }
  if (name === 'play') {
    reachDay(world, 10);
    const centre = plotCentre(8);
    world.select('water');
    world.state.cursor.x = centre.x;
    world.state.cursor.y = centre.y;
    world.state.cursor.inside = true;
    world.state.hover = 8;
    idle(world, 2);
    return { screen: SCREEN_PLAY, best: world.state.coins };
  }
  // Start: day one, a few seeds in the ground, the title panel over the garden.
  // The can rests over a watered plot so the cover already shows the tool in hand.
  world.select('lobak');
  world.plantAt(1);
  world.plantAt(2);
  world.plantAt(3);
  world.select('wortel');
  world.plantAt(7);
  world.plantAt(8);
  world.plantAt(9);
  world.select('bunga');
  world.plantAt(13);
  world.select('tomat');
  world.plantAt(14);
  world.plantAt(15);
  world.select('labu');
  world.plantAt(19);
  world.select('water');
  for (const index of [1, 2, 3, 7, 8, 9, 13, 14, 15, 19]) world.waterAt(index);
  const startCentre = plotCentre(0);
  world.state.cursor.x = startCentre.x;
  world.state.cursor.y = startCentre.y;
  world.state.cursor.inside = true;
  world.state.hover = 0;
  idle(world, 2);
  return { screen: SCREEN_TITLE, best: 0 };
}
