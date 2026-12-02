// Rendering: every pixel of GLEAMWARDEN is drawn here — the starfield
// harbour, the crescent skiff, the four shard kinds, the HUD and the title,
// wave-clear and game-over screens. Bold shapes and high contrast keep the
// nearest threat readable at a glance, even shrunk to a thumbnail.

import { VIEW_WIDTH, VIEW_HEIGHT, HUD_HEIGHT, COLORS } from './config.js';
import { createRandom } from './random.js';

const stars = (() => {
  const random = createRandom(777);
  return Array.from({ length: 130 }, () => ({
    x: random.range(0, VIEW_WIDTH),
    y: random.range(0, VIEW_HEIGHT),
    size: random.range(0.7, 2.2),
    bright: random.chance(0.3),
  }));
})();

function text(ctx, value, x, y, size, color, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px 'Trebuchet MS', 'Segoe UI', Verdana, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

export function drawWorld(ctx, world) {
  drawSky(ctx, world);
  const shakeX = world.shake > 0 ? (Math.random() - 0.5) * world.shake : 0;
  const shakeY = world.shake > 0 ? (Math.random() - 0.5) * world.shake : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawHarbourLine(ctx, world);
  for (const seed of world.seeds) drawSunseed(ctx, seed, world.time);
  for (const pickup of world.pickups) drawPickup(ctx, pickup, world.time);
  for (const shard of world.shards) drawShard(ctx, shard, world.time);
  for (const bolt of world.bolts) drawBolt(ctx, bolt);
  if (world.phase !== 'gameover') drawPlayer(ctx, world);
  drawParticles(ctx, world);
  ctx.restore();
  drawFloaters(ctx, world);
  if (world.phase === 'title') drawTitle(ctx, world);
  if (world.phase === 'waveclear') drawWaveClear(ctx, world);
  if (world.phase === 'gameover') drawGameOver(ctx, world);
  if (world.paused) drawPaused(ctx);
  drawHud(ctx, world);
}

function drawSky(ctx, world) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  gradient.addColorStop(0, COLORS.deep);
  gradient.addColorStop(0.55, '#0a1a3d');
  gradient.addColorStop(1, '#123058');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  glow(ctx, 180, 190, 210, 'rgba(109, 74, 255, 0.20)');
  glow(ctx, 800, 430, 240, 'rgba(32, 178, 190, 0.16)');
  glow(ctx, 700, 120, 150, 'rgba(255, 77, 141, 0.10)');
  for (const star of stars) {
    const drift = (star.y + world.time * (star.bright ? 9 : 4)) % VIEW_HEIGHT;
    ctx.fillStyle = star.bright ? COLORS.starBright : COLORS.starDim;
    ctx.globalAlpha = star.bright ? 0.95 : 0.55;
    ctx.fillRect(star.x, drift, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function glow(ctx, x, y, radius, color) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawHarbourLine(ctx, world) {
  const y = VIEW_HEIGHT - 14;
  ctx.strokeStyle = 'rgba(67, 232, 216, 0.5)';
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 10]);
  ctx.lineDashOffset = -world.time * 24;
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(VIEW_WIDTH, y);
  ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, '— HARBOUR LINE · DO NOT LET THEM THROUGH —', VIEW_WIDTH / 2, y - 12, 11, 'rgba(143,176,221,0.65)');
}

