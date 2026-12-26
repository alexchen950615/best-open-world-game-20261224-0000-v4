'use strict';
/* Aurelia Vale — the living vale. One articulated figure rig dresses the
   hero, nine villagers and the bandits; slimes, wolves, skeletons,
   wraiths, golems and the Warden each get their own silhouette. A horse,
   a sailboat and the wildlife complete the cast, all drawn from code. */
function drawFigure(x, y, z, opts) { // heading 0 = north; facing mirrors the rig
  const o = Object.assign({ h: 11.5, tunic: '#3f7d8c', trim: '#e8c96a', skin: '#f2c49b', hair: '#5a3d24',
    hat: null, walkPhase: 0, moving: 0, swing: 0, hurt: 0, facing: 1, backView: false,
    scarf: '#c94f42', shield: false, apron: false }, opts || {});
  const b = projectPoint(x, y, z);
  if (!b) return;
  const s = b.s * (o.h / 11.5), bob = Math.abs(Math.sin(o.walkPhase)) * 1.1 * s * o.moving;
  const hipY = b.y - 5.6 * s - bob, shY = b.y - 9.3 * s - bob, headY = b.y - 11.2 * s - bob;
  drawShadow(x, y, z, 4.6, 0.3);
  const legSwing = Math.sin(o.walkPhase) * 2.6 * s * o.moving;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const footX = b.x + side * 1.5 * s + legSwing * side * o.facing;
    ink(lit('#5a4632')); lineW(Math.max(1.6, 2.3 * s));
    begin(); move(b.x + side * 1.3 * s, hipY); line(footX, b.y - 0.4 * s); trace();
  }
  if (o.backView || o.moving > 0.55) {
    fill(lit(o.scarf, 0.92));
    begin(); move(b.x - 3.1 * s, shY); line(b.x + 3.1 * s, shY);
    line(b.x + 3.9 * s, hipY + 3.4 * s); line(b.x - 3.9 * s, hipY + 3.4 * s); close(); paint();
  }
  fill(o.hurt > 0 ? '#f2f0e6' : lit(o.tunic)); begin();
  move(b.x - 3.3 * s, hipY + 1.2 * s); line(b.x - 2.7 * s, shY);
  line(b.x + 2.7 * s, shY); line(b.x + 3.3 * s, hipY + 1.2 * s); close(); paint();
  if (o.apron) { fill(lit('#f0e6d2')); rectF(b.x - 2.1 * s, shY + 1.2 * s, 4.2 * s, 5.4 * s); }
  if (o.shield && o.backView) {
    fill(lit('#8c5a34')); begin();
    move(b.x - 2.6 * s, shY + 0.8 * s); line(b.x + 2.6 * s, shY + 0.8 * s);
    line(b.x, hipY + 2.8 * s); close(); paint();
  }
  const armSwing = Math.sin(o.walkPhase) * 2 * s * o.moving;
  ink(o.hurt > 0 ? '#f2f0e6' : lit(o.tunic, 0.94)); lineW(Math.max(1.3, 1.8 * s));
  begin(); move(b.x - 2.8 * s, shY + 0.6 * s);
  line(b.x - 4 * s - armSwing * o.facing, hipY + 0.6 * s); trace();
  const swordArm = o.swing > 0;
  const handX = swordArm ? b.x + o.facing * (4.6 + Math.sin(o.swing * Math.PI) * 2.4) * s : b.x + 4 * s + armSwing * o.facing;
  const handY = swordArm ? shY + (1.6 - Math.sin(o.swing * Math.PI) * 3.4) * s : hipY + 0.6 * s;
  begin(); move(b.x + 2.8 * s, shY + 0.6 * s); line(handX, handY); trace();
  if (o.sword) {
    const ang = swordArm ? (-2.2 + o.swing * 3.4) * o.facing : 0.85 * o.facing;
    if (swordArm) { ink('rgba(255,240,205,0.65)'); lineW(Math.max(2, 3.2 * s));
      begin(); ctx.arc(handX, handY, 6.8 * s, -1.6 - 2.2 * o.facing, -1.6 + ang, o.facing < 0); trace(); }
    ink('#e8edf2'); lineW(Math.max(1.1, 1.35 * s));
    begin(); move(handX, handY);
    line(handX + Math.sin(ang) * 6.8 * s, handY - Math.cos(ang) * 6.8 * s); trace();
  }
  fill(lit(o.skin)); circ(b.x, headY, 2.85 * s);
  if (o.hat === 'wide') {
    fill(lit('#d9a441')); begin();
    ctx.ellipse(b.x, headY - 1.7 * s, 5 * s, 1.5 * s, 0, 0, 7); paint();
    begin(); ctx.arc(b.x, headY - 1.7 * s, 2.9 * s, Math.PI, 0); paint();
  } else if (o.hat === 'hood') {
    fill(lit(o.tunic, 0.9));
    begin(); ctx.arc(b.x, headY - 0.4 * s, 3.4 * s, Math.PI * 0.95, Math.PI * 2.05); paint();
  } else if (o.hat === 'cap') {
    fill(lit(o.scarf)); begin(); ctx.arc(b.x, headY - 0.9 * s, 3 * s, Math.PI, 0); paint();
  } else {
    fill(lit(o.hair));
    begin(); ctx.arc(b.x, headY - 0.85 * s, 2.95 * s, Math.PI * 0.92, Math.PI * 2.08); paint();
    if (o.backView) { begin(); ctx.arc(b.x, headY + 0.4 * s, 2.7 * s, 0, Math.PI); paint(); }
  }
}
const NPC_DEFS = [ // nine named villagers with homes and roam radii
  { id: 'mira', name: 'Elder Mira', x: -138, z: 108, tunic: '#7d5a8c', hat: 'wide', hair: '#d8d2c4', home: [-138, 108], roam: 26 },
  { id: 'brom', name: 'Brom the Smith', x: -68, z: 88, tunic: '#8c5a34', apron: true, hair: '#3c2c1e', home: [-68, 88], roam: 18 },
  { id: 'sella', name: 'Sella the Baker', x: -152, z: 182, tunic: '#c96a5e', apron: true, hair: '#7a4a24', home: [-152, 182], roam: 20 },
  { id: 'finn', name: 'Finn the Fisher', x: 122, z: 118, tunic: '#3f7d8c', hat: 'cap', hair: '#2c2118', home: [122, 118], roam: 22 },
  { id: 'wren', name: 'Wren the Herbalist', x: -688, z: 322, tunic: '#5c8a4e', hat: 'hood', hair: '#4a3524', home: [-688, 322], roam: 34 },
  { id: 'oldtam', name: 'Old Tam', x: 918, z: -382, tunic: '#6f7f8c', hat: 'cap', hair: '#c9c2b2', home: [918, -382], roam: 24 },
  { id: 'pella', name: 'Pella the Trapper', x: 212, z: 752, tunic: '#8a6a44', hat: 'hood', hair: '#5a3d24', home: [212, 752], roam: 30 },
  { id: 'joss', name: 'Joss the Miller', x: -372, z: 6, tunic: '#a87f4e', hat: 'wide', hair: '#6b4a2c', home: [-372, 6], roam: 22 },
  { id: 'merchant', name: 'Saffron the Merchant', x: -104, z: 96, tunic: '#b4563a', hat: 'wide', hair: '#2c2118', home: [-104, 96], roam: 16 } ];
