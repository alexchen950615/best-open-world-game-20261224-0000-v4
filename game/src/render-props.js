'use strict';
/* Aurelia Vale — every placed thing, drawn from code. Houses are true
   prisms with lit windows, the lighthouse wears its stripes, the windmill
   sails turn, lamps and campfires pool warm light after dark. */
function drawShadow(x, y, z, radius, alpha) {
  const p = projectPoint(x, y + 0.4, z);
  if (!p) return;
  fill(`rgba(38,44,30,${alpha === undefined ? 0.28 : alpha})`);
  begin(); ctx.ellipse(p.x, p.y, radius * p.s, radius * p.s * 0.34, 0, 0, 7); paint();
}
function poly3d(points, color) {
  const pts = points.map(([x, y, z]) => projectPoint(x, y, z));
  if (pts.some(p => !p)) return;
  fill(color); begin(); move(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) line(pts[i].x, pts[i].y);
  close(); paint();
}
function rotatedOffset(rot, lx, lz) {
  const c = Math.cos(rot), s = Math.sin(rot);
  return [lx * c - lz * s, lx * s + lz * c];
}
function drawHouse(p, tNow) { // cream walls, terracotta roof, amber windows at night
  const w = 17 * p.s, d = 14 * p.s, wallH = 19 * p.s, roofH = 11 * p.s, y0 = p.y - 1;
  const corner = (lx, ly, lz) => { const [ox, oz] = rotatedOffset(p.rot, lx, lz); return [p.x + ox, y0 + ly, p.z + oz]; };
  drawShadow(p.x, p.y, p.z, w * 1.25);
  const faces = [];
  const wall = (a, b, c, dd, mul, kind) => faces.push({ pts: [a, b, c, dd], mul, kind });
  wall(corner(-w, 0, -d), corner(w, 0, -d), corner(w, wallH, -d), corner(-w, wallH, -d), 0.92, 'wall');
  wall(corner(w, 0, d), corner(-w, 0, d), corner(-w, wallH, d), corner(w, wallH, d), 1.0, 'wall');
  wall(corner(-w, 0, d), corner(-w, 0, -d), corner(-w, wallH, -d), corner(-w, wallH, d), 0.8, 'wall');
  wall(corner(w, 0, -d), corner(w, 0, d), corner(w, wallH, d), corner(w, wallH, -d), 0.86, 'wall');
  faces.push({ pts: [corner(-w, wallH, -d), corner(w, wallH, -d), corner(w, wallH + roofH, 0), corner(-w, wallH + roofH, 0)], mul: 1.0, kind: 'roof' });
  faces.push({ pts: [corner(w, wallH, d), corner(-w, wallH, d), corner(-w, wallH + roofH, 0), corner(w, wallH + roofH, 0)], mul: 0.82, kind: 'roof' });
  faces.push({ pts: [corner(-w, wallH, d), corner(-w, wallH, -d), corner(-w, wallH + roofH, 0)], mul: 0.88, kind: 'wall' });
  faces.push({ pts: [corner(w, wallH, -d), corner(w, wallH, d), corner(w, wallH + roofH, 0)], mul: 0.94, kind: 'wall' });
  for (const f of faces) f.depth = f.pts.reduce((sum, pt) => sum + depthOf(pt[0], pt[1], pt[2]), 0) / f.pts.length;
  faces.sort((a, b) => b.depth - a.depth);
  for (const f of faces) poly3d(f.pts, lit(f.kind === 'roof' ? p.roof : p.wall, f.mul));
  const litWindows = PAL.night > 0.25;
  for (const side of [-1, 1]) {
    const faceDir = rotatedOffset(p.rot, 0, side);
    if ((camera.x - p.x) * faceDir[0] + (camera.z - p.z) * faceDir[1] < 6) continue;
    for (const wx of [-w * 0.55, w * 0.55]) {
      const [ox, oz] = rotatedOffset(p.rot, wx, side * (d + 0.4));
      const win = projectPoint(p.x + ox, y0 + wallH * 0.58, p.z + oz);
      if (!win) continue;
      const ww = 4.6 * p.s * win.s, wh = 6 * p.s * win.s;
      fill(lit('#6b4a2c')); rectF(win.x - ww / 2 - 1.5, win.y - wh / 2 - 1.5, ww + 3, wh + 3);
      fill(litWindows ? '#ffd98a' : lit('#9fc6d8')); rectF(win.x - ww / 2, win.y - wh / 2, ww, wh);
      if (litWindows) drawGlow(win.x, win.y, ww * 1.7, '#ffb45e', 0.36 * PAL.night);
    }
    const [dox, doz] = rotatedOffset(p.rot, 0, side * (d + 0.4));
    const door = projectPoint(p.x + dox, y0 + wallH * 0.34, p.z + doz);
    if (door) {
      const dw = 6.4 * p.s * door.s, dh = wallH * 0.68 * door.s;
      fill(lit('#7a5230')); begin();
      move(door.x - dw / 2, door.y + dh / 2);
      line(door.x - dw / 2, door.y - dh / 2 + dw / 2);
      ctx.arc(door.x, door.y - dh / 2 + dw / 2, dw / 2, Math.PI, 0);
      line(door.x + dw / 2, door.y + dh / 2); close(); paint();
    }
  }
  const [chx, chz] = rotatedOffset(p.rot, w * 0.55, 0);
  const chim = projectPoint(p.x + chx, y0 + wallH + roofH + 4 * p.s, p.z + chz);
  if (chim) {
    fill(lit('#9a8d80'));
    rectF(chim.x - 2.2 * p.s * chim.s, chim.y, 4.4 * p.s * chim.s, 9 * p.s * chim.s);
    if (chim.s > 0.35) {
      fill('rgba(245,242,238,0.5)');
      for (let i = 0; i < 2; i++) {
        const ph = (tNow * 0.24 + i * 0.5 + p.seed) % 1;
        ctx.globalAlpha = 0.42 * (1 - ph);
        circ(chim.x + ph * 26 * chim.s, chim.y - ph * 44 * chim.s, (3.4 + ph * 8) * chim.s);
      }
      ctx.globalAlpha = 1;
    }
  }
}
function drawTree(p, tNow) {
  const b = projectPoint(p.x, p.y, p.z);
  if (!b) return;
  const s = b.s * p.s, sway = Math.sin(tNow * 0.9 + p.seed * 20) * 0.8 * s;
  drawShadow(p.x, p.y, p.z, 11 * p.s, 0.22);
  if (p.kind === 'pine') {
    fill(lit('#6b4a2c')); rectF(b.x - 1.6 * s, b.y - 10 * s, 3.2 * s, 10 * s);
    const greens = ['#3f7a4c', '#4c8a55', '#5c9a5e'];
    for (let i = 0; i < 3; i++) {
      const w = (17 - i * 4.2) * s, yBase = b.y - (8 + i * 9.5) * s;
      fill(lit(greens[i])); begin();
      move(b.x - w + sway * i * 0.4, yBase); line(b.x + w + sway * i * 0.4, yBase);
      line(b.x + sway * (i + 1) * 0.5, yBase - 15 * s); close(); paint();
    }
    if (p.y > 105) {
      fill('rgba(250,252,255,0.85)'); begin();
      move(b.x - 4.5 * s, b.y - 33 * s); line(b.x + 4.5 * s, b.y - 33 * s);
      line(b.x, b.y - 42 * s); close(); paint();
    }
  } else if (p.kind === 'palm') {
    ink(lit('#8a6a44')); lineW(Math.max(1.5, 3 * s));
    begin(); move(b.x, b.y);
    ctx.quadraticCurveTo(b.x + 4 * s, b.y - 18 * s, b.x + 10 * s + sway, b.y - 30 * s); trace();
    const topX = b.x + 10 * s + sway, topY = b.y - 30 * s;
    ink(lit('#4c9a58')); lineW(Math.max(1.2, 2.4 * s));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + p.seed * 6;
      begin(); move(topX, topY);
      ctx.quadraticCurveTo(topX + Math.cos(a) * 11 * s, topY - 6 * s + Math.sin(a) * 3 * s,
        topX + Math.cos(a) * 17 * s, topY + 4 * s + Math.sin(a) * 5 * s); trace();
    }
    fill(lit('#7a5230')); circ(topX, topY + 2.4 * s, 2.2 * s);
  } else {
    const birch = p.kind === 'birch';
    fill(lit(birch ? '#e8e2d4' : '#6b4a2c')); begin();
    move(b.x - 2.2 * s, b.y); line(b.x - 1.1 * s, b.y - 17 * s);
    line(b.x + 1.1 * s, b.y - 17 * s); line(b.x + 2.2 * s, b.y); close(); paint();
    const blobs = [[0, -27, 13.5], [-9, -21, 9.5], [9, -21.5, 10], [-4, -33, 9], [5, -32, 8.5]];
    const cols = birch ? ['#8fc46a', '#a5d47c', '#7ab45c'] : ['#5c9a4e', '#6fae58', '#4c8a44'];
    blobs.forEach(([bx, by, br], i) => {
      fill(lit(cols[i % 3], 0.92 + (i % 3) * 0.09));
      circ(b.x + bx * s + sway, b.y + by * s, br * s);
    });
  }
}
function drawLandmarkProp(p, tNow) {
  const b = projectPoint(p.x, p.y, p.z);
  if (!b) return;
  const s = b.s;
  if (p.kind === 'lighthouse') {
    drawShadow(p.x, p.y, p.z, 22);
    const H = 128;
    for (let i = 0; i < 6; i++) {
      const y0 = b.y - (H * i / 6) * s, y1 = b.y - (H * (i + 1) / 6) * s;
      const w0 = lerpNum(14, 9, i / 6) * s, w1 = lerpNum(14, 9, (i + 1) / 6) * s;
      fill(lit(i % 2 ? '#c94f42' : '#f7f0e0')); begin();
      move(b.x - w0, y0); line(b.x + w0, y0);
      line(b.x + w1, y1); line(b.x - w1, y1); close(); paint();
    }
    const topY = b.y - H * s;
    fill(lit('#4a4238')); rectF(b.x - 12 * s, topY - 3 * s, 24 * s, 3.4 * s);
    const lampLit = PAL.night > 0.12 || G.beaconLit;
    fill(lampLit ? '#ffe9a8' : lit('#b8d4de'));
    rectF(b.x - 6.5 * s, topY - 13 * s, 13 * s, 10 * s);
    fill(lit('#a83a30')); begin();
    move(b.x - 9.5 * s, topY - 13 * s); line(b.x + 9.5 * s, topY - 13 * s);
    line(b.x, topY - 23 * s); close(); paint();
    if (lampLit) {
      drawGlow(b.x, topY - 8 * s, 46 * s, '#ffd98a', 0.55 * Math.max(PAL.night, 0.35));
      if (PAL.night > 0.3) {
        const ba = tNow * 0.45, ex = b.x + Math.cos(ba) * 620 * s, ey = topY - 8 * s + Math.sin(ba) * 60 * s;
        const grad = ctx.createLinearGradient(b.x, topY - 8 * s, ex, ey);
        grad.addColorStop(0, 'rgba(255,233,168,0.34)'); grad.addColorStop(1, 'rgba(255,233,168,0)');
        fill(grad); begin();
        move(b.x, topY - 13 * s); line(ex, ey - 34 * s);
        line(ex, ey + 34 * s); line(b.x, topY - 3 * s); close(); paint();
      }
    }
  } else if (p.kind === 'windmill') {
    drawShadow(p.x, p.y, p.z, 24);
    const H = 62;
    fill(lit('#e9dcc0')); begin();
    move(b.x - 15 * s, b.y); line(b.x - 9 * s, b.y - H * s);
    line(b.x + 9 * s, b.y - H * s); line(b.x + 15 * s, b.y); close(); paint();
    fill(lit('#8a5a34')); begin();
    move(b.x - 12 * s, b.y - H * s); line(b.x + 12 * s, b.y - H * s);
    line(b.x, b.y - (H + 15) * s); close(); paint();
    const hubY = b.y - (H - 4) * s, spin = tNow * 0.55 + p.seed * 6;
    for (let i = 0; i < 4; i++) {
      const a = spin + i * Math.PI / 2, ex = b.x + Math.cos(a) * 40 * s, ey = hubY + Math.sin(a) * 40 * s;
      const px = -Math.sin(a), py = Math.cos(a);
      ink(lit('#6b4a2c')); lineW(Math.max(1.4, 2.6 * s));
      begin(); move(b.x, hubY); line(ex, ey); trace();
      fill(lit('#f7ecd4', 0.98)); begin();
      move(b.x + Math.cos(a) * 9 * s, hubY + Math.sin(a) * 9 * s);
      line(ex, ey); line(ex + px * 9 * s, ey + py * 9 * s);
      line(b.x + Math.cos(a) * 9 * s + px * 9 * s, hubY + Math.sin(a) * 9 * s + py * 9 * s);
      close(); paint();
    }
    fill(lit('#6b4a2c')); circ(b.x, hubY, 3.4 * s);
    fill(PAL.night > 0.25 ? '#ffd98a' : lit('#9fc6d8'));
    rectF(b.x - 3 * s, b.y - 34 * s, 6 * s, 8 * s);
  } else if (p.kind === 'beacon') {
    drawShadow(p.x, p.y, p.z, 20);
    fill(lit('#8d8578')); begin();
    move(b.x - 12 * s, b.y); line(b.x - 7 * s, b.y - 44 * s);
    line(b.x + 7 * s, b.y - 44 * s); line(b.x + 12 * s, b.y); close(); paint();
    ink(lit('#6e665a')); lineW(Math.max(1, 1.6 * s));
    for (let i = 1; i < 4; i++) {
      const yy = b.y - i * 11 * s, ww = lerpNum(11, 7.6, i / 4) * s;
      begin(); move(b.x - ww, yy); line(b.x + ww, yy); trace();
    }
    fill(lit('#4a4238')); rectF(b.x - 11 * s, b.y - 49 * s, 22 * s, 5 * s);
    if (G.beaconLit) {
      const fy = b.y - 49 * s;
      drawGlow(b.x, fy - 10 * s, 80 * s, '#ffb45e', 0.6);
      for (let i = 0; i < 3; i++) {
        const fh = (26 - i * 6) * s * (0.9 + 0.18 * Math.sin(tNow * 9 + i * 2));
        fill(['#e86a2e', '#f49a3c', '#ffd98a'][i]); begin();
        move(b.x - (9 - i * 2.4) * s, fy);
        ctx.quadraticCurveTo(b.x, fy - fh * 1.5, b.x + (9 - i * 2.4) * s, fy);
        close(); paint();
      }
    } else {
      fill(lit('#5a4a38')); rectF(b.x - 7 * s, b.y - 53 * s, 14 * s, 4 * s);
    }
  } else if (p.kind === 'tower') {
    drawShadow(p.x, p.y, p.z, 20);
    const H = 74;
    fill(lit('#a39a8c')); begin();
    move(b.x - 13 * s, b.y); line(b.x - 10 * s, b.y - H * s);
    line(b.x + 10 * s, b.y - H * s); line(b.x + 13 * s, b.y); close(); paint();
    fill(lit('#8d8578'));
    for (let i = 0; i < 5; i++) rectF(b.x + (-12 + i * 5.4) * s, b.y - (H + 6) * s, 3.6 * s, 6 * s);
    rectF(b.x - 13 * s, b.y - (H + 1) * s, 26 * s, 3 * s);
    const wave = Math.sin(tNow * 5.2) * 3 * s;
    ink(lit('#5a4a38')); lineW(Math.max(1.2, 2 * s));
    begin(); move(b.x, b.y - (H + 4) * s); line(b.x, b.y - (H + 26) * s); trace();
    fill(lit('#c94f42')); begin();
    move(b.x, b.y - (H + 26) * s);
    ctx.quadraticCurveTo(b.x + 12 * s, b.y - (H + 24) * s + wave, b.x + 21 * s, b.y - (H + 20) * s + wave);
    ctx.quadraticCurveTo(b.x + 11 * s, b.y - (H + 17) * s, b.x, b.y - (H + 16) * s);
    close(); paint();
    fill(PAL.night > 0.25 ? '#ffd98a' : lit('#5a6a72'));
    rectF(b.x - 3 * s, b.y - 52 * s, 6 * s, 10 * s);
    rectF(b.x - 3 * s, b.y - 30 * s, 6 * s, 10 * s);
  } else if (p.kind === 'heartTree') {
    drawShadow(p.x, p.y, p.z, 30, 0.3);
    fill(lit('#5f4230')); begin();
    move(b.x - 7 * s, b.y);
    ctx.quadraticCurveTo(b.x - 3 * s, b.y - 30 * s, b.x - 16 * s, b.y - 52 * s);
    line(b.x - 9 * s, b.y - 56 * s);
    ctx.quadraticCurveTo(b.x, b.y - 40 * s, b.x + 9 * s, b.y - 56 * s);
    line(b.x + 16 * s, b.y - 52 * s);
    ctx.quadraticCurveTo(b.x + 3 * s, b.y - 30 * s, b.x + 7 * s, b.y);
    close(); paint();
    const blobs = [[0, -74, 34], [-30, -58, 24], [30, -58, 25], [-14, -88, 23], [16, -86, 22]];
    const cols = ['#4c8a44', '#5c9a4e', '#6fae58'];
    blobs.forEach(([bx, by, br], i) => { fill(lit(cols[i % 3])); circ(b.x + bx * s, b.y + by * s, br * s); });
    for (let i = 0; i < 7; i++) { // lanterns strung each spring
      const lx = b.x + (i - 3) * 13 * s;
      const ly = b.y - (52 - Math.abs(i - 3) * 2.4) * s + Math.sin(tNow * 1.6 + i) * 1.6 * s;
      fill(PAL.night > 0.2 ? '#ffd98a' : lit('#e8b45e'));
      circ(lx, ly + 2.4 * s, 2.6 * s);
      if (PAL.night > 0.2) drawGlow(lx, ly + 2.4 * s, 13 * s, '#ffb45e', 0.5 * PAL.night);
    }
  } else if (p.kind === 'shrine') {
    drawShadow(p.x, p.y, p.z, 24);
    fill(lit('#cfc4ae'));
    rectF(b.x - 20 * s, b.y - 4 * s, 40 * s, 4 * s);
    rectF(b.x - 15 * s, b.y - 8 * s, 30 * s, 4 * s);
    fill(lit('#b4563a'));
    for (const side of [-1, 1]) rectF(b.x + side * 13 * s - 2.4 * s, b.y - 40 * s, 4.8 * s, 34 * s);
    fill(lit('#a34a34')); begin();
    move(b.x - 24 * s, b.y - 40 * s);
    ctx.quadraticCurveTo(b.x, b.y - 48 * s, b.x + 24 * s, b.y - 40 * s);
    line(b.x + 24 * s, b.y - 35 * s);
    ctx.quadraticCurveTo(b.x, b.y - 42 * s, b.x - 24 * s, b.y - 35 * s);
    close(); paint();
    const bob = Math.sin(tNow * 1.8) * 1.6 * s, cy = b.y - 17 * s + bob;
    drawGlow(b.x, b.y - 20 * s + bob, 30 * s, '#ffd98a', 0.55);
    fill('#e8c96a'); begin(); // the drowned crown, floating
    move(b.x - 7 * s, cy); line(b.x - 7 * s, cy - 6 * s);
    line(b.x - 3.5 * s, cy - 2.5 * s); line(b.x, cy - 8 * s);
    line(b.x + 3.5 * s, cy - 2.5 * s); line(b.x + 7 * s, cy - 6 * s);
    line(b.x + 7 * s, cy); close(); paint();

  }
}
function drawSmallProp(p, tNow) {
  const b = projectPoint(p.x, p.y, p.z);
  if (!b) return;
  const s = b.s * p.s;
  switch (p.kind) {
    case 'stall': {
      drawShadow(p.x, p.y, p.z, 13);
      fill(lit('#8a5a34')); rectF(b.x - 11 * s, b.y - 9 * s, 22 * s, 9 * s);
      fill(lit('#6b4a2c'));
      rectF(b.x - 11 * s, b.y - 22 * s, 2 * s, 22 * s); rectF(b.x + 9 * s, b.y - 22 * s, 2 * s, 22 * s);
      for (let i = 0; i < 6; i++) {
        fill(lit(i % 2 ? '#f7ecd4' : p.awning)); begin();
        move(b.x + (-13 + i * 4.4) * s, b.y - 22 * s);
        line(b.x + (-8.6 + i * 4.4) * s, b.y - 22 * s);
        line(b.x + (-10.6 + i * 4.4) * s, b.y - 27 * s);
        line(b.x + (-15 + i * 4.4) * s, b.y - 27 * s); close(); paint();
      }
      ['#d94f42', '#e8a33c', '#7ab45c'].forEach((g, i) => {
        fill(lit(g)); circ(b.x + (-5 + i * 5) * s, b.y - 10.6 * s, 2 * s);
      });
      break;
    }
    case 'well': {
      drawShadow(p.x, p.y, p.z, 12);
      fill(lit('#9a9184')); rectF(b.x - 9 * s, b.y - 9 * s, 18 * s, 9 * s);
      fill(lit('#3d6a82')); begin();
      ctx.ellipse(b.x, b.y - 9 * s, 7.6 * s, 2.8 * s, 0, 0, 7); paint();
      fill(lit('#6b4a2c'));
      rectF(b.x - 10 * s, b.y - 24 * s, 2.2 * s, 16 * s); rectF(b.x + 7.8 * s, b.y - 24 * s, 2.2 * s, 16 * s);
      fill(lit('#a34a34')); begin();
      move(b.x - 13 * s, b.y - 23 * s); line(b.x + 13 * s, b.y - 23 * s);
      line(b.x, b.y - 31 * s); close(); paint();
      break;
    }
    case 'bridge': {
      const deckY = Math.max(p.y + 7, WATER_Y + 8.5), c = Math.cos(p.rot), sn = Math.sin(p.rot);
      const corner = (lx, ly, lz) => [p.x + lx * c - lz * sn, deckY + ly, p.z + lx * sn + lz * c];
      poly3d([corner(-34, 0, -9), corner(34, 0, -9), corner(34, 0, 9), corner(-34, 0, 9)], lit('#a97c50'));
      for (const side of [-9, 9]) {
        poly3d([corner(-34, 0, side), corner(34, 0, side), corner(34, -3, side), corner(-34, -3, side)], lit('#8a5a34'));
        const a = projectPoint(...corner(-34, 6.4, side)), bb = projectPoint(...corner(34, 6.4, side));
        if (a && bb) {
          ink(lit('#7a5230')); lineW(Math.max(1.4, 2 * a.s));
          begin(); move(a.x, a.y); line(bb.x, bb.y); trace();
        }
      }
      for (const side of [-26, 26]) for (const lz of [-8, 8]) {
        poly3d([corner(side - 4, -deckY + WATER_Y - 2, lz), corner(side + 4, -deckY + WATER_Y - 2, lz),
          corner(side + 4, 0, lz), corner(side - 4, 0, lz)], lit('#9a9184'));
      }
      break;
    }
    case 'dock': {
      const c = Math.cos(p.rot), sn = Math.sin(p.rot);
      const corner = (lx, ly, lz) => [p.x + lx * c - lz * sn, WATER_Y + 3.4 + ly, p.z + lx * sn + lz * c];
      poly3d([corner(-6, 0, -8), corner(46, 0, -8), corner(46, 0, 8), corner(-6, 0, 8)], lit('#a97c50'));
      for (const lx of [2, 20, 42]) for (const lz of [-8, 8]) {
        const post = projectPoint(...corner(lx, 0, lz));
        if (post) { fill(lit('#6b4a2c')); rectF(post.x - 1.3 * post.s, post.y - 3 * post.s, 2.6 * post.s, 9 * post.s); }
      }
      break;
    }
    case 'column': {
      drawShadow(p.x, p.y, p.z, 9 * p.s);
      const H = 46 * p.s;
      fill(lit('#cfc4ae'));
      rectF(b.x - 5.4 * s, b.y - 3.4 * s, 10.8 * s, 3.4 * s);
      rectF(b.x - 4 * s, b.y - H, 8 * s, H - 3 * s);
      if (p.s > 0.8) { fill(lit('#b8ab90')); rectF(b.x - 5.6 * s, b.y - H - 4 * s, 11.2 * s, 4 * s); }
      break;
    }
    case 'columnFallen': {
      ctx.save(); ctx.translate(b.x, b.y - 3.4 * s); ctx.rotate(p.rot * 0.16);
      fill(lit('#cfc4ae')); rectF(-19 * s, -3.4 * s, 38 * s, 6.8 * s);
      ctx.restore();
      break;
    }
    case 'rubble': {
      fill(lit('#b8ab90'));
      const r = makeRng(Math.floor(p.seed * 1e6) + 9);
      for (let i = 0; i < 4; i++) {
        const rx = b.x + (r() * 16 - 8) * s, ry = b.y - r() * 3 * s, rr = (2.6 + r() * 3.4) * s;
        begin(); move(rx - rr, ry); line(rx - rr * 0.3, ry - rr);
        line(rx + rr * 0.7, ry - rr * 0.6); line(rx + rr, ry); close(); paint();
      }
      break;
    }
    case 'throne': {
      drawShadow(p.x, p.y, p.z, 14);
      fill(lit('#8d8578')); rectF(b.x - 9 * s, b.y - 26 * s, 18 * s, 26 * s);
      fill(lit('#7a3a3a')); rectF(b.x - 5 * s, b.y - 23 * s, 10 * s, 17 * s);
      fill(lit('#cfc4ae')); rectF(b.x - 11 * s, b.y - 6 * s, 22 * s, 6 * s);

      break;
    }
    case 'standingStone': {
      drawShadow(p.x, p.y, p.z, 8 * p.s);
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.sin(p.seed * 40) * 0.09);
      fill(lit('#9a9184')); begin();
      move(-4.6 * s, 0); line(-3.6 * s, -30 * s);
      ctx.quadraticCurveTo(0, -35 * s, 3.8 * s, -30 * s); line(4.8 * s, 0);
      close(); paint();
      ctx.restore();
      break;
    }
    case 'campfire': {
      drawShadow(p.x, p.y, p.z, 9, 0.2);
      fill(lit('#8d8578'));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        circ(b.x + Math.cos(a) * 6.4 * s, b.y - 1.2 * s + Math.sin(a) * 2 * s, 2 * s);
      }
      ink(lit('#5a3c22')); lineW(Math.max(1.6, 2.6 * s));
      begin(); move(b.x - 5 * s, b.y); line(b.x + 4 * s, b.y - 3.4 * s); trace();
      begin(); move(b.x + 5 * s, b.y); line(b.x - 4 * s, b.y - 3.4 * s); trace();
      drawGlow(b.x, b.y - 7 * s, 34 * s, '#ffb45e', 0.5 * (0.55 + PAL.night * 0.65));
      for (let i = 0; i < 3; i++) {
        const fh = (15 - i * 3.6) * s * (0.88 + 0.2 * Math.sin(tNow * 10 + i * 2.4 + p.seed * 9));
        fill(['#e86a2e', '#f49a3c', '#ffd98a'][i]); begin();
        move(b.x - (4.6 - i * 1.3) * s, b.y - 2 * s);
        ctx.quadraticCurveTo(b.x + Math.sin(tNow * 7 + i) * 1.6 * s, b.y - fh * 1.35,
          b.x + (4.6 - i * 1.3) * s, b.y - 2 * s);
        close(); paint();
      }
      break;
    }
    case 'chest': {
      drawShadow(p.x, p.y, p.z, 8);
      fill(lit('#7a5230')); rectF(b.x - 6.4 * s, b.y - 6.4 * s, 12.8 * s, 6.4 * s);
      fill(lit(p.opened ? '#5a3c22' : '#8a5f36')); begin();
      if (p.opened) {
        move(b.x - 6.4 * s, b.y - 6.4 * s); line(b.x - 9.4 * s, b.y - 13 * s);
        line(b.x - 3 * s, b.y - 14.6 * s); line(b.x, b.y - 7 * s);
      } else {
        move(b.x - 6.4 * s, b.y - 6.4 * s);
        ctx.quadraticCurveTo(b.x, b.y - 12.4 * s, b.x + 6.4 * s, b.y - 6.4 * s);
      }
      close(); paint();
      fill('#e8c96a'); rectF(b.x - 1.5 * s, b.y - 7.4 * s, 3 * s, 4.4 * s);
      if (!p.opened) drawGlow(b.x, b.y - 7 * s, 13 * s, '#ffd98a', 0.3 + 0.16 * Math.sin(tNow * 3 + p.seed * 8));
      break;
    }
    case 'shard': {
      if (p.taken) break;
      const bob = Math.sin(tNow * 2.4 + p.seed * 30) * 1.8 * s;
      drawGlow(b.x, b.y - 8 * s + bob, 15 * s, '#ffd98a', 0.55);
      fill('#ffdf8e'); begin();
      move(b.x, b.y - 15 * s + bob); line(b.x + 3.6 * s, b.y - 8 * s + bob);
      line(b.x, b.y - 1.6 * s + bob); line(b.x - 3.6 * s, b.y - 8 * s + bob);
      close(); paint();
      break;
    }
    case 'lamp': {
      fill(lit('#4a4238'));
      rectF(b.x - s, b.y - 17 * s, 2 * s, 17 * s);
      rectF(b.x - 3.2 * s, b.y - 21.6 * s, 6.4 * s, 1.8 * s);
      const lampOn = PAL.night > 0.18;
      fill(lampOn ? '#ffe9a8' : lit('#c8d8de'));
      rectF(b.x - 2.4 * s, b.y - 19.8 * s, 4.8 * s, 5.6 * s);
      if (lampOn) drawGlow(b.x, b.y - 17 * s, 24 * s, '#ffb45e', 0.5 * PAL.night);
      break;
    }
    case 'signpost': {
      fill(lit('#6b4a2c')); rectF(b.x - 1.2 * s, b.y - 15 * s, 2.4 * s, 15 * s);
      fill(lit('#a97c50')); begin();
      move(b.x - 9 * s, b.y - 15 * s); line(b.x + 6 * s, b.y - 15 * s);
      line(b.x + 10 * s, b.y - 12.4 * s); line(b.x + 6 * s, b.y - 9.8 * s);
      line(b.x - 9 * s, b.y - 9.8 * s); close(); paint();
      break;
    }
    case 'rock': {
      drawShadow(p.x, p.y, p.z, 8 * p.s, 0.2);
      fill(lit('#9a9184')); begin();
      move(b.x - 8 * s, b.y); line(b.x - 5 * s, b.y - 8 * s);
      line(b.x + s, b.y - 11 * s); line(b.x + 7 * s, b.y - 6 * s);
      line(b.x + 8.6 * s, b.y); close(); paint();
      break;
    }
    case 'bush': {
      const cols = ['#4c8a44', '#5c9a4e', '#6fae58'];
      [[-4.4, -4, 5], [4.4, -4.4, 5.4], [0, -7.4, 6]].forEach(([bx, by, br], i) => {
        fill(lit(cols[i])); circ(b.x + bx * s, b.y + by * s, br * s);
      });
      break;
    }
    case 'flowers': {
      const cols = ['#e86a8c', '#f2f0f0', '#e8c96a', '#b48ce0'];
      const r = makeRng(Math.floor(p.seed * 1e6) + 3);
      ink(lit('#5c9a4e')); lineW(Math.max(1, 1.2 * s));
      for (let i = 0; i < 6; i++) {
        const fx = b.x + (r() * 17 - 8.5) * s, fy = b.y - (3 + r() * 4.4) * s;
        begin(); move(fx, b.y); line(fx, fy); trace();
        fill(lit(cols[i % 4])); circ(fx, fy, 1.55 * s);
      }
      break;
    }
    case 'crystal': {
      drawGlow(b.x, b.y - 7 * s, 15 * s, '#b48ce0', 0.32);
      for (const [ox, h, w, col] of [[0, 15, 3.6, '#9a6ad8'], [-5, 9, 2.6, '#7a4ab8'], [5, 11, 2.9, '#b48ce0']]) {
        fill(lit(col, 1.05)); begin();
        move(b.x + (ox - w) * s, b.y); line(b.x + ox * s, b.y - h * s);
        line(b.x + (ox + w) * s, b.y); close(); paint();
      }
      break;
    }
    case 'cactus': {
      drawShadow(p.x, p.y, p.z, 7 * p.s, 0.18);
      fill(lit('#4c8a58'));
      for (const [ex, ey, erx, ery] of [[0, -9, 3.6, 9.4], [-6, -8, 2.2, 5.4], [6, -11, 2.2, 6.4]]) {
        begin(); ctx.ellipse(b.x + ex * s, b.y + ey * s, erx * s, ery * s, 0, 0, 7); paint();
      }
      fill(lit('#e86a8c')); circ(b.x, b.y - 18.6 * s, 1.8 * s);
      break;
    }
    case 'herb': {
      if (p.gathered) break;
      ink(lit('#4c9a58')); lineW(Math.max(1, 1.4 * s));
      for (let i = -2; i <= 2; i++) {
        begin(); move(b.x, b.y);
        ctx.quadraticCurveTo(b.x + i * 2.2 * s, b.y - 4.4 * s, b.x + i * 3.4 * s, b.y - 7.6 * s); trace();
      }
      fill('#b48ce0'); circ(b.x, b.y - 8.6 * s, 1.5 * s);
      break;
    }
    default: break;
  }
}
const LANDMARK_KINDS = new Set(['lighthouse', 'windmill', 'beacon', 'tower', 'heartTree', 'shrine']);
const TREE_KINDS = new Set(['pine', 'oak', 'birch', 'palm']);
function drawProp(p, tNow) {
  if (p.kind === 'house') drawHouse(p, tNow);
  else if (TREE_KINDS.has(p.kind)) drawTree(p, tNow);
  else if (LANDMARK_KINDS.has(p.kind)) drawLandmarkProp(p, tNow);
  else drawSmallProp(p, tNow);
}
