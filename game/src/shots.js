// The screenshot scenes behind ?shot=start|play|goal|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot (the
// nearest home outfielder chases the ball, dribbles at goal and shoots in range), so the frame
// is what a short game really looks like and the same seed always gives the same frame.

import { BALL, GOAL_CENTRE_Y, PITCH, STEP } from './config.js';
import { attackGoalPoint } from './ai.js';
import { launchBall } from './physics.js';
import { EVENT_FULL, EVENT_GOAL, PHASE_FULL, PHASE_GOAL } from './world.js';
import { SCREEN_FULL, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 34;
const SAMPLE = STEP;

/** Steer the controlled player toward the ball, then at goal, and shoot in range. */
function autopilotHuman(world) {
  const { state } = world;
  const player = state.controlled;
  if (!player) return { move: { x: 0, y: 0 }, sprint: false, shoot: false, pass: false, click: null };
  const ball = state.ball;
  const goal = attackGoalPoint(state.teams[0], state.swapSides);
  if (ball.owner === player) {
    const goalDistance = Math.hypot(player.x - goal.x, player.y - goal.y);
    if (goalDistance < 260) return { move: { x: 0, y: 0 }, sprint: false, shoot: true, pass: false, click: null };
    const dx = goal.x - player.x;
    const dy = goal.y - player.y;
    const length = Math.hypot(dx, dy) || 1;
    // Veer around a defender standing in the lane instead of dribbling straight into it.
    let mx = dx / length;
    let my = dy / length;
    let nearestFoeDistance = Infinity;
    let nearestFoe = null;
    for (const foe of state.teams[1].players) {
      const d = Math.hypot(foe.x - player.x, foe.y - player.y);
      if (d < nearestFoeDistance) {
        nearestFoeDistance = d;
        nearestFoe = foe;
      }
    }
    if (nearestFoe && nearestFoeDistance < 170) {
      const side = player.y < nearestFoe.y ? -1 : 1;
      my += side * 0.7;
      const mLength = Math.hypot(mx, my) || 1;
      mx /= mLength;
      my /= mLength;
    }
    return { move: { x: mx, y: my }, sprint: goalDistance > 320, shoot: false, pass: false, click: null };
  }
  const dx = ball.x - player.x;
  const dy = ball.y - player.y;
  const length = Math.hypot(dx, dy) || 1;
  return { move: { x: dx / length, y: dy / length }, sprint: length > 120, shoot: false, pass: false, click: null };
}

function stepMatch(world, seconds, stopOnGoal) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let index = 0; index < steps; index += 1) {
    const events = world.step(SAMPLE, autopilotHuman(world));
    if (stopOnGoal && (events & EVENT_GOAL)) return true;
    if (events & EVENT_FULL) return false;
  }
  return false;
}

/**
 * Set `world` to the named scene (start, play, goal or end; any other name is start) and return
 * the screen to draw over it.
 */
export function stageShot(name, world) {
  const { state } = world;
  world.reset();
  if (name === 'start' || !name) {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { move: { x: 0, y: 0 }, sprint: false, shoot: false, pass: false, click: null });
    }
    // The title idles over a live pitch, but its clock reads kick-off until the match starts.
    state.clock = 0;
    return { screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    stepMatch(world, PLAY_SECONDS, false);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'goal') {
    // Try a few real attacks until one beats the keeper; the celebration frame is the shot.
    for (let attempt = 0; attempt < 6; attempt += 1) {
      world.reset();
      state.clock = 46.4;
      const shooter = state.teams[0].players[3];
      const goalY = GOAL_CENTRE_Y + (attempt % 2 === 0 ? -1 : 1) * 62;
      shooter.x = PITCH.x + PITCH.width - 150 - attempt * 18;
      shooter.y = GOAL_CENTRE_Y + (attempt % 2 === 0 ? 30 : -30);
      state.ball.owner = null;
      launchBall(state.ball, shooter.x, shooter.y, PITCH.x + PITCH.width, goalY, BALL.shotSpeed, 170);
      state.ball.lastTouch = 0;
      if (stepMatch(world, 3, true) && state.phase === PHASE_GOAL) {
        // Let the ball settle in the net and the banner come up.
        for (let index = 0; index < 0.7 / STEP; index += 1) {
          world.step(STEP, { move: { x: 0, y: 0 }, sprint: false, shoot: false, pass: false, click: null });
        }
        return { screen: SCREEN_PLAY };
      }
    }
    // Fallback: a goal staged from the celebration itself if every shot was saved.
    world.reset();
    state.score = [1, 0];
    state.scorers = [{ team: 0, name: 'Fajar', minute: '23:14' }];
    state.phase = PHASE_GOAL;
    state.phaseTimer = 2;
    state.celebration = { team: 0, scorer: 'Fajar' };
    state.crowdExcitement = 1;
    state.ball.x = PITCH.x + PITCH.width - 12;
    state.ball.y = GOAL_CENTRE_Y + 20;
    return { screen: SCREEN_PLAY };
  }
  // end: play a whole match out with the autopilot, to the full-time screen.
  stepMatch(world, 400, false);
  return { screen: state.phase === PHASE_FULL ? SCREEN_FULL : SCREEN_PLAY };
}
