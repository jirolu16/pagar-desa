// Canvas rendering: painted terrain, chibi units with class weapons, move and
// attack ranges, turn order strip, campaign map, squad and upgrade screens.
import { CLASSES, MISSIONS, BIOMES, ABILITIES, ORDERS, MODES, TERRAIN } from './data.js';
import { W, H, key, dist } from './engine.js';

export const OX = 24, OY = 96, TILE = 62;
export const regions = [];
const F = (s, w = 700) => `${w} ${s}px "Segoe UI", system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function txt(c, s, x, y, size, color, align = 'left', weight = 700) {
  c.font = F(size, weight); c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y);
}
function wrap(c, s, x, y, maxW, size, color, lh = size + 5) {
  c.font = F(size, 600); const words = s.split(' '); let line = '', yy = y;
  for (const w of words) { if (c.measureText(line + ' ' + w).width > maxW && line) { txt(c, line, x, yy, size, color, 'left', 600); yy += lh; line = w; } else line = line ? line + ' ' + w : w; }
  if (line) txt(c, line, x, yy, size, color, 'left', 600);
  return yy + lh;
}
function button(c, x, y, w, h, label, action, data, opts = {}) {
  const grad = c.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, opts.color || '#8a5a2a'); grad.addColorStop(1, opts.dark || '#5f3c18');
  rr(c, x, y, w, h, 10); c.fillStyle = opts.disabled ? '#4a4238' : grad; c.fill();
  c.strokeStyle = opts.glow ? '#ffd968' : '#2e1f0e'; c.lineWidth = opts.glow ? 3 : 2; c.stroke();
  txt(c, label, x + w / 2, y + h / 2 + 1, opts.size || 17, opts.disabled ? '#9a8f7d' : '#fff6e0', 'center', 800);
  if (!opts.disabled) regions.push({ x, y, w, h, action, data });
}
function panel(c, x, y, w, h, fill = 'rgba(32,24,14,0.92)') {
  rr(c, x, y, w, h, 14); c.fillStyle = fill; c.fill(); c.strokeStyle = '#c8a24a'; c.lineWidth = 2; c.stroke();
}
const hash = (x, y, n) => { let v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v); };

function drawTerrain(c, b, time) {
  const biome = BIOMES[b.biome];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const px = OX + x * TILE, py = OY + y * TILE, ch = b.grid[y][x];
    c.fillStyle = (x + y) % 2 ? biome.ground : biome.alt; c.fillRect(px, py, TILE, TILE);
    // speckles
    c.fillStyle = 'rgba(0,0,0,0.10)';
    for (let i = 0; i < 5; i++) c.fillRect(px + hash(x, y, i) * 56, py + hash(y, x, i + 9) * 56, 3, 3);
    if (ch === 'r') { // rice paddy: water sheen + green shoots
      c.fillStyle = 'rgba(120,190,210,0.55)'; c.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      c.strokeStyle = '#3f8a2e'; c.lineWidth = 2;
      for (let i = 0; i < 7; i++) { const gx = px + 8 + hash(x, y, i + 20) * 46, gy = py + 14 + hash(y, x, i + 30) * 40;
        c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx - 3, gy - 11); c.moveTo(gx, gy); c.lineTo(gx + 3, gy - 12); c.stroke(); }
    }
    if (ch === 'f') { // trees
      for (const [dx, dy, s] of [[18, 30, 17], [42, 22, 14], [32, 44, 12]]) {
        c.fillStyle = '#5a3d1e'; c.fillRect(px + dx - 2, py + dy, 5, 14);
        c.fillStyle = '#2e6b2e'; c.beginPath(); c.arc(px + dx, py + dy - 6, s, 0, 7); c.fill();
        c.fillStyle = '#3f8a3a'; c.beginPath(); c.arc(px + dx - 5, py + dy - 12, s * 0.62, 0, 7); c.fill();
      }
    }
    if (ch === 'h') { c.fillStyle = 'rgba(160,130,80,0.8)'; c.beginPath(); c.moveTo(px + 6, py + 52); c.lineTo(px + 31, py + 12); c.lineTo(px + 56, py + 52); c.closePath(); c.fill();
      c.fillStyle = '#e8dcc0'; c.beginPath(); c.moveTo(px + 23, py + 26); c.lineTo(px + 31, py + 12); c.lineTo(px + 39, py + 26); c.closePath(); c.fill(); }
    if (ch === 'w') { const g = c.createLinearGradient(px, py, px, py + TILE); g.addColorStop(0, '#3a9ad8'); g.addColorStop(1, '#1e6ba8');
      c.fillStyle = g; c.fillRect(px, py, TILE, TILE);
      c.strokeStyle = 'rgba(255,255,255,0.65)'; c.lineWidth = 2;
      for (let i = 0; i < 3; i++) { const wy = py + 14 + i * 18 + Math.sin(time / 500 + x + i) * 2;
        c.beginPath(); c.moveTo(px + 6, wy); c.quadraticCurveTo(px + 20, wy - 5, px + 32, wy); c.quadraticCurveTo(px + 44, wy + 5, px + 56, wy); c.stroke(); } }
    if (ch === 'b') { c.fillStyle = '#2a7ab8'; c.fillRect(px, py, TILE, TILE); c.fillStyle = '#a8743c'; c.fillRect(px, py + 12, TILE, 38);
      c.strokeStyle = '#6b4420'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(px + i * 15, py + 12); c.lineTo(px + i * 15, py + 50); c.stroke(); }
      c.fillStyle = '#6b4420'; c.fillRect(px, py + 8, TILE, 5); c.fillRect(px, py + 49, TILE, 5); }
    if (ch === 'x') { c.fillStyle = '#8d99ae'; c.beginPath(); c.moveTo(px + 8, py + 54); c.lineTo(px + 20, py + 18); c.lineTo(px + 40, py + 10); c.lineTo(px + 54, py + 54); c.closePath(); c.fill();
      c.fillStyle = '#aab6c8'; c.beginPath(); c.moveTo(px + 20, py + 18); c.lineTo(px + 40, py + 10); c.lineTo(px + 36, py + 34); c.closePath(); c.fill(); }
    if (ch === 'v') { // village house, joglo-ish roof
      c.fillStyle = '#d8b98a'; c.fillRect(px + 12, py + 30, 38, 24);
      c.fillStyle = '#8a4a2a'; c.beginPath(); c.moveTo(px + 4, py + 32); c.lineTo(px + 31, py + 10); c.lineTo(px + 58, py + 32); c.closePath(); c.fill();
      c.fillStyle = '#5a3d1e'; c.fillRect(px + 26, py + 38, 10, 16); c.fillStyle = '#ffe9a8'; c.fillRect(px + 16, py + 36, 7, 7); c.fillRect(px + 40, py + 36, 7, 7); }
    if (ch === 's') { // shrine: stone gate + glow
      const pulse = 0.55 + Math.sin(time / 350) * 0.2;
      c.fillStyle = `rgba(255,217,104,${pulse * 0.35})`; c.beginPath(); c.arc(px + 31, py + 31, 30, 0, 7); c.fill();
      c.fillStyle = '#6b6b7a'; c.fillRect(px + 10, py + 16, 8, 38); c.fillRect(px + 44, py + 16, 8, 38);
      c.fillRect(px + 6, py + 8, 50, 9); c.fillRect(px + 12, py + 24, 38, 6);
      c.fillStyle = '#ffd968'; c.beginPath(); c.arc(px + 31, py + 40, 7, 0, 7); c.fill();
      txt(c, 'SHRINE', px + 31, py + 58, 9, '#fff2c8', 'center', 800); }
    c.strokeStyle = 'rgba(20,30,10,0.25)'; c.lineWidth = 1; c.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
  }
}

export function drawUnit(c, u, cx, cy, scale = 1, time = 0) {
  const s = scale, bob = Math.sin(time / 400 + u.id * 1.7) * 1.6 * s;
  c.save(); c.translate(cx, cy + bob); c.scale(u.face * s, s);
  // shadow + team ring handled by caller for battle; body here
  c.fillStyle = u.color; rr(c, -11, -4, 22, 24, 8); c.fill();           // tunic
  c.fillStyle = u.dark; c.fillRect(-11, 8, 22, 5);                        // belt
  c.fillStyle = '#f2c894'; c.beginPath(); c.arc(0, -14, 10, 0, 7); c.fill(); // head
  c.fillStyle = u.dark; c.beginPath(); c.arc(0, -18, 10, Math.PI, 0); c.fill(); // headcloth
  c.fillRect(-10, -19, 20, 4);
  c.fillStyle = '#26221c'; c.beginPath(); c.arc(4, -13, 1.7, 0, 7); c.fill(); // eye
  // weapon in front hand
  c.strokeStyle = '#3a2c18'; c.lineWidth = 3; c.lineCap = 'round';
  const wx = 13, wy = 2;
  if (u.weapon === 'bow') { c.strokeStyle = '#6b4420'; c.beginPath(); c.arc(wx, wy - 4, 13, -1.2, 1.2); c.stroke();
    c.strokeStyle = '#e8e0c8'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(wx + 4.5, wy - 16); c.lineTo(wx + 4.5, wy + 8); c.stroke(); }
  else if (u.weapon === 'spear' || u.weapon === 'lance') { c.beginPath(); c.moveTo(wx - 4, wy + 14); c.lineTo(wx + 8, wy - 24); c.stroke();
    c.fillStyle = '#cfd8e3'; c.beginPath(); c.moveTo(wx + 8, wy - 30); c.lineTo(wx + 12, wy - 20); c.lineTo(wx + 4, wy - 20); c.closePath(); c.fill(); }
  else if (u.weapon === 'staff') { c.beginPath(); c.moveTo(wx, wy + 16); c.lineTo(wx + 3, wy - 22); c.stroke();
    c.fillStyle = '#c9a2ff'; c.beginPath(); c.arc(wx + 3, wy - 26, 5, 0, 7); c.fill(); }
  else if (u.weapon === 'hammer' || u.weapon === 'club') { c.beginPath(); c.moveTo(wx - 2, wy + 12); c.lineTo(wx + 6, wy - 12); c.stroke();
    c.fillStyle = '#8d99ae'; rr(c, wx, wy - 22, 16, 11, 3); c.fill(); }
  else if (u.weapon === 'fan') { c.fillStyle = '#ffb7d9'; c.beginPath(); c.moveTo(wx, wy + 4); c.arc(wx, wy + 4, 15, -2.4, -0.6); c.closePath(); c.fill(); }
  else if (u.weapon === 'claw' || u.weapon === 'tusk' || u.weapon === 'fang') {
    c.fillStyle = u.color; c.beginPath(); c.arc(2, -2, 15, 0, 7); c.fill();
    c.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(10 + i * 4, 4); c.lineTo(12 + i * 4, 11); c.lineTo(14 + i * 4, 4); c.closePath(); c.fill(); }
    c.fillStyle = '#c22'; c.beginPath(); c.arc(6, -8, 2.2, 0, 7); c.fill(); }
  else if (u.weapon === 'stone') { c.fillStyle = '#9a9a9a'; c.beginPath(); c.arc(wx + 4, wy - 6, 6, 0, 7); c.fill(); }
  else if (u.weapon === 'blow') { c.beginPath(); c.moveTo(6, -12); c.lineTo(wx + 14, wy - 16); c.stroke(); }
  else if (u.weapon === 'breath') { c.fillStyle = u.color; c.beginPath(); c.arc(4, -6, 16, 0, 7); c.fill();
    c.fillStyle = '#ffd968'; c.beginPath(); c.arc(10, -12, 3, 0, 7); c.fill();
    c.strokeStyle = u.dark; c.beginPath(); c.moveTo(-6, -18); c.quadraticCurveTo(-16, -30, -4, -34); c.stroke(); }
  else { // sword / keris
    c.strokeStyle = '#cfd8e3'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(wx, wy + 4); c.lineTo(wx + 11, wy - 16); c.stroke();
    c.strokeStyle = '#6b4420'; c.lineWidth = 3; c.beginPath(); c.moveTo(wx - 3, wy + 8); c.lineTo(wx, wy + 4); c.stroke(); }
  c.restore();
}

function drawBattle(c, st, time) {
  const b = st.battle;
  const grad = c.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, BIOMES[b.biome].sky[0]); grad.addColorStop(0.35, BIOMES[b.biome].sky[1]); grad.addColorStop(1, '#3a4a2a');
  c.fillStyle = grad; c.fillRect(0, 0, 1280, 720);
  // header: mission + turn order strip
  panel(c, 16, 12, 1248, 72);
  txt(c, st.title, 32, 34, 24, '#ffd968', 'left', 900);
  txt(c, `Turn ${b.turn} · ${b.phase === 'hero' ? 'YOUR TURN' : 'ENEMY TURN'} · Morale ${b.morale}/100 · Foes left ${b.foes().length}`, 32, 62, 15, '#e8dcc0', 'left', 600);
  txt(c, 'TURN ORDER', 700, 24, 11, '#c8a24a', 'left', 800);
  b.turnOrder().slice(0, 14).forEach((u, i) => {
    const x = 700 + i * 40, y = 52;
    c.fillStyle = u.side === 'hero' ? '#2e5c8a' : '#8a2e2e'; rr(c, x, y - 17, 36, 34, 8); c.fill();
    if (st.selected === u) { c.strokeStyle = '#ffd968'; c.lineWidth = 3; c.stroke(); }
    drawUnit(c, u, x + 18, y + 4, 0.62, time);
  });
  drawTerrain(c, b, time);
  // ranges
  if (st.selected && st.selected.alive && !b.over) {
    const u = st.selected;
    if (st.mode === 'move' && !u.moved) for (const k of st.reach.keys()) {
      const [x, y] = k.split(',').map(Number);
      c.fillStyle = 'rgba(80,170,255,0.42)'; c.fillRect(OX + x * TILE + 2, OY + y * TILE + 2, TILE - 4, TILE - 4);
      c.strokeStyle = 'rgba(180,225,255,0.9)'; c.strokeRect(OX + x * TILE + 2.5, OY + y * TILE + 2.5, TILE - 5, TILE - 5);
    }
    const r = st.mode === 'ability' && st.ability ? ABILITIES[st.ability].range : u.range;
    if (st.mode !== 'move' && r < 90) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      if (Math.abs(x - u.x) + Math.abs(y - u.y) <= r && !(x === u.x && y === u.y)) {
        c.fillStyle = 'rgba(255,90,70,0.30)'; c.fillRect(OX + x * TILE + 2, OY + y * TILE + 2, TILE - 4, TILE - 4);
      }
  }
  if (st.cursor) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(OX + st.cursor.x * TILE + 3, OY + st.cursor.y * TILE + 3, TILE - 6, TILE - 6); }
  // units
  for (const u of b.units) {
    if (!u.alive) continue;
    const cx = OX + u.x * TILE + TILE / 2, cy = OY + u.y * TILE + TILE / 2 + 6;
    c.fillStyle = 'rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(cx, cy + 20, 20, 7, 0, 0, 7); c.fill();
    c.strokeStyle = u.side === 'hero' ? (u.acted ? '#7a8a9a' : '#57c7ff') : '#ff6b57'; c.lineWidth = st.selected === u ? 4 : 2.4;
    c.beginPath(); c.ellipse(cx, cy + 20, 22, 8, 0, 0, 7); c.stroke();
    drawUnit(c, u, cx, cy, u.boss ? 1.35 : 1.05, time);
    // hp bar + status
    const bw = 46, bx = cx - bw / 2, by = OY + u.y * TILE + 3;
    c.fillStyle = 'rgba(0,0,0,0.65)'; rr(c, bx - 1, by - 1, bw + 2, 9, 4); c.fill();
    c.fillStyle = u.hp / u.maxHp > 0.5 ? '#57d95e' : u.hp / u.maxHp > 0.25 ? '#ffb13a' : '#ff5040';
    rr(c, bx, by, bw * Math.max(0, u.hp / u.maxHp), 7, 3); c.fill();
    if (u.shield > 0) { c.fillStyle = '#9ad8ff'; rr(c, bx, by, bw * Math.min(1, u.shield / u.maxHp), 3, 2); c.fill(); }
    txt(c, `${u.hp}`, cx, by + 15, 11, '#fff', 'center', 800);
    const icons = (u.poison ? '☠' : '') + (u.burn ? '🔥' : '') + (u.stun ? '✦' : '') + (u.buffAtk ? '▲' : '');
    if (icons) txt(c, icons, cx + 24, by + 4, 12, '#d9ffb0', 'center', 800);
    if (u.boss) txt(c, '★ BOSS', cx, OY + u.y * TILE + TILE - 6, 11, '#ffd968', 'center', 900);
  }
  // particles / floaters
  for (const p of st.particles) { c.globalAlpha = Math.max(0, p.life); txt(c, p.text, p.x, p.y, p.size, p.color, 'center', 900); c.globalAlpha = 1; }
  // side panel
  panel(c, 792, 96, 464, 496);
  const sel = st.selected, hover = st.hoverUnit;
  const show = hover || sel;
  if (show) {
    txt(c, show.name, 816, 126, 22, show.side === 'hero' ? '#9ad8ff' : '#ffb0a0', 'left', 900);
    txt(c, `${show.className} · Lv ${show.level} · ${show.side === 'hero' ? 'Hero' : 'Enemy'} · on ${TERRAIN[b.grid[show.y][show.x]].name} (cover ${TERRAIN[b.grid[show.y][show.x]].cover}%)`, 816, 150, 14, '#c8b890', 'left', 600);
    drawUnit(c, show, 1196, 142, 1.5, time);
    const stats = [['HP', `${show.hp}/${show.maxHp}${show.shield ? ' +' + show.shield + ' shield' : ''}`],
      ['ATK', show.atk + (show.buffAtk ? ` (+${show.buffAtk})` : '')], ['DEF', show.def],
      ['MOVE', show.move], ['RANGE', show.range], ['SPEED', show.spd],
      ];
    stats.forEach(([k, v], i) => { const x = 816 + (i % 3) * 148, y = 178 + Math.floor(i / 3) * 32;
      txt(c, k, x, y, 11, '#c8a24a', 'left', 800); txt(c, String(v), x, y + 16, 16, '#fff6e0', 'left', 800); });
    if (sel && hover && hover.side === 'foe' && sel.side === 'hero')
      txt(c, `Hit chance ${b.hitChance(sel, hover)}% · est. dmg ${Math.max(1, sel.atk + sel.buffAtk - hover.def)}`, 816, 254, 15, '#ffd968', 'left', 800);
  } else txt(c, 'Click a hero (blue ring) to command.', 816, 140, 17, '#e8dcc0');
  // action buttons
  let by = 280;
  if (sel && sel.side === 'hero' && !sel.acted && !b.over) {
    txt(c, st.mode === 'move' ? 'Click a blue tile to move, or attack:' : st.mode === 'ability' ? 'Click a target in the red zone:' : 'Choose an action:', 816, by, 15, '#ffd968'); by += 26;
    button(c, 816, by, 132, 42, '⚔ Attack', 'attackMode', null, { color: '#a83a2a', dark: '#6e2015', glow: st.mode === 'attack' });
    button(c, 956, by, 132, 42, 'Wait', 'wait', null, {});
    button(c, 1096, by, 136, 42, 'End Turn ⏭', 'endTurn', null, { color: '#2e6b8a', dark: '#1a4258' });
    by += 52;
    sel.abilities.forEach((aid, i) => {
      const ab = ABILITIES[aid], cd = sel.cd[aid] || 0;
      button(c, 816 + i * 212, by, 204, 42, `${i + 1}. ${ab.name}${cd ? ' (cd ' + cd + ')' : ''}`, 'ability', aid,
        { color: '#5a3a8a', dark: '#37205c', disabled: cd > 0, glow: st.ability === aid, size: 15 });
    });
    by += 50;
    if (st.ability) by = wrap(c, ABILITIES[st.ability].desc, 816, by + 6, 416, 14, '#d8c8f0') + 2;
    // squad orders (morale)
    txt(c, `Squad Orders (50 morale each):`, 816, by + 8, 13, '#c8a24a'); by += 22;
    ORDERS.forEach((oid, i) => {
      button(c, 816 + (i % 2) * 212, by + Math.floor(i / 2) * 40, 204, 34, ABILITIES[oid].name.replace('Order: ', '★ '), 'order', oid,
        { color: '#8a6a1a', dark: '#5c450e', disabled: b.morale < 50, size: 14 });
    });
    by += 86;
  } else if (!b.over) {
    button(c, 816, by, 200, 46, 'End Turn ⏭', 'endTurn', null, { color: '#2e6b8a', dark: '#1a4258' });
    txt(c, 'Tab: next hero · E: end turn', 1030, by + 23, 13, '#c8b890');
    by += 60;
  }
  // log
  txt(c, 'BATTLE LOG', 816, 502, 11, '#c8a24a', 'left', 800);
  b.log.slice(0, 4).forEach((s, i) => txt(c, '· ' + s, 816, 522 + i * 18, 13.5, i === 0 ? '#fff6e0' : '#b8a888', 'left', 600));
  // footer help
  panel(c, 16, 604, 1248, 100, 'rgba(24,18,10,0.92)');
  wrap(c, 'HOW TO PLAY: click hero, blue tiles = move (rice/forest/hill cost 2, river/rock blocked), red tiles = attack range. Forest cover -30% hit, hills +12%. Counterattacks, poison, stun, shields, morale orders. Keys: arrows + Enter, Tab next hero, 1/2 abilities, Space wait, E end turn, Esc cancel.', 32, 626, 1030, 14, '#e8dcc0', 19);
  txt(c, `Objective: ${b.objective === 'capture' ? 'stand on the shrine' : b.objective === 'survive' ? 'survive ' + b.surviveTurns + ' turns' : b.objective === 'boss' ? 'defeat the boss' : 'rout all enemies'} · Heroes ${b.heroes().length} vs Foes ${b.foes().length} · Kills ${b.kills}`, 32, 682, 15, '#ffd968', 'left', 800);
  button(c, 1096, 640, 136, 44, '🏠 Menu', 'menu', null, {});
  if (b.over) {
    c.fillStyle = 'rgba(10,8,4,0.72)'; c.fillRect(0, 0, 1280, 720);
    panel(c, 340, 190, 600, 330);
    txt(c, b.over === 'win' ? '🏆 VICTORY!' : '💀 DEFEAT', 640, 262, 52, b.over === 'win' ? '#ffd968' : '#ff8a7a', 'center', 900);
    txt(c, `${st.title} · ${b.turn} turns · ${b.kills} kills · heroes standing ${b.heroes().length}`, 640, 316, 18, '#e8dcc0', 'center', 600);
    if (st.reward) txt(c, st.reward, 640, 350, 19, '#9fe8a8', 'center', 800);
    button(c, 440, 392, 190, 52, st.nextLabel || 'Continue', 'continue', null, { color: '#2e7c3a', dark: '#1a5226' });
    button(c, 650, 392, 190, 52, 'Menu', 'menu', null, {});
  }
}

function drawTitle(c, st, time) {
  const g = c.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, '#f7c873'); g.addColorStop(0.5, '#a8c86a'); g.addColorStop(1, '#3a5c2e');
  c.fillStyle = g; c.fillRect(0, 0, 1280, 720);
  // distant volcano + village silhouette
  c.fillStyle = 'rgba(90,70,90,0.55)'; c.beginPath(); c.moveTo(760, 430); c.lineTo(1010, 130); c.lineTo(1260, 430); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,240,220,0.8)'; c.beginPath(); c.moveTo(965, 185); c.lineTo(1010, 130); c.lineTo(1055, 185); c.closePath(); c.fill();
  for (let i = 0; i < 9; i++) { const x = 60 + i * 140, y = 520 + (i % 3) * 26;
    c.fillStyle = '#5a4632'; c.fillRect(x, y, 74, 44);
    c.fillStyle = '#7c3a22'; c.beginPath(); c.moveTo(x - 12, y); c.lineTo(x + 37, y - 42); c.lineTo(x + 86, y); c.closePath(); c.fill();
    c.fillStyle = '#ffe9a8'; c.fillRect(x + 14, y + 14, 12, 12); c.fillRect(x + 48, y + 14, 12, 12); }
  c.fillStyle = '#2e4a22'; c.fillRect(0, 640, 1280, 80);
  panel(c, 90, 56, 740, 430, 'rgba(28,20,10,0.88)');
  txt(c, 'PAGAR DESA', 130, 128, 76, '#ffd968', 'left', 900);
  txt(c, 'Turn-based tactics of the village guard', 132, 176, 24, '#fff6e0', 'left', 700);
  wrap(c, 'Lead 6 heroes of 10 classes across 20 missions: rice fields, river bridges, teak forests and the swamp where the Naga Rawa wakes. Terrain cover, counterattacks, poison, stun, shields, morale orders and a thinking enemy AI.', 132, 216, 660, 18, '#e8dcc0', 26);
  const chips = ['20 Missions', '10 Classes', '24 Abilities', '12 Enemy Kinds', '5 Modes', '8 Terrains'];
  chips.forEach((s, i) => { const x = 132 + (i % 3) * 218, y = 316 + Math.floor(i / 3) * 52;
    rr(c, x, y, 202, 40, 20); c.fillStyle = 'rgba(200,162,74,0.22)'; c.fill(); c.strokeStyle = '#c8a24a'; c.stroke();
    txt(c, s, x + 101, y + 21, 17, '#ffd968', 'center', 800); });
  txt(c, `Gold ${st.save.gold} · Campaign progress ${st.save.unlocked}/20 · Wins ${st.save.wins}`, 132, 452, 16, '#9fe8a8', 'left', 700);
  // hero parade
  CLASSES.slice(0, 6).forEach((cl, i) => drawUnit(c, { ...cl, id: i, face: 1, weapon: cl.weapon }, 930 + (i % 3) * 110, 300 + Math.floor(i / 3) * 150, 2.1, time));
  MODES.forEach((m, i) => button(c, 90 + i * 228, 516, 212, 58, ['🗺 ', '🌅 ', '⚔ ', '♾ ', '👑 '][i] + m, 'mode', m, { size: 19, color: i === 0 ? '#2e7c3a' : '#8a5a2a', dark: i === 0 ? '#1a5226' : '#5f3c18' }));
  button(c, 90, 592, 340, 52, '🛡 Squad & Upgrades', 'squad', null, { size: 18 });
  txt(c, 'Mouse, touch and keyboard. Progress saves in your browser.', 470, 618, 15, '#fff6e0', 'left', 600);
}

function drawCampaign(c, st, time) {
  const g = c.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, '#f2d8a8'); g.addColorStop(1, '#7a9a5a');
  c.fillStyle = g; c.fillRect(0, 0, 1280, 720);
  panel(c, 16, 12, 1248, 76);
  txt(c, '🗺 CAMPAIGN: 20 MISSIONS', 32, 40, 30, '#ffd968', 'left', 900);
  txt(c, `Gold ${st.save.gold} · Unlocked ${st.save.unlocked}/20 · Pick a mission. Bosses wait at 10 and 20.`, 32, 68, 16, '#e8dcc0', 'left', 600);
  button(c, 1096, 26, 136, 48, '🏠 Menu', 'menu', null, {});
  // winding path
  c.strokeStyle = 'rgba(90,60,30,0.7)'; c.lineWidth = 7; c.setLineDash([14, 10]); c.beginPath();
  MISSIONS.forEach((m, i) => { const x = 132 + (i % 5) * 254, y = 158 + Math.floor(i / 5) * 126; i === 0 ? c.moveTo(x, y) : c.lineTo(x, y); });
  c.stroke(); c.setLineDash([]);
  MISSIONS.forEach((m, i) => {
    const x = 132 + (i % 5) * 254, y = 158 + Math.floor(i / 5) * 126;
    const locked = i >= st.save.unlocked, done = i < st.save.unlocked - 1 || (st.save.cleared || []).includes(i);
    c.fillStyle = locked ? '#6b6257' : m.objective === 'boss' ? '#a83a2a' : '#2e7c3a';
    c.beginPath(); c.arc(x, y, 29, 0, 7); c.fill(); c.strokeStyle = '#fff6e0'; c.lineWidth = 3; c.stroke();
    txt(c, locked ? '🔒' : done ? '✓' : String(i + 1), x, y + 1, 24, '#fff', 'center', 900);
    panel(c, x - 118, y + 36, 236, 54, 'rgba(28,20,10,0.88)');
    txt(c, `${i + 1}. ${m.name}`, x, y + 52, 14.5, locked ? '#9a8f7d' : '#ffd968', 'center', 800);
    txt(c, `${BIOMES[m.biome].label} · ${m.objective} · ${m.foes} foes`, x, y + 74, 12.5, '#c8b890', 'center', 600);
    if (!locked) regions.push({ x: x - 118, y: y - 36, w: 236, h: 140, action: 'mission', data: i });
  });
}

function drawSquad(c, st, time) {
  const g = c.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, '#3a2c1c'); g.addColorStop(1, '#1e160e');
  c.fillStyle = g; c.fillRect(0, 0, 1280, 720);
  panel(c, 16, 12, 1248, 76);
  txt(c, '🛡 SQUAD & UPGRADES', 32, 40, 30, '#ffd968', 'left', 900);
  txt(c, `Gold ${st.save.gold} · Choose 6 of 10 classes. Upgrade = +1 level (HP/ATK/DEF) for 60 gold, max +5.`, 32, 68, 16, '#e8dcc0', 'left', 600);
  button(c, 1096, 26, 136, 48, '🏠 Menu', 'menu', null, {});
  CLASSES.forEach((cl, i) => {
    const x = 24 + (i % 5) * 250, y = 104 + Math.floor(i / 5) * 262;
    const inSquad = st.save.squad.includes(cl.id), up = st.save.upgrades[cl.id] || 0;
    panel(c, x, y, 234, 246, inSquad ? 'rgba(38,66,38,0.95)' : 'rgba(32,24,14,0.92)');
    drawUnit(c, { ...cl, id: i, face: 1 }, x + 52, y + 62, 1.7, time);
    txt(c, cl.name, x + 96, y + 34, 19, '#ffd968', 'left', 900);
    txt(c, `${cl.role} · Lv+${up}`, x + 96, y + 58, 13, '#c8b890', 'left', 600);
    txt(c, `HP ${cl.hp} ATK ${cl.atk} DEF ${cl.def}`, x + 16, y + 108, 14, '#fff6e0', 'left', 700);
    txt(c, `MOVE ${cl.move} RANGE ${cl.range} SPD ${cl.spd}`, x + 16, y + 130, 14, '#fff6e0', 'left', 700);
    wrap(c, cl.desc, x + 16, y + 154, 202, 13, '#b8a888', 17);
    txt(c, cl.abilities.map(a => ABILITIES[a].name).join(' · '), x + 16, y + 192, 12, '#d8c8f0', 'left', 700);
    button(c, x + 12, y + 202, 100, 34, inSquad ? '✓ In squad' : 'Recruit', 'toggleClass', cl.id,
      { size: 14, color: inSquad ? '#2e7c3a' : '#8a5a2a', dark: inSquad ? '#1a5226' : '#5f3c18' });
    button(c, x + 120, y + 202, 102, 34, `⬆ 60g`, 'upgrade', cl.id,
      { size: 14, disabled: st.save.gold < 60 || up >= 5 });
  });
  txt(c, `Squad: ${st.save.squad.length}/6 chosen. A full squad of 6 marches; fewer is allowed but harder.`, 24, 646, 16, '#9fe8a8', 'left', 700);
  button(c, 940, 622, 300, 54, '🗺 To Campaign', 'mode', 'Campaign', { color: '#2e7c3a', dark: '#1a5226', size: 18 });
}

export function draw(c, st, time) {
  regions.length = 0;
  if (st.screen === 'title') drawTitle(c, st, time);
  else if (st.screen === 'campaign') drawCampaign(c, st, time);
  else if (st.screen === 'squad') drawSquad(c, st, time);
  else drawBattle(c, st, time);
}
