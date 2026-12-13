// Battle engine: seeded RNG, map generation, BFS movement with terrain cost,
// combat with cover / height / crit / counter, status effects, enemy AI.
import { CLASSES, ENEMIES, TERRAIN, MISSIONS, HERO_NAMES, ABILITIES } from './data.js';

export const W = 12, H = 8;
export function rngFrom(seed) {
  let a = seed >>> 0 || 1;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export const key = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function genMap(seed, biome) {
  const rnd = rngFrom(seed);
  const grid = [];
  for (let y = 0; y < H; y++) { grid.push([]); for (let x = 0; x < W; x++) grid[y].push('.'); }
  const put = (ch, n, x0, x1) => { for (let i = 0; i < n; i++) { const x = x0 + Math.floor(rnd() * (x1 - x0)); const y = Math.floor(rnd() * H); if (grid[y][x] === '.') grid[y][x] = ch; } };
  if (biome === 'sungai' || biome === 'rawa') {
    const rx = 5 + Math.floor(rnd() * 2);
    for (let y = 0; y < H; y++) grid[y][rx] = 'w';
    grid[Math.floor(rnd() * H)][rx] = 'b'; grid[Math.floor(rnd() * H)][rx] = 'b';
    if (biome === 'rawa') put('r', 10, 0, W);
  }
  if (biome === 'sawah') put('r', 18, 2, 10);
  if (biome === 'hutan') { put('f', 16, 1, 11); put('x', 3, 2, 10); }
  if (biome === 'kebun') put('f', 12, 1, 11);
  if (biome === 'bukit') { put('h', 12, 2, 10); put('x', 5, 2, 10); }
  if (biome === 'desa') { put('v', 8, 1, 11); put('f', 5, 1, 11); }
  if (biome === 'rawa') put('f', 7, 1, 11);
  put('f', 4, 2, 10); put('h', 3, 2, 10);
  // shrine objective on the enemy side, spawn columns kept clear
  grid[3][10] = 's';
  for (let y = 0; y < H; y++) { if (TERRAIN[grid[y][0]].block) grid[y][0] = '.'; if (TERRAIN[grid[y][1]].block) grid[y][1] = '.'; if (TERRAIN[grid[y][11]].block) grid[y][11] = '.'; }
  return grid;
}

let uid = 1;
export function makeUnit(def, side, x, y, level = 1, name) {
  const bonus = side === 'hero' ? (level - 1) : 0;
  return {
    id: uid++, defId: def.id, name: name || def.name, className: def.name, side, x, y,
    maxHp: def.hp + bonus * 4, hp: def.hp + bonus * 4,
    atk: def.atk + bonus, def: def.def + Math.floor(bonus / 2),
    move: def.move, range: def.range, spd: def.spd, color: def.color, dark: def.dark || '#333',
    weapon: def.weapon, abilities: def.abilities || [], boss: !!def.boss,
    shield: 0, poison: 0, burn: 0, stun: 0, buffAtk: 0, buffTurns: 0,
    moved: false, acted: false, cd: {}, level, alive: true, face: side === 'hero' ? 1 : -1,
    poisonOnHit: !!def.poison, healer: !!def.healer, aoeHit: !!def.aoe,
  };
}

export class Battle {
  constructor({ seed, biome, objective, heroes, foeCount, difficulty = 1, bossId = null, surviveTurns = 6 }) {
    this.rnd = rngFrom(seed * 7919 + 13);
    this.grid = genMap(seed, biome);
    this.biome = biome; this.objective = objective; this.surviveTurns = surviveTurns;
    this.turn = 1; this.phase = 'hero'; this.log = []; this.events = [];
    this.units = [];
    const spots = [[0,1],[0,3],[0,5],[1,2],[1,4],[0,6]];
    heroes.forEach((h, i) => { const [x, y] = spots[i % spots.length]; this.units.push(makeUnit(h.def, 'hero', x, y, h.level, h.name)); });
    // enemy composition scales with foeCount and difficulty
    const pool = ENEMIES.filter(e => !e.boss);
    const tier = Math.min(pool.length, 3 + Math.floor(foeCount / 2) + difficulty);
    for (let i = 0; i < foeCount; i++) {
      const def = pool[Math.floor(this.rnd() * tier)];
      let x, y, tries = 0;
      do { x = 8 + Math.floor(this.rnd() * 4); y = Math.floor(this.rnd() * H); tries++; }
      while ((TERRAIN[this.grid[y][x]].block || this.unitAt(x, y)) && tries < 60);
      const u = makeUnit(def, 'foe', x, y);
      u.hp = u.maxHp = Math.round(u.maxHp * (0.85 + difficulty * 0.15));
      u.atk += Math.floor(difficulty / 2);
      this.units.push(u);
    }
    if (bossId) {
      const def = ENEMIES.find(e => e.id === bossId);
      const b = makeUnit(def, 'foe', 10, 3);
      b.hp = b.maxHp = Math.round(b.maxHp * (0.9 + difficulty * 0.12));
      this.units.push(b); this.boss = b;
    }
    this.morale = 0; this.kills = 0; this.over = null;
    this.say(objective === 'capture' ? 'Objective: stand a hero on the shrine (right side).'
      : objective === 'survive' ? `Objective: survive ${surviveTurns} turns.`
      : objective === 'boss' ? 'Objective: defeat the boss.' : 'Objective: rout every enemy.');
  }
  say(s) { this.log.unshift(s); this.log = this.log.slice(0, 30); }
  unitAt(x, y) { return this.units.find(u => u.alive && u.x === x && u.y === y); }
  heroes() { return this.units.filter(u => u.alive && u.side === 'hero'); }
  foes() { return this.units.filter(u => u.alive && u.side === 'foe'); }
  terrainAt(x, y) { return TERRAIN[this.grid[y][x]]; }
  turnOrder() { return this.units.filter(u => u.alive).slice().sort((a, b) => b.spd - a.spd || a.id - b.id); }

  // Dijkstra over terrain cost; occupied tiles block, allies can be passed.
  reachable(u) {
    const cost = new Map([[key(u.x, u.y), 0]]); const prev = new Map();
    const open = [[0, u.x, u.y]];
    while (open.length) {
      open.sort((a, b) => a[0] - b[0]);
      const [c, x, y] = open.shift();
      if (c > cost.get(key(x, y))) continue;
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const t = this.terrainAt(nx, ny); if (t.block) continue;
        const occ = this.unitAt(nx, ny);
        if (occ && occ.side !== u.side) continue;
        const nc = c + t.cost;
        if (nc <= u.move && nc < (cost.get(key(nx, ny)) ?? 99)) {
          cost.set(key(nx, ny), nc); prev.set(key(nx, ny), key(x, y)); open.push([nc, nx, ny]);
        }
      }
    }
    cost.delete(key(u.x, u.y));
    for (const k of [...cost.keys()]) { const [x, y] = k.split(',').map(Number); if (this.unitAt(x, y)) cost.delete(k); }
    return { cost, prev };
  }
  pathTo(u, tx, ty) {
    const { prev } = this.reachable(u); const path = []; let k = key(tx, ty);
    if (!prev.has(k) && k !== key(u.x, u.y)) return null;
    while (k !== key(u.x, u.y)) { const [x, y] = k.split(',').map(Number); path.unshift([x, y]); k = prev.get(k); if (!k) return null; }
    return path;
  }
  hitChance(att, def) {
    let c = 88 - this.terrainAt(def.x, def.y).cover;
    if (this.terrainAt(att.x, att.y).high) c += 12;
    if (this.terrainAt(def.x, def.y).high && !this.terrainAt(att.x, att.y).high) c -= 8;
    return Math.max(35, Math.min(98, c));
  }
  damage(att, def, power = 0) {
    const base = att.atk + att.buffAtk + power - def.def - this.terrainAt(def.x, def.y).def;
    return Math.max(1, Math.round(base * (0.85 + this.rnd() * 0.3)));
  }
  hurt(def, amount, source) {
    let left = amount;
    if (def.shield > 0) { const absorbed = Math.min(def.shield, left); def.shield -= absorbed; left -= absorbed; }
    def.hp -= left;
    this.events.push({ type: 'dmg', x: def.x, y: def.y, amount, shielded: amount - left });
    if (def.hp <= 0 && def.alive) {
      def.alive = false; def.hp = 0;
      this.say(`${def.name} falls${source ? ' to ' + source.name : ''}.`);
      this.events.push({ type: 'death', x: def.x, y: def.y, color: def.color });
      if (def.side === 'foe') { this.kills++; this.morale = Math.min(100, this.morale + 12); }
      this.checkEnd();
    }
    return left;
  }
  attack(att, def, power = 0, opts = {}) {
    if (!att.alive || !def.alive) return;
    att.face = def.x >= att.x ? 1 : -1;
    const chance = opts.sure ? 100 : this.hitChance(att, def);
    this.events.push({ type: 'attack', from: att, to: def, weapon: att.weapon });
    if (this.rnd() * 100 > chance) { this.say(`${att.name} misses ${def.name} (${chance}%).`); this.events.push({ type: 'miss', x: def.x, y: def.y }); return; }
    let dmg = this.damage(att, def, power);
    const crit = this.rnd() * 100 < (opts.crit ?? 10);
    if (crit) dmg = Math.round(dmg * 1.6);
    this.say(`${att.name} hits ${def.name} for ${dmg}${crit ? ' CRIT' : ''}.`);
    this.hurt(def, dmg, att);
    if (att.poisonOnHit && def.alive) { def.poison = Math.max(def.poison, 3); this.say(`${def.name} is poisoned.`); }
    if (opts.burn && def.alive) def.burn = Math.max(def.burn, 2);
    if (att.aoeHit) for (const o of this.units) if (o.alive && o.side === def.side && o !== def && dist(o, def) === 1) this.hurt(o, Math.round(dmg / 2), att);
    // counterattack if defender survives and attacker is in its range
    if (!opts.noCounter && def.alive && dist(att, def) <= def.range && !def.stun) {
      const back = Math.max(1, Math.round(this.damage(def, att) * 0.6));
      if (this.rnd() * 100 <= this.hitChance(def, att)) { this.say(`${def.name} counters for ${back}.`); this.hurt(att, back, def); }
    }
  }
  useAbility(u, abilityId, tx, ty) {
    const ab = ABILITIES[abilityId]; if (!ab) return false;
    const target = this.unitAt(tx, ty);
    u.cd[abilityId] = ab.cd; u.acted = true;
    this.say(`${u.name} uses ${ab.name}.`);
    this.events.push({ type: 'ability', x: tx, y: ty, kind: ab.kind, from: u });
    const foesIn = (cx, cy, r) => this.units.filter(o => o.alive && o.side !== u.side && Math.abs(o.x - cx) + Math.abs(o.y - cy) <= r);
    const alliesIn = (cx, cy, r) => this.units.filter(o => o.alive && o.side === u.side && Math.abs(o.x - cx) + Math.abs(o.y - cy) <= r);
    switch (ab.kind) {
      case 'strike': if (target) this.attack(u, target, ab.power, { crit: ab.crit, burn: ab.burn }); break;
      case 'dash': if (target) { // land beside the target, then strike
          const spots = [[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy]) => [target.x+dx, target.y+dy])
            .filter(([x,y]) => x>=0&&y>=0&&x<W&&y<H&&!this.unitAt(x,y)&&!this.terrainAt(x,y).block)
            .sort((a,b) => dist({x:a[0],y:a[1]},u)-dist({x:b[0],y:b[1]},u));
          if (spots.length) { u.x = spots[0][0]; u.y = spots[0][1]; }
          this.attack(u, target, ab.power); } break;
      case 'aoe': for (const o of foesIn(tx, ty, ab.range === 1 ? 1 : 1).concat(target && target.side !== u.side ? [target] : []))
          if (o.alive) { this.hurt(o, Math.max(1, u.atk + ab.power - o.def), u); if (ab.poison) o.poison = Math.max(o.poison, 3); } break;
      case 'heal': { const list = ab.all ? this.heroes() : target ? [target] : alliesIn(tx, ty, 0);
          for (const o of list) { o.hp = Math.min(o.maxHp, o.hp + ab.power); this.events.push({ type:'heal', x:o.x, y:o.y, amount:ab.power }); } break; }
      case 'shield': { const list = ab.all ? this.heroes() : target ? [target] : [u];
          for (const o of list) { o.shield += ab.power; this.events.push({ type:'shield', x:o.x, y:o.y, amount:ab.power }); } break; }
      case 'poison': if (target) { target.poison = Math.max(target.poison, 3); this.hurt(target, ab.power, u); } break;
      case 'stun': if (target) { target.stun = 1; this.hurt(target, Math.max(1, u.atk + ab.power - target.def), u); this.say(`${target.name} is stunned.`); } break;
      case 'rally': { const list = ab.range > 90 ? this.heroes() : alliesIn(u.x, u.y, ab.range);
          for (const o of list) { o.buffAtk = Math.max(o.buffAtk, ab.power); o.buffTurns = 2; if (ab.heal) o.hp = Math.min(o.maxHp, o.hp + ab.heal); this.events.push({ type:'heal', x:o.x, y:o.y, amount:ab.power }); } break; }
      case 'volley': for (const h of this.heroes()) for (const f of this.foes()) if (dist(h, f) <= h.range) { this.hurt(f, ab.power, h); break; } break;
    }
    this.checkEnd();
    return true;
  }
  startTurn(side) {
    this.phase = side;
    for (const u of this.units) {
      if (!u.alive || u.side !== side) continue;
      u.moved = false; u.acted = false;
      for (const k in u.cd) if (u.cd[k] > 0) u.cd[k]--;
      if (u.buffTurns > 0 && --u.buffTurns === 0) u.buffAtk = 0;
      if (u.poison > 0) { u.poison--; this.say(`${u.name} takes 4 poison damage.`); this.hurt(u, 4, null); }
      if (u.burn > 0 && u.alive) { u.burn--; this.hurt(u, 3, null); }
      const t = this.terrainAt(u.x, u.y);
      if (t.heal && u.alive) u.hp = Math.min(u.maxHp, u.hp + t.heal);
      if (u.stun > 0) { u.stun--; u.moved = true; u.acted = true; this.say(`${u.name} is stunned and loses the turn.`); }
    }
    this.checkEnd();
  }
  endHeroTurn() {
    if (this.over) return;
    this.startTurn('foe');
    this.runAi();
    if (this.over) return;
    this.turn++;
    if (this.objective === 'survive' && this.turn > this.surviveTurns) { this.over = 'win'; this.say('You held the line. Victory!'); return; }
    this.morale = Math.min(100, this.morale + 8);
    this.startTurn('hero');
    this.say(`Turn ${this.turn}. Your move.`);
  }
  checkEnd() {
    if (this.over) return;
    if (!this.heroes().length) { this.over = 'lose'; this.say('The squad has fallen.'); return; }
    if (this.objective === 'capture' && this.heroes().some(u => this.grid[u.y][u.x] === 's')) { this.over = 'win'; this.say('The shrine is yours. Victory!'); return; }
    if (this.objective === 'boss' && this.boss && !this.boss.alive) { this.over = 'win'; this.say('The boss falls. Victory!'); return; }
    if (!this.foes().length) { this.over = 'win'; this.say('All enemies routed. Victory!'); }
  }
  // Enemy AI: healers mend, others advance on the weakest reachable hero,
  // preferring cover and finishing blows. Boss splashes.
  runAi() {
    for (const u of this.turnOrder().filter(x => x.side === 'foe')) {
      if (this.over || !u.alive || u.acted) continue;
      const heroes = this.heroes(); if (!heroes.length) break;
      if (u.healer) {
        const hurtAlly = this.foes().filter(f => f.hp < f.maxHp * 0.6).sort((a, b) => a.hp - b.hp)[0];
        if (hurtAlly && dist(u, hurtAlly) <= 3) { hurtAlly.hp = Math.min(hurtAlly.maxHp, hurtAlly.hp + 10); this.say(`${u.name} mends ${hurtAlly.name}.`); this.events.push({ type:'heal', x:hurtAlly.x, y:hurtAlly.y, amount:10 }); u.acted = true; continue; }
      }
      let target = heroes.slice().sort((a, b) => (a.hp + dist(u, a) * 3) - (b.hp + dist(u, b) * 3))[0];
      if (dist(u, target) > u.range) {
        const { cost } = this.reachable(u);
        let best = null, bestScore = 1e9;
        for (const k of cost.keys()) {
          const [x, y] = k.split(',').map(Number);
          const d = Math.abs(x - target.x) + Math.abs(y - target.y);
          const score = d * 10 - this.terrainAt(x, y).cover / 10 - (d <= u.range ? 100 : 0);
          if (score < bestScore) { bestScore = score; best = [x, y]; }
        }
        if (best) { u.face = target.x >= u.x ? 1 : -1; u.x = best[0]; u.y = best[1]; u.moved = true; this.events.push({ type:'move', unit:u }); }
      }
      const inRange = heroes.filter(h => h.alive && dist(u, h) <= u.range).sort((a, b) => a.hp - b.hp);
      if (inRange.length) { target = inRange[0]; this.attack(u, target); }
      u.acted = true;
      this.checkEnd();
    }
  }
}

export function missionBattle(index, squad, upgrades) {
  const m = MISSIONS[index];
  const heroes = squad.map((classId, i) => ({
    def: CLASSES.find(c => c.id === classId),
    level: 1 + Math.floor(index / 4) + (upgrades[classId] || 0),
    name: HERO_NAMES[i] + ' the ' + CLASSES.find(c => c.id === classId).name,
  }));
  const bossId = index === 9 ? 'panglima' : index === 19 ? 'naga' : null;
  return new Battle({
    seed: 1000 + index * 137, biome: m.biome, objective: m.objective, heroes,
    foeCount: m.foes, difficulty: 1 + Math.floor(index / 5), bossId,
    surviveTurns: m.objective === 'survive' ? 5 + Math.floor(index / 6) : 6,
  });
}
