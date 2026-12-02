// GLEAMWARDEN tuning: playfield, palette and the numbers that shape a run.
// Everything visual in the game traces back to these constants, so a balance
// pass is a one-file change.

export const VIEW_WIDTH = 960;
export const VIEW_HEIGHT = 640;
export const HUD_HEIGHT = 56;
export const PLAY_TOP = HUD_HEIGHT + 8;

export const PLAYER_SPEED = 430;          // px per second, keyboard flight
export const PLAYER_RADIUS = 15;
export const START_LIVES = 3;
export const MAX_LIVES = 5;

export const BOLT_SPEED = 640;
export const BOLT_COOLDOWN = 0.16;        // seconds between bolts, single cannon
export const OVERDRIVE_COOLDOWN = 0.085;  // seconds between bolts in overdrive
export const OVERDRIVE_SECONDS = 8;
export const GRAZE_DISTANCE = 44;         // near-miss ring that charges overdrive
export const GRAZE_CHARGE = 0.14;         // meter gained per grazed shard

export const SCORE_SHARD = 100;
export const SCORE_DIVER = 150;
export const SCORE_BRUTE = 300;
export const SCORE_WARDEN = 1500;
export const SCORE_SUNSEED = 250;
export const SCORE_WAVE_CLEAR = 500;

export const COLORS = {
  ink: '#050914',
  deep: '#0a1230',
  panel: '#0d1838',
  starDim: '#3d5a8f',
  starBright: '#bcd7ff',
  gleam: '#ffd94d',       // the player's golden light
  gleamHot: '#fff3b0',
  bolt: '#ffe97a',
  cyan: '#43e8d8',        // sunseeds and friendly pickups
  magenta: '#ff4d8d',     // divers, the fast threat
  shard: '#9d7bff',       // standard gloam shards
  shardDark: '#5f43b8',
  brute: '#ff7847',       // armoured brutes
  warden: '#ff3860',      // the Rift Warden
  danger: '#ff5252',
  text: '#eaf3ff',
  textDim: '#8fb0dd',
  good: '#5dff9d',
};
