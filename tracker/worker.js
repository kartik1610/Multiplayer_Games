// Finds up to six people in each camera frame, off the main thread. Frames never leave the device.
// Model: Google MoveNet MultiPose (Apache 2.0), run with TensorFlow.js (Apache 2.0).
let model, W = 352, slow = 0, count = 0;
const c = new OffscreenCanvas(352, 192), g = c.getContext('2d', { willReadFrequently: true });
async function load(url, onBytes) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('Could not load ' + url);
  if (!r.body) { const b = new Uint8Array(await r.arrayBuffer()); onBytes(b.length); return b; }
  const rd = r.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; onBytes(value.length); }
  const out = new Uint8Array(n); let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
async function run(px, w, h) {
  const out = tf.tidy(() => {
    const rgb = new Int32Array(w * h * 3);
    for (let i = 0, j = 0; i < px.length; i += 4) { rgb[j++] = px[i]; rgb[j++] = px[i + 1]; rgb[j++] = px[i + 2]; }
    return model.execute(tf.tensor(rgb, [1, h, w, 3], 'int32'));
  });
  try { return await out.data(); } finally { out.dispose(); }
}
// Average clothing colour at chest and waist, used to tell players apart when they cross.
function clothes(px, w, h, a, b, c, d) {
  const out = [];
  for (const v of [.3, .75]) {
    let n = 0; const s = [0, 0, 0];
    for (let i = 2; i <= 8; i++) for (let j = -2; j <= 2; j++) {
      const t = i / 10, q = v + j * .06, x1 = a[0] + (c[0] - a[0]) * q, y1 = a[1] + (c[1] - a[1]) * q, x2 = b[0] + (d[0] - b[0]) * q, y2 = b[1] + (d[1] - b[1]) * q;
      const x = Math.round((x1 + (x2 - x1) * t) * w), y = Math.round((y1 + (y2 - y1) * t) * h);
      if (x < 0 || y < 0 || x >= w || y >= h) continue; const o = (y * w + x) * 4; s[0] += px[o]; s[1] += px[o + 1]; s[2] += px[o + 2]; n++;
    }
    out.push(...(n ? s.map(v => v / n) : [128, 128, 128]));
  }
  return out;
}
async function init(base) {
  let got = 0;
  const step = n => { got += n; postMessage({ type: 'progress', bytes: got }); };
  for (const f of ['core', 'converter', 'cpu', 'webgl', 'wasm']) importScripts(base + f + '.js');
  const [bin, txt] = await Promise.all([load(base + 'people.bin', step), load(base + 'people.json', step)]);
  const j = JSON.parse(new TextDecoder().decode(txt));
  tf.wasm.setWasmPaths(base);
  let how;
  for (how of ['webgl', 'wasm']) {
    try {
      if (!await tf.setBackend(how)) throw new Error(how + ' unavailable');
      await tf.ready();
      model = await tf.loadGraphModel({ load: async () => ({ modelTopology: j.modelTopology, weightSpecs: j.weightsManifest[0].weights, weightData: bin.buffer }) });
      if (how === 'wasm') W = 256;
      const h = W === 256 ? 160 : 192, r = await run(new Uint8ClampedArray(W * h * 4), W, h); // a blank frame proves it works
      if (r.length !== 336 || r.some(v => !Number.isFinite(v))) throw new Error('bad result');
      postMessage({ type: 'ready', how }); return;
    } catch (e) { model = null; if (how === 'wasm') throw e; }
  }
}
onmessage = async e => {
  const m = e.data;
  if (m.type === 'init') { try { await init(m.base); } catch (x) { postMessage({ type: 'fail', error: String(x && x.message || x) }); } return; }
  const t0 = performance.now();
  try {
    const h = Math.max(128, Math.round(W * m.frame.height / m.frame.width / 32) * 32);
    if (c.width !== W || c.height !== h) { c.width = W; c.height = h; }
    g.drawImage(m.frame, 0, 0, W, h);
    const px = g.getImageData(0, 0, W, h).data, d = await run(px, W, h), poses = [], looks = [];
    for (let p = 0; p < 6; p++) {
      const o = p * 56; if (d[o + 55] < .22) continue;
      const k = i => [d[o + i * 3 + 1], d[o + i * 3], d[o + i * 3 + 2]];
      // the hand sits a little past the wrist, in line with the forearm
      const hand = (el, wr) => { const a = k(el), b = k(wr); return a[2] > .15 ? [b[0] + (b[0] - a[0]) * .4, b[1] + (b[1] - a[1]) * .4, b[2]] : b; };
      poses.push([k(0), k(5), k(6), k(9), k(10), hand(7, 9), hand(8, 10), k(11), k(12), k(13), k(14), k(15), k(16), k(7), k(8)]);
      looks.push(clothes(px, W, h, k(5), k(6), k(11), k(12)));
    }
    postMessage({ type: 'poses', poses, looks });
    // a phone that can't keep up gets a smaller picture
    if (++count > 10 && W > 256) { slow = performance.now() - t0 > 85 ? slow + 1 : 0; if (slow > 12) W = 256; }
  } catch (x) { postMessage({ type: 'error', error: String(x && x.message || x) }); }
  finally { m.frame.close(); }
};
