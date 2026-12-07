// Sunset Strikers — everything drawn: sunset stadium, striped pitch, goals,
// players in readable kits, the ball with its shadow, crowd, scoreboard and
// the goal / full-time overlays. All art is drawn code, no image files.

import { VIEW_W, VIEW_H, PITCH, GOAL_MOUTH, GOAL_DEPTH, TEAM, TUNING } from './config.js';

// A fixed crowd so the stands do not shimmer between frames.
const CROWD = [];
{
  let seed = 20261207;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  const palette = ['#ffd166', '#f4f1de', '#e07a5f', '#81b29a', '#f2cc8f', '#90be6d', '#f9c74f'];
  for (let i = 0; i < 520; i++) {
    CROWD.push({
      x: rnd() * VIEW_W,
      band: rnd() < 0.5 ? 0 : 1, // 0 = top stand, 1 = bottom stand
      y: rnd(),
      c: palette[Math.floor(rnd() * palette.length)],
      r: 3 + rnd() * 3,
      ph: rnd() * Math.PI * 2,
    });
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrowd(ctx, excitement, time) {
  ctx.fillStyle = '#3a2b4f';
  ctx.fillRect(0, 0, VIEW_W, 62);
  ctx.fillRect(0, VIEW_H - 58, VIEW_W, 58);
  for (const fan of CROWD) {
    const bounce = excitement > 0 ? Math.abs(Math.sin(time * 9 + fan.ph)) * 14 * excitement : 0;
    const y = fan.band === 0 ? 12 + fan.y * 44 - bounce : VIEW_H - 52 + fan.y * 44 - bounce;
    ctx.fillStyle = fan.c;
    ctx.beginPath();
    ctx.arc(fan.x, y, fan.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Stand fascia boards.
  ctx.fillStyle = '#241a33';
  ctx.fillRect(0, 58, VIEW_W, 6);
  ctx.fillRect(0, VIEW_H - 62, VIEW_W, 6);
}

function drawPitch(ctx) {
  // Sunset gradient sky above the pitch edge, then the grass.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#ff9e5e');
  sky.addColorStop(0.35, '#e86a92');
  sky.addColorStop(1, '#5b2a6e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Mown stripes.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3f9e4d' : '#379145';
    ctx.fillRect(PITCH.x + (i * PITCH.w) / 10, PITCH.y, PITCH.w / 10, PITCH.h);
  }
  // Touchlines and halfway line.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 62, 0, Math.PI * 2);
  ctx.stroke();
  // Centre spot and penalty spots.
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const gx of [PITCH.x, PITCH.x + PITCH.w]) {
    const dir = gx === PITCH.x ? 1 : -1;
    // Penalty box and six-yard box.
    ctx.strokeRect(gx, PITCH.y + PITCH.h / 2 - 110, 150 * dir, 220);
    ctx.strokeRect(gx, PITCH.y + PITCH.h / 2 - 62, 62 * dir, 124);
    ctx.beginPath();
    ctx.arc(gx + 105 * dir, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty arc.
    ctx.beginPath();
    ctx.arc(gx + 105 * dir, PITCH.y + PITCH.h / 2, 56, dir === 1 ? -0.9 : Math.PI - 0.9, dir === 1 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
    // Corner arcs: only the quarter inside the pitch.
    const corners = [
      { x: gx, y: PITCH.y, a0: 0, a1: Math.PI / 2 },
      { x: gx, y: PITCH.y + PITCH.h, a0: -Math.PI / 2, a1: 0 },
    ];
    for (const c of corners) {
      ctx.beginPath();
      // Mirror the arc for the right-hand goal.
      const a0 = dir === 1 ? c.a0 : Math.PI - c.a1;
      const a1 = dir === 1 ? c.a1 : Math.PI - c.a0;
      ctx.arc(c.x, c.y, 16, a0, a1);
      ctx.stroke();
    }
  }
}

function drawGoals(ctx) {
  const midY = PITCH.y + PITCH.h / 2;
  for (const side of ['left', 'right']) {
    const gx = side === 'left' ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 'left' ? -1 : 1;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(gx, midY - GOAL_MOUTH / 2, GOAL_DEPTH * dir, GOAL_MOUTH);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + (GOAL_DEPTH * dir * i) / 4, midY - GOAL_MOUTH / 2);
      ctx.lineTo(gx + (GOAL_DEPTH * dir * i) / 4, midY + GOAL_MOUTH / 2);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, midY - GOAL_MOUTH / 2);
    ctx.lineTo(gx + GOAL_DEPTH * dir, midY - GOAL_MOUTH / 2);
    ctx.lineTo(gx + GOAL_DEPTH * dir, midY + GOAL_MOUTH / 2);
    ctx.lineTo(gx, midY + GOAL_MOUTH / 2);
    ctx.stroke();
  }
}

function drawPlayer(ctx, p, isHuman, time) {
  const kit = TEAM[p.team].kit;
  const trim = TEAM[p.team].trim;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 12, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: a kit-coloured circle with a white ring; the human gets a marker.
  ctx.fillStyle = kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y, TUNING.playerRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = trim;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Shirt number.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  if (isHuman) {
    // Bouncing arrow above the player you control.
    const bob = Math.sin(time * 5) * 3;
    ctx.fillStyle = '#ffe66d';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 30 + bob);
    ctx.lineTo(p.x - 8, p.y - 42 + bob);
    ctx.lineTo(p.x + 8, p.y - 42 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawBall(ctx, ball) {
  // Ground shadow shrinks as the ball rises.
  const shrink = Math.max(0.4, 1 - ball.z / 260);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 6, 10 * shrink, 4 * shrink, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - ball.z;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, by, TUNING.ballRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(ball.x, by, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x - 5, by - 4, 1.8, 0, Math.PI * 2);
  ctx.arc(ball.x + 5, by - 4, 1.8, 0, Math.PI * 2);
  ctx.arc(ball.x, by + 6, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

const MATCH_END = 90 * 60;

function formatClock(matchSeconds) {
  const s = Math.min(Math.floor(matchSeconds), MATCH_END);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function drawScoreboard(ctx, game) {
  const w = 420;
  const h = 52;
  const x = (VIEW_W - w) / 2;
  const y = 6;
  ctx.fillStyle = 'rgba(16,12,28,0.88)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#7db4ff';
  ctx.fillText('BLUE', x + 52, y + h / 2);
  ctx.fillStyle = '#ff8a8a';
  ctx.fillText('RED', x + w - 52, y + h / 2);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`${game.score.blue} - ${game.score.red}`, x + w / 2, y + h / 2 - 8);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#ffe66d';
  ctx.fillText(formatClock(game.matchSeconds), x + w / 2, y + h / 2 + 14);
  // Title, top left, on a dark pill so the crowd behind it stays readable.
  ctx.fillStyle = 'rgba(16,12,28,0.55)';
  roundRect(ctx, 12, 8, 236, 46, 8);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#ffe66d';
  ctx.fillText('SUNSET STRIKERS', 18, 26);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('You are BLUE 9', 18, 46);
  // Mute hint, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(game.muted ? 'M: sound off' : 'M: mute', VIEW_W - 18, 26);
}

function drawMeters(ctx, game) {
  const human = game.human;
  const x = 18;
  const y = VIEW_H - 52;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  // Stamina bar.
  ctx.fillStyle = 'rgba(16,12,28,0.7)';
  roundRect(ctx, x - 4, y - 2, 208, 20, 6);
  ctx.fill();
  ctx.fillStyle = human.stamina > 25 ? '#4ade80' : '#f87171';
  const sw = 200 * Math.max(0, human.stamina / 100);
  roundRect(ctx, x, y + 2, sw, 12, 4);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('STAMINA (SHIFT to sprint)', x + 4, y + 8);
  // Shot power bar, only while charging.
  if (game.chargePower > 0) {
    const py = y - 26;
    ctx.fillStyle = 'rgba(16,12,28,0.7)';
    roundRect(ctx, x - 4, py - 2, 208, 20, 6);
    ctx.fill();
    const grad = ctx.createLinearGradient(x, 0, x + 200, 0);
    grad.addColorStop(0, '#fde047');
    grad.addColorStop(1, '#ef4444');
    ctx.fillStyle = grad;
    roundRect(ctx, x, py + 2, 200 * game.chargePower, 12, 4);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText('SHOT POWER — release SPACE!', x + 4, py + 8);
  }
  // Controls hint, bottom right, on a dark pill so the crowd stays behind it.
  const hint = 'WASD move · SHIFT sprint · SPACE hold to shoot · X / click to pass · R restart';
  ctx.textAlign = 'right';
  ctx.font = '12px system-ui, sans-serif';
  const hw = ctx.measureText(hint).width;
  ctx.fillStyle = 'rgba(16,12,28,0.55)';
  roundRect(ctx, VIEW_W - 24 - hw, VIEW_H - 30, hw + 12, 20, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(hint, VIEW_W - 18, VIEW_H - 18);
}

function drawGoalBanner(ctx, game) {
  if (game.phase !== 'goal') return;
  const t = game.phaseTime;
  const pop = Math.min(1, t * 4);
  ctx.save();
  ctx.globalAlpha = Math.min(1, pop * 1.2);
  ctx.translate(VIEW_W / 2, 300);
  ctx.scale(pop, pop);
  ctx.fillStyle = 'rgba(16,12,28,0.82)';
  roundRect(ctx, -260, -58, 520, 116, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffe66d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe66d';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('GOAL!', 0, -4);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(game.lastGoalText, 0, 36);
  ctx.restore();
}

function drawFullTime(ctx, game) {
  if (game.phase !== 'fulltime') return;
  ctx.fillStyle = 'rgba(10,6,20,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe66d';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('FULL TIME', VIEW_W / 2, 250);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(`BLUE ${game.score.blue} — ${game.score.red} RED`, VIEW_W / 2, 330);
  const result =
    game.score.blue > game.score.red ? 'BLUE WINS — Sunset belongs to the Strikers!'
    : game.score.blue < game.score.red ? 'RED WINS — the Strikers fall at sunset.'
    : 'DRAW — honours even under the sunset.';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = game.score.blue >= game.score.red ? '#4ade80' : '#ff8a8a';
  ctx.fillText(result, VIEW_W / 2, 390);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Press R or click to play again', VIEW_W / 2, 440);
}

function drawKickoffHint(ctx, game) {
  if (game.phase !== 'play' || game.matchSeconds > 120) return;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('Kick off! Dribble with WASD, shoot with SPACE, pass with X or click.', VIEW_W / 2, 84);
}

export function render(ctx, game, time) {
  const excitement = game.phase === 'goal' ? 1 : game.crowdExcite;
  // The pitch paints a full-canvas sky first, so the crowd bands go on after it.
  drawPitch(ctx);
  drawCrowd(ctx, excitement, time);
  drawGoals(ctx);
  // Draw the ball under the players when it is on the ground, over them when high.
  const players = [...game.teams.blue, ...game.teams.red].sort((a, b) => a.y - b.y);
  if (game.ball.z < 30) drawBall(ctx, game.ball);
  for (const p of players) drawPlayer(ctx, p, p.isHuman, time);
  if (game.ball.z >= 30) drawBall(ctx, game.ball);
  drawScoreboard(ctx, game);
  drawMeters(ctx, game);
  drawKickoffHint(ctx, game);
  drawGoalBanner(ctx, game);
  drawFullTime(ctx, game);
}
