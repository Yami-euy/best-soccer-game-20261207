// The match itself: kickoff, two halves, goals, celebrations, half-time, full-time, and the
// physics step that moves every player and the ball. It knows nothing about drawing or input;
// it takes steering for the human-controlled player and returns what happened as bit flags.

import {
  BALL, CELEBRATION_SECONDS, GOAL, GOAL_CENTRE_Y, HALF_SECONDS, HALFTIME_SECONDS,
  KICKOFF_SECONDS, PITCH, PLAYER, STEP,
} from './config.js';
import { createTeams, placeForKickoff } from './teams.js';
import { attackGoalPoint, decidePlayer, nearestPlayer } from './ai.js';
import {
  bounceOffPosts, clampPlayerToPitch, crossedGoalLine, GOAL_AWAY, GOAL_HOME,
  isOutOfBounds, launchBall, rollBall, separatePlayers,
} from './physics.js';

export const EVENT_NONE = 0;
export const EVENT_GOAL = 1;
export const EVENT_HALF = 2;
export const EVENT_FULL = 4;
export const EVENT_KICK = 8;
export const EVENT_SAVE = 16;
export const EVENT_OUT = 32;
export const EVENT_POST = 64;

export const PHASE_KICKOFF = 'kickoff';
export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_HALF = 'half';
export const PHASE_FULL = 'full';

