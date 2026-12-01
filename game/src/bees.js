// The pollinator bees, the garden's signature. Each blooming sunflower keeps one bee,
// which circles its flower and drifts over the neighbouring plots. A crop next to a
// blooming sunflower grows one extra step a day and yields one extra harvest. Bee
// positions are a pure function of time and the flower's plot, so the same moment
// always draws the same bees — no random source is consumed here.

import { MAX_BEES } from './config.js';

/** Where a bee is at `time` seconds: an orbit around its flower's plot centre. */
export function beePosition(bee, time) {
  const angle = bee.phase + time * bee.speed;
  const wobble = Math.sin(time * 2.1 + bee.phase * 3) * 6;
  return {
    x: bee.cx + Math.cos(angle) * bee.radius + wobble,
    y: bee.cy + Math.sin(angle) * bee.radius * 0.55 - 14 + Math.sin(time * 3.3 + bee.phase) * 4,
  };
}

/**
 * Build the bee list for the current garden: one bee per blooming sunflower, up to the
 * cap, each anchored on its flower. Orbit size, speed and phase come from the flower's
 * plot index, so the list is identical every time it is built for the same garden.
 */
export function buildBees(plots) {
  const bees = [];
  for (let index = 0; index < plots.length && bees.length < MAX_BEES; index += 1) {
    const plot = plots[index];
    if (!plot.crop || plot.crop.id !== 'bunga' || plot.stage < 3) continue;
    bees.push({
      cx: plot.cx,
      cy: plot.cy - 18,
      radius: 34 + ((index * 13) % 26),
      speed: 0.9 + (index % 3) * 0.35,
      phase: index * 1.7,
    });
  }
  return bees;
}

/** The plots a bee's flower pollinates: the flower's own plot and its four neighbours. */
export function pollinatedPlots(cols, rows, index) {
  const col = index % cols;
  const row = Math.floor(index / cols);
  const near = [index];
  if (col > 0) near.push(index - 1);
  if (col < cols - 1) near.push(index + 1);
  if (row > 0) near.push(index - cols);
  if (row < rows - 1) near.push(index + cols);
  return near;
}

/** True when a plot sits beside a blooming sunflower. */
export function isPollinated(plots, cols, rows, index) {
  for (let i = 0; i < plots.length; i += 1) {
    const plot = plots[i];
    if (!plot.crop || plot.crop.id !== 'bunga' || plot.stage < 3) continue;
    if (pollinatedPlots(cols, rows, i).includes(index)) return true;
  }
  return false;
}
