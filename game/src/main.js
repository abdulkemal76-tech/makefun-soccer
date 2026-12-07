// main.js — the game loop and the match itself. States: title → playing →
// fulltime, with a short goal celebration in between. It wires together the
// pitch, the players, the ball physics, the stamina + semangat economy, the
// rain and the crowd, and it stages the three screenshot states from the
// URL (?shot=start|play|end&seed=N).

import { BALL, MATCH, PITCH, PLAYER, SHOT_STAGING, TEAMS, VIEW } from './config.js';
import { mulberry32, seedFromUrl, shotFromUrl } from './random.js';
import { KampungAudio } from './audio.js';
import { KampungInput } from './input.js';
import { KampungBall, makeBumps } from './ballPhysics.js';
import { StaminaMomentum } from './staminaMomentum.js';
import { allPlayers, bestPassTarget, clampToPitch, makeTeams, moveToward, updateAiPlayer } from './players.js';
import { RainEvent } from './rainEvent.js';
import { crowdCheer, makeCrowd, makeKids, sendKidAfterBall, updateCrowd, updateKids } from './crowd.js';
import { drawBall, drawCrowdMember, drawKid, drawKampungScene, drawPlayer, drawRain, makeSceneDecor } from './pitch.js';
import { drawAnnouncement, drawControlsHint, drawPlayerHud, drawScoreboard } from './hud.js';
import { drawFullTimeScreen, drawGoalFlash, drawTitleScreen } from './screens.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const seed = seedFromUrl();
const rng = mulberry32(seed);
const audio = new KampungAudio();
const input = new KampungInput(canvas);
const decor = makeSceneDecor(rng);
const bumps = makeBumps(rng);
const crowd = makeCrowd(rng);
const kids = makeKids(rng);
const rain = new RainEvent(rng);
const economy = new StaminaMomentum();
const ball = new KampungBall();

const state = {
  screen: 'title', // 'title' | 'playing' | 'goal' | 'fulltime'
  score: { home: 0, away: 0 },
  clockSeconds: 0,
  raining: false,
  wet: false,
  goalFlash: 0,
  goalTimer: 0,
  lastScorer: null,
  outTimer: 0,
  announcement: null,
  pendingPass: null,
  stats: { passes: 0, shots: 0, tackles: 0, passerCounts: {} },
  time: 0,
  teams: makeTeams(),
  controlledPlayer: null,
  economy,
};

state.controlledPlayer = state.teams.home[4];

function announce(text, sub, color, duration = 2.2) {
  state.announcement = { text, sub, color, duration, age: 0 };
}

// Put everyone back on their marks and give the ball to the team that
// conceded, at the centre spot.
function kickoff(concededTeam) {
  state.teams = makeTeams();
  for (const player of allPlayers(state.teams)) {
    player.x = player.homeX;
    player.y = player.homeY;
    player.stamina = Math.max(player.stamina, 55);
    player.hasBall = false;
  }
  ball.resetToCenter();
  const receiver = concededTeam === 'home' ? state.teams.home[3] : state.teams.away[3];
  receiver.x = ball.x + (concededTeam === 'home' ? -30 : 30);
  receiver.y = ball.y;
  receiver.hasBall = true;
  state.pendingPass = null;
  state.controlledPlayer = state.teams.home[4];
}

function resetMatch() {
  state.score = { home: 0, away: 0 };
  state.clockSeconds = 0;
  state.stats = { passes: 0, shots: 0, tackles: 0, passerCounts: {} };
  economy.momentum = { home: 0, away: 0 };
  economy.cleanPassStreak = { home: 0, away: 0 };
  economy.curlerReady = { home: false, away: false };
  state.announcement = null;
  kickoff('away');
}

function startMatch() {
  resetMatch();
  state.screen = 'playing';
  audio.init();
  audio.whistle();
  announce('PERTANDINGAN DIMULAI!', 'RT 04 vs RT 05 — selamat bertanding!', '#ffd60a', 2.4);
}

function endMatch() {
  state.screen = 'fulltime';
  audio.whistle(true);
  crowdCheer(crowd, 1);
  state.stats.bestPasser = bestPasserName();
}

function bestPasserName() {
  let best = null;
  let bestCount = 0;
  for (const [name, count] of Object.entries(state.stats.passerCounts)) {
    if (count > bestCount) {
      bestCount = count;
      best = name;
    }
  }
  return best;
}

