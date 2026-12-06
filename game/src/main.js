// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps, and the renderer paints what is there. The game moves between five screens:
// title, map, scan, rover and over (mission complete or the Rust took the Reach).
//
// ?shot=1|2|3|4 stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. ?seed=N is accepted and ignored — the scenes are
// fixed states played forward from the same opening, so every run paints the same frame.
import { createState, evacOrchard, flyLeg, landRover, scanGale, routeLegs } from './salvage.js';
import { WORLDS, MUSTER } from './worlds.js';
import { addLog, seedLog } from './log.js';
import { createRover } from './rover.js';
import { createBoarding, routePower, conduitsLit } from './boarding.js';
import { scanAnswers } from './scan.js';
import { stageShot } from './shots.js';
import {
  SCREEN_MAP, SCREEN_SCAN, SCREEN_ROVER, SCREEN_ARRIVAL,
  drawMapScreen, drawScanScreen, drawRoverScreen, drawArrivalScreen,
  drawBackground, drawTopBar, panel, W, H,
} from './render.js';

const SCREEN_TITLE = 'title';
const SCREEN_OVER = 'over';
const STEP = 1 / 60;
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = W;
  canvas.height = H;
}
resize();

function runShot(name) {
  const { state, screen, ui } = stageShot(name);
  let painted = 0;
  function paint() {
    drawScreen(state, screen, ui, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function drawScreen(state, screen, ui, time) {
  if (screen === SCREEN_SCAN) drawScanScreen(ctx, state, ui);
  else if (screen === SCREEN_ROVER) drawRoverScreen(ctx, state, ui);
  else if (screen === SCREEN_ARRIVAL) drawArrivalScreen(ctx, state);
  else if (screen === SCREEN_OVER) drawOverScreen(state, ui);
  else if (screen === SCREEN_TITLE) drawTitleScreen(state, ui);
  else drawMapScreen(ctx, state, ui);
}

function drawTitleScreen(state, ui) {
  drawMapScreen(ctx, state, ui);
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 13, 0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 54px monospace';
  ctx.fillStyle = '#ffe9bd';
  ctx.fillText('SALVAGE ROAD', 640, 280);
  ctx.font = '16px monospace';
  ctx.fillStyle = '#dfe8f2';
  ctx.fillText('The Rust is eating the Marrow Expanse, one hull at a time.', 640, 320);
  ctx.fillText('Shepherd the last convoy out. Rescue 300 souls before SOL 20.', 640, 348);
  ctx.font = 'bold 18px monospace';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('PRESS ENTER TO FLY', 640, 410);
  ctx.font = '13px monospace';
  ctx.fillStyle = '#8fa3b8';
  ctx.fillText('WASD thrust · SPACE scan · E board the derelict · R rover · 1–8 select a world', 640, 448);
  ctx.restore();
}

function drawOverScreen(state, ui) {
  if (ui.won) {
    drawArrivalScreen(ctx, state);
    return;
  }
  drawMapScreen(ctx, state, ui);
  ctx.save();
  ctx.fillStyle = 'rgba(20, 6, 2, 0.78)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 40px monospace';
  ctx.fillStyle = '#ff8a5c';
  ctx.fillText('THE RUST TOOK THE LONGHAUL', 640, 330);
  ctx.font = '15px monospace';
  ctx.fillStyle = '#dfe8f2';
  ctx.fillText(ui.loseText || 'Fuel, hull or time ran out. The convoy is gone.', 640, 368);
  ctx.font = 'bold 16px monospace';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('PRESS R TO FLY AGAIN', 640, 420);
  ctx.restore();
}

if (shot) {
  runShot(shot);
} else {
  runGame();
}

function runGame() {
  let state = createState();
  seedLog(state);
  const boarding = createBoarding();
  const legs = routeLegs();
  let screen = SCREEN_TITLE;
  let selected = null;
  let rideArmed = false;
  let scan = null;
  let rover = null;
  let over = null;
  // The piloted ship: position, velocity and heading, with drift.
  const pilot = { x: 534, y: 267, vx: 0, vy: 0, angle: -0.26 };
  let accumulator = 0;
  let last = performance.now();

  const held = new Set();
  const pressed = [];
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    held.add(event.key.toLowerCase());
    pressed.push(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => held.delete(event.key.toLowerCase()));
  canvas.addEventListener('click', (event) => {
    if (screen !== SCREEN_MAP) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * W;
    const y = ((event.clientY - rect.top) / rect.height) * H;
    let best = null;
    let bestD = 1e9;
    for (const w of WORLDS) {
      const d = (x - w.x) ** 2 + (y - w.y) ** 2;
      if (d < bestD) { bestD = d; best = w; }
    }
    if (best && bestD < 120 * 120) selected = best.id;
  });

  function legTo(id) {
    return legs.find((l) => l.to === id) || { fuel: 14 };
  }

  function flyTo(id) {
    const leg = legTo(id);
    if (rideArmed) {
      state.hull += -16;
      state.salvage += 60;
      state.sol += 1;
      addLog(state, state.sol, '12:00', `${id}: RODE THE RUST — 0 FUEL, HULL −16, SALVAGE +60.`);
      rideArmed = false;
    } else {
      const cost = flyLeg(state, leg.fuel);
      addLog(state, state.sol, '12:00', `Flew to ${id}: ${leg.fuel} FUEL leg, ${cost} spent.`);
    }
    const w = WORLDS.find((v) => v.id === id);
    if (w) { pilot.x = w.x; pilot.y = w.y + w.r + 26; }
    if (id === 'GALE') { screen = SCREEN_SCAN; scan = scanAnswers(); }
    else if (id === 'FURNACE') {
      screen = SCREEN_ROVER;
      rover = createRover();
      rover.x = 800;
      rover.y = 520;
      rover.beaconX = 880;
      rover.beaconY = 390;
    } else if (id === 'ORCHARD') {
      evacOrchard(state);
      screen = SCREEN_OVER;
      over = { won: true };
    } else {
      screen = SCREEN_MAP;
    }
    checkEnd();
  }

  function checkEnd() {
    if (state.rescued >= 300) {
      screen = SCREEN_OVER;
      over = { won: true };
    } else if (state.fuel <= 0) {
      screen = SCREEN_OVER;
      over = { won: false, loseText: 'Out of fuel, adrift in the Rust.' };
    } else if (state.hull <= 0) {
      screen = SCREEN_OVER;
      over = { won: false, loseText: 'Hull breached. The LONGHAUL is a wreck now.' };
    } else if (state.sol > 20) {
      screen = SCREEN_OVER;
      over = { won: false, loseText: 'SOL 20 passed. ORCHARD closed its doors.' };
    }
  }

  function step() {
    // Thrust: WASD accelerates the tug; drift carries her when the keys lift.
    if (screen === SCREEN_MAP) {
      const thrust = 260;
      if (held.has('w') || held.has('arrowup')) pilot.vy -= thrust * STEP;
      if (held.has('s') || held.has('arrowdown')) pilot.vy += thrust * STEP;
      if (held.has('a') || held.has('arrowleft')) pilot.vx -= thrust * STEP;
      if (held.has('d') || held.has('arrowright')) pilot.vx += thrust * STEP;
      pilot.vx *= 0.985;
      pilot.vy *= 0.985;
      pilot.x += pilot.vx * STEP;
      pilot.y += pilot.vy * STEP;
      pilot.x = Math.max(260, Math.min(970, pilot.x));
      pilot.y = Math.max(60, Math.min(590, pilot.y));
      if (Math.hypot(pilot.vx, pilot.vy) > 4) {
        pilot.angle = Math.atan2(pilot.vy, pilot.vx);
      }
    }
    if (screen === SCREEN_ROVER && rover) {
      if (held.has('a') || held.has('arrowleft')) rover.x -= 90 * STEP;
      if (held.has('d') || held.has('arrowright')) rover.x += 90 * STEP;
      rover.x = Math.max(40, Math.min(1240, rover.x));
      if (Math.abs(rover.x - rover.beaconX) < 40) rover.reached = true;
    }
    // One-shot keys.
    while (pressed.length) {
      const key = pressed.shift();
      if (screen === SCREEN_TITLE && key === 'enter') {
        screen = SCREEN_MAP;
      } else if (screen === SCREEN_OVER && key === 'r') {
        state = createState();
        seedLog(state);
        pilot.x = 534; pilot.y = 267; pilot.vx = 0; pilot.vy = 0;
        screen = SCREEN_TITLE;
        over = null;
      } else if (screen === SCREEN_MAP) {
        if (key >= '1' && key <= '8') {
          selected = WORLDS[Number(key) - 1].id;
        } else if (key === 'enter' && selected) {
          flyTo(selected);
        } else if (key === 't') {
          rideArmed = !rideArmed;
        } else if (key === ' ') {
          screen = SCREEN_SCAN;
          scan = scanAnswers();
        } else if (key === 'e') {
          const dark = boarding.conduits.find((c) => !c.lit);
          if (dark) {
            routePower(boarding, dark.id);
            addLog(state, state.sol, '12:00', `ISV CALLOW: routed power — conduit ${conduitsLit(boarding)}/3 lit.`);
            if (conduitsLit(boarding) === 3) {
              state.contracts += 1;
              addLog(state, state.sol, '12:00', 'ISV CALLOW powered. New evac contract: +1 CONTRACT.');
            }
          }
        } else if (key === 'r') {
          screen = SCREEN_ROVER;
          rover = createRover();
          rover.x = 800;
          rover.y = 520;
          rover.beaconX = 880;
          rover.beaconY = 390;
        }
      } else if (screen === SCREEN_SCAN) {
        if (key === ' ') {
          scanGale(state);
          addLog(state, state.sol, '09:40', 'GALE scan complete: shortcut lane found, −4 FUEL/leg.');
          screen = SCREEN_MAP;
        } else if (key === 'escape') {
          screen = SCREEN_MAP;
        }
      } else if (screen === SCREEN_ROVER) {
        if (key === 'escape') {
          screen = SCREEN_MAP;
        } else if (key === 'enter' && rover && rover.reached) {
          landRover(state);
          addLog(state, state.sol, '11:05', 'FURNACE: CROWN FRAGMENT 2 SECURED, CREW +6, RESCUED +24.');
          screen = SCREEN_MAP;
          checkEnd();
        }
      }
    }
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    accumulator += dt;
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
    }
    const ui = { legs, boarding, scan, rover, shipPos: { x: pilot.x, y: pilot.y, angle: pilot.angle } };
    drawScreen(state, screen, ui, now / 1000);
    status.textContent = `SOL ${state.sol} · FUEL ${state.fuel} · HULL ${state.hull}% · RESCUED ${state.rescued}/300`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
