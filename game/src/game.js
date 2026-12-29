import { TEAM, STONES_PER_TEAM, ENDS_TO_PLAY, SHEET, STONE_R, PHYS } from './config.js';

export function createGame() {
  return resetGame();
}

export function resetGame() {
  const redTotal = 0;
  const yellowTotal = 0;
  const hammer = TEAM.RED; // red has hammer first for simplicity
  const game = {
    phase: 'title', // title | aim | power | sliding | between | endScore | gameOver
    end: 1,
    hammer,
    nextTeam: other(hammer), // team without hammer throws first
    turnInEnd: 0, // 0..(STONES_PER_TEAM*2-1)
    stones: [],
    activeStone: null,
    scores: { red: Array(ENDS_TO_PLAY).fill(null), yellow: Array(ENDS_TO_PLAY).fill(null) },
    totals: { red: redTotal, yellow: yellowTotal },
    aimAngle: 0,
    aimSpin: 1, // 1 = curl down, -1 = curl up (visual)
    power: 0,
    powerDir: 1,
    message: 'Press Space or click to start',
    status: 'Northern Stone Curling',
    lastEndScore: { red: 0, yellow: 0, scorer: null },
    inputLock: 0,
    aiPlan: null,
    sweepThisShot: 0,
    winner: null,
  };
  return game;
}

function other(team) { return team === TEAM.RED ? TEAM.YELLOW : TEAM.RED; }

export function startMatch(game) {
  game.phase = 'aim';
  game.end = 1;
  game.hammer = TEAM.RED;
  game.nextTeam = other(game.hammer);
  game.turnInEnd = 0;
  game.stones = [];
  game.activeStone = null;
  game.scores = { red: Array(ENDS_TO_PLAY).fill(null), yellow: Array(ENDS_TO_PLAY).fill(null) };
  game.totals = { red: 0, yellow: 0 };
  game.aimAngle = 0;
  game.aimSpin = 1;
  game.power = 0;
  game.powerDir = 1;
  game.message = 'Red to throw. Aim with mouse/A-D, hold Space to set power.';
  game.status = 'End 1 of ' + ENDS_TO_PLAY;
  game.lastEndScore = { red: 0, yellow: 0, scorer: null };
  game.inputLock = 0.2;
  game.aiPlan = null;
  game.sweepThisShot = 0;
  game.winner = null;
}

export function beginEnd(game) {
  game.stones = [];
  game.activeStone = null;
  game.turnInEnd = 0;
  game.nextTeam = other(game.hammer);
  game.phase = 'aim';
  game.aimAngle = 0;
  game.power = 0;
  game.powerDir = 1;
  game.message = 'End ' + game.end + ': ' + teamName(game.nextTeam) + ' to throw. Aim, then hold Space for power.';
  game.inputLock = 0.2;
  game.aiPlan = null;
}

function teamName(team) { return team === TEAM.RED ? 'Red' : 'Yellow'; }

function makeStone(team) {
  return {
    x: SHEET.hackX,
    y: SHEET.houseY + (team === TEAM.RED ? 0 : 0),
    vx: 0,
    vy: 0,
    team,
    inPlay: true,
    moving: false,
    spin: 1,
    trail: [],
    sweptTrail: [],
  };
}

export function currentShotNumber(game) {
  // how many stones this team has thrown in end
  let count = 0;
  for (let i = 0; i < game.turnInEnd; i++) {
    // turns alternate starting with nextTeam at beginEnd
    const t = (i % 2 === 0) ? other(game.hammer) : game.hammer;
    if (t === game.nextTeam) count++;
  }
  return count;
}

export function stonesThrownByTeam(game, team) {
  let n = 0;
  for (const s of game.stones) if (s.team === team && s.thrown) n++;
  return n;
}

export function canThrow(game) {
  return (game.phase === 'aim' || game.phase === 'power') && !game.activeStone && game.turnInEnd < STONES_PER_TEAM * 2;
}

