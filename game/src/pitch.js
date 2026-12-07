// pitch.js — drawing the kampung at dusk: an orange-purple sky, house
// silhouettes and a mosque dome on the horizon, drying laundry on a line,
// the warung selling es teh, and the dusty pitch itself with its cracks,
// chalk lines and flip-flop goalposts. Every asset is drawn in code; there
// are no image files.

import { PITCH, GOAL, VIEW } from './config.js';

export function makeSceneDecor(rng) {
  // Cracks and dust patches in the pitch, seeded so the same seed shows
  // the same field.
  const cracks = [];
  for (let i = 0; i < 22; i += 1) {
    const x = PITCH.x + 40 + rng() * (PITCH.width - 80);
    const y = PITCH.y + 40 + rng() * (PITCH.height - 80);
    const points = [{ x, y }];
    let cx = x;
    let cy = y;
    for (let j = 0; j < 4; j += 1) {
      cx += (rng() - 0.5) * 60;
      cy += (rng() - 0.5) * 44;
      points.push({ x: cx, y: cy });
    }
    cracks.push(points);
  }
  const patches = [];
  for (let i = 0; i < 26; i += 1) {
    patches.push({
      x: PITCH.x + 30 + rng() * (PITCH.width - 60),
      y: PITCH.y + 30 + rng() * (PITCH.height - 60),
      rx: 18 + rng() * 52,
      ry: 10 + rng() * 26,
      light: rng() > 0.5,
    });
  }
  // The laundry on the line: shirts, a sarong, a towel.
  const laundry = [];
  const laundryColors = ['#f4f1de', '#e07a5f', '#81b29a', '#f2cc8f', '#3d405b', '#e63946'];
  for (let i = 0; i < 6; i += 1) {
    laundry.push({
      x: 60 + i * 52,
      color: laundryColors[i % laundryColors.length],
      width: 34 + rng() * 10,
      length: 26 + rng() * 22,
      sway: rng() * Math.PI * 2,
    });
  }
  return { cracks, patches, laundry };
}