export function createWorld(random) {
  const teams = createTeams();
  const ball = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, owner: null, lastTouch: 0 };
  const state = {
    teams,
    ball,
    score: [0, 0],
    half: 1,
    phase: PHASE_KICKOFF,
    phaseTimer: KICKOFF_SECONDS,
    clock: 0,
    kickoffTeam: 0,
    swapSides: false,
    scorers: [],
    controlled: null,
    celebration: null,
    message: '',
    messageTimer: 0,
    crowdExcitement: 0.25,
    lastEvent: EVENT_NONE,
  };

  function reset() {
    state.score = [0, 0];
    state.half = 1;
    state.phase = PHASE_KICKOFF;
    state.phaseTimer = KICKOFF_SECONDS;
    state.clock = 0;
    state.kickoffTeam = 0;
    state.swapSides = false;
    state.scorers = [];
    state.celebration = null;
    state.message = '';
    state.messageTimer = 0;
    state.crowdExcitement = 0.25;
    ball.x = PITCH.x + PITCH.width / 2;
    ball.y = GOAL_CENTRE_Y;
    ball.z = 0;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    ball.owner = null;
    ball.lastTouch = 0;
    placeForKickoff(teams, 0, false);
    pickControlled();
  }

  function pickControlled() {
    const home = teams[0].players;
    let best = null;
    let bestDistance = Infinity;
    for (const player of home) {
      if (player.role === 'GK') continue;
      const d = Math.hypot(player.x - ball.x, player.y - ball.y);
      if (d < bestDistance) {
        bestDistance = d;
        best = player;
      }
    }
    if (state.controlled) state.controlled.controlled = false;
    state.controlled = best;
    if (best) best.controlled = true;
  }

  function startKickoff(kickingTeam) {
    state.kickoffTeam = kickingTeam;
    state.phase = PHASE_KICKOFF;
    state.phaseTimer = KICKOFF_SECONDS;
    ball.x = PITCH.x + PITCH.width / 2;
    ball.y = GOAL_CENTRE_Y;
    ball.z = 0;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    ball.owner = null;
    placeForKickoff(teams, kickingTeam, state.swapSides);
    pickControlled();
  }

  function clockText() {
    const minutes = Math.floor(state.clock / 2) + (state.half === 2 ? 45 : 0);
    const seconds = Math.floor((state.clock % 2) * 30);
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  function halfLabel() {
    if (state.phase === PHASE_FULL) return 'FULL-TIME';
    if (state.phase === PHASE_HALF) return 'HALF-TIME';
    return state.half === 1 ? '1ST HALF' : '2ND HALF';
  }

  function shootBall(player, tx, ty) {
    // No target given: aim at the far corner of the goal this player is attacking.
    const goal = attackGoalPoint(teams[player.team], state.swapSides);
    const corner = GOAL_CENTRE_Y + (random() < 0.5 ? -1 : 1) * (GOAL.mouth / 2 - 22);
    const aimX = tx === undefined ? goal.x : tx;
    const aimY = ty === undefined ? corner : ty;
    launchBall(ball, player.x, player.y, aimX, aimY, BALL.shotSpeed, 150 + random() * 90);
    ball.lastTouch = player.team;
    return EVENT_KICK;
  }

  function passBall(player, tx, ty) {
    const target = tx === undefined ? null : { x: tx, y: ty };
    let aim = target;
    if (!aim) {
      const team = teams[player.team];
      const goal = attackGoalPoint(team, state.swapSides);
      const mate = team.players
        .filter((p) => p !== player && p.role !== 'GK')
        .sort((a, b) => Math.abs(a.x - goal.x) - Math.abs(b.x - goal.x))[0];
      aim = mate || { x: player.x, y: player.y };
    }
    launchBall(ball, player.x, player.y, aim.x, aim.y, BALL.passSpeed, 40);
    ball.lastTouch = player.team;
    return EVENT_KICK;
  }

  function movePlayer(player, tx, ty, speedFactor, dt, sprinting) {
    const dx = tx - player.x;
    const dy = ty - player.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 4) {
      player.vx *= 0.8;
      player.vy *= 0.8;
      return;
    }
    let speed = PLAYER.speed * speedFactor;
    if (sprinting && player.stamina > 0 && player.controlled) {
      speed = PLAYER.sprintSpeed;
      player.stamina = Math.max(0, player.stamina - PLAYER.staminaDrain * dt);
    } else {
      player.stamina = Math.min(100, player.stamina + PLAYER.staminaRegen * dt);
    }
    // Dribbling is slower than running free: a carrier cannot simply outrun every presser.
    if (ball.owner === player) {
      const driving = sprinting || speedFactor > 1.1;
      speed = Math.min(speed, driving ? 330 : 250);
    }
    const targetVx = (dx / distance) * speed;
    const targetVy = (dy / distance) * speed;
    player.vx += (targetVx - player.vx) * Math.min(1, PLAYER.acceleration * dt / speed);
    player.vy += (targetVy - player.vy) * Math.min(1, PLAYER.acceleration * dt / speed);
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    if (Math.hypot(player.vx, player.vy) > 20) player.facing = Math.atan2(player.vy, player.vx);
    clampPlayerToPitch(player);
  }

  function tryTackle(player, dt) {
    if (!ball.owner || ball.owner.team === player.team) return EVENT_NONE;
    if (player.tackleTimer > 0) {
      player.tackleTimer -= dt;
      return EVENT_NONE;
    }
    const carrier = ball.owner;
    const d = Math.hypot(player.x - carrier.x, player.y - carrier.y);
    if (d > PLAYER.tackleRange) return EVENT_NONE;
    player.tackleTimer = PLAYER.tackleCooldown + 0.5;
    if (random() < 0.4) {
      const away = Math.atan2(ball.y - player.y, ball.x - player.x);
      launchBall(ball, ball.x, ball.y, ball.x + Math.cos(away) * 120, ball.y + Math.sin(away) * 120, 300, 30);
      ball.lastTouch = player.team;
      return EVENT_NONE;
    }
    return EVENT_NONE;
  }

  function attachBallIfCaught() {
    if (ball.owner) return;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > BALL.controlSpeed) return;
    for (const team of teams) {
      for (const player of team.players) {
        const d = Math.hypot(player.x - ball.x, player.y - ball.y);
        if (d < PLAYER.radius + BALL.radius + 3) {
          ball.owner = player;
          ball.lastTouch = player.team;
          ball.vx = 0;
          ball.vy = 0;
          ball.vz = 0;
          ball.z = 0;
          return;
        }
      }
    }
  }

  function defendBallAgainstPlayers() {
    // A fast ball hitting a player deflects and slows instead of passing straight through.
    if (ball.owner) return EVENT_NONE;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed < BALL.controlSpeed) return EVENT_NONE;
    for (const team of teams) {
      for (const player of team.players) {
        const dx = ball.x - player.x;
        const dy = ball.y - player.y;
        const d = Math.hypot(dx, dy);
        // The keeper covers a slightly wider span than an outfielder when the ball flies at him.
        const reach = PLAYER.radius + BALL.radius + (player.role === 'GK' ? 6 : 0);
        if (d > 0 && d < reach) {
          const nx = dx / d;
          const ny = dy / d;
          const into = ball.vx * nx + ball.vy * ny;
          if (into < 0) {
            ball.vx -= 1.5 * into * nx;
            ball.vy -= 1.5 * into * ny;
            ball.vx *= 0.55;
            ball.vy *= 0.55;
            if (player.role === 'GK') {
              // A keeper's save clears the ball wide, not straight back to the shooter.
              ball.vy += (random() < 0.5 ? -1 : 1) * (300 + random() * 220);
              ball.vx *= 1.25;
              return EVENT_SAVE;
            }
          }
        }
      }
    }
    return EVENT_NONE;
  }

  function celebrateGoal(scoringTeam, scorer) {
    state.score[scoringTeam] += 1;
    state.scorers.push({ team: scoringTeam, name: scorer.name, minute: clockText() });
    state.phase = PHASE_GOAL;
    state.phaseTimer = CELEBRATION_SECONDS;
    state.celebration = { team: scoringTeam, scorer: scorer.name };
    state.crowdExcitement = 1;
    state.message = 'GOOOL!';
    state.messageTimer = CELEBRATION_SECONDS;
  }

  function stepPlay(dt, human) {
    let events = EVENT_NONE;
    const carrier = ball.owner;

    // The human's player: keyboard steering, or the mouse click's pass target.
    if (state.controlled) {
      const player = state.controlled;
      if (human.click) {
        if (carrier === player) {
          const goal = attackGoalPoint(teams[0], state.swapSides);
          const nearGoal = Math.hypot(player.x - goal.x, player.y - goal.y) < 320;
          if (nearGoal) events |= shootBall(player, human.click.x, human.click.y);
          else events |= passBall(player, human.click.x, human.click.y);
        } else {
          movePlayer(player, human.click.x, human.click.y, 1, dt, false);
        }
      } else if (human.move.x !== 0 || human.move.y !== 0) {
        const speed = Math.hypot(player.vx, player.vy);
        movePlayer(
          player,
          player.x + human.move.x * 100,
          player.y + human.move.y * 100,
          1, dt, human.sprint,
        );
        if (speed < 5) player.facing = Math.atan2(human.move.y, human.move.x);
      } else {
        player.vx *= 0.85;
        player.vy *= 0.85;
      }
      if (carrier === player) {
        if (human.shoot) events |= shootBall(player);
        else if (human.pass) events |= passBall(player);
      }
    }

    // Everyone else plays its own game.
    for (const team of teams) {
      for (const player of team.players) {
        if (player === state.controlled) continue;
        const decision = decidePlayer(player, team, teams, ball, state.swapSides, random);
        if (ball.owner === player) {
          if (decision.shoot) events |= shootBall(player, decision.tx, decision.ty);
          else if (decision.pass && decision.passTarget) {
            events |= passBall(player, decision.passTarget.x, decision.passTarget.y);
          } else {
            movePlayer(player, decision.tx, decision.ty, decision.speed, dt, false);
          }
        } else {
          movePlayer(player, decision.tx, decision.ty, decision.speed, dt, false);
        }
        events |= tryTackle(player, dt);
      }
    }

    // Keep players from standing on top of each other.
    const all = [...teams[0].players, ...teams[1].players];
    for (let i = 0; i < all.length; i += 1) {
      for (let j = i + 1; j < all.length; j += 1) separatePlayers(all[i], all[j]);
    }
    // A keeper never stands behind its own goal line, where a save cannot stop the ball.
    for (const team of teams) {
      const keeper = team.players[0];
      const attacksRight = state.swapSides ? !team.attacksRight : team.attacksRight;
      if (attacksRight) keeper.x = Math.max(keeper.x, PITCH.x + 4);
      else keeper.x = Math.min(keeper.x, PITCH.x + PITCH.width - 4);
    }

    // The ball: dribbled by its owner, or rolling free.
    if (ball.owner) {
      const owner = ball.owner;
      const ahead = 17;
      ball.x = owner.x + Math.cos(owner.facing) * ahead;
      ball.y = owner.y + Math.sin(owner.facing) * ahead;
      ball.z = 0;
      ball.vx = 0;
      ball.vy = 0;
    } else {
      rollBall(ball, dt);
      if (bounceOffPosts(ball)) events |= EVENT_POST;
      events |= defendBallAgainstPlayers();
      attachBallIfCaught();
    }

    // A goal ends the move at once; the crowd erupts.
    const goal = crossedGoalLine(ball, state.swapSides);
    if (goal === GOAL_HOME) {
      celebrateGoal(0, ball.lastTouch === 0 ? nearestPlayer(ball, teams[0].players) : teams[0].players[3]);
      return EVENT_GOAL;
    }
    if (goal === GOAL_AWAY) {
      celebrateGoal(1, ball.lastTouch === 1 ? nearestPlayer(ball, teams[1].players) : teams[1].players[3]);
      return EVENT_GOAL;
    }
    if (isOutOfBounds(ball)) {
      // Throw-in, simplified: the ball comes back in where it left, to the other team.
      const otherTeam = 1 - ball.lastTouch;
      ball.x = Math.min(PITCH.x + PITCH.width - 20, Math.max(PITCH.x + 20, ball.x));
      ball.y = Math.min(PITCH.y + PITCH.height - 20, Math.max(PITCH.y + 20, ball.y));
      ball.vx = 0;
      ball.vy = 0;
      ball.z = 0;
      const taker = nearestPlayer(ball, teams[otherTeam].players.filter((p) => p.role !== 'GK'));
      ball.owner = taker;
      ball.lastTouch = otherTeam;
      events |= EVENT_OUT;
    }

    // The human's badge follows the ball: switch control to the nearest outfielder.
    if (!ball.owner || ball.owner.team === 0) pickControlled();
    state.clock += dt;
    state.crowdExcitement = Math.max(0.18, state.crowdExcitement - dt * 0.12);
    if (state.messageTimer > 0) state.messageTimer -= dt;

    if (state.clock >= HALF_SECONDS) {
      if (state.half === 1) {
        state.half = 2;
        state.clock = 0;
        state.swapSides = true;
        state.phase = PHASE_HALF;
        state.phaseTimer = HALFTIME_SECONDS;
        state.message = 'HALF-TIME';
        state.messageTimer = HALFTIME_SECONDS;
        return events | EVENT_HALF;
      }
      state.phase = PHASE_FULL;
      state.message = 'FULL-TIME';
      state.messageTimer = 999;
      return events | EVENT_FULL;
    }
    return events;
  }

  function step(dt, human) {
    let events = EVENT_NONE;
    if (state.phase === PHASE_PLAY) {
      events = stepPlay(dt, human);
    } else if (state.phase === PHASE_KICKOFF) {
      state.phaseTimer -= dt;
      if (state.phaseTimer <= 0) {
        state.phase = PHASE_PLAY;
        const kickers = teams[state.kickoffTeam].players.filter((p) => p.role === 'FW');
        if (kickers.length > 0) ball.owner = kickers[0];
      }
    } else if (state.phase === PHASE_GOAL) {
      state.phaseTimer -= dt;
      state.crowdExcitement = Math.max(0.7, state.crowdExcitement - dt * 0.08);
      if (state.messageTimer > 0) state.messageTimer -= dt;
      if (state.phaseTimer <= 0) {
        state.celebration = null;
        // The team that conceded kicks off again.
        const lastScorer = state.scorers[state.scorers.length - 1];
        startKickoff(lastScorer ? 1 - lastScorer.team : 0);
      }
    } else if (state.phase === PHASE_HALF) {
      state.phaseTimer -= dt;
      if (state.messageTimer > 0) state.messageTimer -= dt;
      if (state.phaseTimer <= 0) startKickoff(1);
    }
    state.lastEvent = events;
    return events;
  }

  reset();
  return { state, reset, step, clockText, halfLabel, pickControlled };
}
