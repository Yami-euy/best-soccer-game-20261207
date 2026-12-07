// The two teams: their names, kits and players, and where each player stands at kickoff.
// Home (Arunika FC) attacks right in the first half; the sides swap after half-time.

import { FORMATION, GOAL_CENTRE_Y, PITCH, TEAMS } from './config.js';

/** Build the ten players, five a side, from the team definitions in config.js. */
export function createTeams() {
  const teams = [];
  for (const definition of TEAMS) {
    const players = definition.players.map((name, index) => ({
      team: definition.id,
      name,
      role: FORMATION[index].role,
      number: index + 1,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      facing: definition.attacksRight ? 0 : Math.PI,
      stamina: 100,
      tackleTimer: 0,
      controlled: false,
    }));
    teams.push({ ...definition, players });
  }
  return teams;
}

/** The kickoff spot of one player, from the formation fractions, mirrored for the team attacking left. */
export function formationSpot(team, index, swapSides) {
  const spot = FORMATION[index];
  const attacksRight = swapSides ? !team.attacksRight : team.attacksRight;
  const fx = attacksRight ? spot.x : 1 - spot.x;
  return {
    x: PITCH.x + fx * PITCH.width,
    y: PITCH.y + spot.y * PITCH.height,
  };
}

/** Place every player on its kickoff spot; the kicking team's forwards start by the ball. */
export function placeForKickoff(teams, kickingTeam, swapSides) {
  for (const team of teams) {
    team.players.forEach((player, index) => {
      const spot = formationSpot(team, index, swapSides);
      player.x = spot.x;
      player.y = spot.y;
      player.vx = 0;
      player.vy = 0;
      player.stamina = 100;
      player.tackleTimer = 0;
      const attacksRight = swapSides ? !team.attacksRight : team.attacksRight;
      player.facing = attacksRight ? 0 : Math.PI;
    });
  }
  const kickers = teams[kickingTeam].players.filter((p) => p.role === 'FW');
  if (kickers.length > 0) {
    const kickingAttacksRight = swapSides ? !teams[kickingTeam].attacksRight : teams[kickingTeam].attacksRight;
    kickers[0].x = PITCH.x + PITCH.width / 2 - 26;
    kickers[0].y = GOAL_CENTRE_Y + 14;
    kickers[0].facing = kickingAttacksRight ? 0 : Math.PI;
  }
  if (kickers.length > 1) {
    kickers[1].x = PITCH.x + PITCH.width / 2 - 26;
    kickers[1].y = GOAL_CENTRE_Y - 14;
  }
}
