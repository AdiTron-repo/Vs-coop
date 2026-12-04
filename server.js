const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');
const html = fs.readFileSync(path.join(__dirname, 'public', 'index.html'));
const srv = http.createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(html); });
const wss = new WebSocketServer({ server: srv });

const DT = 1 / 30, R = Math.random;
const OPTS = [
  ['bolt', 'Magic Bolt', 'w'], ['orbit', 'Spirit Blades', 'w'], ['aura', 'Thorn Aura', 'w'],
  ['spd', 'Swift Boots', 'p'], ['might', 'Might Rune', 'p'], ['hp', 'Vital Heart', 'p'], ['mag', 'Magnet Stone', 'p']
];
let G, nid = 1, clients = new Map();
const reset = () => { G = { t: 0, en: [], pr: [], gm: [], sp: 0, over: 0 }; };
reset();

function newPlayer(p) {
  Object.assign(p, { x: 0, y: 0, hp: 100, dead: false, xp: 0, lvl: 1, cd: 0, ac: 0,
    lv: { bolt: 1, orbit: 0, aura: 0, spd: 0, might: 0, hp: 0, mag: 0 }, opts: null });
  p.maxhp = 100;
}
const alive = () => [...clients.values()].filter(c => !c.dead);
const maxhp = p => 100 + 25 * p.lv.hp;
const might = p => 1 + 0.15 * p.lv.might;

function levelUp(p) {
  const pool = OPTS.filter(o => p.lv[o[0]] < 8);
  p.opts = pool.sort(() => R() - 0.5).slice(0, 3).map(o => o[0]);
  p.ws.send(JSON.stringify({ t: 'opts', o: p.opts.map(k => OPTS.find(o => o[0] === k)[1] + ' L' + (p.lv[k] + 1)) }));
}

function nearest(x, y, rng) {
  let b = null, bd = rng * rng;
  for (const e of G.en) { const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; b = e; } }
  return b;
}

