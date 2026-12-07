// Sunset Strikers — shared constants: pitch, teams, tuning.
// All sizes are in canvas pixels; the pitch is 1160 x 540 inside a 1280 x 720 view.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// The pitch rectangle, leaving a crowd band above and below.
export const PITCH = { x: 60, y: 92, w: 1160, h: 536 };
export const GOAL_MOUTH = 150; // goal mouth height, centred on the pitch middle
export const GOAL_DEPTH = 26; // how far the net sticks out past the goal line
export const CROSSBAR_Z = 64; // a shot must stay under this height to count

// A full match is 120 real seconds, shown as a 90:00 match clock.
export const MATCH_REAL_SECONDS = 120;
export const MATCH_CLOCK_SECONDS = 90 * 60;
export const CLOCK_RATE = MATCH_CLOCK_SECONDS / MATCH_REAL_SECONDS;

export const TEAM = {
  blue: { name: 'BLUE', kit: '#2f7de1', trim: '#ffffff', attack: 1 },
  red: { name: 'RED', kit: '#e14b4b', trim: '#ffffff', attack: -1 },
};

// Starting formation (7 a side): goalkeeper, two defenders, two midfielders, two forwards.
// x is a fraction of the pitch width measured from the team's own goal.
export const FORMATION = [
  { role: 'GK', x: 0.03, y: 0.5, num: 1 },
  { role: 'DF', x: 0.2, y: 0.24, num: 2 },
  { role: 'DF', x: 0.2, y: 0.76, num: 3 },
  { role: 'MF', x: 0.42, y: 0.3, num: 6 },
  { role: 'MF', x: 0.42, y: 0.7, num: 8 },
  { role: 'FW', x: 0.62, y: 0.38, num: 9 },
  { role: 'FW', x: 0.62, y: 0.62, num: 10 },
];

export const TUNING = {
  gkLineOffset: 34, // how far in front of the goal line the keeper stands
  gkThreatDist: 320, // ball this close to goal makes the keeper dive
  walkSpeed: 205,
  sprintSpeed: 305,
  tiredSpeed: 150,
  staminaDrain: 32,
  staminaRegen: 16,
  staminaFloor: 22, // must recover past this before sprinting again
  accel: 1500,
  friction: 0.92,
  ballFriction: 0.35, // per-second damping on the ground
  ballRadius: 9,
  playerRadius: 15,
  controlRadius: 26, // how close a player must be to take the ball
  tackleRadius: 24,
  tackleCooldown: 0.9,
  dribbleOffset: 20, // ball sits this far ahead of a dribbling player
  passSpeed: 520,
  shotSpeedMin: 380,
  shotSpeedMax: 980,
  shotLoft: 260, // upward velocity at full power, makes the rising arc
  gravity: 620, // pulls the ball back down from a lofted shot
  chargeRate: 1.5, // power 0..1 in about two thirds of a second
  gkSaveRadius: 30,
  gkClearDelay: 0.35, // keeper boots it clear this soon after a save
  goalBannerTime: 2.6,
  kickoffPause: 0.8,
};
