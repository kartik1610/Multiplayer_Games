/* Hole in the Wall: walls slide at you with a pose cut out of them. Copy the pose and you go through.
   Your body moves a painted player of fixed size, so tall, short, near and far people are all judged the same way. */
function holeInWall(kit) { // kit: { g, type, fitType, oval, mix, clamp, COL, calm, paint (streetArt) }
  const { type, fitType, oval, mix, clamp, COL, calm, paint: A } = kit; let { g } = kit; const TAU = Math.PI * 2, RAD = Math.PI / 180, W = { COUNTS: [5, 10, 15, 20], PASS: .62 };

  /* ---- the body: everything is measured in player heights, y runs down, the floor is 0 ---- */
  const LEN = { torso: .3, sh: .105, hip: .06, up: .155, fore: .155, thigh: .19, shin: .18, foot: .06, head: .158 };
  // A pose is 17 numbers: upper arm, forearm, thigh and shin for screen left, the same for screen right, then the lean. Each limb is a direction, 1 long when it's side-on.
  const v = (deg, side) => [side * Math.sin(deg * RAD), Math.cos(deg * RAD)];
  const make = ({ l, r, legs = [6, 4, 6, 4], lean = 0 }) => [...v(l[0], -1), ...v(l[1], -1), ...v(legs[0], -1), ...v(legs[1], -1), ...v(r[0], 1), ...v(r[1], 1), ...v(legs[2], 1), ...v(legs[3], 1), lean * RAD];
  const IDLE = make({ l: [10, 6], r: [10, 6] });
  // Angles: 0 hangs down, 90 points out to the side, 180 points up, past 180 or below 0 comes back across the body.
  const POSES = [
    { name: 'Hands up', level: 1, l: [168, 176], r: [168, 176] },
    { name: 'Cactus', level: 1, l: [92, 178], r: [92, 178] },
    { name: 'Boss', level: 1, l: [56, -52], r: [56, -52] },
    { name: 'Big T', level: 1, l: [90, 90], r: [90, 90], wide: 1 },
    { name: 'Scarecrow', level: 1, l: [90, 2], r: [90, 2] },
    { name: 'Filmy hero', level: 2, l: [150, 156], r: [56, -52] },
    { name: 'Robot', level: 2, l: [92, 178], r: [90, 2] },
    { name: 'Oh no!', level: 2, l: [128, 236], r: [128, 236] },
    { name: 'Traffic police', level: 2, l: [174, 178], r: [90, 90], wide: 1 },
    { name: 'Namaste', level: 2, l: [24, -118], r: [24, -118] },
    { name: 'Penguin', level: 1, l: [42, 42], r: [42, 42] },
    { name: 'Salute', level: 2, l: [8, 4], r: [94, 234] },
    { name: 'Big X', level: 2, l: [135, 135], r: [135, 135], legs: [27, 25, 27, 25], wide: 1 },
    { name: 'Aeroplane', level: 2, l: [104, 104], r: [76, 76], lean: 14, wide: 1 },
    { name: 'Palm tree', level: 2, l: [172, 178], r: [172, 178], lean: 20 },
    { name: 'Yoga tree', level: 3, l: [160, 194], r: [160, 194], legs: [62, -58, 3, 2] },
    { name: 'Dab', level: 2, l: [118, 118], r: [100, 236], wide: 1 },
    { name: 'Pehelwan', level: 3, l: [92, 178], r: [92, 178], legs: [54, -14, 54, -14] },
    { name: 'Kick', level: 3, l: [90, 178], r: [56, -52], legs: [3, 2, 44, 40], wide: 1 },
    { name: 'Teapot', level: 3, l: [56, -52], r: [104, 138], lean: 10, wide: 1 },
    { name: 'Zigzag', level: 2, l: [130, 40], r: [40, 130] },
    { name: 'Secret agent', level: 2, l: [94, 234], r: [172, 178] },
    { name: 'Bhangra', level: 3, l: [125, 178], r: [125, 178], legs: [54, -48, 3, 2] },
    { name: 'Classical dancer', level: 3, l: [90, 270], r: [90, 270], legs: [54, -14, 54, -14] },
    { name: 'Robot squat', level: 3, l: [92, 178], r: [90, 2], legs: [54, -14, 54, -14] },
    { name: 'Sumo salute', level: 3, l: [94, 234], r: [56, -52], legs: [54, -14, 54, -14] },
    { name: 'Crane', level: 3, l: [135, 45], r: [135, 45], legs: [54, -48, 3, 2] },
    { name: 'Half moon', level: 3, l: [160, 196], r: [56, -52], lean: 22 },
    { name: 'Tilted boss', level: 3, l: [56, -52], r: [56, -52], legs: [26, 24, 26, 24], lean: 20 },
    { name: 'Ballet', level: 3, l: [160, 204], r: [56, -52], legs: [62, -58, 3, 2] },
    { name: 'Fast bowler', level: 3, l: [176, 178], r: [72, 72], legs: [34, 32, 10, 8], lean: -12, wide: 1 },
    { name: 'Flamingo', level: 3, l: [90, 90], r: [90, 90], legs: [62, -58, 3, 2], wide: 1 },
    { name: 'Archer', level: 3, l: [92, 92], r: [96, 268], legs: [27, 25, 27, 25], wide: 1 },
    { name: 'Surfer', level: 3, l: [104, 84], r: [76, 96], legs: [50, -10, 50, -10], lean: 12, wide: 1 },
    { name: 'Goalkeeper', level: 3, l: [152, 152], r: [112, 112], legs: [50, -10, 50, -10], wide: 1 },
    { name: 'Dragon', level: 3, l: [125, 60], r: [60, 125], legs: [54, -48, 3, 2], wide: 1 }
  ];
  const flipped = p => ({ ...p, l: p.r, r: p.l, legs: p.legs && [p.legs[2], p.legs[3], p.legs[0], p.legs[1]], lean: -(p.lean || 0) });
  const goal = o => o.goal ??= make(o.flip ? flipped(POSES[o.pose]) : POSES[o.pose]);
  const joints = p => { // where every joint ends up, feet on the floor
    const side = (i, s) => ({ s, up: [p[i], p[i + 1]], fo: [p[i + 2], p[i + 3]], th: [p[i + 4], p[i + 5]], sh: [p[i + 6], p[i + 7]] }), sides = [side(0, -1), side(8, 1)], lean = p[16], c = Math.cos(lean), n = Math.sin(lean);
    const hy = -(Math.max(...sides.map(q => q.th[1] * LEN.thigh + q.sh[1] * LEN.shin)) + LEN.foot), sx = n * LEN.torso, sy = hy - c * LEN.torso, J = { hip: [0, hy], neck: [sx, sy], head: [sx + n * LEN.head, sy - c * LEN.head], lean };
    J.side = sides.map(q => { const S = [sx + q.s * LEN.sh * c, sy + q.s * LEN.sh * n + .012], E = [S[0] + q.up[0] * LEN.up, S[1] + q.up[1] * LEN.up], F = [E[0] + q.fo[0] * LEN.fore, E[1] + q.fo[1] * LEN.fore], H = [q.s * LEN.hip, hy], K = [H[0] + q.th[0] * LEN.thigh, H[1] + q.th[1] * LEN.thigh], N = [K[0] + q.sh[0] * LEN.shin, K[1] + q.sh[1] * LEN.shin]; return { S, E, F, H, K, N }; });
    return J;
  };
  // How well a body fits a hole, 0 to 1. One badly wrong limb costs more than small errors everywhere.
  const near = (a, b, ok, bad) => clamp(1 - (Math.hypot(a[0] - b[0], a[1] - b[1]) - ok) / (bad - ok), 0, 1);
  const rest = joints(IDLE);
  W.match = (p, o) => {
    const t = goal(o), a = joints(p), b = joints(t), rel = (q, J) => [q[0] - J.hip[0], q[1] - J.hip[1]], parts = [];
    a.side.forEach((s, i) => { const e = b.side[i], z = rest.side[i], part = (k, ok, bad) => { // just standing there never counts as part of a pose
      const still = Math.hypot(rel(z[k], rest)[0] - rel(e[k], b)[0], rel(z[k], rest)[1] - rel(e[k], b)[1]); if (still > .05) { bad = Math.min(bad, still * .95); ok = Math.min(ok, bad * .55); } return near(rel(s[k], a), rel(e[k], b), ok, bad); };
      parts.push(part('E', .045, .135) * .4 + part('F', .062, .195) * .6); });
    if (POSES[o.pose].legs) { const f = [0, 1].map(i => near(rel(a.side[i].K, a), rel(b.side[i].K, b), .05, .15) * .5 + near(rel(a.side[i].N, a), rel(b.side[i].N, b), .06, .19) * .5); parts.push(Math.min(f[0], f[1]) * .7 + Math.max(f[0], f[1]) * .3); }
    if (POSES[o.pose].lean) parts.push(clamp(1 - (Math.abs(p[16] - t[16]) - .1) / .22, 0, 1));
    return parts.reduce((s, q) => s + q, 0) / parts.length * .55 + Math.min(...parts) * .45;
  };

  /* ---- a game: ten walls, the same for everyone ---- */
  W.reset = P => Object.assign(P, { pose: [...IDLE], fit: 0, best: 0, legsSeen: false, res: null, mood: 0, grabbed: [], bitsW: [] });
  W.plan = (tight, count = 10) => { // tight: three or more people share a camera, so skip poses that need elbow room
    const mixUp = l => { for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; } return l; }, left = [1, 2, 3].map(n => mixUp(POSES.map((p, i) => i).filter(i => POSES[i].level === n && !(tight && POSES[i].wide))));
    // two warm-ups, then trickier arms, then legs and leaning for the second half
    let t = .6; return Array.from({ length: count }, (_, id) => { const want = id < 2 ? 0 : id < Math.ceil(count * .45) ? 1 : 2, pose = [want, 1, 2, 0].map(k => left[k]).find(l => l.length).pop();
      const a = W.pace(id), o = { id, pose, flip: Math.random() < .5 ? 1 : 0, a, t: t + a, look: id % 4 }; t = o.t + mix(1.3, 1.7, .9 ** id); return o; });
  };
  W.pace = id => 2.3 + 2.9 * .88 ** id; // seconds each wall takes to arrive: always quicker than the last, never too quick to react to
  W.clean = l => (Array.isArray(l) ? l : []).slice(0, 20).filter(o => o && POSES[o.pose] && [o.id, o.t, o.a].every(Number.isFinite)).map(o => ({ id: Math.round(o.id), pose: o.pose, flip: o.flip ? 1 : 0, a: clamp(o.a, 2, 12), t: clamp(o.t, 0, 300), look: (Math.round(o.look) || 0) & 3 })).sort((a, b) => a.t - b.t);
  W.end = l => l.length ? l[l.length - 1].t + 2.2 : 0;
  W.current = (l, t) => l.find(o => t < o.t + 1.1) || null; // the wall that's coming, or just went by
  W.legs = o => !!(o && POSES[o.pose].legs);
  W.tidy = p => Array.isArray(p) && p.length === 17 && p.every(Number.isFinite) ? p.map(q => clamp(q, -1.2, 1.2)) : null;
  W.pack = P => P.pose.map(q => Math.round(q * 100) / 100);

  /* ---- reading the body ---- */
  W.sense = (P, q, size, now, wall) => { // q: joints from the camera, not mirrored; the player sees a mirror
    const seen = i => q[i] && q[i].v > .2, dir = (a, b, len) => { const x = -(q[b].x - q[a].x) / size, y = (q[b].y - q[a].y) / size, d = Math.hypot(x, y) || 1, k = Math.min(1, d / (len * .84)); return [x / d * k, y / d * k]; };
    const to = [...P.pose], cross = q[1].x < q[2].x, L = cross ? { s: 2, e: 14, w: 4, h: 8, k: 10, n: 12 } : { s: 1, e: 13, w: 3, h: 7, k: 9, n: 11 }, R = cross ? { s: 1, e: 13, w: 3, h: 7, k: 9, n: 11 } : { s: 2, e: 14, w: 4, h: 8, k: 10, n: 12 }, set = (i, d) => { to[i] = d[0]; to[i + 1] = d[1]; };
    const want = wall ? goal(wall) : IDLE, legs = seen(L.k) && seen(R.k) && seen(L.h) && seen(R.h); P.legsSeen = legs;
    [L, R].forEach((j, n) => { const i = n * 8;
      if (seen(j.e)) { set(i, dir(j.s, j.e, .56)); if (seen(j.w)) set(i + 2, dir(j.e, j.w, .5)); }
      if (legs) { set(i + 4, dir(j.h, j.k, .8)); set(i + 6, seen(j.n) ? dir(j.k, j.n, .78) : [want[i + 6], want[i + 7]]); } else for (let k = 4; k < 8; k++) to[i + k] = want[i + k];
    });
    if (seen(L.h) && seen(R.h)) to[16] = clamp(Math.atan2(-((q[1].x + q[2].x) - (q[7].x + q[8].x)), (q[7].y + q[8].y) - (q[1].y + q[2].y)), -.7, .7);
    const dt = clamp(now - (P.sensed ?? now), 0, .5), k = P.sensed == null || dt > .4 ? 1 : 1 - Math.exp(-dt * 11); P.sensed = now; P.pose = P.pose.map((p, i) => mix(p, to[i], k));
  };
  W.follow = (P, wall, dt) => { const w = wall ? goal(wall) : IDLE, k = 1 - Math.exp(-dt * 7); for (const i of [4, 5, 6, 7, 12, 13, 14, 15, 16]) P.pose[i] = mix(P.pose[i], w[i], k); }; // by touch only the arms are yours
  /* Runs one player on this phone. The best fit in the last 1.2 seconds counts, so a late TV picture or a slow camera costs nothing. Returns a result when a wall lands. */
  W.step = (P, dt, t, list) => {
    const o = W.current(list, t); if (!o || P.res?.id === o.id) { P.fit = mix(P.fit, 0, Math.min(1, dt * 6)); return null; }
    if (P.wall !== o.id) { P.wall = o.id; P.best = 0; }
    P.fit = mix(P.fit, W.match(P.pose, o), 1 - Math.exp(-dt * 9)); if (t > o.t - 1.2) P.best = Math.max(P.best, P.fit);
    if (t < o.t) return null; return W.judge(P, o.id, P.best, t);
  };
  W.judge = (P, id, m, t) => { const ok = m >= W.PASS; P.combo = ok ? P.combo + 1 : 0; P.top = Math.max(P.top, P.combo); if (ok) P.cut++; const pts = ok ? 50 + Math.round((m - W.PASS) / (1 - W.PASS) * 10) * 5 + 10 * Math.min(P.combo - 1, 5) : 0; P.score += pts; P.res = { id, m, ok, pts, at: t }; return P.res; };

  /* ---- by touch: drag a hand and the elbow follows ---- */
  const spot = (P, x, y) => [(x - P.geo.x) / P.geo.u, (y - P.geo.y) / P.geo.u];
  W.grab = (P, x, y) => { if (!P.geo) return null; const q = spot(P, x, y), d = joints(P.pose).side.map((s, i) => P.grabbed[i] ? 9 : Math.hypot(s.F[0] - q[0], s.F[1] - q[1])), i = d[0] < d[1] ? 0 : 1; if (d[i] > .5) return null; P.grabbed[i] = true; return i; };
  W.drop = (P, i) => { P.grabbed[i] = false; };
  W.drag = (P, i, x, y, wall) => {
    const q = spot(P, x, y), S = joints(P.pose).side[i].S; let dx = q[0] - S[0], dy = q[1] - S[1]; const a = LEN.up, b = LEN.fore, d = clamp(Math.hypot(dx, dy), .05, a + b - .001), h = Math.atan2(dy, dx), k = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), T = goal(wall || { pose: 0 });
    const fit = [h + k, h - k].map(r => { const e = [Math.cos(r), Math.sin(r)], f = [(Math.cos(h) * d - e[0] * a) / b, (Math.sin(h) * d - e[1] * a) / b]; return { e, f, c: Math.hypot(e[0] - T[i * 8], e[1] - T[i * 8 + 1]) }; }).sort((p, r) => p.c - r.c)[0]; [...fit.e, ...fit.f].forEach((n, j) => { P.pose[i * 8 + j] = n; });
  };

  /* ---- the painting ---- */
  const T = A.tools, { sheet, form, grad, glow, box, disc, trace, word, petal, grain, lite, dark, tint, between, rnd, SKIN, TOP, LEGS, HAIR } = T, U = 520, BU = 600, EYE = .62, WW = 1.34, WH = 1.2, WU = 560, pics = {};
  const once = (k, f) => pics[k] ??= f(); // painted the first time it's needed
  try { document.fonts.load('700 40px "Baloo 2"', 'शुभ लाभ मेला 1234').then(() => { for (const k in pics) delete pics[k]; }).catch(() => {}); } catch {}
  function mela(c, w, h) { // a fair at dusk with a stage; the vanishing point is in the middle, on the horizon
    const cx = w / 2, fl = 1.35 * BU, hz = fl - EYE * BU; c.fillStyle = grad(c, 0, 0, 0, hz + 40, '#141f4d', '#3a2d6c', '#94456f', '#f2905a'); c.fillRect(0, 0, w, hz + 60); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,240,214,${between(.2, .8)})`; c.beginPath(); c.arc(rnd() * w, rnd() * hz * .6, between(.8, 2.4), 0, TAU); c.fill(); }
    c.globalCompositeOperation = 'lighter'; glow(c, cx, hz, 520, '#ff8a4a', .5); c.globalCompositeOperation = 'source-over'; for (let i = 0; i < 9; i++) { const x = rnd() * w, y = hz * between(.35, .8); for (let k = 0; k < 7; k++) { c.fillStyle = 'rgba(255,176,140,.09)'; c.beginPath(); c.ellipse(x + between(-120, 120), y + between(-9, 9), between(50, 130), between(5, 13), 0, 0, TAU); c.fill(); } }
    // tents
    for (const [x, s, a, b] of [[1130, 1.1, '#d8364f', '#ffe9c4'], [1400, .9, '#2b8f8f', '#fff0d0'], [1620, 1.05, '#e59a2f', '#fff0d0'], [90, 1.05, '#7a55b8', '#ffe9c4'], [700, .62, '#e59a2f', '#fff0d0']]) {
      const tw = 130 * s, th = 210 * s, y = hz + 24; for (let k = 0; k < 6; k++) { const q0 = -1 + k / 3, q1 = -1 + (k + 1) / 3; form(c, [[x + q0 * tw * .92, y], [x + q0 * tw, y - th * .46], [x + q1 * tw, y - th * .46], [x + q1 * tw * .92, y]], k % 2 ? a : b, { d: 9, line: 2, y0: y - th * .6, y1: y + 40 }); form(c, [[x + q0 * tw * 1.12, y - th * .44], [x + q0 * tw * .3, y - th * .74, x, y - th], [x + q1 * tw * .3, y - th * .74, x + q1 * tw * 1.12, y - th * .44]], k % 2 ? b : a, { d: 9, line: 2 }); }
      form(c, [[x - 26 * s, y], [x - 24 * s, y - 60 * s, x, y - 74 * s], [x + 24 * s, y - 60 * s, x + 26 * s, y]], '#ffbd55', { d: 6, rim: 0 }); c.globalCompositeOperation = 'lighter'; glow(c, x, y - 20 * s, 100 * s, '#ff9d3a', .55); c.globalCompositeOperation = 'source-over'; form(c, [[x, y - th - 30 * s], [x + 34 * s, y - th - 20 * s], [x, y - th - 9 * s]], a, { d: 4, line: 2 }); c.strokeStyle = '#3a1c3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y - th - 32 * s); c.lineTo(x, y - th + 4); c.stroke();
    }
    // the crowd behind the rail
    c.fillStyle = grad(c, 0, hz + 6, 0, hz + 70, '#5a2c50', '#2f1636'); c.fillRect(0, hz + 14, w, 60); for (let r = 0; r < 3; r++) for (let i = 0; i < 74; i++) { const x = i * w / 74 + between(-8, 8), y = hz + 16 + r * 11 + between(-5, 5), q = between(8, 11), col = r === 2 ? '#35183b' : r ? '#4a2348' : '#673356'; c.fillStyle = col; c.beginPath(); c.arc(x, y, q, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x, y + 20, q * 1.8, 14, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,190,120,.4)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, q - 1, -1.3, .5); c.stroke(); if (rnd() < .22) { c.strokeStyle = col; c.lineWidth = 6; c.beginPath(); c.moveTo(x - 9, y + 14); c.lineTo(x - 13, y - 17); c.moveTo(x + 9, y + 14); c.lineTo(x + 13, y - 17); c.stroke(); } }
    // stage floor, in the same perspective the wall uses
    const at = (x, s) => [cx + x * BU * s, hz + EYE * BU * s], s0 = .17, s1 = 1.62, quad = (a, b, p, q, col) => { trace(c, [at(a, p), at(b, p), at(b, q), at(a, q)]); c.fillStyle = col; c.fill(); }; const wood = ['#a45e3e', '#9a5539', '#b06a45', '#a86241'];
    for (let i = -34; i < 34; i++) quad(i * .16, (i + 1) * .16, s0, s1, wood[(i + 40) % 4]); c.strokeStyle = 'rgba(50,16,44,.42)'; for (let i = -34; i <= 34; i++) { const [a, b] = at(i * .16, s0), [p, q] = at(i * .16, s1); c.lineWidth = 2; c.beginPath(); c.moveTo(a, b); c.lineTo(p, q); c.stroke(); }
    for (let i = -34; i < 34; i++) for (let k = 0; k < 3; k++) { const s = between(.25, 1.5), a = at(i * .16, s), b = at((i + 1) * .16, s); c.lineWidth = 2 * s; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }
    quad(-.74, .74, s0, s1, '#f0b63c'); quad(-.71, .71, s0, s1, '#9c1d3c'); quad(-.6, .6, s0, s1, '#c42a4c'); for (let i = 0; i < 15; i++) { const s = s0 * Math.pow(s1 / s0, i / 14); for (const x of [-.655, .655]) { const [a, b] = at(x, s); petal(c, a, b, 15 * s, i % 2 ? '#f2bd2e' : '#f6e7c8'); } } for (const x of [-.5, .5]) { quad(x - .022, x + .022, s0, s1, '#5c1830'); quad(x - .01, x + .012, s0, s1, '#f7d98a'); }
    form(c, box(-10, at(0, s0)[1] - 12, w + 20, 16), '#e0a13a', { d: 5, line: 2 }); for (let i = 0; i < 43; i++) { const x = i * 40; c.globalCompositeOperation = 'lighter'; glow(c, x, at(0, s0)[1] - 8, 26, '#ffbf4d', .7); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(x, at(0, s0)[1] - 8, 4, 0, TAU); c.fill(); }
    c.globalCompositeOperation = 'lighter'; c.save(); c.translate(cx, fl); c.scale(1, .24); glow(c, 0, 0, 520, '#ffcf86', .55); c.restore(); c.globalCompositeOperation = 'source-over';
    // strings of bulbs overhead
    for (const [x0, y0, x1, y1, dip] of [[-20, 40, 620, 10, 150], [480, -10, 1200, -10, 130], [1060, 10, 1700, 40, 150], [-20, 190, 460, 60, 110], [1220, 60, 1700, 190, 110]]) { const p = q => [mix(x0, x1, q), mix(y0, y1, q) + Math.sin(q * Math.PI) * dip]; c.strokeStyle = 'rgba(30,10,40,.8)'; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i <= 20; i++) c.lineTo(...p(i / 20)); c.stroke(); for (let i = 1; i < 17; i++) { const [x, y] = p(i / 17), col = ['#ffc65a', '#ff7f8f', '#7fe0ff', '#b6f08a'][i % 4]; c.globalCompositeOperation = 'lighter'; glow(c, x, y + 7, 26, col, .75); c.globalCompositeOperation = 'source-over'; c.fillStyle = lite(col, .6); c.beginPath(); c.arc(x, y + 7, 5, 0, TAU); c.fill(); } }
    c.fillStyle = grad(c, 0, 0, w, 0, 'rgba(24,8,44,.5)', 'rgba(24,8,44,0)', 'rgba(24,8,44,0)', 'rgba(24,8,44,.5)'); c.fillRect(0, 0, w, h);
  }
  const ferris = c => { c.translate(230, 230); for (const r of [200, 186]) { c.strokeStyle = '#e9b85a'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); } for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = Math.cos(a), y = Math.sin(a); c.strokeStyle = '#c98a4a'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(x * 192, y * 192); c.stroke(); form(c, disc(x * 200, y * 200, 21), ['#e8405a', '#ffd23f', '#35a8c0', '#7fae52'][i % 4], { d: 6, line: 2.4 }); for (let k = 1; k < 7; k++) { c.fillStyle = k % 2 ? '#fff3c4' : '#ff9fb0'; c.beginPath(); c.arc(x * k * 28, y * k * 28, 3.6, 0, TAU); c.fill(); } } form(c, disc(0, 0, 24), '#d8364f', { d: 7 }); petal(c, 0, 0, 13, '#ffd23f'); };

  /* the four players from the front, in the same clothes they race in */
  function front(s) {
    const sk = SKIN[s], P = { body: null, head: null };
    P.body = sheet(180, 236, c => { form(c, [[44, 178], [136, 178], [142, 214], [122, 230, 92, 210], [58, 230, 38, 214]], LEGS[s], { d: 10 }); form(c, T.capsule(90, 14, 44, 17, 20), dark(sk, .14), { d: 6 }); form(c, [[30, 50], [40, 28, 70, 28], [90, 46, 110, 28], [140, 28, 150, 50], [150, 92, 134, 130], [128, 164, 138, 196], [90, 206, 42, 196], [52, 164, 46, 130], [30, 92, 30, 50]], TOP[s], { d: 15 }); form(c, [[66, 28], [90, 50, 114, 28], [106, 24], [90, 38, 74, 24]], COL[s], { d: 4, line: 2 }); c.strokeStyle = 'rgba(50,18,60,.2)'; c.lineWidth = 5; for (const q of [[56, 168, 84, 186, 120, 170], [58, 138, 74, 148, 92, 142]]) { c.beginPath(); c.moveTo(q[0], q[1]); c.quadraticCurveTo(q[2], q[3], q[4], q[5]); c.stroke(); } word(c, String(s + 1), 90, 104, 52, s === 1 || s === 3 ? '#fff6e2' : dark(COL[s], .35)); });
    P.head = [0, 1, 2].map(m => sheet(230, 250, c => { c.translate(115, 132);
      if (s === 1) form(c, [[34, -50], [92, -70, 98, -8], [98, 40, 70, 72], [72, 20, 52, -8]], HAIR, { d: 9 }); if (s === 3) for (let i = 0; i < 15; i++) { const a = -Math.PI * 1.1 + i * .247; form(c, disc(Math.cos(a) * 64, Math.sin(a) * 60 - 8, 21), HAIR, { d: 6, line: 1.5 }); } else form(c, [[-62, 14], [-76, -76, 0, -78], [76, -76, 62, 14], [0, 40, -62, 14]], HAIR, { d: 10 });
      for (const q of [-1, 1]) { form(c, disc(q * 58, 6, 11, 15), sk, { d: 4 }); if (s === 1) form(c, disc(q * 60, 26, 5, 7), '#f2bd2e', { d: 3, line: 1.6 }); }
      form(c, [[-54, -6], [-54, -56, 0, -56], [54, -56, 54, -6], [54, 40, 24, 62], [0, 72, -24, 62], [-54, 40, -54, -6]], sk, { d: 13, rim: .2, shade: .2, y0: -90, y1: 120 }); for (const q of [-1, 1]) glow(c, q * 34, 24, 22, '#e2574c', .32);
      if (s === 3) for (const x of [-42, -21, 0, 21, 42]) form(c, disc(x, -52 + Math.abs(x) * .2, 17), HAIR, { d: 6, line: 1.5 }); else form(c, s === 1 ? [[-58, 0], [-60, -68, 0, -70], [60, -68, 58, 0], [44, -34, 4, -50], [-40, -36, -58, 0]] : [[-58, -6], [-66, -76, 0, -76], [66, -76, 58, -6], [48, -34, 24, -40], [-10, -30, -40, -38], [-52, -26, -58, -6]], HAIR, { d: 8 });
      for (const q of [-1, 1]) { if (m === 2) { c.strokeStyle = '#2a1420'; c.lineWidth = 6; c.beginPath(); c.moveTo(q * 32, -10); c.lineTo(q * 14, 0); c.lineTo(q * 32, 9); c.stroke(); } else { form(c, disc(q * 23, 0, 13, 15), '#fffaf0', { d: 3, line: 2.4, rim: 0 }); c.fillStyle = '#2a1420'; c.beginPath(); c.arc(q * 22, 1, 7.6, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(q * 22 + 3, -3, 2.8, 0, TAU); c.fill(); } c.strokeStyle = HAIR; c.lineWidth = 6.5; const b = m === 1 ? -31 : -25; c.beginPath(); c.moveTo(q * 10, b + (m === 2 ? -7 : 2)); c.quadraticCurveTo(q * 24, b - 9, q * 38, b + (m === 2 ? 6 : 1)); c.stroke(); }
      c.strokeStyle = dark(sk, .4); c.lineWidth = 3.4; c.beginPath(); c.moveTo(-6, 21); c.quadraticCurveTo(0, 27, 7, 21); c.stroke(); if (s === 1) { c.fillStyle = '#c2263c'; c.beginPath(); c.arc(0, -25, 4, 0, TAU); c.fill(); }
      if (m === 1) { form(c, [[-21, 34], [0, 41, 21, 34], [20, 58, 0, 59], [-20, 58, -21, 34]], '#7a1f2c', { d: 3, line: 2.6, rim: 0 }); c.fillStyle = '#fffaf0'; trace(c, [[-17, 36], [0, 42, 17, 36], [15, 44], [0, 48, -15, 44]]); c.fill(); } else if (m === 2) form(c, disc(0, 46, 9, 11), '#7a1f2c', { d: 3, line: 2.6, rim: 0 }); else { c.strokeStyle = '#5a1a22'; c.lineWidth = 4.5; c.beginPath(); c.moveTo(-16, 40); c.quadraticCurveTo(0, 52, 17, 39); c.stroke(); }
      if (s === 0) form(c, [[-60, -34], [0, -54, 60, -34], [59, -16], [0, -36, -59, -16]], COL[0], { d: 6 }); if (s === 2) { form(c, [[-66, -18], [-72, -92, 0, -92], [72, -92, 66, -18], [0, -42, -66, -18]], COL[2], { d: 12 }); form(c, [[-56, -28], [0, -56, 56, -28], [50, -8, 0, -14], [-50, -8, -56, -28]], dark(COL[2], .2), { d: 5 }); } if (s === 3) { c.strokeStyle = '#2f2430'; c.lineWidth = 5; for (const q of [-1, 1]) { trace(c, disc(q * 23, 1, 19, 19)); c.stroke(); c.beginPath(); c.moveTo(q * 42, -1); c.lineTo(q * 56, -4); c.stroke(); } c.beginPath(); c.moveTo(-4, -1); c.lineTo(4, -1); c.stroke(); }
    })); return P;
  }
  W.body = (c, slot, x, y, u, pose, mood = 0, tilt = 0, alpha = 1) => { // the player, copying a pose
    const M = A.parts(slot), F = once('front' + slot, () => front(slot)), J = joints(pose), k = u / U, at = q => [q[0] * u, q[1] * u];
    c.save(); c.translate(x, y); c.fillStyle = 'rgba(30,8,44,.36)'; c.beginPath(); c.ellipse(0, .008 * u, .21 * u, .03 * u, 0, 0, TAU); c.fill(); c.globalAlpha *= alpha; if (tilt) { c.rotate(tilt); c.scale(1 - Math.abs(tilt) * .2, 1 - Math.abs(tilt) * .2); }
    const limb = (img, jx, jy, len, a, b, wide = 1) => { const [x0, y0] = at(a), [x1, y1] = at(b), d = Math.hypot(x1 - x0, y1 - y0); c.save(); c.translate(x0, y0); c.rotate(-Math.atan2(x1 - x0, y1 - y0)); c.scale(k * wide, k * Math.max(.3, d / k / len)); c.drawImage(img, -jx, -jy); c.restore(); };
    J.side.forEach((s, i) => { const [ax, ay] = at(s.N), out = i ? 1 : -1; c.save(); c.translate(ax, ay); c.rotate(-clamp(Math.atan2(s.N[0] - s.K[0], s.N[1] - s.K[1]), -1, 1) * .7); c.scale(k * .78 * out, k * .78); c.drawImage(M.shoe[0], -34, -22); c.restore(); limb(M.shin[0], 40, 24, 92, s.K, s.N, .95); limb(M.thigh[0], 45, 32, 98, s.H, s.K, .95); });
    c.save(); c.translate(...at(J.hip)); c.rotate(J.lean); c.scale(k, k); c.drawImage(F.body, -90, -192); c.restore();
    c.save(); c.translate(...at(J.head)); c.rotate(J.lean * .8); c.scale(k * .92, k * .92); c.drawImage(F.head[mood], -115, -132); c.restore();
    for (const s of J.side) { limb(M.fore[0], 40, 20, 72, s.E, s.F); limb(M.upper[0], 40, 26, 72, s.S, s.E); } c.restore();
  };

  /* walls */
  const outline = (c, J, pad, col, u) => { // the pose as one solid shape
    c.save(); c.scale(u, u); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = col; const line = (w, ...p) => { c.lineWidth = w + pad * 2; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.stroke(); }, dot = (q, r) => { c.beginPath(); c.arc(q[0], q[1], r + pad, 0, TAU); c.fill(); };
    const [a, b] = J.side; c.lineWidth = .06 + pad * 2; c.beginPath(); for (const q of [a.S, b.S, b.H, a.H]) c.lineTo(...q); c.closePath(); c.stroke(); c.fill(); line(.07, J.neck, J.head); dot(J.head, .122); if (Math.abs(a.N[0] - b.N[0]) < .26 && Math.abs(a.N[1] - b.N[1]) < .05) { c.beginPath(); for (const q of [a.H, a.K, a.N, b.N, b.K, b.H]) c.lineTo(...q); c.fill(); }
    for (const [i, s] of J.side.entries()) { line(.082, s.S, s.E, s.F); dot(s.F, .05); line(.1, s.H, s.K, s.N); line(.07, s.N, [s.N[0] + (i ? .05 : -.05), s.N[1] + .02]); if (s.N[1] > -.09) line(.09, s.N, [s.N[0], .1]); } c.restore();
  };
  const BASE = [
    (c, w, h) => { c.fillStyle = '#6b2b2a'; c.fillRect(0, 0, w, h); for (let r = 0; r < 24; r++) for (let i = -1; i < 13; i++) { const x = i * 62 + r % 2 * 31, y = r * 29; c.fillStyle = tint('#b9512f', rnd() < .5 ? '#e0894f' : '#7c2e2c', between(0, .5)); c.fillRect(x + 2, y + 2, 58, 25); c.fillStyle = 'rgba(255,214,160,.28)'; c.fillRect(x + 2, y + 2, 58, 4); c.fillStyle = 'rgba(40,10,30,.25)'; c.fillRect(x + 2, y + 22, 58, 5); } for (const [x, y, rot, col, ink, txt] of [[104, 190, -.09, '#ffe3a8', '#b3152e', 'मेला'], [648, 236, .07, '#bfe6de', '#1d4f6b', 'शुभ'], [98, 452, .06, '#ffc9cf', '#7a1f5c', 'लाभ'], [654, 500, -.07, '#ffe3a8', '#b3152e', 'मेला']]) { c.save(); c.translate(x, y); c.rotate(rot); form(c, box(-58, -74, 116, 148, 3), col, { d: 5, line: 2, edge: '#4a2030' }); word(c, txt, 0, -34, 44, ink); petal(c, 0, 26, 24, ink); petal(c, 0, 26, 10, '#f2bd2e'); c.restore(); } },
    (c, w, h) => { c.fillStyle = grad(c, 0, 0, 0, h, '#2f7fb4', '#1f5c98', '#1c3f7a'); c.fillRect(0, 0, w, h); for (const [q, col] of [[34, '#f2bd2e'], [48, '#d8364f'], [60, '#fff0d0']]) { c.strokeStyle = col; c.lineWidth = 10; c.strokeRect(q, q, w - q * 2, h - q * 2); } for (const x of [130, w - 130]) for (const y of [150, 350, 545]) { for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; form(c, disc(x + Math.cos(a) * 44, y + Math.sin(a) * 44, 15), k % 2 ? '#f6e7c8' : '#7fc06a', { d: 4, line: 1.6 }); } petal(c, x, y, 36, '#e8407a'); petal(c, x, y, 15, '#f2bd2e'); } for (let i = 0; i < 26; i++) { c.fillStyle = ['#f2bd2e', '#ff8fae', '#fff0d0'][i % 3]; c.beginPath(); c.arc(between(200, w - 200), between(90, h - 60), between(4, 9), 0, TAU); c.fill(); } },
    (c, w, h) => { c.fillStyle = '#e9b03c'; c.fillRect(0, 0, w, h); const n = 75; for (let y = 0; y < 9; y++) for (let x = 0; x < 10; x++) { const a = x * n + n / 2, b = y * n + n / 2, k = (x + y) % 2; form(c, [[a, b - 34], [a + 34, b], [a, b + 34], [a - 34, b]], k ? '#1f8a86' : '#d8532f', { d: 7, line: 2 }); form(c, [[a, b - 15], [a + 15, b], [a, b + 15], [a - 15, b]], '#fff0d0', { d: 4, line: 1.4 }); } },
    (c, w, h) => { c.fillStyle = grad(c, 0, 0, 0, h, '#f0a08a', '#e07a80', '#b9546e'); c.fillRect(0, 0, w, h); for (const x of [112, w - 112]) { form(c, [[x - 72, h], [x - 72, 250], [x - 76, 170, x - 30, 160], [x - 10, 150, x, 122], [x + 10, 150, x + 30, 160], [x + 76, 170, x + 72, 250], [x + 72, h]], '#fff0d8', { d: 12 }); form(c, [[x - 54, h], [x - 54, 262], [x - 58, 196, x - 24, 184], [x - 8, 176, x, 156], [x + 8, 176, x + 24, 184], [x + 58, 196, x + 54, 262], [x + 54, h]], '#8c2f55', { d: 12, rim: .1 }); petal(c, x, 262, 26, '#f2bd2e'); word(c, x < 300 ? 'शुभ' : 'लाभ', x, 400, 58, '#ffd98a', '#5a1838'); petal(c, x, 520, 18, '#f07c1e'); } for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, r = i % 2 ? 180 : 214; petal(c, w / 2 + Math.cos(a) * r, 330 + Math.sin(a) * r * 1.2, 13, i % 2 ? '#fff0d8' : '#c2305e'); } }
  ];
  const base = i => once('base' + i, () => sheet(WW * WU, WH * WU, (c, w, h) => { T.sow(11 + i * 7); BASE[i](c, w, h); grain(c, w, h, 260, .06, 70); c.fillStyle = grad(c, 0, 0, w, h, 'rgba(255,196,120,.12)', 'rgba(40,10,60,0)', 'rgba(40,10,60,.32)'); c.fillRect(0, 0, w, h); for (const x of [0, w - 24]) form(c, box(x, 0, 24, h, 4), '#8d4a2c', { d: 7 }); form(c, box(0, 0, w, 26, 4), '#a5582f', { d: 7 }); for (let i = 0; i < 27; i++) petal(c, i * w / 26, 26 + Math.abs(Math.sin(i / 26 * Math.PI * 4)) * 30, 17, i % 2 ? '#f07c1e' : '#f2bd2e'); }));
  const PAD = .036, kept = []; // a wall with its hole, kept only while it's in use
  function holed(o) {
    const key = `${o.pose}/${o.flip}/${o.look}/${!!A.fonts}`, old = kept.find(k => k.key === key); if (old) return old;
    const J = joints(goal(o)), w = WW * WU, h = WH * WU, shape = (pad, col) => sheet(w, h, c => { c.translate(w / 2, h); outline(c, J, pad, col, WU); }), hole = shape(PAD, '#3c1428'), rim = shape(PAD + .024, '#fff3cf');
    const wall = sheet(w, h, c => { c.drawImage(base(o.look), 0, 0); c.drawImage(rim, 0, 0); c.globalCompositeOperation = 'destination-out'; c.drawImage(hole, 0, 0); c.globalCompositeOperation = 'source-over'; c.drawImage(sheet(w, h, q => { q.drawImage(hole, 0, 0); q.globalCompositeOperation = 'destination-out'; q.translate(w / 2, h); q.scale(.975, .985); q.translate(-w / 2, -h); q.drawImage(hole, 0, 6); }), 0, 0); });
    const guide = ['#ffffff', '#7dff9b'].map(col => sheet(w, h, c => { const edge = shape(PAD, col); c.drawImage(edge, 0, 0); c.globalCompositeOperation = 'destination-out'; c.drawImage(shape(PAD - .011, col), 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = .2; c.drawImage(edge, 0, 0); }, .6));
    kept.push({ key, wall, guide }); if (kept.length > 3) kept.shift(); return kept[kept.length - 1];
  }
  W.scene = (P, x, y, w, h, t, list, now, o = {}) => { // the stage, the wall and the player
    const u = o.u || Math.min(h * .73, w / 1.3), cx = o.cx ?? x + w / 2, fl = o.floor ?? y + h * .895, bu = Math.max(u, (fl - y) / 1.35, Math.max(cx - x, x + w - cx) / 1.4, (y + h - fl) / .36), hz = fl - EYE * bu, q = bu / BU; P.geo = { x: cx, y: fl, u };
    g.drawImage(once('mela', () => sheet(2.8 * BU, 1.72 * BU, (c, a, b) => { T.sow(5); mela(c, a, b); })), cx - 1.4 * bu, fl - 1.35 * bu, 2.8 * bu, 1.72 * bu);
    const wheel = once('ferris', () => sheet(460, 460, ferris)); g.save(); g.translate(cx - .6 * bu, hz - .27 * bu); g.fillStyle = '#6a3a55'; g.beginPath(); g.moveTo(-6 * q, 0); g.lineTo(-90 * q, .3 * bu); g.lineTo(-76 * q, .3 * bu); g.lineTo(0, 20 * q); g.lineTo(76 * q, .3 * bu); g.lineTo(90 * q, .3 * bu); g.lineTo(6 * q, 0); g.fill(); g.rotate(calm ? 0 : now * .16); g.drawImage(wheel, -200 * q, -200 * q, 400 * q, 400 * q); g.restore();
    const cur = W.current(list, t), pic = cur && t > cur.t - cur.a ? holed(cur) : null, r = cur && P.res?.id === cur.id ? P.res : null, after = r ? t - Math.max(r.at, cur.t) : 0; if (!pic && cur) holed(cur);
    const slab = (s, a) => { const ww = WW * u * s, hh = WH * u * s, by = hz + (fl - hz) * s; g.globalAlpha = a; g.drawImage(pic.wall, cx - ww / 2, by - hh, ww, hh); g.globalAlpha = 1; };
    const ouch = r && !r.ok && after < 1.2, mood = r && after < 1.3 ? r.ok ? 1 : 2 : 0;
    if (pic && !r) { const p = clamp((t - cur.t + cur.a) / cur.a, 0, 1), s = 1 / (1 + (1 - p) * 4.6), by = hz + (fl - hz) * s; g.fillStyle = 'rgba(30,8,44,.4)'; g.beginPath(); g.ellipse(cx, by + .012 * u * s, WW * .54 * u * s, .035 * u * s, 0, 0, TAU); g.fill(); slab(s, clamp((t - cur.t + cur.a) / .35, 0, 1));
      const ww = WW * u, hh = WH * u, ok = P.fit >= W.PASS; g.globalAlpha = clamp((t - cur.t + cur.a) * 2, 0, 1) * (ok || calm ? 1 : .72 + Math.sin(now * 6) * .2); g.drawImage(pic.guide[ok ? 1 : 0], cx - ww / 2, fl - hh, ww, hh); g.globalAlpha = 1; }
    W.body(g, P.slot, cx, fl, u, P.pose, mood, ouch && !calm ? Math.sin(clamp(after / 1.2, 0, 1) * Math.PI) * .34 : 0);
    if (pic && r) {
      if (r.ok) { const p = clamp(after / .5, 0, 1); if (p < 1) slab(1 + p * p * 1.5, 1 - p); if (after < 1.1 && !calm) for (let i = 0; i < 18; i++) { const a = i * 2.4, d = (.25 + i % 5 * .1) * Math.sqrt(after) * u, z = u * .05; g.globalAlpha = clamp((1.1 - after) * 2, 0, 1); g.save(); g.translate(cx + Math.cos(a) * d * 1.5, fl - u * .55 + Math.sin(a) * d + after * after * u * .5); g.rotate(a + after * 4); g.drawImage(A.petals[i % 3], -z / 2, -z / 2, z, z); g.restore(); } g.globalAlpha = 1; }
      else if (after < 1.1) { const nx = 6, ny = 5, iw = pic.wall.width / nx, ih = pic.wall.height / ny, ww = WW * u / nx, hh = WH * u / ny; g.globalAlpha = clamp((1.1 - after) * 3, 0, 1); if (calm) slab(1, clamp(1 - after * 2, 0, 1)); else for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const k = (i * 7 + j * 13) % 5 / 5, f = Math.max(0, after - .1 - (ny - j) * .03 - k * .08); g.save(); g.translate(cx + (i - nx / 2 + .5) * ww * (1 + f * .5), fl + (j - ny + .5) * hh - f * .3 * u + f * f * 2.6 * u); g.rotate((k - .4) * f * 5); g.drawImage(pic.wall, i * iw, j * ih, iw, ih, -ww / 2, -hh / 2, ww + 1, hh + 1); g.restore(); } g.globalAlpha = 1; }
    } else if (pic && t > cur.t) slab(1, clamp(1 - (t - cur.t - .4) * 3, 0, 1));
    if (ouch) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + (calm ? 0 : now * 4), z = u * .035, sx = cx + Math.cos(a) * u * .17, sy = fl - u * .98 + Math.sin(a) * u * .045; g.fillStyle = '#ffd23f'; g.beginPath(); for (let k = 0; k < 10; k++) { const b = k / 10 * TAU - Math.PI / 2, d = k % 2 ? z * .45 : z; g.lineTo(sx + Math.cos(b) * d, sy + Math.sin(b) * d); } g.fill(); }
    return { cur, r, after };
  };
  W.panes = b => b.w / b.h > 1.25 ? { scene: { x: b.x, y: b.y, w: b.w * .7, h: b.h }, cam: { x: b.x + b.w * .7, y: b.y, w: b.w * .3, h: b.h } } : { scene: { x: b.x, y: b.y + b.h * .36, w: b.w, h: b.h * .64 }, cam: { x: b.x, y: b.y, w: b.w, h: b.h * .36 } };
  const bar = (x, y, w, h, c) => { g.fillStyle = c; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, Math.min(w, h) / 2) : g.rect(x, y, w, h); g.fill(); };
  W.cell = (P, o) => { // o: { t, list, now, name, msg, drawCam }
    const { scene: s, cam: c } = W.panes(P.box), k = s.h / 100; g.save(); g.beginPath(); g.rect(s.x, s.y, s.w, s.h); g.clip(); if (P.res && !P.res.ok && !calm) { const a = o.t - P.res.at; if (a < .3) g.translate(Math.sin(a * 70) * k * 2 * (1 - a / .3), 0); }
    const { cur, r, after } = W.scene(P, s.x, s.y, s.w, s.h, o.t, o.list, o.now), done = P.res ? o.list.findIndex(q => q.id === P.res.id) + 1 : 0, n = Math.min(o.list.length, r ? done : done + 1);
    type(Math.round(P.shown), s.x + k * 5, s.y + k * 12, k * 16, '#fff', 'left', .18); fitType(o.name, s.x + k * 5, s.y + k * 25, k * 10, s.w * .34, COL[P.slot], 'left', .22);
    type(`${n}/${o.list.length}`, s.x + s.w - k * 5, s.y + k * 12, k * 11, '#fff', 'right', .2); const bw = s.w * .24, bx = s.x + s.w - bw - k * 5, by = s.y + k * 21; bar(bx, by, bw, k * 6, '#2b0814b0'); if (P.fit > .06) bar(bx, by, Math.max(k * 6, bw * clamp(P.fit, 0, 1)), k * 6, P.fit >= W.PASS ? '#6ee787' : '#ffd23f'); g.fillStyle = '#fff'; g.fillRect(bx + bw * W.PASS, by - k, k * 1, k * 8);
    if (r && after < 1.4) { const z = calm ? 1 : Math.min(1, .5 + after * 4); type(r.ok ? r.m > .93 ? 'Perfect!' : r.m > .78 ? 'Great!' : 'Through!' : 'Bonk!', s.x + s.w / 2, s.y + k * 74, k * 19 * z, r.ok ? '#ffd23f' : '#ff7a6b', 'center', .2); if (r.ok) fitType(P.combo > 1 ? `+${r.pts}, ${P.combo} in a row` : `+${r.pts}`, s.x + s.w / 2, s.y + k * 91, k * 10, s.w * .85, '#fff', 'center', .22); }
    else if (cur && !r) { fitType(POSES[cur.pose].name, s.x + s.w / 2, s.y + s.h - k * 6, k * 9, s.w * .8, '#fff', 'center', .24); }
    g.restore();
    g.save(); g.beginPath(); g.rect(c.x, c.y, c.w, c.h); g.clip(); g.fillStyle = '#3d0c1c'; g.fillRect(c.x, c.y, c.w, c.h); o.drawCam(c); if (o.msg) { g.fillStyle = '#2b0814a6'; g.fillRect(c.x, c.y, c.w, c.h); const l = o.msg.split('|'); l.forEach((q, i) => fitType(q, c.x + c.w / 2, c.y + c.h / 2 + (i - (l.length - 1) / 2) * k * 11, k * 9, c.w * .9, COL[P.slot], 'center', .2)); } g.restore();
    g.strokeStyle = COL[P.slot]; g.lineWidth = P.box.h / 100 * 1.6; const b = P.box, e = b.h / 100 * .8; g.strokeRect(b.x + e, b.y + e, b.w - e * 2, b.h - e * 2);
  };
  const demo = { slot: 1, pose: [...IDLE], fit: 0 }, SHOW = [1, 7, 13, 5, 18]; // the first page plays itself
  W.poster = (w, h, now) => {
    const tall = h > w, hh = tall ? h * .3 : h, t = calm ? 3.1 : now % 5, n = calm ? 0 : Math.floor(now / 5), o = { id: 1, pose: SHOW[n % 5], flip: 0, look: n % 4, a: 3.6, t: 3.7 }, k = clamp((t - 1.1) / .7, 0, 1) * clamp((4.8 - t) / .5, 0, 1), e = k * k * (3 - 2 * k); demo.slot = n % 4; const q = POSES[o.pose], m = (a, b) => a.map((v, i) => mix(v, b[i], e)); demo.pose = make({ l: m([10, 6], q.l), r: m([10, 6], q.r), legs: m([6, 4, 6, 4], q.legs || [6, 4, 6, 4]), lean: (q.lean || 0) * e }); demo.fit = W.match(demo.pose, o); demo.res = t > 3.7 ? { id: 1, ok: true, at: 3.7 } : null;
    g.save(); g.beginPath(); g.rect(0, 0, w, hh); g.clip(); W.scene(demo, 0, 0, w, hh, t, [o], now, { cx: tall ? w / 2 : w * .77, floor: hh * .9, u: Math.min(hh * .74, w * (tall ? .7 : .33)) }); g.restore(); if (tall) { g.fillStyle = '#2b0814'; g.fillRect(0, hh, w, h - hh); }
  };
  W.lobbyArt = (slot, x, y, u, now) => W.body(g, slot, x, y, u, make({ l: [60 + (calm ? 0 : Math.sin(now * 2) * 40), 90], r: [60 + (calm ? 0 : Math.cos(now * 2) * 40), 90] }), 1);
  W.thumb = c => { const o = { pose: 1, flip: 0, look: 1 }, p = holed(o); c.drawImage(p.wall, 6, 1, 140, 125); c.fillStyle = '#2b0814'; c.globalCompositeOperation = 'destination-over'; c.fillRect(8, 3, 136, 122); c.globalCompositeOperation = 'source-over'; W.body(c, 1, 76, 124, 100, goal(o), 1); };
  Object.assign(W, { POSES, IDLE, joints, goal, make, flipped });
  return W;
}
