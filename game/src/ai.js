// Sunset Strikers — players and their brains: teammates run into space,
// opponents press the ball, goalkeepers guard the line and clear after a save.
// The human plays blue number 9; everyone else is driven here.

import { PITCH, FORMATION, TUNING } from './config.js';
import { ballSpeed } from './physics.js';

let nextId = 1;

export function makePlayer(team, slot) {
  return {
    id: nextId++,
    team,
    role: slot.role,
    num: slot.num,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    faceX: team === 'blue' ? 1 : -1,
    faceY: 0,
    speed: TUNING.walkSpeed,
    stamina: 100,
    canSprint: true,
    tackleAt: -10,
    gkClearAt: -1, // when a keeper must boot the ball clear
    homeX: 0,
    homeY: 0,
    isHuman: false,
    aimOffset: 0,
  };
}

export function buildTeams() {
  const teams = { blue: [], red: [] };
  for (const team of ['blue', 'red']) {
    for (const slot of FORMATION) {
      const p = makePlayer(team, slot);
      teams[team].push(p);
    }
  }
  // Blue number 9 is the human striker.
  const striker = teams.blue.find((p) => p.num === 9);
  striker.isHuman = true;
  return teams;
}

// Place both teams for a kickoff. `kickoffTeam` takes the ball at the centre.
export function placeForKickoff(teams, ball, kickoffTeam) {
  for (const team of ['blue', 'red']) {
    const dir = team === 'blue' ? 1 : -1;
    for (const p of teams[team]) {
      const slot = FORMATION.find((s) => s.num === p.num);
      p.x = PITCH.x + PITCH.w * (dir === 1 ? slot.x : 1 - slot.x);
      p.y = PITCH.y + PITCH.h * slot.y;
      p.vx = 0;
      p.vy = 0;
      p.faceX = dir;
      p.faceY = 0;
      p.homeX = p.x;
      p.homeY = p.y;
      p.stamina = 100;
      p.canSprint = true;
      p.gkClearAt = -1;
      p.aimOffset = (Math.random() * 2 - 1) * 0.7;
    }
  }
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.passTarget = null;
  const taker = teams[kickoffTeam].find((p) => p.num === 9) || teams[kickoffTeam][5];
  ball.owner = taker;
  ball.lastTouch = taker;
}

function moveToward(p, tx, ty, dt, speed) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) return;
  const vx = (dx / d) * speed;
  const vy = (dy / d) * speed;
  p.vx += (vx - p.vx) * Math.min(1, TUNING.accel * dt / speed);
  p.vy += (vy - p.vy) * Math.min(1, TUNING.accel * dt / speed);
}

function applyMotion(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.vx *= Math.exp(-6 * dt);
  p.vy *= Math.exp(-6 * dt);
  p.x = Math.max(PITCH.x - 20, Math.min(PITCH.x + PITCH.w + 20, p.x));
  p.y = Math.max(PITCH.y - 20, Math.min(PITCH.y + PITCH.h + 20, p.y));
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > 20) {
    p.faceX = p.vx / sp;
    p.faceY = p.vy / sp;
  }
}

function nearestTo(players, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { player: best, dist: bestD };
}