function makeNpcs() {
  return NPC_DEFS.map(d => Object.assign({}, d, { y: groundHeight(d.x, d.z),
    heading: Math.random() * 6.28, walkPhase: Math.random() * 9, moving: 0,
    target: null, wait: Math.random() * 4, talked: false }));
}
const ENEMY_TYPES = { // six foe kinds: stats the simulation fights with
  slime: { name: 'Meadow Slime', hp: 3, speed: 34, dmg: 1, xp: 8, gold: [1, 4], aggro: 150 },
  wolf: { name: 'Thorn Wolf', hp: 5, speed: 74, dmg: 1, xp: 14, gold: [2, 6], aggro: 210 },
  skeleton: { name: 'Court Skeleton', hp: 7, speed: 46, dmg: 2, xp: 20, gold: [4, 10], aggro: 190 },
  bandit: { name: 'Dune Bandit', hp: 8, speed: 58, dmg: 2, xp: 24, gold: [8, 18], aggro: 200 },
  wraith: { name: 'Lake Wraith', hp: 6, speed: 52, dmg: 2, xp: 26, gold: [6, 14], aggro: 220 },
  golem: { name: 'Stone Golem', hp: 16, speed: 30, dmg: 3, xp: 44, gold: [12, 26], aggro: 170 } };
