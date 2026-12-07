// Ball and player physics: rolling friction, post bounces, goal detection and the dribble
// rules. No drawing and no match state in here, only numbers in and numbers out.

import { BALL, GOAL, GOAL_CENTRE_Y, PITCH, PLAYER } from './config.js';

export const GOAL_NONE = 0;
export const GOAL_HOME = 1;
export const GOAL_AWAY = 2;

/** Slow the ball by rolling friction for one step. */
export function rollBall(ball, dt) {
  const drag = Math.max(0, 1 - BALL.friction * dt);
  ball.vx *= drag;
  ball.vy *= drag;
  if (Math.hypot(ball.vx, ball.vy) < 4) {
    ball.vx = 0;
    ball.vy = 0;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= 520 * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
}

/** Bounce the ball off the four goal posts; returns true when a post was hit. */
export function bounceOffPosts(ball) {
  const posts = [
    { x: PITCH.x, y: GOAL_CENTRE_Y - GOAL.mouth / 2 },
    { x: PITCH.x, y: GOAL_CENTRE_Y + GOAL.mouth / 2 },
    { x: PITCH.x + PITCH.width, y: GOAL_CENTRE_Y - GOAL.mouth / 2 },
    { x: PITCH.x + PITCH.width, y: GOAL_CENTRE_Y + GOAL.mouth / 2 },
  ];
  for (const post of posts) {
    const dx = ball.x - post.x;
    const dy = ball.y - post.y;
    const distance = Math.hypot(dx, dy);
    const minDistance = BALL.radius + 4;
    if (distance > 0 && distance < minDistance) {
      const nx = dx / distance;
      const ny = dy / distance;
      const into = ball.vx * nx + ball.vy * ny;
      if (into < 0) {
        ball.vx -= 2 * into * nx;
        ball.vy -= 2 * into * ny;
        ball.vx *= 0.82;
        ball.vy *= 0.82;
      }
      ball.x = post.x + nx * minDistance;
      ball.y = post.y + ny * minDistance;
      return true;
    }
  }
  return false;
}

/**
 * Which goal, if any, the ball just crossed: the line counts only inside the mouth, so a ball
 * past the line outside the mouth is out of play instead. Which team a goal belongs to depends
 * on the half: after half-time the sides swap, so the left goal changes hands.
 */
export function crossedGoalLine(ball, swapSides) {
  const insideMouth = Math.abs(ball.y - GOAL_CENTRE_Y) < GOAL.mouth / 2;
  if (!insideMouth) return GOAL_NONE;
  const homeAttacksLeft = swapSides;
  if (ball.x < PITCH.x - 2) return homeAttacksLeft ? GOAL_HOME : GOAL_AWAY;
  if (ball.x > PITCH.x + PITCH.width + 2) return homeAttacksLeft ? GOAL_AWAY : GOAL_HOME;
  return GOAL_NONE;
}

/** True when the ball left the pitch anywhere other than through a goal mouth. */
export function isOutOfBounds(ball) {
  if (ball.x < PITCH.x - 2 || ball.x > PITCH.x + PITCH.width + 2) {
    return Math.abs(ball.y - GOAL_CENTRE_Y) >= GOAL.mouth / 2;
  }
  return ball.y < PITCH.y - 2 || ball.y > PITCH.y + PITCH.height + 2;
}

/** Clamp a player inside the pitch, with a little room behind each goal line for the keeper. */
export function clampPlayerToPitch(player) {
  const margin = 30;
  player.x = Math.min(PITCH.x + PITCH.width + margin, Math.max(PITCH.x - margin, player.x));
  player.y = Math.min(PITCH.y + PITCH.height - PLAYER.radius, Math.max(PITCH.y + PLAYER.radius, player.y));
}

/** Push two overlapping players apart so the pack never collapses into one dot. */
export function separatePlayers(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  const minDistance = PLAYER.radius * 2 - 2;
  if (distance === 0 || distance >= minDistance) return;
  const push = (minDistance - distance) / 2;
  const nx = dx / distance;
  const ny = dy / distance;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
}

/** Launch the ball from (x, y) toward (tx, ty) at the given speed, with a little lift on shots. */
export function launchBall(ball, x, y, tx, ty, speed, lift) {
  const dx = tx - x;
  const dy = ty - y;
  const distance = Math.hypot(dx, dy) || 1;
  ball.x = x;
  ball.y = y;
  ball.vx = (dx / distance) * speed;
  ball.vy = (dy / distance) * speed;
  ball.z = 0;
  ball.vz = lift || 0;
  ball.owner = null;
}
