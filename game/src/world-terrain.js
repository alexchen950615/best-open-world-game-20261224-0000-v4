'use strict';
/* Aurelia Vale — the land itself: one seamless heightfield vale, 2.4 km
   across, from layered noise hills, landmark cones and settlement
   shelves. Ground height, water, roads, regions and every placed prop
   live here so renderer and simulation always agree. */
const WORLD_HALF = 1200, WATER_Y = 3;
const LAKE = { x: 520, z: -40, rx: 430, rz: 300 }, SHRINE_ISLE = { x: 575, z: -70, r: 78 };
function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return function nextRandom() {
    s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
const worldRng = makeRng(20261226);
function clampNum(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function lerpNum(a, b, t) { return a + (b - a) * t; }
function smoothStep(a, b, v) { const t = clampNum((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function dist2d(ax, az, bx, bz) { const dx = ax - bx, dz = az - bz; return Math.sqrt(dx * dx + dz * dz); }
function angleLerp(a, b, t) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
/* Value-noise lattice hashed from integer corners: same vale every visit. */
function latticeHash(ix, iz) {
  let h = (ix * 374761393 + iz * 668265263) | 0;
  h = Math.imul(h ^ (h >> 13), 1274126177);
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}
function valueNoise(x, z, scale) {
  const gx = x / scale, gz = z / scale, ix = Math.floor(gx), iz = Math.floor(gz);
  const fx = gx - ix, fz = gz - iz, sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  return lerpNum(lerpNum(latticeHash(ix, iz), latticeHash(ix + 1, iz), sx),
    lerpNum(latticeHash(ix, iz + 1), latticeHash(ix + 1, iz + 1), sx), sz) * 2 - 1;
}
const LANDMARKS = { // Hearthollow, windmill, dock, shrine, lighthouse, peak…
  village: { x: -120, z: 130 }, windmill: { x: -395, z: -30 }, dock: { x: 140, z: 95 },
  shrine: { x: 575, z: -70 }, lighthouse: { x: 975, z: -430 }, peak: { x: -830, z: -770 },
  skywatch: { x: -545, z: -505 }, ruins: { x: -505, z: -165 }, beacon: { x: -35, z: -565 },
  wood: { x: -715, z: 300 }, heartTree: { x: -735, z: 285 }, dunes: { x: 770, z: 625 },
  oasis: { x: 735, z: 585 }, trapper: { x: 195, z: 770 }, coast: { x: 60, z: 965 },
  spawnHill: { x: -430, z: 445 }, bridge: { x: 95, z: 470 }, standingStones: { x: 330, z: -585 } };
const REGIONS = [
  { id: 'vale', name: 'Hearthollow Vale', sub: 'where roads begin', x: -260, z: 300, r: 520 },
  { id: 'village', name: 'Hearthollow Village', sub: 'fourteen hearths', x: -120, z: 130, r: 300 },
  { id: 'lake', name: 'Glassmere Lake', sub: 'it remembers a crown', x: 520, z: -40, r: 470 },
  { id: 'lighthouse', name: 'Gullcry Lighthouse', sub: 'never gone dark', x: 975, z: -430, r: 300 },
  { id: 'peak', name: 'Frostspire Peak', sub: 'snow in every season', x: -830, z: -770, r: 430 },
  { id: 'ruins', name: 'The Sundered Court', sub: 'mind the Warden', x: -505, z: -165, r: 320 },
  { id: 'wood', name: 'Whisperwood', sub: 'trees lean in', x: -715, z: 300, r: 360 },
  { id: 'dunes', name: 'Amber Dunes', sub: 'a small desert', x: 770, z: 625, r: 400 },
  { id: 'coast', name: 'Southmere Coast', sub: 'gulls and wrecks', x: 60, z: 965, r: 420 },
  { id: 'beacon', name: 'Beacon of the Low Sun', sub: 'dark since the drowning', x: -35, z: -565, r: 300 },
  { id: 'stones', name: 'The Nine Stones', sub: 'older than the vale', x: 330, z: -585, r: 280 },
  { id: 'trapper', name: 'Trapper Camp', sub: 'smoke and pelts', x: 195, z: 770, r: 260 },
  { id: 'skywatch', name: 'Skywatch Tower', sub: 'the whole vale', x: -545, z: -505, r: 260 } ];
/* Flattened shelves so settlements sit level while hills roll around them. */
const SHELVES = [
  { x: -120, z: 130, r: 300, y: 16 }, { x: 140, z: 95, r: 120, y: 9 },
  { x: 975, z: -430, r: 150, y: 26 }, { x: -505, z: -165, r: 210, y: 22 },
  { x: -35, z: -565, r: 150, y: 74 }, { x: 195, z: 770, r: 150, y: 12 },
  { x: 735, z: 585, r: 130, y: 10 }, { x: 330, z: -585, r: 150, y: 30 },
  { x: -430, z: 445, r: 170, y: 34 }, { x: -395, z: -30, r: 120, y: 30 },
  { x: 95, z: 470, r: 110, y: 11 } ];
function coneHeight(x, z, cx, cz, radius, peak) {
  const d = dist2d(x, z, cx, cz);
  if (d >= radius) return 0;
  const t = 1 - d / radius;
  return peak * t * t * (3 - 2 * t) + peak * 0.35 * Math.pow(t, 3);
}
function groundHeight(x, z) {
  let y = 17 + valueNoise(x, z, 620) * 26 + valueNoise(x + 900, z - 400, 260) * 13
    + valueNoise(x - 500, z + 700, 110) * 5 + Math.sin(x * 0.004 + z * 0.0021) * 6;
  y += smoothStep(880, 1250, Math.max(Math.abs(x), Math.abs(z))) * 150; // rim mountains
  y += coneHeight(x, z, LANDMARKS.peak.x, LANDMARKS.peak.z, 560, 300);
  y += coneHeight(x, z, -35, -565, 380, 62) + coneHeight(x, z, -545, -505, 330, 95)
    + coneHeight(x, z, 975, -430, 360, 34);
  const duneT = smoothStep(430, 190, dist2d(x, z, 770, 625));
  if (duneT > 0) y = lerpNum(y, 15 + Math.sin((x * 0.55 + z) * 0.045) * 7 + valueNoise(x, z, 150) * 6, duneT);
  const lakeD = Math.sqrt(((x - LAKE.x) / LAKE.rx) ** 2 + ((z - LAKE.z) / LAKE.rz) ** 2);
  if (lakeD < 1.25) y = lerpNum(-14 + valueNoise(x, z, 180) * 3, y, smoothStep(0.82, 1.22, lakeD));
  const isleD = dist2d(x, z, SHRINE_ISLE.x, SHRINE_ISLE.z);
  if (isleD < SHRINE_ISLE.r + 70) y = Math.max(y, lerpNum(17, -8, smoothStep(18, SHRINE_ISLE.r + 70, isleD)));
  const riverX = 150 + Math.sin(z * 0.004) * 90; // lake drains south to the sea
  if (z > 150 && z < 1010 && Math.abs(x - riverX) < 85) y = lerpNum(-7, y, smoothStep(26, 85, Math.abs(x - riverX)));
  y = lerpNum(y, -16, smoothStep(905, 1080, z + valueNoise(x, 0, 300) * 60)); // Southmere beach
  for (const s of SHELVES) {
    const d = dist2d(x, z, s.x, s.z);
    if (d < s.r) y = lerpNum(s.y + valueNoise(x, z, 90) * 1.6, y, smoothStep(s.r * 0.55, s.r, d));
  }
  return y;
}
function isWaterAt(x, z) { return groundHeight(x, z) < WATER_Y - 0.5; }
function biomeAt(x, z, y) {
  if (y < WATER_Y + 0.7) return 'sand';
  if (dist2d(x, z, 770, 625) < 330 && y < 46) return 'dune';
  if (y > 150) return 'snow';
  if (y > 104) return 'rock';
  if (dist2d(x, z, -715, 300) < 340) return 'deepwood';
  if (dist2d(x, z, -505, -165) < 250) return 'ruin';
  return 'meadow';
}
/* Named routes a traveller could actually follow; lamps line them. */
const ROADS = [
  { pts: [[-430, 445], [-350, 360], [-265, 265], [-190, 195], [-120, 130]] }, // Pilgrim Road
  { pts: [[-120, 130], [-30, 118], [60, 105], [140, 95]] }, // Lakeshore Way
  { pts: [[140, 95], [215, -60], [330, -255], [545, -360], [760, -405], [975, -430]] }, // North Shore
  { pts: [[-120, 130], [-215, 55], [-330, -45], [-430, -120], [-505, -165]] }, // Court Road
  { pts: [[-505, -165], [-390, -320], [-215, -455], [-35, -565]] }, // Beacon Stair
  { pts: [[-505, -165], [-525, -330], [-545, -505]] }, // Skywatch Trail
  { pts: [[-120, 130], [-330, 205], [-545, 260], [-715, 300]] }, // Woodcutter Track
  { pts: [[-120, 130], [-40, 300], [55, 430], [95, 470], [150, 620], [195, 770], [120, 905], [60, 965]] },
  { pts: [[195, 770], [400, 730], [580, 665], [735, 585], [770, 625]] }, // Dune Caravan Route
  { pts: [[-120, 130], [-250, 55], [-395, -30]] }, // Mill Lane
  { pts: [[-35, -565], [150, -590], [330, -585]] } ]; // Stones Path
function roadDistance(x, z) {
  let best = 1e9;
  for (const road of ROADS) for (let i = 0; i < road.pts.length - 1; i++) {
    const [ax, az] = road.pts[i], [bx, bz] = road.pts[i + 1];
    const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz || 1;
    const t = clampNum(((x - ax) * dx + (z - az) * dz) / len2, 0, 1);
    best = Math.min(best, dist2d(x, z, ax + dx * t, az + dz * t));
  }
  return best;
}
/* Every placed thing: kind, position, facing, scale. The renderer draws
   each kind; the simulation knows which block, burn, open or gather. */
const props = [];
function addProp(kind, x, z, opts) {
  const p = Object.assign({ kind, x, z, y: groundHeight(x, z),
    rot: worldRng() * Math.PI * 2, s: 1, seed: worldRng() }, opts || {});
  props.push(p);
  return p;
}
const HOUSES = [ // x, z, facing, wall, roof, scale
  [-205, 55, 0.5, '#f3e2c2', '#b4563a', 1.15], [-160, 205, -0.4, '#f7ecd4', '#a34a34', 1.0],
  [-55, 60, 2.6, '#efe0bd', '#7d8c4f', 1.05], [-30, 215, 3.4, '#f3e2c2', '#b4563a', 0.95],
  [-235, 160, 1.2, '#f9f0da', '#96502f', 1.1], [-90, 15, 0.1, '#efe0bd', '#6f7f8c', 0.9],
  [-185, 275, -1.1, '#f7ecd4', '#b4563a', 1.0], [-15, 140, 4.4, '#f3e2c2', '#7d8c4f', 0.92],
  [-275, 95, 0.9, '#efe0bd', '#a34a34', 1.02], [-130, 300, 5.6, '#f9f0da', '#96502f', 0.88],
  [905, -365, 2.2, '#f7ecd4', '#6f7f8c', 0.95], [225, 735, 0.7, '#e8d3ac', '#8a5a34', 0.9],
  [160, 815, -0.8, '#e8d3ac', '#7d6a4f', 0.85], [-660, 395, 1.8, '#e6dcc0', '#5f7050', 0.9] ];
for (const [hx, hz, rot, wall, roof, s] of HOUSES) addProp('house', hx, hz, { rot, wall, roof, s, solid: 24 * s });
const STALLS = [[-150, 105, 0.4, '#c94f42'], [-92, 102, -0.3, '#3f7d8c'],
  [-150, 168, 2.9, '#d9a441'], [-88, 165, 3.5, '#7d8c4f'], [-118, 82, 0.05, '#8c5a8c']];
for (const [sx, sz, rot, awning] of STALLS) addProp('stall', sx, sz, { rot, awning, solid: 11 });
addProp('well', -120, 132, { solid: 9 });
addProp('windmill', LANDMARKS.windmill.x, LANDMARKS.windmill.z, { rot: 0.7, solid: 20 });
addProp('lighthouse', LANDMARKS.lighthouse.x, LANDMARKS.lighthouse.z, { solid: 17 });
addProp('beacon', LANDMARKS.beacon.x, LANDMARKS.beacon.z, { solid: 13 });
addProp('tower', LANDMARKS.skywatch.x, LANDMARKS.skywatch.z, { solid: 15 });
addProp('heartTree', LANDMARKS.heartTree.x, LANDMARKS.heartTree.z, { solid: 12 });
addProp('shrine', LANDMARKS.shrine.x, LANDMARKS.shrine.z, { solid: 14 });
addProp('bridge', LANDMARKS.bridge.x, LANDMARKS.bridge.z, { rot: 0.32 });
addProp('dock', LANDMARKS.dock.x, LANDMARKS.dock.z, { rot: -1.35 });
addProp('signpost', -118, 150, { rot: 0.4 }); addProp('signpost', 128, 112, { rot: -0.6 });
addProp('signpost', -452, -128, { rot: 1.1 }); addProp('signpost', 205, 745, { rot: 2.4 });
for (let i = 0; i < 14; i++) { // Sundered Court colonnade ring
  const a = (i / 14) * Math.PI * 2;
  addProp('column', -505 + Math.cos(a) * 118, -165 + Math.sin(a) * 118,
    { rot: a, s: i % 4 === 2 ? 0.45 + worldRng() * 0.2 : 1, solid: 7 });
}
for (let i = 0; i < 9; i++) {
  const a = worldRng() * Math.PI * 2, r = 40 + worldRng() * 130;
  addProp(i % 3 ? 'rubble' : 'columnFallen', -505 + Math.cos(a) * r, -165 + Math.sin(a) * r,
    { s: 0.7 + worldRng() * 0.8 });
}
addProp('throne', -505, -225, { rot: 0, solid: 10 });
for (let i = 0; i < 9; i++) { // Nine Stones
  const a = (i / 9) * Math.PI * 2;
  addProp('standingStone', 330 + Math.cos(a) * 62, -585 + Math.sin(a) * 62,
    { rot: a + 0.4, s: 0.85 + worldRng() * 0.5, solid: 6 });
}
for (const [cx, cz] of [[-96, 118], [212, 782], [-688, 338], [700, 618], [-468, -92], [905, -398], [-472, 404]]) {
  addProp('campfire', cx, cz, { solid: 5 });
}
const CHEST_SPOTS = [
  [-505, -238, 'Court Hoard'], [575, -128, 'Shrine Offering'], [-545, -478, 'Skywatch Cache'],
  [735, 640, 'Oasis Cache'], [-735, 238, 'Heart Tree Hollow'], [975, -492, 'Gullcry Stores'],
  [330, -520, 'Stones Offering'], [60, 930, 'Wreck Salvage'], [-395, 28, 'Mill Loft Box'] ];
const chests = CHEST_SPOTS.map(([cx, cz, name], i) =>
  addProp('chest', cx, cz, { id: 'chest' + i, name, solid: 5, opened: false }));
const SHARD_SPOTS = [ // thirty sun shards
  [-372, 322], [-300, 300], [-120, 40], [60, 180], [240, -140], [430, -330], [700, -395],
  [880, -470], [575, -20], [470, 120], [250, 300], [95, 470], [195, 700], [420, 720],
  [650, 560], [820, 700], [60, 900], [-180, 620], [-520, 480], [-735, 330], [-640, 140],
  [-505, -60], [-380, -300], [-160, -480], [-35, -520], [180, -560], [330, -640],
  [-620, -430], [-760, -600], [1020, -300] ];
const shards = SHARD_SPOTS.map(([sx, sz], i) => addProp('shard', sx, sz, { id: 'shard' + i, taken: false }));
for (const road of ROADS) { // road lamps
  let carry = 60;
  for (let i = 0; i < road.pts.length - 1; i++) {
    const [ax, az] = road.pts[i], [bx, bz] = road.pts[i + 1], segLen = dist2d(ax, az, bx, bz);
    for (let d = carry; d < segLen; d += 150) {
      const t = d / segLen, lx = lerpNum(ax, bx, t), lz = lerpNum(az, bz, t);
      const side = (Math.floor(d / 150) % 2) ? 13 : -13;
      const nx = -(bz - az) / segLen, nz = (bx - ax) / segLen;
      if (!isWaterAt(lx + nx * side, lz + nz * side)) addProp('lamp', lx + nx * side, lz + nz * side, {});
    }
    carry = (carry + segLen) % 150;
  }
}
/* Biome dressing by rejection sampling: off roads, out of doorways. */
function scatterProps(kind, count, accept) {
  let placed = 0, guard = count * 30;
  while (placed < count && guard-- > 0) {
    const x = (worldRng() * 2 - 1) * 1130, z = (worldRng() * 2 - 1) * 1130, y = groundHeight(x, z);
    if (dist2d(x, z, -430, 445) < 95 || dist2d(x, z, -120, 150) < 88) continue;
    if (dist2d(x, z, -505, -165) < 150 || !accept(x, z, y)) continue;
    addProp(kind, x, z, { s: 0.75 + worldRng() * 0.65 });
    placed++;
  }
}
const clearOfRoads = (x, z, pad) => roadDistance(x, z) > pad;
const clearOfHouses = (x, z) => HOUSES.every(([hx, hz]) => dist2d(x, z, hx, hz) > 46);
scatterProps('pine', 340, (x, z, y) => y > WATER_Y + 2 && y < 165 && clearOfRoads(x, z, 26)
  && clearOfHouses(x, z) && (biomeAt(x, z, y) === 'deepwood' || y > 55 || worldRng() < 0.3));
scatterProps('oak', 300, (x, z, y) => y > WATER_Y + 2 && y < 95 && biomeAt(x, z, y) !== 'dune'
  && clearOfRoads(x, z, 28) && clearOfHouses(x, z));
scatterProps('birch', 130, (x, z, y) => y > WATER_Y + 2 && y < 80
  && dist2d(x, z, LAKE.x, LAKE.z) < 620 && clearOfRoads(x, z, 24));
scatterProps('palm', 70, (x, z, y) => (dist2d(x, z, 735, 585) < 210
  || (z > 800 && y > WATER_Y && y < 26)) && clearOfRoads(x, z, 20));
scatterProps('cactus', 46, (x, z, y) => biomeAt(x, z, y) === 'dune' && clearOfRoads(x, z, 18));
scatterProps('rock', 190, (x, z, y) => y > WATER_Y - 1 && clearOfRoads(x, z, 17));
scatterProps('bush', 240, (x, z, y) => y > WATER_Y + 1 && y < 110 && clearOfRoads(x, z, 15));
scatterProps('flowers', 320, (x, z, y) => y > WATER_Y + 1.5 && y < 85
  && biomeAt(x, z, y) === 'meadow' && clearOfRoads(x, z, 12));
scatterProps('crystal', 40, (x, z, y) => (dist2d(x, z, -505, -165) < 260 || y > 120) && clearOfRoads(x, z, 14));
scatterProps('herb', 110, (x, z, y) => y > WATER_Y + 1.5 && y < 100 && clearOfRoads(x, z, 11));
const SOLID_PROPS = props.filter(p => p.solid);
function collideWithProps(x, z, radius) {
  for (const p of SOLID_PROPS) {
    const dx = x - p.x, dz = z - p.z, rr = p.solid + radius, d2 = dx * dx + dz * dz;
    if (d2 < rr * rr && d2 > 0.001) {
      const d = Math.sqrt(d2);
      x = p.x + (dx / d) * rr; z = p.z + (dz / d) * rr;
    }
  }
  return [x, z];
}
