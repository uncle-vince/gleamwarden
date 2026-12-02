// The world: run state, wave spawning, entity updates, collisions and
// scoring. Rendering and input live elsewhere; this file is the whole game
// logic, stepped with a fixed dt by main.js.
//
// The one rule: blast the gloam shards before they cross the harbour line.
// Catch the sunseeds they drop, and skim shards at GRAZE_DISTANCE to charge
// OVERDRIVE — double points and a twin cannon for eight seconds. Risk pays.

import {
  VIEW_WIDTH, VIEW_HEIGHT, PLAY_TOP, PLAYER_SPEED, PLAYER_RADIUS,
  START_LIVES, MAX_LIVES, BOLT_SPEED, BOLT_COOLDOWN, OVERDRIVE_COOLDOWN,
  OVERDRIVE_SECONDS, GRAZE_DISTANCE, GRAZE_CHARGE,
  SCORE_SHARD, SCORE_DIVER, SCORE_BRUTE, SCORE_WARDEN, SCORE_SUNSEED,
  SCORE_WAVE_CLEAR,
} from './config.js';
import { createRandom } from './random.js';

export function createWorld(seed = 20261202) {
  return {
    phase: 'title',           // title | playing | waveclear | gameover
    time: 0,
    score: 0,
    hiScore: 0,
    lives: START_LIVES,
    wave: 0,
    shotsFired: 0,
    shotsHit: 0,
    shardsBroken: 0,
    seedsCaught: 0,
    player: {
      x: VIEW_WIDTH / 2, y: VIEW_HEIGHT - 84, radius: PLAYER_RADIUS,
      cooldown: 0, invulnerable: 0, tilt: 0,
      shield: false, spreadSeconds: 0,
    },
    overdrive: 0,             // 0..1 charge meter
    overdriveActive: 0,       // seconds remaining while active
    bolts: [],
    shards: [],
    seeds: [],
    pickups: [],
    particles: [],
    floaters: [],             // rising score popups
    spawnQueue: [],
    spawnTimer: 0,
    waveTimer: 0,
    shake: 0,
    random: createRandom(seed),
    events: [],               // sound cues for main.js: 'shoot', 'boom', ...
  };
}

export function startRun(world) {
  world.phase = 'playing';
  world.score = 0;
  world.lives = START_LIVES;
  world.wave = 0;
  world.shotsFired = 0;
  world.shotsHit = 0;
  world.shardsBroken = 0;
  world.seedsCaught = 0;
  world.bolts = [];
  world.shards = [];
  world.seeds = [];
  world.pickups = [];
  world.particles = [];
  world.floaters = [];
  world.overdrive = 0;
  world.overdriveActive = 0;
  world.player.x = VIEW_WIDTH / 2;
  world.player.y = VIEW_HEIGHT - 84;
  world.player.invulnerable = 1.2;
  world.player.shield = false;
  world.player.spreadSeconds = 0;
  beginWave(world);
}

export function beginWave(world) {
  world.wave += 1;
  world.phase = 'playing';
  world.waveTimer = 0;
  world.spawnQueue = buildWave(world.wave, world.random);
  world.spawnTimer = 0.6;
  world.events.push('wave');
}

function buildWave(wave, random) {
  const queue = [];
  const push = (kind, delay, x) => queue.push({ kind, delay, x });
  if (wave % 5 === 0) {
    // Every fifth wave the Rift Warden comes itself, with an escort.
    push('warden', 1.2, VIEW_WIDTH / 2);
    for (let i = 0; i < 4 + wave / 5; i++) push('diver', 2 + i * 0.9, random.range(90, VIEW_WIDTH - 90));
    return queue;
  }
  const shardCount = 6 + wave * 2;
  for (let i = 0; i < shardCount; i++) {
    push('shard', i * Math.max(0.28, 0.85 - wave * 0.04), random.range(60, VIEW_WIDTH - 60));
  }
  const diverCount = wave >= 2 ? Math.min(2 + wave, 10) : 0;
  for (let i = 0; i < diverCount; i++) {
    push('diver', 1.5 + i * 1.3, random.range(80, VIEW_WIDTH - 80));
  }
  const bruteCount = wave >= 3 ? Math.floor((wave - 1) / 2) : 0;
  for (let i = 0; i < bruteCount; i++) {
    push('brute', 3 + i * 2.6, random.range(110, VIEW_WIDTH - 110));
  }
  return queue.sort((a, b) => a.delay - b.delay);
}

