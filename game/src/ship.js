// SV LONGHAUL — a salvage tug with a tow rig. The ship is a known silhouette: a
// shaded hull, two tow arms trailing a cable, lit windows, an amber engine plume
// with particles, and a visible drift vector showing where thrust is taking her.
export function drawShip(ctx, x, y, angle, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Engine plume: layered gradient + particles, 2x the hull length behind.
  const plume = ctx.createLinearGradient(-14, 0, -64, 0);
  plume.addColorStop(0, 'rgba(255, 190, 90, 0.95)');
  plume.addColorStop(0.4, 'rgba(255, 122, 26, 0.55)');
  plume.addColorStop(1, 'rgba(255, 122, 26, 0)');
  ctx.fillStyle = plume;
  ctx.beginPath();
  ctx.moveTo(-12, -5);
  ctx.lineTo(-62, 0);
  ctx.lineTo(-12, 5);
  ctx.closePath();
  ctx.fill();
  const plumeDots = [[-26, -3], [-34, 2], [-42, -1], [-50, 3], [-30, 4]];
  ctx.fillStyle = 'rgba(255, 210, 130, 0.9)';
  for (const [dx, dy] of plumeDots) {
    ctx.beginPath();
    ctx.arc(dx, dy, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tow rig: two arms trailing back, cable sagging between them.
  ctx.strokeStyle = '#c9a25e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-8, -8);
  ctx.lineTo(-26, -20);
  ctx.moveTo(-8, 8);
  ctx.lineTo(-26, 20);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(201, 162, 94, 0.65)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-26, -20);
  ctx.quadraticCurveTo(-34, 0, -26, 20);
  ctx.stroke();
  // Tow hook glow at the cable's belly.
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(-34, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Hull: shaded tug body, lit edge on the sun side, dark keel.
  const hullGrad = ctx.createLinearGradient(0, -9, 0, 9);
  hullGrad.addColorStop(0, '#f2ede2');
  hullGrad.addColorStop(0.55, '#cfc4ae');
  hullGrad.addColorStop(1, '#5e5648');
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.lineTo(12, -8);
  ctx.lineTo(-12, -9);
  ctx.lineTo(-18, -4);
  ctx.lineTo(-18, 4);
  ctx.lineTo(-12, 9);
  ctx.lineTo(12, 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(20, 16, 10, 0.6)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Bridge + lit windows.
  ctx.fillStyle = '#2b3a4a';
  ctx.fillRect(6, -5, 8, 10);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(8, -3, 2, 2);
  ctx.fillRect(11, -3, 2, 2);
  ctx.fillRect(8, 1, 2, 2);
  ctx.fillRect(11, 1, 2, 2);

  // Amber running light on the nose.
  ctx.fillStyle = '#ff9a2e';
  ctx.beginPath();
  ctx.arc(24, 0, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** The drift vector: a dashed amber line ahead of the ship with an arrowhead. */
export function drawDriftVector(ctx, x, y, angle, length = 56) {
  const ex = x + Math.cos(angle) * length;
  const ey = y + Math.sin(angle) * length;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 180, 80, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(angle) * 30, y + Math.sin(angle) * 30);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255, 180, 80, 0.9)';
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  ctx.lineTo(ex - Math.cos(angle - 0.45) * 9, ey - Math.sin(angle - 0.45) * 9);
  ctx.lineTo(ex - Math.cos(angle + 0.45) * 9, ey - Math.sin(angle + 0.45) * 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
