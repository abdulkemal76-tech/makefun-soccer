// crowd.js — the kampung watching from plastic chairs. Neighbours, kids,
// aunties with fans and the warung seller: they sit around the pitch, they
// jump and cheer when a goal goes in, they duck under the awning when the
// rain comes, and when the ball flies out, a kid runs after it and throws
// it back in.

import { PITCH, VIEW } from './config.js';

const SHIRT_COLORS = ['#f4d35e', '#ee964b', '#2a9d8f', '#e07a5f', '#f2cc8f', '#81b29a', '#e76f51', '#f4a261'];
const CHAIR_COLORS = ['#e63946', '#2a9d8f', '#4361ee', '#f4d35e', '#ff6d00', '#06d6a0'];

export function makeCrowd(rng) {
  const crowd = [];
  const spots = [];
  // Two rows along the top and bottom edges of the pitch.
  for (let i = 0; i < 14; i += 1) {
    spots.push({ x: 190 + i * 66 + rng() * 20, y: PITCH.y - 52 - (i % 2) * 26 });
    spots.push({ x: 190 + i * 66 + rng() * 20, y: PITCH.y + PITCH.height + 52 + (i % 2) * 26 });
  }
  // A small stand of chairs on the right, behind the warung.
  for (let i = 0; i < 6; i += 1) {
    spots.push({ x: PITCH.x + PITCH.width + 52, y: 200 + i * 62 });
  }
  for (let i = 0; i < spots.length; i += 1) {
    crowd.push({
      x: spots[i].x,
      y: spots[i].y,
      baseY: spots[i].y,
      shirt: SHIRT_COLORS[Math.floor(rng() * SHIRT_COLORS.length)],
      chair: CHAIR_COLORS[Math.floor(rng() * CHAIR_COLORS.length)],
      skin: ['#8d5524', '#a0662c', '#6f4423', '#c68642'][Math.floor(rng() * 4)],
      phase: rng() * Math.PI * 2,
      jump: 0,
      jumpVelocity: 0,
      cheering: 0,
      isKid: i % 5 === 4,
      sheltered: false,
    });
  }
  return crowd;
}

export function makeKids(rng) {
  // Three kids who hang around the corners, ready to chase a loose ball.
  const kids = [];
  const corners = [
    { x: PITCH.x - 46, y: PITCH.y - 30 },
    { x: PITCH.x + PITCH.width + 46, y: PITCH.y + PITCH.height + 30 },
    { x: PITCH.x + PITCH.width + 46, y: PITCH.y - 30 },
  ];
  for (let i = 0; i < corners.length; i += 1) {
    kids.push({
      homeX: corners[i].x,
      homeY: corners[i].y,
      x: corners[i].x,
      y: corners[i].y,
      shirt: SHIRT_COLORS[(i * 3 + 1) % SHIRT_COLORS.length],
      skin: '#8d5524',
      phase: rng() * Math.PI * 2,
      chasing: false,
      returning: false,
      ballX: 0,
      ballY: 0,
      speed: 260,
    });
  }
  return kids;
}

export function crowdCheer(crowd, strength = 1) {
  for (const person of crowd) {
    person.cheering = 1.6;
    person.jumpVelocity = -(150 + Math.random() * 160) * strength;
  }
}

export function updateCrowd(crowd, dt, raining) {
  for (const person of crowd) {
    // When it rains, the crowd shuffles toward the warung awning on the
    // right; when it stops, they drift back to their chairs.
    const targetX = raining ? Math.min(person.x + 60 * dt, PITCH.x + PITCH.width + 40) : person.x;
    person.x += (targetX - person.x) * dt * 0.2;
    person.sheltered = raining;
    if (person.cheering > 0) person.cheering = Math.max(0, person.cheering - dt);
    // A cheer is a little jump; idle watching is a slow bob.
    person.jumpVelocity -= 620 * dt;
    person.jump += person.jumpVelocity * dt;
    if (person.jump > 0) {
      person.jump = 0;
      person.jumpVelocity = 0;
    }
    person.phase += dt * 2;
  }
}

// A kid sprints after a ball that left the pitch, picks it up and jogs back
// to throw it in. Returns true on the frame the ball is returned.
export function updateKids(kids, ball, dt) {
  let returned = false;
  for (const kid of kids) {
    if (kid.chasing) {
      const dx = kid.ballX - kid.x;
      const dy = kid.ballY - kid.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 14) {
        kid.chasing = false;
        kid.returning = true;
      } else {
        kid.x += (dx / dist) * kid.speed * dt;
        kid.y += (dy / dist) * kid.speed * dt;
      }
    } else if (kid.returning) {
      const dx = kid.homeX - kid.x;
      const dy = kid.homeY - kid.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 10) {
        kid.returning = false;
        kid.x = kid.homeX;
        kid.y = kid.homeY;
        returned = true;
      } else {
        kid.x += (dx / dist) * kid.speed * 0.8 * dt;
        kid.y += (dy / dist) * kid.speed * 0.8 * dt;
      }
    } else {
      // Idle: bounce a little ball of their own on the spot.
      kid.phase += dt * 3;
    }
  }
  return returned;
}

export function sendKidAfterBall(kids, ballX, ballY) {
  // The nearest idle kid takes the job.
  let best = null;
  let bestDist = Infinity;
  for (const kid of kids) {
    if (kid.chasing || kid.returning) continue;
    const dist = Math.hypot(kid.x - ballX, kid.y - ballY);
    if (dist < bestDist) {
      bestDist = dist;
      best = kid;
    }
  }
  if (best) {
    best.chasing = true;
    best.ballX = ballX;
    best.ballY = ballY;
  }
}
