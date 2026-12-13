// PAGAR DESA main: screens, input (mouse / touch / keyboard), modes, save.
import { CLASSES, MISSIONS, ABILITIES, BIOMES } from './data.js';
import { Battle, missionBattle, W, H, key, dist } from './engine.js';
import { draw, regions, OX, OY, TILE } from './render.js';
import { ensureAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const c = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const defaultSave = () => ({
  gold: 120, unlocked: 1, cleared: [], wins: 0,
  squad: ['kapten', 'pendekar', 'pemanah', 'dukun', 'tombak', 'penunggang'],
  upgrades: {},
});
let save = defaultSave();
try { const raw = localStorage.getItem('pagar-desa-save'); if (raw) save = { ...defaultSave(), ...JSON.parse(raw) }; } catch {}
if (shot) save = { ...defaultSave(), gold: 340, unlocked: 14, cleared: [0,1,2,3,4,5,6,7,8,9,10,11,12], wins: 13 };
const persist = () => { try { localStorage.setItem('pagar-desa-save', JSON.stringify(save)); } catch {} };

const st = {
  screen: 'title', save, battle: null, title: '', selected: null, hoverUnit: null,
  mode: 'move', ability: null, reach: new Map(), cursor: { x: 0, y: 3 },
  particles: [], reward: '', nextLabel: 'Continue', missionIndex: -1, modeName: 'Campaign',
  endlessWave: 0, bossStep: 0, settled: false,
};

function heroesFor(levelBoost = 0) {
  return save.squad.slice(0, 6).map((id, i) => ({
    def: CLASSES.find(x => x.id === id),
    level: 1 + levelBoost + (save.upgrades[id] || 0),
    name: ['Sari','Bima','Wulan','Jaka','Rara','Damar'][i] + ' the ' + CLASSES.find(x => x.id === id).name,
  }));
}
function startBattle(battle, title) {
  st.battle = battle; st.title = title; st.screen = 'battle';
  st.selected = battle.heroes()[0] || null; st.mode = 'move'; st.ability = null;
  st.reward = ''; st.settled = false; refreshReach();
}
function refreshReach() {
  st.reach = st.selected && !st.selected.moved && !st.selected.acted
    ? st.battle.reachable(st.selected).cost : new Map();
}
function startMission(i) {
  st.missionIndex = i; st.modeName = 'Campaign';
  const m = MISSIONS[i];
  startBattle(missionBattle(i, save.squad, save.upgrades), `Mission ${i + 1}: ${m.name}`);
  st.nextLabel = i < 19 ? 'Next Mission ▶' : 'Campaign Map';
}
function startMode(mode) {
  st.modeName = mode; st.missionIndex = -1;
  if (mode === 'Campaign') { st.screen = 'campaign'; return; }
  const biomes = Object.keys(BIOMES);
  if (mode === 'Daily Seed') {
    const d = new Date(); const seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    startBattle(new Battle({ seed, biome: biomes[seed % biomes.length], objective: 'rout', heroes: heroesFor(2), foeCount: 9, difficulty: 3 }),
      `Daily Seed ${d.toISOString().slice(0, 10)}`);
  } else if (mode === 'Skirmish') {
    const seed = (Date.now() % 100000) | 0;
    startBattle(new Battle({ seed, biome: biomes[seed % biomes.length], objective: ['rout','capture','survive'][seed % 3], heroes: heroesFor(2), foeCount: 8, difficulty: 2, surviveTurns: 6 }),
      'Skirmish: random field');
  } else if (mode === 'Endless') {
    st.endlessWave = 1;
    startBattle(new Battle({ seed: 555 + st.endlessWave, biome: 'rawa', objective: 'rout', heroes: heroesFor(2), foeCount: 6 + st.endlessWave, difficulty: 2 + st.endlessWave }),
      'Endless: Wave 1');
    st.nextLabel = 'Next Wave ▶';
  } else if (mode === 'Boss Rush') {
    st.bossStep = 0;
    startBattle(new Battle({ seed: 909, biome: 'bukit', objective: 'boss', heroes: heroesFor(3), foeCount: 5, difficulty: 3, bossId: 'panglima' }),
      'Boss Rush 1/2: Panglima');
    st.nextLabel = 'Next Boss ▶';
  }
}

function floatersFromEvents() {
  const b = st.battle; if (!b) return;
  for (const e of b.events.splice(0)) {
    const x = OX + e.x * TILE + TILE / 2, y = OY + (e.y ?? 0) * TILE + 18;
    if (e.type === 'dmg') { st.particles.push({ text: '-' + e.amount, x, y, size: 22, color: e.shielded ? '#9ad8ff' : '#ffdf6b', life: 1 }); sfx.hit(); }
    if (e.type === 'miss') { st.particles.push({ text: 'MISS', x, y, size: 16, color: '#e8e8e8', life: 1 }); sfx.miss(); }
    if (e.type === 'heal') { st.particles.push({ text: '+' + e.amount, x, y, size: 19, color: '#7dff8a', life: 1 }); sfx.heal(); }
    if (e.type === 'shield') { st.particles.push({ text: '🛡+' + e.amount, x, y, size: 17, color: '#9ad8ff', life: 1 }); sfx.shield(); }
    if (e.type === 'death') { st.particles.push({ text: '💀', x, y, size: 26, color: '#fff', life: 1 }); sfx.death(); }
    if (e.type === 'attack') (e.weapon === 'bow' || e.weapon === 'blow' ? sfx.bow : sfx.sword)();
    if (e.type === 'ability') { if (e.kind === 'poison') sfx.poison(); else if (e.kind === 'stun') sfx.stun(); else if (e.kind === 'rally' || e.kind === 'volley') sfx.horn(); }
  }
}
function settle() {
  const b = st.battle;
  if (!b || !b.over || st.settled) return;
  st.settled = true;
  if (b.over === 'win') {
    sfx.win(); save.wins++;
    const gold = 40 + b.kills * 8 + b.heroes().length * 6;
    save.gold += gold; st.reward = `+${gold} gold · squad healed for the next fight`;
    if (st.missionIndex >= 0) {
      if (!save.cleared.includes(st.missionIndex)) save.cleared.push(st.missionIndex);
      save.unlocked = Math.max(save.unlocked, Math.min(20, st.missionIndex + 2));
    }
    sfx.coin();
  } else { sfx.lose(); st.reward = 'No gold. Regroup at the squad screen and retry.'; st.nextLabel = 'Retry'; }
  persist();
}
function afterAction() {
  floatersFromEvents(); settle();
  const b = st.battle;
  if (b && !b.over && st.selected && (st.selected.acted || !st.selected.alive)) {
    const next = b.heroes().find(u => !u.acted);
    st.selected = next || st.selected; st.mode = 'move'; st.ability = null;
  }
  refreshReach();
}

function clickTile(x, y) {
  const b = st.battle; if (!b || b.over || b.phase !== 'hero') return;
  st.cursor = { x, y };
  const u = b.unitAt(x, y);
  const sel = st.selected;
  // ability targeting
  if (sel && st.mode === 'ability' && st.ability && !sel.acted) {
    const ab = ABILITIES[st.ability];
    if (Math.abs(x - sel.x) + Math.abs(y - sel.y) <= ab.range) {
      b.useAbility(sel, st.ability, x, y); st.mode = 'move'; st.ability = null; afterAction(); return;
    }
  }
  // attack a foe in range
  if (sel && u && u.side === 'foe' && !sel.acted && dist(sel, u) <= sel.range) {
    b.attack(sel, u); sel.acted = true; afterAction(); return;
  }
  // select own hero
  if (u && u.side === 'hero') { st.selected = u; st.mode = 'move'; st.ability = null; sfx.select(); refreshReach(); return; }
  // move
  if (sel && !sel.moved && !sel.acted && st.reach.has(key(x, y))) {
    sel.face = x >= sel.x ? 1 : -1; sel.x = x; sel.y = y; sel.moved = true;
    sfx.move(); b.say(`${sel.name} moves to ${BIOMES[b.biome].label} (${x + 1},${y + 1}).`);
    b.checkEnd(); afterAction();
  }
}

function doAction(action, data) {
  ensureAudio();
  if (action === 'menu') { st.screen = 'title'; st.battle = null; }
  else if (action === 'mode') startMode(data);
  else if (action === 'mission') startMission(data);
  else if (action === 'squad') st.screen = 'squad';
  else if (action === 'toggleClass') {
    const i = save.squad.indexOf(data);
    if (i >= 0) { if (save.squad.length > 3) save.squad.splice(i, 1); }
    else if (save.squad.length < 6) save.squad.push(data);
    persist(); sfx.select();
  }
  else if (action === 'upgrade') {
    if (save.gold >= 60 && (save.upgrades[data] || 0) < 5) { save.gold -= 60; save.upgrades[data] = (save.upgrades[data] || 0) + 1; persist(); sfx.coin(); }
  }
  else if (action === 'attackMode') { st.mode = 'attack'; st.ability = null; sfx.select(); }
  else if (action === 'ability') { st.mode = 'ability'; st.ability = data; sfx.select(); }
  else if (action === 'order') {
    const b = st.battle;
    if (b && b.morale >= 50) { b.morale -= 50; const any = b.heroes()[0]; if (any) { const keep = any.acted; b.useAbility(any, data, any.x, any.y); any.acted = keep; } afterAction(); }
  }
  else if (action === 'wait') { if (st.selected) { st.selected.acted = true; st.selected.moved = true; afterAction(); } }
  else if (action === 'endTurn') { const b = st.battle; if (b && !b.over) { b.endHeroTurn(); st.selected = b.heroes().find(u => !u.acted) || b.heroes()[0] || null; st.mode = 'move'; afterAction(); } }
  else if (action === 'continue') {
    const b = st.battle;
    if (b && b.over === 'lose') { if (st.missionIndex >= 0) startMission(st.missionIndex); else startMode(st.modeName); }
    else if (st.modeName === 'Endless') { st.endlessWave++; startBattle(new Battle({ seed: 555 + st.endlessWave * 31, biome: 'rawa', objective: 'rout', heroes: heroesFor(2), foeCount: 6 + st.endlessWave, difficulty: 2 + st.endlessWave }), 'Endless: Wave ' + st.endlessWave); st.nextLabel = 'Next Wave ▶'; }
    else if (st.modeName === 'Boss Rush' && st.bossStep === 0) { st.bossStep = 1; startBattle(new Battle({ seed: 919, biome: 'rawa', objective: 'boss', heroes: heroesFor(3), foeCount: 6, difficulty: 4, bossId: 'naga' }), 'Boss Rush 2/2: Naga Rawa'); st.nextLabel = 'Menu'; }
    else if (st.missionIndex >= 0 && st.missionIndex < 19) startMission(st.missionIndex + 1);
    else st.screen = 'campaign';
  }
}

function pointerPos(e) {
  const r = canvas.getBoundingClientRect();
  const src = e.touches ? e.touches[0] : e;
  return { x: (src.clientX - r.left) * 1280 / r.width, y: (src.clientY - r.top) * 720 / r.height };
}
canvas.addEventListener('pointerdown', e => {
  ensureAudio();
  const p = pointerPos(e);
  for (let i = regions.length - 1; i >= 0; i--) {
    const r = regions[i];
    if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) { doAction(r.action, r.data); return; }
  }
  if (st.screen === 'battle') {
    const tx = Math.floor((p.x - OX) / TILE), ty = Math.floor((p.y - OY) / TILE);
    if (tx >= 0 && ty >= 0 && tx < W && ty < H) clickTile(tx, ty);
  }
});
canvas.addEventListener('pointermove', e => {
  if (st.screen !== 'battle' || !st.battle) return;
  const p = pointerPos(e);
  const tx = Math.floor((p.x - OX) / TILE), ty = Math.floor((p.y - OY) / TILE);
  st.hoverUnit = (tx >= 0 && ty >= 0 && tx < W && ty < H) ? st.battle.unitAt(tx, ty) || null : null;
});
window.addEventListener('keydown', e => {
  ensureAudio();
  if (st.screen !== 'battle' || !st.battle) return;
  const b = st.battle, cur = st.cursor;
  if (e.key === 'ArrowLeft') cur.x = Math.max(0, cur.x - 1);
  else if (e.key === 'ArrowRight') cur.x = Math.min(W - 1, cur.x + 1);
  else if (e.key === 'ArrowUp') cur.y = Math.max(0, cur.y - 1);
  else if (e.key === 'ArrowDown') cur.y = Math.min(H - 1, cur.y + 1);
  else if (e.key === 'Enter') clickTile(cur.x, cur.y);
  else if (e.key === 'Tab') { e.preventDefault(); const hs = b.heroes().filter(u => !u.acted); if (hs.length) { const i = hs.indexOf(st.selected); st.selected = hs[(i + 1) % hs.length]; st.mode = 'move'; st.cursor = { x: st.selected.x, y: st.selected.y }; refreshReach(); } }
  else if (e.key === ' ') { e.preventDefault(); doAction('wait'); }
  else if (e.key === 'e' || e.key === 'E') doAction('endTurn');
  else if (e.key === 'Escape') { st.mode = 'move'; st.ability = null; }
  else if ((e.key === '1' || e.key === '2') && st.selected) {
    const aid = st.selected.abilities[Number(e.key) - 1];
    if (aid && !(st.selected.cd[aid] > 0)) doAction('ability', aid);
  }
});

