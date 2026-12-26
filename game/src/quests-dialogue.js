'use strict';
/* Aurelia Vale — the story thread and the people who tell it. A seven-step
   main quest carries the hero from Pilgrim Hill to the Warden, but every
   step can be ignored: the vale itself is the game. */
const QUEST_CHAIN = [
  { id: 'arrive', title: 'The Drowned Crown', text: 'Speak with Elder Mira in Hearthollow Village',
    target: () => ({ x: -138, z: 108, label: 'Elder Mira' }) },
  { id: 'slimes', title: 'A Village Beset', text: 'Drive off the meadow slimes (0/3)',
    target: () => ({ x: -285, z: 225, label: 'Slime meadow' }) },
  { id: 'shrine', title: 'What the Lake Keeps', text: 'Sail to the Shrine of the Drowned Crown',
    target: () => ({ x: 575, z: -70, label: 'The Shrine' }) },
  { id: 'beacon', title: 'The Low Sun', text: 'Relight the Beacon (E at its base)',
    target: () => ({ x: -35, z: -565, label: 'The Beacon' }) },
  { id: 'warden', title: 'The Sundered Court', text: 'Face Vael, Warden of the Sundered Court',
    target: () => ({ x: -505, z: -195, label: 'Vael' }) },
  { id: 'crown', title: 'Crown of the Vale', text: 'Return to Elder Mira — the vale is yours',
    target: () => ({ x: -138, z: 108, label: 'Elder Mira' }) },
  { id: 'free', title: 'Aurelia Vale', text: 'Free roam: 30 sun shards, 9 chests, 13 named places',
    target: () => null },
];
const NPC_DIALOGUE = { // each villager: who they are, what they teach, one joke
  mira: ['I am Mira, elder of Hearthollow.',
    'The Beacon is dark, and things with teeth have noticed.',
    'Drive off three slimes in the south meadow.',
    'Then the lake shrine. Finn keeps a boat.',
    'Do not bargain with the Warden.'],
  brom: ['Brom. Smith. Bent iron I can straighten.',
    'Swing in threes — first opens, second widens, third finishes.',
    'Golems? Bring magic. Stone cannot laugh at fire.'],
  sella: ['Sella, baker. Mind the flour — practically my uniform.',
    'Herbs and fish at any campfire; that\u2019s the whole secret.',
    'Clear the meadow and the first loaf is on the house.'],
  finn: ['Finn. I fish Glassmere and mend nets.',
    'That\u2019s my boat at the dock. Bring her back whole.',
    'Fishing: shore, press F, strike in the gold.'],
  wren: ['Wren. I keep the Whisperwood\u2019s herbs.',
    'At a campfire: herbs to salve, fish to supper.',
    'Wolves hunt at dusk. Dodge roll: C.'],
  oldtam: ['Old Tam, keeper of Gullcry Light for fifty-one years. Never gone dark.',
    'From the top: peak, court, dunes, sea. Best seat in Aurelia.',
    'When the Beacon burned, the two lights answered each other.'],
  pella: ['Pella. I trap the south and know every dune by its mood.',
    'Bandits work the caravan route — rich purses, poor manners.',
    'Rest at my campfire; the desert respects a guest.'],
  joss: ['Joss, miller. The sails turn, the village eats.',
    'Skywatch Tower — whole vale in one glance, and a cache.',
    'Glide: jump from somewhere high and hold Space.'],
  merchant: ['Saffron, merchant. Spices, silk and stories.',
    'Sun shards: thirty, scattered where the curious walk.',
    'A chestnut grazes by Pilgrim Hill — press E beside her.'],
};
const NPC_SMALLTALK = ['Fine light today.', 'Mind the roads after dark.', 'The vale has decided to keep you.'];
const REGION_LORE = {
  vale: 'Every road ends at Hearthollow\u2019s well.', village: 'Fourteen hearths, one well.',
  lake: 'Glassmere drowned a crown.', lighthouse: 'Never gone dark in fifty-one years.',
  peak: 'Snow in midsummer.', ruins: 'Now Vael judges everyone.',
  wood: 'The trees lean in.', dunes: 'A small desert, politely lost.',
  coast: 'Gulls, salt and wrecks.', beacon: 'It answered the lighthouse, once.',
  stones: 'Older than the vale.', trapper: 'Smoke, pelts and tall tales.',
  skywatch: 'The whole vale in one glance.',
};
const RECIPES = [ // campfire crafting
  { name: 'Herb Salve', desc: '2 herbs → potion', cost: { herbs: 2 }, give: { potions: 1 } },
  { name: 'Lake Supper', desc: 'fish+herb → +4 hearts', cost: { fish: 1, herbs: 1 }, give: { heal: 4 } },
  { name: 'Vale Feast', desc: '2 fish → full hearts', cost: { fish: 2 }, give: { heal: 99 } },
  { name: 'Shard Lantern', desc: '1 shard → 60 gold', cost: { shards: 1 }, give: { gold: 60 } },
  { name: 'Warden Tonic', desc: '3 herbs → +1 heart', cost: { herbs: 3 }, give: { maxHearts: 1 } },
  { name: 'Mana Elixir', desc: 'herb+fish → magic, XP', cost: { herbs: 1, fish: 1 }, give: { mana: 99, xp: 20 } },
];
const FISH_TABLE = [
  { name: 'Silver Dace', weight: 34, gold: 3 }, { name: 'Glassmere Trout', weight: 26, gold: 6 },
  { name: 'Golden Perch', weight: 16, gold: 11 }, { name: 'Moon Koi', weight: 8, gold: 24 },
  { name: 'Old Boot', weight: 10, gold: 1 }, { name: 'Sunken Coin Purse', weight: 6, gold: 30 },
];
function rollFish() {
  let roll = Math.random() * FISH_TABLE.reduce((sum, f) => sum + f.weight, 0);
  for (const f of FISH_TABLE) { roll -= f.weight; if (roll <= 0) return f; }
  return FISH_TABLE[0];
}

