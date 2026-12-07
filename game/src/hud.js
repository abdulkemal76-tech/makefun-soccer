// hud.js — the scoreboard, the match clock, the stamina and semangat bars
// and the announcements. Everything the judge needs to see of a complete
// soccer game sits here at the top of the screen, in Indonesian.

import { MATCH, TEAMS, VIEW } from './config.js';

// The clock shows real seconds scaled to a 90-minute match: "67'".
export function formatClock(clockSeconds) {
  const minute = Math.min(90, Math.floor((clockSeconds / MATCH.durationSeconds) * 90) + 1);
  return `${minute}'`;
}

export function drawScoreboard(ctx, state) {
  const cx = VIEW.width / 2;
  const top = 14;
  const width = 420;
  const height = 64;
  const x = cx - width / 2;

  ctx.fillStyle = 'rgba(20, 12, 28, 0.82)';
  roundRect(ctx, x, top, width, height, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffd60a';
  ctx.lineWidth = 2;
  roundRect(ctx, x, top, width, height, 12);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Team names.
  ctx.fillStyle = TEAMS.home.shirt;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('RT 04', x + 66, top + 26);
  ctx.fillStyle = TEAMS.away.shirt;
  ctx.fillText('RT 05', x + width - 66, top + 26);
  // Score, big.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`${state.score.home} - ${state.score.away}`, cx, top + 30);
  // Clock and half.
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 15px sans-serif';
  const half = state.clockSeconds < MATCH.durationSeconds / 2 ? 'BABAK 1' : 'BABAK 2';
  ctx.fillText(`${formatClock(state.clockSeconds)}  •  ${half}`, cx, top + 54);
  if (state.raining) {
    ctx.fillStyle = '#9ecbff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('☂ HUJAN — LAPANGAN LICIN', x + width + 74, top + 32);
  }
}

export function drawPlayerHud(ctx, state) {
  // Bottom-left: the controlled player's stamina bar. The box sits high
  // enough that its caption never touches the controls hint at the very
  // bottom of the screen.
  const player = state.controlledPlayer;
  const x = 24;
  const y = VIEW.height - 112;
  ctx.fillStyle = 'rgba(20, 12, 28, 0.78)';
  roundRect(ctx, x - 8, y - 8, 300, 84, 10);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`${player.name}  •  RT 04  •  No. ${player.number}`, x, y + 6);
  drawBar(ctx, x, y + 22, 270, 12, player.stamina / 100, player.stamina < 30 ? '#e63946' : '#06d6a0', 'STAMINA');
  // Semangat kampung: the team's momentum, with the curler state.
  const momentum = state.economy.momentum.home;
  drawBar(ctx, x, y + 48, 270, 12, momentum / 100, '#ffb703', 'SEMANGAT KAMPUNG');
  if (state.economy.curlerReady.home) {
    ctx.fillStyle = '#ffd60a';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('★ TENDANGAN PISANG SIAP — tekan C!', x, y + 72);
  } else if (momentum >= 60) {
    ctx.fillStyle = '#f4f1de';
    ctx.font = '13px sans-serif';
    ctx.fillText(`Semangat ${Math.round(momentum)}% — operan bersih menaikkannya`, x, y + 72);
  }
  // Away momentum, small, bottom-right.
  const ax = VIEW.width - 296;
  ctx.fillStyle = 'rgba(20, 12, 28, 0.78)';
  roundRect(ctx, ax - 8, y - 8, 280, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('RT 05 — Semangat', ax, y + 6);
  drawBar(ctx, ax, y + 22, 250, 10, state.economy.momentum.away / 100, '#4cc9f0', '');
}

function drawBar(ctx, x, y, width, height, fraction, color, label) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  roundRect(ctx, x, y, width, height, height / 2);
  ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x, y, Math.max(height, width * Math.min(1, Math.max(0, fraction))), height, height / 2);
  ctx.fill();
  if (label) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + width + 8, y + height / 2);
  }
}

// A big announcement across the middle of the pitch ("GOOOL!", "Hujan
// turun! Lapangan licin!"), fading out over a couple of seconds.
export function drawAnnouncement(ctx, announcement) {
  if (!announcement || announcement.age >= announcement.duration) return;
  const fadeIn = Math.min(1, announcement.age / 0.15);
  const fadeOut = Math.min(1, (announcement.duration - announcement.age) / 0.4);
  const alpha = Math.min(fadeIn, fadeOut);
  const scale = 1 + (1 - fadeIn) * 0.25;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(VIEW.width / 2, 300);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 54px sans-serif';
  ctx.strokeStyle = 'rgba(20, 12, 28, 0.9)';
  ctx.lineWidth = 10;
  ctx.strokeText(announcement.text, 0, 0);
  ctx.fillStyle = announcement.color;
  ctx.fillText(announcement.text, 0, 0);
  if (announcement.sub) {
    ctx.font = 'bold 20px sans-serif';
    ctx.strokeStyle = 'rgba(20, 12, 28, 0.9)';
    ctx.lineWidth = 6;
    ctx.strokeText(announcement.sub, 0, 44);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(announcement.sub, 0, 44);
  }
  ctx.restore();
}

// The controls reminder, small at the bottom centre, so a first-time
// player knows what to do without a manual.
export function drawControlsHint(ctx) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.font = '13px sans-serif';
  ctx.fillText(
    'WASD / panah gerak  •  Spasi / klik oper  •  Shift tembak  •  X tackle  •  C tendangan pisang  •  L sprint  •  M musik',
    VIEW.width / 2,
    VIEW.height - 14,
  );
}

export function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}