export function startPower(game) {
  if (game.phase !== 'aim' || !canThrow(game)) return;
  game.phase = 'power';
  game.power = PHYS.minPower;
  game.powerDir = 1;
  game.message = teamName(game.nextTeam) + ' charging power... release to throw.';
}

export function releaseThrow(game) {
  if (game.phase !== 'power' || !canThrow(game)) return;
  const stone = makeStone(game.nextTeam);
  stone.thrown = true;
  stone.moving = true;
  stone.spin = game.aimSpin;
  const angle = game.aimAngle;
  const speed = game.power;
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.x = SHEET.hackX;
  stone.y = SHEET.houseY;
  stone.trail = [{ x: stone.x, y: stone.y }];
  stone.sweptTrail = [];
  game.stones.push(stone);
  game.activeStone = stone;
  game.phase = 'sliding';
  game.sweepThisShot = 0;
  game.message = teamName(game.nextTeam) + ' stone sliding. Hold Space/mouse to sweep.';
}

export function toggleSpin(game) {
  if (game.phase === 'aim' || game.phase === 'power') game.aimSpin *= -1;
}

export function update(game, input, audio, dt) {
  if (game.inputLock > 0) game.inputLock -= dt;

  if (input.restartRequested) {
    input.restartRequested = false;
    startMatch(game);
    return;
  }
  if (input.demoRequested) {
    const n = input.demoRequested;
    input.demoRequested = null;
    loadDemo(game, n);
    return;
  }

  if (game.phase === 'title') {
    if (game.inputLock <= 0 && (input.spaceDown || input.pointerDown)) {
      input.pointerDown = false;
      audio.unlock();
      startMatch(game);
    }
    return;
  }

  if (game.phase === 'endScore') {
    if (game.inputLock <= 0 && (input.spaceDown || input.pointerDown)) {
      input.pointerDown = false;
      advanceAfterEnd(game);
    }
    return;
  }

  if (game.phase === 'gameOver') {
    if (game.inputLock <= 0 && (input.spaceDown || input.pointerDown)) {
      input.pointerDown = false;
      startMatch(game);
    }
    return;
  }

  if (game.phase === 'aim' || game.phase === 'power') {
    updateAim(game, input, audio, dt);
    return;
  }

  if (game.phase === 'sliding') {
    updateSliding(game, input, audio, dt);
    return;
  }

  if (game.phase === 'between') {
    game.inputLock -= 0; // already counted
    if (game.inputLock <= 0) {
      if (game.turnInEnd >= STONES_PER_TEAM * 2) {
        scoreEnd(game);
      } else {
        game.phase = 'aim';
        game.power = 0;
        game.message = 'End ' + game.end + ': ' + teamName(game.nextTeam) + ' to throw. Aim, then hold Space for power.';
        game.aiPlan = null;
      }
    }
  }
}

function updateAim(game, input, audio, dt) {
  // aim angle from hack toward pointer, clamped
  const dx = input.pointerX - SHEET.hackX;
  const dy = input.pointerY - SHEET.houseY;
  if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
    const raw = Math.atan2(dy, Math.max(40, dx));
    game.aimAngle = clamp(raw, -PHYS.aimLimit, PHYS.aimLimit);
  }
  if (input.leftDown) game.aimAngle = clamp(game.aimAngle - 0.012, -PHYS.aimLimit, PHYS.aimLimit);
  if (input.rightDown) game.aimAngle = clamp(game.aimAngle + 0.012, -PHYS.aimLimit, PHYS.aimLimit);

  // spin toggle with up/down (edge)
  if (input.upDown) { game.aimSpin = -1; }
  if (input.downDown) { game.aimSpin = 1; }

  const isHuman = game.nextTeam === TEAM.RED;
  if (isHuman) {
    if (game.phase === 'aim') {
      if (input.spaceDown || input.pointerDown) {
        audio.unlock();
        startPower(game);
      }
    } else if (game.phase === 'power') {
      game.power += game.powerDir * PHYS.powerChargeRate;
      if (game.power >= PHYS.maxPower) { game.power = PHYS.maxPower; game.powerDir = -1; }
      if (game.power <= PHYS.minPower) { game.power = PHYS.minPower; game.powerDir = 1; }
      if (!input.spaceDown && !input.pointerDown) {
        releaseThrow(game);
        audio.throwStone();
      }
    }
  } else {
    // AI turn
    runAi(game, audio, dt);
  }
}

