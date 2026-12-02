// Sproutwick — a four-season gardening game.
// Constants: canvas, layout, crops, seasons, tools. No DOM here; pure data.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const STEP = 1 / 60;

export const BEST_KEY = 'sproutwick-best';

// A day lasts this many real seconds of play; a season is 3 days; a year is 4 seasons.
export const DAY_LEN = 45;
export const DAYS_PER_SEASON = 3;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
// Growth multiplier per season: spring is kind, winter is harsh.
export const SEASON_GROWTH = { Spring: 1.2, Summer: 1.0, Autumn: 0.8, Winter: 0.5 };

export const START_COINS = 20;

// Crops: grow = seconds of watered growth to maturity; value = coins on harvest;
// seedCost = coins for one seed; seedStart = seeds in the starting inventory.
export const CROPS = {
  carrot: { key: 'carrot', name: 'Carrot', grow: 6, value: 4, seedCost: 2, seedStart: 6, leaf: '#3f9e4d', fruit: '#e8833a' },
  tomato: { key: 'tomato', name: 'Tomato', grow: 10, value: 8, seedCost: 4, seedStart: 4, leaf: '#2f7d3a', fruit: '#d9382b' },
  sunflower: { key: 'sunflower', name: 'Sunflower', grow: 14, value: 12, seedCost: 6, seedStart: 3, leaf: '#3a8f46', fruit: '#f2c230' },
  pumpkin: { key: 'pumpkin', name: 'Pumpkin', grow: 20, value: 20, seedCost: 10, seedStart: 2, leaf: '#2e7d32', fruit: '#e07b24' },
};
export const CROP_KEYS = ['carrot', 'tomato', 'sunflower', 'pumpkin'];

// Tools: plant one of the four seeds, water, harvest by hand, or dig out weeds.
export const TOOLS = ['carrot', 'tomato', 'sunflower', 'pumpkin', 'water', 'harvest', 'trowel'];
export const TOOL_LABEL = {
  carrot: 'Plant Carrot', tomato: 'Plant Tomato', sunflower: 'Plant Sunflower',
  pumpkin: 'Plant Pumpkin', water: 'Watering Can', harvest: 'Harvest Hand', trowel: 'Trowel',
};

// Garden layout: 4 columns x 3 rows of beds between the two side panels.
export const GARDEN = { x: 216, y: 108, w: 848, h: 528 };
export const BED_W = 196;
export const BED_H = 136;
export const BED_GAP_X = 16;
export const BED_GAP_Y = 20;
export const COLS = 4;
export const ROWS = 3;
export const PLOT_COUNT = COLS * ROWS;

// The well refills the watering can; the gardener stands beside it to refill.
export const WELL = { x: 1010, y: 618, r: 22 };
export const WATER_MAX = 100;
export const WATER_COST = 10;
export const WATER_REGEN = 4; // per second, passive

// Weeds: a new weed sprouts on a random plot about this often.
export const WEED_EVERY = 16;

// Points: a harvest pays its value in coins and in score, plus a small harvest bonus.
export const HARVEST_SCORE_BONUS = 5;
export const DAY_SCORE_BONUS = 10;