function goalScored(scoringTeam) {
  state.score[scoringTeam] += 1;
  state.lastScorer = scoringTeam;
  state.screen = 'goal';
  state.goalTimer = 2.4;
  state.goalFlash = 1;
  economy.registerGoal(scoringTeam);
  audio.cheer();
  audio.whistle();
  crowdCheer(crowd, 1.2);
  const scorer = scoringTeam === 'home' ? 'RT 04' : 'RT 05';
  announce('GOOOL!', `${scorer} mencetak gol! Penonton bersorak!`, '#ffd60a', 2.4);
}

function ballOut() {
  // A kid chases the loose ball; play resumes once he throws it back.
  const lastTeam = ball.lastTouchTeam;
  sendKidAfterBall(kids, ball.x, ball.y);
  state.outTimer = 1.6;
  state.pendingPass = null;
  ball.place(
    Math.max(PITCH.x + 20, Math.min(PITCH.x + PITCH.width - 20, ball.x)),
    Math.max(PITCH.y + 20, Math.min(PITCH.y + PITCH.height - 20, ball.y)),
  );
  // The throw-in goes to the team that did NOT touch it last.
  const throwTeam = lastTeam === 'home' ? 'away' : 'home';
  const taker = bestPassTarget(
    { x: ball.x, y: ball.y },
    state.teams[throwTeam],
    state.teams[lastTeam],
    throwTeam === 'home',
  ) ?? state.teams[throwTeam][3];
  taker.x = ball.x;
  taker.y = ball.y;
  taker.hasBall = true;
  announce('BOLA KELUAR!', 'Anak kampung mengejar bola... lemparan ke dalam!', '#f4f1de', 1.6);
}

// The player who has the ball right now, or null while it is loose.
function ballCarrier() {
  return allPlayers(state.teams).find((p) => p.hasBall) ?? null;
}

function giveBallTo(player, fromTeam) {
  const previous = ballCarrier();
  if (previous) previous.hasBall = false;
  player.hasBall = true;
  ball.place(player.x, player.y);
  ball.lastTouchTeam = player.team;
  // A clean pass is one that arrives at a teammate of the passer.
  if (state.pendingPass && state.pendingPass.team === player.team && state.pendingPass.from !== player) {
    economy.registerCleanPass(player.team);
    state.stats.passes += 1;
    state.stats.passerCounts[state.pendingPass.fromName] = (state.stats.passerCounts[state.pendingPass.fromName] ?? 0) + 1;
  }
  if (state.pendingPass && state.pendingPass.team !== player.team) {
    economy.registerTurnover(state.pendingPass.team);
  }
  state.pendingPass = null;
  if (player.team === 'home') state.controlledPlayer = player;
}

function passBall(from, target) {
  const angle = Math.atan2(target.y - from.y, target.x - from.x);
  const error = economy.misKickError(from, rng);
  const speed = BALL.passSpeed;
  from.hasBall = false;
  state.pendingPass = { team: from.team, from, fromName: from.name };
  ball.kick(angle + error, speed);
  ball.lastTouchTeam = from.team;
  audio.kick(0.7);
  from.kickFlash = 0.25;
}

function shootBall(from, angle, power, spin = 0) {
  const error = economy.misKickError(from, rng);
  const bonus = economy.shotBonus(from.team);
  const speed = Math.min(BALL.maxSpeed, BALL.shootSpeed * power * bonus);
  from.hasBall = false;
  state.pendingPass = null;
  ball.kick(angle + error, speed, spin);
  ball.lastTouchTeam = from.team;
  state.stats.shots += 1;
  audio.kick(1);
  from.kickFlash = 0.3;
}

function tackle(from, target) {
  from.tackleCooldown = PLAYER.tackleCooldownSeconds;
  economy.drainTackle(from);
  state.stats.tackles += 1;
  audio.thud();
  from.tackleFlash = 0.3;
  const tired = economy.isTired(from);
  const chance = tired ? 0.45 : 0.8;
  if (rng() < chance) {
    target.hasBall = false;
    giveBallTo(from, target.team);
    announce('TEKEL BERSIH!', `${from.name} merebut bola!`, '#9ecbff', 1.2);
  }
}

