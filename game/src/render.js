// Everything the eye sees: the stand, the marked pitch, the goals, the players and the ball,
// and the screens (title, half-time, full-time, paused) with the goal banner over live play.
// The world is drawn from its state only; this file never changes a rule.

import { FONT, GOAL, GOAL_CENTRE_Y, PALETTE, PITCH, VIEW } from './config.js';
import { drawCrowd } from './crowd.js';
import { drawControlsHint, drawScoreboard, drawStaminaBar } from './hud.js';
import { PHASE_FULL, PHASE_GOAL, PHASE_HALF, PHASE_KICKOFF, PHASE_PLAY } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_HALF = 'half';
export const SCREEN_FULL = 'full';
export const SCREEN_PAUSED = 'paused';

function drawPitch(context) {
  const { x, y, width, height } = PITCH;
  const stripe = 10;
  for (let i = 0; i < stripe; i += 1) {
    context.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
    context.fillRect(x + (width / stripe) * i, y, width / stripe + 1, height);
  }
  context.strokeStyle = PALETTE.line;
  context.lineWidth = 3;
  context.strokeRect(x, y, width, height);
  // Halfway line and centre circle.
  context.beginPath();
  context.moveTo(x + width / 2, y);
  context.lineTo(x + width / 2, y + height);
  context.stroke();
  context.beginPath();
  context.arc(x + width / 2, y + height / 2, 72, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = PALETTE.line;
  context.beginPath();
  context.arc(x + width / 2, y + height / 2, 5, 0, Math.PI * 2);
  context.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const left = side === 0;
    const boxX = left ? x : x + width - 168;
    const sixX = left ? x : x + width - 72;
    context.strokeRect(boxX, y + height / 2 - 132, 168, 264);
    context.strokeRect(sixX, y + height / 2 - 72, 72, 144);
    context.beginPath();
    context.arc(left ? x + 116 : x + width - 116, y + height / 2, 4, 0, Math.PI * 2);
    context.fill();
    // Penalty arc.
    context.beginPath();
    context.arc(left ? x + 116 : x + width - 116, y + height / 2, 62,
      left ? -Math.PI / 3.4 : Math.PI - Math.PI / 3.4,
      left ? Math.PI / 3.4 : Math.PI + Math.PI / 3.4);
    context.stroke();
    // Corner arcs.
    const cy = left ? y : y;
    context.beginPath();
    context.arc(left ? x : x + width, cy, 14, left ? 0 : Math.PI / 2, left ? Math.PI / 2 : Math.PI);
    context.stroke();
    context.beginPath();
    context.arc(left ? x : x + width, y + height, 14, left ? -Math.PI / 2 : Math.PI, left ? 0 : Math.PI * 1.5);
    context.stroke();
  }
}

function drawGoals(context) {
  const { x, y, width, height } = PITCH;
  const top = GOAL_CENTRE_Y - GOAL.mouth / 2;
  const bottom = GOAL_CENTRE_Y + GOAL.mouth / 2;
  for (const side of [0, 1]) {
    const left = side === 0;
    const gx = left ? x - GOAL.depth : x + width;
    const gx2 = left ? x : x + width + GOAL.depth;
    context.fillStyle = 'rgba(232, 238, 242, 0.16)';
    context.fillRect(Math.min(gx, gx2), top, GOAL.depth, GOAL.mouth);
    context.strokeStyle = PALETTE.goalNet;
    context.lineWidth = 1;
    for (let ny = top + 10; ny < bottom; ny += 12) {
      context.beginPath();
      context.moveTo(Math.min(gx, gx2), ny);
      context.lineTo(Math.max(gx, gx2), ny);
      context.stroke();
    }
    for (let nx = Math.min(gx, gx2) + 8; nx < Math.max(gx, gx2); nx += 10) {
      context.beginPath();
      context.moveTo(nx, top);
      context.lineTo(nx, bottom);
      context.stroke();
    }
    context.strokeStyle = PALETTE.post;
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(gx, top);
    context.lineTo(gx2, top);
    context.lineTo(gx2, bottom);
    context.lineTo(gx, bottom);
    context.stroke();
  }
}

