// staminaMomentum.js — the one economy that drives passing, risk and score.
// Two numbers per team, both visible on screen:
//   STAMINA (per player): sprinting and hard tackles drain it. Below 30 a
//   player is tired: slower, and his kicks can mis-kick wide.
//   SEMANGAT KAMPUNG (momentum, per team): clean passes in a row build it.
//   High momentum adds shot power; at 100 it unlocks the "tendangan pisang",
//   a curving shot. Losing the ball drops it hard, so every pass is a bet.

import { ECONOMY } from './config.js';

export class StaminaMomentum {
  constructor() {
    this.momentum = { home: 0, away: 0 };
    this.cleanPassStreak = { home: 0, away: 0 };
    this.curlerReady = { home: false, away: false };
    this.lastEvent = '';
    this.lastEventAt = 0;
  }

  // Per-player stamina. `player` carries a stamina field from 0 to 100.
  drainSprint(player, dt) {
    player.stamina = Math.max(0, player.stamina - ECONOMY.sprintDrainPerSecond * dt);
  }

  drainTackle(player) {
    player.stamina = Math.max(0, player.stamina - ECONOMY.tackleDrain);
  }

  recover(player, dt) {
    player.stamina = Math.min(ECONOMY.staminaMax, player.stamina + ECONOMY.staminaRegenPerSecond * dt);
  }

  isTired(player) {
    return player.stamina < ECONOMY.tiredBelow;
  }

  // A tired kick can go wrong: the further below the tired line, the wider
  // the possible mis-kick. Returns the angle error in radians.
  misKickError(player, rng) {
    if (!this.isTired(player)) return 0;
    const tiredness = (ECONOMY.tiredBelow - player.stamina) / ECONOMY.tiredBelow;
    return (rng() - 0.5) * 0.5 * tiredness;
  }

  // Speed factor for a player: tired legs run slower.
  speedFactor(player) {
    return this.isTired(player) ? ECONOMY.tiredSpeedFactor : 1;
  }

  // A pass that reaches a teammate builds the team's semangat.
  registerCleanPass(team) {
    this.cleanPassStreak[team] += 1;
    this.momentum[team] = Math.min(100, this.momentum[team] + ECONOMY.momentumPerCleanPass);
    if (this.momentum[team] >= ECONOMY.curlerAtMomentum && !this.curlerReady[team]) {
      this.curlerReady[team] = true;
      this.lastEvent = team === 'home' ? 'SEMANGAT PENUH! Tendangan pisang siap (C)!' : 'RT 05 semangat penuh!';
    }
  }

  // Losing the ball to the other team costs semangat.
  registerTurnover(team) {
    this.cleanPassStreak[team] = 0;
    this.momentum[team] = Math.max(0, this.momentum[team] - ECONOMY.momentumLostOnTurnover);
    this.curlerReady[team] = false;
  }

  // A goal spends some of the scorer's momentum: the crowd's roar is the
  // reward, not a permanent buff.
  registerGoal(team) {
    this.momentum[team] = Math.max(0, this.momentum[team] - 40);
    this.curlerReady[team] = false;
    this.cleanPassStreak[team] = 0;
  }

  consumeCurler(team) {
    this.curlerReady[team] = false;
    this.momentum[team] = Math.max(0, this.momentum[team] - 60);
  }

  // Shot power bonus from momentum: up to +35% at full semangat.
  shotBonus(team) {
    return 1 + (this.momentum[team] / 100) * ECONOMY.momentumShotBonus;
  }

  update(dt) {
    for (const team of ['home', 'away']) {
      this.momentum[team] = Math.max(0, this.momentum[team] - ECONOMY.momentumDecayPerSecond * dt);
      if (this.momentum[team] < ECONOMY.curlerAtMomentum) this.curlerReady[team] = false;
    }
  }
}
