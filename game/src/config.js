// Every tuning number and colour for Kebun Embun, in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on
// the screen size. A season is 28 days: Semi (days 1-14, rain often) then Panas (15-28, dry).

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One season lasts this many days; the summary screen appears after the last one. */
export const SEASON_DAYS = 28;

/** The garden: 6 columns by 4 rows of soil plots. */
export const GRID = {
  cols: 6,
  rows: 4,
  plotWidth: 104,
  plotHeight: 92,
  gapX: 12,
  gapY: 12,
  x: 296,
  y: 96,
};

/** The top bar (season calendar) and the bottom panel (inventory) in field coordinates. */
export const TOP_BAR = { x: 0, y: 0, width: 1280, height: 80 };
export const BOTTOM = { x: 0, y: 532, width: 1280, height: 188 };

/** Moisture levels a plot can hold; a crop only grows while the soil is not dry. */
export const MOISTURE = { DRY: 0, MOIST: 1, WET: 2 };

/** Rain chance per day, by season: Semi is wet, Panas is dry. */
export const RAIN_CHANCE = { semi: 0.45, panas: 0.12 };

/** Coins and seeds the gardener starts with. */
export const START = {
  coins: 40,
  seeds: { lobak: 3, wortel: 2, tomat: 1, labu: 0, bunga: 2 },
};

/** How many bees one blooming sunflower can keep busy at once. */
export const BEES_PER_FLOWER = 1;
export const MAX_BEES = 6;

/** Warm morning palette: terracotta soil, fresh leaf green, cream UI — nothing like a dark arcade. */
export const PALETTE = {
  backdrop: '#f6ead2',
  sky: '#fbf3df',
  topbar: '#fff8e7',
  topbarLine: '#e0c9a0',
  panel: '#fff8e7',
  panelLine: '#e0c9a0',
  soilDry: '#b98a5e',
  soilMoist: '#8f6238',
  soilWet: '#6b4423',
  soilEdge: '#7a5233',
  plotReady: '#ffd94d',
  leaf: '#4d9b3a',
  leafDark: '#2f7a26',
  stem: '#3e7d2c',
  text: '#4a3220',
  muted: '#8a6f52',
  accent: '#d97b2f',
  coin: '#e8a91c',
  water: '#3f9fd8',
  bee: '#f2c230',
  beeStripe: '#3a2c12',
  danger: '#c0392b',
  night: 'rgba(40, 32, 64, 0.55)',
};

/** The rectangle of one plot, in field coordinates. */
export function plotRect(index) {
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  return {
    x: GRID.x + col * (GRID.plotWidth + GRID.gapX),
    y: GRID.y + row * (GRID.plotHeight + GRID.gapY),
    width: GRID.plotWidth,
    height: GRID.plotHeight,
  };
}

/** The six tool slots in the bottom panel: five seeds, then the watering can. */
export const SLOTS = { x: 166, y: 546, width: 148, height: 108, gap: 12 };

export function seedSlotRect(i) {
  return {
    x: SLOTS.x + i * (SLOTS.width + SLOTS.gap),
    y: SLOTS.y,
    width: SLOTS.width,
    height: SLOTS.height,
  };
}

/** The end-the-day button, bottom right. */
export const END_DAY = { x: 1124, y: 548, width: 140, height: 96 };

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best harvest is kept between visits (this browser only). */
export const BEST_KEY = 'kebun-embun.best-coins';
