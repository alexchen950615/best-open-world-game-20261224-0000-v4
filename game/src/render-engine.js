'use strict';
/* Aurelia Vale — software 3D renderer on a 2D canvas. Terrain quads, road
   ribbons, water, props and actors enter one depth-sorted list, so hills
   and houses occlude correctly. No libraries, no assets: a golden-hour
   storybook palette of cream, terracotta and sage. */
const canvas = document.getElementById('game-canvas'), ctx = canvas.getContext('2d');
let VIEW_W = 1280, VIEW_H = 800;
function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  VIEW_W = Math.round(window.innerWidth * dpr); VIEW_H = Math.round(window.innerHeight * dpr);
  canvas.width = VIEW_W; canvas.height = VIEW_H;
}
window.addEventListener('resize', resizeCanvas); resizeCanvas();
const camera = { x: 0, y: 60, z: 0, yaw: 0.7, pitch: 0.34, dist: 74,
  fx: 0, fy: 0, fz: -1, rx: 1, rz: 0, ux: 0, uy: 1, uz: 0, focal: 700 };
function updateCameraBasis() {
  const cp = Math.cos(camera.pitch), sp = Math.sin(camera.pitch);
  camera.fx = Math.sin(camera.yaw) * cp; camera.fy = -sp; camera.fz = -Math.cos(camera.yaw) * cp;
  camera.rx = Math.cos(camera.yaw); camera.rz = Math.sin(camera.yaw);
  camera.ux = -camera.rz * camera.fy;
  camera.uy = camera.rz * camera.fx - camera.rx * camera.fz;
  camera.uz = camera.rx * camera.fy;
  camera.focal = (VIEW_H / 2) / Math.tan(0.545); // ~62 degree vertical fov
}
function projectPoint(x, y, z) {
  const dx = x - camera.x, dy = y - camera.y, dz = z - camera.z;
  const cz = dx * camera.fx + dy * camera.fy + dz * camera.fz;
  if (cz < 4) return null;
  const s = camera.focal / cz;
  return { x: VIEW_W / 2 + (dx * camera.rx + dz * camera.rz) * s,
    y: VIEW_H / 2 - (dx * camera.ux + dy * camera.uy + dz * camera.uz) * s, s, depth: cz };
}
function depthOf(x, y, z) {
  return (x - camera.x) * camera.fx + (y - camera.y) * camera.fy + (z - camera.z) * camera.fz;
}
function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mixRgb(a, b, t) {
  return [Math.round(lerpNum(a[0], b[0], t)), Math.round(lerpNum(a[1], b[1], t)),
    Math.round(lerpNum(a[2], b[2], t))];
}
function rgbCss(c, alpha) {
  return alpha === undefined ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;
}
/* Clock keyframes: 0 midnight, .25 dawn, .5 noon, .72 golden hour, .83 dusk. */
const SKY_KEYS = [
  { t: 0.00, top: '#101c33', mid: '#1d2f4d', hor: '#3a4a63', fog: '#2c3c55', light: 0.43, warm: 0.94 },
  { t: 0.22, top: '#2c3d63', mid: '#7a6a8c', hor: '#e8a37c', fog: '#c99a7e', light: 0.55, warm: 0.9 },
  { t: 0.30, top: '#5f9fd6', mid: '#a8cdea', hor: '#f7dcb2', fog: '#d9e4dd', light: 0.95, warm: 1.0 },
  { t: 0.50, top: '#4f97d9', mid: '#9fd0ef', hor: '#eaf3e2', fog: '#d7e8e2', light: 1.08, warm: 1.0 },
  { t: 0.66, top: '#5d9fd2', mid: '#b5d3e8', hor: '#fbe3ae', fog: '#e6ddc0', light: 1.02, warm: 1.05 },
  { t: 0.72, top: '#7aa7cf', mid: '#e3cdbd', hor: '#ffc98a', fog: '#f0cf9e', light: 0.98, warm: 1.14 },
  { t: 0.79, top: '#4a5a96', mid: '#b07a8e', hor: '#ff9e66', fog: '#d99a76', light: 0.72, warm: 1.1 },
  { t: 0.86, top: '#1c2a4d', mid: '#3d4470', hor: '#8c5f6e', fog: '#4c4a63', light: 0.42, warm: 0.85 },
  { t: 1.00, top: '#101c33', mid: '#1d2f4d', hor: '#3a4a63', fog: '#2c3c55', light: 0.43, warm: 0.94 },
];
function paletteAt(t) {
  t = ((t % 1) + 1) % 1;
  let a = SKY_KEYS[0], b = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i++) {
    if (t >= SKY_KEYS[i].t && t <= SKY_KEYS[i + 1].t) { a = SKY_KEYS[i]; b = SKY_KEYS[i + 1]; break; }
  }
  const f = (t - a.t) / Math.max(0.0001, b.t - a.t), light = lerpNum(a.light, b.light, f);
  return { top: mixRgb(hexRgb(a.top), hexRgb(b.top), f), mid: mixRgb(hexRgb(a.mid), hexRgb(b.mid), f),
    hor: mixRgb(hexRgb(a.hor), hexRgb(b.hor), f), fog: mixRgb(hexRgb(a.fog), hexRgb(b.fog), f),
    light, warm: lerpNum(a.warm, b.warm, f), night: clampNum(1 - (light - 0.43) / 0.42, 0, 1) };
}
let PAL = paletteAt(0.72);
function shadeColor(hex, mul) {
  const c = hexRgb(hex);
  return rgbCss([clampNum(c[0] * mul * PAL.warm, 0, 255) | 0, clampNum(c[1] * mul, 0, 255) | 0,
    clampNum(c[2] * mul / PAL.warm, 0, 255) | 0]);
}
/* Drawing shorthand for every later file: lit() shades by daylight;
   fill/ink set colour, begin/move/line/close trace a path, paint/trace
   finish it, circ/rectF fill a shape in one call. */