function aiContext(player) {
  return {
    ball,
    teams: state.teams,
    attackingRight: player.team === 'home',
    rng,
    speedFactor: (p) => economy.speedFactor(p),
  };
}

function runAiAction(player, action) {
  if (!action) return;
  if (action.action === 'pass' && action.target) passBall(player, action.target);
  if (action.action === 'shoot') {
    const goalX = player.team === 'home' ? PITCH.x + PITCH.width : PITCH.x;
    const goalY = PITCH.y + PITCH.height / 2 + (rng() - 0.5) * 70;
    shootBall(player, Math.atan2(goalY - player.y, goalX - player.x), action.power ?? 1);
  }
  if (action.action === 'clear') shootBall(player, action.angle + (rng() - 0.5) * 0.4, action.power ?? 1);
  if (action.action === 'tackle' && action.target) tackle(player, action.target);
}

function updateControlledPlayer(dt) {
  const player = state.controlledPlayer;
  if (!player) return;
  const move = input.moveVector();
  const sprinting = input.sprintHeld() && (move.x !== 0 || move.y !== 0) && player.stamina > 5;
  let speed = sprinting ? PLAYER.sprintSpeed : PLAYER.baseSpeed;
  speed *= economy.speedFactor(player);
  player.x += move.x * speed * dt;
  player.y += move.y * speed * dt;
  if (move.x !== 0 || move.y !== 0) player.facing = Math.atan2(move.y, move.x);
  clampToPitch(player);
  if (sprinting) economy.drainSprint(player, dt);
  else economy.recover(player, dt);
  if (player.tackleCooldown > 0) player.tackleCooldown -= dt;
  if (player.tackleFlash > 0) player.tackleFlash -= dt;
  if (player.kickFlash > 0) player.kickFlash -= dt;

  // If the other team has the ball, control follows the home player
  // nearest to it, so the player is always in the action.
  const carrier = ballCarrier();
  if (carrier && carrier.team === 'away') {
    let nearest = state.teams.home[0];
    let nearestDist = Infinity;
    for (const mate of state.teams.home) {
      if (mate.index === 0) continue;
      const d = Math.hypot(mate.x - ball.x, mate.y - ball.y);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = mate;
      }
    }
    state.controlledPlayer = nearest;
  }

  if (!player.hasBall) return;

  // Pass: Space or click. A click aims the pass with the mouse; otherwise
  // the best lane upfield is picked.
  if (input.passPressed()) {
    let target = null;
    // A mouse click aims the pass: the teammate closest to the click
    // direction gets it. A Space pass picks the best lane upfield.
    if (input.mouse.clicked) {
      const aim = Math.atan2(input.mouse.y - player.y, input.mouse.x - player.x);
      let bestAngle = Infinity;
      for (const mate of state.teams.home) {
        if (mate === player || mate.hasBall) continue;
        const mateAngle = Math.atan2(mate.y - player.y, mate.x - player.x);
        let diff = Math.abs(mateAngle - aim);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < bestAngle) {
          bestAngle = diff;
          target = mate;
        }
      }
    }
    if (!target) target = bestPassTarget(player, state.teams.home, state.teams.away, true);
    if (target) passBall(player, target);
    return;
  }
  if (input.shootPressed()) {
    const goalY = PITCH.y + PITCH.height / 2 + (rng() - 0.5) * 60;
    shootBall(player, Math.atan2(goalY - player.y, PITCH.x + PITCH.width - player.x), 1);
    return;
  }
  if (input.curlerPressed() && economy.curlerReady.home) {
    const goalY = PITCH.y + PITCH.height / 2 - 50;
    economy.consumeCurler('home');
    shootBall(player, Math.atan2(goalY - player.y, PITCH.x + PITCH.width - player.x), 0.95, 2.6);
    announce('TENDANGAN PISANG!', 'Bola melengkung seperti pisang goreng!', '#ffb703', 1.8);
    return;
  }
  if (input.tacklePressed()) {
    const carrierNow = ballCarrier();
    if (carrierNow && carrierNow.team === 'away') {
      const dist = Math.hypot(carrierNow.x - player.x, carrierNow.y - player.y);
      if (dist < PLAYER.tackleRange) tackle(player, carrierNow);
    }
  }
}

