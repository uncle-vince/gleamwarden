// GLEAMWARDEN entry point: wires input, audio, world and renderer together
// and runs the fixed-step loop. One rule learned in ten seconds — blast the
// falling shards, catch their sunseeds, skim them to charge overdrive — and
// waves that keep asking more of you.

import { VIEW_WIDTH, VIEW_HEIGHT } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, startRun, updateWorld } from './world.js';
import { drawWorld } from './render.js';
import { buildShotScene, shotNameFromLocation } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const input = createInput(canvas);
const audio = createAudio();

const shotName = shotNameFromLocation(window.location);
let world = shotName ? buildShotScene(shotName) : null;
if (!world) world = createWorld((Date.now() % 100000) + 7);
world.paused = false;

const SOUND_FOR_EVENT = {
  shoot: 'shoot', boom: 'explosion', bigBoom: 'bigExplosion',
  pickup: 'pickup', graze: 'graze', hurt: 'hurt', clear: 'waveClear',
  gameover: 'gameOver',
};

function drainEvents() {
  for (const event of world.events) {
    const method = SOUND_FOR_EVENT[event];
    if (method && audio[method]) audio[method]();
  }
  world.events.length = 0;
}

function announce(message) {
  if (status) status.textContent = message;
}

function handleMenuKeys() {
  const startPressed = input.wasPressed('Enter') || input.wasPressed('Pointer');
  if ((world.phase === 'title' || world.phase === 'gameover') && startPressed) {
    audio.unlock();
    audio.startHum();
    startRun(world);
    announce(`Run started. Wave ${world.wave}.`);
  }
  if (input.wasPressed('KeyP') && (world.phase === 'playing' || world.phase === 'waveclear')) {
    world.paused = !world.paused;
    announce(world.paused ? 'Paused.' : 'Resumed.');
  }
  if (input.wasPressed('KeyM')) audio.stopHum();
}

let last = performance.now();
let accumulator = 0;
const STEP = 1 / 120;

function frame(now) {
  requestAnimationFrame(frame);
  let elapsed = (now - last) / 1000;
  last = now;
  if (elapsed > 0.25) elapsed = 0.25;
  if (shotName) {
    drawWorld(ctx, world);
    return;
  }
  handleMenuKeys();
  if (!world.paused) {
    accumulator += elapsed;
    while (accumulator >= STEP) {
      updateWorld(world, input, STEP);
      accumulator -= STEP;
    }
    drainEvents();
    if (world.phase === 'gameover') audio.stopHum();
  }
  input.endFrame();
  drawWorld(ctx, world);
}

canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;
requestAnimationFrame(frame);