// Steer one AI player for a frame. `now` is the match clock in seconds.
export function stepAI(p, teams, ball, dt, now) {
  const myTeam = teams[p.team];
  const otherTeam = teams[p.team === 'blue' ? 'red' : 'blue'];
  const myGoalX = p.team === 'blue' ? PITCH.x : PITCH.x + PITCH.w;
  const theirGoalX = p.team === 'blue' ? PITCH.x + PITCH.w : PITCH.x;
  const midY = PITCH.y + PITCH.h / 2;
  const hasBall = ball.owner && ball.owner.team === p.team;
  const iHaveIt = ball.owner === p;

  // ---- Goalkeeper: hold the line, dive at danger, clear after a save. ----
  if (p.role === 'GK') {
    if (iHaveIt) {
      // SPEC: a keeper who has just saved it must boot it clear at once —
      // never hold the ball and stand in front of the goal.
      if (p.gkClearAt < 0) p.gkClearAt = now + TUNING.gkClearDelay;
      return; // stand still until the clearance fires in main.js
    }
    p.gkClearAt = -1;
    const danger = ball.vx * (theirGoalX - ball.x) < 0 || ballSpeed(ball) > 300;
    const ballThreat = Math.abs(ball.x - myGoalX) < TUNING.gkThreatDist && ball.z < 90;
    let gx = myGoalX + (p.team === 'blue' ? TUNING.gkLineOffset : -TUNING.gkLineOffset);
    let gy = midY + (ball.y - midY) * 0.35;
    let speed = TUNING.walkSpeed * 0.8;
    if (ballThreat && danger) {
      // Dive: sprint at the ball to smother the shot.
      gx = ball.x;
      gy = ball.y;
      speed = TUNING.sprintSpeed * 0.95;
    }
    moveToward(p, gx, gy, dt, speed);
    applyMotion(p, dt);
    return;
  }

  // ---- Outfield AI ----
  if (iHaveIt) {
    // Carry it toward goal, veering away from the nearest presser.
    const presser = nearestTo(otherTeam, p.x, p.y);
    let tx = theirGoalX;
    let ty = midY + (p.y - midY) * 0.4;
    if (presser.dist < 90) {
      ty += (p.y - presser.player.y > 0 ? 1 : -1) * 130;
    }
    moveToward(p, tx, ty, dt, TUNING.walkSpeed * 0.92);
  } else if (hasBall) {
    // My team has it: spread out and offer a passing lane.
    const mate = ball.owner;
    const spreadX = p.homeX + (theirGoalX - p.homeX) * 0.25;
    const spreadY = p.homeY + (mate.y - p.homeY) * 0.15;
    // Forwards make runs in behind; midfielders hold the middle.
    const tx = p.role === 'FW' ? spreadX + 60 * (p.team === 'blue' ? 1 : -1) : spreadX;
    moveToward(p, tx, spreadY, dt, TUNING.walkSpeed * 0.85);
    // If a pass is coming my way, go meet it.
    if (ball.passTarget === p) moveToward(p, ball.x, ball.y, dt, TUNING.sprintSpeed * 0.9);
  } else {
    // Defending: the closest two press the carrier, the rest hold shape.
    const carrier = ball.owner;
    const rank = [...myTeam]
      .filter((q) => q.role !== 'GK')
      .sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y));
    const myRank = rank.indexOf(p);
    if (carrier && myRank < 2) {
      moveToward(p, ball.x, ball.y, dt, TUNING.sprintSpeed * 0.88);
    } else if (!carrier) {
      // Loose ball: the closest player chases it.
      if (rank[0] === p) moveToward(p, ball.x, ball.y, dt, TUNING.sprintSpeed * 0.9);
      else moveToward(p, p.homeX, p.homeY, dt, TUNING.walkSpeed * 0.7);
    } else {
      // Hold a goal-side position between the ball and our goal.
      const gx = (ball.x + myGoalX) / 2;
      const gy = (ball.y + midY) / 2;
      moveToward(p, gx, gy, dt, TUNING.walkSpeed * 0.75);
    }
  }
  applyMotion(p, dt);
}

// A tackle attempt: an opponent close to the carrier can win the ball.
export function tryTackle(defender, ball, now) {
  if (!ball.owner || ball.owner.team === defender.team) return false;
  if (now - defender.tackleAt < TUNING.tackleCooldown) return false;
  const d = Math.hypot(defender.x - ball.x, defender.y - ball.y);
  if (d > TUNING.tackleRadius) return false;
  defender.tackleAt = now;
  ball.owner = defender;
  ball.lastTouch = defender;
  ball.passTarget = null;
  return true;
}

// Whoever is closest to a loose ball and close enough takes control of it.
export function tryControl(allPlayers, ball) {
  if (ball.owner || ball.z > 26 || ballSpeed(ball) > 620) return null;
  const { player, dist } = nearestTo(allPlayers, ball.x, ball.y);
  if (player && dist < TUNING.controlRadius) {
    ball.owner = player;
    ball.lastTouch = player;
    ball.passTarget = null;
    return player;
  }
  return null;
}