function drawSky(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, 300);
  sky.addColorStop(0, '#2d1b4e');
  sky.addColorStop(0.45, '#7b2d5e');
  sky.addColorStop(0.75, '#e2603f');
  sky.addColorStop(1, '#f7a54a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, 300);

  // The low sun, half down behind the rooftops.
  const sunY = 235 + Math.sin(time * 0.05) * 2;
  const glow = ctx.createRadialGradient(1020, sunY, 8, 1020, sunY, 130);
  glow.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
  glow.addColorStop(0.4, 'rgba(255, 170, 90, 0.55)');
  glow.addColorStop(1, 'rgba(255, 170, 90, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(860, 80, 320, 200);
  ctx.fillStyle = '#ffd782';
  ctx.beginPath();
  ctx.arc(1020, sunY, 34, 0, Math.PI * 2);
  ctx.fill();

  // Rooftops and a small mosque dome along the horizon.
  ctx.fillStyle = '#241533';
  const roofs = [
    [0, 252, 180, 48], [180, 240, 150, 60], [330, 256, 170, 44],
    [500, 246, 160, 54], [660, 258, 150, 42], [810, 250, 140, 50],
    [950, 256, 180, 44], [1130, 248, 150, 52],
  ];
  for (const [x, y, w, h] of roofs) ctx.fillRect(x, y, w, h);
  ctx.beginPath();
  ctx.arc(415, 240, 26, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(408, 214, 4, 26);
  ctx.fillRect(422, 214, 4, 26);
  ctx.fillStyle = '#ffd782';
  ctx.beginPath();
  ctx.arc(415, 210, 4, 0, Math.PI * 2);
  ctx.fill();
  // A few early lights in the windows.
  ctx.fillStyle = 'rgba(255, 214, 130, 0.85)';
  for (const [x, y] of [[60, 268], [240, 262], [560, 266], [880, 268], [1180, 264]]) {
    ctx.fillRect(x, y, 10, 12);
  }
}

function drawLaundry(ctx, decor, time) {
  // The line runs along the top-left, above the pitch.
  ctx.strokeStyle = '#3a2b22';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(40, 66);
  ctx.lineTo(420, 58);
  ctx.stroke();
  for (const item of decor.laundry) {
    const sway = Math.sin(time * 1.4 + item.sway) * 4;
    ctx.fillStyle = item.color;
    ctx.fillRect(item.x + sway, 60, item.width, item.length);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(item.x + sway, 60, item.width, 5);
  }
}

function drawWarung(ctx, time, raining) {
  // The es teh warung on the right: a wooden stall, striped awning, jars of
  // tea and a hand-painted sign. It sits low enough that its sign clears
  // the column of plastic chairs on the right edge of the pitch.
  const x = 1150;
  const y = 612;
  ctx.fillStyle = '#6b4226';
  ctx.fillRect(x - 58, y, 116, 64);
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(x - 58, y, 116, 10);
  // Striped awning.
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#e63946' : '#f4f1de';
    ctx.fillRect(x - 62 + i * 21, y - 34, 21, 30);
  }
  ctx.fillStyle = '#3a2b22';
  ctx.fillRect(x - 62, y - 36, 124, 5);
  // Jars of es teh.
  ctx.fillStyle = 'rgba(214, 120, 40, 0.85)';
  ctx.fillRect(x - 44, y + 22, 18, 26);
  ctx.fillRect(x - 18, y + 22, 18, 26);
  ctx.fillStyle = 'rgba(255, 220, 150, 0.9)';
  ctx.fillRect(x + 10, y + 22, 18, 26);
  // The sign, wide enough for the whole name at a readable size.
  ctx.fillStyle = '#f4f1de';
  ctx.fillRect(x - 56, y - 62, 112, 22);
  ctx.fillStyle = '#c1121f';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ES TEH MANIS', x, y - 46);
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#3a2b22';
  ctx.fillText('Rp 3.000', x, y + 58);
  if (raining) {
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(x - 62, y - 36, 124, 100);
  }
}

function drawPitchGround(ctx, decor, wet, time) {
  // The dusty earth, darker and glossier when wet.
  const ground = ctx.createLinearGradient(0, PITCH.y, 0, PITCH.y + PITCH.height);
  if (wet) {
    ground.addColorStop(0, '#7a5230');
    ground.addColorStop(1, '#5d3d22');
  } else {
    ground.addColorStop(0, '#b0824f');
    ground.addColorStop(1, '#96683a');
  }
  ctx.fillStyle = ground;
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);

  // Dust patches: lighter dry spots, darker wet ones.
  for (const patch of decor.patches) {
    ctx.fillStyle = patch.light
      ? (wet ? 'rgba(60,38,18,0.25)' : 'rgba(255, 235, 200, 0.14)')
      : (wet ? 'rgba(30,18,8,0.30)' : 'rgba(90, 55, 25, 0.16)');
    ctx.beginPath();
    ctx.ellipse(patch.x, patch.y, patch.rx, patch.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Cracks in the dry earth.
  if (!wet) {
    ctx.strokeStyle = 'rgba(70, 42, 18, 0.5)';
    ctx.lineWidth = 1.5;
    for (const crack of decor.cracks) {
      ctx.beginPath();
      ctx.moveTo(crack[0].x, crack[0].y);
      for (let i = 1; i < crack.length; i += 1) ctx.lineTo(crack[i].x, crack[i].y);
      ctx.stroke();
    }
  }
}

function drawChalkLines(ctx) {
  const { x, y, width, height, lineInset } = PITCH;
  ctx.strokeStyle = 'rgba(245, 240, 230, 0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + lineInset, y + lineInset, width - lineInset * 2, height - lineInset * 2);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(x + width / 2, y + lineInset);
  ctx.lineTo(x + width / 2, y + height - lineInset);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + width / 2, y + height / 2, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(245, 240, 230, 0.85)';
  ctx.beginPath();
  ctx.arc(x + width / 2, y + height / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, hand-drawn and a little wonky.
  ctx.strokeRect(x + lineInset, y + height / 2 - 105, 118, 210);
  ctx.strokeRect(x + width - lineInset - 118, y + height / 2 - 105, 118, 210);
  // Corner arcs.
  for (const [cx, cy, start] of [
    [x + lineInset, y + lineInset, 0],
    [x + width - lineInset, y + lineInset, Math.PI / 2],
    [x + width - lineInset, y + height - lineInset, Math.PI],
    [x + lineInset, y + height - lineInset, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 18, start, start + Math.PI / 2);
    ctx.stroke();
  }
}

// The goals are made of flip-flops (sandal jepit): two posts of stacked
// sandals and a crossbar of rope, with a sagging net behind.
function drawGoal(ctx, side) {
  const isLeft = side === 'left';
  const gx = isLeft ? PITCH.x - GOAL.width : PITCH.x + PITCH.width;
  const cy = PITCH.y + PITCH.height / 2;
  const top = cy - GOAL.height / 2;
  const bottom = cy + GOAL.height / 2;
  const dir = isLeft ? -1 : 1;

  // Sagging net behind the line.
  ctx.strokeStyle = 'rgba(245, 240, 230, 0.5)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 6; i += 1) {
    const yy = top + (GOAL.height / 6) * i;
    ctx.beginPath();
    ctx.moveTo(gx, yy);
    ctx.quadraticCurveTo(gx + dir * 14, yy + 4, gx + dir * 18, yy);
    ctx.stroke();
  }
  for (let i = 0; i <= 4; i += 1) {
    const xx = gx + dir * (18 / 4) * i;
    ctx.beginPath();
    ctx.moveTo(xx, top);
    ctx.lineTo(xx, bottom);
    ctx.stroke();
  }
  // Rope crossbar.
  ctx.strokeStyle = '#d9c9a3';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(gx, top);
  ctx.quadraticCurveTo(gx + dir * 6, top - 4, gx, top);
  ctx.stroke();
  // The posts: stacked flip-flops, blue on the left, green on the right.
  const colors = isLeft ? ['#2a9d8f', '#e76f51'] : ['#4361ee', '#f4d35e'];
  for (const [py, color] of [[top, colors[0]], [bottom, colors[1]]]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(gx, py, 7, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(gx, py, 3, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawKampungScene(ctx, decor, time, wet) {
  // The ground beyond the pitch: packed earth the whole kampung stands on.
  ctx.fillStyle = wet ? '#6b4a2c' : '#8a6136';
  ctx.fillRect(0, 300, VIEW.width, VIEW.height - 300);
  drawSky(ctx, time);
  drawLaundry(ctx, decor, time);
  drawPitchGround(ctx, decor, wet, time);
  drawChalkLines(ctx);
  drawGoal(ctx, 'left');
  drawGoal(ctx, 'right');
  // The warung is drawn last: it stands at the pitch's right edge, and its
  // sign must never be painted over by the pitch ground.
  drawWarung(ctx, time, wet);
}

export function drawRain(ctx, rain) {
  if (rain.intensity <= 0) return;
  ctx.strokeStyle = `rgba(200, 220, 255, ${0.45 * rain.intensity})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const drop of rain.drops) {
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x - 4, drop.y + drop.length);
  }
  ctx.stroke();
  // Puddles glinting in the dusk light.
  for (const puddle of rain.puddles) {
    ctx.fillStyle = `rgba(190, 205, 235, ${0.25 + 0.12 * Math.sin(puddle.shimmer)})`;
    ctx.beginPath();
    ctx.ellipse(puddle.x, puddle.y, puddle.rx, puddle.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // The sky goes grey while it pours.
  ctx.fillStyle = `rgba(40, 45, 70, ${0.18 * rain.intensity})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

export function drawBall(ctx, ball) {
  // The comet trail first, so the ball reads at speed.
  for (let i = 0; i < ball.trail.length; i += 1) {
    const point = ball.trail[i];
    const alpha = (i / ball.trail.length) * 0.35;
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 9 * (i / ball.trail.length) + 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shadow on the dust, shrinking as the ball hops.
  const shadowScale = 1 - Math.min(0.6, ball.hop / 120);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 6, 9 * shadowScale, 3.5 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball itself: a patched kampung ball, white with dark patches.
  const by = ball.y - ball.hop;
  ctx.fillStyle = '#f5f0e6';
  ctx.beginPath();
  ctx.arc(ball.x, by, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath();
  ctx.arc(ball.x, by, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b2b2b';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(ball.x, by, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ball.x - 7, by - 4);
  ctx.lineTo(ball.x - 3, by - 1);
  ctx.moveTo(ball.x + 6, by + 5);
  ctx.lineTo(ball.x + 3, by + 1);
  ctx.stroke();
}

export function drawPlayer(ctx, player, team, isControlled, time) {
  const shirt = team.shirt;
  const shorts = team.shorts;
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 12, 13, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // The controlled player gets a bright ring so the eye finds him at once.
  if (isControlled) {
    ctx.strokeStyle = '#ffd60a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 21 + Math.sin(time * 4) * 2, 0, Math.PI * 2);
    ctx.stroke();
    // A little arrow above his head pointing the way he faces.
    ctx.fillStyle = '#ffd60a';
    ctx.beginPath();
    ctx.moveTo(player.x + Math.cos(player.facing) * 26, player.y + Math.sin(player.facing) * 26 - 12);
    ctx.lineTo(player.x + Math.cos(player.facing + 2.6) * 16, player.y + Math.sin(player.facing + 2.6) * 16 - 12);
    ctx.lineTo(player.x + Math.cos(player.facing - 2.6) * 16, player.y + Math.sin(player.facing - 2.6) * 16 - 12);
    ctx.closePath();
    ctx.fill();
  }
  // Legs (shorts) and body (shirt), drawn top-down as a little figure.
  ctx.fillStyle = shorts;
  ctx.fillRect(player.x - 7, player.y + 4, 14, 9);
  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.arc(player.x, player.y, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.shirtDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(player.x, player.y, 12, 0, Math.PI * 2);
  ctx.stroke();
  // Head.
  ctx.fillStyle = playerSkin(player);
  ctx.beginPath();
  ctx.arc(player.x, player.y - 2, 7, 0, Math.PI * 2);
  ctx.fill();
  // Number on the shirt.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + 1);
  // Name under the controlled player, and under anyone with the ball.
  if (isControlled || player.hasBall) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 3;
    ctx.strokeText(player.name, player.x, player.y + 26);
    ctx.fillText(player.name, player.x, player.y + 26);
  }
  // A tired player huffs: little puffs above his head.
  if (player.stamina < 30) {
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    const puff = Math.sin(time * 5 + player.id) * 2;
    ctx.beginPath();
    ctx.arc(player.x + 10, player.y - 16 + puff, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function playerSkin(player) {
  const skins = ['#8d5524', '#a0662c', '#6f4423', '#c68642'];
  return skins[player.id % skins.length];
}

export function drawCrowdMember(ctx, person, time) {
  // Plastic chair.
  ctx.fillStyle = person.chair;
  ctx.fillRect(person.x - 9, person.y + 2, 18, 12);
  ctx.fillRect(person.x - 9, person.y - 8, 18, 10);
  // Body and head, bobbing or jumping with the cheer.
  const bob = person.cheering > 0 ? person.jump : Math.sin(time * 2 + person.phase) * 1.5;
  ctx.fillStyle = person.shirt;
  ctx.beginPath();
  ctx.arc(person.x, person.y - 8 + bob, person.isKid ? 8 : 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = person.skin;
  ctx.beginPath();
  ctx.arc(person.x, person.y - 18 + bob, 6, 0, Math.PI * 2);
  ctx.fill();
  // Arms up when cheering.
  if (person.cheering > 0) {
    ctx.strokeStyle = person.skin;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(person.x - 6, person.y - 10 + bob);
    ctx.lineTo(person.x - 14, person.y - 24 + bob);
    ctx.moveTo(person.x + 6, person.y - 10 + bob);
    ctx.lineTo(person.x + 14, person.y - 24 + bob);
    ctx.stroke();
  }
}

export function drawKid(ctx, kid, time) {
  const bounce = Math.sin(time * 6 + kid.phase) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(kid.x, kid.y + 10, 10, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = kid.shirt;
  ctx.beginPath();
  ctx.arc(kid.x, kid.y + bounce, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = kid.skin;
  ctx.beginPath();
  ctx.arc(kid.x, kid.y - 10 + bounce, 5.5, 0, Math.PI * 2);
  ctx.fill();
  if (kid.chasing) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BOLA! BOLA!', kid.x, kid.y - 24);
  }
}
