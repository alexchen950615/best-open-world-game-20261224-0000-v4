'use strict';
/* Aurelia Vale — the game itself: traversal, combat, the Warden, quest,
   fishing, crafting, discovery, weather, screenshot presets. */
const G = {
  mode: 'title', frozen: false, shotName: null, timeOfDay: 0.36, dayCount: 1, weather: 'clear',
  weatherT: 90, questStep: 0, questCount: 0, beaconLit: false, discovered: new Set(), kills: 0,
  fishCaught: 0, prompt: null, dialogue: null, fishing: null, damageNumbers: [], projectiles: [],
  enemyShots: [], autosaveT: 20, ambienceT: 2, titleOrbit: 0,
  hero: { x: -430, z: 445, y: 0, vy: 0, heading: 0.785, speed: 0, hearts: 6, maxHearts: 6,
    stamina: 100, mana: 60, maxMana: 60, level: 1, xp: 0, xpNext: 40, gold: 25, potions: 2,
    herbs: 1, fish: 0, shards: 0, walkPhase: 0, moving: 0, swing: 0, swingCombo: 0, attackCd: 0,
    hurt: 0, iframes: 0, grounded: true, swimming: false, gliding: false, rollT: 0 },
  horse: { x: -398, z: 418, y: 0, heading: 0.9, speed: 0, walkPhase: 0, whistle: false },
  boat: { x: 205, z: 62, y: WATER_Y, heading: 1.9, speed: 0 },
  mount: null, npcs: makeNpcs(), enemies: makeEnemies(), wildlife: makeWildlife(),
  boss: { x: BOSS_DEF.x, z: BOSS_DEF.z, y: 0, heading: 3.1, hp: BOSS_DEF.hp, maxHp: BOSS_DEF.hp,
    active: false, dead: false, phase2: false, hurt: 0, attackCd: 2, slamT: 0, summoned: false },
};
const gh = groundHeight, dist = dist2d, sfx = name => AudioEngine.sfx(name);
const pressed = code => Input.justPressed(code), $ = id => document.getElementById(id);
G.hero.y = gh(G.hero.x, G.hero.z); G.horse.y = gh(G.horse.x, G.horse.z); G.boss.y = gh(G.boss.x, G.boss.z);
function toast(text, icon) {
  const el = document.createElement('div');
  el.className = 'toast plate'; el.textContent = (icon ? icon + ' ' : '') + text;
  $('toast-stack').appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .5s'; }, 3400);
  setTimeout(() => el.remove(), 4000);
  while ($('toast-stack').children.length > 4) $('toast-stack').firstChild.remove();
}
function showRegionBanner(region) {
  $('region-name').textContent = region.name;
  $('region-sub').textContent = 'Discovered · ' + region.sub;
  $('region-banner').style.opacity = '1'; clearTimeout(showRegionBanner.timer);
  showRegionBanner.timer = setTimeout(() => { $('region-banner').style.opacity = '0'; }, 3200);
}
function damageNumber(x, y, z, text, color) {
  G.damageNumbers.push({ x, y, z, text, color: color || '#ffe9b0', age: 0 });
  if (G.damageNumbers.length > 24) G.damageNumbers.shift();
}
function gainXp(amount) {
  const hero = G.hero; hero.xp += amount;
  while (hero.xp >= hero.xpNext) {
    hero.xp -= hero.xpNext; hero.level++;
    hero.xpNext = Math.round(40 * Math.pow(hero.level, 1.35));
    hero.maxMana += 8; hero.mana = hero.maxMana;
    hero.hearts = Math.min(hero.maxHearts, hero.hearts + 3);
    toast(`Level ${hero.level}! Magic deepens, wounds mend.`, '✦'); sfx('levelup');
    burst(hero.x, hero.y + 8, hero.z, 42, '#ffd98a', 34, 42, 1.1);
  }
}
function gainGold(amount, x, y, z) {
  G.hero.gold += amount;
  if (x !== undefined) damageNumber(x, y + 14, z, '+' + amount + ' gold', '#ffd98a');
  sfx('coin');
}
function advanceQuest(toStep, message) {
  if (G.questStep >= toStep) return;
  G.questStep = toStep; G.questCount = 0;
  toast(message || ('Quest: ' + QUEST_CHAIN[toStep].title), '◆'); sfx('quest'); saveGame(G);
}
function openDialogue(npc) {
  const lines = NPC_DIALOGUE[npc.id] || NPC_SMALLTALK;
  G.dialogue = { npc, lines, idx: npc.talked ? Math.max(0, lines.length - 2) : 0 };
  G.mode = 'dialogue'; npc.heading = Math.atan2(G.hero.x - npc.x, -(G.hero.z - npc.z));
  renderDialogueLine(); sfx('talk');
}
function renderDialogueLine() {
  $('dialogue-name').textContent = G.dialogue.npc.name;
  $('dialogue-text').textContent = G.dialogue.lines[G.dialogue.idx];
  $('dialogue-box').style.display = 'block';
}
function advanceDialogue() {
  const d = G.dialogue; if (!d) return;
  d.idx++; sfx('talk');
  if (d.idx < d.lines.length) { renderDialogueLine(); return; }
  $('dialogue-box').style.display = 'none';
  const npc = d.npc; npc.talked = true; G.dialogue = null; G.mode = 'play';
  if (npc.id === 'mira' && G.questStep === 0) advanceQuest(1, 'Quest: A Village Beset — clear 3 meadow slimes');
  else if (npc.id === 'mira' && G.questStep === 5) {
    G.hero.gold += 150; gainXp(80);
    advanceQuest(6, 'The Drowned Crown is restored. The vale is yours.');
    burst(G.hero.x, G.hero.y + 10, G.hero.z, 70, '#ffe9a8', 44, 52, 1.4);
  } else if (npc.id === 'finn' && !npc.gaveFish) {
    npc.gaveFish = true; G.hero.fish++; toast('Finn presses a trout on you.', '🐟');
  } else if (npc.id === 'wren' && !npc.gaveHerbs) {
    npc.gaveHerbs = true; G.hero.herbs += 2; toast('Wren gives two herb bundles.', '🌿');
  }
  saveGame(G);
}
function openCrafting() {
  G.mode = 'craft'; const wrap = $('craft-recipes'); wrap.innerHTML = '';
  for (const recipe of RECIPES) {
    const row = document.createElement('div'); row.className = 'recipe-row';
    row.innerHTML = `<span>${recipe.name}<small>${recipe.desc}</small></span>`;
    const btn = document.createElement('button');
    btn.className = 'recipe-btn'; btn.textContent = 'Craft';
    btn.disabled = !Object.entries(recipe.cost).every(([k, v]) => G.hero[k] >= v);
    btn.onclick = () => { craftRecipe(recipe); openCrafting(); };
    row.appendChild(btn); wrap.appendChild(row);
  }
  $('craft-menu').style.display = 'block';
}
function craftRecipe(recipe) {
  for (const [k, v] of Object.entries(recipe.cost)) G.hero[k] -= v;
  const give = recipe.give, hero = G.hero;
  if (give.potions) hero.potions += give.potions;
  if (give.heal) hero.hearts = Math.min(hero.maxHearts, hero.hearts + give.heal);
  if (give.gold) hero.gold += give.gold;
  if (give.maxHearts) { hero.maxHearts += give.maxHearts; hero.hearts += give.maxHearts; }
  if (give.mana) hero.mana = hero.maxMana;
  if (give.xp) gainXp(give.xp);
  toast('Crafted: ' + recipe.name, '🔥'); sfx('potion');
  burst(hero.x, hero.y + 7, hero.z, 22, '#ffb45e', 22, 34, 0.9); saveGame(G);
}
function closeCrafting() { $('craft-menu').style.display = 'none'; if (G.mode === 'craft') G.mode = 'play'; }
function startFishing() {
  Input.framePressed.delete('KeyF');
  G.fishing = { marker: 0, dir: 1, zoneStart: 0.55 + Math.random() * 0.3, zoneWidth: 0.16 };
  $('fishing-bar').style.display = 'block';
  $('fishing-zone').style.left = (G.fishing.zoneStart * 100) + '%';
  $('fishing-zone').style.width = (G.fishing.zoneWidth * 100) + '%';
  $('fishing-label').textContent = 'Wait for the tug… press F in the gold!'; sfx('splash');
}
function updateFishing(dt) {
  const f = G.fishing; if (!f) return;
  f.marker += f.dir * dt * 1.15;
  if (f.marker > 1) { f.marker = 1; f.dir = -1; }
  if (f.marker < 0) { f.marker = 0; f.dir = 1; }
  $('fishing-marker').style.left = `calc(${(f.marker * 100).toFixed(1)}% - 3px)`;
  if (pressed('KeyF') || pressed('Space')) {
    if (f.marker >= f.zoneStart && f.marker <= f.zoneStart + f.zoneWidth) {
      const fish = rollFish(); G.fishCaught++;
      if (fish.name === 'Sunken Coin Purse') { gainGold(fish.gold, G.hero.x, G.hero.y, G.hero.z); toast('A sunken coin purse!', '◉'); }
      else if (fish.name === 'Old Boot') toast('An old boot.', '🥾');
      else { G.hero.fish++; toast(`Caught a ${fish.name}!`, '🐟'); }
      sfx('fish'); gainXp(4); burst(G.hero.x, G.hero.y + 4, G.hero.z, 18, '#a8d8ec', 26, 30, 0.7);
    } else { toast('It slipped the hook…', '〰'); sfx('splash'); }
    endFishing();
  }
  if (pressed('Escape')) endFishing();
}
function endFishing() { G.fishing = null; $('fishing-bar').style.display = 'none'; }
function heroAttack() { // three-hit combo; third swing bites twice as deep
  const hero = G.hero;
  if (hero.attackCd > 0 || G.mount === 'boat') return;
  hero.attackCd = 0.38; hero.swing = 0.0001; hero.swingCombo = (hero.swingCombo % 3) + 1; sfx('swing');
  const dmg = hero.swingCombo === 3 ? 2 : 1;
  let hitAny = false;
  const tryHit = (target, radius, onHit) => {
    const d = dist(hero.x, hero.z, target.x, target.z);
    if (d > 38 + radius) return;
    let rel = Math.abs(Math.atan2(target.x - hero.x, -(target.z - hero.z)) - hero.heading) % (Math.PI * 2);
    if (rel > Math.PI) rel = Math.PI * 2 - rel;
    if (rel < 1.25 || d < 20) { onHit(); hitAny = true; }
  };
  for (const e of G.enemies) if (!e.dead) tryHit(e, 8, () => hurtEnemy(e, dmg));
  if (G.boss.active && !G.boss.dead) tryHit(G.boss, 24, () => hurtBoss(dmg));
  if (hitAny) sfx('hit');
}
function hurtEnemy(e, dmg) {
  e.hp -= dmg; e.hurt = 0.22; e.state = 'chase';
  damageNumber(e.x, e.y + 15, e.z, String(dmg), '#fff3d6');
  burst(e.x, e.y + 8, e.z, 10, '#e86a5e', 30, 26, 0.55);
  e.x += Math.sin(G.hero.heading) * 9; e.z += -Math.cos(G.hero.heading) * 9;
  if (e.hp <= 0 && !e.dead) killEnemy(e);
}
function killEnemy(e) {
  e.dead = true; e.respawnT = 50; G.kills++;
  const t = ENEMY_TYPES[e.type]; gainXp(t.xp);
  gainGold(t.gold[0] + Math.floor(Math.random() * (t.gold[1] - t.gold[0] + 1)), e.x, e.y, e.z);
  burst(e.x, e.y + 8, e.z, 30, '#ffd98a', 40, 40, 0.95);
  if (Math.random() < 0.3) { G.hero.herbs++; toast('Gathered a healing herb.', '🌿'); }
  if (e.type === 'slime' && G.questStep === 1) {
    G.questCount++;
    if (G.questCount >= 3) advanceQuest(2, 'Meadow cleared! Now sail to the shrine on Glassmere Lake.');
    else toast(`Slimes driven off: ${G.questCount}/3`, '◆');
  }
  saveGame(G);
}
function hurtBoss(dmg) {
  const boss = G.boss; boss.hp -= dmg; boss.hurt = 0.22;
  damageNumber(boss.x, boss.y + 62, boss.z, String(dmg), '#ffb45e');
  burst(boss.x, boss.y + 44, boss.z, 14, '#ff8a3c', 38, 30, 0.6);
  if (!boss.phase2 && boss.hp <= boss.maxHp / 2) {
    boss.phase2 = true; toast('Vael cracks open — ember light pours through!', '🔥'); sfx('boss');
  }
  if (boss.hp <= 0 && !boss.dead) {
    boss.dead = true; boss.active = false; G.kills++;
    gainXp(160); gainGold(220, boss.x, boss.y + 40, boss.z);
    G.hero.maxHearts += 1; G.hero.hearts = G.hero.maxHearts;
    toast('Vael crumbles. The Court is quiet. +1 max heart!', '☀'); sfx('levelup');
    burst(boss.x, boss.y + 40, boss.z, 120, '#ffb45e', 70, 66, 1.6);
    if (G.questStep === 4) advanceQuest(5, 'Return to Elder Mira in Hearthollow.');
    saveGame(G);
  }
}
function castBolt() {
  const hero = G.hero;
  if (hero.mana < 16 || hero.attackCd > 0.12) return;
  hero.mana -= 16; hero.attackCd = Math.max(hero.attackCd, 0.3); sfx('bolt');
  G.projectiles.push({ x: hero.x + Math.sin(hero.heading) * 8, y: hero.y + 10,
    z: hero.z - Math.cos(hero.heading) * 8, vx: Math.sin(hero.heading) * 430,
    vz: -Math.cos(hero.heading) * 430, vy: 6, life: 1.6 });
}
function hurtHero(dmg, fromX, fromZ) {
  const hero = G.hero;
  if (hero.iframes > 0 || hero.rollT > 0 || G.mode !== 'play') return;
  hero.hearts -= dmg; hero.hurt = 0.3; hero.iframes = 0.9; sfx('hurt');
  burst(hero.x, hero.y + 9, hero.z, 12, '#e84a4a', 30, 28, 0.55);
  if (fromX !== undefined) {
    const a = Math.atan2(hero.x - fromX, -(hero.z - fromZ));
    hero.x += Math.sin(a) * 17; hero.z += -Math.cos(a) * 17;
  }
  if (hero.hearts <= 0) { hero.hearts = 0; G.mode = 'dead'; sfx('death'); $('death-screen').style.display = 'flex'; }
}
function drinkPotion() {
  const hero = G.hero;
  if (hero.potions <= 0) { toast('No potions — craft one at a campfire (2 herbs).', '🧪'); return; }
  if (hero.hearts >= hero.maxHearts) { toast('Hearts already full.', '♥'); return; }
  hero.potions--; hero.hearts = Math.min(hero.maxHearts, hero.hearts + 3); sfx('potion');
  burst(hero.x, hero.y + 9, hero.z, 20, '#8ce08c', 24, 38, 0.9);
  toast('Potion drunk. +3 hearts.', '🧪');
}
function nearestInteractable() {
  const hero = G.hero, candidates = [];
  const offer = (d, max, label, action) => { if (d < max) candidates.push({ dist: d, label, action }); };
  if (G.mount) return { dist: 0, label: G.mount === 'horse' ? 'E — Dismount' : 'E — Step ashore', action: dismount };
  for (const npc of G.npcs) offer(dist(hero.x, hero.z, npc.x, npc.z), 34, `E — Talk to ${npc.name}`, () => openDialogue(npc));
  offer(dist(hero.x, hero.z, G.horse.x, G.horse.z), 38, 'E — Ride Chestnut (H whistles her)',
    () => { G.mount = 'horse'; toast('Mounted. Shift to gallop, Space to leap.', '🐎'); });
  offer(dist(hero.x, hero.z, G.boat.x, G.boat.z), 52, 'E — Board the sailboat',
    () => { G.mount = 'boat'; toast('Under sail. The lake is yours.', '⛵'); });
  for (const chest of chests) if (!chest.opened) offer(dist(hero.x, hero.z, chest.x, chest.z), 30,
    `E — Open ${chest.name}`, () => openChest(chest));
  for (const p of props) {
    if (p.kind === 'campfire') offer(dist(hero.x, hero.z, p.x, p.z), 34, 'E — Campfire crafting & rest', openCrafting);
    else if (p.kind === 'herb' && !p.gathered) offer(dist(hero.x, hero.z, p.x, p.z), 22, 'E — Gather herbs', () => {
      p.gathered = true; G.hero.herbs++; toast('Gathered healing herbs.', '🌿'); sfx('talk');
      setTimeout(() => { p.gathered = false; }, 90000);
    });
  }
  if (!G.beaconLit) offer(dist(hero.x, hero.z, LANDMARKS.beacon.x, LANDMARKS.beacon.z), 42,
    'E — Relight the Beacon of the Low Sun', lightBeacon);
  candidates.sort((a, b) => a.dist - b.dist);
  return candidates[0] || null;
}
function dismount() {
  if (G.mount === 'horse') {
    G.hero.x = G.horse.x + Math.cos(G.horse.heading) * 16;
    G.hero.z = G.horse.z + Math.sin(G.horse.heading) * 16;
    G.hero.y = gh(G.hero.x, G.hero.z);
  } else if (G.mount === 'boat') {
    let best = null;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const x = G.boat.x + Math.sin(a) * 34, z = G.boat.z - Math.cos(a) * 34, h = gh(x, z);
      if (!best || h > best.h) best = { x, z, h };
    }
    G.hero.x = best.x; G.hero.z = best.z; G.hero.y = Math.max(gh(best.x, best.z), WATER_Y - 2);
  }
  G.mount = null; saveGame(G);
}
function openChest(chest) {
  chest.opened = true;
  const gold = 30 + Math.floor(Math.random() * 45);
  gainGold(gold, chest.x, chest.y, chest.z); G.hero.potions++; gainXp(18);
  toast(`${chest.name}: +${gold} gold and a potion!`, '🧰'); sfx('chest');
  burst(chest.x, chest.y + 8, chest.z, 34, '#ffd98a', 36, 44, 1); saveGame(G);
}
function lightBeacon() {
  G.beaconLit = true; gainXp(60);
  toast('The Beacon roars back to life!', '☀'); sfx('discover');
  burst(LANDMARKS.beacon.x, gh(LANDMARKS.beacon.x, LANDMARKS.beacon.z) + 52, LANDMARKS.beacon.z, 90, '#ffb45e', 55, 60, 1.5);
  if (G.questStep === 3) advanceQuest(4, 'Now the Court. Face Vael, Warden of the Sundered Court.');
  saveGame(G);
}
function updateHero(dt) {
  const hero = G.hero, move = Input.moveVector();
  const sinY = Math.sin(camera.yaw), cosY = Math.cos(camera.yaw);
  let wishX = sinY * -move.y + cosY * move.x, wishZ = -cosY * -move.y + sinY * move.x;
  const wishLen = Math.hypot(wishX, wishZ), wishMag = Math.min(1, wishLen);
  if (wishMag > 0.01) { wishX /= wishLen; wishZ /= wishLen; }
  const sprinting = Input.down('ShiftLeft') || Input.down('ShiftRight');
  const wishHeading = Math.atan2(wishX, -wishZ);
  hero.attackCd = Math.max(0, hero.attackCd - dt); hero.hurt = Math.max(0, hero.hurt - dt);
  hero.iframes = Math.max(0, hero.iframes - dt);
  if (hero.swing > 0) { hero.swing += dt / 0.34; if (hero.swing >= 1) hero.swing = 0; }
  hero.mana = Math.min(hero.maxMana, hero.mana + dt * 7);
  const groundY = gh(hero.x, hero.z);
  hero.swimming = !G.mount && groundY < WATER_Y - 2.4 && hero.y <= WATER_Y + 1;
  if (G.mount) {
    const mount = G.mount === 'horse' ? G.horse : G.boat, onHorse = G.mount === 'horse';
    const turn = onHorse ? 3.4 : 1.15, top = onHorse ? (sprinting ? 196 : 118) : (sprinting ? 148 : 96);
    if (wishMag > 0.08) {
      mount.heading = angleLerp(mount.heading, wishHeading, Math.min(1, dt * turn));
      mount.speed = lerpNum(mount.speed, top * wishMag, Math.min(1, dt * (onHorse ? 1.7 : 0.8)));
    } else mount.speed = lerpNum(mount.speed, 0, Math.min(1, dt * (onHorse ? 2.6 : 0.55)));
    const nx = mount.x + Math.sin(mount.heading) * mount.speed * dt;
    const nz = mount.z - Math.cos(mount.heading) * mount.speed * dt;
    if (onHorse) {
      [mount.x, mount.z] = collideWithProps(nx, nz, 7); mount.y = gh(mount.x, mount.z);
      mount.walkPhase += dt * (2 + mount.speed * 0.055);
      if (mount.speed > 60 && Math.random() < dt * 7) sfx('hoof');
      if (mount.speed > 90 && Math.random() < dt * 22) burst(mount.x, mount.y + 2, mount.z, 2, '#d9c9a8', 12, 9, 0.7, 3.4);
      if (pressed('Space') && hero.grounded) { hero.vy = 62; hero.grounded = false; sfx('jump'); }
      if (!hero.grounded) {
        hero.vy -= 150 * dt; hero.y += hero.vy * dt;
        if (hero.y <= mount.y) { hero.y = mount.y; hero.grounded = true; hero.vy = 0; }
      } else hero.y = mount.y;
      hero.moving = clampNum(mount.speed / 120, 0, 1);
      if (Input.attackQueued || pressed('KeyJ')) heroAttack();
      if (pressed('KeyK')) castBolt();
    } else {
      if (gh(nx, nz) < WATER_Y - 1.2) { mount.x = nx; mount.z = nz; }
      else { mount.speed *= 0.35; if (Math.random() < dt * 2) toast('The hull scrapes the shallows.', '⛵'); }
      if (mount.speed > 34 && Math.random() < dt * 16) burst(mount.x - Math.sin(mount.heading) * 17,
        WATER_Y + 1.5, mount.z + Math.cos(mount.heading) * 17, 2, '#eaf6fb', 13, 8, 0.65, 3);
      hero.y = WATER_Y + 5; hero.moving = 0;
      if (pressed('KeyF') && !G.fishing) startFishing();
    }
    mount.x = clampNum(mount.x, -1140, 1140); mount.z = clampNum(mount.z, -1140, 1140);
    hero.x = mount.x; hero.z = mount.z; hero.heading = mount.heading;
    return;
  }
  let speed = hero.swimming ? 40 : (sprinting && hero.stamina > 1 ? 104 : 60);
  if (sprinting && wishMag > 0.1 && !hero.swimming) hero.stamina = Math.max(0, hero.stamina - dt * 24);
  else hero.stamina = Math.min(100, hero.stamina + dt * 17);
  if (pressed('KeyC') && hero.rollT <= 0 && hero.grounded && !hero.swimming) {
    hero.rollT = 0.42; hero.iframes = Math.max(hero.iframes, 0.45);
    burst(hero.x, hero.y + 3, hero.z, 8, '#d9c9a8', 18, 10, 0.5);
  }
  hero.rollT = Math.max(0, hero.rollT - dt);
  if (hero.rollT > 0) speed = 138;
  if (wishMag > 0.08) {
    hero.heading = angleLerp(hero.heading, wishHeading, Math.min(1, dt * 11));
    hero.speed = lerpNum(hero.speed, speed * wishMag, Math.min(1, dt * 8));
  } else hero.speed = lerpNum(hero.speed, 0, Math.min(1, dt * 9));
  hero.x += Math.sin(hero.heading) * hero.speed * dt;
  hero.z += -Math.cos(hero.heading) * hero.speed * dt;
  [hero.x, hero.z] = collideWithProps(hero.x, hero.z, 4.5);
  hero.x = clampNum(hero.x, -1150, 1150); hero.z = clampNum(hero.z, -1150, 1150);
  hero.moving = clampNum(hero.speed / 62, 0, 1.6);
  hero.walkPhase += dt * (2.2 + hero.speed * 0.115);
  const floorY = Math.max(groundY, hero.swimming ? WATER_Y - 2.6 : -999);
  if (pressed('Space') && hero.grounded && !hero.swimming) { hero.vy = 58; hero.grounded = false; sfx('jump'); }
  if (!hero.grounded || hero.y > floorY + 0.5) {
    hero.gliding = Input.down('Space') && hero.vy < -6 && hero.y > groundY + 26;
    hero.vy -= (hero.gliding ? 26 : 152) * dt;
    if (hero.gliding) {
      hero.vy = Math.max(hero.vy, -15);
      hero.x += Math.sin(hero.heading) * 58 * dt; hero.z += -Math.cos(hero.heading) * 58 * dt;
      if (Math.random() < dt * 20) burst(hero.x, hero.y + 11, hero.z, 1, '#ffffff', 6, 2, 0.5, 2.6);
    }
    hero.y += hero.vy * dt;
    if (hero.y <= floorY) {
      hero.y = floorY; hero.vy = 0; hero.grounded = true; hero.gliding = false;
      if (hero.swimming) sfx('splash');
    }
  } else { hero.y = floorY; hero.grounded = true; hero.gliding = false; }
  if (hero.swimming && hero.speed > 14 && Math.random() < dt * 9) burst(hero.x, WATER_Y + 1, hero.z, 2, '#cfeaf6', 15, 11, 0.55);
  if (pressed('KeyH')) { G.horse.whistle = true; toast('You whistle — Chestnut comes at a trot.', '🐎'); }
  if (Input.attackQueued || pressed('KeyJ')) heroAttack();
  if (pressed('KeyK')) castBolt();
  if (pressed('KeyQ')) drinkPotion();
  if (pressed('KeyF') && !G.fishing) {
    if (gh(hero.x, hero.z) < WATER_Y + 7 && !hero.swimming) startFishing();
    else if (!hero.swimming) toast('Find a shore or dock to fish (F).', '🎣');
  }
}
function updateHorseIdle(dt) {
  const horse = G.horse;
  if (G.mount === 'horse') return;
  if (horse.whistle && dist(horse.x, horse.z, G.hero.x, G.hero.z) > 42) {
    horse.heading = angleLerp(horse.heading, Math.atan2(G.hero.x - horse.x, -(G.hero.z - horse.z)), Math.min(1, dt * 2.6));
    horse.speed = lerpNum(horse.speed, 132, Math.min(1, dt * 1.8));
  } else {
    horse.whistle = false; horse.speed = lerpNum(horse.speed, 0, Math.min(1, dt * 2.4));
    if (Math.random() < dt * 0.12) horse.heading += (Math.random() - 0.5) * 1.6;
  }
  horse.x += Math.sin(horse.heading) * horse.speed * dt;
  horse.z += -Math.cos(horse.heading) * horse.speed * dt;
  horse.y = gh(horse.x, horse.z); horse.walkPhase += dt * (1.6 + horse.speed * 0.055);
}
function updateNpcs(dt) {
  for (const npc of G.npcs) {
    if (dist(npc.x, npc.z, G.hero.x, G.hero.z) < 52) {
      npc.moving = 0;
      npc.heading = angleLerp(npc.heading, Math.atan2(G.hero.x - npc.x, -(G.hero.z - npc.z)), Math.min(1, dt * 4));
    } else {
      npc.wait -= dt;
      if (!npc.target && npc.wait <= 0) {
        const a = Math.random() * Math.PI * 2, r = Math.random() * npc.roam;
        npc.target = { x: npc.home[0] + Math.cos(a) * r, z: npc.home[1] + Math.sin(a) * r };
      }
      if (npc.target) {
        if (dist(npc.x, npc.z, npc.target.x, npc.target.z) < 5) { npc.target = null; npc.wait = 3 + Math.random() * 5; npc.moving = 0; }
        else {
          npc.heading = angleLerp(npc.heading, Math.atan2(npc.target.x - npc.x, -(npc.target.z - npc.z)), Math.min(1, dt * 3.4));
          npc.x += Math.sin(npc.heading) * 21 * dt; npc.z += -Math.cos(npc.heading) * 21 * dt;
          npc.moving = 0.42; npc.walkPhase += dt * 5.2;
        }
      }
    }
    npc.y = gh(npc.x, npc.z);
  }
}
function updateEnemies(dt) {
  const hero = G.hero;
  for (const e of G.enemies) {
    if (e.dead) {
      e.respawnT -= dt;
      if (e.respawnT <= 0 && dist(e.homeX, e.homeZ, hero.x, hero.z) > 420) {
        e.dead = false; e.hp = e.maxHp; e.x = e.homeX; e.z = e.homeZ; e.state = 'idle';
      }
      continue;
    }
    e.hurt = Math.max(0, e.hurt - dt); e.attackCd = Math.max(0, e.attackCd - dt);
    if (e.swing > 0) { e.swing += dt / 0.36; if (e.swing >= 1) e.swing = 0; }
    const t = ENEMY_TYPES[e.type], heroD = dist(e.x, e.z, hero.x, hero.z);
    if (e.state === 'idle' && heroD < t.aggro && G.mode === 'play') e.state = 'chase';
    if (e.state === 'chase' && heroD > t.aggro * 2.1) e.state = 'return';
    let moveSpeed = 0, targetHeading = e.heading;
    if (e.state === 'chase') {
      targetHeading = Math.atan2(hero.x - e.x, -(hero.z - e.z));
      const reach = e.type === 'golem' ? 40 : 27;
      if (heroD > reach) moveSpeed = t.speed;
      else if (e.attackCd <= 0) {
        e.attackCd = e.type === 'wolf' ? 0.85 : 1.25; e.swing = 0.0001;
        setTimeout(() => { if (!e.dead && dist(e.x, e.z, hero.x, hero.z) < reach + 16) hurtHero(t.dmg, e.x, e.z); },
          e.type === 'wolf' ? 180 : 300);
      }
    } else if (e.state === 'return') {
      targetHeading = Math.atan2(e.homeX - e.x, -(e.homeZ - e.z)); moveSpeed = t.speed * 0.6;
      if (dist(e.x, e.z, e.homeX, e.homeZ) < 14) { e.state = 'idle'; e.hp = Math.min(e.maxHp, e.hp + 2); }
    } else moveSpeed = t.speed * 0.18;
    e.heading = angleLerp(e.heading, targetHeading, Math.min(1, dt * 3.6));
    e.x += Math.sin(e.heading) * moveSpeed * dt; e.z += -Math.cos(e.heading) * moveSpeed * dt;
    [e.x, e.z] = collideWithProps(e.x, e.z, 5); e.y = gh(e.x, e.z);
    e.moving = clampNum(moveSpeed / 55, 0, 1.4); e.walkPhase += dt * (2.4 + moveSpeed * 0.11);
  }
}
function updateBoss(dt) {
  const boss = G.boss, hero = G.hero;
  if (boss.dead) return;
  boss.hurt = Math.max(0, boss.hurt - dt); boss.slamT = Math.max(0, boss.slamT - dt);
  const heroD = dist(boss.x, boss.z, hero.x, hero.z);
  if (!boss.active && heroD < 330 && G.mode === 'play') {
    boss.active = true; toast('Vael, Warden of the Sundered Court, rises!', '♞'); sfx('boss');
  }
  if (!boss.active) return;
  if (heroD > 640) { boss.active = false; return; }
  boss.heading = angleLerp(boss.heading, Math.atan2(hero.x - boss.x, -(hero.z - boss.z)), Math.min(1, dt * 1.7));
  boss.attackCd -= dt;
  if (heroD > 62) {
    const speed = boss.phase2 ? 47 : 36;
    boss.x += Math.sin(boss.heading) * speed * dt; boss.z += -Math.cos(boss.heading) * speed * dt;
    boss.y = gh(boss.x, boss.z);
    if (Math.random() < dt * 6) burst(boss.x, boss.y + 3, boss.z, 3, '#c9bda6', 20, 12, 0.7, 4);
  }
  if (boss.attackCd <= 0) {
    if (heroD < 96) {
      boss.attackCd = boss.phase2 ? 2.1 : 2.8; boss.slamT = 0.65; sfx('boss');
      setTimeout(() => {
        if (boss.dead) return;
        burst(boss.x, boss.y + 4, boss.z, 46, '#d9c9a8', 78, 34, 0.9, 4); sfx('hit');
        if (dist(boss.x, boss.z, hero.x, hero.z) < 104 && hero.grounded) hurtHero(2, boss.x, boss.z);
      }, 650);
    } else if (heroD < 520) {
      boss.attackCd = boss.phase2 ? 2.4 : 3.4;
      const baseA = Math.atan2(hero.x - boss.x, -(hero.z - boss.z)), count = boss.phase2 ? 5 : 3;
      for (let i = 0; i < count; i++) {
        const a = baseA + (i - (count - 1) / 2) * 0.17;
        G.enemyShots.push({ x: boss.x, y: boss.y + 58, z: boss.z, vx: Math.sin(a) * 300,
          vz: -Math.cos(a) * 300, vy: -14, life: 2.4, dmg: 1, color: '#ff8a3c' });
      }
      sfx('bolt');
    }
  }
}
function updateProjectiles(dt) {
  const stepShot = (p, onHit) => {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    burst(p.x, p.y, p.z, 1, p.color || '#8cc8ec', 5, 4, 0.34, 2.8);
    return p.life <= 0 || p.y < gh(p.x, p.z) || onHit();
  };
  G.projectiles = G.projectiles.filter(p => {
    const done = stepShot(p, () => {
      for (const e of G.enemies) {
        if (!e.dead && dist(p.x, p.z, e.x, e.z) < 15 && Math.abs(p.y - (e.y + 8)) < 15) { hurtEnemy(e, 2); return true; }
      }
      if (G.boss.active && !G.boss.dead && dist(p.x, p.z, G.boss.x, G.boss.z) < 34 && p.y < G.boss.y + 84) { hurtBoss(2); return true; }
      return false;
    });
    if (done) burst(p.x, p.y, p.z, 12, '#a8dcf6', 30, 24, 0.5);
    return !done;
  });
  G.enemyShots = G.enemyShots.filter(p => !stepShot(p, () => {
    if (dist(p.x, p.z, G.hero.x, G.hero.z) < 13 && Math.abs(p.y - (G.hero.y + 8)) < 14) {
      hurtHero(p.dmg, p.x - p.vx * 0.1, p.z - p.vz * 0.1); return true;
    }
    return false;
  }));
}
function updateWildlife(dt) {
  for (const deer of G.wildlife.deer) {
    const heroD = dist(deer.x, deer.z, G.hero.x, G.hero.z);
    deer.graze += dt;
    if (heroD < 105) {
      deer.heading = angleLerp(deer.heading, Math.atan2(deer.x - G.hero.x, -(deer.z - G.hero.z)), Math.min(1, dt * 4.5));
      deer.speed = lerpNum(deer.speed, 128, Math.min(1, dt * 2.2));
    } else if (heroD > 230) {
      deer.speed = lerpNum(deer.speed, Math.sin(deer.graze * 0.4) > 0.45 ? 17 : 0, Math.min(1, dt));
      if (Math.random() < dt * 0.1) deer.heading += (Math.random() - 0.5) * 1.8;
    }
    deer.x = clampNum(deer.x + Math.sin(deer.heading) * deer.speed * dt, -1120, 1120);
    deer.z = clampNum(deer.z - Math.cos(deer.heading) * deer.speed * dt, -1120, 1120);
    deer.y = gh(deer.x, deer.z); deer.walkPhase += dt * (2 + deer.speed * 0.09);
  }
}
function checkDiscoveryAndQuests() {
  const hero = G.hero;
  for (const region of REGIONS) {
    if (!G.discovered.has(region.id) && dist(hero.x, hero.z, region.x, region.z) < region.r * 0.72) {
      G.discovered.add(region.id); showRegionBanner(region);
      toast(REGION_LORE[region.id], '✦'); gainXp(12); sfx('discover'); saveGame(G);
    }
  }
  for (const shard of shards) {
    if (!shard.taken && dist(hero.x, hero.z, shard.x, shard.z) < 24 && Math.abs(hero.y - shard.y) < 30) {
      shard.taken = true; hero.shards++;
      toast(`Sun shard ${hero.shards}/30 — a little bottled sunrise.`, '☀');
      sfx('shard'); gainXp(10); burst(shard.x, shard.y + 10, shard.z, 26, '#ffe9a8', 34, 40, 0.95);
      if (hero.shards === 30) { hero.gold += 300; toast('All thirty shards! A collector pays 300 gold.', '☀'); }
      saveGame(G);
    }
  }
  if (G.questStep === 2 && dist(hero.x, hero.z, LANDMARKS.shrine.x, LANDMARKS.shrine.z) < 74) {
    advanceQuest(3, 'The shrine hums. Now relight the Beacon of the Low Sun.'); gainXp(40);
  }
}
function updateWorldClock(dt) {
  const before = G.timeOfDay;
  G.timeOfDay = (G.timeOfDay + dt / 540) % 1;
  if (G.timeOfDay < before) G.dayCount++;
  G.weatherT -= dt;
  if (G.weatherT <= 0) {
    G.weatherT = 70 + Math.random() * 110;
    const roll = Math.random();
    G.weather = roll < 0.62 ? 'clear' : roll < 0.8 ? 'rain' : 'fog';
    if (G.weather === 'rain') toast('Rain sweeps in off the Southmere.', '🌧');
    if (G.weather === 'fog') toast('Fog pools in the hollows.', '🌫');
  }
  G.ambienceT -= dt;
  if (G.ambienceT <= 0) { G.ambienceT = 2.6; AudioEngine.ambience(PAL.night, G.weather); }
  G.autosaveT -= dt;
  if (G.autosaveT <= 0) { G.autosaveT = 25; if (G.mode === 'play') saveGame(G); }
}
function updateCamera(dt, tNow) {
  if (G.mode === 'title') {
    G.titleOrbit += dt * 0.045;
    camera.x = -60 + Math.sin(G.titleOrbit) * 520;
    camera.z = 60 + Math.cos(G.titleOrbit) * 520;
    camera.y = gh(camera.x, camera.z) + 150;
    camera.yaw = Math.atan2(-60 - camera.x, -(60 - camera.z)); camera.pitch = 0.24;
    updateCameraBasis(); return;
  }
  if (!G.frozen) {
    camera.yaw += Input.lookDX * 0.0042;
    camera.pitch = clampNum(camera.pitch + Input.lookDY * 0.0032, 0.04, 1.05);
    if (Input.down('ArrowLeft')) camera.yaw -= dt * 1.7;
    if (Input.down('ArrowRight')) camera.yaw += dt * 1.7;
    if (G.hero.moving > 0.25 && !Input.dragging && Input.lookDX === 0) {
      camera.yaw = angleLerp(camera.yaw, G.hero.heading, Math.min(1, dt * 0.55));
    }
  }
  const hero = G.hero, targetY = hero.y + (G.mount === 'horse' ? 19 : 12.5);
  const cp = Math.cos(camera.pitch), sp = Math.sin(camera.pitch);
  camera.x = hero.x - Math.sin(camera.yaw) * cp * camera.dist;
  camera.z = hero.z + Math.cos(camera.yaw) * cp * camera.dist;
  camera.y = Math.max(targetY + sp * camera.dist, gh(camera.x, camera.z) + 7);
  updateCameraBasis();
}
function heroDrawOpts() {
  const hero = G.hero;
  return { h: 12.6, tunic: '#2e7d8c', trim: '#e8c96a', scarf: '#c94f42', hat: 'hood',
    walkPhase: hero.walkPhase, moving: G.mount ? 0 : hero.moving, swing: hero.swing,
    hurt: hero.hurt, sword: !G.mount, shield: true,
    facing: Math.sin(hero.heading - camera.yaw) >= 0 ? 1 : -1,
    backView: Math.cos(hero.heading - camera.yaw) >= -0.25 };
}
function drawGliderWing() {
  const hero = G.hero, base = projectPoint(hero.x, hero.y + 15.5, hero.z);
  if (!base) return;
  const s = base.s, flap = Math.sin(performance.now() * 0.004) * 1.6 * s;
  fill(lit('#e8a33c')); begin();
  move(base.x - 21 * s, base.y + flap);
  ctx.quadraticCurveTo(base.x, base.y - 6.5 * s, base.x + 21 * s, base.y + flap);
  ctx.quadraticCurveTo(base.x, base.y + 1.5 * s, base.x - 21 * s, base.y + flap);
  close(); paint();
}
function drawObjectiveBeam(tNow) {
  const target = QUEST_CHAIN[G.questStep].target();
  if (!target || G.mode === 'title' || (G.boss.active && !G.boss.dead)) return;
  const gy = gh(target.x, target.z);
  const base = projectPoint(target.x, gy, target.z), top = projectPoint(target.x, gy + 230, target.z);
  if (!base || !top) return;
  const w = Math.max(3, 7.5 * base.s);
  fill('rgba(255,217,138,0.32)'); rectF(base.x - w / 2, top.y, w, base.y - top.y);
  const my = base.y - 44 * base.s + Math.sin(tNow * 2.6) * 6;
  fill('#ffd98a'); ink('#8a6a2e'); lineW(1.8); begin();
  move(base.x, my - 11); line(base.x + 8, my); line(base.x, my + 11); line(base.x - 8, my);
  close(); paint(); trace();
}
function drawSlamTelegraph() {
  const boss = G.boss;
  if (boss.slamT <= 0 || boss.dead) return;
  const p = projectPoint(boss.x, boss.y + 1, boss.z);
  if (!p) return;
  const frac = 1 - boss.slamT / 0.65;
  ink('rgba(232,74,58,0.9)'); lineW(3.4); begin();
  ctx.ellipse(p.x, p.y, 104 * p.s, 104 * p.s * 0.36, 0, 0, 7); trace();
  fill('rgba(232,74,58,0.2)'); begin();
  ctx.ellipse(p.x, p.y, 104 * p.s * frac, 104 * p.s * 0.36 * frac, 0, 0, 7); paint();
}
const SMALL_PROP_CULL = new Set(['flowers', 'herb', 'bush']);
function renderScene(tNow, dt) {
  PAL = paletteAt(G.timeOfDay); updateCameraBasis(); drawSky(G.timeOfDay, tNow);
  const focusX = G.mode === 'title' ? -60 : G.hero.x, focusZ = G.mode === 'title' ? 60 : G.hero.z;
  const list = [];
  pushTerrainQuads(list, focusX, focusZ); pushRoadSegments(list, focusX, focusZ); pushWater(list, focusX, focusZ);
  for (const p of props) {
    if (p.kind === 'shard' && p.taken) continue;
    const limit = LANDMARK_KINDS.has(p.kind) || p.kind === 'house' ? 1950 : SMALL_PROP_CULL.has(p.kind) ? 620 : 980;
    if (dist(p.x, p.z, focusX, focusZ) > limit) continue;
    const depth = depthOf(p.x, p.y, p.z);
    if (depth < (SMALL_PROP_CULL.has(p.kind) ? 36 : 24)) continue;
    list.push({ depth: depth - 2.5, kind: 'prop', prop: p });
  }
  const addActor = (x, y, z, draw) => {
    const depth = depthOf(x, y, z);
    if (depth > -24) list.push({ depth: depth - 4, kind: 'actor', draw });
  };
  for (const npc of G.npcs) {
    if (dist(npc.x, npc.z, focusX, focusZ) > 900) continue;
    addActor(npc.x, npc.y, npc.z, () => drawFigure(npc.x, npc.y, npc.z, {
      tunic: npc.tunic, hat: npc.hat, hair: npc.hair, apron: npc.apron, scarf: '#7d8c4f',
      walkPhase: npc.walkPhase, moving: npc.moving,
      facing: Math.sin(npc.heading - camera.yaw) >= 0 ? 1 : -1,
      backView: Math.cos(npc.heading - camera.yaw) > 0.25 }));
  }
  for (const e of G.enemies) if (!e.dead && dist(e.x, e.z, focusX, focusZ) < 980) addActor(e.x, e.y, e.z, () => drawEnemy(e, tNow));
  if (!G.boss.dead && dist(G.boss.x, G.boss.z, focusX, focusZ) < 1200) addActor(G.boss.x, G.boss.y, G.boss.z, () => drawBoss(G.boss, tNow));
  for (const deer of G.wildlife.deer) if (dist(deer.x, deer.z, focusX, focusZ) < 900) addActor(deer.x, deer.y, deer.z, () => drawDeer(deer));
  addActor(G.horse.x, G.horse.y, G.horse.z, () => drawHorse(G.horse, tNow, G.mount === 'horse' ? heroDrawOpts() : null));
  addActor(G.boat.x, WATER_Y, G.boat.z, () => drawBoat(G.boat, tNow, G.mount === 'boat' ? heroDrawOpts() : null));
  if (!G.mount && G.mode !== 'title') addActor(G.hero.x, G.hero.y, G.hero.z, () => {
    drawFigure(G.hero.x, G.hero.y, G.hero.z, heroDrawOpts());
    if (G.hero.gliding) drawGliderWing();
  });
  list.sort((a, b) => b.depth - a.depth);
  for (const item of list) {
    if (item.kind === 'quad') drawTerrainQuad(item);
    else if (item.kind === 'road') drawRoadSegment(item);
    else if (item.kind === 'lake' || item.kind === 'river' || item.kind === 'sea') drawWater(item, tNow);
    else if (item.kind === 'prop') drawProp(item.prop, tNow);
    else if (item.kind === 'actor') item.draw();
  }
  drawSlamTelegraph(); drawObjectiveBeam(tNow);
  drawBirdFlock(G.wildlife.birds, tNow); drawFireflies(tNow, focusX, focusZ);
  updateAndDrawParticles(G.frozen ? 0 : dt);
  drawWeather(G.hero.y > 125 && G.weather !== 'rain' ? 'snow' : G.weather, tNow);
}
function setupShot(name) { // staged frozen scenes for the dossier screenshots
  G.shotName = name; G.frozen = true; G.mode = 'play'; G.weather = 'clear';
  $('title-screen').style.display = 'none';
  const hero = G.hero;
  const place = (o, x, z, heading) => { o.x = x; o.z = z; o.heading = heading; o.y = gh(x, z); };
  const stage = (yaw, pitch, dist, time) => { camera.yaw = yaw; camera.pitch = pitch; camera.dist = dist; G.timeOfDay = time; };
  hero.hearts = hero.maxHearts; hero.mana = hero.maxMana; hero.stamina = 100;
  if (name === 'cover') {
    place(hero, -438, 452, 0.88); place(G.horse, -460, 428, 1.2);
    hero.level = 5; hero.gold = 340; hero.shards = 12; hero.potions = 3;
    G.questStep = 2; G.discovered = new Set(['hill', 'village', 'lake']);
    stage(0.88, 0.35, 62, 0.718);
  } else if (name === 'map') {
    place(hero, -120, 150, 0.6);
    G.discovered = new Set(REGIONS.map(r => r.id));
    G.questStep = 3; G.beaconLit = false; hero.level = 6; G.mode = 'map';
    stage(0.6, 0.4, 80, 0.5);
  } else if (name === 'combat') {
    place(hero, -428, -84, -0.55); hero.swing = 0.45; hero.level = 7; hero.gold = 512;
    place(G.boss, -505, -200, 2.2);
    G.boss.active = true; G.boss.hp = 41; G.boss.phase2 = true;
    G.questStep = 4; G.beaconLit = true;
    G.enemies.forEach((e, i) => {
      if (e.type === 'skeleton' && i < 20) { place(e, -470 + (i % 3) * 55, -150 - (i % 2) * 40, 2.6); e.state = 'chase'; e.dead = false; }
    });
    G.projectiles.push({ x: -455, y: gh(-455, -120) + 16, z: -120, vx: -180, vz: -260, vy: 4, life: 1.2 });
    damageNumber(-505, G.boss.y + 66, -200, '2', '#ffb45e');
    damageNumber(-470, gh(-470, -150) + 20, -150, '1', '#fff3d6');
    stage(-0.55, 0.22, 76, 0.665);
  } else if (name === 'night') {
    place(hero, -112, 204, 0.4); place(G.horse, -74, 210, 2.4);
    const sella = G.npcs.find(n => n.id === 'sella'), mira = G.npcs.find(n => n.id === 'mira');
    if (sella) place(sella, -104, 168, 3.0);
    if (mira) place(mira, -142, 160, 1.2);
    G.beaconLit = true; G.questStep = 6; hero.level = 8; hero.gold = 690; hero.shards = 21;
    stage(0.4, 0.37, 74, 0.965);
  }
  updateCamera(0, 0);
}
function startGame(fresh) {
  AudioEngine.start();
  const saved = fresh ? null : loadGame();
  if (saved) { applySave(G, saved); toast('Welcome back to Aurelia Vale.', '✦'); }
  else if (fresh) { clearSave(); toast('A new journey begins on Pilgrim Hill.', '✦'); }
  $('title-screen').style.display = 'none'; $('help-screen').style.display = 'none';
  G.mode = 'play'; camera.yaw = G.hero.heading; camera.pitch = 0.36; camera.dist = 84;
  if (G.questStep === 0) setTimeout(() => toast('Talk to Elder Mira in Hearthollow.', '◆'), 600);
  saveGame(G);
}
function reviveHero() {
  const hero = G.hero;
  hero.hearts = hero.maxHearts; hero.mana = hero.maxMana;
  hero.x = -120; hero.z = 190; hero.y = gh(hero.x, hero.z);
  hero.gold = Math.max(0, hero.gold - 20); G.mount = null;
  $('death-screen').style.display = 'none';
  G.mode = 'play'; toast('You wake in Hearthollow. (-20 gold)', '☀'); saveGame(G);
}
function handleModeKeys() {
  if (G.mode === 'title') { if (pressed('Enter')) startGame(!hasSave()); return; }
  if (G.mode === 'dialogue') {
    if (pressed('KeyE') || pressed('Space') || pressed('Enter')) { Input.framePressed.delete('KeyE'); advanceDialogue(); }
    return;
  }
  if (G.mode === 'craft') {
    if (pressed('KeyE') || pressed('Escape')) { Input.framePressed.delete('KeyE'); closeCrafting(); }
    return;
  }
  if (G.mode === 'map') { if (pressed('KeyM') || pressed('Tab') || pressed('Escape')) G.mode = 'play'; return; }
  if (G.mode === 'pause') {
    if (pressed('Escape') || pressed('KeyP')) { $('pause-screen').style.display = 'none'; G.mode = 'play'; }
    return;
  }
  if (G.mode === 'dead') return;
  if (G.mode === 'play') {
    if (pressed('KeyN')) toast(AudioEngine.toggleMute() ? 'Sound off' : 'Sound on', '♪');
    else if (pressed('KeyM') || pressed('Tab')) G.mode = 'map';
    else if (pressed('Escape') || pressed('KeyP')) { $('pause-screen').style.display = 'flex'; G.mode = 'pause'; }
    else if (pressed('KeyE')) {
      const near = nearestInteractable();
      if (near) { Input.framePressed.delete('KeyE'); near.action(); }
    }
  }
}
let lastFrame = performance.now(), fpsCount = 0, fpsTime = 0, currentFps = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  fpsCount++; fpsTime += dt;
  if (fpsTime >= 1) { currentFps = fpsCount; fpsCount = 0; fpsTime = 0; }
  Input.beginFrame();
  const tNow = now / 1000;
  if (!G.frozen) {
    handleModeKeys();
    if (G.mode === 'play') {
      updateHero(dt); updateHorseIdle(dt); updateNpcs(dt); updateEnemies(dt);
      updateBoss(dt); updateProjectiles(dt); updateWildlife(dt);
      updateFishing(dt); checkDiscoveryAndQuests(); updateWorldClock(dt);
      const near = nearestInteractable();
      G.prompt = near ? near.label : null;
      for (const dn of G.damageNumbers) dn.age += dt;
      G.damageNumbers = G.damageNumbers.filter(dn => dn.age < 1.15);
    }
    updateCamera(dt, tNow);
  }
  renderScene(tNow, G.frozen ? 0 : dt);
  if (G.mode !== 'title') { drawHud(G, tNow); if (G.mode === 'map') drawFullMap(G, tNow); }
  Input.endFrame();
}
function boot() {
  Input.init(() => AudioEngine.start());
  const shot = new URLSearchParams(location.search).get('shot');
  $('title-screen').style.display = 'flex';
  if (hasSave()) $('btn-continue').style.display = 'inline-block';
  $('btn-continue').onclick = () => startGame(false);
  $('btn-new-game').onclick = () => startGame(true);
  $('btn-how-to-play').onclick = () => { $('help-screen').style.display = 'flex'; };
  $('btn-help-back').onclick = () => { $('help-screen').style.display = 'none'; };
  $('btn-resume').onclick = () => { $('pause-screen').style.display = 'none'; G.mode = 'play'; };
  $('btn-pause-help').onclick = () => { $('help-screen').style.display = 'flex'; };
  $('btn-pause-title').onclick = () => { saveGame(G); location.reload(); };
  $('btn-revive').onclick = reviveHero;
  if (shot) setupShot(shot);
  requestAnimationFrame(frame);
}
window.__vale = { G, startGame, setupShot, saveGame, loadGame, Input, heroAttack, castBolt,
  camera, groundHeight, get fps() { return currentFps; } };
boot();
