// The five things that can grow in a plot: four crops to sell and one flower that calls
// the bees. Each crop has its own days to ripen, seed price and sale price, and a colour
// identity the renderer uses at every growth stage. Tomatoes are the season gamble: slow
// in Semi, fast in Panas.

export const CROP_IDS = ['lobak', 'wortel', 'tomat', 'labu', 'bunga'];

export const CROPS = {
  lobak: {
    id: 'lobak',
    name: 'Lobak',
    days: 2,
    seedPrice: 2,
    sellPrice: 5,
    flower: false,
    blurb: '2 hari · cepat',
    root: '#f4ede2',
    rootTip: '#d94f4f',
    leaf: '#5da244',
  },
  wortel: {
    id: 'wortel',
    name: 'Wortel',
    days: 3,
    seedPrice: 4,
    sellPrice: 9,
    flower: false,
    blurb: '3 hari · stabil',
    root: '#e8822e',
    rootTip: '#c96a1e',
    leaf: '#4d9b3a',
  },
  tomat: {
    id: 'tomat',
    name: 'Tomat',
    days: 4,
    seedPrice: 6,
    sellPrice: 16,
    flower: false,
    blurb: '4 hari · jaya di Panas',
    root: '#d93a2b',
    rootTip: '#a81f14',
    leaf: '#2f7a26',
  },
  labu: {
    id: 'labu',
    name: 'Labu',
    days: 6,
    seedPrice: 10,
    sellPrice: 30,
    flower: false,
    blurb: '6 hari · paling mahal',
    root: '#ef8f2a',
    rootTip: '#d9731a',
    leaf: '#3e7d2c',
  },
  bunga: {
    id: 'bunga',
    name: 'Bunga Matahari',
    days: 3,
    seedPrice: 3,
    sellPrice: 0,
    flower: true,
    blurb: '3 hari · panggil lebah',
    root: '#f2c230',
    rootTip: '#7a4a12',
    leaf: '#4d9b3a',
  },
};

/** Growth stages a crop passes through: 0 seed, 1 sprout, 2 growing, 3 ready to harvest. */
export const STAGES = 4;

/** The stage of a crop with `progress` growth out of `days` needed. Ready means stage 3. */
export function stageOf(crop, progress) {
  if (progress >= crop.days) return 3;
  return Math.min(2, Math.floor((progress / crop.days) * 3));
}

export function isReady(crop, progress) {
  return progress >= crop.days;
}

/** How fast a crop grows in one day: tomatoes crawl in Semi and sprint in Panas. */
export function growthRate(crop, season) {
  if (crop.id === 'tomat') return season === 'panas' ? 1.5 : 0.5;
  return 1;
}

/** Coins one harvest is worth: the crop's price times its yield (bees add one). */
export function harvestValue(crop, yieldBonus) {
  return crop.sellPrice * (1 + yieldBonus);
}
