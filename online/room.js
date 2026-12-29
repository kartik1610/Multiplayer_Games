/* Two phones, one round. Each phone judges its own players, so a slow line never costs anyone a slice.
   Video and voice travel straight between the phones (WebRTC, encrypted), or through a relay when a network blocks that. */
// Ways for two phones to find a path to each other. The relays are PeerJS's shared public ones.
const ROUTES = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478', 'turn:eu-0.turn.peerjs.com:3478?transport=tcp', 'turn:us-0.turn.peerjs.com:3478?transport=tcp'], username: 'peerjs', credential: 'peerjsp' }];
// A relay of the player's own, typed in on one phone and kept only in that browser.
const sliceRelay = {
  get() { try { const v = JSON.parse(localStorage.getItem('slice-relay')); return v && Array.isArray(v.urls) && v.username ? v : null; } catch { return null; } },
  save(v) { try { v ? localStorage.setItem('slice-relay', JSON.stringify(v)) : localStorage.removeItem('slice-relay'); return true; } catch { return false; } },
  read(server, username, credential) { // takes "host", "host:3478", "turn:host:3478?transport=udp", or several with commas
    const urls = [];
    for (const raw of String(server).split(/[\s,]+/).filter(Boolean)) {
      const m = raw.match(/^(?:(turns?):)?(?:\/\/)?([a-z0-9.-]+)(?::(\d{1,5}))?(\?transport=(?:udp|tcp))?$/i); if (!m || !m[2].includes('.') || +m[3] > 65535) return null;
      const kind = (m[1] || 'turn').toLowerCase(), at = `${kind}:${m[2]}:${m[3] || (kind === 'turns' ? 443 : 3478)}`;
      for (const u of m[4] ? [at + m[4].toLowerCase()] : kind === 'turns' ? [at + '?transport=tcp'] : [at + '?transport=udp', at + '?transport=tcp']) if (!urls.includes(u)) urls.push(u);
    }
    return urls.length && username.trim() && credential.trim() ? { urls: urls.slice(0, 6), username: username.trim(), credential: credential.trim() } : null;
  },
  test(v) { // resolves true only if the relay really hands out an address
    return new Promise(done => {
      let pc, t; const end = ok => { clearTimeout(t); try { pc?.close(); } catch {} done(ok); };
      try {
        pc = new RTCPeerConnection({ iceServers: [v], iceTransportPolicy: 'relay' }); t = setTimeout(() => end(false), 12000);
        pc.onicecandidate = e => { if (e.candidate ? / typ relay /.test(e.candidate.candidate) : false) end(true); };
        pc.createDataChannel('x'); pc.createOffer().then(o => pc.setLocalDescription(o)).catch(() => end(false));
      } catch { end(false); }
    });
  }
};
function sliceRoom(on) { // on: { message, joined, left, trouble, status, farStream }
  const PRE = 'slicesquad-v1-', ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const net = { role: null, code: '', live: false, rtt: .1, heard: 0, away: false, muted: false, hasMic: false };
  let peer, conn, call, mic, micRaw, gain, ears, wave, cam, beat, wait, run = 0, quietAt = 0, hiddenAt = 0, bail = null;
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
    if (id !== run || conn !== c || !net.live) return; // before the first hello, the guest's own retry loop is in charge
    unlink(c); if (net.role === 'guest') net.leave();
    on.left();
  }
  function unlink(c) { conn = null; net.live = false; net.away = false; try { c.close(); } catch {} try { call?.close(); } catch {} call = null; ears = null; on.farStream(null); }
  net.open = async (role, code, camTrack, ac) => {
    net.leave(); const id = ++run; net.role = role; net.code = code || newCode(); cam = camTrack;
    try { await lib(); } catch { net.leave(); throw new Error('Online play couldn’t load. Check the internet and try again.'); }
    await voice(ac); if (id !== run) { drop(); return false; }
    if (role === 'host') await host(id, ac); else await guest(id, ac);
    if (id !== run) return false;
    clearInterval(beat);
    beat = setInterval(() => { if (!net.live) return; net.send({ k: 'ping', a: now() }); if (now() - net.heard > (net.away ? 90 : 10)) gone(conn, id); }, 1000);
    return true;
  };
  const options = () => { const o = self.slicePeerOptions || {}, own = sliceRelay.get(); return { ...o, config: { iceServers: own ? [own, ROUTES[0]] : ROUTES, ...o.config } }; };
  // If the line to the connection service drops (switching apps does that), pick it up again under the same code.
  const revive = p => { try { if (p && !p.destroyed && p.disconnected) p.reconnect(); } catch {} };
  const keepAlive = (p, id) => p.on('disconnected', () => setTimeout(() => { if (id === run && p === peer && !document.hidden) revive(p); }, 1500));
  function host(id, ac) {
    return new Promise((ok, no) => {
      bail = ok; let opened = false, tries = 0;
      const fail = () => { if (id !== run) return; bail = null; net.leave(); no(new Error('The room couldn’t be opened. Check the internet and try again.')); };
      clearTimeout(wait); wait = setTimeout(() => { if (!opened) fail(); }, 25000);
      const make = () => {
        const p = peer = new Peer(PRE + net.code, options()); keepAlive(p, id);
        p.on('open', () => { if (id !== run) return p.destroy(); clearTimeout(wait); opened = true; ok(); });
        p.on('connection', c => {
          if (id !== run) return;
          if (conn && net.live && c.peer !== conn.peer) { c.on('open', () => { c.send({ k: 'full' }); setTimeout(() => c.close(), 500); }); return; }
          if (conn) unlink(conn); // an unfinished or older try from the same phone
          link(c, id);
        });
        p.on('call', c => { if (id !== run || !conn || c.peer !== conn.peer) return c.close(); c.answer(mine()); hear(c, ac); });
        p.on('error', e => {
          if (id !== run || p !== peer) return;
          if (!opened && e.type === 'unavailable-id') { p.destroy(); net.code = newCode(); make(); }
          else if (!opened && ++tries < 4) { p.destroy(); setTimeout(() => { if (id === run && !opened) make(); }, 1500); }
          else if (!opened) fail();
          else setTimeout(() => { if (id === run && p === peer && !document.hidden) revive(p); }, 3000);
        });
      };
      make();
    });
  }
  function guest(id, ac) {
    return new Promise((ok, no) => {
      bail = ok; const began = now(), paths = new Set; let blocked = 0, over = false, turn = 0, service = false, trying;
      const fail = m => { if (over) return; over = true; clearTimeout(trying); if (id === run) { bail = null; net.leave(); } no(new Error(m)); };
      const why = () => !service ? 'Couldn’t reach the connection service. Check the internet on this phone and try again.'
        : blocked ? `Found the room, but these two networks don’t allow a direct call. Add a relay on either phone under Relay settings, then create a new room. (Direct path: ${paths.has('srflx') ? 'yes' : 'no'}, relay on this phone: ${paths.has('relay') ? 'yes' : 'no'})`
        : 'No open room has that code. Check it, and make sure the game is open on the other phone’s screen.';
      const again = () => { clearTimeout(trying); if (over || id !== run || net.live) return; if (now() - began > (self.sliceWait || 60) || blocked > 1) return fail(why()); trying = setTimeout(dial, service ? 1500 : 2500); };
      function dial() {
        clearTimeout(trying); if (over || id !== run || net.live) return; const me = ++turn;
        if (conn) unlink(conn);
        if (!peer || peer.destroyed) { join(); return; }
        if (peer.disconnected) { revive(peer); trying = setTimeout(dial, 2500); return; }
        const c = peer.connect(PRE + net.code, { reliable: true, serialization: 'json' }); if (!c) return again();
        link(c, id); const pc = c.peerConnection, found = () => !!pc?.remoteDescription;
        pc?.addEventListener('icecandidate', e => { if (e.candidate?.type) paths.add(e.candidate.type); });
        const dead = () => { if (me !== turn || over || net.live) return; turn++; if (found()) blocked++; on.status(found() ? 'Found the room. Trying another way through the network' : 'Looking for the room. Keep the game open on the other phone'); again(); };
        c.on('open', () => { if (over || id !== run) return; over = true; clearTimeout(trying); hear(peer.call(PRE + net.code, mine()), ac); ok(); });
        c.on('error', dead); c.on('close', dead); dial.dead = dead;
        trying = setTimeout(() => { if (!found()) return dead(); on.status('Found the room. Connecting the two phones'); trying = setTimeout(dead, 18000); }, 7000);
      }
      function join() {
        const p = peer = new Peer(options()); keepAlive(p, id);
        p.on('open', () => { if (id !== run) return p.destroy(); if (!service) { service = true; dial(); } });
        p.on('error', e => {
          if (id !== run || p !== peer || over) return;
          if (e.type === 'browser-incompatible') fail('This browser can’t make video calls. Try Chrome or Safari.');
          else if (e.type === 'peer-unavailable') dial.dead?.();
          else if (!service) { p.destroy(); again(); }
        });
        clearTimeout(trying); trying = setTimeout(() => { if (!service) { p.destroy(); again(); } }, 12000);
      }
      join();
    });
  }
  // Back from another app: a phone may show its line as open when it is dead, so make a fresh one.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = now(); return; }
    const p = peer; if (!p || p.destroyed || !net.role) return; net.heard = now();
    if (now() - hiddenAt > 3 && p.open && !net.live) { try { p.disconnect(); } catch {} } setTimeout(() => revive(p), 200);
  });
  addEventListener('online', () => setTimeout(() => revive(peer), 500));
  function drop() { micRaw?.getTracks().forEach(t => t.stop()); micRaw = mic = gain = null; net.want = undefined; net.hasMic = false; }
  net.leave = () => {
    if (net.live) net.send({ k: 'bye' });
    run++; bail?.(); bail = null; clearInterval(beat); clearTimeout(wait); const p = peer, c = call; peer = conn = call = ears = null; net.live = false; net.away = false; net.role = null; net.code = '';
    drop(); setTimeout(() => { try { c?.close(); } catch {} try { p?.destroy(); } catch {} }, 150); on.farStream(null);
  };
  net.quiet = () => net.live && now() - net.heard > 2.5;
  addEventListener('pagehide', () => { if (net.live) net.send({ k: 'bye' }); });
  return net;
}