function spawnShard(world, kind, x) {
  const wave = world.wave;
  const base = {
    kind, x, y: PLAY_TOP - 24, vx: 0, t: world.random.range(0, Math.PI * 2),
    grazed: false, flash: 0,
  };
  if (kind === 'shard') {
    Object.assign(base, { radius: 17, hp: 1, vy: 62 + wave * 5, score: SCORE_SHARD });
  } else if (kind === 'diver') {
    Object.assign(base, {
      radius: 14, hp: 1, vy: 118 + wave * 7, score: SCORE_DIVER,
      sway: world.random.range(120, 210), anchorX: x,
    });
  } else if (kind === 'brute') {
    Object.assign(base, { radius: 27, hp: 4, vy: 40 + wave * 3, score: SCORE_BRUTE });
  } else if (kind === 'warden') {
    Object.assign(base, {
      radius: 52, hp: 26 + wave * 2, maxHp: 26 + wave * 2, vy: 26,
      score: SCORE_WARDEN, anchorX: x, sway: 150,
    });
  }
  world.shards.push(base);
}

function burst(world, x, y, color, count, speed = 190) {
  for (let i = 0; i < count; i++) {
    const angle = world.random.range(0, Math.PI * 2);
    const v = world.random.range(speed * 0.25, speed);
    world.particles.push({
      x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v,
      life: world.random.range(0.3, 0.75), age: 0, color,
      size: world.random.range(2, 4.5),
    });
  }
}

function floater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, age: 0, life: 0.9 });
}

function breakShard(world, shard) {
  const multiplier = world.overdriveActive > 0 ? 2 : 1;
  world.score += shard.score * multiplier;
  world.shardsBroken += 1;
  burst(world, shard.x, shard.y, shard.kind === 'diver' ? '#ff4d8d' : '#b79dff', shard.kind === 'brute' || shard.kind === 'warden' ? 26 : 12);
  floater(world, shard.x, shard.y, `+${shard.score * multiplier}`, '#ffe97a');
  world.events.push(shard.kind === 'warden' || shard.kind === 'brute' ? 'bigBoom' : 'boom');
  if (shard.kind === 'warden') world.shake = Math.max(world.shake, 10);
  const seedChance = shard.kind === 'shard' ? 0.4 : shard.kind === 'diver' ? 0.55 : 1;
  if (world.random.chance(seedChance)) {
    world.seeds.push({ x: shard.x, y: shard.y, vy: 92, t: 0, radius: 9 });
  }
  if (shard.kind === 'brute' || shard.kind === 'warden') {
    world.seeds.push({ x: shard.x - 18, y: shard.y, vy: 92, t: 0, radius: 9 });
    if (world.random.chance(0.6)) {
      world.pickups.push({
        x: shard.x + 20, y: shard.y, vy: 78, radius: 11, t: 0,
        kind: world.random.pick(['spread', 'shield', 'life']),
      });
    }
  }
}

function loseLife(world) {
  world.lives -= 1;
  world.shake = Math.max(world.shake, 12);
  burst(world, world.player.x, world.player.y, '#ffd94d', 30, 260);
  world.events.push('hurt');
  world.overdriveActive = 0;
  if (world.lives <= 0) {
    world.phase = 'gameover';
    world.hiScore = Math.max(world.hiScore, world.score);
    world.events.push('gameover');
  } else {
    world.player.invulnerable = 2;
    world.player.x = VIEW_WIDTH / 2;
    world.player.y = VIEW_HEIGHT - 84;
  }
}

export function updateWorld(world, input, dt) {
  world.time += dt;
  const player = world.player;
  if (player.invulnerable > 0) player.invulnerable -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 26);
  if (world.overdriveActive > 0) world.overdriveActive -= dt;

  updateParticles(world, dt);
  updateFloaters(world, dt);
  if (world.phase !== 'playing' && world.phase !== 'waveclear') return;

  movePlayer(world, input, dt);
  fireBolts(world, input, dt);
  runSpawner(world, dt);
  updateBolts(world, dt);
  updateShards(world, dt);
  updateFalling(world, dt);
  collide(world);

  if (world.phase === 'playing' && world.spawnQueue.length === 0 && world.shards.length === 0) {
    world.phase = 'waveclear';
    world.waveTimer = 1.6;
    world.score += SCORE_WAVE_CLEAR;
    floater(world, VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 60, `WAVE ${world.wave} CLEAR  +${SCORE_WAVE_CLEAR}`, '#5dff9d');
    world.events.push('clear');
  } else if (world.phase === 'waveclear') {
    world.waveTimer -= dt;
    if (world.waveTimer <= 0) beginWave(world);
  }
}

