// Sunset Strikers — the match itself: loop, clock, human control, goals,
// kickoffs and full time. The match clock runs 90:00 in 120 real seconds.

import { VIEW_W, VIEW_H, PITCH, GOAL_MOUTH, MATCH_CLOCK_SECONDS, CLOCK_RATE, TUNING } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createBall, stepBall, shoot, passBall, clearBall, goalScored, placeBallAt } from './physics.js';
import { buildTeams, placeForKickoff, stepAI, tryTackle, tryControl } from './ai.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const input = createInput(canvas);
const audio = createAudio();

const game = {
  teams: buildTeams(),
  ball: createBall(),
  score: { blue: 0, red: 0 },
  matchSeconds: 0,
  phase: 'play', // play | goal | fulltime
  phaseTime: 0,
  chargePower: 0,
  charging: false,
  crowdExcite: 0,
  lastGoalText: '',
  muted: false,
  human: null,
};
game.human = game.teams.blue.find((p) => p.isHuman);

let lastNow = performance.now();
let elapsed = 0;

function kickoff(team) {
  placeForKickoff(game.teams, game.ball, team);
  game.phase = 'play';
  game.phaseTime = 0;
  game.chargePower = 0;
  game.charging = false;
}

function onGoal(scoringTeam) {
  game.score[scoringTeam] += 1;
  const conceded = scoringTeam === 'blue' ? 'red' : 'blue';
  game.lastGoalText =
    scoringTeam === 'blue'
      ? `BLUE ${game.score.blue} — ${game.score.red} RED · the Strikers strike!`
      : `RED ${game.score.red} — ${game.score.blue} BLUE · the visitors silence the crowd`;
  game.phase = 'goal';
  game.phaseTime = 0;
  game.crowdExcite = 1;
  game.chargePower = 0;
  game.charging = false;
  audio.cheer();
  audio.whistle('goal');
  // A goal against the crowd's team gets a groan instead of a second cheer.
  if (scoringTeam === 'red') audio.groan();
}

function onFullTime() {
  game.phase = 'fulltime';
  game.phaseTime = 0;
  game.chargePower = 0;
  game.charging = false;
  audio.whistle('fulltime');
}

// The human striker: movement, sprint with stamina, charged shots, passes.
function stepHuman(dt) {
  const h = game.human;
  const mv = input.moveVector();
  const wantSprint = input.sprinting() && h.canSprint && (mv.x !== 0 || mv.y !== 0);
  if (wantSprint && h.stamina > 0) {
    h.stamina = Math.max(0, h.stamina - TUNING.staminaDrain * dt);
    if (h.stamina <= 0) h.canSprint = false;
  } else {
    h.stamina = Math.min(100, h.stamina + TUNING.staminaRegen * dt);
    if (h.stamina > TUNING.staminaFloor) h.canSprint = true;
  }
  const speed = !h.canSprint || h.stamina <= 0
    ? TUNING.tiredSpeed
    : wantSprint
      ? TUNING.sprintSpeed
      : TUNING.walkSpeed;
  h.vx += (mv.x * speed - h.vx) * Math.min(1, 14 * dt);
  h.vy += (mv.y * speed - h.vy) * Math.min(1, 14 * dt);
  h.x += h.vx * dt;
  h.y += h.vy * dt;
  h.x = Math.max(PITCH.x - 20, Math.min(PITCH.x + PITCH.w + 20, h.x));
  h.y = Math.max(PITCH.y - 20, Math.min(PITCH.y + PITCH.h + 20, h.y));
  const sp = Math.hypot(h.vx, h.vy);
  if (sp > 20) {
    h.faceX = h.vx / sp;
    h.faceY = h.vy / sp;
  }

  // ---- Charged shot. The power is read at release, before anything clears it.
  const hasBall = game.ball.owner === h;
  if (hasBall && input.isDown('Space')) {
    if (!game.charging) {
      game.charging = true;
      game.chargePower = 0;
    }
    game.chargePower = Math.min(1, game.chargePower + TUNING.chargeRate * dt);
  }
  if (game.charging && input.wasReleased('Space')) {
    // SPEC: release fires the shot at the power built up — never zero it first.
    const power = Math.max(0.15, game.chargePower);
    game.charging = false;
    game.chargePower = 0;
    if (hasBall) {
      h.aimOffset = (Math.random() * 2 - 1) * 0.7;
      shoot(game.ball, h, power);
      audio.kick(power);
    }
  }
  if (!hasBall) {
    game.charging = false;
    game.chargePower = 0;
  }

  // ---- Pass: X key, or a mouse click toward a teammate.
  if (hasBall && (input.wasPressed('KeyX') || input.mouseClicked())) {
    const target = pickPassTarget(h);
    if (target && passBall(game.ball, h, target)) audio.pass();
  }
}

