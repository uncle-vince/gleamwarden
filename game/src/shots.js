// Deterministic screenshot scenes. Opening the game with ?shot=<name> poses
// a frozen, seeded scene instead of live play, so the maker's screenshots
// (shots.json at the repository root) are real renders of the game's own
// code, identical on every run:
//   ?shot=cover  the title over a live wave-3 firefight (the cover image)
//   ?shot=play   wave 4 at full stretch: divers, a brute, sunseeds, overdrive
//   ?shot=warden wave 5: the Rift Warden with its escort, player shielded
//   ?shot=end    the game-over screen with a final score

import { VIEW_WIDTH, VIEW_HEIGHT } from './config.js';
import { createWorld } from './world.js';

function shard(kind, x, y, extra = {}) {
  const base = {
    kind, x, y, vx: 0, t: 1.3, grazed: false, flash: 0,
    radius: 17, hp: 1, vy: 70, score: 100,
  };
  if (kind === 'diver') Object.assign(base, { radius: 14, score: 150, anchorX: x, sway: 160 });
  if (kind === 'brute') Object.assign(base, { radius: 27, hp: 3, score: 300 });
  if (kind === 'warden') Object.assign(base, { radius: 52, hp: 19, maxHp: 30, score: 1500, anchorX: x, sway: 150 });
  return Object.assign(base, extra);
}

function seedScene(world, score, wave, lives) {
  world.phase = 'playing';
  world.score = score;
  world.hiScore = 48250;
  world.wave = wave;
  world.lives = lives;
  world.player.x = 470;
  world.player.y = 520;
  world.player.invulnerable = 0;
  world.bolts = [
    { x: 459, y: 430, vy: -640, radius: 4 },
    { x: 481, y: 430, vy: -640, radius: 4 },
    { x: 459, y: 330, vy: -640, radius: 4 },
    { x: 481, y: 330, vy: -640, radius: 4 },
  ];
  world.seeds = [
    { x: 356, y: 452, vy: 92, t: 1, radius: 9 },
    { x: 640, y: 380, vy: 92, t: 2, radius: 9 },
  ];
  world.particles = [];
  const sparkOffsets = [
    [-34, -20], [-18, -38], [6, -30], [28, -42], [40, -8], [22, 16],
    [-8, 30], [-38, 22], [-24, -4], [12, -52], [48, 18], [-52, -30],
  ];
  for (const [dx, dy] of sparkOffsets) {
    world.particles.push({
      x: 300 + dx, y: 236 + dy,
      vx: 0, vy: 0, life: 1, age: 0.25, color: '#b79dff', size: 3.6,
    });
  }
}

export function buildShotScene(name) {
  const world = createWorld(4242);
  if (name === 'cover') {
    seedScene(world, 12750, 3, 3);
    world.shards = [
      shard('shard', 180, 170), shard('shard', 300, 236), shard('shard', 560, 150),
      shard('diver', 700, 250), shard('diver', 790, 160), shard('brute', 620, 330),
      shard('shard', 120, 330), shard('shard', 850, 330),
    ];
    world.overdrive = 0.72;
    world.phase = 'title';
  } else if (name === 'play') {
    seedScene(world, 24800, 4, 2);
    world.shards = [
      shard('shard', 150, 150), shard('shard', 265, 215), shard('diver', 420, 140),
      shard('diver', 690, 205), shard('brute', 585, 320), shard('shard', 830, 150),
      shard('shard', 90, 300), shard('diver', 770, 330),
    ];
    world.pickups = [{ x: 545, y: 452, vy: 78, radius: 11, t: 1, kind: 'spread' }];
    world.overdriveActive = 5.2;
    world.floaters = [{ x: 585, y: 278, text: '+600', color: '#ffe97a', age: 0.2, life: 0.9 }];
  } else if (name === 'warden') {
    seedScene(world, 36450, 5, 3);
    world.player.x = 480;
    world.player.shield = true;
    world.shards = [
      shard('warden', 480, 168),
      shard('diver', 190, 260), shard('diver', 770, 260),
      shard('shard', 300, 380), shard('shard', 660, 380),
    ];
    world.overdrive = 0.45;
  } else if (name === 'end') {
    seedScene(world, 41980, 6, 0);
    world.phase = 'gameover';
    world.shotsFired = 412;
    world.shotsHit = 297;
    world.shardsBroken = 138;
    world.seedsCaught = 41;
    world.shards = [shard('shard', 200, 180), shard('diver', 760, 220)];
    world.bolts = [];
  } else {
    return null;
  }
  world.time = 2.65;
  return world;
}

export function shotNameFromLocation(location) {
  const params = new URLSearchParams(location.search);
  return params.get('shot');
}
