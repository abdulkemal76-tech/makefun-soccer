// ballPhysics.js — how the ball moves on uneven kampung earth.
// The dusty pitch is not flat: hidden bumps give the ball a sideways wobble
// and a little hop, so a rolling ball never quite goes where you expect.
// When the rain comes the dust turns to slick mud: the ball slides further
// and faster and the bumps stop mattering.

import { BALL, PITCH, GOAL } from './config.js';

export class KampungBall {
  constructor() {
    this.x = PITCH.x + PITCH.width / 2;
    this.y = PITCH.y + PITCH.height / 2;
    this.vx = 0;
    this.vy = 0;
    // Spin makes a curler ("tendangan pisang") bend in flight.
    this.spin = 0;
    // The ball's little hop above the ground, for the uneven-bounce feel.
    this.hop = 0;
    this.hopVelocity = 0;
    this.trail = [];
    this.lastTouchTeam = 'home';
    this.outOfBounds = false;
  }

  resetToCenter() {
    this.x = PITCH.x + PITCH.width / 2;
    this.y = PITCH.y + PITCH.height / 2;
    this.vx = 0;
    this.vy = 0;
    this.spin = 0;
    this.hop = 0;
    this.hopVelocity = 0;
    this.trail = [];
  }

  place(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.spin = 0;
  }

  kick(angle, speed, spin = 0) {
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.spin = spin;
    this.hopVelocity = 60 + Math.random() * 40;
  }

  speed() {
    return Math.hypot(this.vx, this.vy);
  }

  // bumps: a list of {x, y, strength} laid over the pitch at build time.
  update(dt, wet, bumps) {
    const friction = wet ? BALL.frictionWet : BALL.frictionDry;
    const drag = Math.pow(friction, dt * 60);
    this.vx *= drag;
    this.vy *= drag;

    // Curve: spin bends the flight, strongest right after the kick.
    if (this.spin !== 0 && this.speed() > 60) {
      const bend = this.spin * dt * (this.speed() / BALL.maxSpeed);
      const angle = Math.atan2(this.vy, this.vx) + bend;
      const speed = this.speed();
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
      this.spin *= Math.pow(0.4, dt);
    }

    // Uneven ground: near a bump the ball wobbles sideways and hops a little.
    if (!wet) {
      for (const bump of bumps) {
        const dx = this.x - bump.x;
        const dy = this.y - bump.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 70 && this.speed() > 40) {
          const push = bump.strength * (1 - dist / 70) * dt;
          this.vx += (-dy / (dist + 1)) * push * 60;
          this.vy += (dx / (dist + 1)) * push * 60;
          if (this.hop <= 0.5) this.hopVelocity += 30 * push;
        }
      }
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // The hop rises and falls under gravity, landing back on the dust.
    this.hopVelocity -= 260 * dt;
    this.hop += this.hopVelocity * dt;
    if (this.hop < 0) {
      this.hop = 0;
      this.hopVelocity = Math.abs(this.hopVelocity) * 0.35;
      if (this.hopVelocity < 12) this.hopVelocity = 0;
    }

    // The trail is what makes the ball read at speed: a fading comet tail.
    this.trail.push({ x: this.x, y: this.y - this.hop });
    if (this.trail.length > 14) this.trail.shift();

    if (this.speed() < 6) {
      this.vx = 0;
      this.vy = 0;
    }
  }

  // The ball stays inside the pitch except through a goal mouth; the crowd
  // (and the kids chasing it) only get it when it truly leaves the field.
  // While the ball is in the goal mouth its x is never clamped back to the
  // line, or it could never cross it: it must travel the full goal depth
  // (GOAL.width) before the goal counts.
  // Returns 'homeGoal' | 'awayGoal' | 'out' | null.
  checkBounds() {
    const left = PITCH.x;
    const right = PITCH.x + PITCH.width;
    const top = PITCH.y;
    const bottom = PITCH.y + PITCH.height;
    const goalTop = PITCH.y + PITCH.height / 2 - GOAL.height / 2;
    const goalBottom = PITCH.y + PITCH.height / 2 + GOAL.height / 2;
    const inMouth = this.y > goalTop && this.y < goalBottom;

    if (inMouth) {
      if (this.x < left - GOAL.width) return 'awayGoal';
      if (this.x > right + GOAL.width) return 'homeGoal';
    } else if (this.x < left - 26 || this.x > right + 26) {
      return 'out';
    }
    if (this.y < top - 26 || this.y > bottom + 26) return 'out';
    if (!inMouth) {
      if (this.x < left) this.x = left;
      if (this.x > right) this.x = right;
    }
    if (this.y < top) this.y = top;
    if (this.y > bottom) this.y = bottom;
    return null;
  }
}

// The bumps under the dust: seeded once per match so the same seed plays
// the same uneven pitch.
export function makeBumps(rng) {
  const bumps = [];
  for (let i = 0; i < 16; i += 1) {
    bumps.push({
      x: PITCH.x + 60 + rng() * (PITCH.width - 120),
      y: PITCH.y + 50 + rng() * (PITCH.height - 100),
      strength: 0.5 + rng() * 1.1,
    });
  }
  return bumps;
}