function runAi(game, audio, dt) {
  if (!game.aiPlan) {
    game.aiPlan = planAi(game);
    game.aiPlan.timer = 0.55; // small pause before throwing
    game.aiPlan.phase = 'wait';
  }
  const plan = game.aiPlan;
  plan.timer -= dt;
  if (plan.phase === 'wait') {
    game.aimAngle = lerp(game.aimAngle, plan.angle, 0.08);
    game.aimSpin = plan.spin;
    game.message = 'Yellow is lining up...';
    if (plan.timer <= 0) {
      plan.phase = 'power';
      game.phase = 'power';
      game.power = PHYS.minPower;
      game.powerDir = 1;
    }
  } else if (plan.phase === 'power') {
    const prev = game.power;
    const prevDir = game.powerDir;
    game.power += game.powerDir * PHYS.powerChargeRate;
    if (game.power >= PHYS.maxPower) { game.power = PHYS.maxPower; game.powerDir = -1; }
    if (game.power <= PHYS.minPower) { game.power = PHYS.minPower; game.powerDir = 1; }
    // release when power crosses target
    const crossed = (prevDir === 1 && prev <= plan.power && game.power >= plan.power)
      || (prevDir === -1 && prev >= plan.power && game.power <= plan.power);
    if (crossed) {
      game.power = plan.power;
      releaseThrow(game);
      audio.throwStone();
      game.aiPlan = null;
    }
  }
}

function planAi(game) {
  // Simple AI: aim at button with some randomness; if opponent has stone close, try to bump or draw.
  const target = chooseAiTarget(game);
  const angleToTarget = Math.atan2(target.y - SHEET.houseY, target.x - SHEET.hackX);
  // compensate a bit for curl (spin will curve stone)
  const spin = Math.random() < 0.5 ? 1 : -1;
  const curlComp = -spin * 0.035;
  const angle = clamp(angleToTarget + curlComp + (Math.random() - 0.5) * 0.05, -PHYS.aimLimit, PHYS.aimLimit);
  const dist = Math.hypot(target.x - SHEET.hackX, target.y - SHEET.houseY);
  // power heuristic: longer distance needs more power; friction model approx
  let power = 7.2 + (dist - 700) * 0.0065;
  power += (Math.random() - 0.5) * 0.6;
  power = clamp(power, PHYS.minPower + 0.5, PHYS.maxPower - 0.3);
  const initialDir = 1;
  return { angle, spin, power, powerDir: 1, initialDir, overshoot: false, timer: 0.6, phase: 'wait' };
}

function chooseAiTarget(game) {
  // find best red stone in house (closest to button)
  let bestRed = null;
  let bestRedD = Infinity;
  let bestYellow = null;
  let bestYellowD = Infinity;
  for (const s of game.stones) {
    if (!s.inPlay) continue;
    const d = distToButton(s);
    if (d > SHEET.r12 + STONE_R + 10) continue;
    if (s.team === TEAM.RED && d < bestRedD) { bestRed = s; bestRedD = d; }
    if (s.team === TEAM.YELLOW && d < bestYellowD) { bestYellow = s; bestYellowD = d; }
  }
  // if red is closer, try to hit it; else draw to button
  if (bestRed && (!bestYellow || bestRedD < bestYellowD - 8)) {
    // aim slightly at red stone
    return { x: bestRed.x - 5, y: bestRed.y };
  }
  // draw to button with slight variation
  return { x: SHEET.houseX + (Math.random() - 0.5) * 18, y: SHEET.houseY + (Math.random() - 0.5) * 18 };
}

function distToButton(s) {
  return Math.hypot(s.x - SHEET.houseX, s.y - SHEET.houseY);
}

