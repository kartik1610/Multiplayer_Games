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

  /* ---- drawings, made once ---- */
  const make = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const rr = (c, x, y, w, h, r, f) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); if (f) { c.fillStyle = f; c.fill(); } };
  const shape = (c, f, pts) => { c.fillStyle = f; c.beginPath(); pts.forEach((p, i) => p.length === 2 ? i ? c.lineTo(...p) : c.moveTo(...p) : p.length === 4 ? c.quadraticCurveTo(...p) : c.bezierCurveTo(...p)); c.closePath(); c.fill(); };
  const INK = '#2b0814', DARK = ['#c23f3a', '#d99a12', '#1488ab', '#cc5aa3'];
  function wheel(c, x, y, r) { oval(c, x, y, r, r, INK); oval(c, x, y, r * .58, r * .58, '#d8d2c8'); oval(c, x, y, r * .22, r * .22, '#6d6258'); }
  const CARS = [
    c => { // three-wheeler
      shape(c, '#1f7a4d', [[40, 128], [44, 62, 96, 58], [300, 58], [352, 74, 372, 128], [372, 158], [40, 158]]); shape(c, COL[0], [[36, 116], [376, 116], [380, 160], [36, 160]]); shape(c, DARK[0], [[36, 146], [379, 146], [380, 162], [36, 162]]);
      shape(c, '#bfe6ee', [[300, 62], [322, 8], [334, 8], [352, 80], [330, 70]]); c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.moveTo(302, 62); c.lineTo(324, 6); c.stroke();
      rr(c, 60, 74, 74, 32, 8, '#ffd23f'); c.fillStyle = INK; c.font = '700 24px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.fillText('ऑटो', 97, 98); oval(c, 366, 122, 12, 14, '#fff2b0'); wheel(c, 92, 168, 25); wheel(c, 330, 168, 25);
    },
    c => { // round old taxi
      shape(c, COL[1], [[18, 140], [20, 92, 74, 84], [120, 70, 150, 70], [262, 70], [300, 72, 322, 88], [392, 94, 396, 140], [394, 162], [20, 162]]); shape(c, DARK[1], [[18, 140], [396, 140], [394, 164], [20, 164]]);
      for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#fff' : INK; c.fillRect(56 + i * 18, 112, 18, 9); c.fillStyle = i % 2 ? INK : '#fff'; c.fillRect(56 + i * 18, 121, 18, 9); }
      shape(c, '#bfe6ee', [[268, 72], [286, 22], [298, 22], [324, 88]]); c.strokeStyle = '#8b8074'; c.lineWidth = 7; c.beginPath(); c.moveTo(268, 72); c.lineTo(288, 20); c.stroke();
      rr(c, 8, 148, 396, 11, 5, '#e9e4da'); oval(c, 384, 112, 13, 14, '#fff2b0'); oval(c, 30, 116, 8, 10, '#e3222f'); wheel(c, 88, 168, 26); wheel(c, 322, 168, 26);
    },
    c => { // painted truck
      rr(c, 14, 52, 238, 110, 8, COL[2]); shape(c, '#ff9d1e', [[250, 64], [322, 64], [348, 70, 356, 106], [392, 112], [396, 162], [250, 162]]); c.fillStyle = DARK[2]; c.fillRect(14, 142, 238, 20);
      rr(c, 26, 64, 214, 66, 6, '#fff3d6'); for (const x of [62, 204]) { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; oval(c, x + Math.cos(a) * 15, 97 + Math.sin(a) * 15, 9, 9, '#f0457a'); } oval(c, x, 97, 9, 9, '#ffd23f'); }
      c.fillStyle = '#b3152e'; c.textAlign = 'center'; c.font = '700 25px "Baloo 2",sans-serif'; c.fillText('शुभ', 133, 92); c.fillText('यात्रा', 133, 118);
      shape(c, '#bfe6ee', [[300, 66], [310, 18], [322, 18], [340, 74]]); oval(c, 384, 132, 12, 13, '#fff2b0'); for (let i = 0; i < 12; i++) oval(c, 22 + i * 20, 52, 7, 8, i % 2 ? '#ffd23f' : '#ff7a1a'); wheel(c, 80, 168, 27); wheel(c, 330, 168, 27);
    },
    c => { // little open jeep
      shape(c, COL[3], [[28, 84], [250, 84], [262, 98], [390, 98], [396, 160], [24, 160]]); shape(c, DARK[3], [[25, 142], [394, 142], [396, 162], [24, 162]]); oval(c, 22, 112, 21, 31, INK); oval(c, 22, 112, 9, 15, '#d8d2c8');
      c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(252, 86); c.lineTo(272, 18); c.stroke(); shape(c, '#bfe6ee', [[258, 84], [274, 26], [284, 26], [274, 96]]);
      for (let i = 0; i < 4; i++) rr(c, 300 + i * 17, 108, 8, 26, 4, DARK[3]); oval(c, 386, 118, 12, 13, '#fff2b0'); rr(c, 90, 100, 92, 34, 8, '#fff'); c.fillStyle = INK; c.font = '700 26px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.fillText('HORN', 136, 126); wheel(c, 92, 168, 28); wheel(c, 330, 168, 28);
    }
  ];
  let cars, shops, sky;
  function shopRow(c, w, h) { // 2400 x 420, tiles sideways; ground at the bottom edge
    const S = [['चाय', '#e8743b', '#fff3d6', 'tea'], ['किराना', '#2f8f83', '#ffe9b8', 'shelf'], ['मिठाई', '#d6336c', '#fff', 'sweets'], ['दर्ज़ी', '#4666b8', '#ffe9b8', 'cloth'], ['फल', '#3c9a4b', '#fff3d6', 'fruit']], bw = w / S.length;
    S.forEach(([name, col, light, kind], i) => {
      const x = i * bw, top = 40 + (i * 37) % 60, wall = ['#f3c98b', '#e9a5a0', '#a9cfc8', '#f0dba6', '#d5b7dd'][i];
      c.fillStyle = wall; c.fillRect(x, top, bw - 26, h - top); c.fillStyle = '#0000001c'; c.fillRect(x + bw - 66, top, 40, h - top); c.fillStyle = '#7a4a34'; c.fillRect(x - 5, top - 12, bw - 16, 14);
      for (let k = 0; k < 3; k++) { rr(c, x + 40 + k * 128, top + 26, 62, 74, 6, '#5b3b4c'); c.fillStyle = '#ffd98a'; c.fillRect(x + 46 + k * 128, top + 32, 24, 62); c.fillStyle = '#8fc4cf'; c.fillRect(x + 74 + k * 128, top + 32, 22, 62); }
      rr(c, x + 26, 222, bw - 78, 198, 4, '#4a2330'); rr(c, x + 34, 172, bw - 94, 46, 8, col); c.fillStyle = light; c.font = '700 36px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.fillText(name, x + bw / 2 - 12, 207);
      const aw = (bw - 66) / 8; for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#fff6e4' : col; c.beginPath(); c.moveTo(x + 20 + k * aw, 222); c.lineTo(x + 20 + (k + 1) * aw, 222); c.lineTo(x + 20 + (k + 1) * aw, 258); c.arc(x + 20 + (k + .5) * aw, 258, aw / 2, 0, Math.PI); c.fill(); }
      c.fillStyle = '#8a5a3a'; c.fillRect(x + 40, 346, bw - 106, 74); c.fillStyle = '#6e4329'; c.fillRect(x + 40, 346, bw - 106, 10);
      if (kind === 'tea') { rr(c, x + 80, 300, 70, 46, 10, '#c9ccd1'); c.fillStyle = '#c9ccd1'; c.fillRect(x + 146, 312, 26, 9); for (let k = 0; k < 6; k++) rr(c, x + 200 + k * 32, 322, 20, 24, 4, '#c9772f'); }
      if (kind === 'shelf') for (let r = 0; r < 2; r++) for (let k = 0; k < 9; k++) rr(c, x + 56 + k * 38, 284 + r * 34 - (k % 3) * 4, 27, 26 + (k % 3) * 4, 4, ['#e3222f', '#ffd23f', '#35c9ee', '#3c9a4b'][(k + r) % 4]);
      if (kind === 'sweets') for (let t = 0; t < 4; t++) { rr(c, x + 58 + t * 88, 334, 74, 12, 4, '#d8d2c8'); for (let k = 0; k < 6; k++) oval(c, x + 70 + t * 88 + k % 3 * 25, 326 - (k > 2 ? 18 : 0), 12, 11, ['#ff9d1e', '#fff3d6', '#8b3a1e', '#7dbb4c'][t]); }
      if (kind === 'cloth') for (let k = 0; k < 7; k++) shape(c, ['#e3222f', '#ff9d1e', '#35c9ee', '#d6336c', '#7dbb4c', '#ffd23f', '#8a5bc4'][k], [[x + 56 + k * 50, 268], [x + 98 + k * 50, 268], [x + 92 + k * 50, 340], [x + 60 + k * 50, 340]]);
      if (kind === 'fruit') for (let t = 0; t < 4; t++) for (let k = 0; k < 6; k++) oval(c, x + 70 + t * 88 + k % 3 * 25 + (k > 2 ? 12 : 0), 334 - (k > 2 ? 20 : 0), 14, 13, ['#ff9417', '#e3222f', '#ffb01f', '#7dbb4c'][t]);
      c.strokeStyle = '#5a4650'; c.lineWidth = 9; c.beginPath(); c.moveTo(x + bw - 14, h); c.lineTo(x + bw - 14, 70); c.lineTo(x + bw - 52, 62); c.stroke(); oval(c, x + bw - 56, 68, 16, 10, '#fff2b0');
    });
    for (let i = 0; i < 48; i++) { const x = i * w / 48, sag = Math.sin((i % 8) / 8 * Math.PI) * 26; shape(c, ['#ff9d1e', '#fff', '#3c9a4b', '#d6336c', '#35c9ee'][i % 5], [[x, 116 + sag], [x + 34, 116 + sag], [x + 17, 150 + sag]]); }
    // a cow resting by the kerb
    const cx = 1180, cy = h - 34; oval(c, cx, cy, 74, 34, '#fbf3e6'); oval(c, cx - 26, cy - 8, 22, 15, '#b98a63'); oval(c, cx + 30, cy + 6, 18, 12, '#b98a63'); shape(c, '#fbf3e6', [[cx + 52, cy - 8], [cx + 84, cy - 58], [cx + 108, cy - 40], [cx + 76, cy + 12]]); oval(c, cx + 104, cy - 50, 25, 17, '#fbf3e6'); oval(c, cx + 122, cy - 45, 11, 10, '#f0b3a5'); oval(c, cx + 103, cy - 55, 3.5, 4, INK); c.strokeStyle = '#8b7a68'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx + 90, cy - 64); c.quadraticCurveTo(cx + 84, cy - 86, cx + 98, cy - 90); c.stroke(); for (let i = 0; i < 7; i++) oval(c, cx + 66 + i * 5, cy - 22 + i * 4, 6, 6, i % 2 ? '#ff9d1e' : '#ffd23f');
  }
  function skyline(c, w, h) {
    for (let i = 0; i < 17; i++) { const x = i * w / 17, t = 60 + (i * 71) % 130; c.fillStyle = i % 3 ? '#e79a7c' : '#dd8a78'; c.fillRect(x, t, w / 17 + 1, h - t); c.fillStyle = '#ffd9a0'; for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) if ((i + r * 2 + k) % 3) c.fillRect(x + 14 + k * 24, t + 20 + r * 34, 11, 16); if (i % 4 === 1) { rr(c, x + 20, t - 28, 36, 28, 5, '#4d4450'); } }
    for (const x of [250, 760, 1040]) { c.strokeStyle = '#8a5a3a'; c.lineWidth = 11; c.beginPath(); c.moveTo(x, h); c.quadraticCurveTo(x + 12, h - 120, x + 4, h - 210); c.stroke(); c.strokeStyle = '#3f8f57'; c.lineWidth = 13; c.lineCap = 'round'; for (let k = 0; k < 7; k++) { const a = -Math.PI + k * Math.PI / 6; c.beginPath(); c.moveTo(x + 4, h - 210); c.quadraticCurveTo(x + 4 + Math.cos(a) * 46, h - 244 + Math.sin(a) * 26, x + 4 + Math.cos(a) * 84, h - 196 + Math.sin(a) * 40); c.stroke(); } }
  }
  function art() { if (cars) return; cars = CARS.map(f => make(420, 200, f)); shops = make(2400, 420, shopRow); sky = make(1200, 300, skyline); }
  try { Promise.all([document.fonts.load('700 30px "Baloo 2"', 'चाय किराना मिठाई दर्ज़ी फल ऑटो शुभ यात्रा'), document.fonts.load('700 30px "Baloo 2"', 'HORN')]).then(() => { cars = null; }).catch(() => {}); } catch {}

  /* ---- the runner: a person carrying a car on shoulder straps ---- */
  const limb = (x, y, pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y); for (const p of pts) g.lineTo(...p); g.stroke(); };
  R.runner = (slot, x, y, u, phase, v, turbo, cheer) => { // x,y: feet; u: height in pixels
    art(); const p = clamp(v / 5, 0, 1), bob = Math.abs(Math.sin(phase)) * .035 * p * u, skin = SKIN[slot], shirt = ['#fff3d6', '#3b5fc0', '#ffd23f', '#1f7a4d'][slot], pants = ['#3a4a7a', '#5b3b4c', '#7a3b2e', '#33404f'][slot];
    g.save(); g.translate(x, y - bob); g.rotate(.05 * p);
    if (g.globalAlpha === 1) { g.globalAlpha = .28; oval(g, 0, bob + u * .01, u * .36, u * .035, INK); g.globalAlpha = 1; }
    const hipY = -.45 * u, sh = -.80 * u, lx = .05 * p * u;
    const leg = (s, far) => { const w = Math.sin(phase + s), a = w * .85 * p + .04, bend = p * (.35 + Math.max(0, Math.cos(phase + s)) * 1.25), hx = far ? .03 * u : -.02 * u, kx = hx + Math.sin(a) * .23 * u, ky = hipY + Math.cos(a) * .23 * u, fx = kx + Math.sin(a - bend) * .21 * u, fy = ky + Math.cos(a - bend) * .21 * u;
      limb(hx, hipY, [[kx, ky], [fx, fy]], .085 * u, far ? '#241a2c' : pants); g.save(); g.translate(fx, fy); g.rotate(-(a - bend) * .7); rr(g, -.05 * u, -.022 * u, .145 * u, .055 * u, .026 * u, far ? '#b9b0a6' : '#fff'); g.fillStyle = far ? DARK[slot] : COL[slot]; g.fillRect(-.04 * u, .018 * u, .125 * u, .014 * u); g.restore(); };
    const arm = (s, far) => { const w = Math.sin(phase + s), col = far ? '#7a4a30' : skin, sx = lx + (far ? .045 : -.03) * u;
      if (turbo || cheer) { const k = Math.sin(phase * .7 + s) * .03 * u; limb(sx, sh + .03 * u, [[sx + (far ? .1 : -.1) * u, sh - .1 * u], [sx + (far ? .08 : -.07) * u + k, sh - .27 * u]], .058 * u, col); oval(g, sx + (far ? .08 : -.07) * u + k, sh - .29 * u, .036 * u, .036 * u, col); }
      else if (p < .12) { limb(sx, sh + .03 * u, [[sx + (far ? .13 : -.12) * u, sh + .12 * u], [sx + (far ? .16 : -.15) * u, sh + .25 * u]], .058 * u, col); } // standing: holding the car up by its sides
      else { const a = w * .95, ex = sx + Math.sin(a) * .15 * u, ey = sh + .03 * u + Math.cos(a) * .15 * u; limb(sx, sh + .03 * u, [[ex, ey], [ex + Math.sin(a + 1.5) * .14 * u, ey + Math.cos(a + 1.5) * .14 * u]], .058 * u, col); oval(g, ex + Math.sin(a + 1.5) * .15 * u, ey + Math.cos(a + 1.5) * .15 * u, .036 * u, .036 * u, col); } };
    leg(Math.PI, true); leg(0, false); arm(0, true);
    limb(0, hipY - .05 * u, [[lx, sh + .06 * u]], .2 * u, shirt);
    const hx = lx + .035 * u, hy = sh - .125 * u; limb(lx, sh, [[hx, hy + .05 * u]], .07 * u, skin);
    if (slot === 1) oval(g, hx - .1 * u, hy + .02 * u, .05 * u, .06 * u, HAIR); // bun
    oval(g, hx - .02 * u, hy - .02 * u, .108 * u, .112 * u, HAIR); oval(g, hx + .02 * u, hy + .012 * u, .09 * u, .095 * u, skin);
    if (slot === 0) { limb(hx - .1 * u, hy - .035 * u, [[hx + .1 * u, hy - .045 * u]], .035 * u, COL[0]); limb(hx - .1 * u, hy - .03 * u, [[hx - (.17 + .03 * p) * u, hy + Math.sin(phase) * .02 * u]], .022 * u, COL[0]); }
    if (slot === 2) { g.fillStyle = COL[2]; g.beginPath(); g.arc(hx, hy - .03 * u, .108 * u, Math.PI, 0); g.fill(); rr(g, hx + .04 * u, hy - .05 * u, .13 * u, .026 * u, .012 * u, DARK[2]); }
    if (slot === 3) for (let i = 0; i < 6; i++) oval(g, hx - .1 * u + i * .034 * u, hy - .1 * u + Math.abs(i - 2.4) * .012 * u, .034 * u, .034 * u, HAIR);
    oval(g, hx + .066 * u, hy + .002 * u, .012 * u, .016 * u, INK); g.strokeStyle = INK; g.lineWidth = .012 * u; g.beginPath(); g.arc(hx + .058 * u, hy + .035 * u, .028 * u, .1, turbo || cheer ? 2.6 : 1.7); g.stroke();
    const cw = .92 * u, ch = cw * 200 / 420, cy = -.60 * u, swingCar = Math.sin(phase * 2) * .02 * p;
    g.save(); g.translate(0, cy + ch * .5); g.rotate(swingCar); limb(lx - .05 * u, sh + .012 * u - cy - ch * .5, [[-.2 * u, -ch * .16]], .03 * u, '#7a3b1e'); limb(lx + .05 * u, sh + .012 * u - cy - ch * .5, [[.17 * u, -ch * .16]], .03 * u, '#7a3b1e'); g.drawImage(cars[slot], -cw / 2, -ch / 2, cw, ch); g.restore();
    arm(Math.PI, false); g.restore();
  };

  /* ---- the street ---- */
  function street(x, y, w, h, d, finishAt) {
    art(); const m = h * .25, road = y + h * .74; const k = g.createLinearGradient(0, y, 0, road); k.addColorStop(0, '#5cb9d8'); k.addColorStop(1, '#ffd9a0'); g.fillStyle = k; g.fillRect(x, y, w, h); oval(g, x + w * .8, y + h * .2, h * .09, h * .09, '#fff2b0');
    const tile = (img, base, hh, speed) => { const ww = hh * img.width / img.height; let o = -((d * m * speed) % ww); if (o > 0) o -= ww; for (; o < w; o += ww) g.drawImage(img, Math.floor(x + o), base - hh, Math.ceil(ww) + 1, hh); };
    tile(sky, road - h * .03, h * .5, .22); tile(shops, road, h * .58, 1);
    g.fillStyle = '#c9b59b'; g.fillRect(x, road, w, h * .035); const s = h * .12, off = (d * m) % (s * 2); for (let i = -2; i * s < w + s * 2; i++) { g.fillStyle = i & 1 ? '#ffd23f' : INK; g.fillRect(x + i * s - off, road + h * .035, s, h * .025); }
    g.fillStyle = '#5a4f58'; g.fillRect(x, road + h * .06, w, h); g.fillStyle = '#f3e6cf'; const dash = h * .5, od = (d * m) % dash; for (let o = -od; o < w; o += dash) g.fillRect(x + o, y + h * .955, dash * .45, h * .014);
    if (finishAt != null) { const fx = x + w * .36 + (finishAt - d) * m; if (fx > x - h * .5 && fx < x + w + h * .5) { // marigold gate
      const gw = h * .62, t = y + h * .16; for (const px of [fx - gw * .5, fx + gw * .5]) { g.fillStyle = '#7a3b1e'; g.fillRect(px - h * .012, t, h * .024, road + h * .16 - t); for (let i = 0; i < 17; i++) oval(g, px + Math.sin(i * 1.7) * h * .014, t + i * h * .044, h * .026, h * .026, i % 2 ? '#ff9d1e' : '#ffd23f'); }
      rr(g, fx - gw * .56, t - h * .05, gw * 1.12, h * .13, h * .02, '#b3152e'); type('FINISH', fx, t + h * .018, h * .085, '#ffd23f'); for (let i = 0; i <= 14; i++) oval(g, fx - gw * .5 + i * gw / 14, t + h * .1 + Math.sin(i / 14 * Math.PI) * h * .06, h * .022, h * .022, i % 2 ? '#ff9d1e' : '#ffd23f');
      for (let r = 0; r < 6; r++) for (let q = 0; q < 2; q++) { g.fillStyle = (r + q) % 2 ? '#fff' : INK; g.fillRect(fx + q * h * .04 - h * .04, road + h * .06 + r * h * .034, h * .04, h * .034); } } }
    return { m, road };
  }
  const nth = i => ['1st', '2nd', '3rd', '4th'][i];
  R.panes = b => b.w / b.h > 1.25 ? { scene: { x: b.x, y: b.y, w: b.w * .7, h: b.h }, cam: { x: b.x + b.w * .7, y: b.y, w: b.w * .3, h: b.h } } : { scene: { x: b.x, y: b.y + b.h * .36, w: b.w, h: b.h * .64 }, cam: { x: b.x, y: b.y, w: b.w, h: b.h * .36 } };
  R.cell = (P, players, o) => { // o: { name, msg, now, drawCam, going }
    const { scene: s, cam: c } = R.panes(P.box), u = s.h / 100, by = s.y + s.h * .9;
    g.save(); g.beginPath(); g.rect(s.x, s.y, s.w, s.h); g.clip();
    if (P.turbo && !calm) g.translate(Math.sin(o.now * 60) * u * .5, 0);
    const { m } = street(s.x, s.y, s.w, s.h, P.d, LEN), me = s.x + s.w * .36, tall = s.h * .56;
    for (const Q of players) if (Q !== P && !Q.gone) { const x = me + (Q.d - P.d) * m * .55; if (x > s.x - tall && x < s.x + s.w + tall) R.runner(Q.slot, x, by - s.h * .075, tall * .84, Q.phase, Q.v, Q.turbo, Q.fin); }
    if (P.turbo && !calm) { g.strokeStyle = '#ffffffb0'; g.lineWidth = u; for (let i = 0; i < 9; i++) { const yy = s.y + s.h * (.14 + i * .085), xx = s.x + s.w - ((o.now * 3.2 + i * .37) % 1.3) * s.w; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + s.w * .22, yy); g.stroke(); } }
    for (const q of P.puffs) { g.globalAlpha = clamp(1 - q.t / .7, 0, .85); oval(g, me + q.x * tall, by + q.y * tall, q.r * tall, q.r * tall, q.c); } g.globalAlpha = 1;
    R.runner(P.slot, me, by, tall, P.phase, P.v, P.turbo, P.fin);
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
    const t = calm ? 0 : now, tall = H > W; const h = tall ? H * .3 : H, by = h * .93, u = h * (tall ? .6 : .54), mid = tall ? W * .5 : W * .775; street(0, 0, W, h, t * 2.2, null);
    R.runner(1, mid + u * .6, by - h * .05, u * .86, t * 11 + 1, 6, 0, 0); R.runner(0, mid - u * .3, by, u, t * 12, 6, 0, 0); if (tall) { g.fillStyle = '#2b0814'; g.fillRect(0, h, W, H - h); }
  };
  R.lobbyArt = (slot, x, y, u, now) => R.runner(slot, x, y, u, calm ? 1 : now * 9, 3, 0, 0);
  R.thumb = c => { const old = g; g = c; try { R.runner(0, 84, 122, 120, 1.1, 5, 0, 0); } finally { g = old; } };
  return R;
}
