// The scoreboard and match HUD: always on screen, drawn over the stand. The board shows both
// teams, the score, the match clock and the half; below it sit the stamina bar of the player
// the human controls and the controls hint.

import { FONT, PALETTE } from './config.js';

export function drawScoreboard(context, world) {
  const { state } = world;
  const home = state.teams[0];
  const away = state.teams[1];
  const boardWidth = 560;
  const boardX = (1280 - boardWidth) / 2;
  const boardY = 10;

  context.fillStyle = PALETTE.panel;
  context.strokeStyle = PALETTE.panelEdge;
  context.lineWidth = 2;
  context.beginPath();
  context.roundRect(boardX, boardY, boardWidth, 56, 10);
  context.fill();
  context.stroke();

  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = `700 26px ${FONT}`;
  context.fillStyle = home.shirt;
  context.fillText(home.short, boardX + 74, boardY + 30);
  context.fillStyle = away.shirt;
  context.fillText(away.short, boardX + boardWidth - 74, boardY + 30);
  context.fillStyle = PALETTE.text;
  context.font = `800 30px ${FONT}`;
  context.fillText(`${state.score[0]}  -  ${state.score[1]}`, boardX + boardWidth / 2, boardY + 24);
  context.font = `600 15px ${FONT}`;
  context.fillStyle = PALETTE.muted;
  context.fillText(`${world.clockText()}   •   ${world.halfLabel()}`, boardX + boardWidth / 2, boardY + 48);

  context.textAlign = 'left';
  context.font = `600 13px ${FONT}`;
  context.fillStyle = 'rgba(16, 20, 29, 0.85)';
  context.beginPath();
  context.roundRect(14, boardY + 16, 132, 26, 7);
  context.fill();
  context.beginPath();
  context.roundRect(1280 - 14 - 176, boardY + 16, 176, 26, 7);
  context.fill();
  context.fillStyle = PALETTE.muted;
  context.fillText('STADION SENJA', 24, boardY + 30);
  context.textAlign = 'right';
  context.fillText('ARUNIKA vs SAMUDRA', 1256, boardY + 30);
  context.textAlign = 'left';
}

/** The sprint stamina bar of the controlled player, bottom-left over the pitch edge. */
export function drawStaminaBar(context, world) {
  const player = world.state.controlled;
  if (!player) return;
  const x = 84;
  const y = 668;
  const width = 220;
  context.fillStyle = 'rgba(16, 20, 29, 0.85)';
  context.beginPath();
  context.roundRect(x - 10, y - 8, width + 20, 34, 8);
  context.fill();
  context.fillStyle = PALETTE.muted;
  context.font = `600 13px ${FONT}`;
  context.textAlign = 'left';
  context.textBaseline = 'middle';
  context.fillText(`STAMINA  ${player.name.toUpperCase()}`, x, y + 2);
  context.fillStyle = '#222b3a';
  context.fillRect(x + 132, y - 4, 88, 10);
  context.fillStyle = player.stamina > 30 ? '#7fd069' : '#e8533f';
  context.fillRect(x + 132, y - 4, 88 * (player.stamina / 100), 10);
}

/** The controls hint along the bottom strip, only while a match is running. */
export function drawControlsHint(context) {
  context.fillStyle = PALETTE.muted;
  context.font = `600 14px ${FONT}`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(
    'WASD / ARROWS move   •   SPACE / J shoot   •   K / X pass   •   SHIFT sprint   •   CLICK pitch to pass toward it   •   P pause',
    640, 688,
  );
  context.textAlign = 'left';
}
