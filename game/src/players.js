// players.js — the ten kampung footballers: RT 04 in red, RT 05 in blue.
// One of them is the human player (Budi, RT 04's number 10); the other nine
// are AI: teammates spread out to offer passing lanes, opponents press the
// ball carrier and push up when they have the ball. Every player carries
// stamina, so a hard press costs legs.

import { MATCH, PITCH, PLAYER, TEAMS } from './config.js';

let nextId = 1;

export function makePlayer(teamId, index, home) {
  const team = TEAMS[teamId];
  const formation = [
    { x: 0.12, y: 0.5 }, // goalkeeper, in front of his own goal
    { x: 0.32, y: 0.22 },
    { x: 0.32, y: 0.78 },
    { x: 0.55, y: 0.5 },
    { x: 0.72, y: 0.5 }, // striker, furthest up
  ][index];
  // Away players mirror the formation: they attack the other way.
  const fx = home ? formation.x : 1 - formation.x;
  return {
    id: nextId,
    team: teamId,
    index,
    name: team.names[index],
    number: index === 0 ? 1 : index + 4,
    x: PITCH.x + PITCH.width * fx,
    y: PITCH.y + PITCH.height * formation.y,
    homeX: PITCH.x + PITCH.width * fx,
    homeY: PITCH.y + PITCH.height * formation.y,
    vx: 0,
    vy: 0,
    stamina: 100,
    hasBall: false,
    tackleCooldown: 0,
    tackleFlash: 0,
    kickFlash: 0,
    controlled: false,
    facing: home ? 0 : Math.PI,
  };
}

export function makeTeams() {
  nextId = 1;
  const home = [];
  const away = [];
  for (let i = 0; i < MATCH.teamSize; i += 1) {
    home.push(makePlayer('home', i, true));
    away.push(makePlayer('away', i, false));
  }
  // The human plays Budi, RT 04's number 10, the striker.
  home[4].controlled = true;
  home[4].name = 'Budi';
  return { home, away };
}

export function allPlayers(teams) {
  return [...teams.home, ...teams.away];
}

export function nearestTeammate(player, teammates, excludeBallCarrier = true) {
  let best = null;
  let bestDist = Infinity;
  for (const mate of teammates) {
    if (mate === player) continue;
    if (excludeBallCarrier && mate.hasBall) continue;
    const dist = Math.hypot(mate.x - player.x, mate.y - player.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = mate;
    }
  }
  return best;
}

