// SALVAGE ROAD — the run's state and rules. One state object is played forward
// from the canonical opening, so every number in every screenshot reconciles.
// Captain Ines Marlowe flies SV LONGHAUL, a salvage tug with a tow rig, shepherding
// the last convoy out of the Marrow Expanse before the Rust eats it whole.
import { LEGS } from './worlds.js';

export const LANE_DISCOUNT = 4; // GALE shortcut lane: −4 fuel per leg
export const RIDE_HULL = -16; // ride the Rust: hull cost
export const RIDE_SALVAGE = 60; // ride the Rust: salvage gain
export const ROVER_HULL = -12; // FURNACE landing cost

export function createState() {
  return {
    sol: 12,
    fuel: 49, fuelMax: 60,
    hull: 84,
    crew: 15,
    salvage: 120,
    contracts: 11, contractsMax: 30,
    sites: 34, sitesMax: 48,
    relic: 1, relicMax: 3, relicName: 'MARROW CROWN',
    rescued: 201, rescuedMax: 300,
    lane: false, // shortcut lane found at GALE
    // Derelict boarding state: ISV CALLOW at SLAG, boarded SOL 11.
    boarding: { ship: 'ISV CALLOW', conduits: 2, conduitsMax: 3, airlock: '03:12', bulkhead: 3 },
    log: [],
  };
}

/** Fly one priced leg. The GALE lane, once found, cuts 4 fuel off every leg after. */
export function flyLeg(state, legFuel) {
  const cost = state.lane ? Math.max(0, legFuel - LANE_DISCOUNT) : legFuel;
  state.fuel -= cost;
  state.sol += 1;
  return cost;
}

/** GALE scan: the sweep finds the shortcut lane and a fuel scoop. */
export function scanGale(state) {
  state.lane = true;
  state.sites += 1; // GALE charted: 34 → 35
  return state;
}

/** FURNACE rover landing: miners rescued, Crown fragment 2 secured, hull takes −12. */
export function landRover(state) {
  state.hull += ROVER_HULL; // 84 → 72
  state.crew += 6; // 15 → 21
  state.rescued += 24; // 201 → 225
  state.relic += 1; // 1 → 2
  state.salvage += 12; // 120 → 132, miners' cache
  state.sites += 2; // 35 → 37, beacon + mine charted
  return state;
}

/** ORCHARD arrival: the last 75 souls come aboard, the run ends. */
export function evacOrchard(state) {
  state.rescued = 300; // 225 → 300
  state.contracts += 1; // 11 → 12, the SLAG boarding contract pays out
  state.sites += 4; // 37 → 41, evac sites charted
  return state;
}

/** The cover dilemma, as a lived choice: CASK or FURNACE, not both. */
export function dilemma() {
  return {
    line: 'FUEL 49 — CASK or FURNACE, NOT BOTH. FURNACE\u2019s miners beg for rescue; CASK holds the Crown chart.',
    math: 'CASK 14 + FURNACE 16 + ORCHARD 22 = 52 > FUEL 49',
    burn: { label: 'BURN', cost: '14 FUEL', note: 'safe' },
    ride: { label: 'RIDE THE RUST', cost: '0 FUEL', note: 'HULL −16 · SALVAGE +60 · RUST +1 DAY' },
  };
}

export function routeLegs() {
  return LEGS;
}
