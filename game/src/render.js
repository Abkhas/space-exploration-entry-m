// SALVAGE ROAD renderer. Every world is painted in three layers — surface, light
// and shadow, atmosphere — over a deep background, so each frame reads as a place,
// not a disc. All randomness comes from a fixed seed: the same frame every run.
export const SCREEN_MAP = 'map';
export const SCREEN_SCAN = 'scan';
export const SCREEN_ROVER = 'rover';
export const SCREEN_ARRIVAL = 'arrival';

export const W = 1280;
export const H = 720;

const AMBER = '#e8a33d';
const AMBER_BRIGHT = '#ffb347';
const TEAL = '#4dd0c4';
const TEXT = '#dfe8f2';
const DIM = '#8fa3b8';
const PANEL = 'rgba(8, 16, 28, 0.92)';
const PANEL_BORDER = 'rgba(232, 163, 61, 0.38)';

// Fixed-seed RNG: deterministic stars, speckles and crack jitter.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clipDisc(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
}

// ---------------------------------------------------------------- background
export function drawBackground(ctx) {
  ctx.fillStyle = '#04060d';
  ctx.fillRect(0, 0, W, H);

  // Nebula blobs: large low-alpha radial gradients, violet / teal / amber.
  const nebulae = [
    { x: 220, y: 130, r: 260, c: 'rgba(96, 64, 160, 0.16)' },
    { x: 1080, y: 560, r: 300, c: 'rgba(46, 143, 134, 0.13)' },
    { x: 900, y: 90, r: 220, c: 'rgba(217, 154, 61, 0.10)' },
    { x: 420, y: 640, r: 240, c: 'rgba(140, 60, 30, 0.10)' },
  ];
  for (const n of nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, n.c);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }

  // Three star layers: faint far, mid, bright near — varied size and brightness.
  const rng = mulberry32(1337);
  const layers = [
    { n: 170, max: 1.0, alpha: 0.5 },
    { n: 70, max: 1.6, alpha: 0.8 },
    { n: 26, max: 2.4, alpha: 1.0 },
  ];
  for (const layer of layers) {
    for (let i = 0; i < layer.n; i++) {
      const x = rng() * W;
      const y = rng() * H;
      const r = 0.4 + rng() * layer.max;
      ctx.fillStyle = `rgba(230, 238, 250, ${(0.35 + rng() * 0.65) * layer.alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Vignette: darkened corners so the frame holds together.
  const v = ctx.createRadialGradient(640, 360, 320, 640, 360, 780);
  v.addColorStop(0, 'rgba(0, 0, 0, 0)');
  v.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

// ------------------------------------------------------------------- worlds
function drawSurface(ctx, world) {
  const { x, y, r, kind, bands } = world;
  ctx.save();
  clipDisc(ctx, x, y, r);

  // Base: layered radial gradients, never a single fill.
  const base = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05);
  base.addColorStop(0, bands[0]);
  base.addColorStop(0.55, bands[1]);
  base.addColorStop(1, bands[2] || bands[1]);
  ctx.fillStyle = base;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);

  if (kind === 'giant') {
    // Amber bands: wavy horizontal strips clipped to the disc.
    const rng = mulberry32(41);
    for (let i = 0; i < bands.length; i++) {
      const by = y - r + ((i + 0.5) * (r * 2)) / bands.length;
      ctx.fillStyle = bands[i];
      ctx.globalAlpha = 0.55 + rng() * 0.3;
      ctx.beginPath();
      ctx.moveTo(x - r, by - 7);
      for (let px = -r; px <= r; px += 12) {
        ctx.lineTo(x + px, by - 7 + Math.sin(px * 0.05 + i) * 3);
      }
      for (let px = r; px >= -r; px -= 12) {
        ctx.lineTo(x + px, by + 7 + Math.sin(px * 0.05 + i) * 3);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Storm swirl on the giant's face.
    ctx.strokeStyle = 'rgba(255, 220, 160, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x + r * 0.25, y + r * 0.3, r * 0.28, r * 0.13, -0.2, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'storm') {
    // Hurricane: spiral arcs winding into the eye.
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = i % 2 ? 'rgba(220, 255, 248, 0.35)' : 'rgba(10, 40, 38, 0.4)';
      ctx.lineWidth = 5 + i * 2;
      ctx.beginPath();
      ctx.arc(x, y, r * (0.2 + i * 0.16), i * 0.9, i * 0.9 + Math.PI * 1.35);
      ctx.stroke();
    }
    // The eye: bright, calm, ringed.
    const eye = ctx.createRadialGradient(x, y, 0, x, y, r * 0.2);
    eye.addColorStop(0, '#eafffa');
    eye.addColorStop(0.6, '#8fe8d8');
    eye.addColorStop(1, 'rgba(143, 232, 216, 0)');
    ctx.fillStyle = eye;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'ice') {
    // Crevasse lines: thin pale fractures across the ice.
    const rng = mulberry32(77);
    ctx.strokeStyle = 'rgba(190, 225, 245, 0.55)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 9; i++) {
      const sx = x - r + rng() * r * 2;
      const sy = y - r + rng() * r * 0.8;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (rng() - 0.5) * 60, sy + 20 + rng() * 40);
      ctx.lineTo(sx + (rng() - 0.5) * 90, sy + 50 + rng() * 40);
      ctx.stroke();
    }
    // Bright ice cap.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y - r * 0.62, r * 0.55, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'ocean') {
    // Storm swells: white curling arcs.
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = `rgba(220, 240, 255, ${0.28 - i * 0.05})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x - r * 0.2 + i * 8, y + (i - 1.5) * 16, r * (0.3 + i * 0.12), 0.3, Math.PI * 1.1);
      ctx.stroke();
    }
  } else if (kind === 'lava') {
    // Glowing cracks: jagged orange polylines with a hot glow.
    const rng = mulberry32(99);
    ctx.shadowColor = '#ff7a1a';
    ctx.shadowBlur = 12;
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = i % 2 ? '#ff7a1a' : '#ffb347';
      ctx.lineWidth = 2 + rng() * 1.5;
      let px = x - r + rng() * r * 0.7;
      let py = y - r + rng() * r * 1.4;
      ctx.beginPath();
      ctx.moveTo(px, py);
      for (let s = 0; s < 5; s++) {
        px += (rng() - 0.3) * 46;
        py += 8 + rng() * 22;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    // Cooling crust plates.
    ctx.fillStyle = 'rgba(20, 8, 4, 0.5)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.3, y - r * 0.45, r * 0.4, r * 0.22, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'rock') {
    // Craters: dark bowls with a lit rim.
    const rng = mulberry32(55);
    for (let i = 0; i < 6; i++) {
      const cx = x - r * 0.6 + rng() * r * 1.2;
      const cy = y - r * 0.6 + rng() * r * 1.2;
      const cr = 3 + rng() * 7;
      ctx.fillStyle = 'rgba(20, 14, 10, 0.55)';
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(220, 200, 170, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, cr, Math.PI * 0.9, Math.PI * 1.9);
      ctx.stroke();
    }
  } else if (kind === 'garden') {
    // Ocean patches and cloud swirls over green continents.
    ctx.fillStyle = 'rgba(47, 111, 166, 0.85)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.25, y + r * 0.15, r * 0.45, r * 0.3, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + r * 0.35, y - r * 0.3, r * 0.3, r * 0.2, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(x + (i - 1) * 22, y - r * 0.1 + i * 12, r * 0.28, 0.2 + i, Math.PI * 0.9 + i);
      ctx.stroke();
    }
  } else if (kind === 'lost') {
    // Dead world: faint cracks, no light left.
    ctx.strokeStyle = 'rgba(160, 120, 90, 0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.7, y - r * 0.2);
    ctx.lineTo(x - r * 0.1, y + r * 0.1);
    ctx.lineTo(x + r * 0.4, y - r * 0.3);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLightShadow(ctx, world) {
  const { x, y, r } = world;
  ctx.save();
  clipDisc(ctx, x, y, r);
  // Lit limb: warm light from the top-left.
  const lit = ctx.createRadialGradient(x - r * 0.6, y - r * 0.6, 0, x - r * 0.6, y - r * 0.6, r * 1.9);
  lit.addColorStop(0, 'rgba(255, 240, 210, 0.28)');
  lit.addColorStop(0.5, 'rgba(255, 240, 210, 0.05)');
  lit.addColorStop(1, 'rgba(255, 240, 210, 0)');
  ctx.fillStyle = lit;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  // Terminator + night side: darkness creeping from the bottom-right.
  const night = ctx.createLinearGradient(x - r * 0.2, y - r * 0.2, x + r, y + r);
  night.addColorStop(0, 'rgba(2, 4, 10, 0)');
  night.addColorStop(0.55, 'rgba(2, 4, 10, 0.18)');
  night.addColorStop(1, 'rgba(2, 4, 10, 0.6)');
  ctx.fillStyle = night;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  // Night-side lights where a world has people: beacon dots on the dark side.
  if (world.kind === 'garden' || world.kind === 'lava') {
    ctx.fillStyle = world.kind === 'lava' ? 'rgba(255, 150, 40, 0.9)' : 'rgba(255, 220, 140, 0.85)';
    const rng = mulberry32(7);
    for (let i = 0; i < 7; i++) {
      const lx = x + r * 0.15 + rng() * r * 0.6;
      const ly = y + r * 0.1 + rng() * r * 0.55;
      if ((lx - x) ** 2 + (ly - y) ** 2 < r * r * 0.9) {
        ctx.beginPath();
        ctx.arc(lx, ly, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawHalo(ctx, world) {
  const { x, y, r, halo } = world;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, r * 0.85, x, y, r * 1.55);
  g.addColorStop(0, halo + '44');
  g.addColorStop(0.5, halo + '1c');
  g.addColorStop(1, halo + '00');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawWorld(ctx, world, opts = {}) {
  const { x, y, r } = world;
  if (world.lost) ctx.save(), (ctx.globalAlpha = 0.5);
  drawHalo(ctx, world);
  drawSurface(ctx, world);
  drawLightShadow(ctx, world);
  if (world.lost) ctx.restore();
  // Rings for the gas giant, drawn over the disc, tilted.
  if (world.kind === 'giant') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.32);
    ctx.strokeStyle = 'rgba(232, 180, 90, 0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.45, r * 0.34, 0, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232, 180, 90, 0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.62, r * 0.42, 0, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.restore();
    // Two moons.
    for (const [mx, my, mr] of [[x + r * 1.2, y - r * 0.9, 6], [x - r * 1.35, y + r * 0.75, 4]]) {
      const mg = ctx.createRadialGradient(mx - 2, my - 2, 0, mx, my, mr);
      mg.addColorStop(0, '#f0e8d8');
      mg.addColorStop(1, '#8a7a64');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Aurora curtains over the ice world.
  if (world.aurora) {
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = '#7fe0b0';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.9, y - r * 1.15);
    ctx.bezierCurveTo(x - r * 0.4, y - r * 1.5, x + r * 0.2, y - r * 1.1, x + r * 0.9, y - r * 1.35);
    ctx.stroke();
    ctx.strokeStyle = '#4dd0c4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.8, y - r * 0.95);
    ctx.bezierCurveTo(x - r * 0.3, y - r * 1.25, x + r * 0.3, y - r * 0.9, x + r * 0.8, y - r * 1.1);
    ctx.stroke();
    ctx.restore();
  }
  // Derelict hull fragment beside SLAG: broken ring, exposed decks, blinking beacon.
  if (world.derelict) {
    const dx = x + r * 0.9;
    const dy = y + r * 0.85;
    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(0.5);
    ctx.strokeStyle = '#9a8a70';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0.3, Math.PI * 1.6);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(154, 138, 112, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, 6);
    ctx.lineTo(10, -4);
    ctx.stroke();
    ctx.fillStyle = '#ff5a3c';
    ctx.beginPath();
    ctx.arc(0, -12, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Label: name + risk tag, placed clear of the disc.
  if (opts.label !== false) {
    const lx = opts.labelX !== undefined ? opts.labelX : x;
    const ly = opts.labelY !== undefined ? opts.labelY : y - r - 12;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = world.lost ? '#a08a7a' : '#f2e8d5';
    ctx.fillText(world.id, lx, ly);
    ctx.font = '10px monospace';
    ctx.fillStyle = world.lost ? '#c25e1e' : DIM;
    ctx.fillText(world.risk, lx, ly + 13);
    ctx.restore();
  }
}

// ----------------------------------------------------------------- Rust wall
export function drawRustWall(ctx, x0, y0, x1, y1) {
  // A textured orange-brown front eating the map from the right.
  ctx.save();
  const rng = mulberry32(2026);
  const edge = [];
  for (let y = y0; y <= y1; y += 14) {
    edge.push([x0 + Math.sin(y * 0.02) * 10 + (rng() - 0.5) * 8, y]);
  }
  ctx.beginPath();
  ctx.moveTo(edge[0][0], edge[0][1]);
  for (const [ex, ey] of edge) ctx.lineTo(ex, ey);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x1, y0);
  ctx.closePath();
  const g = ctx.createLinearGradient(x0 - 14, 0, x1, 0);
  g.addColorStop(0, 'rgba(194, 94, 30, 0.12)');
  g.addColorStop(0.35, 'rgba(194, 94, 30, 0.55)');
  g.addColorStop(0.7, 'rgba(140, 62, 18, 0.85)');
  g.addColorStop(1, 'rgba(90, 34, 10, 0.95)');
  ctx.fillStyle = g;
  ctx.fill();
  // Hot edge line + drifting embers.
  ctx.strokeStyle = 'rgba(255, 150, 50, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(edge[0][0], edge[0][1]);
  for (const [ex, ey] of edge) ctx.lineTo(ex, ey);
  ctx.stroke();
  for (let i = 0; i < 26; i++) {
    const ex = x0 + rng() * (x1 - x0);
    const ey = y0 + rng() * (y1 - y0);
    ctx.fillStyle = `rgba(255, ${140 + Math.floor(rng() * 70)}, 40, ${0.25 + rng() * 0.5})`;
    ctx.beginPath();
    ctx.arc(ex, ey, 1 + rng() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Vertical label.
  ctx.save();
  ctx.translate(x1 - 16, (y0 + y1) / 2);
  ctx.rotate(Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px monospace';
  ctx.fillStyle = 'rgba(255, 190, 110, 0.9)';
  ctx.fillText('T H E   R U S T', 0, 0);
  ctx.restore();
  ctx.restore();
}

// -------------------------------------------------------------------- panels
export function panel(ctx, x, y, w, h, title) {
  ctx.save();
  ctx.fillStyle = PANEL;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PANEL_BORDER;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  if (title) {
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = AMBER;
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 10, y + 18);
    ctx.strokeStyle = 'rgba(232, 163, 61, 0.35)';
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 24);
    ctx.lineTo(x + w - 10, y + 24);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawTopBar(ctx, state, screenName) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 10, 18, 0.95)';
  ctx.fillRect(0, 0, W, 46);
  ctx.strokeStyle = PANEL_BORDER;
  ctx.beginPath();
  ctx.moveTo(0, 46.5);
  ctx.lineTo(W, 46.5);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px monospace';
  ctx.fillStyle = '#f2e8d5';
  ctx.fillText('SALVAGE ROAD — SV LONGHAUL', 12, 29);
  ctx.font = '12px monospace';
  ctx.fillStyle = DIM;
  ctx.fillText(screenName, 300, 29);
  ctx.textAlign = 'right';
  ctx.font = '12px monospace';
  const res = `FUEL ${state.fuel}/${state.fuelMax} · HULL ${state.hull}% · CREW ${state.crew} · SALVAGE ${state.salvage} · SOL ${state.sol}`;
  ctx.fillStyle = TEXT;
  ctx.fillText(res, W - 12, 29);
  ctx.restore();
}

// ------------------------------------------------------------- cover panels
export function drawLedgerPanel(ctx, state, boarding) {
  const x = 8, y = 54, w = 234, h = 520;
  panel(ctx, x, y, w, h, 'LEDGER');
  let cy = y + 40;
  // Counters: two columns.
  const counters = [
    [`SITES`, `${state.sites}/${state.sitesMax}`],
    [`CONTRACTS`, `${state.contracts}/${state.contractsMax}`],
    [`RELIC`, `${state.relic}/${state.relicMax}`],
    [`RESCUED`, `${state.rescued}/${state.rescuedMax}`],
  ];
  ctx.save();
  ctx.textAlign = 'left';
  for (let i = 0; i < counters.length; i += 2) {
    for (let j = 0; j < 2; j++) {
      const [label, value] = counters[i + j];
      const cx = x + 10 + j * 112;
      ctx.font = '10px monospace';
      ctx.fillStyle = DIM;
      ctx.fillText(label, cx, cy);
      ctx.font = 'bold 17px monospace';
      ctx.fillStyle = label.startsWith('RELIC') ? AMBER_BRIGHT : TEXT;
      ctx.fillText(value, cx, cy + 20);
    }
    cy += 44;
  }
  // Systems visited.
  cy += 8;
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = AMBER;
  ctx.fillText('SYSTEMS — VISITED', x + 10, cy);
  cy += 18;
  const systems = [
    ['CASK', 'CROWN CHART', true],
    ['GALE', 'SCOOP', false],
    ['PALE', 'RUST IN 3 DAYS', false],
    ['TIDEWATER', 'SWELLS', false],
    ['FURNACE', 'RUST IN 5 DAYS', false],
    ['SLAG', 'BOARDING', true],
    ['ORCHARD', 'EVAC SOL 20', false],
    ['HUSK', 'LOST 02:47', false],
  ];
  for (const [name, risk, done] of systems) {
    ctx.font = '11px monospace';
    ctx.fillStyle = done ? '#7fd08a' : TEXT;
    ctx.fillText(done ? '✓' : '○', x + 10, cy);
    ctx.fillStyle = TEXT;
    ctx.fillText(name, x + 28, cy);
    ctx.textAlign = 'right';
    ctx.font = '9px monospace';
    ctx.fillStyle = name === 'HUSK' ? '#c25e1e' : DIM;
    ctx.fillText(risk, x + w - 10, cy);
    ctx.textAlign = 'left';
    cy += 18;
  }
  // Derelict ops: the boarding board — a real state, not a text panel.
  cy += 8;
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = AMBER;
  ctx.fillText(`DERELICT OPS — ${boarding.ship}`, x + 10, cy);
  cy += 20;
  for (const c of boarding.conduits) {
    ctx.font = '10px monospace';
    ctx.fillStyle = DIM;
    ctx.fillText(`${c.id} ${c.name}`, x + 10, cy);
    // Conduit track: a bar that lights when power routes through it.
    const bx = x + 118, bw = 78, bh = 9;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(bx, cy - 8, bw, bh);
    if (c.lit) {
      ctx.fillStyle = '#ffb347';
      ctx.shadowColor = '#ff7a1a';
      ctx.shadowBlur = 6;
      ctx.fillRect(bx, cy - 8, bw, bh);
      ctx.shadowBlur = 0;
    }
    ctx.font = 'bold 10px monospace';
    ctx.fillStyle = c.lit ? '#ffb347' : DIM;
    ctx.fillText(c.lit ? 'LIT' : 'DARK', x + 202, cy);
    cy += 17;
  }
  cy += 4;
  ctx.font = '11px monospace';
  ctx.fillStyle = TEXT;
  ctx.fillText(`AIRLOCK  ${boarding.airlock}`, x + 10, cy);
  ctx.fillStyle = '#ff5a3c';
  ctx.fillText('RUST AT DOOR', x + 118, cy);
  cy += 18;
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = AMBER_BRIGHT;
  ctx.fillText(boarding.action, x + 10, cy);
  // Relic hunt: the Marrow Crown, three fragments across three worlds.
  cy += 24;
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = AMBER;
  ctx.fillText(`RELIC HUNT — ${state.relicName}`, x + 10, cy);
  cy += 18;
  const fragments = [
    ['FRAGMENT 1 — CASK', state.relic >= 1],
    ['FRAGMENT 2 — FURNACE', state.relic >= 2],
    ['FRAGMENT 3 — SLAG', state.relic >= 3],
  ];
  for (const [label, found] of fragments) {
    ctx.font = '11px monospace';
    ctx.fillStyle = found ? '#7fd08a' : TEXT;
    ctx.fillText(found ? '◆' : '◇', x + 10, cy);
    ctx.fillStyle = found ? TEXT : DIM;
    ctx.fillText(label, x + 28, cy);
    ctx.textAlign = 'right';
    ctx.font = 'bold 10px monospace';
    ctx.fillStyle = found ? '#7fd08a' : DIM;
    ctx.fillText(found ? 'SECURED' : 'HUNTING', x + w - 10, cy);
    ctx.textAlign = 'left';
    cy += 17;
  }
  ctx.restore();
}

export function drawRouteTable(ctx, legs) {
  const x = 988, y = 54, w = 284, h = 520;
  panel(ctx, x, y, w, h, 'ROUTE — 10 PRICED LEGS');
  let cy = y + 44;
  ctx.save();
  ctx.textAlign = 'left';
  for (const leg of legs) {
    const dilemmaLeg = leg.n === 1 || leg.n === 5;
    if (dilemmaLeg) {
      ctx.fillStyle = 'rgba(232, 163, 61, 0.12)';
      ctx.fillRect(x + 6, cy - 13, w - 12, 21);
    }
    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = dilemmaLeg ? AMBER_BRIGHT : DIM;
    ctx.fillText(String(leg.n).padStart(2, '0'), x + 10, cy);
    ctx.font = '11px monospace';
    ctx.fillStyle = TEXT;
    ctx.fillText(`${leg.from} → ${leg.to}`, x + 34, cy);
    ctx.textAlign = 'right';
    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = AMBER_BRIGHT;
    ctx.fillText(`${leg.fuel} FUEL`, x + w - 66, cy);
    ctx.font = '10px monospace';
    ctx.fillStyle = DIM;
    ctx.fillText('RIDE 0', x + w - 10, cy);
    ctx.textAlign = 'left';
    cy += 30;
  }
  cy += 6;
  ctx.font = '10px monospace';
  ctx.fillStyle = DIM;
  ctx.fillText('◆ legs 01 + 05 are the dilemma:', x + 10, cy);
  cy += 15;
  ctx.fillText('CASK 14 or FURNACE 16 — not both.', x + 10, cy);
  cy += 22;
  ctx.strokeStyle = 'rgba(232, 163, 61, 0.35)';
  ctx.beginPath();
  ctx.moveTo(x + 10, cy);
  ctx.lineTo(x + w - 10, cy);
  ctx.stroke();
  cy += 20;
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = AMBER;
  ctx.fillText('BURN pays fuel · RIDE pays hull', x + 10, cy);
  cy += 16;
  ctx.font = '10px monospace';
  ctx.fillStyle = DIM;
  ctx.fillText('RIDE THE RUST: 0 FUEL · HULL −16', x + 10, cy);
  cy += 15;
  ctx.fillText('SALVAGE +60 · RUST +1 DAY', x + 10, cy);
  cy += 26;
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = TEXT;
  ctx.fillText('WASD THRUST · SPACE SCAN', x + 10, cy);
  cy += 16;
  ctx.font = '10px monospace';
  ctx.fillStyle = DIM;
  ctx.fillText('E BOARD · R ROVER · ENTER FLY LEG', x + 10, cy);
  cy += 22;
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = AMBER;
  ctx.fillText('ROUTE TOTAL 130 FUEL · TANK 49', x + 10, cy);
  ctx.restore();
}

export function drawLogStrip(ctx, log, x, y, w, h) {
  panel(ctx, x, y, w, h, 'DISCOVERY LOG');
  ctx.save();
  ctx.textAlign = 'left';
  let cy = y + 42;
  const entries = log.slice(-3);
  for (const e of entries) {
    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = AMBER;
    ctx.fillText(`SOL ${e.sol} ${e.time}`, x + 10, cy);
    ctx.font = '11px monospace';
    ctx.fillStyle = TEXT;
    ctx.fillText(e.text, x + 108, cy);
    cy += 20;
  }
  ctx.restore();
}

export function drawDilemma(ctx, x, y, w, h, dilemma) {
  panel(ctx, x, y, w, h, 'THE DECISION');
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px monospace';
  ctx.fillStyle = '#ffe9bd';
  wrapText(ctx, dilemma.line, x + 10, y + 44, w - 20, 17);
  ctx.font = '12px monospace';
  ctx.fillStyle = AMBER_BRIGHT;
  ctx.fillText(dilemma.math, x + 10, y + 78);
  // Two named priced options as separate boxes.
  const bw = (w - 30) / 2;
  const by = y + 88;
  const bh = h - 88 - 8;
  for (let i = 0; i < 2; i++) {
    const opt = i === 0 ? dilemma.burn : dilemma.ride;
    const bx = x + 10 + i * (bw + 10);
    ctx.fillStyle = i === 0 ? 'rgba(77, 208, 196, 0.12)' : 'rgba(194, 94, 30, 0.14)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = i === 0 ? 'rgba(77, 208, 196, 0.6)' : 'rgba(255, 122, 26, 0.6)';
    ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = i === 0 ? TEAL : AMBER_BRIGHT;
    ctx.fillText(`[${i + 1}] ${opt.label} — ${opt.cost}`, bx + 10, by + 20);
    ctx.font = '10px monospace';
    ctx.fillStyle = TEXT;
    ctx.fillText(opt.note, bx + 10, by + 36);
  }
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, cy);
  return cy;
}

// ------------------------------------------------------------------- screens
import { WORLDS, MUSTER } from './worlds.js';
import { drawShip, drawDriftVector } from './ship.js';
import { dilemma } from './salvage.js';
import { createBoarding } from './boarding.js';

/** The cover: map + Rust wall + ship mid-leg + ledger + route table + log + dilemma. */
export function drawMapScreen(ctx, state, ui) {
  drawBackground(ctx);
  drawTopBar(ctx, state, 'CHART — THE MARROW EXPANSE');

  // Route lines across the map, faint amber dashes.
  ctx.save();
  ctx.strokeStyle = 'rgba(232, 163, 61, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 6]);
  const routePts = [
    [MUSTER.x, MUSTER.y],
    [470, 290], [730, 215], [880, 385], [350, 470], [640, 480], [905, 150], [560, 150],
  ];
  ctx.beginPath();
  ctx.moveTo(routePts[0][0], routePts[0][1]);
  for (let i = 1; i < routePts.length; i++) ctx.lineTo(routePts[i][0], routePts[i][1]);
  ctx.stroke();
  ctx.setLineDash([]);
  // The leg being flown, brighter: MUSTER → GALE.
  ctx.strokeStyle = 'rgba(255, 180, 80, 0.75)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 5]);
  ctx.beginPath();
  ctx.moveTo(MUSTER.x, MUSTER.y);
  ctx.lineTo(730, 215);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // The Rust wall eats the map from the right; HUSK sits behind it, dimmed.
  const husk = WORLDS.find((w) => w.id === 'HUSK');
  drawWorld(ctx, husk, { labelX: 905, labelY: 566 });
  drawRustWall(ctx, 905, 54, 980, 574);

  // Muster station marker.
  ctx.save();
  ctx.strokeStyle = '#e8a33d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(MUSTER.x, MUSTER.y, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#e8a33d';
  ctx.beginPath();
  ctx.arc(MUSTER.x, MUSTER.y, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2e8d5';
  ctx.fillText('MUSTER', MUSTER.x, MUSTER.y + 26);
  ctx.restore();

  // Worlds, CASK first so the giant sits under the others where they overlap.
  const order = ['CASK', 'TIDEWATER', 'ORCHARD', 'FURNACE', 'GALE', 'PALE', 'SLAG'];
  for (const id of order) {
    const w = WORLDS.find((v) => v.id === id);
    const labelY = id === 'ORCHARD' ? w.y - w.r - 12 : undefined;
    // SLAG and PALE sit beside the Rust wall: pull their labels left, clear of it.
    const labelX = id === 'SLAG' ? w.x - 25 : id === 'PALE' ? w.x - 20 : undefined;
    drawWorld(ctx, w, { labelY, labelX });
  }

  // SV LONGHAUL mid-leg, thrusting toward GALE, drift vector ahead.
  // The live loop steers her (ui.shipPos); staged shots use the fixed berth.
  const shipX = ui.shipPos ? ui.shipPos.x : 534;
  const shipY = ui.shipPos ? ui.shipPos.y : 267;
  const shipAngle = ui.shipPos ? ui.shipPos.angle : Math.atan2(215 - 330, 730 - 295);
  drawDriftVector(ctx, shipX, shipY, shipAngle, 64);
  drawShip(ctx, shipX, shipY, shipAngle, 1.15);

  drawLedgerPanel(ctx, state, ui.boarding || createBoarding());
  drawRouteTable(ctx, ui.legs);
  drawLogStrip(ctx, state.log, 8, 582, 612, 130);
  drawDilemma(ctx, 628, 582, 644, 130, dilemma());
}

/** The GALE scan: hurricane eye, closing rings, the lane lighting up. */
export function drawScanScreen(ctx, state, ui) {
  drawBackground(ctx);
  drawTopBar(ctx, state, 'SCAN — GALE · STORM EYE');
  const gale = WORLDS.find((w) => w.id === 'GALE');
  const cx = 430, cy = 400, r = 210;
  // The storm, blown up large: surface + halo at scan scale.
  const big = { ...gale, x: cx, y: cy, r };
  drawHalo(ctx, big);
  drawSurface(ctx, big);
  drawLightShadow(ctx, big);
  // Scan rings closing on the eye + sweep line.
  ctx.save();
  for (let i = 1; i <= 4; i++) {
    ctx.strokeStyle = `rgba(77, 208, 196, ${0.7 - i * 0.13})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r * (0.25 + i * 0.2), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 217, 138, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(-0.6) * r * 1.05, cy + Math.sin(-0.6) * r * 1.05);
  ctx.stroke();
  // Blips: contacts found by the sweep.
  ctx.fillStyle = '#ffd98a';
  for (const [bx, by] of [[cx + 90, cy - 60], [cx - 110, cy + 40], [cx + 40, cy + 120]]) {
    ctx.beginPath();
    ctx.arc(bx, by, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Ship holding station at the storm's edge.
  drawShip(ctx, 700, 180, -0.4, 1.1);
  drawDriftVector(ctx, 700, 180, -0.4, 52);

  // Right panel: the scan answers.
  panel(ctx, 920, 60, 352, 400, 'SCAN RESULTS');
  ctx.save();
  ctx.textAlign = 'left';
  let y = 60 + 52;
  ctx.font = 'bold 26px monospace';
  ctx.fillStyle = TEAL;
  ctx.fillText('SCAN 100%', 940, y);
  y += 34;
  ctx.font = 'bold 13px monospace';
  ctx.fillStyle = AMBER_BRIGHT;
  ctx.fillText('SHORTCUT LANE FOUND', 940, y);
  y += 20;
  ctx.font = '12px monospace';
  ctx.fillStyle = TEXT;
  ctx.fillText('−4 FUEL per leg, all legs', 940, y);
  y += 30;
  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = TEAL;
  ctx.fillText('FUEL SCOOP READY', 940, y);
  y += 20;
  ctx.font = '12px monospace';
  ctx.fillStyle = DIM;
  ctx.fillText('scoop the eye on the next pass', 940, y);
  y += 36;
  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = AMBER;
  ctx.fillText('NEXT LEGS — RE-PRICED (LANE)', 940, y);
  y += 24;
  const next = ui.scan.next;
  for (const n of next) {
    ctx.font = '12px monospace';
    ctx.fillStyle = TEXT;
    ctx.fillText(`${n.key} ${n.to}`, 940, y);
    ctx.textAlign = 'right';
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = AMBER_BRIGHT;
    ctx.fillText(`${n.fuel} FUEL`, 1252, y);
    ctx.textAlign = 'left';
    y += 22;
  }
  y += 14;
  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = '#ff8a5c';
  ctx.fillText('CLOCKS', 940, y);
  y += 20;
  ctx.font = '12px monospace';
  ctx.fillStyle = TEXT;
  for (const t of ui.scan.timers) {
    ctx.fillText('· ' + t, 940, y);
    y += 20;
  }
  ctx.restore();

  drawLogStrip(ctx, state.log, 8, 604, 1264, 108);
}

/** The FURNACE rover: lava ridges, beacon tower, fragment secured. */
export function drawRoverScreen(ctx, state, ui) {
  drawBackground(ctx);
  drawTopBar(ctx, state, 'SURFACE OPS — FURNACE · MINERS\u2019 BEACON');
  // FURNACE hangs in the sky, cracked and haloed.
  const sky = { ...WORLDS.find((w) => w.id === 'FURNACE'), x: 1010, y: 150, r: 85 };
  drawHalo(ctx, sky);
  drawSurface(ctx, sky);
  drawLightShadow(ctx, sky);

  // Ground: dark lava field with glowing crack ridges.
  const gy = 380;
  ctx.save();
  const ground = ctx.createLinearGradient(0, gy, 0, H);
  ground.addColorStop(0, '#1c0b06');
  ground.addColorStop(0.4, '#160806');
  ground.addColorStop(1, '#0a0403');
  ctx.fillStyle = ground;
  ctx.fillRect(0, gy, W, H - gy);
  ctx.strokeStyle = 'rgba(255, 122, 26, 0.9)';
  ctx.shadowColor = '#ff7a1a';
  ctx.shadowBlur = 14;
  const rng = mulberry32(4242);
  for (let i = 0; i < 7; i++) {
    ctx.lineWidth = 2 + rng() * 2;
    let px = rng() * W;
    let py = gy + 20 + rng() * 60;
    ctx.beginPath();
    ctx.moveTo(px, py);
    for (let s = 0; s < 4; s++) {
      px += (rng() - 0.5) * 160;
      py += 24 + rng() * 50;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  // Horizon glow.
  const hg = ctx.createLinearGradient(0, gy - 30, 0, gy + 40);
  hg.addColorStop(0, 'rgba(255, 122, 26, 0)');
  hg.addColorStop(0.5, 'rgba(255, 122, 26, 0.18)');
  hg.addColorStop(1, 'rgba(255, 122, 26, 0)');
  ctx.fillStyle = hg;
  ctx.fillRect(0, gy - 30, W, 70);
  // Rock silhouettes and cooling boulders break up the mid-ground.
  const rockRng = mulberry32(777);
  for (let i = 0; i < 8; i++) {
    const rx = rockRng() * W;
    const ry = gy + 60 + rockRng() * 200;
    const rw = 14 + rockRng() * 30;
    ctx.fillStyle = 'rgba(12, 5, 3, 0.9)';
    ctx.beginPath();
    ctx.moveTo(rx - rw, ry);
    ctx.lineTo(rx - rw * 0.4, ry - rw * 0.55);
    ctx.lineTo(rx + rw * 0.5, ry - rw * 0.4);
    ctx.lineTo(rx + rw, ry);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 122, 26, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rx - rw * 0.4, ry - rw * 0.55);
    ctx.lineTo(rx + rw * 0.5, ry - rw * 0.4);
    ctx.stroke();
  }
  ctx.restore();

  // Beacon tower: the miners' light, relit.
  const bx = 880, by = gy + 10;
  ctx.save();
  ctx.strokeStyle = '#c9a25e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(bx - 26, by + 150);
  ctx.lineTo(bx, by);
  ctx.lineTo(bx + 26, by + 150);
  ctx.moveTo(bx - 14, by + 60);
  ctx.lineTo(bx + 14, by + 60);
  ctx.moveTo(bx - 20, by + 110);
  ctx.lineTo(bx + 20, by + 110);
  ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.shadowColor = '#ff7a1a';
  ctx.shadowBlur = 24;
  ctx.beginPath();
  ctx.arc(bx, by - 8, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.font = 'bold 13px monospace';
  ctx.fillStyle = '#ffe9bd';
  ctx.textAlign = 'center';
  ctx.fillText('BEACON RELIT', bx, by + 178);
  ctx.restore();

  // The rover: six wheels, mast lamp, parked at the tower.
  const rx = ui.rover.x, ry = ui.rover.y;
  ctx.save();
  ctx.translate(rx, ry);
  ctx.fillStyle = '#cfc4ae';
  ctx.fillRect(-26, -12, 52, 14);
  ctx.fillStyle = '#5e5648';
  ctx.fillRect(-26, 2, 52, 6);
  ctx.fillStyle = '#2b3a4a';
  ctx.fillRect(8, -22, 14, 12);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(11, -19, 3, 3);
  ctx.fillRect(16, -19, 3, 3);
  ctx.strokeStyle = '#c9a25e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(15, -22);
  ctx.lineTo(15, -32);
  ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(15, -34, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1512';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(-22 + i * 9, 10, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a7a64';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();

  // Result banner + stat line.
  ctx.save();
  ctx.textAlign = 'left';
  panel(ctx, 24, 70, 560, 118, 'FURNACE — ROVER DOWN');
  ctx.font = 'bold 15px monospace';
  ctx.fillStyle = AMBER_BRIGHT;
  ctx.fillText('CROWN FRAGMENT 2 SECURED', 40, 112);
  ctx.font = '13px monospace';
  ctx.fillStyle = TEXT;
  ctx.fillText('CREW RESCUED 6 · RELIC 1 → 2 · RESCUED +24', 40, 138);
  ctx.fillText('SALVAGE +12 · HULL 84 → 72 (−12 LANDING)', 40, 162);
  ctx.restore();

  drawLogStrip(ctx, state.log, 8, 604, 1264, 108);
}

/** The ORCHARD arrival: garden world, 300 souls safe, the run ends. */
export function drawArrivalScreen(ctx, state) {
  drawBackground(ctx);
  drawTopBar(ctx, state, 'ARRIVAL — ORCHARD · EVAC COMPLETE');
  // ORCHARD dominates the frame: garden world, lit limb, halo, oceans.
  const orchard = { ...WORLDS.find((w) => w.id === 'ORCHARD'), x: 640, y: 330, r: 225 };
  drawHalo(ctx, orchard);
  drawSurface(ctx, orchard);
  drawLightShadow(ctx, orchard);
  // Route lines radiating from the garden world.
  ctx.save();
  ctx.strokeStyle = 'rgba(232, 163, 61, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 6]);
  for (const [ex, ey] of [[180, 180], [1100, 200], [240, 560], [1060, 580]]) {
    ctx.beginPath();
    ctx.moveTo(640, 330);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
  // SV LONGHAUL arriving, plume behind her.
  drawDriftVector(ctx, 930, 560, -2.4, 60);
  drawShip(ctx, 930, 560, -2.4, 1.3);

  // End-state banner.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px monospace';
  ctx.fillStyle = '#ffe9bd';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
  ctx.shadowBlur = 8;
  ctx.fillText('ORCHARD OPENS ITS DOORS', 640, 96);
  ctx.fillText('300 SOULS SAFE', 640, 128);
  ctx.shadowBlur = 0;
  ctx.font = '13px monospace';
  ctx.fillStyle = TEXT;
  ctx.fillText('RESCUED 225 → 300 · CONTRACTS 11 → 12 · SITES 37 → 41 · FUEL 12 · SOL 15', 640, 158);
  ctx.font = 'bold 14px monospace';
  ctx.fillStyle = AMBER_BRIGHT;
  ctx.fillText('PRESS R TO FLY AGAIN', 640, 196);
  ctx.restore();

  drawLogStrip(ctx, state.log, 8, 604, 1264, 108);
}