// The best pass target: the teammate furthest up the field with the most
// space around him, so a pass shapes the move instead of going backwards.
export function bestPassTarget(player, teammates, opponents, attackingRight) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammates) {
    if (mate === player || mate.hasBall) continue;
    const progress = attackingRight ? mate.x : PITCH.x + PITCH.width - mate.x;
    let nearestOpponent = Infinity;
    for (const opp of opponents) {
      nearestOpponent = Math.min(nearestOpponent, Math.hypot(opp.x - mate.x, opp.y - mate.y));
    }
    const score = progress * 0.6 + Math.min(nearestOpponent, 220) * 0.8;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

// Moves a player toward a point at a speed, returns true when it arrives.
export function moveToward(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return true;
  const step = Math.min(dist, speed * dt);
  player.x += (dx / dist) * step;
  player.y += (dy / dist) * step;
  player.facing = Math.atan2(dy, dx);
  return false;
}

export function clampToPitch(player) {
  const margin = PLAYER.radius + 2;
  player.x = Math.max(PITCH.x + margin, Math.min(PITCH.x + PITCH.width - margin, player.x));
  player.y = Math.max(PITCH.y + margin, Math.min(PITCH.y + PITCH.height - margin, player.y));
}

// AI for one outfield player. `context` carries the ball, the teams, the
// attacking direction and a seeded rng so the AI never plays identically.
export function updateAiPlayer(player, context, dt) {
  const { ball, teams, attackingRight, rng } = context;
  const opponents = player.team === 'home' ? teams.away : teams.home;
  const teammates = player.team === 'home' ? teams.home : teams.away;
  const myGoalX = player.team === 'home' ? PITCH.x : PITCH.x + PITCH.width;
  const theirGoalX = player.team === 'home' ? PITCH.x + PITCH.width : PITCH.x;
  const speed = PLAYER.aiSpeed * context.speedFactor(player);

  // The goalkeeper shuffles along his line, tracking the ball's height.
  if (player.index === 0) {
    const targetX = myGoalX + (player.team === 'home' ? 26 : -26);
    const targetY = PITCH.y + PITCH.height / 2 + (ball.y - (PITCH.y + PITCH.height / 2)) * 0.45;
    moveToward(player, targetX, targetY, speed * 0.9, dt);
    // A keeper with the ball boots it upfield after a beat.
    if (player.hasBall) {
      player.kickTimer = (player.kickTimer ?? 0.8) - dt;
      if (player.kickTimer <= 0) {
        player.kickTimer = 0.8;
        return { action: 'clear', angle: attackingRight ? 0 : Math.PI, power: 1 };
      }
    }
    return null;
  }

  const carrier = allPlayers(teams).find((p) => p.hasBall);
  const myTeamHasBall = carrier && carrier.team === player.team;

  if (!carrier) {
    // Loose ball: the nearest outfield player of each team chases it, so a
    // pass that arrives short still gets collected instead of dying alone.
    const chasers = teammates.filter((t) => t.index !== 0 && !t.controlled);
    chasers.sort(
      (a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y),
    );
    if (chasers[0] === player) {
      moveToward(player, ball.x, ball.y, speed, dt);
    } else {
      moveToward(player, player.homeX, player.homeY, speed * 0.6, dt);
    }
    clampToPitch(player);
    return null;
  }

  if (player.hasBall) {
    // Dribble toward goal, veering away from the nearest opponent.
    let nearest = null;
    let nearestDist = Infinity;
    for (const opp of opponents) {
      const d = Math.hypot(opp.x - player.x, opp.y - player.y);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = opp;
      }
    }
    const goalDir = Math.atan2(PITCH.y + PITCH.height / 2 - player.y, theirGoalX - player.x);
    let dir = goalDir;
    if (nearest && nearestDist < 90) {
      const away = Math.atan2(player.y - nearest.y, player.x - nearest.x);
      dir = goalDir * 0.6 + away * 0.4;
    }
    player.x += Math.cos(dir) * speed * 0.85 * dt;
    player.y += Math.sin(dir) * speed * 0.85 * dt;
    player.facing = dir;
    clampToPitch(player);

    // Shoot when close, pass when pressed.
    const distToGoal = Math.hypot(theirGoalX - player.x, PITCH.y + PITCH.height / 2 - player.y);
    if (distToGoal < 240 && rng() < dt * 2.2) {
      return { action: 'shoot', angle: goalDir, power: 1 };
    }
    if (nearest && nearestDist < 55 && rng() < dt * 3) {
      const target = bestPassTarget(player, teammates, opponents, attackingRight);
      if (target) return { action: 'pass', target };
    }
    return null;
  }

  if (myTeamHasBall) {
    // Off the ball: drift to the open space upfield of the carrier.
    const laneY = player.homeY + (ball.y - player.homeY) * 0.25;
    const pushX = attackingRight ? 60 : -60;
    moveToward(player, player.homeX + pushX, laneY, speed * 0.7, dt);
  } else {
    // Defending: the nearest two press the carrier, the rest drop back
    // toward their own goal to cut the lanes. With a loose ball, everyone
    // drifts back to their marks instead of pressing nobody.
    const distToCarrier = carrier ? Math.hypot(carrier.x - player.x, carrier.y - player.y) : Infinity;
    let iPress = false;
    if (carrier) {
      const pressers = teammates
        .filter((t) => t.index !== 0 && !t.controlled)
        .sort((a, b) => Math.hypot(a.x - carrier.x, a.y - carrier.y) - Math.hypot(b.x - carrier.x, b.y - carrier.y));
      iPress = pressers.indexOf(player) < 2;
    }
    if (carrier && iPress) {
      moveToward(player, carrier.x, carrier.y, speed, dt);
      if (distToCarrier < PLAYER.tackleRange && player.tackleCooldown <= 0 && rng() < dt * 4) {
        return { action: 'tackle', target: carrier };
      }
    } else {
      const guardX = player.homeX + (player.team === 'home' ? -40 : 40);
      moveToward(player, guardX, player.homeY, speed * 0.7, dt);
    }
  }
  clampToPitch(player);
  return null;
}