function drawPlayer(ctx, world) {
  const { x, y } = world.player;
  const blink = world.player.invulnerable > 0 && Math.floor(world.time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(world.player.tilt * 0.5);
  if (world.player.shield) {
    ctx.strokeStyle = 'rgba(67,232,216,0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.stroke();
  }
  const flame = 10 + Math.sin(world.time * 31) * 4;
  ctx.fillStyle = '#ff9a3d';
  ctx.beginPath();
  ctx.moveTo(-6, 14);
  ctx.lineTo(0, 14 + flame);
  ctx.lineTo(6, 14);
  ctx.closePath();
  ctx.fill();
  if (!blink) {
    ctx.fillStyle = COLORS.gleam;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.quadraticCurveTo(7, -6, 20, 10);
    ctx.quadraticCurveTo(9, 15, 0, 11);
    ctx.quadraticCurveTo(-9, 15, -20, 10);
    ctx.quadraticCurveTo(-7, -6, 0, -20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.gleamHot;
    ctx.beginPath();
    ctx.arc(0, -3, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#123058';
    ctx.beginPath();
    ctx.arc(0, -3, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBolt(ctx, bolt) {
  ctx.fillStyle = COLORS.bolt;
  ctx.shadowColor = COLORS.bolt;
  ctx.shadowBlur = 10;
  ctx.fillRect(bolt.x - 2.5, bolt.y - 10, 5, 16);
  ctx.shadowBlur = 0;
}

function drawShard(ctx, shard, time) {
  ctx.save();
  ctx.translate(shard.x, shard.y);
  const flash = shard.flash > 0;
  if (shard.kind === 'shard') {
    ctx.rotate(Math.sin(shard.t * 1.6) * 0.35);
    ctx.fillStyle = flash ? '#ffffff' : COLORS.shard;
    polygon(ctx, 5, shard.radius, shard.radius * 0.55);
    ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : COLORS.shardDark;
    polygon(ctx, 5, shard.radius * 0.55, shard.radius * 0.3);
    ctx.fill();
  } else if (shard.kind === 'diver') {
    ctx.rotate(Math.sin(shard.t * 2.4) * 0.5);
    ctx.fillStyle = flash ? '#ffffff' : COLORS.magenta;
    ctx.beginPath();
    ctx.moveTo(0, shard.radius);
    ctx.quadraticCurveTo(-shard.radius, -shard.radius * 0.4, 0, -shard.radius);
    ctx.quadraticCurveTo(shard.radius, -shard.radius * 0.4, 0, shard.radius);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd7e8';
    ctx.beginPath();
    ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (shard.kind === 'brute') {
    ctx.rotate(shard.t * 0.5);
    ctx.fillStyle = flash ? '#ffffff' : COLORS.brute;
    polygon(ctx, 6, shard.radius, shard.radius * 0.8);
    ctx.fill();
    ctx.rotate(-shard.t * 0.5);
    drawHpPips(ctx, shard);
  } else if (shard.kind === 'warden') {
    ctx.rotate(Math.sin(time * 0.8) * 0.12);
    ctx.fillStyle = flash ? '#ffffff' : COLORS.warden;
    polygon(ctx, 8, shard.radius, shard.radius * 0.62);
    ctx.fill();
    ctx.fillStyle = '#2a0a18';
    polygon(ctx, 8, shard.radius * 0.62, shard.radius * 0.4);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(0, 0, 10 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(-Math.sin(time * 0.8) * 0.12);
    const ratio = Math.max(0, shard.hp / shard.maxHp);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(-46, -shard.radius - 18, 92, 7);
    ctx.fillStyle = COLORS.warden;
    ctx.fillRect(-46, -shard.radius - 18, 92 * ratio, 7);
    text(ctx, 'RIFT WARDEN', 0, -shard.radius - 30, 12, '#ffb3c6');
  }
  ctx.restore();
}

function polygon(ctx, sides, radius, inner) {
  ctx.beginPath();
  for (let i = 0; i < sides * 2; i++) {
    const r = i % 2 === 0 ? radius : inner;
    const angle = (i / (sides * 2)) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawHpPips(ctx, shard) {
  for (let i = 0; i < shard.hp; i++) {
    ctx.fillStyle = '#ffe1d1';
    ctx.fillRect(-shard.radius + 6 + i * 11, shard.radius + 6, 8, 4);
  }
}

function drawSunseed(ctx, seed, time) {
  const pulse = 1 + Math.sin(time * 6 + seed.t * 3) * 0.15;
  ctx.save();
  ctx.translate(seed.x, seed.y);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = COLORS.cyan;
  ctx.shadowColor = COLORS.cyan;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = COLORS.cyan;
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + time * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * 10, Math.sin(angle) * 10);
    ctx.lineTo(Math.cos(angle) * 14, Math.sin(angle) * 14);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPickup(ctx, pickup, time) {
  ctx.save();
  ctx.translate(pickup.x, pickup.y + Math.sin(time * 4 + pickup.t) * 3);
  ctx.fillStyle = '#0d2b26';
  ctx.strokeStyle = COLORS.good;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const label = pickup.kind === 'spread' ? 'T' : pickup.kind === 'shield' ? 'S' : '+';
  text(ctx, label, 0, 1, 13, COLORS.good);
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, world) {
  for (const f of world.floaters) {
    ctx.globalAlpha = 1 - f.age / f.life;
    text(ctx, f.text, f.x, f.y, 15, f.color);
  }
  ctx.globalAlpha = 1;
}

export function drawHud(ctx, world) {
  ctx.fillStyle = 'rgba(5, 9, 20, 0.88)';
  ctx.fillRect(0, 0, VIEW_WIDTH, HUD_HEIGHT);
  ctx.fillStyle = COLORS.gleam;
  ctx.fillRect(0, HUD_HEIGHT - 3, VIEW_WIDTH, 3);
  text(ctx, `SCORE ${String(world.score).padStart(6, '0')}`, VIEW_WIDTH / 2, 21, 25, COLORS.text);
  text(ctx, `HI ${String(Math.max(world.hiScore, world.score)).padStart(6, '0')}`, VIEW_WIDTH / 2, 44, 12, COLORS.textDim);
  text(ctx, 'LIVES', 26, 15, 11, COLORS.textDim, 'left');
  for (let i = 0; i < world.lives; i++) drawLifeIcon(ctx, 34 + i * 30, 38);
  text(ctx, `WAVE ${Math.max(1, world.wave)}`, VIEW_WIDTH - 26, 21, 22, COLORS.cyan, 'right');
  const meterWidth = 150;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(VIEW_WIDTH - 26 - meterWidth, 38, meterWidth, 9);
  const fill = world.overdriveActive > 0 ? world.overdriveActive / 8 : world.overdrive;
  ctx.fillStyle = world.overdriveActive > 0 ? COLORS.gleam : '#43e8d8';
  ctx.fillRect(VIEW_WIDTH - 26 - meterWidth, 38, meterWidth * Math.min(1, fill), 9);
  text(ctx, world.overdriveActive > 0 ? 'OVERDRIVE!' : 'GRAZE', VIEW_WIDTH - 34 - meterWidth, 42, 11, world.overdriveActive > 0 ? COLORS.gleam : COLORS.textDim, 'right');
}

function drawLifeIcon(ctx, x, y) {
  ctx.fillStyle = COLORS.gleam;
  ctx.beginPath();
  ctx.moveTo(x, y - 9);
  ctx.quadraticCurveTo(x + 4, y - 2, x + 10, y + 6);
  ctx.quadraticCurveTo(x + 4, y + 8, x, y + 5);
  ctx.quadraticCurveTo(x - 4, y + 8, x - 10, y + 6);
  ctx.quadraticCurveTo(x - 4, y - 2, x, y - 9);
  ctx.closePath();
  ctx.fill();
}

function dimScreen(ctx, alpha) {
  ctx.fillStyle = `rgba(3, 6, 14, ${alpha})`;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
}

function drawTitle(ctx, world) {
  dimScreen(ctx, 0.45);
  text(ctx, 'GLEAMWARDEN', VIEW_WIDTH / 2, 196, 72, COLORS.gleam);
  text(ctx, 'T I D E   O F   S H A R D S', VIEW_WIDTH / 2, 248, 22, COLORS.cyan);
  text(ctx, 'The gloam is falling. Hold the harbour line.', VIEW_WIDTH / 2, 306, 19, COLORS.text);
  text(ctx, 'Move: WASD / Arrows / Mouse      Fire: Space / Click', VIEW_WIDTH / 2, 356, 17, COLORS.textDim);
  text(ctx, 'Catch sunseeds · Skim shards to charge OVERDRIVE · Brutes drop pickups', VIEW_WIDTH / 2, 386, 17, COLORS.textDim);
  if (Math.floor(world.time * 1.6) % 2 === 0) {
    text(ctx, 'PRESS ENTER OR CLICK TO PLAY', VIEW_WIDTH / 2, 448, 24, COLORS.good);
  }
  text(ctx, 'Every 5th wave, the Rift Warden comes itself.', VIEW_WIDTH / 2, 566, 15, '#ffb3c6');
}

function drawWaveClear(ctx, world) {
  text(ctx, `WAVE ${world.wave} CLEAR!`, VIEW_WIDTH / 2, 250, 44, COLORS.good);
  text(ctx, `Next: WAVE ${world.wave + 1}`, VIEW_WIDTH / 2, 300, 22, COLORS.text);
}

function drawGameOver(ctx, world) {
  dimScreen(ctx, 0.62);
  text(ctx, 'GAME OVER', VIEW_WIDTH / 2, 208, 68, COLORS.danger);
  text(ctx, 'The tide takes the harbour… this time.', VIEW_WIDTH / 2, 262, 18, COLORS.textDim);
  text(ctx, `FINAL SCORE  ${world.score}`, VIEW_WIDTH / 2, 330, 40, COLORS.gleam);
  const accuracy = world.shotsFired > 0 ? Math.round((world.shotsHit / world.shotsFired) * 100) : 0;
  text(ctx, `Wave reached ${world.wave}   ·   Shards broken ${world.shardsBroken}   ·   Sunseeds ${world.seedsCaught}   ·   Accuracy ${accuracy}%`, VIEW_WIDTH / 2, 386, 18, COLORS.text);
  text(ctx, `Best ${Math.max(world.hiScore, world.score)}`, VIEW_WIDTH / 2, 422, 17, COLORS.textDim);
  if (Math.floor(world.time * 1.6) % 2 === 0) {
    text(ctx, 'PRESS ENTER OR CLICK TO PLAY AGAIN', VIEW_WIDTH / 2, 486, 22, COLORS.good);
  }
}

function drawPaused(ctx) {
  dimScreen(ctx, 0.5);
  text(ctx, 'PAUSED', VIEW_WIDTH / 2, 300, 48, COLORS.text);
  text(ctx, 'Press P to resume', VIEW_WIDTH / 2, 352, 18, COLORS.textDim);
}
