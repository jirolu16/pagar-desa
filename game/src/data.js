// PAGAR DESA data: 10 hero classes, 24 abilities, 12 enemy kinds, 8 terrains,
// 20 campaign missions across 5 biomes, 5 modes. All names and art are original.

// Ability kinds the engine understands: strike, aoe, heal, shield, poison,
// stun, dash, volley (hits every foe in range), rally (buff allies), drain.
export const ABILITIES = {
  // Kapten (captain)
  perintah:  { name: 'Perintah Serbu', kind: 'rally',  cd: 3, power: 3, range: 3, desc: 'Allies in 3 tiles gain +3 ATK for 2 turns' },
  tebasan:   { name: 'Tebasan Kapten', kind: 'strike', cd: 2, power: 9, range: 1, desc: 'Heavy slash, +9 damage' },
  // Pendekar (swordsman)
  jurus:     { name: 'Jurus Bayangan', kind: 'dash',   cd: 3, power: 7, range: 3, desc: 'Dash to a foe within 3 and strike +7' },
  putaran:   { name: 'Putaran Keris',  kind: 'aoe',    cd: 3, power: 6, range: 1, desc: 'Spin hits all adjacent foes' },
  // Pemanah (archer)
  hujan:     { name: 'Hujan Panah',    kind: 'aoe',    cd: 4, power: 6, range: 4, desc: 'Arrow rain on a 3x3 area at range 4' },
  bidik:     { name: 'Bidik Kepala',   kind: 'strike', cd: 3, power: 8, range: 5, crit: 60, desc: 'Long shot, +8 dmg, 60% crit' },
  // Dukun (healer)
  mantra:    { name: 'Mantra Sembuh',  kind: 'heal',   cd: 2, power: 14, range: 3, desc: 'Heal an ally for 14' },
  pagar:     { name: 'Pagar Gaib',     kind: 'shield', cd: 3, power: 12, range: 3, desc: 'Shield an ally for 12' },
  // Tombak (spearman)
  tusuk:     { name: 'Tusuk Lurus',    kind: 'strike', cd: 2, power: 6, range: 2, desc: 'Spear thrust at range 2, +6' },
  benteng:   { name: 'Benteng Tombak', kind: 'shield', cd: 4, power: 10, range: 0, desc: 'Self shield 10, brace' },
  // Penunggang (rider)
  terjang:   { name: 'Terjangan Kuda', kind: 'dash',   cd: 3, power: 8, range: 4, desc: 'Charge a foe within 4, +8' },
  cambuk:    { name: 'Cambuk Petir',   kind: 'stun',   cd: 3, power: 4, range: 2, desc: 'Whip a foe: damage + stun' },
  // Peracun (poisoner)
  racun:     { name: 'Racun Upas',     kind: 'poison', cd: 2, power: 4, range: 3, desc: 'Poison a foe for 3 turns' },
  kabut:     { name: 'Kabut Beracun',  kind: 'aoe',    cd: 4, power: 4, range: 3, poison: 1, desc: 'Poison cloud 3x3 at range 3' },
  // Pandai (smith / tank)
  palu:      { name: 'Palu Bumi',      kind: 'aoe',    cd: 3, power: 7, range: 1, desc: 'Ground slam, adjacent foes' },
  tempa:     { name: 'Tempa Baja',     kind: 'shield', cd: 3, power: 14, range: 2, desc: 'Forge an ally a 14 shield' },
  // Penari (dancer / support)
  tari:      { name: 'Tari Semangat',  kind: 'rally',  cd: 3, power: 2, range: 3, heal: 5, desc: 'Allies +2 ATK and heal 5' },
  kipas:     { name: 'Kipas Api',      kind: 'strike', cd: 2, power: 7, range: 2, desc: 'Fire fan at range 2, +7' },
  // Pemburu (hunter)
  jerat:     { name: 'Jerat Kaki',     kind: 'stun',   cd: 3, power: 3, range: 4, desc: 'Snare a foe at range 4: stun' },
  panahApi:  { name: 'Panah Api',      kind: 'strike', cd: 2, power: 7, range: 4, burn: 1, desc: 'Burning arrow, +7 and burn' },
  // 4 squad orders, shared, bought with morale
  orderVolley:{ name: 'Order: Volley', kind: 'volley', cd: 5, power: 5, range: 99, desc: 'Every hero shoots: 5 dmg to all foes in their range' },
  orderHorn: { name: 'Order: War Horn', kind: 'rally', cd: 5, power: 4, range: 99, desc: 'Whole squad +4 ATK for 2 turns' },
  orderFeast:{ name: 'Order: Feast',  kind: 'heal',   cd: 5, power: 10, range: 99, all: 1, desc: 'Whole squad heals 10' },
  orderGate: { name: 'Order: Close Gate', kind: 'shield', cd: 5, power: 8, range: 99, all: 1, desc: 'Whole squad gains 8 shield' },
};
export const ORDERS = ['orderVolley', 'orderHorn', 'orderFeast', 'orderGate'];

