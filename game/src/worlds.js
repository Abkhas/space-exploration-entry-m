// The eight worlds of the Marrow Expanse. Each one carries its own palette, its own
// kind of surface, and its own place in the convoy route. Positions are fixed in the
// 1280x720 map frame so every render is deterministic.
// The Rust has already taken HUSK; PALE falls in 3 days, FURNACE in 5.
export const WORLDS = [
  {
    id: 'CASK', kind: 'giant', x: 470, y: 290, r: 95,
    bands: ['#e8b45a', '#d99a3d', '#b5762a', '#8a5a20', '#e8b45a', '#c07f2e'],
    ring: true, moons: 2, halo: '#d99a3d',
    note: 'holds the first Crown fragment chart',
    risk: 'CROWN CHART', visited: true,
  },
  {
    id: 'GALE', kind: 'storm', x: 730, y: 215, r: 62,
    bands: ['#4dd0c4', '#2e8f86', '#1d5f5a', '#7fe0d4'],
    halo: '#4dd0c4', note: 'fuel scoop · shortcut lane',
    risk: 'SCOOP', visited: false,
  },
  {
    id: 'PALE', kind: 'ice', x: 880, y: 385, r: 55,
    bands: ['#e8f4fa', '#cfe8f2', '#9fc8dd', '#6fa8c4'],
    halo: '#9fd8ef', aurora: true, note: 'rescue · Rust closes in 3 days',
    risk: 'RUST IN 3 DAYS', visited: false,
  },
  {
    id: 'TIDEWATER', kind: 'ocean', x: 350, y: 470, r: 48,
    bands: ['#57b8d4', '#2f7ba6', '#1d4e6e', '#3f96bd'],
    halo: '#57b8d4', note: 'storm swells · salvage drift',
    risk: 'SWELLS', visited: false,
  },
  {
    id: 'FURNACE', kind: 'lava', x: 640, y: 480, r: 58,
    bands: ['#ff7a1a', '#ffb347', '#c33d0a', '#5a1a06'],
    halo: '#ff7a1a', note: 'rover landing · miners rescue · Crown fragment 2',
    risk: 'RUST IN 5 DAYS', visited: false,
  },
  {
    id: 'SLAG', kind: 'rock', x: 905, y: 150, r: 40,
    bands: ['#8a7a64', '#6b5a48', '#4a3e32', '#7a6a55'],
    halo: '#8a7a64', derelict: true, note: 'derelict ISV CALLOW · Crown fragment 3',
    risk: 'BOARDING', visited: false,
  },
  {
    id: 'ORCHARD', kind: 'garden', x: 560, y: 150, r: 52,
    bands: ['#6fb84f', '#3d7a3a', '#2f6fa6', '#8fd07a'],
    halo: '#6fb84f', note: 'evac deadline SOL 20 · 300 souls',
    risk: 'EVAC SOL 20', visited: false,
  },
  {
    id: 'HUSK', kind: 'lost', x: 930, y: 530, r: 45,
    bands: ['#4a4038', '#3a3230', '#2a2422'],
    halo: '#a05a28', note: 'LOST to the Rust 02:47',
    risk: 'LOST 02:47', visited: false, lost: true,
  },
];

// The convoy mustering point — where SV LONGHAUL starts the run.
export const MUSTER = { id: 'MUSTER', x: 295, y: 330 };

// The ten priced legs of the planned convoy route. Each leg names its fuel cost and
// the ride-the-Rust alternative (0 fuel, hull −16, salvage +60, Rust +1 day).
export const LEGS = [
  { n: 1, from: 'MUSTER', to: 'CASK', fuel: 14 },
  { n: 2, from: 'CASK', to: 'GALE', fuel: 11 },
  { n: 3, from: 'GALE', to: 'PALE', fuel: 12 },
  { n: 4, from: 'PALE', to: 'TIDEWATER', fuel: 9 },
  { n: 5, from: 'TIDEWATER', to: 'FURNACE', fuel: 16 },
  { n: 6, from: 'FURNACE', to: 'SLAG', fuel: 8 },
  { n: 7, from: 'SLAG', to: 'CASK', fuel: 13 },
  { n: 8, from: 'CASK', to: 'ORCHARD', fuel: 22 },
  { n: 9, from: 'ORCHARD', to: 'PALE', fuel: 10 },
  { n: 10, from: 'PALE', to: 'MUSTER', fuel: 15 },
];

export function worldById(id) {
  return WORLDS.find((w) => w.id === id);
}