function tick() {
  const ps = [...clients.values()].filter(c => c.joined);
  G.t += DT;
  const live = ps.filter(p => !p.dead);
  if (ps.length && !live.length) { if ((G.over += DT) > 5) { reset(); ps.forEach(newPlayer); } }
  else G.over = 0;

  for (const p of live) {
    const l = Math.hypot(p.inp.x, p.inp.y) || 1, s = 150 * (1 + 0.1 * p.lv.spd);
    p.x += p.inp.x / Math.max(1, l) * s * DT; p.y += p.inp.y / Math.max(1, l) * s * DT;
    p.maxhp = maxhp(p); p.hp = Math.min(p.maxhp, p.hp + 0.5 * DT);
    const m = might(p);
    // bolt
    if ((p.cd -= DT) <= 0 && nearest(p.x, p.y, 500)) {
      const n = 1 + Math.floor(p.lv.bolt / 2), t = nearest(p.x, p.y, 500);
      const a = Math.atan2(t.y - p.y, t.x - p.x);
      for (let i = 0; i < n; i++) { const aa = a + (i - (n - 1) / 2) * 0.2;
        G.pr.push({ x: p.x, y: p.y, vx: Math.cos(aa) * 420, vy: Math.sin(aa) * 420, life: 1.5, d: 10 * m, pierce: 1 + (p.lv.bolt > 4 ? 1 : 0) }); }
      p.cd = 1.1 - 0.07 * p.lv.bolt;
    }
    // orbit
    if (p.lv.orbit) {
      const n = p.lv.orbit + 1;
      for (let i = 0; i < n; i++) {
        const a = G.t * 3 + i * 6.283 / n, bx = p.x + Math.cos(a) * 75, by = p.y + Math.sin(a) * 75;
        for (const e of G.en) if (e.oc <= 0 && (e.x - bx) ** 2 + (e.y - by) ** 2 < (e.r + 12) ** 2) { e.hp -= 9 * m; e.oc = 0.35; }
      }
    }
    // aura
    if (p.lv.aura && (p.ac -= DT) <= 0) {
      const r = 60 + 14 * p.lv.aura; p.ac = 0.5;
      for (const e of G.en) if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < (r + e.r) ** 2) e.hp -= (5 + 3 * p.lv.aura) * m;
    }
  }

  // spawn
  if (live.length && (G.sp -= DT) <= 0 && G.en.length < 350) {
    G.sp = Math.max(0.15, 0.7 - G.t / 400);
    const n = Math.ceil((1 + G.t / 25) * (0.7 + 0.3 * live.length));
    for (let i = 0; i < n; i++) {
      const c = live[Math.floor(R() * live.length)], a = R() * 6.283, d = 520 + R() * 100;
      const k = G.t > 90 && R() < 0.15 ? 2 : (R() < 0.35 ? 1 : 0), sc = 1 + G.t / 60;
      G.en.push([{ r: 10, hp: 10 * sc, sp: 55, d: 10 }, { r: 8, hp: 6 * sc, sp: 95, d: 7 }, { r: 18, hp: 60 * sc, sp: 40, d: 20 }][k]
        && Object.assign({ x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d, k, oc: 0 },
          [{ r: 10, hp: 10 * sc, sp: 55, d: 10 }, { r: 8, hp: 6 * sc, sp: 95, d: 7 }, { r: 18, hp: 60 * sc, sp: 40, d: 20 }][k]));
    }
  }

  // enemies
  for (const e of G.en) {
    e.oc -= DT;
    let t = null, bd = 1e12;
    for (const p of live) { const d = (p.x - e.x) ** 2 + (p.y - e.y) ** 2; if (d < bd) { bd = d; t = p; } }
    if (!t) continue;
    const d = Math.sqrt(bd) || 1;
    e.x += (t.x - e.x) / d * e.sp * DT; e.y += (t.y - e.y) / d * e.sp * DT;
    if (d < e.r + 14) t.hp -= e.d * DT;
  }
  // soft separation (cheap, grid-free sample)
  for (let i = 0; i < G.en.length; i += 1) {
    const a = G.en[i], b = G.en[(i * 7 + 13) % G.en.length];
    if (a === b) continue;
    const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy);
    if (d > 0 && d < a.r + b.r) { a.x += dx / d * 1.5; a.y += dy / d * 1.5; }
  }

  // projectiles
  for (const q of G.pr) {
    q.x += q.vx * DT; q.y += q.vy * DT; q.life -= DT;
    for (const e of G.en) if (q.life > 0 && (e.x - q.x) ** 2 + (e.y - q.y) ** 2 < (e.r + 6) ** 2) {
      e.hp -= q.d; if (--q.pierce <= 0) q.life = 0;
    }
  }
  G.pr = G.pr.filter(q => q.life > 0);
  for (const e of G.en) if (e.hp <= 0 && G.gm.length < 600) G.gm.push({ x: e.x, y: e.y, v: e.k === 2 ? 8 : 1 });
  G.en = G.en.filter(e => e.hp > 0);

  // gems
  for (const g of G.gm) for (const p of live) {
    const dx = p.x - g.x, dy = p.y - g.y, d = Math.hypot(dx, dy), mr = 60 + 35 * p.lv.mag;
    if (d < mr) { g.x += dx / d * 300 * DT; g.y += dy / d * 300 * DT; }
    if (d < 16 && !g.got) { g.got = 1; p.xp += g.v; }
  }
  G.gm = G.gm.filter(g => !g.got);
  for (const p of live) {
    if (p.hp <= 0) { p.dead = true; continue; }
    const need = 5 + p.lvl * 6;
    if (p.xp >= need && !p.opts) { p.xp -= need; p.lvl++; levelUp(p); }
  }

  // snapshot
  const r = Math.round;
  const msg = JSON.stringify({
    t: 's', time: +G.t.toFixed(2), over: G.over > 0,
    pl: ps.map(p => [p.id, r(p.x), r(p.y), r(p.hp), p.maxhp, p.lvl, r(p.xp), 5 + p.lvl * 6, p.name, p.lv.orbit, p.lv.aura, p.dead ? 1 : 0]),
    en: G.en.map(e => [r(e.x), r(e.y), e.r, e.k]),
    pr: G.pr.map(q => [r(q.x), r(q.y)]),
    gm: G.gm.map(g => [r(g.x), r(g.y), g.v])
  });
  for (const c of ps) if (c.ws.readyState === 1) c.ws.send(msg);
}

wss.on('connection', ws => {
  const p = { id: nid++, ws, joined: false, inp: { x: 0, y: 0 }, name: 'Hero' };
  newPlayer(p); clients.set(ws, p);
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.t === 'join' && !p.joined) {
      p.name = String(m.name || 'Hero').slice(0, 12); p.joined = true;
      const l = alive()[0]; if (l) { p.x = l.x; p.y = l.y; }
      ws.send(JSON.stringify({ t: 'welcome', id: p.id }));
    } else if (m.t === 'in') {
      p.inp = { x: Math.max(-1, Math.min(1, +m.x || 0)), y: Math.max(-1, Math.min(1, +m.y || 0)) };
    } else if (m.t === 'pick' && p.opts && p.opts[m.i]) {
      p.lv[p.opts[m.i]]++; p.opts = null;
      if (p.xp >= 5 + p.lvl * 6) { /* next level-up handled by tick */ }
    }
  });
  ws.on('close', () => clients.delete(ws));
});

setInterval(tick, 1000 * DT);
srv.listen(process.env.PORT || 3000, () => console.log('up'));