// Deterministic screenshot scenes (real game states, seeded).
if (shot === 'battle' || shot === 'boss') {
  const idx = shot === 'boss' ? 19 : 4;
  startMission(idx);
  const b = st.battle;
  // advance heroes into contact so ranges and foes read clearly
  b.heroes().forEach((u, i) => { u.x = 3 + (i % 2); u.y = 1 + i; });
  const fspots=[[8,0],[9,1],[11,1],[8,2],[9,5],[11,5],[8,6],[9,7],[11,7],[8,4],[11,3]]; let fi=0; b.foes().forEach((u) => { if (!u.boss && fi<fspots.length) { u.x=fspots[fi][0]; u.y=fspots[fi][1]; fi++; } });
  st.selected = b.heroes()[2]; st.mode = 'move'; refreshReach();
  b.turn = 3; b.morale = 62;
  b.say('Pemanah takes the hill. Forest cover -30% to be hit.');
  b.say('Babi Hutan charges the granary road.');
  st.cursor = { x: 8, y: 3 }; st.hoverUnit = b.foes()[0];
} else if (shot === 'campaign') st.screen = 'campaign';
else if (shot === 'squad') st.screen = 'squad';
else if (shot === 'title') st.screen = 'title';

let last = 0;
function frame(t) {
  const dt = Math.min(50, t - last); last = t;
  for (const p of st.particles) { p.y -= dt * 0.045; p.life -= dt / 1100; }
  st.particles = st.particles.filter(p => p.life > 0);
  draw(c, st, shot ? 1200 : t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
