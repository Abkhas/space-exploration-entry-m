// The screenshot scenes behind ?shot=1..4. Each one builds its state by playing the
// real rules forward from the canonical opening — scan, fly, land, evac — so the
// frame is what a real playthrough looks like at that moment, and every number in
// it reconciles with the same state object. Same seed, same frame, every run.
import { createState, evacOrchard, flyLeg, landRover, scanGale, routeLegs } from './salvage.js';
import { addLog, seedLog } from './log.js';
import { createRover } from './rover.js';
import { createBoarding } from './boarding.js';
import { scanAnswers } from './scan.js';
import { SCREEN_MAP, SCREEN_SCAN, SCREEN_ROVER, SCREEN_ARRIVAL } from './render.js';

/** Shot 1 — the cover: SOL 12, the lived dilemma, ten priced legs, the ledger. */
function shotCover() {
  const state = createState();
  seedLog(state);
  addLog(state, 12, '07:15', 'FUEL 49. CASK or FURNACE — not both.');
  return {
    state,
    screen: SCREEN_MAP,
    ui: { legs: routeLegs(), boarding: createBoarding() },
  };
}

/** Shot 2 — the GALE scan: sweep complete, shortcut lane found, then the ship
 *  flies the lane (11 − 4 = 7 fuel: 49 → 42, SOL 12 → 13). */
function shotScan() {
  const state = createState();
  seedLog(state);
  scanGale(state);
  flyLeg(state, 11);
  addLog(state, 13, '09:40', 'GALE scan complete: shortcut lane found, −4 FUEL/leg.');
  return {
    state,
    screen: SCREEN_SCAN,
    ui: { scan: scanAnswers() },
  };
}

/** Shot 3 — the FURNACE rover: fragment 2 secured, hull 84 → 72, crew +6, rescued +24.
 *  GALE → FURNACE is 16 − 4 = 12 fuel: 42 → 30, SOL 13 → 14. */
function shotRover() {
  const staged = shotScan();
  const { state } = staged;
  flyLeg(state, 16);
  landRover(state);
  addLog(state, 14, '11:05', 'FURNACE: CROWN FRAGMENT 2 SECURED, CREW +6, RESCUED +24.');
  const rover = createRover();
  rover.x = 800;
  rover.y = 520;
  rover.beaconX = 880;
  rover.beaconY = 390;
  rover.reached = true;
  return { state, screen: SCREEN_ROVER, ui: { rover } };
}

/** Shot 4 — the ORCHARD arrival: 300 souls safe, mission complete.
 *  FURNACE → ORCHARD is 22 − 4 = 18 fuel: 30 → 12, SOL 14 → 15. */
function shotArrival() {
  const staged = shotRover();
  const { state } = staged;
  flyLeg(state, 22);
  evacOrchard(state);
  addLog(state, 15, '08:20', 'ORCHARD OPENS ITS DOORS: 300 SOULS SAFE.');
  return { state, screen: SCREEN_ARRIVAL, ui: {} };
}

export function stageShot(name) {
  if (name === '2') return shotScan();
  if (name === '3') return shotRover();
  if (name === '4') return shotArrival();
  return shotCover();
}
