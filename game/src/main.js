// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps, and the renderer paints what is there. The game moves between four screens:
// title, play, paused and season over. Clicks on the garden plant, water or harvest;
// clicks on the bottom slots pick a seed or the can; the green button (or Space) ends
// the day.
//
// ?seed=N fixes the weather. ?shot=start|play|water|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY, END_DAY, STEP, seedSlotRect } from './config.js';
import { createRandom } from './random.js';
import { EVENT_BUY, EVENT_DAY, EVENT_DENIED, EVENT_HARVEST, EVENT_OVER, EVENT_PLANT, EVENT_WATER, createWorld, plotIndexAt } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { isMuted, playDay, playDenied, playHarvest, playOver, playPlant, playWater, toggleMuted, unlockAudio } from './audio.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;
const TOOL_SLOTS = ['lobak', 'wortel', 'tomat', 'labu', 'bunga', 'water'];

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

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

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, isMuted());
    painted += 1;
    if (painted === 2) window.__shotReady = true;
    // Keep painting: a viewport resize (the screenshot driver sets one) clears the
    // canvas, and a stopped painter would leave it blank for the screenshot.
    requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    unlockAudio();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Berkebun dimulai. Hari 1 dari 28.');
  }

  function endSeason() {
    screen = SCREEN_OVER;
    if (world.state.coins > best) {
      best = world.state.coins;
      saveBest(best);
    }
    playOver();
    announce('Musim selesai. Koin ' + world.state.coins + '. Panen ' + world.state.harvested.total + '.');
  }

  function playSoundFor(events) {
    if (events & EVENT_DENIED) playDenied();
    else if (events & EVENT_HARVEST) playHarvest();
    else if (events & EVENT_PLANT) playPlant();
    else if (events & EVENT_WATER) playWater();
    else if (events & EVENT_DAY) playDay();
  }

  function endDay() {
    const events = world.endDay();
    playSoundFor(events);
    if (events & EVENT_OVER) endSeason();
    else announce('Hari ' + world.state.day + ' dari 28.');
  }

  function slotAt(x, y) {
    for (let i = 0; i < TOOL_SLOTS.length; i += 1) {
      const r = seedSlotRect(i);
      if (x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height) return i;
    }
    return -1;
  }

  function handleClick(point) {
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    unlockAudio();
    if (point.x >= END_DAY.x && point.x <= END_DAY.x + END_DAY.width && point.y >= END_DAY.y && point.y <= END_DAY.y + END_DAY.height) {
      endDay();
      return;
    }
    const slot = slotAt(point.x, point.y);
    if (slot >= 0) {
      world.select(TOOL_SLOTS[slot]);
      return;
    }
    const plot = plotIndexAt(point.x, point.y);
    if (plot >= 0) {
      const events = world.actAt(plot);
      playSoundFor(events);
      if (events & EVENT_BUY) announce('Membeli benih.');
    }
  }

  function handleActions() {
    const tool = input.takeTool();
    if (tool) world.select(tool);
    const click = input.takeClick();
    if (click) handleClick(click);
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      toggleMuted();
      announce(isMuted() ? 'Suara mati.' : 'Suara nyala.');
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_PLAY || screen === SCREEN_OVER)) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) startGame();
    else if (actions & ACTION_CONFIRM && screen === SCREEN_OVER) startGame();
    else if (actions & ACTION_CONFIRM && screen === SCREEN_PLAY) endDay();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Lanjut berkebun.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP);
      return;
    }
    world.step(STEP);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const cursor = input.cursor();
    world.state.cursor.x = cursor.x;
    world.state.cursor.y = cursor.y;
    world.state.cursor.inside = cursor.inside;
    world.state.hover = plotIndexAt(cursor.x, cursor.y);
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, isMuted());
  }

  // Leaving the tab pauses a running game rather than letting the season run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    }
  });

  // A read-only handle for live playtests (and curious players): the world state.
  window.__kebun = world;

  announce('Kebun Embun. Tekan Spasi atau klik untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
