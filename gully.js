/* Gully Cricket: hold your hands together like a bat and swing as the ball arrives.
   Everyone faces the same balls. Timing and swing speed decide the runs.
   Each match opens with three practice balls that measure how late the TV shows the picture. */
function gullyCricket(kit) { // kit: { g, type, fitType, oval, mix, clamp, COL, calm }
  const { type, fitType, oval, mix, clamp, COL, calm } = kit; let { g } = kit;
  const TAU = Math.PI * 2, INK = '#2b0814', L = 12, SKIN = ['#a8683f', '#c98a5b', '#8a5230', '#b97a4c'], HAIR = '#23150f';
  const BOWL = { // seconds in the air, where it pitches (metres from the bat), height of the loop
    fast: { T: .95, z: 4.6, loop: 0, run: 1.7, name: 'Fast' }, slow: { T: 1.75, z: 2.6, loop: 1.5, run: 1.1, name: 'Slow' }, spin: { T: 1.45, z: 3.4, loop: .8, run: .9, name: 'Spin' }
  };
  const G = { overs: [1, 2, 3, 5], bowlers: ['mix', 'fast', 'slow', 'spin'], names: { mix: 'Mix', fast: 'Fast', slow: 'Slow', spin: 'Spin' }, lag: .2 };

  /* ---- the match, planned once so every player faces the same balls ---- */
  G.plan = ({ overs, bowler }, practice) => {
    const out = []; let t = .4;
    const add = (kind, warm, over, n) => { const b = BOWL[kind], side = Math.random() < .5 ? -1 : 1, T = b.T * (.94 + Math.random() * .12), turn = kind === 'spin' ? side * (.35 + Math.random() * .3) : kind === 'fast' ? (Math.random() - .5) * .16 : 0;
      const x = (Math.random() - .5) * .5 + .05, s = t + (n === 0 ? 1.3 : .7), r = s + b.run; out.push({ id: out.length, kind, warm, over, n, s, r, a: r + T, e: r + T + 2.9, x, turn, luck: Math.random(), luck2: Math.random() }); t = r + T + 2.9; };
    if (practice) for (let i = 0; i < 3; i++) add(bowler === 'mix' ? 'slow' : bowler, true, -1, i);
    for (let o = 0; o < overs; o++) for (let n = 0; n < 6; n++) add(bowler === 'mix' ? ['fast', 'slow', 'spin'][Math.floor(Math.random() * 3)] : bowler, false, o, n);
    return out;
  };
  G.clean = l => (Array.isArray(l) ? l : []).slice(0, 40).filter(b => b && BOWL[b.kind] && ['id', 's', 'r', 'a', 'e', 'x', 'turn', 'luck', 'luck2', 'over', 'n'].every(k => Number.isFinite(b[k]))).map(b => ({ id: b.id | 0, kind: b.kind, warm: !!b.warm, over: b.over | 0, n: b.n | 0, s: b.s, r: b.r, a: Math.max(b.r + .3, b.a), e: Math.max(b.a + 1, b.e), x: clamp(b.x, -1, 1), turn: clamp(b.turn, -1, 1), luck: clamp(b.luck, 0, 1), luck2: clamp(b.luck2, 0, 1) }));
  G.reset = P => Object.assign(P, { runs: 0, outs: 0, sixes: 0, fours: 0, faced: 0, log: [], res: null, swing: null, sw: null, burst: 0, lost: false });
  G.now = (sched, t) => { let c = null; for (const b of sched) if (t >= b.s - .7) c = b; return c; };
  G.over = (sched, t) => !sched.length || t > sched[sched.length - 1].e + .3;

  /* ---- reading a swing ---- */
  G.sense = (P, f, now, t) => { // f: { x, y, size, hands }; returns through G.swing
    const h = f.hands.filter(h => h.ok); if (!h.length) { P.sw = null; return; }
    const x = h.reduce((s, q) => s + q.x, 0) / h.length, y = h.reduce((s, q) => s + q.y, 0) / h.length, w = P.sw, n = h.length;
    if (!w || w.n !== n || now - w.at > .3) { P.sw = { x, y, at: now, n, peak: 0, rest: w?.rest ?? 0 }; return; }
    const dt = Math.max(.02, now - w.at), dx = -(x - w.x) / f.size, dy = (y - w.y) / f.size, v = Math.hypot(dx, dy) / dt, mid = t - dt / 2;
    if (v > 3.4 && t > w.rest) { if (!w.peak) { w.dx = 0; w.dy = 0; w.from = t; } w.dx += dx; w.dy += dy; if (v > w.peak) { w.peak = v; w.t = mid; } }
    const done = w.peak && (v < w.peak * .65 || t - w.from > .3);
    Object.assign(w, { x, y, at: now });
    if (done) { const len = Math.hypot(w.dx, w.dy) || 1; if (len > .45) { P.swung = { t: w.t, pow: clamp((w.peak - 3.4) / 11, .05, 1), dir: clamp(w.dx / len, -1, 1), up: clamp(-w.dy / len, -1, 1) }; w.rest = t + .35; } w.peak = 0; }
  };
  G.tap = (P, t, pow, dir, up) => { P.swung = { t, pow: clamp(pow, .05, 1), dir: clamp(dir, -1, 1), up }; };

  /* ---- umpire ---- */
  const straight = b => Math.abs(b.x + b.turn * .5) < .17;
  function judge(b, s, lag) { // what a swing at this ball is worth
    const err = s ? s.t - b.a - lag : 9, off = Math.abs(err), dir = s ? s.dir : 0;
    if (off > .24) return { out: straight(b), how: straight(b) ? 'Bowled!' : s ? 'Missed' : 'Dot ball', runs: 0, dir };
    const p = s.pow, late = err > 0 ? 'late' : 'early';
    if (off <= .075) return { runs: p > .5 ? 6 : p > .22 ? 4 : 2, dir };
    if (off <= .15) return { runs: p > .6 ? (b.luck < .2 ? 6 : 4) : p > .3 ? (b.luck < .4 ? 4 : 2) : 1, dir, note: late };
    if (p > .5 && b.luck < .6) return { out: true, how: 'Caught!', runs: 0, dir, note: late };
    return { runs: b.luck2 < .55 ? 1 : 0, how: b.luck2 < .55 ? '' : 'Dot ball', touch: true, dir, note: late };
  }
  G.apply = (P, b, r, t) => { // the same for a player here and one in the other home
    P.res = { ...r, id: b.id, at: Math.max(t, b.a), kind: b.kind }; P.swing = r.swung ? { t } : P.swing; if (b.warm) { P.res.how = r.hit ? 'Nice!' : 'Swing as it reaches you'; P.res.out = false; return; }
    P.faced++; P.runs = Math.max(0, P.runs + r.runs - (r.out ? 5 : 0)); if (r.out) P.outs++; if (r.runs === 6) P.sixes++; if (r.runs === 4) P.fours++; P.log.push(r.out ? 'W' : String(r.runs)); P.score = P.runs;
  };
  G.step = (P, sched, t, tell) => { // for players on this phone
    const s = P.swung; P.swung = null; if (s) P.swing = { t };
    const b = G.now(sched, t); if (!b || P.res?.id === b.id) return;
    const lag = G.lag;
    if (b.warm) { if (s && t > b.r) { const raw = s.t - b.a; if (raw > -.3 && raw < .85) G.laps.push(raw); const hit = raw > -.3 && raw < .85, r = { warm: true, hit, runs: hit ? 4 : 0, dir: s.dir, swung: true }; G.apply(P, b, r, t); tell(P, b, r); } else if (t > b.a + .95) { const r = { warm: true, hit: false, runs: 0, dir: 0 }; G.apply(P, b, r, t); tell(P, b, r); } return; }
    if (s && s.t > b.a + lag - .5) { const r = { ...judge(b, s, lag), swung: true }; G.apply(P, b, r, t); tell(P, b, r); }
    else if (t > b.a + lag + .42) { const r = judge(b, null, lag); G.apply(P, b, r, t); tell(P, b, r); }
  };
  G.laps = [];
  G.settle = () => { // after practice: the middle of everyone's timings is the delay
    if (G.laps.length < 2) return false; const l = [...G.laps].sort((a, b) => a - b), k = l.length >> 1; G.lag = clamp(l.length % 2 ? l[k] : (l[k - 1] + l[k]) / 2, 0, .6); G.laps = []; return true;
  };
  G.rank = players => [...players].sort((a, b) => b.runs - a.runs || b.sixes - a.sixes || a.outs - b.outs);

  /* ---- the gully, seen from behind the bat ---- */
  const D = 4.5, CAM = 1.9, HY = .36, F = 1.35; // metres and shares of the picture height
  const at = (X, Y, Z) => { const k = F / Math.max(.4, Z + D); return [X * k, HY + (CAM - Y) * k, k]; };
  const quad = (c, f, pts) => { c.fillStyle = f; c.beginPath(); pts.forEach((p, i) => { const [x, y] = at(...p); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fill(); };
  const rr = (c, x, y, w, h, r, f) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); if (f) { c.fillStyle = f; c.fill(); } };
  let back; const WIN = { x: 5.4, y: 5.1, z: 8 };
  function scenery() {
    const H = 720, W = Math.round(H * 2.4), c0 = document.createElement('canvas'); c0.width = W; c0.height = H; const c = c0.getContext('2d');
    c.translate(W / 2, 0); c.scale(H, H); const sky = c.createLinearGradient(0, 0, 0, HY); sky.addColorStop(0, '#4fb0d2'); sky.addColorStop(1, '#ffdca6'); c.fillStyle = sky; c.fillRect(-2, 0, 4, 1); oval(c, -.09, .15, .055, .055, '#fff2b0');
    // far end of the lane
    for (let i = 0; i < 9; i++) { const x = -.33 + i * .075, t = .17 + (i * 37 % 10) / 100; c.fillStyle = i % 2 ? '#e79a7c' : '#dd8a78'; c.fillRect(x, t, .076, HY - t + .03); c.fillStyle = '#ffd9a0'; for (let r = 0; r < 3; r++) c.fillRect(x + .018 + (r % 2) * .025, t + .025 + r * .04, .012, .018); }
    quad(c, '#c4a98a', [[-60, 0, 60], [60, 0, 60], [60, 0, -4], [-60, 0, -4]]); quad(c, '#b79a7a', [[-3.1, 0, 60], [3.1, 0, 60], [3.1, 0, -4], [-3.1, 0, -4]]); quad(c, '#cbb08e', [[-1.3, 0, L + 1], [1.3, 0, L + 1], [1.3, 0, -1], [-1.3, 0, -1]]);
    const walls = ['#f3c98b', '#a9cfc8', '#e9a5a0', '#d5b7dd', '#f0dba6', '#9fc3d9'], signs = ['चाय', 'पान', 'किराना', 'मिठाई', 'दर्ज़ी', 'फल'], people = (X, Y, Z, col, s) => { const [x, y, k] = at(X, Y, Z); c.fillStyle = col; c.beginPath(); c.ellipse(x, y, .24 * k, .38 * k, 0, Math.PI, 0); c.fill(); oval(c, x, y - .52 * k, .17 * k, .19 * k, SKIN[s]); c.fillStyle = HAIR; c.beginPath(); c.arc(x, y - .57 * k, .18 * k, Math.PI, 0); c.fill(); };
    for (const s of [-1, 1]) for (let i = 7; i >= -1; i--) {
      const z0 = i * 5 - 2, z1 = z0 + 5, X = s * 5.4, n = (i + 9 + (s > 0 ? 3 : 0)) % 6, h = 6.4 + (i * 7 + (s > 0 ? 2 : 0)) % 3; if (z0 < -4.2) { quad(c, walls[n], [[X, 0, -3.9], [X, h, -3.9], [X, h, z1], [X, 0, z1]]); continue; }
      quad(c, walls[n], [[X, 0, z0], [X, h, z0], [X, h, z1], [X, 0, z1]]); quad(c, '#0000001a', [[X, 0, z1 - .5], [X, h, z1 - .5], [X, h, z1], [X, 0, z1]]); quad(c, '#7a4a34', [[X, h, z0], [X, h + .25, z0], [X, h + .25, z1], [X, h, z1]]);
      const q = (f, a, b, y0, y1) => quad(c, f, [[X, y0, z0 + a], [X, y1, z0 + a], [X, y1, z0 + b], [X, y0, z0 + b]]);
      q('#5b3b4c', .7, 2, 4.4, 5.8); q('#ffd98a', .8, 1.35, 4.5, 5.7); q('#8fc4cf', 1.45, 1.9, 4.5, 5.7); q('#5b3b4c', 3, 4.3, 4.4, 5.8); q('#8fc4cf', 3.1, 3.65, 4.5, 5.7); q('#ffd98a', 3.75, 4.2, 4.5, 5.7);
      if (i % 2) { q('#4a2330', .5, 4.4, 0, 2.3); q(['#e8743b', '#2f8f83', '#d6336c', '#4666b8', '#3c9a4b', '#b3152e'][n], .4, 4.5, 2.3, 3); for (let k = 0; k < 6; k++) quad(c, k % 2 ? '#fff6e4' : ['#e8743b', '#2f8f83', '#d6336c', '#4666b8', '#3c9a4b', '#b3152e'][n], [[X, 2.35, z0 + .4 + k * .68], [X - s * .9, 1.95, z0 + .4 + k * .68], [X - s * .9, 1.95, z0 + 1.08 + k * .68], [X, 2.35, z0 + 1.08 + k * .68]]);
        const [x, y, k] = at(X, 2.62, z0 + 2.4); c.save(); c.translate(x, y); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; const px = .55 * k; c.scale(px / 40 * .55, px / 40); c.font = '700 40px "Baloo 2",sans-serif'; c.fillText(signs[n], 0, 2); c.restore();
      } else { q('#7a3b1e', 1.8, 3.1, 0, 2.2); q('#a65a30', 1.95, 2.4, .2, 2); q('#a65a30', 2.5, 2.95, .2, 2); }
      if (z0 > 0) { // balcony with neighbours watching
        for (let k = 0; k < 2 + i % 2; k++) people(X - s * .7, 3.75, z0 + 1 + k * 1.3, ['#e3222f', '#ffd23f', '#35c9ee', '#d6336c', '#3c9a4b'][(i + k + (s > 0 ? 2 : 0)) % 5], (i + k) % 4);
        quad(c, '#8a5a3a', [[X, 3.1, z0 + .3], [X - s * 1.1, 3.1, z0 + .3], [X - s * 1.1, 3.1, z1 - .3], [X, 3.1, z1 - .3]]); quad(c, '#5a3a48', [[X - s * 1.1, 3.1, z0 + .3], [X - s * 1.1, 3.95, z0 + .3], [X - s * 1.1, 3.95, z1 - .3], [X - s * 1.1, 3.1, z1 - .3]]);
        for (let k = 0; k < 6; k++) quad(c, '#f3e6cf55', [[X - s * 1.1, 3.2, z0 + .5 + k * .7], [X - s * 1.1, 3.85, z0 + .5 + k * .7], [X - s * 1.1, 3.85, z0 + .75 + k * .7], [X - s * 1.1, 3.2, z0 + .75 + k * .7]]);
      }
    }
    for (const [Z, Y] of [[15, 6.6], [8, 6.4]]) for (let i = 0; i < 22; i++) { const X = -5.4 + i * .5, sag = Math.sin(i / 21 * Math.PI) * .9, a = at(X, Y - sag, Z), b = at(X + .4, Y - sag, Z), d = at(X + .2, Y - .55 - sag, Z); c.fillStyle = ['#ff9d1e', '#fff', '#3c9a4b', '#d6336c', '#35c9ee'][i % 5]; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.fill(); }
    quad(c, '#fff6e4', [[-1.4, 0, .28], [1.4, 0, .28], [1.4, 0, .12], [-1.4, 0, .12]]); quad(c, '#fff6e4', [[-1.4, 0, L + .2], [1.4, 0, L + .2], [1.4, 0, L - .1], [-1.4, 0, L - .1]]);
    bricks(c, L + .4, 0); return c0;
  }
  function bricks(c, Z, fly) { // the wicket: a stack of bricks; fly > 0 scatters it
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const s = j ? 1 : -1, up = fly * (2.2 + i * .9 + j) - 4.9 * fly * fly, X = s * .11 + fly * s * (.9 + i * .5), Y = Math.max(.02, .02 + i * .19 + up), [x, y, k] = at(X, Y, Z - fly * (.4 + j * .5)); c.save(); c.translate(x, y - .09 * k); c.rotate(fly * s * (3 + i)); rr(c, -.1 * k, -.085 * k, .2 * k, .17 * k, .02 * k, i % 2 ? '#b5482f' : '#c9583a'); c.fillStyle = '#00000022'; c.fillRect(-.1 * k, .045 * k, .2 * k, .04 * k); c.restore(); }
  }
  try { document.fonts.load('700 40px "Baloo 2"', 'चाय पान किराना मिठाई दर्ज़ी फल').then(() => { back = null; }).catch(() => {}); } catch {}
  const limb = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); };
  G.batter = (slot, x, y, u, sw, dir) => { // from behind; x,y: feet, u: height; sw: 0 at rest, 0..1 through the swing
    const skin = SKIN[slot], shirt = COL[slot], tilt = sw > 0 ? Math.sin(sw * Math.PI) * .12 : 0;
    g.save(); g.translate(x, y); g.save(); g.globalAlpha *= .3; oval(g, .05 * u, 0, .3 * u, .035 * u, INK); g.restore(); g.rotate(tilt * (dir < 0 ? -1 : 1));
    limb([[-.05 * u, -.46 * u], [-.12 * u, -.24 * u], [-.13 * u, -.03 * u]], .1 * u, '#33404f'); limb([[.06 * u, -.46 * u], [.13 * u, -.24 * u], [.15 * u, -.03 * u]], .1 * u, '#3a4a5c'); for (const s of [-.13, .15]) { rr(g, (s - .055) * u, -.05 * u, .12 * u, .06 * u, .025 * u, '#fff'); rr(g, (s - .048) * u, -.27 * u, .1 * u, .2 * u, .03 * u, '#f3ede0'); }
    limb([[0, -.5 * u], [.01 * u, -.74 * u]], .24 * u, shirt); type(String(slot + 7), .005 * u, -.63 * u, .13 * u, '#fff'); 
    // bat and arms
    const a0 = -2.5, a1 = 1.25 + dir * .45, k = sw <= 0 ? 0 : sw < .45 ? sw / .45 : 1, a = sw > 0 ? a0 + (a1 - a0) * (1 - (1 - k) ** 2) : .5, hx = sw > 0 ? Math.sin(a) * .16 * u : .15 * u, hy = -.62 * u + (sw > 0 ? Math.cos(a) * .12 * u : .13 * u), ang = sw > 0 ? a : .28;
    limb([[-.1 * u, -.77 * u], [(hx - .1 * u) * .5 - .03 * u, hy + .02 * u], [hx, hy]], .065 * u, skin); limb([[.11 * u, -.77 * u], [hx * .5 + .14 * u, hy - .03 * u], [hx, hy]], .065 * u, skin);
    g.save(); g.translate(hx, hy); g.rotate(-ang); rr(g, -.017 * u, -.03 * u, .034 * u, .16 * u, .012 * u, INK); rr(g, -.045 * u, .11 * u, .09 * u, .36 * u, .03 * u, '#d9a868'); rr(g, -.045 * u, .11 * u, .03 * u, .36 * u, .02 * u, '#f0c78e'); g.fillStyle = COL[slot]; g.fillRect(-.045 * u, .2 * u, .09 * u, .05 * u); g.restore(); oval(g, hx, hy, .04 * u, .04 * u, skin);
    limb([[.01 * u, -.8 * u], [.015 * u, -.86 * u]], .075 * u, skin); oval(g, .02 * u, -.915 * u, .09 * u, .1 * u, HAIR); oval(g, -.065 * u, -.9 * u, .018 * u, .026 * u, skin); oval(g, .105 * u, -.9 * u, .018 * u, .026 * u, skin);
    if (slot === 0) limb([[-.06 * u, -.93 * u], [.1 * u, -.935 * u]], .035 * u, COL[0]); if (slot === 1) oval(g, .02 * u, -.86 * u, .05 * u, .05 * u, '#3a261c'); if (slot === 2) { g.fillStyle = COL[2]; g.beginPath(); g.arc(.02 * u, -.925 * u, .1 * u, Math.PI, 0); g.fill(); } if (slot === 3) for (let i = 0; i < 6; i++) oval(g, (-.06 + i * .032) * u, (-.985 + Math.abs(i - 2.5) * .012) * u, .032 * u, .032 * u, HAIR);
    g.restore();
  };
  function bowler(kind, P0, t, b) { // runs in towards the bat
    const look = { fast: ['#e3222f', '#2a3350'], slow: ['#ffd98a', '#7a4a34'], spin: ['#35a27a', '#f3ede0'] }[kind], run = b.r - b.s, q = clamp((t - b.s) / run, 0, 1), far = L + (kind === 'fast' ? 6 : kind === 'spin' ? 2.2 : 3), Z = t < b.r ? mix(far, L, q) : Math.max(L - 1.2, L - (t - b.r) * 1.6), [x, y, k] = at(-.45, 0, Z), u = 1.72 * k, ph = t < b.s ? 0 : t < b.r + .5 ? (t - b.s) * (kind === 'fast' ? 17 : 10) : 0, w = Math.sin(ph) * (t < b.r + .5 && t > b.s ? 1 : 0);
    const X = P0.x + x * P0.h, Y = P0.y + y * P0.h - Math.abs(w) * u * .03 * P0.h, U = u * P0.h; g.save(); g.translate(X, Y); g.save(); g.globalAlpha = .3; oval(g, 0, 0, .22 * U, .035 * U, INK); g.restore();
    limb([[-.05 * U, -.45 * U], [-.07 * U, (-.22 - Math.max(0, w) * .06) * U], [-.06 * U, (-.02 - Math.max(0, w) * .14) * U]], .085 * U, look[1]); limb([[.05 * U, -.45 * U], [.07 * U, (-.22 - Math.max(0, -w) * .06) * U], [.06 * U, (-.02 - Math.max(0, -w) * .14) * U]], .085 * U, look[1]);
    limb([[0, -.5 * U], [0, -.75 * U]], .2 * U, look[0]); const arm = t > b.r - .35 && t < b.r + .35 ? -Math.PI + (t - b.r + .35) / .7 * Math.PI * 1.7 : null; limb([[.1 * U, -.77 * U], [.17 * U, (-.62 + w * .05) * U], [.13 * U, (-.5 + w * .09) * U]], .055 * U, SKIN[2]);
    if (arm != null) { const s = Math.sin(arm + .5) * .12, c = -Math.cos(arm - Math.PI); limb([[-.1 * U, -.77 * U], [(-.1 + s) * U, (-.77 + c * .3) * U]], .055 * U, SKIN[2]); } else limb([[-.1 * U, -.77 * U], [-.17 * U, (-.62 - w * .05) * U], [-.13 * U, (-.5 - w * .09) * U]], .055 * U, SKIN[2]);
    oval(g, 0, -.92 * U, .085 * U, .1 * U, SKIN[2]); g.fillStyle = kind === 'slow' ? '#d8d2c8' : HAIR; g.beginPath(); g.arc(0, -.94 * U, .09 * U, Math.PI, 0); g.fill(); if (kind === 'fast') limb([[-.08 * U, -.95 * U], [.08 * U, -.95 * U]], .03 * U, '#fff'); if (kind === 'slow') limb([[-.035 * U, -.885 * U], [.035 * U, -.885 * U]], .02 * U, '#d8d2c8'); if (kind === 'spin') limb([[-.09 * U, -.96 * U], [.1 * U, -.96 * U]], .045 * U, '#ffd23f'); oval(g, -.03 * U, -.915 * U, .012 * U, .014 * U, INK); oval(g, .03 * U, -.915 * U, .012 * U, .014 * U, INK); g.restore();
  }
  const T0 = .3; // where bat meets ball, metres in front of the crease
  function ballAt(b, t, res, lag) { // position in metres, or null when out of play
    const K = BOWL[b.kind], T = b.a - b.r, xr = -.62, zr = L - .3; if (t < b.r) return null;
    if (res && !res.miss && t >= res.at && (res.runs || res.touch || res.how === 'Caught!')) { // off the bat
      const q = t - res.at, d = res.dir * .95, r = res.runs, X0 = b.x + b.turn * .5; if (res.how === 'Caught!') { const k = Math.min(1, q / 1.05); return { X: X0 + d * 4.4 * k, Y: .8 + 15 * k - 14.4 * k * k, Z: T0 + 9 * k, spin: q, held: k >= 1 }; }
      if (r === 6) return q > 1.9 ? null : { X: X0 + d * 9 * q, Y: .8 + 9.5 * q - 2.6 * q * q, Z: T0 + 15 * q, spin: q };
      const v = r === 4 ? 17 : r === 2 ? 8 : r === 1 ? 5 : 2, z = T0 + v * (1 - Math.exp(-q * 1.5)) / 1.5 * 1.5; return { X: X0 + d * z * .55, Y: Math.abs(Math.cos(q * 6)) * (r === 4 ? .7 : .3) * Math.exp(-q * 1.8) + .05, Z: z, spin: q };
    }
    let q = (t - b.r) / T; const past = t - b.a; if (past > 0) { // slows for a moment at the bat, while the swing on a late TV catches up
      const slow = lag + .2, k = past < slow ? past / slow * .9 : .9 + (past - slow) * 6, Z = T0 - k * .9; if (Z < -2.6) return null; return { X: b.x + b.turn * (.5 + .12 * k), Y: Math.max(.35, .8 - k * .06), Z, spin: q * 9 };
    }
    const zq = (zr - K.z) / (zr - T0), X1 = b.x - b.turn * .5, Z = mix(zr, T0, q); if (q < zq) { const k = q / zq; return { X: mix(xr, X1, k), Y: mix(2.05, .06, k) + K.loop * 4 * k * (1 - k), Z, spin: q * 9 }; }
    const k = (q - zq) / (1 - zq); return { X: mix(X1, b.x + b.turn * .5, k), Y: .06 + k * .74 + .25 * 4 * k * (1 - k) * .5, Z, spin: q * 9 };
  }
  function backdrop(x, y, w, h) { back ??= scenery(); const s = Math.max(h, w / 2.4), W = s * 2.4; g.drawImage(back, x + w / 2 - W / 2, y, W, s); }
  const dot = (P0, b, r) => { const [x, y, k] = at(b.X, b.Y, b.Z), px = P0.x + x * P0.h, py = P0.y + y * P0.h, R = Math.max(P0.h * .008, r * k * P0.h); oval(g, px, py, R, R, '#d7f04a'); g.strokeStyle = '#fff'; g.lineWidth = R * .22; g.beginPath(); g.arc(px - R * .5, py, R * .8, -.9 + b.spin % 1, .9 + b.spin % 1); g.stroke(); return [px, py, R]; };
  G.panes = b => b.w / b.h > 1.25 ? { scene: { x: b.x, y: b.y, w: b.w * .72, h: b.h }, cam: { x: b.x + b.w * .72, y: b.y, w: b.w * .28, h: b.h } } : { scene: { x: b.x, y: b.y + b.h * .34, w: b.w, h: b.h * .66 }, cam: { x: b.x, y: b.y, w: b.w, h: b.h * .34 } };
  G.cell = (P, sched, t, o) => { // o: { name, msg, now, drawCam, opts, play }
    const { scene: s, cam: c } = G.panes(P.box), u = s.h / 100, P0 = { x: s.x + s.w / 2, y: s.y, h: s.h }, b = o.play ? G.now(sched, t) : sched[0], res = b && P.res?.id === b.id ? P.res : null, lag = G.lag;
    g.save(); g.beginPath(); g.rect(s.x, s.y, s.w, s.h); g.clip(); if (res && res.runs === 6 && !calm && t - res.at < .35 && t > res.at) g.translate(Math.sin(t * 90) * u * 1.4, 0);
    backdrop(s.x, s.y, s.w, s.h);
    const pos = b && o.play ? ballAt(b, t, res, lag) : null, W = f => { g.save(); g.translate(P0.x, P0.y); g.scale(P0.h, P0.h); f(); g.restore(); };
    if (res?.runs === 6 && b.luck2 < .4 && t - res.at > .9) W(() => { const sd = res.dir < 0 ? -1 : 1, [x, y, k] = at(sd * WIN.x, WIN.y, WIN.z + 1.2); g.fillStyle = INK; g.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = (i % 2 ? .25 : .75) * k; g.lineTo(x + Math.cos(a) * r * .6, y + Math.sin(a) * r); } g.fill(); const q = t - res.at - .9; for (let i = 0; i < 8; i++) oval(g, x - sd * (.1 + i * .12) * k * q * 2, y + (i * .1 + q * q * 6) * k, .05 * k, .08 * k, '#cdeef5'); });
    if (b && o.play) bowler(b.kind, P0, t, b); else bowler(sched[0]?.kind || 'fast', P0, 0, { s: 1, r: 2 });
    const shadow = pos && (() => { const [x, y, k] = at(pos.X, 0, pos.Z); g.save(); g.globalAlpha = .3; oval(g, P0.x + x * s.h, P0.y + y * s.h, .09 * k * s.h, .03 * k * s.h, INK); g.restore(); }); if (shadow) shadow();
    const behind = pos && (pos.Z > .6 || (res && t >= res.at)); if (behind) { if (!calm && pos.Z > 1 && !res) for (let i = 3; i > 0; i--) { const q = ballAt(b, t - i * .035, null, lag); if (q) { g.globalAlpha = .28 - i * .06; dot(P0, q, .075); g.globalAlpha = 1; } } dot(P0, pos, res ? .11 : .09); }
    const fly = res?.out && res.how === 'Bowled!' && t > res.at ? Math.min(1.1, t - res.at) : 0; W(() => bricks(g, -.55, fly * .8));
    // a ring closes on the hitting point as the ball arrives
    if (b && o.play && !res && t > b.r && t < b.a + .1) { const [x, y, k] = at(b.x + b.turn * .5, .8, T0), q = clamp((b.a - t) / (b.a - b.r), 0, 1), R = (.16 + q * .75) * k * s.h; g.strokeStyle = q < .12 ? '#fff' : '#ffd23f'; g.lineWidth = u * (q < .12 ? 2.4 : 1.4); g.beginPath(); g.arc(P0.x + x * s.h, P0.y + y * s.h, R, 0, TAU); g.stroke(); }
    const sw = P.swing ? clamp((t - P.swing.t) / .5, 0, 1) : 0, [bx, by, bk] = at(-.62, 0, .05); G.batter(P.slot, P0.x + bx * s.h, P0.y + by * s.h, 1.66 * bk * s.h, sw < 1 ? sw : 0, res?.dir || 0);
    if (pos && !behind) dot(P0, pos, .09);
    // words
    const pad = u * 5; type(P.runs, s.x + pad, s.y + u * 12, u * 17, '#fff', 'left', .18); fitType(o.name, s.x + pad, s.y + u * 25, u * 9.5, s.w * .38, COL[P.slot], 'left', .22);
    if (b) { type(b.warm ? 'Practice' : `Over ${b.over + 1} of ${o.overs}`, s.x + s.w - pad, s.y + u * 8, u * 7.5, '#fff', 'right', .24); const cur = b.warm ? [] : P.log.slice(b.over * 6, b.over * 6 + 6), n = b.warm ? 3 : 6; for (let i = 0; i < n; i++) { const x = s.x + s.w - pad - u * 3.4 - (n - 1 - i) * u * 8, v = b.warm ? (i < b.n || (i === b.n && res) ? '•' : '') : cur[i]; oval(g, x, s.y + u * 18, u * 3.7, u * 3.7, v == null || v === '' ? '#ffffff4d' : v === 'W' ? '#e3222f' : v === '6' ? '#7a3bd1' : v === '4' ? '#1f8a4c' : '#fff'); if (v) type(v, x, s.y + u * 18.4, u * 5.4, v === 'W' || v === '6' || v === '4' ? '#fff' : INK); } }
    if (b && !res && o.play && t < b.r) { const hide = o.bowler === 'mix' && !b.warm; fitType(b.warm ? 'Swing as the ring closes' : hide ? 'Watch the run-up' : BOWL[b.kind].name + ' ball', s.x + s.w / 2, s.y + u * 92, u * 7, s.w * .9, '#ffd23f', 'center', .24); }
    if (res && t > res.at + .05) { const q = t - res.at, big = res.runs === 6 || res.runs === 4 || res.out, text = b.warm ? res.how : res.out ? res.how : res.runs === 6 ? 'SIX!' : res.runs === 4 ? 'FOUR!' : res.runs ? `${res.runs} run${res.runs > 1 ? 's' : ''}` : res.how || 'Dot ball', k = calm ? 1 : 1 + .35 * Math.exp(-q * 7);
      if (q < 2.2) { fitType(text, s.x + s.w / 2, s.y + u * 40, u * (b.warm ? 11 : big ? 20 : 14) * k, s.w * .92, res.out ? '#ff6b5e' : res.runs >= 4 ? '#ffd23f' : '#fff', 'center', .2); if (res.out && !b.warm) type('-5', s.x + s.w / 2, s.y + u * 55, u * 10, '#ff6b5e', 'center', .24); else if (res.note && !b.warm) type(`A little ${res.note}`, s.x + s.w / 2, s.y + u * 53, u * 7, '#fff', 'center', .26); }
      if (res.runs === 6 && !b.warm && !calm) for (let i = 0; i < 26; i++) { const a = i * 2.4, r = q * (.35 + (i % 5) * .1); oval(g, s.x + s.w / 2 + Math.cos(a) * r * s.h, s.y + s.h * .46 + Math.sin(a) * r * s.h * .7 + q * q * s.h * .12, u * 1.6, u * 1.1, ['#ff9d1e', '#ffd23f', '#ff5b7a', '#fff'][i % 4]); } }
    g.restore();
    g.save(); g.beginPath(); g.rect(c.x, c.y, c.w, c.h); g.clip(); g.fillStyle = '#3d0c1c'; g.fillRect(c.x, c.y, c.w, c.h); o.drawCam(c); if (o.msg) { g.fillStyle = '#2b0814a6'; g.fillRect(c.x, c.y, c.w, c.h); const l = o.msg.split('|'); l.forEach((m, i) => fitType(m, c.x + c.w / 2, c.y + c.h / 2 + (i - (l.length - 1) / 2) * u * 11, u * 9, c.w * .9, COL[P.slot], 'center', .2)); } g.restore();
    const B = P.box, e = B.h / 100 * .8; g.strokeStyle = COL[P.slot]; g.lineWidth = e * 2; g.strokeRect(B.x + e, B.y + e, B.w - e * 2, B.h - e * 2);
  };
  const demo = { id: 0, kind: 'spin', s: .4, r: 1.3, a: 2.75, e: 5, x: 0, turn: .3, luck: .5, luck2: .9, warm: true, n: 0, over: 0 };
  G.poster = (W, H, now) => {
    const tall = H > W, h = tall ? H * .32 : H, t = calm ? 2.2 : now % 5.2, cx = tall ? W / 2 : W * .77, P0 = { x: cx, y: 0, h }; back ??= scenery(); const s = Math.max(h, (Math.max(cx, W - cx) * 2) / 2.4); g.fillStyle = '#c4a98a'; g.fillRect(0, 0, W, H); g.drawImage(back, cx - s * 1.2, 0, s * 2.4, s);
    const res = t > demo.a ? { runs: 6, dir: -.35, at: demo.a, id: 0 } : null, pos = ballAt(demo, t, res, 0), [x, y, k] = at(-.62, 0, .05); bowler('spin', P0, t, demo); if (pos && (pos.Z > .6 || res)) dot(P0, pos, .1); g.save(); g.translate(cx, 0); g.scale(h, h); bricks(g, -.55, 0); g.restore(); G.batter(0, cx + x * h, y * h, 1.66 * k * h, clamp((t - demo.a + .1) / .6, 0, 1) % 1, -.35);
    if (tall) { g.fillStyle = INK; g.fillRect(0, h, W, H - h); }
  };
  G.thumb = c => { const old = g; g = c; try { G.batter(0, 66, 122, 124, .42, .2); oval(g, 146, 34, 13, 13, '#d7f04a'); } finally { g = old; } };
  return G;
}
