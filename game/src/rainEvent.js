// rainEvent.js — the mid-match rain shower. Around the middle of the match
// the sky darkens, the rain comes down over the dusty pitch and the field
// turns slick: the ball slides further and faster, the dust bumps stop
// mattering, and the crowd ducks under the warung awning. The event is
// announced on screen so the player can feel the match change under them.

import { MATCH, VIEW } from './config.js';

export class RainEvent {
  constructor(rng) {
    this.rng = rng;
    this.active = false;
    this.announced = false;
    this.drops = [];
    this.puddles = [];
    this.intensity = 0; // 0..1, ramps up and down at the edges of the shower
    this.timeLeft = 0;
    for (let i = 0; i < 130; i += 1) {
      this.drops.push(this.makeDrop(true));
    }
    // Puddles form where the dust was lowest; they glint in the dusk light.
    for (let i = 0; i < 9; i += 1) {
      this.puddles.push({
        x: 200 + rng() * 880,
        y: 170 + rng() * 420,
        rx: 26 + rng() * 46,
        ry: 8 + rng() * 12,
        shimmer: rng() * Math.PI * 2,
      });
    }
  }

  makeDrop(anywhere) {
    return {
      x: this.rng() * VIEW.width,
      y: anywhere ? this.rng() * VIEW.height : -20,
      length: 12 + this.rng() * 10,
      speed: 520 + this.rng() * 260,
    };
  }

  // Called every frame with the match clock; returns true on the exact
  // frame the shower starts so the game can announce it and play a drum.
  update(clockSeconds, dt) {
    const start = MATCH.rainAtSeconds;
    const end = MATCH.rainAtSeconds + MATCH.rainDurationSeconds;
    const wasActive = this.active;
    this.active = clockSeconds >= start && clockSeconds < end;
    if (this.active && !wasActive) {
      this.timeLeft = MATCH.rainDurationSeconds;
      this.announced = true;
      for (const drop of this.drops) drop.y = this.rng() * VIEW.height;
    }
    if (this.active) {
      this.timeLeft = Math.max(0, end - clockSeconds);
      // Ramp the intensity in over 4 seconds, out over the last 4.
      const sinceStart = clockSeconds - start;
      const toEnd = end - clockSeconds;
      this.intensity = Math.min(1, Math.min(sinceStart, toEnd) / 4);
      for (const drop of this.drops) {
        drop.y += drop.speed * dt * this.intensity;
        drop.x -= drop.speed * dt * 0.12 * this.intensity;
        if (drop.y > VIEW.height + 20) {
          Object.assign(drop, this.makeDrop(false));
          drop.x = this.rng() * (VIEW.width + 100);
        }
      }
      for (const puddle of this.puddles) puddle.shimmer += dt * 2;
    } else {
      this.intensity = Math.max(0, this.intensity - dt * 0.25);
    }
    return this.active && !wasActive;
  }

  // The pitch is wet while the shower falls and for a while after: mud
  // stays slick even once the rain stops.
  isWet(clockSeconds) {
    return clockSeconds >= MATCH.rainAtSeconds && clockSeconds < MATCH.rainAtSeconds + MATCH.rainDurationSeconds + 20;
  }

  secondsLeft() {
    return Math.ceil(this.timeLeft);
  }
}
