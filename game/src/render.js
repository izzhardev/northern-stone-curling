import { W, H, TEAM, TEAM_COLOR, TEAM_LABEL, SHEET, STONE_R, ENDS_TO_PLAY, COLORS, PHYS } from './config.js';

export function render(ctx, game) {
  ctx.clearRect(0, 0, W, H);
  drawBackground(ctx);
  drawSheet(ctx);
  drawHouse(ctx);
  drawLines(ctx);
  drawHack(ctx);
  drawTrails(ctx, game);
  drawStones(ctx, game);
  drawAimGuide(ctx, game);
  drawScoreboard(ctx, game);
  drawHud(ctx, game);
  drawOverlay(ctx, game);
}

function drawBackground(ctx) {
  ctx.fillStyle = '#1f2d3a';
  ctx.fillRect(0, 0, W, H);
  // subtle side panels
  ctx.fillStyle = '#243445';
  ctx.fillRect(0, 0, W, 86);
  ctx.fillRect(0, 634, W, 86);
}

function drawSheet(ctx) {
  // outer border
  roundRect(ctx, SHEET.left - 18, SHEET.top - 18, (SHEET.right - SHEET.left) + 36, (SHEET.bottom - SHEET.top) + 36, 18);
  ctx.fillStyle = '#eef5fb';
  ctx.fill();
  // ice
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 10);
  ctx.fillStyle = COLORS.ice;
  ctx.fill();
  ctx.strokeStyle = '#b8ccda';
  ctx.lineWidth = 2;
  ctx.stroke();

  // pebble texture
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let y = SHEET.top + 14; y < SHEET.bottom; y += 22) {
    for (let x = SHEET.left + 14; x < SHEET.right; x += 22) {
      ctx.fillRect(x + ((y % 44) === 0 ? 6 : 0), y, 2, 2);
    }
  }
}

