'use strict';
/* Aurelia Vale — the journey saves itself: hero, quest, discovered places,
   chests, shards, beacon and Warden, so Continue resumes the same vale. */
const SAVE_KEY = 'aurelia-vale-save-v1';
function saveGame(G) {
  try {
    const h = G.hero;
    localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1,
      hero: { x: h.x, z: h.z, heading: h.heading, hearts: h.hearts, maxHearts: h.maxHearts,
        level: h.level, xp: h.xp, xpNext: h.xpNext, gold: h.gold, potions: h.potions,
        herbs: h.herbs, fish: h.fish, shards: h.shards },
      questStep: G.questStep, questCount: G.questCount, discovered: [...G.discovered],
      chestsOpened: chests.filter(c => c.opened).map(c => c.id),
      shardsTaken: shards.filter(s => s.taken).map(s => s.id),
      beaconLit: G.beaconLit, bossDead: G.boss.dead, kills: G.kills, fishCaught: G.fishCaught,
      timeOfDay: G.timeOfDay, dayCount: G.dayCount,
      horse: { x: G.horse.x, z: G.horse.z }, boat: { x: G.boat.x, z: G.boat.z } }));
    return true;
  } catch (err) { return false; }
}
function loadGame() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    return data && data.v === 1 && data.hero ? data : null;
  } catch (err) { return null; }
}
function hasSave() { return loadGame() !== null; }
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (err) { /* private mode */ } }
function applySave(G, data) {
  Object.assign(G.hero, data.hero);
  G.hero.y = groundHeight(G.hero.x, G.hero.z); G.hero.vy = 0;
  G.questStep = clampNum(data.questStep || 0, 0, QUEST_CHAIN.length - 1);
  G.questCount = data.questCount || 0; G.discovered = new Set(data.discovered || []);
  for (const chest of chests) chest.opened = (data.chestsOpened || []).includes(chest.id);
  for (const shard of shards) shard.taken = (data.shardsTaken || []).includes(shard.id);
  G.beaconLit = !!data.beaconLit; G.boss.dead = !!data.bossDead;
  G.kills = data.kills || 0; G.fishCaught = data.fishCaught || 0;
  G.timeOfDay = typeof data.timeOfDay === 'number' ? data.timeOfDay : 0.36;
  G.dayCount = data.dayCount || 1;
  if (data.horse) { G.horse.x = data.horse.x; G.horse.z = data.horse.z; }
  if (data.boat) { G.boat.x = data.boat.x; G.boat.z = data.boat.z; }
}