const ENEMY_SPAWNS = [
  ['slime', -285, 225], ['slime', -60, 330], ['slime', 180, 260], ['slime', -560, 420],
  ['slime', 330, 60], ['slime', -240, -60], ['wolf', -640, 180], ['wolf', -780, 430],
  ['wolf', -420, -330], ['wolf', 420, -430], ['wolf', -120, -380], ['skeleton', -470, -120],
  ['skeleton', -545, -215], ['skeleton', -505, -95], ['skeleton', 300, -540],
  ['bandit', 640, 690], ['bandit', 830, 560], ['bandit', 560, 760], ['wraith', 380, -190],
  ['wraith', 700, -260], ['wraith', 575, -170], ['golem', -610, -260], ['golem', 250, -620],
  ['wolf', 880, -300], ['bandit', 120, 640], ['slime', 760, 430] ];
function makeEnemies() {
  return ENEMY_SPAWNS.map(([type, x, z], i) => {
    const t = ENEMY_TYPES[type];
    return { id: 'enemy' + i, type, name: t.name, x, z, homeX: x, homeZ: z, y: groundHeight(x, z),
      hp: t.hp, maxHp: t.hp, heading: Math.random() * 6.28, walkPhase: Math.random() * 9,
      moving: 0, hurt: 0, attackCd: 0, state: 'idle', wanderT: Math.random() * 3, dead: false, respawnT: 0 };
  });
}
const BOSS_DEF = { name: 'Vael, Warden of the Sundered Court', x: -505, z: -195, hp: 60 };
function drawEnemy(e, tNow) {
  const b = projectPoint(e.x, e.y, e.z);
  if (!b) return;
  const s = b.s, flip = Math.sin(e.heading - camera.yaw) >= 0 ? 1 : -1, hurt = e.hurt > 0;
  if (e.type === 'slime') {
    drawShadow(e.x, e.y, e.z, 6, 0.26);
    const sq = 1 + Math.sin(tNow * 6 + e.walkPhase) * 0.16 * (0.4 + e.moving);
    fill(hurt ? '#f2f0e6' : lit('#7ec95e')); begin();
    ctx.ellipse(b.x, b.y - 4.6 * s * sq, 7 * s / sq, 5.2 * s * sq, 0, 0, 7); paint();
    fill('#2c4630');
    circ(b.x - 2.2 * s, b.y - 4.8 * s * sq, 0.95 * s); circ(b.x + 2.2 * s, b.y - 4.8 * s * sq, 0.95 * s);
  } else if (e.type === 'wolf') {
    drawShadow(e.x, e.y, e.z, 8, 0.28);
    ink(hurt ? '#f2f0e6' : lit('#6e6258')); lineW(Math.max(1.6, 2.6 * s)); ctx.lineCap = 'round';
    for (const [lx, ph] of [[-5.5, 0], [-3.6, 3.1], [4.4, 3.1], [6.2, 0]]) {
      begin(); move(b.x + lx * s * flip, b.y - 6.4 * s);
      line(b.x + (lx * flip + Math.sin(e.walkPhase * 2.2 + ph) * 2.2 * e.moving) * s, b.y); trace();
    }
    fill(hurt ? '#f2f0e6' : lit('#7d7166')); begin();
    ctx.ellipse(b.x, b.y - 8 * s, 9 * s, 4.6 * s, 0, 0, 7); paint();
    const hx = b.x + flip * 10.5 * s, hy = b.y - 10.6 * s;
    fill(hurt ? '#f2f0e6' : lit('#7d7166')); circ(hx, hy, 3.9 * s);
    begin(); move(hx + flip * 2.6 * s, hy - 1.6 * s);
    line(hx + flip * 7.6 * s, hy + 0.8 * s); line(hx + flip * 2.4 * s, hy + 2.6 * s); close(); paint();
    fill('#e8a33c'); circ(hx + flip * 1.6 * s, hy - 0.8 * s, 0.8 * s);
  } else if (e.type === 'skeleton' || e.type === 'bandit') {
    drawFigure(e.x, e.y, e.z, e.type === 'skeleton'
      ? { tunic: '#d8d2c4', skin: '#efe9da', hair: '#efe9da', scarf: '#8c5a8c', walkPhase: e.walkPhase,
          moving: e.moving, hurt: e.hurt, facing: flip, sword: true, swing: e.swing || 0 }
      : { tunic: '#6e4a3a', hat: 'hood', scarf: '#d9a441', walkPhase: e.walkPhase,
          moving: e.moving, hurt: e.hurt, facing: flip, sword: true, swing: e.swing || 0 });
    if (e.type === 'skeleton' && s > 1.4) {
      const head = projectPoint(e.x, e.y + 11.2, e.z);
      if (head) { fill('#b48ce0');
        circ(head.x - 1.05 * s, head.y, 0.5 * s); circ(head.x + 1.05 * s, head.y, 0.5 * s); }
    }
  } else if (e.type === 'wraith') {
    const hover = 4.5 + Math.sin(tNow * 2.4 + e.walkPhase) * 1.6;
    drawGlow(b.x, b.y - 9 * s, 26 * s, '#8ce0e8', 0.4);
    fill(hurt ? 'rgba(242,240,230,0.95)' : 'rgba(150,205,220,0.82)'); begin();
    move(b.x - 5.4 * s, b.y - hover * s);
    ctx.quadraticCurveTo(b.x - 6.4 * s, b.y - 15 * s, b.x, b.y - 16.4 * s);
    ctx.quadraticCurveTo(b.x + 6.4 * s, b.y - 15 * s, b.x + 5.4 * s, b.y - hover * s);
    for (let i = 0; i < 4; i++) {
      const wx = b.x + (5.4 - i * 3.6) * s;
      ctx.quadraticCurveTo(wx - 1.8 * s, b.y - (hover - 2.6 + Math.sin(tNow * 5 + i * 1.6)) * s, wx - 3.6 * s, b.y - hover * s);
    }
    close(); paint();
    fill('#17303c');
    for (const [ex, ey, erx, ery] of [[-1.9, -12.6, 0.95, 1.5], [1.9, -12.6, 0.95, 1.5]]) {
      begin(); ctx.ellipse(b.x + ex * s, b.y + ey * s, erx * s, ery * s, 0, 0, 7); paint();
    }
  } else if (e.type === 'golem') {
    drawShadow(e.x, e.y, e.z, 11, 0.32);
    const stomp = Math.sin(e.walkPhase) * 1.6 * s * e.moving;
    fill(hurt ? '#f2f0e6' : lit('#8d8578'));
    for (const side of [-1, 1]) {
      rectF(b.x + side * 4.6 * s - 2.8 * s, b.y - 9 * s + stomp * side, 5.6 * s, 9 * s - stomp * side);
      rectF(b.x + side * 10.6 * s - 3.2 * s, b.y - 21 * s - stomp * side, 6.4 * s, 15 * s);
      circ(b.x + side * 10.6 * s, b.y - 5.4 * s - stomp * side, 4 * s);
    }
    begin(); move(b.x - 9.5 * s, b.y - 8 * s); line(b.x - 11 * s, b.y - 23 * s);
    line(b.x + 11 * s, b.y - 23 * s); line(b.x + 9.5 * s, b.y - 8 * s); close(); paint();
    fill(lit('#7a7264')); rectF(b.x - 5.4 * s, b.y - 30 * s, 10.8 * s, 7.6 * s);
    fill('#ffb45e');
    circ(b.x - 2.4 * s, b.y - 26.6 * s, 1.05 * s); circ(b.x + 2.4 * s, b.y - 26.6 * s, 1.05 * s);
    drawGlow(b.x, b.y - 16 * s, 15 * s, '#b48ce0', 0.5);
    fill('#c9a8ec'); begin();
    move(b.x, b.y - 19.4 * s); line(b.x + 2.6 * s, b.y - 16 * s);
    line(b.x, b.y - 12.6 * s); line(b.x - 2.6 * s, b.y - 16 * s); close(); paint();
  }
  if (e.hp < e.maxHp && s > 0.8) {
    const w = 15 * s, topY = b.y - (e.type === 'golem' ? 34 : 17.5) * s;
    fill('rgba(30,20,12,0.72)'); rectF(b.x - w / 2 - 1, topY - 1, w + 2, 4.6);
    fill('#d94f42'); rectF(b.x - w / 2, topY, w * clampNum(e.hp / e.maxHp, 0, 1), 2.6);
  }
}
function drawBoss(boss, tNow) { // Vael: winged stone colossus, ember core
  const b = projectPoint(boss.x, boss.y, boss.z);
  if (!b) return;
  const s = b.s, breathe = Math.sin(tNow * 1.7) * 1.4 * s, flap = Math.sin(tNow * 1.9) * 7 * s;
  drawShadow(boss.x, boss.y, boss.z, 26, 0.36);
  for (const side of [-1, 1]) {
    fill(lit('#6e6258')); begin();
    move(b.x + side * 9 * s, b.y - 52 * s + breathe);
    ctx.quadraticCurveTo(b.x + side * 44 * s, b.y - 86 * s - flap, b.x + side * 66 * s, b.y - 62 * s - flap);
    ctx.quadraticCurveTo(b.x + side * 52 * s, b.y - 52 * s - flap * 0.5, b.x + side * 56 * s, b.y - 34 * s);
    ctx.quadraticCurveTo(b.x + side * 40 * s, b.y - 42 * s, b.x + side * 42 * s, b.y - 22 * s);
    ctx.quadraticCurveTo(b.x + side * 24 * s, b.y - 34 * s, b.x + side * 13 * s, b.y - 30 * s);
    close(); paint();
  }
  const stone = boss.hurt > 0 ? '#f2f0e6' : lit('#8a7a66');
  fill(stone);
  for (const side of [-1, 1]) {
    rectF(b.x + side * 9 * s - 5.4 * s, b.y - 26 * s, 10.8 * s, 26 * s);
    rectF(b.x + side * 20 * s - 6 * s, b.y - 56 * s + breathe, 12 * s, 34 * s);
    circ(b.x + side * 20 * s, b.y - 20 * s, 7.6 * s);
  }
  begin(); move(b.x - 17 * s, b.y - 24 * s);
  line(b.x - 20 * s, b.y - 58 * s + breathe); line(b.x + 20 * s, b.y - 58 * s + breathe);
  line(b.x + 17 * s, b.y - 24 * s); close(); paint();
  const pulse = 0.75 + 0.25 * Math.sin(tNow * (boss.phase2 ? 7 : 3.4));
  drawGlow(b.x, b.y - 44 * s + breathe, 40 * s * pulse, '#ff8a3c', 0.75);
  fill('#ffb45e'); begin();
  move(b.x, b.y - 52 * s + breathe); line(b.x + 6.4 * s, b.y - 44 * s + breathe);
  line(b.x, b.y - 36 * s + breathe); line(b.x - 6.4 * s, b.y - 44 * s + breathe); close(); paint();
  fill('#fff0c8'); circ(b.x, b.y - 44 * s + breathe, 2.6 * s);
  const headY = b.y - 66 * s + breathe;
  fill(stone); rectF(b.x - 9 * s, headY - 7 * s, 18 * s, 15 * s);
  fill(lit('#cfc4ae'));
  for (const side of [-1, 1]) {
    begin(); move(b.x + side * 8 * s, headY - 6 * s);
    ctx.quadraticCurveTo(b.x + side * 19 * s, headY - 15 * s, b.x + side * 21 * s, headY - 26 * s);
    ctx.quadraticCurveTo(b.x + side * 13 * s, headY - 16 * s, b.x + side * 6 * s, headY - 12 * s);
    close(); paint();
  }
  drawGlow(b.x - 4 * s, headY, 13 * s, '#ff8a3c', 0.7);
  drawGlow(b.x + 4 * s, headY, 13 * s, '#ff8a3c', 0.7);
  fill('#ffd98a');
  circ(b.x - 4 * s, headY, 1.9 * s); circ(b.x + 4 * s, headY, 1.9 * s);
  if (boss.phase2) {
    ink('rgba(255,138,60,0.85)'); lineW(Math.max(1.2, 1.8 * s));
    const r = makeRng(666);
    for (let i = 0; i < 5; i++) {
      const sx = b.x + (r() * 30 - 15) * s, sy = b.y - (28 + r() * 28) * s;
      begin(); move(sx, sy); line(sx + (r() * 10 - 5) * s, sy + 12 * s); trace();
    }
  }
}
function drawHorse(h, tNow, riderOpts) {
  const b = projectPoint(h.x, h.y, h.z);
  if (!b) return;
  const s = b.s, flip = Math.sin(h.heading - camera.yaw) >= 0 ? 1 : -1;
  const bodyY = b.y - 13.5 * s + Math.abs(h.speed > 8 ? Math.sin(h.walkPhase * 2.4) : 0) * 1.6 * s;
  drawShadow(h.x, h.y, h.z, 13, 0.3);
  ctx.lineCap = 'round'; ink(lit('#7a4f30')); lineW(Math.max(1.8, 3 * s));
  for (const [lx, ph] of [[-9, 0], [-6.8, 3.1], [7.4, 3.1], [9.8, 0]]) {
    const swing = Math.sin(h.walkPhase * 2.4 + ph) * 5.4 * s * clampNum(h.speed / 90, 0, 1);
    begin(); move(b.x + lx * s * flip, bodyY + 3.4 * s);
    line(b.x + lx * s * flip + swing * flip, b.y - Math.max(0, Math.cos(h.walkPhase * 2.4 + ph)) * 3 * s); trace();
  }
  ink(lit('#4a3220')); lineW(Math.max(1.6, 3.4 * s));
  begin(); move(b.x - flip * 13.4 * s, bodyY - 2.6 * s);
  ctx.quadraticCurveTo(b.x - flip * 19 * s, bodyY + 3 * s + Math.sin(tNow * 3.2) * 1.6 * s,
    b.x - flip * 17.5 * s, bodyY + 11 * s); trace();
  fill(lit('#96613a'));
  for (const [ex, ey, erx, ery] of [[0, 0, 13.6, 5.9], [flip * 10.5, -0.6, 6.4, 6.2], [-flip * 10.5, -0.4, 6.8, 6.4]]) {
    begin(); ctx.ellipse(b.x + ex * s, bodyY + ey * s, erx * s, ery * s, 0, 0, 7); paint();
  }
  const neckX = b.x + flip * 15.5 * s, neckY = bodyY - 7.5 * s;
  fill(lit('#96613a')); begin();
  move(b.x + flip * 9 * s, bodyY - 3 * s); line(neckX - flip * 2 * s, neckY - 5 * s);
  line(neckX + flip * 5.4 * s, neckY - 3.4 * s); line(b.x + flip * 15 * s, bodyY + 2.6 * s); close(); paint();
  begin(); move(neckX - flip * s, neckY - 6 * s);
  line(neckX + flip * 9.6 * s, neckY - 1.4 * s); line(neckX + flip * 9.2 * s, neckY + 2.8 * s);
  line(neckX + flip * 1.5 * s, neckY + 1.4 * s); close(); paint();
  fill(lit('#7a4f30')); begin();
  ctx.ellipse(neckX + flip * 9 * s, neckY + 0.6 * s, 2.4 * s, 2 * s, 0, 0, 7); paint();
  for (const ear of [0, 2.6]) {
    begin(); move(neckX + flip * (ear - 1.4) * s, neckY - 5.6 * s);
    line(neckX + flip * ear * s, neckY - 10.4 * s);
    line(neckX + flip * (ear + 1.8) * s, neckY - 5.2 * s); close(); paint();
  }
  fill('#2c2118'); circ(neckX + flip * 3.4 * s, neckY - 3.4 * s, 0.95 * s);
  fill(lit('#c94f42')); begin();
  move(b.x - 6.4 * s, bodyY - 5.2 * s); line(b.x + 6.4 * s, bodyY - 5.2 * s);
  line(b.x + 5.4 * s, bodyY + 1.6 * s); line(b.x - 5.4 * s, bodyY + 1.6 * s); close(); paint();
  fill(lit('#6b4a2c')); begin();
  ctx.ellipse(b.x, bodyY - 6.2 * s, 5 * s, 2.2 * s, 0, 0, 7); paint();
  if (riderOpts) drawFigure(h.x, h.y + 15.6, h.z, Object.assign({ walkPhase: 0, moving: 0 }, riderOpts));
}
function drawBoat(boat, tNow, riderOpts) {
  const b = projectPoint(boat.x, WATER_Y, boat.z);
  if (!b) return;
  const s = b.s, flip = Math.sin(boat.heading - camera.yaw) >= 0 ? 1 : -1;
  const hullY = b.y + Math.sin(tNow * 1.6 + boat.x * 0.01) * 0.9 * s;
  fill('rgba(255,244,214,0.35)'); begin();
  ctx.ellipse(b.x, hullY + 4.6 * s, 21 * s, 3.6 * s, 0, 0, 7); paint();
  fill(lit('#8a5a34')); begin();
  move(b.x - 19 * s, hullY - 5.4 * s);
  ctx.quadraticCurveTo(b.x, hullY + 5.4 * s, b.x + 19 * s, hullY - 5.4 * s);
  line(b.x + 15.5 * s, hullY - 8.6 * s); line(b.x - 15.5 * s, hullY - 8.6 * s); close(); paint();
  fill(lit('#a87444')); rectF(b.x - 15.5 * s, hullY - 9.8 * s, 31 * s, 2.2 * s);
  fill(lit('#6b4a2c')); rectF(b.x - 1.1 * s, hullY - 40 * s, 2.2 * s, 31 * s);
  const belly = (4.5 + Math.sin(tNow * 2.1) * 1.2) * s * flip;
  fill(lit('#f7ecd4')); begin();
  move(b.x, hullY - 39 * s);
  ctx.quadraticCurveTo(b.x + flip * 13 * s + belly, hullY - 26 * s, b.x + flip * 15.5 * s, hullY - 11 * s);
  line(b.x, hullY - 11 * s); close(); paint();
  fill('#e8a33c'); circ(b.x + flip * 7.4 * s, hullY - 24 * s, 3.6 * s);
  fill(lit('#c94f42')); begin();
  move(b.x, hullY - 40 * s);
  line(b.x + flip * 9 * s, hullY - 38.2 * s + Math.sin(tNow * 6) * 0.8 * s);
  line(b.x, hullY - 36.4 * s); close(); paint();
  if (riderOpts) drawFigure(boat.x, WATER_Y + 6.4, boat.z, Object.assign({ walkPhase: 0, moving: 0 }, riderOpts));
}
function makeWildlife() {
  const r = makeRng(1357), deer = [], birds = [];
  for (let i = 0; i < 7; i++) {
    const x = -650 + r() * 900, z = -350 + r() * 800;
    deer.push({ x, z, y: groundHeight(x, z), heading: r() * 6.28, walkPhase: r() * 9, speed: 0, graze: r() * 4 });
  }
  for (let i = 0; i < 10; i++) {
    birds.push({ cx: -300 + r() * 1100, cz: -450 + r() * 900, r: 120 + r() * 260,
      h: 150 + r() * 130, phase: r() * 9, speed: 0.05 + r() * 0.05 });
  }
  return { deer, birds };
}
function drawDeer(d) {
  const b = projectPoint(d.x, d.y, d.z);
  if (!b) return;
  const s = b.s, flip = Math.sin(d.heading - camera.yaw) >= 0 ? 1 : -1;
  drawShadow(d.x, d.y, d.z, 7, 0.24);
  ink(lit('#a87444')); lineW(Math.max(1.3, 2 * s)); ctx.lineCap = 'round';
  for (const [lx, ph] of [[-5, 0], [-3.4, 3.1], [4, 3.1], [5.6, 0]]) {
    begin(); move(b.x + lx * s * flip, b.y - 7.6 * s);
    line(b.x + (lx * flip + Math.sin(d.walkPhase * 2 + ph) * 2.6 * clampNum(d.speed / 60, 0, 1)) * s, b.y); trace();
  }
  fill(lit('#b98a58')); begin();
  ctx.ellipse(b.x, b.y - 9.6 * s, 8.4 * s, 4.2 * s, 0, 0, 7); paint();
  const hx = b.x + flip * 10.6 * s;
  const hy = b.y - 15.6 * s + (d.speed < 2 ? Math.max(0, Math.sin(d.graze)) * 6.5 * s : 0);
  ink(lit('#b98a58')); lineW(Math.max(1.6, 3 * s));
  begin(); move(b.x + flip * 6.4 * s, b.y - 11.6 * s); line(hx, hy + 1.6 * s); trace();
  fill(lit('#c49a68')); begin();
  ctx.ellipse(hx, hy, 3.6 * s, 2.6 * s, flip * 0.4, 0, 7); paint();
  ink(lit('#8a6a44')); lineW(Math.max(1, 1.3 * s));
  for (const side of [-1, 1]) {
    begin(); move(hx - flip * 1.4 * s, hy - 2.2 * s);
    ctx.quadraticCurveTo(hx - flip * 3.4 * s, hy - 7.6 * s, hx - flip * 2.4 * s + side * 1.6 * s, hy - 11 * s); trace();
  }
  fill('#2c2118'); circ(hx + flip * 1.8 * s, hy - 0.6 * s, 0.75 * s);
}
function drawBirdFlock(birds, tNow) {
  ink(PAL.night > 0.5 ? 'rgba(200,212,235,0.8)' : 'rgba(60,70,85,0.85)');
  lineW(2); ctx.lineCap = 'round';
  for (const bd of birds) {
    const a = bd.phase + tNow * bd.speed;
    const p = projectPoint(bd.cx + Math.cos(a) * bd.r, bd.h + Math.sin(tNow * 0.8 + bd.phase) * 12,
      bd.cz + Math.sin(a) * bd.r);
    if (!p || p.x < -30 || p.x > VIEW_W + 30 || p.y < -30 || p.y > VIEW_H) continue;
    const w = clampNum(9 * p.s, 3, 17), flap = Math.sin(tNow * 9 + bd.phase * 7) * w * 0.42;
    begin(); move(p.x - w, p.y - flap);
    ctx.quadraticCurveTo(p.x - w * 0.4, p.y + w * 0.22, p.x, p.y);
    ctx.quadraticCurveTo(p.x + w * 0.4, p.y + w * 0.22, p.x + w, p.y - flap); trace();
  }
}
function drawFireflies(tNow, focusX, focusZ) {
  if (PAL.night < 0.25) return;
  const r = makeRng(2024);
  for (let i = 0; i < 44; i++) {
    const x = focusX + (r() * 2 - 1) * 420, z = focusZ + (r() * 2 - 1) * 420;
    const p = projectPoint(x, groundHeight(x, z) + 5 + r() * 14 + Math.sin(tNow * 1.3 + i * 2.4) * 2.4, z);
    if (!p || p.x < 0 || p.x > VIEW_W || p.y < 0 || p.y > VIEW_H) continue;
    const tw = Math.max(0, Math.sin(tNow * 2.2 + i * 1.93));
    if (tw >= 0.35) drawGlow(p.x, p.y, 9 * p.s + 4, '#ffe98a', 0.55 * tw * PAL.night);
  }
}