function drawHouse(ctx) {
  const x = SHEET.houseX;
  const y = SHEET.houseY;
  const rings = [
    { r: SHEET.r12, color: '#4b86d8' },
    { r: SHEET.r8, color: '#f3f6fa' },
    { r: SHEET.r4, color: '#d85a52' },
    { r: SHEET.rButton, color: '#f3f6fa' },
  ];
  for (const ring of rings) {
    ctx.beginPath();
    ctx.arc(x, y, ring.r, 0, Math.PI * 2);
    ctx.fillStyle = ring.color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,55,70,0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawLines(ctx) {
  ctx.strokeStyle = COLORS.lineRed;
  ctx.lineWidth = 2;
  // tee line (vertical through house)
  line(ctx, SHEET.teeLineX, SHEET.top, SHEET.teeLineX, SHEET.bottom);
  ctx.strokeStyle = COLORS.lineBlue;
  line(ctx, SHEET.hogLineX, SHEET.top, SHEET.hogLineX, SHEET.bottom);
  // back line
  ctx.strokeStyle = '#8a9aa8';
  line(ctx, SHEET.backLineX, SHEET.top, SHEET.backLineX, SHEET.bottom);
  // center line
  ctx.strokeStyle = 'rgba(70,90,110,0.35)';
  line(ctx, SHEET.left, SHEET.houseY, SHEET.right, SHEET.houseY);

  // labels
  ctx.fillStyle = 'rgba(50,70,90,0.6)';
  ctx.font = '12px Trebuchet MS, sans-serif';
  ctx.fillText('HOG', SHEET.hogLineX - 14, SHEET.top - 5);
  ctx.fillText('BACK', SHEET.backLineX - 16, SHEET.top - 5);
  ctx.fillText('HOME', SHEET.houseX - 18, SHEET.top - 5);
}

function drawHack(ctx) {
  const x = SHEET.hackX;
  const y = SHEET.houseY;
  ctx.fillStyle = '#556575';
  ctx.fillRect(x - 10, y - 16, 10, 32);
  ctx.fillStyle = '#3f4d5a';
  ctx.fillRect(x - 12, y - 2, 14, 4);
}

function drawTrails(ctx, game) {
  // brush/swept trail first
  for (const s of game.stones) {
    if (s.sweptTrail && s.sweptTrail.length > 1) {
      ctx.beginPath();
      ctx.moveTo(s.sweptTrail[0].x, s.sweptTrail[0].y);
      for (let i = 1; i < s.sweptTrail.length; i++) ctx.lineTo(s.sweptTrail[i].x, s.sweptTrail[i].y);
      ctx.strokeStyle = 'rgba(120, 170, 210, 0.55)';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
      // broom marks
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  // stone paths
  for (const s of game.stones) {
    if (!s.trail || s.trail.length < 2) continue;
    ctx.beginPath();
    ctx.moveTo(s.trail[0].x, s.trail[0].y);
    for (let i = 1; i < s.trail.length; i++) ctx.lineTo(s.trail[i].x, s.trail[i].y);
    ctx.strokeStyle = s.team === TEAM.RED ? 'rgba(216,74,58,0.22)' : 'rgba(190,160,40,0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawStones(ctx, game) {
  for (const s of game.stones) {
    if (!s.inPlay) continue;
    drawStone(ctx, s.x, s.y, s.team, s === game.activeStone);
  }
}

function drawStone(ctx, x, y, team, active) {
  const c = TEAM_COLOR[team];
  // shadow
  ctx.beginPath();
  ctx.ellipse(x + 3, y + 4, STONE_R + 1, STONE_R - 2, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20,30,40,0.18)';
  ctx.fill();
  // granite body
  ctx.beginPath();
  ctx.arc(x, y, STONE_R, 0, Math.PI * 2);
  ctx.fillStyle = '#8a939b';
  ctx.fill();
  ctx.strokeStyle = '#5f6a73';
  ctx.lineWidth = 2;
  ctx.stroke();
  // handle band
  ctx.beginPath();
  ctx.arc(x, y, STONE_R - 5, 0, Math.PI * 2);
  ctx.fillStyle = c.base;
  ctx.fill();
  ctx.strokeStyle = c.dark;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // handle
  ctx.strokeStyle = c.dark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 7, y);
  ctx.lineTo(x + 7, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 6, Math.PI, 0);
  ctx.stroke();
  // highlight
  ctx.beginPath();
  ctx.arc(x - 5, y - 5, 4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fill();

  if (active) {
    ctx.beginPath();
    ctx.arc(x, y, STONE_R + 4, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(127,211,255,0.9)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawAimGuide(ctx, game) {
  if (!(game.phase === 'aim' || game.phase === 'power')) return;
  const fromX = SHEET.hackX;
  const fromY = SHEET.houseY;
  const len = 320;
  const angle = game.aimAngle;
  const toX = fromX + Math.cos(angle) * len;
  const toY = fromY + Math.sin(angle) * len;

  // aim line
  ctx.save();
  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = game.nextTeam === TEAM.RED ? 'rgba(216,74,58,0.8)' : 'rgba(231,200,74,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  ctx.stroke();
  ctx.restore();

  // ghost stone at hack
  drawStone(ctx, fromX, fromY, game.nextTeam, true);

  // spin indicator
  ctx.fillStyle = COLORS.uiText;
  ctx.font = '14px Trebuchet MS, sans-serif';
  const spinText = game.aimSpin === 1 ? 'Curl: down (S/↓)' : 'Curl: up (W/↑)';
  ctx.fillText(spinText, SHEET.left, SHEET.bottom + 34);

  // power bar when charging
  if (game.phase === 'power') {
    const bx = 430, by = 660, bw = 420, bh = 24;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(ctx, bx, by, bw, bh, 6); ctx.fill();
    const ratio = (game.power - PHYS.minPower) / (PHYS.maxPower - PHYS.minPower);
    const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    grad.addColorStop(0, '#5bc67a');
    grad.addColorStop(0.6, '#f2c94c');
    grad.addColorStop(1, '#eb5757');
    ctx.fillStyle = grad;
    roundRect(ctx, bx + 2, by + 2, (bw - 4) * ratio, bh - 4, 5); ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    roundRect(ctx, bx, by, bw, bh, 6); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px Trebuchet MS, sans-serif';
    ctx.fillText('POWER', bx + bw / 2 - 24, by - 6);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '14px Trebuchet MS, sans-serif';
    ctx.fillText('Hold Space or mouse button to charge power, release to throw', 390, 676);
  }
}

function drawScoreboard(ctx, game) {
  const x = 90, y = 10, w = 1100, h = 72;
  ctx.fillStyle = COLORS.uiBg;
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.stroke();

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px Trebuchet MS, sans-serif';
  ctx.fillText('NORTHERN STONE CURLING', x + 18, y + 28);
  ctx.font = '12px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#b9d6ea';
  ctx.fillText('A top-down curling match', x + 18, y + 48);

  // end columns
  const tableX = 320;
  const colW = 52;
  ctx.font = '12px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#b9d6ea';
  for (let i = 0; i < ENDS_TO_PLAY; i++) {
    ctx.fillText(String(i + 1), tableX + i * colW + 18, y + 18);
  }
  ctx.fillText('TOT', tableX + ENDS_TO_PLAY * colW + 12, y + 18);

  // red row
  drawTeamRow(ctx, game, TEAM.RED, tableX, y + 36, colW);
  // yellow row
  drawTeamRow(ctx, game, TEAM.YELLOW, tableX, y + 58, colW);

  // hammer indicator
  const hammerX = tableX + ENDS_TO_PLAY * colW + 72;
  ctx.fillStyle = '#b9d6ea';
  ctx.font = '12px Trebuchet MS, sans-serif';
  ctx.fillText('HAMMER', hammerX, y + 18);
  ctx.fillStyle = TEAM_COLOR[game.hammer].base;
  ctx.beginPath();
  ctx.arc(hammerX + 26, y + 42, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.font = 'bold 10px Trebuchet MS, sans-serif';
  ctx.fillText('H', hammerX + 22, y + 46);

  // end status
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px Trebuchet MS, sans-serif';
  ctx.fillText(game.status, 1030, y + 48);
}

function drawTeamRow(ctx, game, team, tableX, y, colW) {
  const nameX = 280;
  ctx.fillStyle = TEAM_COLOR[team].base;
  ctx.beginPath(); ctx.arc(nameX, y - 4, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px Trebuchet MS, sans-serif';
  ctx.fillText(TEAM_LABEL[team], nameX + 14, y);
  for (let i = 0; i < ENDS_TO_PLAY; i++) {
    const v = game.scores[team][i];
    ctx.fillStyle = v === null ? 'rgba(255,255,255,0.25)' : '#fff';
    ctx.fillText(v === null ? '-' : String(v), tableX + i * colW + 18, y);
  }
  ctx.fillStyle = '#7fd3ff';
  ctx.font = 'bold 14px Trebuchet MS, sans-serif';
  ctx.fillText(String(game.totals[team]), tableX + ENDS_TO_PLAY * colW + 16, y);
}

function drawHud(ctx, game) {
  // bottom message bar
  ctx.fillStyle = 'rgba(20,31,43,0.78)';
  roundRect(ctx, 90, 632, 1100, 28, 8); ctx.fill();
  ctx.fillStyle = '#eef4fb';
  ctx.font = '14px Trebuchet MS, sans-serif';
  ctx.fillText(game.message, 104, 651);

  // stones remaining
  const redThrown = game.stones.filter(s => s.team === TEAM.RED && s.thrown).length;
  const yellowThrown = game.stones.filter(s => s.team === TEAM.YELLOW && s.thrown).length;
  const redLeft = 4 - redThrown;
  const yellowLeft = 4 - yellowThrown;
  ctx.fillStyle = '#d9e8f5';
  ctx.font = '13px Trebuchet MS, sans-serif';
  ctx.fillText(`Stones left: Red ${redLeft} / Yellow ${yellowLeft}`, 930, 651);
}

function drawOverlay(ctx, game) {
  if (game.phase === 'title') {
    drawCenterCard(ctx, 'NORTHERN STONE CURLING',
      'Slide stones into the house. Closest stones score after each end.',
      ['Mouse/A-D: aim', 'Hold Space or mouse: power', 'Release: throw', 'Hold while sliding: sweep (brush)'],
      'Press Space or click to start');
  } else if (game.phase === 'endScore') {
    const s = game.lastEndScore;
    const line = s.scorer ? `${TEAM_LABEL[s.scorer]} scored ${Math.max(s.red, s.yellow)} point(s)` : 'Blank end - no points';
    drawCenterCard(ctx, `End ${game.end} complete`, line,
      [`Red: ${game.totals.red}   Yellow: ${game.totals.yellow}`, `Hammer next: ${TEAM_LABEL[game.hammer]}`],
      'Press Space or click to continue');
  } else if (game.phase === 'gameOver') {
    const line = game.winner ? `${TEAM_LABEL[game.winner]} wins the match!` : 'The match ends in a tie.';
    drawCenterCard(ctx, 'Final Score', line,
      [`Red ${game.totals.red}  -  Yellow ${game.totals.yellow}`, 'Thanks for playing Northern Stone Curling'],
      'Press Space or click to play again');
  }
}

function drawCenterCard(ctx, title, subtitle, lines, prompt) {
  ctx.fillStyle = 'rgba(12, 20, 28, 0.45)';
  ctx.fillRect(0, 0, W, H);
  const cw = 620, ch = 260;
  const cx = (W - cw) / 2, cy = (H - ch) / 2;
  ctx.fillStyle = 'rgba(18, 30, 42, 0.94)';
  roundRect(ctx, cx, cy, cw, ch, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(127,211,255,0.5)';
  ctx.lineWidth = 2;
  roundRect(ctx, cx, cy, cw, ch, 14); ctx.stroke();
  ctx.fillStyle = '#7fd3ff';
  ctx.font = 'bold 30px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, W / 2, cy + 52);
  ctx.fillStyle = '#eef4fb';
  ctx.font = '16px Trebuchet MS, sans-serif';
  ctx.fillText(subtitle, W / 2, cy + 86);
  ctx.font = '15px Trebuchet MS, sans-serif';
  let ly = cy + 126;
  for (const l of lines) { ctx.fillText(l, W / 2, ly); ly += 26; }
  ctx.fillStyle = '#f6e58d';
  ctx.font = 'bold 15px Trebuchet MS, sans-serif';
  ctx.fillText(prompt, W / 2, cy + ch - 28);
  ctx.textAlign = 'start';
}

function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
