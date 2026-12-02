// Sproutwick — a four-season gardening game.
// Screenshot staging: each shot name builds one deterministic scene from the seeded
// world, so the same URL always paints the same picture.
import { CROP_KEYS } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function setPlot(world, index, crop, growth, wet, weed = false) {
  const plot = world.plots[index];
  plot.crop = crop;
  plot.growth = growth;
  plot.wet = wet;
  plot.weed = weed;
}

function clearPlots(world) {
  for (const plot of world.plots) {
    plot.crop = null;
    plot.growth = 0;
    plot.wet = 0;
    plot.weed = false;
  }
  world.toasts = [];
}

// A fresh Spring morning: two beds just planted, the gardener ready at the path.
function stageStart(world) {
  world.day = 1;
  world.dayTime = 0.2;
  world.coins = 20;
  world.score = 0;
  clearPlots(world);
  setPlot(world, 0, 'carrot', 0.05, 0.8);
  setPlot(world, 5, 'tomato', 0.22, 0.6);
  world.gardener.x = 640;
  world.gardener.y = 620;
  world.gardener.tool = 'carrot';
  world.gardener.watering = 0;
  return { screen: SCREEN_TITLE, best: world.best };
}

// Mid-game: beds at every growth stage, the gardener watering, inventories in use.
function stagePlay(world) {
  world.day = 2;
  world.dayTime = 0.45;
  world.coins = 46;
  world.score = 78;
  world.coinsEarned = 34;
  world.harvests = 5;
  world.water = 62;
  world.seeds = { carrot: 4, tomato: 3, sunflower: 2, pumpkin: 1 };
  world.harvest = { carrot: 3, tomato: 2, sunflower: 1, pumpkin: 0 };
  clearPlots(world);
  const plan = [
    ['carrot', 0.1, 0.9], ['tomato', 0.35, 0.7], ['sunflower', 0.7, 0.4], ['pumpkin', 1, 0.2],
    ['carrot', 0.6, 0.8], ['tomato', 1, 0.3], ['sunflower', 0.25, 1], ['pumpkin', 0.5, 0.6],
    ['carrot', 1, 0.1], ['tomato', 0.8, 0.5], ['sunflower', 1, 0.2], ['pumpkin', 0.15, 0.9],
  ];
  plan.forEach(([crop, growth, wet], i) => setPlot(world, i, crop, growth, wet, false));
  setPlot(world, 9, 'tomato', 0.8, 0.5, true);
  // The gardener stands at the bed being watered, can in hand, droplets in the air.
  world.gardener.x = 700;
  world.gardener.y = 330;
  world.gardener.tool = 'water';
  world.gardener.watering = 0.45;
  world.gardener.facing = 1;
  return { screen: SCREEN_PLAY, best: world.best };
}

// Harvest time in Summer: fat pumpkins and tomatoes ready, the basket filling up.
function stageHarvest(world) {
  world.day = 5;
  world.dayTime = 0.6;
  world.coins = 132;
  world.score = 214;
  world.coinsEarned = 118;
  world.harvests = 16;
  world.water = 48;
  world.seeds = { carrot: 2, tomato: 1, sunflower: 1, pumpkin: 0 };
  world.harvest = { carrot: 6, tomato: 5, sunflower: 2, pumpkin: 3 };
  clearPlots(world);
  setPlot(world, 0, 'carrot', 1, 0.1);
  setPlot(world, 1, 'tomato', 1, 0.2);
  setPlot(world, 2, 'sunflower', 0.75, 0.6);
  setPlot(world, 3, 'pumpkin', 1, 0.1);
  setPlot(world, 4, 'carrot', 0.55, 0.8);
  setPlot(world, 5, 'tomato', 1, 0.15);
  setPlot(world, 6, 'sunflower', 0.3, 1);
  setPlot(world, 7, 'pumpkin', 1, 0.1);
  setPlot(world, 8, 'carrot', 1, 0.2);
  setPlot(world, 9, 'tomato', 0.65, 0.7);
  setPlot(world, 10, 'sunflower', 1, 0.25);
  setPlot(world, 11, 'pumpkin', 1, 0.1);
  // The gardener reaches for the ripe pumpkin with the harvest hand.
  world.gardener.x = 820;
  world.gardener.y = 300;
  world.gardener.tool = 'harvest';
  world.gardener.watering = 0;
  world.gardener.facing = 1;
  return { screen: SCREEN_PLAY, best: world.best };
}

// The year ends: the summary screen with the final score and harvest tally.
function stageEnd(world) {
  world.day = 12;
  world.dayTime = 0.95;
  world.coins = 96;
  world.score = 486;
  world.coinsEarned = 420;
  world.harvests = 31;
  world.water = 70;
  world.seeds = { carrot: 1, tomato: 0, sunflower: 1, pumpkin: 0 };
  world.harvest = { carrot: 12, tomato: 8, sunflower: 6, pumpkin: 5 };
  world.over = true;
  clearPlots(world);
  setPlot(world, 0, 'carrot', 1, 0);
  setPlot(world, 3, 'pumpkin', 1, 0);
  setPlot(world, 7, 'sunflower', 0.8, 0);
  world.gardener.x = 640;
  world.gardener.y = 620;
  world.gardener.tool = 'harvest';
  world.gardener.watering = 0;
  return { screen: SCREEN_OVER, best: Math.max(world.best, world.score) };
}

export function stageShot(name, world) {
  if (name === 'play') return stagePlay(world);
  if (name === 'harvest') return stageHarvest(world);
  if (name === 'end') return stageEnd(world);
  return stageStart(world);
}

// Keep the crop key list used, so a future shot can stage any crop without edits.
export function availableCrops() {
  return CROP_KEYS.slice();
}