function updateSliding(game, input, audio, dt) {
  const stone = game.activeStone;
  if (!stone) { game.phase = 'between'; game.inputLock = 0.4; return; }

  const sweeping = (game.nextTeam === TEAM.RED) && (input.spaceDown || input.pointerDown);
  if (sweeping) {
    game.sweepThisShot += dt;
    if (Math.random() < 0.18) audio.sweep();
  }

  // simulate in small steps for stability
  const steps = 2;
  for (let i = 0; i < steps; i++) {
    stepStone(stone, sweeping);
  }

  // record trail
  const last = stone.trail[stone.trail.length - 1];
  if (!last || Math.hypot(stone.x - last.x, stone.y - last.y) > 2.5) {
    stone.trail.push({ x: stone.x, y: stone.y });
    if (sweeping) stone.sweptTrail.push({ x: stone.x, y: stone.y });
  }

  // collisions
  for (const otherStone of game.stones) {
    if (otherStone === stone || !otherStone.inPlay) continue;
    resolveCollision(stone, otherStone, audio);
  }
  // also resolve collisions among other moving stones
  for (let i = 0; i < game.stones.length; i++) {
    for (let j = i + 1; j < game.stones.length; j++) {
      const a = game.stones[i], b = game.stones[j];
      if (!a.inPlay || !b.inPlay || (a !== stone && b !== stone)) {
        // still resolve if either moving
      }
      if (a === stone || b === stone) continue;
      if (a.moving || b.moving) resolveCollision(a, b, audio);
    }
  }

  // remove stones out of play
  for (const s of game.stones) {
    if (!s.inPlay) continue;
    if (s.x > SHEET.right - STONE_R + 2 || s.x < SHEET.left - STONE_R - 30 || s.y < SHEET.top - 20 || s.y > SHEET.bottom + 20) {
      s.inPlay = false;
      s.moving = false;
      s.vx = 0; s.vy = 0;
    }
    // stones that never crossed hog line and stopped before house area are out (simplified)
    if (!s.moving && s.x < SHEET.hogLineX && s !== stone) {
      // if it stopped before hog line and was just thrown, remove it
      // but keep it simple: mark out if clearly short
    }
  }

  // hog line rule: a stone that stops before hog line (and was not moved by collision past it?) is out.
  // Simplified: any stone that comes to rest before hog line is removed.
  for (const s of game.stones) {
    if (!s.inPlay || s.moving) continue;
    if (s.x < SHEET.hogLineX) {
      s.inPlay = false;
    }
    // past back line is out
    if (s.x - STONE_R > SHEET.backLineX) {
      s.inPlay = false;
    }
  }

  // check if all stones stopped
  let anyMoving = false;
  for (const s of game.stones) {
    if (!s.inPlay) continue;
    const speed = Math.hypot(s.vx, s.vy);
    if (speed < PHYS.minSpeed) {
      s.vx = 0; s.vy = 0; s.moving = false;
    } else {
      s.moving = true;
      anyMoving = true;
    }
  }

  if (!anyMoving) {
    game.activeStone = null;
    game.turnInEnd += 1;
    game.nextTeam = other(game.nextTeam);
    game.phase = 'between';
    game.inputLock = 0.55;
    game.message = 'Shot complete.';
  }
}

function stepStone(stone, sweeping) {
  if (!stone.inPlay || !stone.moving) return;
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < PHYS.minSpeed) { stone.vx = 0; stone.vy = 0; stone.moving = false; return; }
  const friction = sweeping ? PHYS.sweepFriction : PHYS.friction;
  const curl = sweeping ? PHYS.sweepCurl : PHYS.curlStrength;
  // curl is perpendicular to velocity, scaled by speed and spin
  const nx = -stone.vy / speed;
  const ny = stone.vx / speed;
  stone.vx += nx * curl * speed * stone.spin;
  stone.vy += ny * curl * speed * stone.spin;
  stone.vx *= friction;
  stone.vy *= friction;
  stone.x += stone.vx;
  stone.y += stone.vy;
}

