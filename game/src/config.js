// config.js — every tunable number of Final RT 04: Turnamen Kampung in one place.
// The pitch is a dusty kampung field at dusk, played top-down on a 1280x800
// canvas. A match lasts 3 real minutes, shown on the clock as a 90-minute game.

export const VIEW = { width: 1280, height: 800 };

// The pitch sits in the middle of the kampung scene; the crowd, laundry line
// and warung live in the margins around it.
export const PITCH = {
  x: 150,
  y: 120,
  width: 980,
  height: 520,
  // Chalk lines are drawn a little inside the dusty edge so the field looks
  // hand-marked, not painted by a machine.
  lineInset: 14,
};

export const GOAL = { width: 18, height: 150, postGap: 150 };

export const MATCH = {
  // Real seconds of play; the clock shows them scaled to a 90-minute match.
  durationSeconds: 180,
  // The rain shower starts this far into the match and lasts this long.
  rainAtSeconds: 95,
  rainDurationSeconds: 45,
  teamSize: 5,
};

export const TEAMS = {
  home: {
    id: 'home',
    name: 'RT 04',
    short: 'RT04',
    shirt: '#e8412f',
    shirtDark: '#a52a1d',
    shorts: '#f5f0e6',
    skin: ['#8d5524', '#a0662c', '#6f4423', '#c68642'],
    names: ['Budi', 'Slamet', 'Joko', 'Agus', 'Rudi'],
  },
  away: {
    id: 'away',
    name: 'RT 05',
    short: 'RT05',
    shirt: '#1e6fd9',
    shirtDark: '#144a8f',
    shorts: '#1c2733',
    skin: ['#8d5524', '#a0662c', '#6f4423', '#c68642'],
    names: ['Tono', 'Bambang', 'Dedi', 'Wawan', 'Yusuf'],
  },
};

// Physics tuning for the ball on uneven kampung earth.
export const BALL = {
  radius: 9,
  frictionDry: 0.985,
  frictionWet: 0.994,
  bounceUneven: 0.35,
  maxSpeed: 620,
  passSpeed: 380,
  shootSpeed: 640,
  curlerSpeed: 560,
};

// Stamina + semangat kampung economy tuning (see staminaMomentum.js).
export const ECONOMY = {
  staminaMax: 100,
  sprintDrainPerSecond: 22,
  tackleDrain: 18,
  staminaRegenPerSecond: 7,
  tiredBelow: 30,
  tiredSpeedFactor: 0.62,
  momentumPerCleanPass: 14,
  momentumDecayPerSecond: 1.6,
  momentumLostOnTurnover: 30,
  curlerAtMomentum: 100,
  momentumShotBonus: 0.35,
};

export const PLAYER = {
  radius: 15,
  baseSpeed: 165,
  sprintSpeed: 235,
  aiSpeed: 150,
  kickRange: 34,
  tackleRange: 40,
  tackleCooldownSeconds: 1.4,
};

export const SHOT_STAGING = {
  // ?shot=start shows the title over the dusk field; ?shot=play stages a
  // mid-match moment; ?shot=end stages the full-time screen.
  start: { scoreHome: 0, scoreAway: 0, clockSeconds: 0 },
  play: { scoreHome: 2, scoreAway: 1, clockSeconds: 96 },
  end: { scoreHome: 3, scoreAway: 2, clockSeconds: MATCH.durationSeconds },
};