function lit(hex, mul) { return shadeColor(hex, PAL.light * (mul === undefined ? 1 : mul)); }
function circ(x, y, r) { begin(); ctx.arc(x, y, r, 0, 7); paint(); }
function rectF(x, y, w, h) { ctx.fillRect(x, y, w, h); }
function fill(c) { ctx.fillStyle = c; }
function ink(c) { ctx.strokeStyle = c; }
function lineW(w) { ctx.lineWidth = w; }
function begin() { ctx.beginPath(); }
function move(x, y) { ctx.moveTo(x, y); }
function line(x, y) { ctx.lineTo(x, y); }
function close() { ctx.closePath(); }
function paint() { ctx.fill(); }
function trace() { ctx.stroke(); }
function litRgb(c, mul) {
  return [clampNum(c[0] * mul * PAL.light * PAL.warm, 0, 255) | 0,
    clampNum(c[1] * mul * PAL.light, 0, 255) | 0,
    clampNum(c[2] * mul * PAL.light / PAL.warm, 0, 255) | 0];
}
const glowSprite = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,244,214,0.4)');
  grad.addColorStop(0.35, 'rgba(255,244,214,0.13)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  return c;
})();
function drawGlow(x, y, radius, color, alpha) {
  radius = Math.min(radius, 115);
  if (radius < 2 || alpha <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha * 0.6;
  ctx.drawImage(glowSprite, x - radius, y - radius, radius * 2, radius * 2);
  ctx.globalAlpha = alpha * 0.22; fill(color); circ(x, y, radius * 0.16);
  ctx.restore();
}
const STARS = [], CLOUDS = [];
{
  const r = makeRng(777);
  for (let i = 0; i < 160; i++) STARS.push({ a: r() * Math.PI * 2, e: 0.08 + r() * 1.25, s: 0.6 + r() * 1.7, tw: r() * 9 });
  const r2 = makeRng(4242);
  for (let i = 0; i < 18; i++) CLOUDS.push({ x: (r2() * 2 - 1) * 1500, z: (r2() * 2 - 1) * 1500,
    y: 390 + r2() * 200, s: 95 + r2() * 135, drift: 2.2 + r2() * 3.4, seed: r2() * 10 });
}
function drawSky(timeOfDay, tNow) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H * 0.78);
  grad.addColorStop(0, rgbCss(PAL.top)); grad.addColorStop(0.52, rgbCss(PAL.mid));
  grad.addColorStop(0.86, rgbCss(PAL.hor)); grad.addColorStop(1, rgbCss(PAL.fog));
  fill(grad); rectF(0, 0, VIEW_W, VIEW_H);
  const sunA = (timeOfDay - 0.25) * Math.PI * 2;
  const sunElev = Math.sin((timeOfDay - 0.25) / 0.5 * Math.PI) * 0.92;
  const sunP = projectPoint(camera.x + (Math.cos(sunA) * 0.9 - 0.25) * 3000,
    camera.y + sunElev * 3000, camera.z - 0.55 * 3000);
  if (sunP && sunElev > -0.14) {
    const low = clampNum(1 - sunElev, 0, 1);
    drawGlow(sunP.x, sunP.y, 150 + low * 260, '#ffb45e', 0.5 + low * 0.4);
    fill(low > 0.55 ? '#ffd9a0' : '#fff6da'); circ(sunP.x, sunP.y, 30 + low * 17);
  }
  if (PAL.night > 0.08) {
    ctx.save();
    for (const st of STARS) {
      const p = projectPoint(camera.x + Math.sin(st.a) * Math.cos(st.e) * 3000,
        camera.y + Math.sin(st.e) * 3000, camera.z - Math.cos(st.a) * Math.cos(st.e) * 3000);
      if (!p || p.x < 0 || p.x > VIEW_W || p.y < 0 || p.y > VIEW_H * 0.75) continue;
      ctx.globalAlpha = PAL.night * (0.65 + 0.35 * Math.sin(tNow * 2.2 + st.tw));
      fill('#ffffff'); rectF(p.x, p.y, st.s, st.s);
    }
    ctx.restore();
    const moonP = projectPoint(camera.x + 1400, camera.y + 1500, camera.z - 2300);
    if (moonP) {
      drawGlow(moonP.x, moonP.y, 90, '#bcd2ff', 0.35 * PAL.night);
      fill('#f4f0dc'); circ(moonP.x, moonP.y, 26);
      fill(rgbCss(PAL.top)); circ(moonP.x + 11, moonP.y - 6, 22);
    }
  }
  for (const cl of CLOUDS) { // storybook puffs, peach underneath at golden hour
    const wx = (((cl.x + tNow * cl.drift) + 1600) % 3200) - 1600;
    const p = projectPoint(wx, cl.y, cl.z);
    if (!p || p.x < -420 || p.x > VIEW_W + 420 || p.y < -160 || p.y > VIEW_H * 0.72) continue;
    const w = cl.s * p.s;
    if (w < 26) continue;
    const warmMix = clampNum(PAL.warm - 0.82, 0, 0.32);
    const base = mixRgb(mixRgb([255, 252, 246], [255, 196, 150], warmMix * 2.2), PAL.top, PAL.night * 0.72);
    fill(rgbCss(base, 0.8 * (1 - PAL.night * 0.78)));
    for (let i = 0; i < 3; i++) {
      const off = (i / 2 - 0.5) * w * 1.1;
      const pr = w * (0.34 - Math.abs(i - 1) * 0.06);
      begin(); ctx.ellipse(p.x + off, p.y - Math.abs(off) * 0.1, pr, pr * 0.52, 0, 0, 7); paint();
    }
  }
}
const TERRAIN_STEP = 52, heightCache = new Map();
function cachedHeight(gx, gz) {
  const key = gx * 4096 + gz;
  let h = heightCache.get(key);
  if (h === undefined) { h = groundHeight(gx * TERRAIN_STEP, gz * TERRAIN_STEP); heightCache.set(key, h); }
  return h;
}
const BIOME_COLORS = {
  meadow: [[112, 170, 90], [120, 178, 95], [105, 163, 85], [127, 184, 99]],
  deepwood: [[74, 128, 74], [88, 142, 80], [64, 114, 68]],
  sand: [[236, 212, 158], [228, 199, 142], [240, 220, 172]],
  dune: [[240, 199, 128], [232, 184, 108], [247, 212, 148]],
  rock: [[150, 143, 138], [134, 128, 126], [163, 155, 146]],
  snow: [[246, 249, 252], [233, 240, 248], [255, 255, 255]],
  ruin: [[128, 158, 102], [142, 166, 110], [116, 146, 96]],
};
const fillCache = new Map();
function terrainFill(biome, variant, shadeMul, depth) {
  const fogT = clampNum((depth - 650) / 1950, 0, 0.72);
  const key = biome + variant + '|' + Math.round(shadeMul * 14) + '|' + Math.round(fogT * 16)
    + '|' + Math.round(PAL.light * 12) + '|' + Math.round(PAL.warm * 12);
  let f = fillCache.get(key);
  if (!f) {
    if (fillCache.size > 4000) fillCache.clear();
    f = rgbCss(mixRgb(litRgb(BIOME_COLORS[biome][variant % BIOME_COLORS[biome].length], shadeMul), PAL.fog, fogT));
    fillCache.set(key, f);
  }
  return f;
}
function pushTerrainQuads(list, focusX, focusZ) {
  const R = 1520;
  const gx0 = Math.floor((focusX - R) / TERRAIN_STEP), gx1 = Math.ceil((focusX + R) / TERRAIN_STEP);
  const gz0 = Math.floor((focusZ - R) / TERRAIN_STEP), gz1 = Math.ceil((focusZ + R) / TERRAIN_STEP);
  for (let gz = gz0; gz < gz1; gz++) for (let gx = gx0; gx < gx1; gx++) {
    const x = gx * TERRAIN_STEP, z = gz * TERRAIN_STEP;
    const cx = x + TERRAIN_STEP / 2, cz = z + TERRAIN_STEP / 2;
    if ((cx - focusX) ** 2 + (cz - focusZ) ** 2 > R * R) continue;
    const h00 = cachedHeight(gx, gz), h10 = cachedHeight(gx + 1, gz);
    const h01 = cachedHeight(gx, gz + 1), h11 = cachedHeight(gx + 1, gz + 1);
    const hc = (h00 + h10 + h01 + h11) / 4, depth = depthOf(cx, hc, cz);
    if (depth < -60) continue;
    const slopeX = (h10 + h11 - h00 - h01) / (2 * TERRAIN_STEP);
    const slopeZ = (h01 + h11 - h00 - h10) / (2 * TERRAIN_STEP);
    list.push({ depth, kind: 'quad', x, z, h00, h10, h01, h11, biome: biomeAt(cx, cz, hc),
      variant: Math.abs((gx * 31 + gz * 17) % 4),
      shade: clampNum(1.0 - slopeX * 0.42 + slopeZ * 0.14, 0.72, 1.15) });
  }
}
function drawTerrainQuad(q) {
  const s = TERRAIN_STEP;
  const p00 = projectPoint(q.x, q.h00, q.z), p10 = projectPoint(q.x + s, q.h10, q.z);
  const p11 = projectPoint(q.x + s, q.h11, q.z + s), p01 = projectPoint(q.x, q.h01, q.z + s);
  if (!p00 || !p10 || !p11 || !p01) return;
  if (Math.max(p00.x, p10.x, p11.x, p01.x) < -40 || Math.min(p00.x, p10.x, p11.x, p01.x) > VIEW_W + 40) return;
  if (Math.max(p00.y, p10.y, p11.y, p01.y) < -40 || Math.min(p00.y, p10.y, p11.y, p01.y) > VIEW_H + 40) return;
  const f = terrainFill(q.biome, q.variant, q.shade, q.depth);
  fill(f); begin(); move(p00.x, p00.y); line(p10.x, p10.y);
  line(p11.x, p11.y); line(p01.x, p01.y); close(); paint();
  ink(f); lineW(1); trace(); // hide hairline seams
}
function pushRoadSegments(list, focusX, focusZ) {
  for (const road of ROADS) for (let i = 0; i < road.pts.length - 1; i++) {
    const [ax, az] = road.pts[i], [bx, bz] = road.pts[i + 1];
    const segLen = dist2d(ax, az, bx, bz), steps = Math.max(1, Math.round(segLen / 64));
    const nx = -(bz - az) / segLen, nz = (bx - ax) / segLen;
    for (let k = 0; k < steps; k++) {
      const t0 = k / steps, t1 = (k + 1) / steps;
      const mx = lerpNum(ax, bx, (t0 + t1) / 2), mz = lerpNum(az, bz, (t0 + t1) / 2);
      if (dist2d(mx, mz, focusX, focusZ) > 1180) continue;
      const depth = depthOf(mx, groundHeight(mx, mz), mz);
      if (depth < -40) continue;
      list.push({ depth: depth - 1.5, kind: 'road', ax: lerpNum(ax, bx, t0), az: lerpNum(az, bz, t0),
        bx: lerpNum(ax, bx, t1), bz: lerpNum(az, bz, t1), nx, nz });
    }
  }
}
function drawRoadSegment(r) {
  const W2 = 6.8;
  const corners = [[r.ax + r.nx * W2, r.az + r.nz * W2], [r.bx + r.nx * W2, r.bz + r.nz * W2],
    [r.bx - r.nx * W2, r.bz - r.nz * W2], [r.ax - r.nx * W2, r.az - r.nz * W2]];
  const pts = corners.map(([x, z]) => projectPoint(x, groundHeight(x, z) + 0.45, z));
  if (pts.some(p => !p)) return;
  const fogT = clampNum((r.depth - 650) / 1950, 0, 0.7);
  fill(rgbCss(mixRgb(litRgb([199, 169, 119], 1), PAL.fog, fogT), 0.92));
  begin(); move(pts[0].x, pts[0].y);
  for (let i = 1; i < 4; i++) line(pts[i].x, pts[i].y);
  close(); paint();
}
function pushWater(list, focusX, focusZ) {
  if (dist2d(LAKE.x, LAKE.z, focusX, focusZ) < 1700) {
    list.push({ depth: depthOf(LAKE.x, WATER_Y, LAKE.z) - 1, kind: 'lake' });
  }
  for (let z = 170; z < 990; z += 62) {
    const x = 150 + Math.sin(z * 0.004) * 90;
    if (dist2d(x, z, focusX, focusZ) <= 1180) {
      list.push({ depth: depthOf(x, WATER_Y, z) - 1, kind: 'river', z0: z, z1: z + 62 });
    }
  }
  for (let z = 850; z < 1260; z += 58) {
    list.push({ depth: depthOf(focusX, WATER_Y, z + 29) - 1, kind: 'sea', z0: z, z1: z + 58 });
  }
}
function waterFill(depth, alpha) {
  const fogT = clampNum((depth - 650) / 1950, 0, 0.68);
  const base = mixRgb([74, 158, 186], [240, 170, 105], clampNum(PAL.warm - 0.92, 0, 0.3));
  return rgbCss(mixRgb(litRgb(base, 1.02), PAL.fog, fogT), alpha);
}
function drawWater(w, tNow) {
  fill(waterFill(w.depth, 0.96)); begin();
  if (w.kind === 'lake') {
    for (let i = 0; i <= 56; i++) {
      const a = (i / 56) * Math.PI * 2;
      const p = projectPoint(LAKE.x + Math.cos(a) * LAKE.rx, WATER_Y, LAKE.z + Math.sin(a) * LAKE.rz);
      if (!p) return;
      if (i === 0) move(p.x, p.y); else line(p.x, p.y);
    }
    close();
    for (let i = 0; i <= 36; i++) { // island hole
      const a = (i / 36) * Math.PI * 2;
      const p = projectPoint(SHRINE_ISLE.x + Math.cos(a) * (SHRINE_ISLE.r - 6), WATER_Y,
        SHRINE_ISLE.z + Math.sin(a) * (SHRINE_ISLE.r - 6));
      if (!p) return;
      if (i === 0) move(p.x, p.y); else line(p.x, p.y);
    }
    close(); ctx.fill('evenodd');
  } else {
    const pts = w.kind === 'river'
      ? [[150 + Math.sin(w.z0 * 0.004) * 90 - 30, w.z0], [150 + Math.sin(w.z0 * 0.004) * 90 + 30, w.z0],
         [150 + Math.sin(w.z1 * 0.004) * 90 + 30, w.z1], [150 + Math.sin(w.z1 * 0.004) * 90 - 30, w.z1]]
      : [[-1500, w.z0], [1500, w.z0], [1500, w.z1], [-1500, w.z1]];
    const proj = pts.map(([x, z]) => projectPoint(x, WATER_Y, z));
    if (proj.some(p => !p)) return;
    move(proj[0].x, proj[0].y);
    for (let i = 1; i < 4; i++) line(proj[i].x, proj[i].y);
    close(); paint();
  }
}
const particles = [];
function burst(x, y, z, count, color, speed, up, life, size) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, sp = (speed || 26) * (0.3 + Math.random() * 0.9);
    particles.push({ x, y, z, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp,
      vy: (up || 22) * (0.4 + Math.random()), life: (life || 0.8) * (0.6 + Math.random() * 0.8),
      age: 0, color: color || '#ffd98a', size: (size || 2.6) * (0.6 + Math.random() * 0.9) });
  }
  if (particles.length > 900) particles.splice(0, particles.length - 900);
}
function updateAndDrawParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.age += dt;
    if (p.age >= p.life) { particles.splice(i, 1); continue; }
    p.vy -= 30 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    const pr = projectPoint(p.x, p.y, p.z);
    if (!pr) continue;
    ctx.globalAlpha = clampNum(1 - p.age / p.life, 0, 1); fill(p.color);
    circ(pr.x, pr.y, Math.max(1, p.size * pr.s * 0.55));
  }
  ctx.globalAlpha = 1;
}
function drawWeather(weather, tNow) {
  if (weather === 'rain') {
    ink('rgba(190,215,240,0.55)'); lineW(1.6); begin();
    const r = makeRng(31337);
    for (let i = 0; i < 150; i++) {
      const x = (r() * VIEW_W + tNow * 130) % VIEW_W, y = (r() * VIEW_H + tNow * 900) % VIEW_H;
      move(x, y); line(x - 5, y + 17);
    }
    trace(); fill('rgba(70,90,115,0.16)'); rectF(0, 0, VIEW_W, VIEW_H);
  } else if (weather === 'fog' || weather === 'snow') {
    fill('rgba(226,232,228,0.28)'); rectF(0, VIEW_H * 0.35, VIEW_W, VIEW_H * 0.65);
  }
}