function updatePlaying(dt) {
  state.clockSeconds += dt;
  if (state.clockSeconds >= MATCH.durationSeconds) {
    state.clockSeconds = MATCH.durationSeconds;
    endMatch();
    return;
  }

  // The rain arrives mid-match and changes the game under the players.
  if (rain.update(state.clockSeconds, dt)) {
    announce('HUJAN TURUN!', 'Lapangan licin — bola meluncur lebih jauh!', '#9ecbff', 2.6);
    audio.thud();
  }
  state.raining = rain.active;
  state.wet = rain.isWet(state.clockSeconds);
  economy.update(dt);
  updateCrowd(crowd, dt, state.raining);

  updateControlledPlayer(dt);

  // Everyone else plays their AI.
  for (const player of allPlayers(state.teams)) {
    if (player === state.controlledPlayer) continue;
    if (player.tackleCooldown > 0) player.tackleCooldown -= dt;
    if (player.tackleFlash > 0) player.tackleFlash -= dt;
    if (player.kickFlash > 0) player.kickFlash -= dt;
    if (!player.hasBall) economy.recover(player, dt);
    const action = updateAiPlayer(player, aiContext(player), dt);
    runAiAction(player, action);
  }

  // The ball follows its carrier, or flies free.
  const carrier = ballCarrier();
  if (carrier) {
    ball.place(
      carrier.x + Math.cos(carrier.facing) * 18,
      carrier.y + Math.sin(carrier.facing) * 18,
    );
  } else {
    ball.update(dt, state.wet, bumps);
    // A loose ball can be picked up by anyone close and slow enough.
    if (ball.speed() < 260) {
      for (const player of allPlayers(state.teams)) {
        const dist = Math.hypot(player.x - ball.x, player.y - ball.y);
        if (dist < 24) {
          giveBallTo(player);
          break;
        }
      }
    }
    const bound = ball.checkBounds();
    if (bound === 'homeGoal') goalScored('home');
    else if (bound === 'awayGoal') goalScored('away');
    else if (bound === 'out') ballOut();
  }

  // The kid brings the ball back after it went out.
  if (state.outTimer > 0) {
    state.outTimer -= dt;
    if (updateKids(kids, ball, dt) && state.outTimer <= 0) {
      state.outTimer = 0;
    }
  } else {
    updateKids(kids, ball, dt);
  }

  if (state.announcement) state.announcement.age += dt;
  if (state.goalFlash > 0) state.goalFlash = Math.max(0, state.goalFlash - dt * 0.5);
}

function update(dt) {
  state.time += dt;
  if (state.screen === 'title') {
    updateCrowd(crowd, dt, false);
    if (input.confirmPressed() || input.mouse.clicked) startMatch();
  } else if (state.screen === 'playing') {
    updatePlaying(dt);
  } else if (state.screen === 'goal') {
    state.goalTimer -= dt;
    state.goalFlash = Math.max(0, state.goalFlash - dt * 0.5);
    updateCrowd(crowd, dt, state.raining);
    if (state.announcement) state.announcement.age += dt;
    if (state.goalTimer <= 0) {
      // Kick off to the team that just conceded the goal.
      kickoff(state.lastScorer === 'home' ? 'away' : 'home');
      state.screen = 'playing';
    }
  } else if (state.screen === 'fulltime') {
    updateCrowd(crowd, dt, state.raining);
    if (input.confirmPressed() || input.mouse.clicked) startMatch();
  }
  if (input.wasPressed('KeyM')) audio.toggleMusic();
  input.endFrame();
}

function render() {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  const wet = state.screen === 'playing' ? state.wet : state.screen === 'fulltime' ? rain.isWet(state.clockSeconds) : false;
  drawKampungScene(ctx, decor, state.time, wet || state.raining);
  for (const person of crowd) drawCrowdMember(ctx, person, state.time);
  for (const kid of kids) drawKid(ctx, kid, state.time);
  // Players, away first so the home team draws on top.
  for (const player of state.teams.away) drawPlayer(ctx, player, TEAMS.away, false, state.time);
  for (const player of state.teams.home) {
    drawPlayer(ctx, player, TEAMS.home, player === state.controlledPlayer && state.screen !== 'title', state.time);
  }
  drawBall(ctx, ball);
  drawRain(ctx, rain);
  drawGoalFlash(ctx, state);
  if (state.screen === 'playing' || state.screen === 'goal') {
    drawScoreboard(ctx, state);
    drawPlayerHud(ctx, state);
    drawAnnouncement(ctx, state.announcement);
    drawControlsHint(ctx);
  } else if (state.screen === 'title') {
    drawTitleScreen(ctx, state, state.time);
  } else if (state.screen === 'fulltime') {
    drawScoreboard(ctx, state);
    drawFullTimeScreen(ctx, state);
  }
}