export const CLASSES = [
  { id:'kapten',   name:'Kapten',    role:'Leader',   hp:34, atk:9,  def:3, move:4, range:1, spd:7, color:'#e8b13a', dark:'#8a6414', weapon:'sword', abilities:['perintah','tebasan'], desc:'Village captain. Buffs the line, hits hard.' },
  { id:'pendekar', name:'Pendekar',  role:'Blade',    hp:28, atk:11, def:2, move:5, range:1, spd:9, color:'#d84a4a', dark:'#7c2222', weapon:'keris', abilities:['jurus','putaran'], desc:'Fast keris fighter, dashes through gaps.' },
  { id:'pemanah',  name:'Pemanah',   role:'Archer',   hp:22, atk:9,  def:1, move:4, range:4, spd:8, color:'#4aa35e', dark:'#265c34', weapon:'bow', abilities:['hujan','bidik'], desc:'Longbow from the rice-field bunds.' },
  { id:'dukun',    name:'Dukun',     role:'Healer',   hp:22, atk:5,  def:1, move:4, range:3, spd:6, color:'#9a6ae0', dark:'#55307f', weapon:'staff', abilities:['mantra','pagar'], desc:'Heals and wards with old mantras.' },
  { id:'tombak',   name:'Penombak',  role:'Spear',    hp:32, atk:8,  def:4, move:4, range:2, spd:5, color:'#3a8fd8', dark:'#1e4f7c', weapon:'spear', abilities:['tusuk','benteng'], desc:'Reach 2 spear wall. Hard to move.' },
  { id:'penunggang',name:'Penunggang',role:'Rider',   hp:30, atk:10, def:2, move:7, range:1, spd:10,color:'#e07a2e', dark:'#7c4214', weapon:'lance', abilities:['terjang','cambuk'], desc:'Horse rider, fastest on the field.' },
  { id:'peracun',  name:'Peracun',   role:'Poison',   hp:23, atk:7,  def:1, move:5, range:3, spd:9, color:'#57c7a3', dark:'#276b55', weapon:'blow', abilities:['racun','kabut'], desc:'Upas poison melts armour over time.' },
  { id:'pandai',   name:'Pandai Besi',role:'Tank',    hp:42, atk:8,  def:5, move:3, range:1, spd:4, color:'#8d99ae', dark:'#46536b', weapon:'hammer', abilities:['palu','tempa'], desc:'Village smith. A walking gate.' },
  { id:'penari',   name:'Penari',    role:'Dancer',   hp:24, atk:7,  def:2, move:5, range:2, spd:9, color:'#e86ab0', dark:'#7c2a55', weapon:'fan', abilities:['tari','kipas'], desc:'War dance lifts every heart nearby.' },
  { id:'pemburu',  name:'Pemburu',   role:'Hunter',   hp:25, atk:10, def:1, move:5, range:4, spd:8, color:'#a3b83a', dark:'#5a6414', weapon:'bow', abilities:['jerat','panahApi'], desc:'Snares and burning arrows.' },
];

export const ENEMIES = [
  { id:'rampok',   name:'Rampok',      hp:20, atk:7,  def:1, move:4, range:1, spd:6, color:'#6b4a3a', weapon:'sword', desc:'Road bandit' },
  { id:'begal',    name:'Begal',       hp:18, atk:9,  def:0, move:6, range:1, spd:9, color:'#4a4a55', weapon:'keris', desc:'Fast ambusher' },
  { id:'pemanahM', name:'Pemanah Liar',hp:17, atk:8,  def:0, move:4, range:4, spd:7, color:'#5a6b3a', weapon:'bow', desc:'Wild archer' },
  { id:'beruang',  name:'Beruang',     hp:38, atk:11, def:2, move:4, range:1, spd:5, color:'#7a5230', weapon:'claw', desc:'Forest bear' },
  { id:'babi',     name:'Babi Hutan',  hp:26, atk:9,  def:1, move:6, range:1, spd:8, color:'#8a6a5a', weapon:'tusk', desc:'Charges straight' },
  { id:'ular',     name:'Ular Sawah',  hp:16, atk:6,  def:0, move:5, range:1, spd:8, color:'#3a7c4a', weapon:'fang', poison:1, desc:'Venomous snake' },
  { id:'monyet',   name:'Monyet Liar', hp:15, atk:6,  def:0, move:7, range:2, spd:10,color:'#9a7a4a', weapon:'stone', desc:'Throws stones' },
  { id:'dukunM',   name:'Dukun Gelap', hp:20, atk:8,  def:1, move:4, range:3, spd:6, color:'#3a2a55', weapon:'staff', healer:1, desc:'Heals its pack' },
  { id:'raksasa',  name:'Raksasa Kecil',hp:52,atk:13, def:4, move:3, range:1, spd:3, color:'#5a7c6b', weapon:'club', desc:'Slow, huge' },
  { id:'siluman',  name:'Siluman',     hp:24, atk:10, def:2, move:6, range:1, spd:10,color:'#2a3a4a', weapon:'claw', desc:'Strikes from mist' },
  { id:'panglima', name:'Panglima',    hp:44, atk:12, def:4, move:4, range:2, spd:7, color:'#7c2222', weapon:'spear', boss:1, desc:'Bandit warlord' },
  { id:'naga',     name:'Naga Rawa',   hp:70, atk:14, def:4, move:4, range:3, spd:6, color:'#1e6b6b', weapon:'breath', boss:1, aoe:1, desc:'Swamp dragon, breathes in a splash' },
];