function drawPlayer(context, player, team) {
  const shadowY = player.y + 12;
  context.fillStyle = PALETTE.shadow;
  context.beginPath();
  context.ellipse(player.x, shadowY, 12, 4, 0, 0, Math.PI * 2);
  context.fill();
  // Controlled player: a gold ring and a small arrow above.
  if (player.controlled) {
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(player.x, player.y, 20, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = PALETTE.gold;
    context.beginPath();
    context.moveTo(player.x, player.y - 30);
    context.lineTo(player.x - 7, player.y - 40);
    context.lineTo(player.x + 7, player.y - 40);
    context.closePath();
    context.fill();
  }
  context.fillStyle = team.shirt;
  context.strokeStyle = team.trim;
  context.lineWidth = 2;
  context.beginPath();
  context.arc(player.x, player.y, 13, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  // Shirt stripe and shorts dot, so kits read at a glance.
  context.strokeStyle = team.trim;
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(player.x - 9, player.y + 2);
  context.lineTo(player.x + 9, player.y + 2);
  context.stroke();
  context.fillStyle = '#2b2620';
  context.beginPath();
  context.arc(player.x, player.y, 4.5, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#ffffff';
  context.font = `700 11px ${FONT}`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(String(player.number), player.x, player.y - 0.5);
  context.fillStyle = PALETTE.text;
  context.font = `600 11px ${FONT}`;
  context.fillText(player.name, player.x, player.y + 26);
}

function drawBall(context, ball) {
  const groundY = ball.y;
  context.fillStyle = PALETTE.shadow;
  context.beginPath();
  context.ellipse(ball.x, groundY + 7, 9 - Math.min(4, ball.z * 0.03), 3.5, 0, 0, Math.PI * 2);
  context.fill();
  const drawY = groundY - ball.z * 0.45;
  context.fillStyle = PALETTE.ball;
  context.strokeStyle = '#1c2733';
  context.lineWidth = 1.5;
  context.beginPath();
  context.arc(ball.x, drawY, 8, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  context.fillStyle = '#1c2733';
  context.beginPath();
  context.arc(ball.x, drawY, 2.6, 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  context.arc(ball.x - 5, drawY - 4, 1.6, 0, Math.PI * 2);
  context.arc(ball.x + 5, drawY - 3, 1.6, 0, Math.PI * 2);
  context.arc(ball.x - 4, drawY + 5, 1.6, 0, Math.PI * 2);
  context.arc(ball.x + 5, drawY + 4, 1.6, 0, Math.PI * 2);
  context.fill();
}

function dim(context, alpha) {
  context.fillStyle = `rgba(10, 13, 20, ${alpha})`;
  context.fillRect(0, 0, VIEW.width, VIEW.height);
}

function panel(context, x, y, width, height) {
  context.fillStyle = 'rgba(16, 20, 29, 0.92)';
  context.strokeStyle = PALETTE.panelEdge;
  context.lineWidth = 2;
  context.beginPath();
  context.roundRect(x, y, width, height, 14);
  context.fill();
  context.stroke();
}

function drawTitle(context, world, time) {
  dim(context, 0.45);
  panel(context, 290, 150, 700, 400);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = PALETTE.gold;
  context.font = `800 20px ${FONT}`;
  context.fillText('STADION SENJA  •  DERBY SENJA', 640, 196);
  context.fillStyle = PALETTE.text;
  context.font = `800 64px ${FONT}`;
  context.fillText('ARUNIKA FC', 640, 262);
  context.font = `800 30px ${FONT}`;
  context.fillStyle = PALETTE.muted;
  context.fillText('—  vs  —', 640, 312);
  context.fillStyle = '#7fb8f2';
  context.font = `800 64px ${FONT}`;
  context.fillText('SAMUDRA FC', 640, 366);
  context.fillStyle = PALETTE.text;
  context.font = `600 19px ${FONT}`;
  context.fillText('5 lawan 5  •  2 babak 45 menit  •  gol terbanyak menang', 640, 428);
  const pulse = 0.65 + 0.35 * Math.sin(time * 4);
  context.fillStyle = `rgba(255, 209, 102, ${pulse})`;
  context.font = `800 24px ${FONT}`;
  context.fillText('Tekan SPASI atau KLIK untuk kick-off', 640, 490);
  context.fillStyle = PALETTE.muted;
  context.font = `600 15px ${FONT}`;
  context.fillText('WASD / panah bergerak  •  SPASI / J tembak  •  K / X operan  •  SHIFT sprint  •  klik lapangan untuk operan', 640, 524);
}

function drawGoalBanner(context, world) {
  const celebration = world.state.celebration;
  if (!celebration) return;
  const team = world.state.teams[celebration.team];
  dim(context, 0.25);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = team.shirt;
  context.font = `800 92px ${FONT}`;
  context.strokeStyle = 'rgba(0,0,0,0.55)';
  context.lineWidth = 10;
  context.strokeText('GOOOL!', 640, 300);
  context.fillText('GOOOL!', 640, 300);
  context.fillStyle = PALETTE.text;
  context.font = `700 30px ${FONT}`;
  context.fillText(`${celebration.scorer}  •  ${team.name}`, 640, 372);
  context.font = `700 26px ${FONT}`;
  context.fillText(`${world.state.teams[0].short} ${world.state.score[0]}  -  ${world.state.score[1]} ${world.state.teams[1].short}`, 640, 414);
}

function drawHalfTime(context, world) {
  dim(context, 0.55);
  panel(context, 340, 210, 600, 260);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = PALETTE.text;
  context.font = `800 52px ${FONT}`;
  context.fillText('HALF-TIME', 640, 268);
  context.font = `700 34px ${FONT}`;
  context.fillText(`${world.state.teams[0].short} ${world.state.score[0]}  -  ${world.state.score[1]} ${world.state.teams[1].short}`, 640, 330);
  context.fillStyle = PALETTE.muted;
  context.font = `600 18px ${FONT}`;
  context.fillText('Babak kedua segera dimulai — sisi lapangan bertukar', 640, 384);
  context.fillText('Arunika FC kini menyerang ke kiri', 640, 414);
}

function drawFullTime(context, world) {
  dim(context, 0.6);
  panel(context, 300, 130, 680, 440);
  const { state } = world;
  const homeWon = state.score[0] > state.score[1];
  const draw = state.score[0] === state.score[1];
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = PALETTE.gold;
  context.font = `800 22px ${FONT}`;
  context.fillText('STADION SENJA  •  FULL-TIME', 640, 172);
  context.fillStyle = PALETTE.text;
  context.font = `800 46px ${FONT}`;
  context.fillText(draw ? 'IMBANG!' : homeWon ? 'ARUNIKA MENANG!' : 'SAMUDRA MENANG!', 640, 226);
  context.font = `800 58px ${FONT}`;
  context.fillText(`${state.teams[0].short}  ${state.score[0]}  -  ${state.score[1]}  ${state.teams[1].short}`, 640, 296);
  context.font = `600 18px ${FONT}`;
  context.fillStyle = PALETTE.muted;
  if (state.scorers.length === 0) {
    context.fillText('Tidak ada gol — pertahanan kedua tim terlalu rapat.', 640, 356);
  } else {
    context.fillText('PENCETAK GOL', 640, 352);
    context.fillStyle = PALETTE.text;
    context.font = `600 19px ${FONT}`;
    const shown = state.scorers.slice(0, 6);
    shown.forEach((goal, index) => {
      const team = state.teams[goal.team];
      context.fillText(`${goal.minute}   ${goal.name}  (${team.short})`, 640, 384 + index * 26);
    });
    if (state.scorers.length > shown.length) {
      context.fillStyle = PALETTE.muted;
      context.fillText(`…dan ${state.scorers.length - shown.length} gol lainnya`, 640, 384 + shown.length * 26);
    }
  }
  const pulse = 0.65 + 0.35 * Math.sin(performance.now() / 300);
  context.fillStyle = `rgba(255, 209, 102, ${pulse})`;
  context.font = `800 22px ${FONT}`;
  context.fillText('Tekan SPASI atau KLIK untuk main lagi', 640, 528);
}

function drawPaused(context) {
  dim(context, 0.55);
  panel(context, 440, 280, 400, 140);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = PALETTE.text;
  context.font = `800 44px ${FONT}`;
  context.fillText('JEDA', 640, 330);
  context.fillStyle = PALETTE.muted;
  context.font = `600 17px ${FONT}`;
  context.fillText('Tekan P atau SPASI untuk lanjut', 640, 372);
}

function drawKickoffCountdown(context, world) {
  if (world.state.phase !== PHASE_KICKOFF) return;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = 'rgba(255, 209, 102, 0.95)';
  context.font = `800 44px ${FONT}`;
  context.fillText(world.state.half === 1 ? 'KICK-OFF!' : 'BABAK KEDUA!', 640, 300);
}

export function createRenderer(canvas, crowd) {
  const context = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  function fitCanvas() {
    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
    canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  }
  window.addEventListener('resize', fitCanvas);
  fitCanvas();

  function draw(world, screen, time) {
    const { state } = world;
    context.clearRect(0, 0, VIEW.width, VIEW.height);
    drawCrowd(context, crowd, time, state.crowdExcitement);
    drawPitch(context);
    drawGoals(context);
    for (const team of state.teams) {
      for (const player of team.players) drawPlayer(context, player, team);
    }
    drawBall(context, state.ball);
    drawScoreboard(context, world);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawStaminaBar(context, world);
      drawControlsHint(context);
    }
    if (state.phase === PHASE_GOAL) drawGoalBanner(context, world);
    if (state.phase === PHASE_KICKOFF && screen === SCREEN_PLAY) drawKickoffCountdown(context, world);
    if (screen === SCREEN_TITLE) drawTitle(context, world, time);
    else if (screen === SCREEN_HALF) drawHalfTime(context, world);
    else if (screen === SCREEN_FULL) drawFullTime(context, world);
    else if (screen === SCREEN_PAUSED) drawPaused(context);
  }

  return { draw };
}
