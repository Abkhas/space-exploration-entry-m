// Derelict boarding: a third gameplay mode. SV LONGHAUL's crew boards the derelict
// ISV CALLOW at SLAG and routes power through three conduits — cutting bulkheads
// before the Rust reaches the airlock. The board is a real state, not a text panel:
// each conduit is a track that lights as power routes through it, and the airlock
// timer ticks down while the crew works.
export function createBoarding() {
  return {
    ship: 'ISV CALLOW',
    conduits: [
      { id: 1, name: 'DOCK RING', lit: true },
      { id: 2, name: 'REACTOR FEED', lit: true },
      { id: 3, name: 'AIRLOCK BUS', lit: false },
    ],
    airlock: '03:12',
    bulkhead: 3,
    action: 'CUT BULKHEAD [3]',
  };
}

/** Route power through one conduit: it lights, and the airlock holds a little longer. */
export function routePower(boarding, id) {
  const conduit = boarding.conduits.find((c) => c.id === id);
  if (conduit && !conduit.lit) conduit.lit = true;
  return boarding;
}

/** Cut a bulkhead: the Rust is held back one more section. */
export function cutBulkhead(boarding) {
  boarding.bulkhead = Math.max(0, boarding.bulkhead - 1);
  return boarding;
}

export function conduitsLit(boarding) {
  return boarding.conduits.filter((c) => c.lit).length;
}