function movePlayer(world, input, dt) {
  const player = world.player;
  const ax = input.axisX();
  const ay = input.axisY();
  player.tilt = ax * 0.35;
  if (ax !== 0 || ay !== 0) {
    const length = Math.hypot(ax, ay) || 1;
    player.x += (ax / length) * PLAYER_SPEED * dt;
    player.y += (ay / length) * PLAYER_SPEED * dt;
  } else if (input.usingMouse && input.mouseX !== null) {
    const dx = input.mouseX - player.x;
    const dy = (input.mouseY - 10) - player.y;
    const distance = Math.hypot(dx, dy);
    const step = Math.min(distance, PLAYER_SPEED * 1.65 * dt);
    if (distance > 1) {
      player.x += (dx / distance) * step;
      player.y += (dy / distance) * step;
      player.tilt = Math.max(-0.4, Math.min(0.4, dx * 0.002));
    }
  }
  player.x = Math.max(28, Math.min(VIEW_WIDTH - 28, player.x));
  player.y = Math.max(PLAY_TOP + 30, Math.min(VIEW_HEIGHT - 30, player.y));
}

function fireBolts(world, input, dt) {
  const player = world.player;
  player.cooldown -= dt;
  if (!input.firing() || player.cooldown > 0) return;
  const inOverdrive = world.overdriveActive > 0;
  player.cooldown = inOverdrive ? OVERDRIVE_COOLDOWN : BOLT_COOLDOWN;
  const spread = player.spreadSeconds > 0;
  const offsets = spread || inOverdrive ? [-11, 11] : [0];
  for (const offset of offsets) {
    world.bolts.push({ x: player.x + offset, y: player.y - 18, vy: -BOLT_SPEED, radius: 4 });
  }
  world.shotsFired += offsets.length;
  world.events.push('shoot');
}

function runSpawner(world, dt) {
  if (world.spawnQueue.length === 0) return;
  world.spawnTimer -= dt;
  while (world.spawnQueue.length > 0 && world.spawnQueue[0].delay <= world.waveTimer + 0.0001) {
    const next = world.spawnQueue.shift();
    spawnShard(world, next.kind, next.x);
  }
  world.waveTimer += dt;
}

function updateBolts(world, dt) {
  for (const bolt of world.bolts) bolt.y += bolt.vy * dt;
  world.bolts = world.bolts.filter((bolt) => bolt.y > PLAY_TOP - 16);
}

function updateShards(world, dt) {
  for (const shard of world.shards) {
    shard.t += dt;
    if (shard.flash > 0) shard.flash -= dt;
    if (shard.kind === 'diver') {
      shard.y += shard.vy * dt;
      shard.x = shard.anchorX + Math.sin(shard.t * 2.4) * 54;
    } else if (shard.kind === 'warden') {
      if (shard.y < PLAY_TOP + 92) shard.y += shard.vy * dt;
      shard.x = shard.anchorX + Math.sin(shard.t * 0.7) * shard.sway;
      if (world.random.chance(dt * 0.9)) {
        world.shards.push({
          kind: 'shard', x: shard.x + world.random.range(-40, 40), y: shard.y + 44,
          vx: 0, vy: 96, radius: 15, hp: 1, t: 0, grazed: false, flash: 0, score: SCORE_SHARD,
        });
      }
    } else {
      shard.y += shard.vy * dt;
      shard.x += Math.sin(shard.t * 1.6) * 12 * dt;
    }
  }
}

