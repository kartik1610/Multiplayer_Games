/* Two phones, one round. Each phone judges its own players, so a slow line never costs anyone a slice.
   Video and voice travel straight between the phones (WebRTC, encrypted), or through a relay when a network blocks that. */
function sliceRoom(on) { // on: { message, joined, left, trouble, farStream }
  const PRE = 'slicesquad-v1-', ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const net = { role: null, code: '', live: false, rtt: .1, heard: 0, away: false, muted: false, hasMic: false };
  let peer, conn, call, mic, micRaw, gain, ears, wave, cam, beat, wait, run = 0, quietAt = 0;
  const now = () => performance.now() / 1000;
  const newCode = () => [...crypto.getRandomValues(new Uint32Array(6))].map(n => ABC[n % ABC.length]).join('');
  net.clean = s => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const lib = () => self.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'online/peerjs.min.js'; s.onload = ok; s.onerror = () => { s.remove(); no(new Error()); }; document.head.append(s); });

  net.send = m => { try { if (conn?.open) conn.send(m); } catch {} };
  async function voice(ac) {
    try {
      micRaw = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      const out = ac.createMediaStreamDestination(); gain = ac.createGain(); ac.createMediaStreamSource(micRaw).connect(gain).connect(out); gain.gain.value = net.muted ? 0 : 1;
      mic = out.stream.getAudioTracks()[0]; net.hasMic = true;
    } catch { mic = null; net.hasMic = false; }
  }
  // When the other home is talking, our mic dips, so their voice from the TV doesn't echo back to them.
  net.tick = ac => {
    if (!gain || !ac) return;
    if (ears) { ears.getByteTimeDomainData(wave); let s = 0; for (const v of wave) s += ((v - 128) / 128) ** 2; net.level = Math.sqrt(s / wave.length); if (net.level > .045) quietAt = now() + .35; }
    const want = net.muted ? 0 : now() < quietAt ? .12 : 1;
    if (net.want !== want) { net.want = want; gain.gain.setTargetAtTime(want, ac.currentTime, .04); }
  };
  net.mute = m => { net.muted = m; };
  const mine = () => new MediaStream([cam, mic].filter(Boolean));
  function light() { // a small picture is enough for a quarter of the screen, and leaves the phone free for tracking
    for (const s of call?.peerConnection?.getSenders() || []) if (s.track?.kind === 'video') { try { const p = s.getParameters(); if (!p.encodings?.length) p.encodings = [{}]; Object.assign(p.encodings[0], { scaleResolutionDownBy: Math.max(1, (s.track.getSettings().height || 720) / 360), maxBitrate: 700000, maxFramerate: 20 }); s.setParameters(p).catch(() => {}); } catch {} }
  }
  net.setCamera = track => { cam = track; for (const s of call?.peerConnection?.getSenders() || []) if (s.track?.kind === 'video') s.replaceTrack(track).then(light).catch(() => {}); };
  function hear(c, ac) {
    call = c; let got = false;
    c.on('stream', st => {
      if (got) return; got = true; on.farStream(st); setTimeout(light, 800);
      if (st.getAudioTracks().length) try { ears = ac.createAnalyser(); ears.fftSize = 512; wave = new Uint8Array(512); ac.createMediaStreamSource(st).connect(ears); } catch { ears = null; }
    });
    c.on('error', () => {});
  }
  function link(c, id) {
    conn = c;
    const up = () => { if (id !== run || conn !== c || net.live) return; clearTimeout(wait); net.live = true; net.away = false; net.heard = now(); on.joined(); };
    c.on('open', up); if (c.open) up();
    c.on('data', m => {
      if (id !== run || conn !== c || !m || typeof m !== 'object') return; net.heard = now();
      if (m.k === 'ping') net.send({ k: 'pong', a: m.a });
      else if (m.k === 'pong') net.rtt += (Math.min(2, Math.max(0, now() - m.a)) - net.rtt) * .3;
      else if (m.k === 'full') { net.leave(); on.trouble('That room already has two homes in it.'); }
      else if (m.k === 'bye') gone(c, id);
      else if (m.k === 'away') net.away = !!m.on;
      else on.message(m);
    });
    c.on('close', () => gone(c, id)); c.on('error', () => gone(c, id));
  }
  function gone(c, id) {
    if (id !== run || conn !== c) return; const was = net.live;
    conn = null; net.live = false; net.away = false; try { c.close(); } catch {} try { call?.close(); } catch {} call = null; ears = null;
    if (net.role === 'guest') net.leave();
    on.farStream(null);
    was ? on.left() : net.role !== 'host' && on.trouble('The two phones couldn’t connect. Some mobile networks block this, so try Wi-Fi on both.');
  }
  net.open = async (role, code, camTrack, ac) => {
    net.leave(); const id = ++run; net.role = role; net.code = code || newCode(); cam = camTrack;
    try { await lib(); } catch { net.leave(); throw new Error('Online play couldn’t load. Check the internet and try again.'); }
    await voice(ac); if (id !== run) { drop(); return false; }
    await new Promise((ok, no) => {
      const opts = self.slicePeerOptions || {}, fail = m => { clearTimeout(wait); if (id === run) net.leave(); no(new Error(m)); };
      const slow = () => { clearTimeout(wait); wait = setTimeout(() => { if (id === run && !net.live) fail(role === 'host' ? 'The room couldn’t be opened. Check the internet and try again.' : 'The two phones couldn’t connect. Some mobile networks block this, so try Wi-Fi on both.'); }, 25000); };
      const make = () => {
        const p = peer = role === 'host' ? new Peer(PRE + net.code, opts) : new Peer(opts); slow();
        p.on('open', () => {
          if (id !== run) return p.destroy();
          if (role === 'host') { clearTimeout(wait); ok(); return; }
          if (conn) return;
          link(p.connect(PRE + net.code, { reliable: true, serialization: 'json' }), id);
          conn.on('open', () => { hear(p.call(PRE + net.code, mine()), ac); ok(); });
        });
        p.on('connection', c => { if (id !== run) return; if (conn) { c.on('open', () => { c.send({ k: 'full' }); setTimeout(() => c.close(), 500); }); return; } link(c, id); });
        p.on('call', c => { if (id !== run || !conn || c.peer !== conn.peer) return c.close(); c.answer(mine()); hear(c, ac); });
        p.on('disconnected', () => { if (id === run && !p.destroyed) setTimeout(() => { try { if (id === run && !p.destroyed && p.disconnected) p.reconnect(); } catch {} }, 2000); });
        p.on('error', e => {
          if (id !== run) return;
          if (e.type === 'unavailable-id' && role === 'host' && !net.live) { p.destroy(); net.code = newCode(); make(); }
          else if (e.type === 'peer-unavailable') fail('No room has that code. Check it, and make sure the other phone still shows it.');
          else if (e.type === 'browser-incompatible') fail('This browser can’t make video calls. Try Chrome or Safari.');
          else if (!net.live && role === 'guest') fail('Couldn’t reach the room. Check the internet and try again.');
        });
      };
      make();
    });
    if (id !== run) return false;
    clearInterval(beat);
    beat = setInterval(() => { if (!net.live) return; net.send({ k: 'ping', a: now() }); if (now() - net.heard > (net.away ? 90 : 10)) gone(conn, id); }, 1000);
    return true;
  };
  function drop() { micRaw?.getTracks().forEach(t => t.stop()); micRaw = mic = gain = null; net.want = undefined; net.hasMic = false; }
  net.leave = () => {
    if (net.live) net.send({ k: 'bye' });
    run++; clearInterval(beat); clearTimeout(wait); const p = peer, c = call; peer = conn = call = ears = null; net.live = false; net.away = false; net.role = null; net.code = '';
    drop(); setTimeout(() => { try { c?.close(); } catch {} try { p?.destroy(); } catch {} }, 150); on.farStream(null);
  };
  net.quiet = () => net.live && now() - net.heard > 2.5;
  addEventListener('pagehide', () => { if (net.live) net.send({ k: 'bye' }); });
  return net;
}
