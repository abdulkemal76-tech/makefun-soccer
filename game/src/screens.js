// screens.js — the title screen and the full-time screen, both drawn over
// the kampung field at dusk. The title explains the match and the controls;
// the full-time screen shows the final score, who won, and the kampung's
// verdict, with a button to play again.

import { VIEW } from './config.js';
import { formatClock } from './hud.js';

function dimBackground(ctx, alpha = 0.55) {
  ctx.fillStyle = `rgba(18, 10, 30, ${alpha})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function bigTitle(ctx, text, y, size, color) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${size}px sans-serif`;
  ctx.strokeStyle = 'rgba(18, 10, 30, 0.9)';
  ctx.lineWidth = 10;
  ctx.strokeText(text, VIEW.width / 2, y);
  ctx.fillStyle = color;
  ctx.fillText(text, VIEW.width / 2, y);
}

function menuButton(ctx, label, y, highlighted) {
  const width = 340;
  const height = 52;
  const x = VIEW.width / 2 - width / 2;
  ctx.fillStyle = highlighted ? '#ffd60a' : 'rgba(244, 241, 222, 0.92)';
  ctx.strokeStyle = '#241533';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = highlighted ? '#241533' : '#241533';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, VIEW.width / 2, y + height / 2 + 1);
  return { x, y, width, height };
}

export function drawTitleScreen(ctx, state, time) {
  dimBackground(ctx, 0.45);
  // The kampung banner.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('— TURNAMEN 17 AGUSTUSAN —', VIEW.width / 2, 104);
  bigTitle(ctx, 'FINAL RT 04', 168, 62, '#ffffff');
  bigTitle(ctx, 'TURNAMEN KAMPUNG', 232, 52, '#ffb703');
  ctx.fillStyle = '#f4f1de';
  ctx.font = '20px sans-serif';
  ctx.fillText('RT 04 melawan RT 05 di lapangan tanah berdebu,', VIEW.width / 2, 282);
  ctx.fillText('gawang dari sandal jepit, dan satu kampung menonton.', VIEW.width / 2, 308);

  // The two teams facing off.
  drawTeamCard(ctx, 'RT 04', '#e8412f', 'Budi, Slamet, Joko, Agus, Rudi', VIEW.width / 2 - 250, 362);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('VS', VIEW.width / 2, 366);
  drawTeamCard(ctx, 'RT 05', '#1e6fd9', 'Tono, Bambang, Dedi, Wawan, Yusuf', VIEW.width / 2 + 250, 362);

  // The depth system, explained in one line so the player knows the bet.
  ctx.fillStyle = '#ffe8a3';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('Operan bersih membangun SEMANGAT KAMPUNG — semangat penuh membuka TENDANGAN PISANG.', VIEW.width / 2, 436);
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '16px sans-serif';
  ctx.fillText('Awas: hujan turun di tengah pertandingan dan lapangan jadi licin!', VIEW.width / 2, 462);

  menuButton(ctx, '▶  MULAI PERTANDINGAN', 496, true);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.font = '15px sans-serif';
  ctx.fillText('WASD / panah gerak  •  Spasi oper  •  Shift tembak  •  X tackle  •  C tendangan pisang  •  L sprint', VIEW.width / 2, 580);
  ctx.fillText('Kamu bermain sebagai Budi, No. 10 RT 04 — klik bola atau tekan Enter untuk mulai.', VIEW.width / 2, 606);
  const bounce = Math.sin(time * 2) * 4;
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('Tekan ENTER atau klik untuk mulai', VIEW.width / 2, 648 + bounce);
}

function drawTeamCard(ctx, name, color, players, cx, y) {
  ctx.fillStyle = 'rgba(20, 12, 28, 0.8)';
  ctx.beginPath();
  ctx.roundRect(cx - 170, y - 34, 340, 68, 12);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(cx - 170, y - 34, 340, 68, 12);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(name, cx, y - 8);
  ctx.fillStyle = '#f4f1de';
  ctx.font = '14px sans-serif';
  ctx.fillText(players, cx, y + 18);
}

export function drawFullTimeScreen(ctx, state) {
  dimBackground(ctx, 0.62);
  const home = state.score.home;
  const away = state.score.away;
  const won = home > away;
  const drawn = home === away;
  bigTitle(ctx, 'PELUIT PANJANG!', 120, 54, '#ffd60a');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText(`RT 04  ${home} — ${away}  RT 05`, VIEW.width / 2, 210);
  const verdict = won
    ? 'RT 04 JUARA KAMPUNG! Piala bergilir pulang ke RT 04!'
    : drawn
      ? 'SERI! Penonton pulang sambil berdebat siapa yang seharusnya menang.'
      : 'RT 05 yang menang — RT 04 harus latihan lagi di lapangan tanah.';
  ctx.fillStyle = won ? '#ffd60a' : '#f4f1de';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(verdict, VIEW.width / 2, 286);
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '17px sans-serif';
  ctx.fillText(
    `Pertandingan ${formatClock(state.clockSeconds)} menit • ${state.stats.passes} operan • ${state.stats.shots} tembakan • ${state.stats.tackles} tackle`,
    VIEW.width / 2,
    330,
  );
  const best = state.stats.bestPasser;
  if (best) {
    ctx.fillStyle = '#ffe8a3';
    ctx.font = '16px sans-serif';
    ctx.fillText(`Pemain terbaik kampung: ${best} — operannya paling bersih sore ini.`, VIEW.width / 2, 362);
  }
  ctx.fillStyle = '#f4f1de';
  ctx.font = '16px sans-serif';
  ctx.fillText('Warung es teh laris manis. Anak-anak masih mengejar bola yang terakhir.', VIEW.width / 2, 400);
  menuButton(ctx, '↻  MAIN LAGI', 460, true);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.font = '15px sans-serif';
  ctx.fillText('Tekan ENTER atau klik untuk main lagi', VIEW.width / 2, 552);
}

export function drawGoalFlash(ctx, state) {
  // A quick full-screen flash of joy right after a goal.
  if (state.goalFlash <= 0) return;
  ctx.fillStyle = `rgba(255, 214, 10, ${state.goalFlash * 0.18})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}
