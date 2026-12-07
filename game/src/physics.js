// Sunset Strikers — ball physics: rolling, lofted shots, passes, goal detection.
// The ball has a height (z) and vertical speed (vz) so a charged shot rises
// in an arc and lands again; its shadow stays on the ground to read the arc.

import { PITCH, GOAL_MOUTH, GOAL_DEPTH, CROSSBAR_Z, TUNING } from './config.js';

export function createBall() {
  return {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH.y + PITCH.h / 2,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    owner: null, // the player currently dribbling it, or null when loose
    lastTouch: null,
    passTarget: null, // the teammate a pass is travelling to, if any
  };
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

function clampToPitch(ball) {
  const top = PITCH.y;
  const bottom = PITCH.y + PITCH.h;
  const left = PITCH.x;
  const right = PITCH.x + PITCH.w;
  const midY = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(ball.y - midY) < GOAL_MOUTH / 2;

  // Sidelines: the ball bounces back in so play never stalls.
  if (ball.y < top + TUNING.ballRadius) {
    ball.y = top + TUNING.ballRadius;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y > bottom - TUNING.ballRadius) {
    ball.y = bottom - TUNING.ballRadius;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  // Goal lines outside the mouth: a goal kick, the ball goes back to the keeper.
  if (ball.x < left - GOAL_DEPTH && !inMouth) {
    return 'behind-left';
  }
  if (ball.x > right + GOAL_DEPTH && !inMouth) {
    return 'behind-right';
  }
  // Inside the mouth the ball may cross the line; goal detection reads it.
  if (ball.x < left - GOAL_DEPTH - 4 && inMouth) return 'crossed-left';
  if (ball.x > right + GOAL_DEPTH + 4 && inMouth) return 'crossed-right';
  return null;
}

// Advance the ball one frame. Returns 'goal-blue' | 'goal-red' |
// 'behind-left' | 'behind-right' | null.
export function stepBall(ball, dt) {
  if (ball.owner) {
    // Dribbling: the ball rides just ahead of its owner's facing.
    const o = ball.owner;
    const fx = o.faceX;
    const fy = o.faceY;
    ball.x = o.x + fx * TUNING.dribbleOffset;
    ball.y = o.y + fy * TUNING.dribbleOffset;
    ball.z = 0;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    return null;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= TUNING.gravity * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  // Ground friction, stronger the slower the ball gets.
  const damp = Math.exp(-TUNING.ballFriction * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  if (ballSpeed(ball) < 4) {
    ball.vx = 0;
    ball.vy = 0;
  }
  // A pass that arrives is collected by its target, or dies on arrival.
  if (ball.passTarget) {
    const t = ball.passTarget;
    const d = Math.hypot(ball.x - t.x, ball.y - t.y);
    if (d < TUNING.controlRadius || ballSpeed(ball) < 60) {
      ball.passTarget = null;
    }
  }
  return clampToPitch(ball);
}

// Put the ball at a spot, still, optionally in a player's control.
// Used for goal kicks and for the maker's play-test hooks.
export function placeBallAt(ball, x, y, owner = null) {
  ball.owner = owner;
  ball.lastTouch = owner;
  ball.x = x;
  ball.y = y;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.passTarget = null;
}

// A shot from `shooter` toward the opposing goal.
// `power` is 0..1, captured at the moment the key is released — never zeroed
// before the shot is taken (see main.js: the release handler reads the charge
// first and only then clears it).
export function shoot(ball, shooter, power) {
  const goalX = shooter.team === 'blue' ? PITCH.x + PITCH.w : PITCH.x;
  const midY = PITCH.y + PITCH.h / 2;
  // Aim at the far post with a little spread so shots are not automatic.
  const aimY = midY + (shooter.aimOffset ?? 0) * (GOAL_MOUTH / 2 - 12);
  const dx = goalX - ball.x;
  const dy = aimY - ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = TUNING.shotSpeedMin + power * (TUNING.shotSpeedMax - TUNING.shotSpeedMin);
  ball.owner = null;
  ball.passTarget = null;
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  ball.vz = power * TUNING.shotLoft;
  ball.lastTouch = shooter;
}

// A pass from `passer` toward `target` (or toward the mouse direction when
// no target is given): the ball travels on the ground and leads the receiver.
export function passBall(ball, passer, target) {
  if (!target) return false;
  const lead = 0.25;
  const tx = target.x + (target.vx || 0) * lead;
  const ty = target.y + (target.vy || 0) * lead;
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  ball.owner = null;
  ball.vx = (dx / dist) * TUNING.passSpeed;
  ball.vy = (dy / dist) * TUNING.passSpeed;
  ball.vz = 0;
  ball.passTarget = target;
  ball.lastTouch = passer;
  return true;
}

// A goalkeeper clearance: a long high ball upfield toward a teammate.
export function clearBall(ball, keeper, target) {
  const tx = target ? target.x : PITCH.x + PITCH.w / 2;
  const ty = target ? target.y : PITCH.y + PITCH.h / 2;
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = 780;
  ball.owner = null;
  ball.passTarget = target || null;
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  ball.vz = 190;
  ball.lastTouch = keeper;
}

// Did the ball cross a goal line inside the mouth and under the bar?
export function goalScored(ball, event) {
  if (!event) return null;
  if (ball.z > CROSSBAR_Z) return null;
  if (event === 'crossed-right') return 'blue'; // blue attacks right
  if (event === 'crossed-left') return 'red';
  return null;
}
