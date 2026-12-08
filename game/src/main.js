// Lantern Cup — boot and the game loop. The page reads ?shot=start|play|end
// and ?seed= from its URL: with a shot it stages that scene and holds the
// frame for the screenshot; without one it opens on the title screen and a
// click or keypress kicks off. The simulation runs on a fixed step so the
// game plays the same at any display rate.

import { STEP, VIEW } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { PHASE_OVER, PHASE_PLAY, createWorld, stepWorld } from './world.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : (Date.now() % 2147483647);

const input = createInput(canvas);
const audio = createAudio();
const world = createWorld(seed);

// Sounds unlock on the first gesture; screenshot scenes stay silent.
function unlockAudio() {
  audio.unlock();
}
window.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('keydown', unlockAudio, { once: true });

function drainEvents() {
  for (const event of world.events) {
    if (event === 'kick') audio.kick(0.6);
    else if (event === 'whistle') audio.whistle(world.phase === PHASE_OVER);
    else if (event === 'goal') audio.goal();
    else if (event === 'bounce') audio.bounce();
  }
  world.events.length = 0;
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

if (shotName !== null) {
  // A staged screenshot: play the real rules forward, then hold the frame.
  stageShot(shotName, world);
  render(ctx, world, input);
} else {
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      stepWorld(world, input, STEP);
      accumulator -= STEP;
    }
    drainEvents();
    render(ctx, world, input);
    window.requestAnimationFrame(frame);
  }
  window.requestAnimationFrame(frame);
}

// Expose the world for debugging in the console; the game never needs it.
window.__lanternCup = world;
