// Sproutwick — a four-season gardening game.
// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps, and the renderer paints what is there. The game moves between four screens:
// title, play, paused and game over.
//
// ?seed=N fixes the weed pattern. ?shot=start|play|harvest|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { buySeeds, createWorld, nearestPlot, stepWorld, useTool, EVENT_BUY, EVENT_DAY, EVENT_DENY, EVENT_HARVEST, EVENT_OVER, EVENT_PLANT, EVENT_SEASON, EVENT_WATER, EVENT_WEED } from './world.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function playSound(event) {
  if (event === EVENT_PLANT) audio.plant();
  else if (event === EVENT_WATER) audio.water();
  else if (event === EVENT_HARVEST) audio.harvest();
  else if (event === EVENT_BUY) audio.buy();
  else if (event === EVENT_WEED) audio.weed();
  else if (event === EVENT_DENY) audio.deny();
  else if (event === EVENT_DAY || event === EVENT_SEASON) audio.day();
  else if (event === EVENT_OVER) audio.over();
}

function setStatus(text) {
  if (status) status.textContent = text;
}

// Hooks act outside the fixed steps, so their events are played at once instead of
// waiting for the next step (which clears the event list first).
function flushEvents() {
  for (const event of world.events) playSound(event);
  world.events = [];
}

function runShot(name) {
  world.best = readBest();
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  const input = createInput(canvas, {
    world: () => world,
    useNearest() {
      if (screen !== SCREEN_PLAY) return;
      const index = nearestPlot(world);
      if (index >= 0) {
        useTool(world, index);
        flushEvents();
      }
    },
    usePlot(index) {
      if (screen !== SCREEN_PLAY) return;
      useTool(world, index);
      flushEvents();
    },
    selectTool(tool) {
      world.gardener.tool = tool;
    },
    buy() {
      if (screen !== SCREEN_PLAY) return;
      buySeeds(world);
      flushEvents();
    },
    pause() {
      if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    },
    confirm() {
      if (screen === SCREEN_TITLE) {
        screen = SCREEN_PLAY;
        setStatus('Plant, water, harvest — the year ends on Day 12.');
      } else if (screen === SCREEN_OVER) {
        const fresh = createWorld(createRandom(Math.floor(Math.random() * 4294967296)));
        Object.assign(world, fresh);
        world.best = best;
        screen = SCREEN_PLAY;
      }
    },
    mute() {
      const muted = audio.toggleMute();
      setStatus(muted ? 'Sound off.' : 'Sound on.');
    },
  });

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    if (screen === SCREEN_PLAY) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        const mv = input.move();
        stepWorld(world, STEP, { mx: mv.mx, my: mv.my, use: false, buy: false });
        for (const event of world.events) playSound(event);
        accumulator -= STEP;
      }
      if (world.over) {
        screen = SCREEN_OVER;
        if (world.score > best) {
          best = world.score;
          saveBest(best);
        }
        world.best = best;
        setStatus(`The year ends — final score ${world.score}.`);
      } else {
        setStatus(`Day ${world.day} — plant, water, harvest. Score ${world.score}, coins ${world.coins}.`);
      }
    }
    renderer.draw(world, screen, best);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