function updateFalling(world, dt) {
  for (const seed of world.seeds) { seed.t += dt; seed.y += seed.vy * dt; }
  for (const pickup of world.pickups) { pickup.t += dt; pickup.y += pickup.vy * dt; }
  world.seeds = world.seeds.filter((seed) => seed.y < VIEW_HEIGHT + 14);
  world.pickups = world.pickups.filter((pickup) => pickup.y < VIEW_HEIGHT + 14);
  if ((world.player.spreadSeconds ?? 0) > 0) world.player.spreadSeconds -= dt;
}

function updateParticles(world, dt) {
  for (const p of world.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
  }
  world.particles = world.particles.filter((p) => p.age < p.life);
}

function updateFloaters(world, dt) {
  for (const f of world.floaters) { f.age += dt; f.y -= 34 * dt; }
  world.floaters = world.floaters.filter((f) => f.age < f.life);
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function collide(world) {
  const player = world.player;
  for (const bolt of [...world.bolts]) {
    for (const shard of [...world.shards]) {
      if (distance(bolt, shard) < bolt.radius + shard.radius) {
        world.bolts.splice(world.bolts.indexOf(bolt), 1);
        world.shotsHit += 1;
        shard.hp -= 1;
        shard.flash = 0.08;
        if (shard.hp <= 0) {
          world.shards.splice(world.shards.indexOf(shard), 1);
          breakShard(world, shard);
        }
        break;
      }
    }
  }
  if (player.invulnerable <= 0 && !player.shield) {
    for (const shard of [...world.shards]) {
      const d = distance(player, shard);
      if (d < player.radius + shard.radius - 4) {
        world.shards.splice(world.shards.indexOf(shard), 1);
        burst(world, shard.x, shard.y, '#ff5252', 16);
        loseLife(world);
        break;
      }
      if (!shard.grazed && d < player.radius + shard.radius + GRAZE_DISTANCE) {
        shard.grazed = true;
        world.events.push('graze');
        floater(world, player.x, player.y - 30, 'GRAZE!', '#43e8d8');
        if (world.overdriveActive <= 0) {
          world.overdrive += GRAZE_CHARGE;
          if (world.overdrive >= 1) {
            world.overdrive = 0;
            world.overdriveActive = OVERDRIVE_SECONDS;
            floater(world, player.x, player.y - 52, 'OVERDRIVE!', '#ffd94d');
          }
        }
      }
    }
  } else if (player.shield) {
    for (const shard of [...world.shards]) {
      if (distance(player, shard) < player.radius + shard.radius + 8) {
        world.shards.splice(world.shards.indexOf(shard), 1);
        player.shield = false;
        burst(world, shard.x, shard.y, '#43e8d8', 18);
        world.events.push('boom');
        break;
      }
    }
  }
  for (const shard of [...world.shards]) {
    if (shard.y - shard.radius > VIEW_HEIGHT) {
      world.shards.splice(world.shards.indexOf(shard), 1);
      if (shard.kind !== 'warden') {
        world.score = Math.max(0, world.score - 150);
        world.shake = Math.max(world.shake, 4);
        floater(world, shard.x, VIEW_HEIGHT - 26, 'IT GOT THROUGH! -150', '#ff5252');
      }
    }
  }
  for (const seed of [...world.seeds]) {
    if (distance(player, seed) < player.radius + seed.radius + 6) {
      world.seeds.splice(world.seeds.indexOf(seed), 1);
      const value = world.overdriveActive > 0 ? SCORE_SUNSEED * 2 : SCORE_SUNSEED;
      world.score += value;
      world.seedsCaught += 1;
      floater(world, seed.x, seed.y - 12, `+${value}`, '#43e8d8');
      world.events.push('pickup');
    }
  }
  for (const pickup of [...world.pickups]) {
    if (distance(player, pickup) < player.radius + pickup.radius + 6) {
      world.pickups.splice(world.pickups.indexOf(pickup), 1);
      world.events.push('pickup');
      if (pickup.kind === 'spread') {
        player.spreadSeconds = 10;
        floater(world, pickup.x, pickup.y - 12, 'TWIN CANNON!', '#5dff9d');
      } else if (pickup.kind === 'shield') {
        player.shield = true;
        floater(world, pickup.x, pickup.y - 12, 'AEGIS SHIELD!', '#43e8d8');
      } else {
        world.lives = Math.min(MAX_LIVES, world.lives + 1);
        floater(world, pickup.x, pickup.y - 12, 'EXTRA LIFE!', '#5dff9d');
      }
    }
  }
}
