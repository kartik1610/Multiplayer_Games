/* Street Sprint: run on the spot and your runner, wearing a car round the waist, races down the street.
   Knees drive the car, pumping arms adds speed, and a full meter plus both hands up gives a turbo. */
function streetSprint(kit) { // kit: { g, type, fitType, oval, stamp, mix, clamp, COL, calm }
  const { type, fitType, oval, mix, clamp, COL, calm } = kit; let { g } = kit; const LEN = 250, VMAX = 8, TAU = Math.PI * 2, SKIN = ['#a8683f', '#c98a5b', '#8a5230', '#b97a4c'], HAIR = '#23150f';
  const R = { LEN };
  const osc = () => ({ rate: 0, at: -9, dir: 0, ext: null, amp: 0 });
  R.reset = P => Object.assign(P, { d: 0, v: 0, fin: 0, meter: 0, turbo: 0, phase: Math.random() * 6, leg: osc(), arm: osc(), handsUp: 0, knees: true, puffs: [], side: 0, steps: 0 });

  /* ---- reading the body ---- */
  R.beat = (o, now) => { const dt = now - o.at; if (dt < .05) return; if (dt < 1.4) { const f = 1 / Math.max(.12, dt); o.rate = o.rate ? mix(o.rate, f, .4) : Math.min(2, f); } o.at = now; };
  function swing(o, v, th, now) { // one beat each time the value turns round by more than th
    if (o.ext == null) { o.ext = v; return false; }
    if (o.dir >= 0 && v > o.ext || o.dir <= 0 && v < o.ext) { if (!o.dir && Math.abs(v - o.ext) > th) o.dir = Math.sign(v - o.ext); if (o.dir) o.ext = v; return false; }
    if (Math.abs(v - o.ext) > th) { if (!o.dir) { o.dir = Math.sign(v - o.ext); o.ext = v; return false; } o.dir = -o.dir; o.ext = v; R.beat(o, now); return true; }
    return false;
  }
  R.sense = (P, f, now) => { // f: { size, y, hands, legs: [kneeL, kneeR, ankleL, ankleR] }
    const [a, b, c, d] = f.legs || [], ok = p => p && p.v > .18;
    P.knees = !!(ok(a) && ok(b));
    if (P.knees) { let v = (a.y - b.y) / f.size; if (ok(c) && ok(d)) v = (v + (c.y - d.y) / f.size) / 2; if (swing(P.leg, v, .13, now)) P.steps++; }
    const [l, r] = f.hands; if (l.ok && r.ok) swing(P.arm, (l.y - r.y) / f.size, .2, now);
    const up = l.ok && r.ok && l.y < f.y - f.size * .5 && r.y < f.y - f.size * .5; P.handsUp = up ? P.handsUp + Math.min(.2, now - (P.sensed ?? now)) : 0; P.sensed = now;
    if (P.handsUp > .2) R.boost(P);
  };
  R.boost = P => { if (P.meter >= 1 && !P.fin && !P.turbo) { P.meter = 0; P.turbo = 3; P.onTurbo?.(); } };
  const live = (o, now) => { const quiet = now - o.at, limit = Math.max(.5, 1.7 / Math.max(.5, o.rate)); return quiet > limit ? o.rate * Math.exp(-(quiet - limit) * 5) : o.rate; };
  R.step = (P, dt, now, t) => { // moves a runner on this phone
    const legs = clamp((live(P.leg, now) - .7) / 4, 0, 1.15), arms = clamp((live(P.arm, now) - .5) / 2.5, 0, 1);
    P.power = legs; P.pump = arms;
    let goal = VMAX * legs * (.7 + .3 * arms); if (P.turbo) goal = Math.max(goal, VMAX * .6) * 1.55; if (P.fin) goal = 0;
    P.v += (goal - P.v) * Math.min(1, dt * (goal > P.v ? 2.6 : 3.2)); if (P.v < .03) P.v = 0;
    const was = P.d; P.turbo = Math.max(0, P.turbo - dt);
    if (!P.fin) { P.d += P.v * dt; if (!P.turbo) P.meter = Math.min(1, P.meter + P.v * dt / 55); if (P.d >= LEN) { P.fin = Math.max(.1, t - (P.d - LEN) / Math.max(.1, P.v)); P.d = LEN; P.turbo = 0; return true; } }
    return false;
  };
  R.show = (P, dt) => { // looks only, for every runner
    P.phase += dt * (P.v > .05 ? 3 + P.v * 1.7 : 0);
    if (!calm && P.v > 2 && Math.random() < dt * P.v * (P.turbo ? 5 : 1.6)) P.puffs.push({ x: -.2 - Math.random() * .2, y: -Math.random() * .06, r: .03 + Math.random() * .04, t: 0, c: P.turbo ? ['#ff9d1e', '#ffd23f', '#ff5b2e'][Math.floor(Math.random() * 3)] : '#e9d3ad' });
    for (const p of P.puffs) { p.t += dt; p.x -= dt * (.4 + P.v * .12); p.y -= dt * .12; p.r += dt * .08; } P.puffs = P.puffs.filter(p => p.t < .7).slice(-24);
  };
  R.over = (players, t) => { const run = players.filter(P => !P.gone), first = Math.min(...run.map(P => P.fin || 1e9)); return !run.length || run.every(P => P.fin) || t > first + 30 || t > 180; };
  R.left = (players, t) => { const first = Math.min(...players.map(P => P.fin || 1e9)); return first < 1e9 ? Math.max(0, Math.ceil(first + 30 - t)) : null; };
  R.rank = players => [...players].sort((a, b) => (a.fin || 1e9) - (b.fin || 1e9) || b.d - a.d);

  /* ---- pictures: the painting itself is in street.js ---- */
  const art = R.art = streetArt({ mix, clamp, COL, calm });
  const rr = (c, x, y, w, h, r, f) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); if (f) { c.fillStyle = f; c.fill(); } };
  R.runner = (slot, x, y, u, phase, v, turbo, cheer, alpha) => art.runner(g, slot, x, y, u, phase, v, turbo, cheer, alpha);
  R.ready = art.paint;
  const nth = i => ['1st', '2nd', '3rd', '4th'][i];
  R.panes = b => b.w / b.h > 1.25 ? { scene: { x: b.x, y: b.y, w: b.w * .7, h: b.h }, cam: { x: b.x + b.w * .7, y: b.y, w: b.w * .3, h: b.h } } : { scene: { x: b.x, y: b.y + b.h * .36, w: b.w, h: b.h * .64 }, cam: { x: b.x, y: b.y, w: b.w, h: b.h * .36 } };
  R.cell = (P, players, o) => { // o: { name, msg, now, drawCam, going }
    const { scene: s, cam: c } = R.panes(P.box), u = s.h / 100, by = s.y + s.h * .9;
    g.save(); g.beginPath(); g.rect(s.x, s.y, s.w, s.h); g.clip();
    if (P.turbo && !calm) g.translate(Math.sin(o.now * 60) * u * .5, 0);
    const m = s.h * .25, me = s.x + s.w * .36, tall = s.h * .6; art.scene(g, s.x, s.y, s.w, s.h, P.d, m, o.now, LEN);
    for (const Q of players) if (Q !== P && !Q.gone) { const x = me + (Q.d - P.d) * m * .55; if (x > s.x - tall && x < s.x + s.w + tall) R.runner(Q.slot, x, by - s.h * .075, tall * .84, Q.phase, Q.v, Q.turbo, Q.fin); }
    if (P.turbo && !calm) { g.strokeStyle = '#ffffffb0'; g.lineWidth = u; for (let i = 0; i < 9; i++) { const yy = s.y + s.h * (.14 + i * .085), xx = s.x + s.w - ((o.now * 3.2 + i * .37) % 1.3) * s.w; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + s.w * .22, yy); g.stroke(); } }
    for (const q of P.puffs) { g.globalAlpha = clamp(1 - q.t / .7, 0, .85); art.dust(g, q, me + q.x * tall, by + q.y * tall, tall); } g.globalAlpha = 1;
    R.runner(P.slot, me, by, tall, P.phase, P.v, P.turbo, P.fin);
    art.front(g, s.x, s.y, s.w, s.h, P.d, m, o.now); if (P.fin && !calm) art.shower(g, s.x, s.y, s.w, s.h, o.now);
    const place = R.rank(players).indexOf(P); type(nth(place), s.x + u * 5, s.y + u * 12, u * 16, '#fff', 'left', .18); fitType(o.name, s.x + u * 5, s.y + u * 25, u * 10, s.w * .4, COL[P.slot], 'left', .22);
    if (P.fin) type(P.fin.toFixed(1) + ' s', s.x + s.w - u * 5, s.y + u * 12, u * 13, '#ffd23f', 'right', .2); else type(Math.floor(P.d) + ' m', s.x + s.w - u * 5, s.y + u * 12, u * 11, '#fff', 'right', .2);
    // turbo meter
    const bw = s.w * .34, bx = s.x + s.w - bw - u * 5, y1 = s.y + u * 21, full = P.meter >= 1; rr(g, bx, y1, bw, u * 6.5, u * 3.2, '#2b0814b0'); const fw = bw * (P.turbo ? P.turbo / 3 : P.meter); if (fw > u * 3) rr(g, bx, y1, fw, u * 6.5, u * 3.2, P.turbo || full ? '#ff7a1a' : '#ffd23f');
    if (full && !P.fin) { const k = calm ? 1 : 1 + Math.sin(o.now * 9) * .06; fitType(o.turbo, s.x + s.w * .73, s.y + u * 83, u * 9.5 * k, s.w * .5, '#ffd23f', 'center', .24); } else if (P.turbo) type('Turbo!', s.x + s.w * .76, s.y + u * 83, u * 13, '#ff9d1e', 'center', .24);
    // everyone's progress along the bottom
    const x0 = s.x + u * 6, tw = s.w - u * 12, ty = s.y + s.h - u * 5.2; rr(g, x0, ty - u * 1.1, tw, u * 2.2, u * 1.1, '#2b0814c0'); for (const Q of players) if (Q !== P) oval(g, x0 + tw * Q.d / LEN, ty, u * 1.9, u * 1.9, COL[Q.slot]); oval(g, x0 + tw * P.d / LEN, ty, u * 3, u * 3, '#fff'); oval(g, x0 + tw * P.d / LEN, ty, u * 2.2, u * 2.2, COL[P.slot]);
    g.restore();
    g.save(); g.beginPath(); g.rect(c.x, c.y, c.w, c.h); g.clip(); g.fillStyle = '#3d0c1c'; g.fillRect(c.x, c.y, c.w, c.h); o.drawCam(c);
    if (o.msg) { g.fillStyle = '#2b0814a6'; g.fillRect(c.x, c.y, c.w, c.h); const words = o.msg.split('|'); words.forEach((t, i) => fitType(t, c.x + c.w / 2, c.y + c.h / 2 + (i - (words.length - 1) / 2) * u * 11, u * 9, c.w * .9, COL[P.slot], 'center', .2)); }
    g.restore();
    g.strokeStyle = COL[P.slot]; g.lineWidth = P.box.h / 100 * 1.6; const b = P.box, e = b.h / 100 * .8; g.strokeRect(b.x + e, b.y + e, b.w - e * 2, b.h - e * 2);
  };
  R.poster = (W, H, now) => {
    const t = calm ? 0 : now, tall = H > W; const h = tall ? H * .3 : H, by = h * .93, u = h * (tall ? .6 : .54), mid = tall ? W * .5 : W * .775; art.scene(g, 0, 0, W, h, t * 2.2, h * .25, t, null);
    R.runner(1, mid + u * .6, by - h * .05, u * .86, t * 11 + 1, 6, 0, 0); R.runner(0, mid - u * .3, by, u, t * 12, 6, 0, 0); art.front(g, 0, 0, W, h, t * 2.2, h * .25, t); if (tall) { g.fillStyle = '#2b0814'; g.fillRect(0, h, W, H - h); }
  };
  R.lobbyArt = (slot, x, y, u, now) => R.runner(slot, x, y, u, calm ? 1 : now * 9, 3, 0, 0);
  R.thumb = c => { const old = g; g = c; try { R.runner(0, 84, 122, 120, 1.1, 5, 0, 0); } finally { g = old; } };
  return R;
}