function resolveCollision(a, b, audio) {
  if (!a.inPlay || !b.inPlay) return;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const minDist = STONE_R * 2;
  if (dist === 0 || dist >= minDist) return;
  const overlap = minDist - dist;
  const ux = dx / (dist || 1);
  const uy = dy / (dist || 1);
  // separate
  a.x -= ux * overlap * 0.5;
  a.y -= uy * overlap * 0.5;
  b.x += ux * overlap * 0.5;
  b.y += uy * overlap * 0.5;
  // relative velocity along normal
  const rvx = a.vx - b.vx;
  const rvy = a.vy - b.vy;
  const rel = rvx * ux + rvy * uy;
  if (rel <= 0) return;
  const restitution = 0.92;
  const impulse = rel * restitution;
  a.vx -= impulse * ux;
  a.vy -= impulse * uy;
  b.vx += impulse * ux;
  b.vy += impulse * uy;
  a.moving = Math.hypot(a.vx, a.vy) >= PHYS.minSpeed;
  b.moving = Math.hypot(b.vx, b.vy) >= PHYS.minSpeed;
  audio.hit();
}

function scoreEnd(game) {
  const inHouse = [];
  for (const s of game.stones) {
    if (!s.inPlay) continue;
    const d = distToButton(s);
    if (d <= SHEET.r12 + STONE_R) {
      inHouse.push({ team: s.team, d });
    }
  }
  inHouse.sort((a, b) => a.d - b.d);
  let scorer = null;
  let points = 0;
  if (inHouse.length > 0) {
    scorer = inHouse[0].team;
    for (const stone of inHouse) {
      if (stone.team === scorer) points++;
      else break;
    }
  }
  game.lastEndScore = { red: scorer === TEAM.RED ? points : 0, yellow: scorer === TEAM.YELLOW ? points : 0, scorer };
  game.scores.red[game.end - 1] = game.lastEndScore.red;
  game.scores.yellow[game.end - 1] = game.lastEndScore.yellow;
  game.totals.red += game.lastEndScore.red;
  game.totals.yellow += game.lastEndScore.yellow;

  // hammer rule: if scoring team scored, they lose hammer; if blank, hammer stays
  if (scorer === TEAM.RED) game.hammer = TEAM.YELLOW;
  else if (scorer === TEAM.YELLOW) game.hammer = TEAM.RED;
  // blank end: hammer unchanged

  game.phase = 'endScore';
  game.inputLock = 0.4;
  if (scorer) {
    game.message = teamName(scorer) + ' scores ' + points + ' in end ' + game.end + '. Press Space/click for next.';
  } else {
    game.message = 'Blank end ' + game.end + '. Hammer stays. Press Space/click for next.';
  }
}

function advanceAfterEnd(game) {
  if (game.end >= ENDS_TO_PLAY) {
    game.phase = 'gameOver';
    game.inputLock = 0.4;
    if (game.totals.red > game.totals.yellow) game.winner = TEAM.RED;
    else if (game.totals.yellow > game.totals.red) game.winner = TEAM.YELLOW;
    else game.winner = null;
    if (game.winner) game.message = teamName(game.winner) + ' wins ' + game.totals.red + '-' + game.totals.yellow + '! Press Space/click to play again.';
    else game.message = 'Tie game ' + game.totals.red + '-' + game.totals.yellow + '. Press Space/click to play again.';
    return;
  }
  game.end += 1;
  game.status = 'End ' + game.end + ' of ' + ENDS_TO_PLAY;
  beginEnd(game);
}