export const TERRAIN = {
  '.': { name:'Field',   cost:1, cover:0,  def:0 },
  'r': { name:'Rice',    cost:2, cover:15, def:1 },
  'f': { name:'Forest',  cost:2, cover:30, def:2 },
  'h': { name:'Hill',    cost:2, cover:10, def:1, high:1 },
  'w': { name:'River',   cost:99, cover:0, def:0, block:1 },
  'b': { name:'Bridge',  cost:1, cover:0,  def:0 },
  's': { name:'Shrine',  cost:1, cover:20, def:2, heal:3 },
  'v': { name:'Village', cost:1, cover:25, def:2 },
  'x': { name:'Rock',    cost:99, cover:0, def:0, block:1 },
};

// 20 missions: name, biome, objective, enemy budget, boss at 10 and 20.
const M = (name, biome, objective, foes, note) => ({ name, biome, objective, foes, note });
export const MISSIONS = [
  M('Begal at the Bund','sawah','rout',4,'Bandits block the rice bund.'),
  M('Monkeys in the Mango Trees','kebun','rout',5,'Stone-throwing monkeys raid the orchard.'),
  M('Snake in the Paddy','sawah','rout',5,'Something moves between the stalks.'),
  M('Hold the Bridge','sungai','survive',6,'Hold the bridge for 6 turns.'),
  M('Boars at Dusk','hutan','rout',6,'Wild boars charge the granary.'),
  M('The Shrine Path','bukit','capture',6,'Stand on the shrine to reclaim it.'),
  M('Bear of the Teak Forest','hutan','rout',7,'A bear has claimed the teak grove.'),
  M('Dark Dukun','rawa','rout',7,'A dark healer mends the bandits.'),
  M('River Ambush','sungai','rout',8,'Arrows from both banks.'),
  M('Panglima of the Toll Road','bukit','boss',8,'The warlord collects his toll in blood.'),
  M('Mist over the Swamp','rawa','rout',8,'Siluman hunt in the mist.'),
  M('Granary Defence','desa','survive',9,'Survive 7 turns, protect the harvest.'),
  M('Two Bridges','sungai','capture',9,'Take the far shrine across the river.'),
  M('Orchard War','kebun','rout',9,'Monkeys, boars and bandits, all at once.'),
  M('Hill of Rocks','bukit','rout',10,'High ground wins this one.'),
  M('The Little Giant','hutan','rout',10,'It is only little by giant standards.'),
  M('Night of the Siluman','rawa','survive',10,'Survive 8 turns of mist.'),
  M('Village Gate','desa','capture',11,'Retake the gate shrine.'),
  M('Warlord\'s Revenge','bukit','rout',11,'The toll road burns.'),
  M('Naga Rawa','rawa','boss',11,'The swamp dragon wakes. End it.'),
];
export const BIOMES = {
  sawah:{ label:'Rice Fields', sky:['#f7d98a','#a8d8a0'], ground:'#7fae4e', alt:'#8fbc5a' },
  kebun:{ label:'Orchard',     sky:['#ffe3a3','#b5d99a'], ground:'#6da34a', alt:'#7db356' },
  sungai:{label:'River',       sky:['#bfe3f2','#a8d8a0'], ground:'#79a855', alt:'#87b562' },
  hutan:{ label:'Teak Forest', sky:['#cfe8c0','#7fae7a'], ground:'#4e7c3e', alt:'#5a8a48' },
  bukit:{ label:'Hills',       sky:['#f2d8a8','#c8b88a'], ground:'#9aa855', alt:'#aab562' },
  rawa:{  label:'Swamp',       sky:['#c8d8c8','#7a9a8a'], ground:'#5a7c5e', alt:'#688a6a' },
  desa:{  label:'Village',     sky:['#ffd9a0','#e8c898'], ground:'#a8905a', alt:'#b89c62' },
};
export const MODES = ['Campaign', 'Daily Seed', 'Skirmish', 'Endless', 'Boss Rush'];
export const HERO_NAMES = ['Sari','Bima','Wulan','Jaka','Rara','Damar','Intan','Galih','Sekar','Bagas','Laras','Tirta'];