// ---- Staging for screenshots: ?shot=start|play|end&seed=N -------------
function stageShot(shot) {
  const staging = SHOT_STAGING[shot];
  if (!staging) return;
  resetMatch();
  state.score = { home: staging.scoreHome, away: staging.scoreAway };
  state.clockSeconds = staging.clockSeconds;
  if (shot === 'start') {
    state.screen = 'title';
    ball.place(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2);
  } else if (shot === 'play') {
    state.screen = 'playing';
    // Mid-pass: Budi has just played it to Joko, the ball is travelling,
    // the scoreboard, clock, stamina and momentum are all on screen.
    state.teams.home[4].x = PITCH.x + 300;
    state.teams.home[4].y = PITCH.y + 300;
    state.teams.home[3].x = PITCH.x + 520;
    state.teams.home[3].y = PITCH.y + 220;
    state.teams.home[3].hasBall = false;
    state.teams.home[4].hasBall = false;
    ball.place(PITCH.x + 420, PITCH.y + 260);
    ball.vx = 340;
    ball.vy = -70;
    ball.lastTouchTeam = 'home';
    state.pendingPass = { team: 'home', from: state.teams.home[4], fromName: 'Budi' };
    economy.momentum.home = 78;
    economy.momentum.away = 42;
    economy.cleanPassStreak.home = 5;
    state.teams.home[4].stamina = 64;
    state.controlledPlayer = state.teams.home[4];
    state.stats.passes = 11;
    state.stats.shots = 4;
    state.stats.tackles = 3;
    rain.active = true;
    rain.intensity = 0.8;
    state.raining = true;
    state.wet = true;
    announce('HUJAN TURUN!', 'Lapangan licin — bola meluncur lebih jauh!', '#9ecbff', 2.6);
    state.announcement.age = 0.4;
  } else if (shot === 'end') {
    state.screen = 'fulltime';
    state.stats.passes = 34;
    state.stats.shots = 9;
    state.stats.tackles = 12;
    state.stats.passerCounts = { Budi: 9, Joko: 7, Slamet: 6 };
    state.stats.bestPasser = 'Budi';
    crowdCheer(crowd, 1);
    for (const person of crowd) person.cheering = 1.2;
  }
}

// ---- Test hooks for the automated play-test (used by the screenshot
// script, not by the game itself). ----------------------------------------
window.__kampung = {
  state,
  startMatch,
  goalScored,
  endMatch,
  resetMatch,
  ball,
  economy,
  // Hand the ball to a named player so the play-test can exercise a real
  // keyboard pass and a real keyboard shot from a known setup.
  giveBallToPlayer(name) {
    const carrier = ballCarrier();
    if (carrier) carrier.hasBall = false;
    const player = allPlayers(state.teams).find((p) => p.name === name);
    if (!player) return false;
    player.hasBall = true;
    ball.place(player.x, player.y);
    ball.lastTouchTeam = player.team;
    state.pendingPass = null;
    if (player.team === 'home') state.controlledPlayer = player;
    return true;
  },
};

const shot = shotFromUrl();
if (shot) {
  stageShot(shot);
} else {
  kickoff('away');
}

// Pause the match clock in staged shots so the screenshot is stable.
let lastNow = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  if (!shot) update(dt);
  else if (shot === 'play') updatePlayingStaged(dt);
  render();
  requestAnimationFrame(frame);
}

// In the staged play shot the world keeps moving (rain, crowd, ball) but
// the clock and the score stay frozen for the screenshot.
function updatePlayingStaged(dt) {
  state.time += dt;
  updateCrowd(crowd, dt, true);
  ball.update(dt, true, bumps);
  if (ball.speed() < 30) {
    ball.vx = 340;
    ball.vy = -70;
  }
  if (state.announcement) state.announcement.age = Math.min(state.announcement.age + dt, 0.5);
  input.endFrame();
}

requestAnimationFrame(frame);