function pickPassTarget(passer) {
  const mates = game.teams[passer.team].filter((p) => p !== passer && p.role !== 'GK');
  if (mates.length === 0) return null;
  // Click: prefer the teammate nearest the click point. Key: prefer the one
  // most in the direction the player is facing.
  const mouse = input.mousePos();
  const clicked = input.mouseClicked();
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const dx = m.x - passer.x;
    const dy = m.y - passer.y;
    const dist = Math.hypot(dx, dy) || 1;
    let score;
    if (clicked) {
      score = -Math.hypot(m.x - mouse.x, m.y - mouse.y) - dist * 0.2;
    } else {
      const align = (dx * passer.faceX + dy * passer.faceY) / dist;
      score = align * 2 - dist / 400;
    }
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

function stepMatch(dt) {
  game.matchSeconds += dt * CLOCK_RATE;
  if (game.matchSeconds >= MATCH_CLOCK_SECONDS) {
    game.matchSeconds = MATCH_CLOCK_SECONDS;
    onFullTime();
    return;
  }

  stepHuman(dt);
  const allPlayers = [...game.teams.blue, ...game.teams.red];
  for (const p of allPlayers) {
    if (p.isHuman) continue;
    stepAI(p, game.teams, game.ball, dt, game.matchSeconds);
  }

  // Goalkeeper clearances: a keeper holding the ball after a save boots it
  // upfield after a short delay — never stands still holding it.
  for (const team of ['blue', 'red']) {
    const gk = game.teams[team].find((p) => p.role === 'GK');
    if (gk && game.ball.owner === gk && gk.gkClearAt > 0 && game.matchSeconds >= gk.gkClearAt) {
      const mates = game.teams[team].filter((p) => p.role !== 'GK');
      const upfield = mates.sort((a, b) => {
        const da = team === 'blue' ? a.x : -a.x;
        const db = team === 'blue' ? b.x : -b.x;
        return db - da;
      })[0];
      clearBall(game.ball, gk, upfield);
      gk.gkClearAt = -1;
      audio.kick(0.9);
    }
  }

  // Tackles and loose-ball control.
  for (const p of allPlayers) {
    if (p.isHuman) continue;
    tryTackle(p, game.ball, game.matchSeconds);
  }
  // The human can tackle too, by running into the carrier.
  if (game.ball.owner && game.ball.owner.team !== 'blue') {
    tryTackle(game.human, game.ball, game.matchSeconds);
  }
  const ownerBefore = game.ball.owner;
  const controlled = tryControl(allPlayers, game.ball);
  // A keeper smothering a shot gets a save sound.
  if (controlled && controlled.role === 'GK' && ownerBefore !== controlled) {
    audio.save();
    controlled.gkClearAt = game.matchSeconds + TUNING.gkClearDelay;
  }

  const event = stepBall(game.ball, dt);
  const scorer = goalScored(game.ball, event);
  if (scorer) {
    onGoal(scorer);
    return;
  }
  if (event === 'behind-left' || event === 'behind-right') {
    // Ball out behind the goal outside the mouth: goal kick to that keeper,
    // who then clears it upfield after a short delay (see the clearance block).
    const defending = event === 'behind-left' ? 'blue' : 'red';
    const gk = game.teams[defending].find((p) => p.role === 'GK');
    placeBallAt(game.ball, gk.x + (defending === 'blue' ? 30 : -30), gk.y, gk);
    gk.gkClearAt = game.matchSeconds + TUNING.gkClearDelay;
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  elapsed += dt;
  audio.unlock();

  if (game.phase === 'play') {
    stepMatch(dt);
  } else if (game.phase === 'goal') {
    game.phaseTime += dt;
    // Let the ball settle behind the net, then restart from the centre.
    if (game.phaseTime >= TUNING.goalBannerTime) {
      kickoff(game.score.blue > game.score.red ? 'red' : 'blue');
    }
  } else if (game.phase === 'fulltime') {
    game.phaseTime += dt;
    if (input.wasPressed('KeyR') || input.mouseClicked()) {
      audio.click();
      game.score = { blue: 0, red: 0 };
      game.matchSeconds = 0;
      kickoff('blue');
    }
  }

  // Crowd excitement decays after a goal.
  if (game.phase !== 'goal') game.crowdExcite = Math.max(0, game.crowdExcite - dt * 0.25);
  if (input.wasPressed('KeyM')) game.muted = audio.toggleMute();

  render(ctx, game, elapsed);
  input.endFrame();
  requestAnimationFrame(frame);
}

kickoff('blue');
audio.whistle('short');
requestAnimationFrame(frame);

// Test hooks for the maker's own play-tests and screenshots: they drive the
// game's real state (clock, goals, ball) through the same code paths as play.
window.__game = {
  game,
  state() {
    return {
      phase: game.phase,
      score: { ...game.score },
      clock: game.matchSeconds,
      ball: { x: Math.round(game.ball.x), y: Math.round(game.ball.y), z: Math.round(game.ball.z), owner: game.ball.owner ? `${game.ball.owner.team}${game.ball.owner.num}` : null },
      human: { x: Math.round(game.human.x), y: Math.round(game.human.y), stamina: Math.round(game.human.stamina) },
      charge: game.chargePower,
    };
  },
  debug: {
    setClock(seconds) {
      game.matchSeconds = Math.min(seconds, MATCH_CLOCK_SECONDS - 1);
    },
    setScore(blue, red) {
      game.score.blue = blue;
      game.score.red = red;
    },
    goal(team) {
      onGoal(team);
    },
    placeBall(x, y) {
      placeBallAt(game.ball, x, y, null);
    },
    giveBallToHuman() {
      game.ball.owner = game.human;
      game.ball.lastTouch = game.human;
    },
    teleportHuman(x, y) {
      game.human.x = x;
      game.human.y = y;
      game.human.vx = 0;
      game.human.vy = 0;
    },
  },
};
