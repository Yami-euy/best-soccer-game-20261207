// The brains of the nine players the human does not control: teammates hold their shape and
// run into space, opponents press the carrier and tackle, and each keeper guards the line
// between the ball and its own goal and reacts to shots. Every function returns a steering
// target and a speed factor, so the world only has to move the player toward it.

import { BALL, GOAL, GOAL_CENTRE_Y, PITCH, PLAYER } from './config.js';
import { formationSpot } from './teams.js';

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Where this player should stand when its team has the ball: its formation spot, pulled toward the ball. */
export function attackingSpot(player, team, teams, ball, swapSides) {
  const index = team.players.indexOf(player);
  const spot = formationSpot(team, index, swapSides);
  const pull = 0.22;
  return {
    x: spot.x + (ball.x - (PITCH.x + PITCH.width / 2)) * pull,
    y: spot.y + (ball.y - GOAL_CENTRE_Y) * pull,
  };
}

/** Where this player should stand when the other team has the ball: between its man and its goal. */
export function defendingSpot(player, team, ball, swapSides) {
  const index = team.players.indexOf(player);
  const spot = formationSpot(team, index, swapSides);
  const goalX = (swapSides ? !team.attacksRight : team.attacksRight)
    ? PITCH.x
    : PITCH.x + PITCH.width;
  return {
    x: spot.x * 0.55 + goalX * 0.45 + (ball.x - spot.x) * 0.12,
    y: spot.y * 0.7 + ball.y * 0.3,
  };
}

/** The keeper's spot: on the line between the ball and the middle of its own goal. */
export function keeperSpot(player, team, ball, swapSides) {
  const attacksRight = swapSides ? !team.attacksRight : team.attacksRight;
  const goalX = attacksRight ? PITCH.x : PITCH.x + PITCH.width;
  const guardX = attacksRight ? goalX + 26 : goalX - 26;
  const t = 0.24;
  const y = GOAL_CENTRE_Y + (ball.y - GOAL_CENTRE_Y) * 0.6;
  const clampedY = Math.min(
    GOAL_CENTRE_Y + GOAL.mouth / 2 - 6,
    Math.max(GOAL_CENTRE_Y - GOAL.mouth / 2 + 6, y),
  );
  return { x: guardX + (ball.x - goalX) * t * (attacksRight ? 1 : 1) * 0.12, y: clampedY };
}

/** The opponent goal this team is attacking, as a point to aim shots at. */
export function attackGoalPoint(team, swapSides, aimY) {
  const attacksRight = swapSides ? !team.attacksRight : team.attacksRight;
  return {
    x: attacksRight ? PITCH.x + PITCH.width : PITCH.x,
    y: aimY ?? GOAL_CENTRE_Y,
  };
}

/**
 * Decide what one AI player does this step. Returns { tx, ty, speed, shoot, pass } where
 * shoot/pass are only set for the ball carrier: shoot when close enough to score, pass when
 * pressed and a teammate is free.
 */