export function loadDemo(game, n) {
  startMatch(game);
  if (n === 1) {
    // title-like starting position but in aim phase with clean sheet
    game.phase = 'aim';
    game.message = 'Red to throw. Aim with mouse/A-D, hold Space for power.';
    return;
  }
  if (n === 2) {
    game.end = 3;
    game.status = 'End 3 of ' + ENDS_TO_PLAY;
    game.hammer = TEAM.YELLOW;
    game.nextTeam = TEAM.RED;
    game.turnInEnd = 5;
    game.scores.red[0] = 1; game.scores.yellow[0] = 0;
    game.scores.red[1] = 0; game.scores.yellow[1] = 2;
    game.totals = { red: 1, yellow: 2 };
    game.stones = [
      stoneAt(TEAM.YELLOW, SHEET.houseX - 6, SHEET.houseY + 4, [[SHEET.hackX,SHEET.houseY],[700,SHEET.houseY+10],[SHEET.houseX-6,SHEET.houseY+4]], []),
      stoneAt(TEAM.RED, SHEET.houseX + 28, SHEET.houseY - 18, [[SHEET.hackX,SHEET.houseY],[760,SHEET.houseY-30],[SHEET.houseX+28,SHEET.houseY-18]], []),
      stoneAt(TEAM.YELLOW, SHEET.houseX - 38, SHEET.houseY - 30, [[SHEET.hackX,SHEET.houseY],[720,SHEET.houseY-20],[SHEET.houseX-38,SHEET.houseY-30]], []),
      stoneAt(TEAM.RED, SHEET.houseX + 8, SHEET.houseY + 52, [[SHEET.hackX,SHEET.houseY],[780,SHEET.houseY+40],[SHEET.houseX+8,SHEET.houseY+52]], [[900,SHEET.houseY+30],[SHEET.houseX+8,SHEET.houseY+52]]),
      stoneAt(TEAM.YELLOW, SHEET.houseX + 70, SHEET.houseY + 10, [[SHEET.hackX,SHEET.houseY],[820,SHEET.houseY+15],[SHEET.houseX+70,SHEET.houseY+10]], []),
    ];
    // add a moving red stone with brush trail
    const moving = stoneAt(TEAM.RED, 760, SHEET.houseY - 8, [[SHEET.hackX,SHEET.houseY],[500,SHEET.houseY-2],[680,SHEET.houseY-5],[760,SHEET.houseY-8]], [[560,SHEET.houseY-2],[640,SHEET.houseY-4],[720,SHEET.houseY-7]]);
    moving.moving = true;
    moving.inPlay = true;
    moving.vx = 4.8;
    moving.vy = -0.25;
    moving.spin = -1;
    game.stones.push(moving);
    game.activeStone = moving;
    game.phase = 'sliding';
    game.message = 'Red stone sliding. Hold Space/mouse to sweep the brush.';
    return;
  }
  if (n === 3) {
    game.end = 6;
    game.status = 'End 6 of ' + ENDS_TO_PLAY;
    game.hammer = TEAM.RED;
    game.nextTeam = TEAM.RED;
    game.turnInEnd = 8;
    game.scores.red = [1, 0, 2, 0, 1, 2];
    game.scores.yellow = [0, 2, 0, 1, 0, 0];
    game.totals = { red: 6, yellow: 3 };
    game.stones = [
      stoneAt(TEAM.RED, SHEET.houseX - 2, SHEET.houseY - 2, [], []),
      stoneAt(TEAM.RED, SHEET.houseX + 20, SHEET.houseY + 16, [], []),
      stoneAt(TEAM.YELLOW, SHEET.houseX - 40, SHEET.houseY + 22, [], []),
      stoneAt(TEAM.RED, SHEET.houseX - 18, SHEET.houseY - 36, [], []),
      stoneAt(TEAM.YELLOW, SHEET.houseX + 75, SHEET.houseY - 10, [], []),
    ];
    game.phase = 'gameOver';
    game.winner = TEAM.RED;
    game.message = 'Red wins 6-3! Press Space/click to play again.';
    return;
  }
}

function stoneAt(team, x, y, trail, sweptTrail) {
  return { x, y, vx: 0, vy: 0, team, inPlay: true, moving: false, spin: 1, trail: trail.map(p => ({x:p[0],y:p[1]})), sweptTrail: sweptTrail.map(p => ({x:p[0],y:p[1]})), thrown: true };
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
