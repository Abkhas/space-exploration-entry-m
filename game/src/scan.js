// The GALE scan: a sweep that answers. Concentric scan rings close on the storm
// eye, the lane lights up, and the next legs re-price in front of the player.
export function scanAnswers() {
  return {
    pct: 100,
    lane: 'SHORTCUT LANE FOUND (−4 FUEL/leg)',
    scoop: 'FUEL SCOOP READY',
    next: [
      { key: '[1]', to: 'FURNACE', fuel: 12 },
      { key: '[2]', to: 'CASK', fuel: 10 },
      { key: '[3]', to: 'ORCHARD', fuel: 18 },
    ],
    timers: ['PALE — RUST IN 3 DAYS', 'FURNACE — RUST IN 5 DAYS'],
  };
}
