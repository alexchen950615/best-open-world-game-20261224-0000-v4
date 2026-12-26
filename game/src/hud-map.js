'use strict';
/* Aurelia Vale — heads-up display and the parchment map. Hearts, stamina
   and magic top-left; compass across the top; quest tracker top-right;
   rotating minimap bottom-right; full hand-inked map (M) whose fog lifts
   as the vale is discovered. */
function roundRectPath(x, y, w, h, r) {
  begin(); move(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); close();
}
function hudPlate(x, y, w, h) {
  roundRectPath(x, y, w, h, 9); fill('rgba(38,26,15,0.78)'); paint();
  ink('rgba(201,164,92,0.9)'); lineW(1.8); trace();
}
function drawHeart(x, y, size, color) {
  begin(); move(x, y + size * 0.95);
  ctx.bezierCurveTo(x - size * 1.25, y + size * 0.1, x - size * 0.72, y - size * 0.95, x, y - size * 0.28);
  ctx.bezierCurveTo(x + size * 0.72, y - size * 0.95, x + size * 1.25, y + size * 0.1, x, y + size * 0.95);
  fill(color); paint(); ink('rgba(90,25,20,0.85)'); lineW(1.4); trace();
}
function drawHud(G, tNow) {
  const hero = G.hero;
  hudPlate(16, 86, 252, 86);
  for (let i = 0; i < hero.maxHearts; i++) {
    const full = i < Math.ceil(hero.hearts), half = !full && i < hero.hearts + 0.5;
    drawHeart(40 + i * 27, 112, 10.5, full ? '#e84a4a' : (half ? '#c97a6a' : 'rgba(120,90,80,0.45)'));
  }
  const bar = (y, frac, color, label) => {
    roundRectPath(30, y, 172, 11, 5); fill('rgba(20,14,8,0.8)'); paint();
    if (frac > 0.01) { roundRectPath(30, y, 172 * clampNum(frac, 0, 1), 11, 5); fill(color); paint(); }
    ctx.font = 'bold 10.5px Georgia,serif'; fill('#f7ead0'); ctx.fillText(label, 208, y + 10);
  };
  bar(130, hero.stamina / 100, '#8fc46a', 'STAM'); bar(148, hero.mana / hero.maxMana, '#6ab4e8', 'MAGIC');
  fill('#c9a45c'); circ(248, 108, 17);
  ink('#8a6a2e'); lineW(2); begin(); ctx.arc(248, 108, 17, 0, 7); trace();
  fill('#2c1e0e'); ctx.textAlign = 'center'; ctx.font = 'bold 17px Georgia,serif';
  ctx.fillText(String(hero.level), 248, 114);
  ctx.font = '9px Georgia,serif'; ctx.fillText('LEVEL', 248, 132); ctx.textAlign = 'left';
  roundRectPath(30, 164, 224, 4.5, 2); fill('rgba(20,14,8,0.8)'); paint();
  roundRectPath(30, 164, 224 * clampNum(hero.xp / hero.xpNext, 0, 1), 4.5, 2); fill('#e8c96a'); paint();
  drawCompass(G); drawQuestTracker(G); drawMinimap(G, tNow); drawHotbar(G);
  if (G.boss.active && !G.boss.dead) drawBossBar(G);
  if (G.prompt) {
    ctx.font = '600 17px Georgia,serif';
    const w = ctx.measureText(G.prompt).width + 44;
    hudPlate(VIEW_W / 2 - w / 2, VIEW_H - 128, w, 36);
    fill('#ffe9b0'); ctx.textAlign = 'center';
    ctx.fillText(G.prompt, VIEW_W / 2, VIEW_H - 104); ctx.textAlign = 'left';
  }
  for (const dn of G.damageNumbers) {
    const p = projectPoint(dn.x, dn.y + dn.age * 13, dn.z);
    if (!p) continue;
    ctx.globalAlpha = clampNum(1.15 - dn.age, 0, 1);
    ctx.font = `bold ${Math.round(19 * clampNum(p.s, 0.7, 1.7))}px Georgia,serif`;
    ctx.textAlign = 'center'; fill(dn.color);
    ink('rgba(40,24,10,0.85)'); lineW(3);
    ctx.strokeText(dn.text, p.x, p.y); ctx.fillText(dn.text, p.x, p.y); ctx.textAlign = 'left';
  }
  ctx.globalAlpha = 1;
  if (hero.hearts <= 2 && G.mode === 'play') {
    const grad = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.36, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.78);
    grad.addColorStop(0, 'rgba(180,30,30,0)');
    grad.addColorStop(1, `rgba(180,30,30,${0.16 + 0.1 * Math.sin(tNow * 5)})`);
    fill(grad); rectF(0, 0, VIEW_W, VIEW_H);
  }
}
function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
function drawCompass(G) {
  const w = Math.min(460, VIEW_W * 0.42), x = VIEW_W / 2 - w / 2, y = 14;
  hudPlate(x, y, w, 34);
  ctx.save(); roundRectPath(x + 3, y + 3, w - 6, 28, 7); ctx.clip(); ctx.textAlign = 'center';
  for (const [ang, label] of [[0, 'N'], [Math.PI / 4, 'NE'], [Math.PI / 2, 'E'], [3 * Math.PI / 4, 'SE'],
      [Math.PI, 'S'], [5 * Math.PI / 4, 'SW'], [3 * Math.PI / 2, 'W'], [7 * Math.PI / 4, 'NW']]) {
    const rel = wrapAngle(ang - camera.yaw);
    if (Math.abs(rel) > 1.25) continue;
    ctx.font = label.length === 1 ? 'bold 17px Georgia,serif' : '13px Georgia,serif';
    fill(label === 'N' ? '#e86a5e' : '#f7ead0');
    ctx.fillText(label, VIEW_W / 2 + rel * (w / 2.5), y + 23);
  }
  const target = QUEST_CHAIN[G.questStep].target();
  if (target) {
    const rel = wrapAngle(Math.atan2(target.x - G.hero.x, -(target.z - G.hero.z)) - camera.yaw);
    if (Math.abs(rel) < 1.25) {
      const px = VIEW_W / 2 + rel * (w / 2.5);
      fill('#ffd98a'); begin();
      move(px, y + 5); line(px + 6, y + 12); line(px, y + 19); line(px - 6, y + 12); close(); paint();
    }
  }
  ctx.restore();
  fill('#ffe9b0'); begin();
  move(VIEW_W / 2 - 6, y + 34); line(VIEW_W / 2 + 6, y + 34);
  line(VIEW_W / 2, y + 43); close(); paint(); ctx.textAlign = 'left';
}
function drawQuestTracker(G) {
  const quest = QUEST_CHAIN[G.questStep], w = 336, x = VIEW_W - w - 16, y = 14;
  const text = quest.id === 'slimes' ? `Drive off the meadow slimes (${Math.min(3, G.questCount)}/3)` : quest.text;
  hudPlate(x, y, w, 92);
  fill('#ffd98a'); ctx.font = 'bold 15px Georgia,serif';
  ctx.fillText('◆ ' + quest.title.toUpperCase(), x + 16, y + 26);
  fill('#f7ead0'); ctx.font = '15.5px Georgia,serif';
  let lineText = '', ly = y + 48;
  for (const word of text.split(' ')) {
    if (ctx.measureText(lineText + word).width > w - 32) { ctx.fillText(lineText.trim(), x + 16, ly); ly += 19; lineText = ''; }
    lineText += word + ' ';
  }
  if (lineText.trim()) ctx.fillText(lineText.trim(), x + 16, ly);
  const target = quest.target();
  if (target) {
    fill('#e8cf9a'); ctx.font = '13px Georgia,serif';
    ctx.fillText(`${target.label} · ${Math.round(dist2d(G.hero.x, G.hero.z, target.x, target.z))} paces`, x + 16, y + 82);
  }
}
function drawHotbarIcon(kind, cx, cy) { // painted icons, no emoji font needed
  ctx.save(); ctx.lineCap = 'round';
  if (kind === 'sword') {
    ink('#e8edf2'); lineW(3.4);
    begin(); move(cx - 8, cy + 9); line(cx + 9, cy - 10); trace();
    ink('#c9a45c'); lineW(3);
    begin(); move(cx - 11, cy + 3); line(cx - 3, cy + 11); trace();
  } else if (kind === 'bolt') {
    fill('#8cc8ec'); begin();
    move(cx, cy - 12); line(cx + 3.4, cy - 3.4); line(cx + 12, cy);
    line(cx + 3.4, cy + 3.4); line(cx, cy + 12); line(cx - 3.4, cy + 3.4);
    line(cx - 12, cy); line(cx - 3.4, cy - 3.4); close(); paint();
  } else if (kind === 'potion') {
    fill('#e84a6a'); circ(cx, cy + 4, 8.4); rectF(cx - 2.6, cy - 11, 5.2, 7);
  } else if (kind === 'herb') {
    fill('#8fc46a'); circ(cx - 4, cy - 2, 5); circ(cx + 4, cy - 6, 5);
  } else if (kind === 'fish') {
    fill('#6ab4d8'); begin(); ctx.ellipse(cx - 2, cy, 10.5, 6, 0, 0, 7); paint();
    begin(); move(cx + 7, cy); line(cx + 14, cy - 6.4); line(cx + 14, cy + 6.4); close(); paint();
  } else {
    fill('#ffd98a'); begin();
    move(cx, cy - 12); line(cx + 6.4, cy); line(cx, cy + 12); line(cx - 6.4, cy); close(); paint();
  }
  ctx.restore();
}
function drawHotbar(G) {
  const items = [['sword', 'Sword', 'Click'], ['bolt', 'Bolt', 'K'], ['potion', `Potion ×${G.hero.potions}`, 'Q'],
    ['herb', `Herbs ×${G.hero.herbs}`, ''], ['fish', `Fish ×${G.hero.fish}`, 'F'], ['shard', `Shards ${G.hero.shards}/30`, '']];
  const slotW = 86, totalW = slotW * 6 + 14, x0 = VIEW_W / 2 - totalW / 2, y = VIEW_H - 78;
  hudPlate(x0, y, totalW, 64);
  items.forEach(([icon, label, key], i) => {
    const x = x0 + 7 + i * slotW;
    roundRectPath(x + 3, y + 6, slotW - 6, 52, 7);
    fill(i === 0 ? 'rgba(201,164,92,0.34)' : 'rgba(255,240,205,0.08)'); paint();
    ink('rgba(201,164,92,0.55)'); lineW(1.2); trace();
    drawHotbarIcon(icon, x + slotW / 2, y + 24);
    ctx.textAlign = 'center'; ctx.font = '11.5px Georgia,serif'; fill('#f7ead0');
    ctx.fillText(label, x + slotW / 2, y + 48);
    if (key) {
      ctx.font = 'bold 10px Georgia,serif'; fill('#ffd98a'); ctx.textAlign = 'right';
      ctx.fillText(key, x + slotW - 8, y + 17);
    }
  });
  ctx.textAlign = 'left'; hudPlate(16, VIEW_H - 78, 196, 64);
  ctx.font = 'bold 20px Georgia,serif'; fill('#ffd98a');
  ctx.fillText(`◉ ${G.hero.gold} gold`, 32, VIEW_H - 48);
  const hours = Math.floor(G.timeOfDay * 24), mins = Math.floor((G.timeOfDay * 24 % 1) * 60);
  const phase = G.timeOfDay < 0.24 || G.timeOfDay > 0.85 ? 'Night' : G.timeOfDay < 0.34 ? 'Dawn'
    : G.timeOfDay < 0.62 ? 'Day' : G.timeOfDay < 0.76 ? 'Golden hour' : 'Dusk';
  ctx.font = '14.5px Georgia,serif'; fill('#f7ead0');
  ctx.fillText(`${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')} · ${phase}` +
    (G.weather !== 'clear' ? ' · ' + G.weather : ''), 32, VIEW_H - 26);
}
function drawBossBar(G) {
  const w = Math.min(640, VIEW_W * 0.62), x = VIEW_W / 2 - w / 2, y = VIEW_H - 148;
  ctx.font = 'bold 19px Georgia,serif'; ctx.textAlign = 'center'; fill('#ffe9b0');
  ink('rgba(40,24,10,0.9)'); lineW(4);
  ctx.strokeText(BOSS_DEF.name, VIEW_W / 2, y - 10); ctx.fillText(BOSS_DEF.name, VIEW_W / 2, y - 10);
  hudPlate(x - 6, y - 2, w + 12, 24);
  roundRectPath(x, y + 3, w, 14, 7); fill('rgba(20,10,8,0.85)'); paint();
  const frac = clampNum(G.boss.hp / G.boss.maxHp, 0, 1);
  if (frac > 0.005) {
    roundRectPath(x, y + 3, w * frac, 14, 7); fill('#d94f42'); paint();
  }
  ctx.textAlign = 'left';
}
function drawMinimap(G, tNow) { // rotating: hero arrow always points up-map
  const R = 74, cx = VIEW_W - R - 18, cy = VIEW_H - R - 18, scale = R / 580;
  const toMap = (x, z) => {
    const dx = (x - G.hero.x) * scale, dz = (z - G.hero.z) * scale;
    const c = Math.cos(-camera.yaw), s = Math.sin(-camera.yaw);
    return [cx + dx * c - dz * s, cy + dx * s + dz * c];
  };
  ctx.save(); begin(); ctx.arc(cx, cy, R, 0, 7); ctx.clip();
  fill('#a8c686'); rectF(cx - R, cy - R, R * 2, R * 2);
  fill('#6ab4d8');
  const [lx, ly] = toMap(LAKE.x, LAKE.z);
  begin(); ctx.ellipse(lx, ly, LAKE.rx * scale, LAKE.rz * scale, -camera.yaw, 0, 7); paint();
  ink('rgba(150,110,66,0.85)'); lineW(2.4);
  for (const road of ROADS) {
    begin();
    road.pts.forEach(([x, z], i) => { const [mx, my] = toMap(x, z); if (i === 0) move(mx, my); else line(mx, my); });
    trace();
  }
  for (const e of G.enemies) {
    if (e.dead || dist2d(e.x, e.z, G.hero.x, G.hero.z) > 260) continue;
    const [mx, my] = toMap(e.x, e.z);
    if (dist2d(mx, my, cx, cy) < R - 4) { fill('#d94f42'); circ(mx, my, 3.4); }
  }
  const target = QUEST_CHAIN[G.questStep].target();
  if (target) {
    const [mx, my] = toMap(target.x, target.z), clamped = dist2d(mx, my, cx, cy) > R - 12;
    const ang = Math.atan2(my - cy, mx - cx);
    const qx = clamped ? cx + Math.cos(ang) * (R - 12) : mx, qy = clamped ? cy + Math.sin(ang) * (R - 12) : my;
    const pulse = 6 + Math.sin(tNow * 4) * 1.6;
    fill('#ffd98a'); begin();
    move(qx, qy - pulse); line(qx + pulse * 0.72, qy);
    line(qx, qy + pulse); line(qx - pulse * 0.72, qy); close(); paint();
    ink('#8a6a2e'); trace();
  }
  fill('#ffffff'); ink('#2c4a6e'); lineW(1.6); begin();
  move(cx, cy - 10); line(cx + 6.4, cy + 7); line(cx, cy + 3.4); line(cx - 6.4, cy + 7);
  close(); paint(); trace(); ctx.restore();
  begin(); ctx.arc(cx, cy, R, 0, 7);
  ink('#c9a45c'); lineW(3.4); trace();
  ctx.font = 'bold 15px Georgia,serif'; fill('#e86a5e'); ctx.textAlign = 'center';
  ctx.fillText('N', cx + Math.sin(-camera.yaw) * (R - 13), cy - Math.cos(-camera.yaw) * (R - 13) + 5);
  ctx.textAlign = 'left';
}
function drawFullMap(G, tNow) { // parchment, inked washes, fog of the undiscovered
  fill('rgba(24,17,10,0.62)'); rectF(0, 0, VIEW_W, VIEW_H);
  const mapW = Math.min(VIEW_W * 0.86, 980), mapH = Math.min(VIEW_H * 0.88, 720);
  const mx = VIEW_W / 2 - mapW / 2, my = VIEW_H / 2 - mapH / 2;
  const grad = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, mapH * 0.2, VIEW_W / 2, VIEW_H / 2, mapW * 0.62);
  grad.addColorStop(0, '#f4e6c4'); grad.addColorStop(0.78, '#ecd9ae'); grad.addColorStop(1, '#d9ba82');
  roundRectPath(mx, my, mapW, mapH, 14); fill(grad); paint();
  ink('#8a6a2e'); lineW(3.4); trace();
  const scale = Math.min(mapW, mapH) / 2650;
  const toMap = (x, z) => [VIEW_W / 2 + x * scale, VIEW_H / 2 + 18 + z * scale];
  ctx.save(); roundRectPath(mx + 10, my + 10, mapW - 20, mapH - 20, 10); ctx.clip();
  fill('#c2d69c'); rectF(mx, my, mapW, mapH);
  const wash = (x, z, r, color, seed) => {
    const [wx, wy] = toMap(x, z);
    fill(color); begin();
    for (let i = 0; i <= 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const rr = r * scale * (0.82 + 0.18 * Math.sin(a * 3 + seed) + 0.1 * Math.sin(a * 7 + seed * 2));
      const px = wx + Math.cos(a) * rr, py = wy + Math.sin(a) * rr * 0.9;
      if (i === 0) move(px, py); else line(px, py);
    }
    close(); paint();
  };
  wash(-715, 300, 360, 'rgba(127,171,99,0.75)', 1.7); wash(770, 625, 385, 'rgba(238,207,146,0.9)', 4.2);
  wash(-830, -770, 430, 'rgba(240,244,248,0.95)', 2.9); wash(-505, -165, 265, 'rgba(190,200,158,0.8)', 5.6);
  fill('#7ab8d8'); begin(); move(mx, my + mapH);
  for (let i = 0; i <= 24; i++) {
    const [sx, sy] = toMap(-1250 + i * (2500 / 24), 955 + Math.sin(i * 1.7) * 42);
    line(sx, sy);
  }
  line(mx + mapW, my + mapH); close(); paint();
  const [lakeX, lakeY] = toMap(LAKE.x, LAKE.z);
  begin(); ctx.ellipse(lakeX, lakeY, LAKE.rx * scale, LAKE.rz * scale, 0, 0, 7); paint();
  fill('#b9d194');
  const [isleX, isleY] = toMap(SHRINE_ISLE.x, SHRINE_ISLE.z); circ(isleX, isleY, SHRINE_ISLE.r * scale);
  ink('rgba(146,106,58,0.9)'); lineW(2.6); ctx.setLineDash([7, 4]);
  for (const road of ROADS) {
    begin();
    road.pts.forEach(([x, z], i) => { const [rx, ry] = toMap(x, z); if (i === 0) move(rx, ry); else line(rx, ry); });
    trace();
  }
  ctx.setLineDash([]);
  for (const region of REGIONS) {
    if (G.discovered.has(region.id)) continue;
    const [fx, fy] = toMap(region.x, region.z), fr = region.r * scale * 0.92;
    const fogGrad = ctx.createRadialGradient(fx, fy, fr * 0.25, fx, fy, fr);
    fogGrad.addColorStop(0, 'rgba(233,220,190,0.94)'); fogGrad.addColorStop(1, 'rgba(233,220,190,0)');
    fill(fogGrad); circ(fx, fy, fr);
    ctx.font = 'italic 15px Georgia,serif'; fill('rgba(122,96,58,0.75)');
    ctx.textAlign = 'center'; ctx.fillText('? ? ?', fx, fy + 5);
  }
  ctx.textAlign = 'center';
  const regionById = Object.fromEntries(REGIONS.map(r => [r.id, r]));
  for (const [id, glyph, label] of [['village', '⌂', 'Hearthollow'], ['lighthouse', '♜', 'Gullcry Light'],
      ['peak', '▲', 'Frostspire'], ['ruins', '♞', 'Sundered Court'], ['beacon', '☀', 'Beacon'],
      ['wood', '♣', 'Whisperwood'], ['dunes', '≈', 'Amber Dunes'], ['lake', '≈', 'Glassmere Lake'],
      ['coast', '⚓', 'Southmere'], ['stones', '●', 'Nine Stones'], ['trapper', '△', 'Trapper Camp'],
      ['skywatch', '♜', 'Skywatch']]) {
    if (!G.discovered.has(id)) continue;
    const region = regionById[id], [gx, gy] = toMap(region.x, region.z);
    ctx.font = '19px Georgia,serif'; fill('#5a4020'); ctx.fillText(glyph, gx, gy - 8);
    ctx.font = 'bold 14.5px Georgia,serif'; fill('#4a3418'); ctx.fillText(label, gx, gy + 12);
  }
  const target = QUEST_CHAIN[G.questStep].target();
  if (target) {
    const [qx, qy] = toMap(target.x, target.z), pulse = 9 + Math.sin(tNow * 4) * 2;
    fill('#e8a33c'); begin();
    move(qx, qy - pulse); line(qx + pulse * 0.72, qy);
    line(qx, qy + pulse); line(qx - pulse * 0.72, qy); close(); paint();
    ink('#8a5a1e'); lineW(1.8); trace();
  }
  const [hx, hy] = toMap(G.hero.x, G.hero.z);
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(G.hero.heading);
  fill('#c93a30'); begin();
  move(0, -13); line(7.6, 9); line(0, 4.4); line(-7.6, 9); close(); paint();
  ink('#fff3d6'); lineW(1.8); trace();
  ctx.restore(); ctx.restore();
  ctx.textAlign = 'center';
  ctx.font = 'small-caps bold 30px Georgia,serif'; fill('#4a3418');
  ctx.fillText('Aurelia Vale', VIEW_W / 2, my + 42);
  ctx.font = 'italic 14.5px Georgia,serif'; fill('#7a603a');
  ctx.fillText('charted by a traveller with more courage than ink', VIEW_W / 2, my + 64);
  ctx.textAlign = 'left'; ctx.font = '14px Georgia,serif'; fill('#4a3418');
  ctx.fillText('◆ Quest   ⌂ Village   ♜ Landmark   - - Road   ? Undiscovered', mx + 34, my + mapH - 24);
  ctx.textAlign = 'right'; fill('#7a603a');
  ctx.fillText(`${G.discovered.size}/${REGIONS.length} places discovered · M / Esc closes`, mx + mapW - 30, my + mapH - 24);
  ctx.font = 'bold 16px Georgia,serif'; fill('#c93a30'); ctx.textAlign = 'center';
  ctx.fillText('N ↑', mx + mapW - 48, my + 52); ctx.textAlign = 'left';
}