export function decidePlayer(player, team, teams, ball, swapSides, random) {
  const opponent = teams[1 - team.id];
  const hasBall = ball.owner === player;
  const myTeamHasBall = ball.owner && ball.owner.team === team.id;
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  const goal = attackGoalPoint(team, swapSides);
  const goalDistance = distance(player, goal);

  if (player.role === 'GK') {
    // A keeper who has the ball distributes it upfield instead of standing on it.
    if (ball.owner === player) {
      const goal = attackGoalPoint(team, swapSides);
      const mate = bestPassTarget(player, team, goal);
      if (mate) return { tx: mate.x, ty: mate.y, speed: 0.7, shoot: false, pass: true, passTarget: mate };
      return { tx: goal.x, ty: goal.y, speed: 0.7, shoot: false, pass: false };
    }
    const spot = keeperSpot(player, team, ball, swapSides);
    // A keeper rushes a slow ball rolling into its box.
    if (!ball.owner && ballSpeed < 260 && distance(ball, spot) < 130 && Math.abs(ball.x - spot.x) < 170) {
      return { tx: ball.x, ty: ball.y, speed: 1, shoot: false, pass: false };
    }
    // A shot flying at the goal: dive for where it will cross the line, faster than a normal run.
    if (!ball.owner && ballSpeed > 320) {
      const attacksRight = swapSides ? !team.attacksRight : team.attacksRight;
      const goalX = attacksRight ? PITCH.x : PITCH.x + PITCH.width;
      const closing = attacksRight ? ball.vx < 0 : ball.vx > 0;
      if (closing) {
        const timeToLine = (goalX - ball.x) / ball.vx;
        if (timeToLine > 0 && timeToLine < 0.45) {
          // A keeper guesses the corner: close, but not always right.
          const crossY = ball.y + ball.vy * timeToLine + (random() - 0.5) * 60;
          const clampedY = Math.min(
            GOAL_CENTRE_Y + GOAL.mouth / 2 - 4,
            Math.max(GOAL_CENTRE_Y - GOAL.mouth / 2 + 4, crossY),
          );
          return { tx: goalX + (attacksRight ? 14 : -14), ty: clampedY, speed: 1.5, shoot: false, pass: false };
        }
      }
    }
    return { tx: spot.x, ty: spot.y, speed: 1, shoot: false, pass: false };
  }

  if (hasBall) {
    // Dribble at the goal; shoot from inside 300 px, aiming at a corner with a little error.
    if (goalDistance < 300) {
      const corner = GOAL_CENTRE_Y + (random() < 0.5 ? -1 : 1) * (GOAL.mouth / 2 - 20) + (random() - 0.5) * 28;
      return { tx: goal.x, ty: corner, speed: 0.9, shoot: true, pass: false };
    }
    // Pressed hard with a teammate open ahead: pass instead of losing it.
    const nearestFoe = nearestPlayer(player, opponent.players);
    if (nearestFoe && distance(player, nearestFoe) < 30) {
      const mate = bestPassTarget(player, team, goal);
      if (mate) return { tx: mate.x, ty: mate.y, speed: 0.7, shoot: false, pass: true, passTarget: mate };
    }
    // Veer around a defender standing in the lane instead of dribbling straight into it.
    let ty = goal.y + (player.y - GOAL_CENTRE_Y) * 0.35;
    if (nearestFoe && distance(player, nearestFoe) < 170) {
      ty += (player.y < nearestFoe.y ? -1 : 1) * 95;
    }
    // Open field ahead: sprint past the containing defender; near the box, slow down and pick a shot.
    return { tx: goal.x, ty, speed: goalDistance > 320 ? 1.3 : 1, shoot: false, pass: false };
  }

  if (myTeamHasBall) {
    const spot = attackingSpot(player, team, teams, ball, swapSides);
    return { tx: spot.x, ty: spot.y, speed: 0.75, shoot: false, pass: false };
  }

  if (!ball.owner && ballSpeed < BALL.controlSpeed) {
    // A loose ball: the nearest outfield player of each side chases it.
    const nearestMine = nearestPlayer(ball, team.players.filter((p) => p.role !== 'GK'));
    if (nearestMine === player) return { tx: ball.x, ty: ball.y, speed: 1, shoot: false, pass: false };
  }

  if (ball.owner) {
    // The nearest outfielder contains the carrier from the goal side, close enough to tackle
    // when the carrier slows or turns, but not glued to its heels; the rest hold shape.
    const pressers = [...team.players]
      .filter((p) => p.role !== 'GK')
      .sort((a, b) => distance(a, ball.owner) - distance(b, ball.owner))
      .slice(0, 1);
    if (pressers.includes(player)) {
      const ownGoalX = (swapSides ? !team.attacksRight : team.attacksRight)
        ? PITCH.x
        : PITCH.x + PITCH.width;
      const carrierDistanceToGoal = Math.abs(ball.owner.x - ownGoalX);
      // In the final third, close the carrier down directly; further out, contain goal-side.
      if (carrierDistanceToGoal < 320) {
        return { tx: ball.owner.x, ty: ball.owner.y, speed: 1.1, shoot: false, pass: false };
      }
      const dx = ownGoalX - ball.owner.x;
      const dy = GOAL_CENTRE_Y - ball.owner.y;
      const length = Math.hypot(dx, dy) || 1;
      return {
        tx: ball.owner.x + (dx / length) * 42,
        ty: ball.owner.y + (dy / length) * 42,
        speed: 1, shoot: false, pass: false,
      };
    }
  }

  const spot = defendingSpot(player, team, ball, swapSides);
  return { tx: spot.x, ty: spot.y, speed: 0.7, shoot: false, pass: false };
}

export function nearestPlayer(point, players) {
  let best = null;
  let bestDistance = Infinity;
  for (const player of players) {
    const d = distance(point, player);
    if (d < bestDistance) {
      bestDistance = d;
      best = player;
    }
  }
  return best;
}

/** The teammate furthest upfield with the clearest lane: the pass target an AI carrier picks. */
export function bestPassTarget(carrier, team, goal) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of team.players) {
    if (mate === carrier || mate.role === 'GK') continue;
    const ahead = Math.abs(mate.x - goal.x) < Math.abs(carrier.x - goal.x) ? 1 : 0;
    const score = ahead * 120 - distance(carrier, mate) * 0.4 + (mate.role === 'FW' ? 30 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}
