// Soil moisture, the resource every crop depends on. A plot is dry, moist or wet; only
// moist or wet soil lets a crop grow when the day ends. Watering sets a plot wet, each
// night dries it one step, and rain soaks the whole garden at once.

import { MOISTURE } from './config.js';

/** Pour the can on a plot: it is wet until the next night. */
export function waterPlot(plot) {
  plot.moisture = MOISTURE.WET;
}

/** One night passes: every plot dries one step. Returns how many plots are still moist. */
export function dryNight(plots) {
  let moist = 0;
  for (const plot of plots) {
    if (plot.moisture > MOISTURE.DRY) plot.moisture -= 1;
    if (plot.moisture > MOISTURE.DRY) moist += 1;
  }
  return moist;
}

/** Rain soaks every plot wet. */
export function rainAll(plots) {
  for (const plot of plots) plot.moisture = MOISTURE.WET;
}

/** A crop grows only when its soil is not dry. */
export function canGrow(plot) {
  return plot.moisture > MOISTURE.DRY;
}
