/* Obscura party arena: players sit in a ring around Blorb, a cosmic critter who swells up as the clock runs down
 * and fires a goo blob at whoever runs out of time. Purely visual: the game logic lives in game.js. */
(function (root) {
  'use strict';
  const cfg = { sound: () => true, calm: () => false };
  const A = { el: null, seats: new Map(), key: '', f: 0, target: 0, hold: 0, look: null, lookAt: 0, crossed: 0, me: null, w: 0, h: 0 };

  // ---------- sound ----------
  let ac = null;
  function audio() {
    if (!cfg.sound()) return null;
    try { ac = ac || new (root.AudioContext || root.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; }
  }
  function tone(freq, at, dur, type, vol, slide) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + (at || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.06, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(at, dur, vol, freq) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + (at || 0);
    const b = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = a.createBufferSource(); s.buffer = b;
    const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq || 900;
    const g = a.createGain(); g.gain.value = vol || 0.15;
    s.connect(f); f.connect(g); g.connect(a.destination); s.start(t);
  }
  const snd = {
    squeak(k) { tone(300 + k * 140, 0, 0.16, 'triangle', 0.05, 420 + k * 180); },
    shoot() { tone(220, 0, 0.25, 'sine', 0.12, 60); noise(0, 0.18, 0.12, 1400); },
    splat() { noise(0, 0.35, 0.22, 700); tone(140, 0, 0.3, 'sawtooth', 0.04, 50); },
    phew() { noise(0, 0.6, 0.06, 2500); tone(500, 0, 0.5, 'sine', 0.04, 200); },
    pass() { tone(880, 0, 0.08, 'sine', 0.04, 1320); },
  };
  function vibrate(p) { try { const ua = navigator.userActivation; if (navigator.vibrate && (!ua || ua.hasBeenActive)) navigator.vibrate(p); } catch (e) { /* none */ } }

  // ---------- creature: a pixel sprite, one SVG unit = one pixel ----------
  const R = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w || 1}" height="${h || 1}" class="${c}"/>`;
  const MOUTH = {
    smile: R(-3, 3, 1, 1, 'm') + R(3, 3, 1, 1, 'm') + R(-2, 4, 5, 1, 'm'),
    flat: R(-2, 4, 5, 1, 'm'),
    strain: [-3, -2, -1, 0, 1, 2, 3].map((x, i) => R(x, i % 2 ? 3 : 4, 1, 1, 'm')).join(''),
    open: R(-2, 2, 5, 1, 'm') + R(-3, 3, 1, 3, 'm') + R(3, 3, 1, 3, 'm') + R(-2, 6, 5, 1, 'm') + R(-2, 3, 5, 3, 'mi'),
    grin: R(-4, 2, 9, 1, 'm') + R(-4, 3, 1, 2, 'm') + R(4, 3, 1, 2, 'm') + R(-3, 5, 7, 1, 'm') + R(-3, 3, 7, 2, 'mi') + R(-3, 3, 7, 1, 'tt'),
  };
  const BROWS = {
    calm: R(-8, -8, 4, 1, 'm') + R(4, -8, 4, 1, 'm'),
    worried: R(-8, -7, 2, 1, 'm') + R(-6, -8, 2, 1, 'm') + R(6, -7, 2, 1, 'm') + R(4, -8, 2, 1, 'm'),
    angry: R(-8, -9, 2, 1, 'm') + R(-6, -8, 2, 1, 'm') + R(6, -9, 2, 1, 'm') + R(4, -8, 2, 1, 'm'),
  };
  let SPRITE = '';
  function sprite() {
    if (SPRITE) return SPRITE;
    let out = '';
    // ground shadow, antennae, feet (drawn first so the body overlaps them)
    out += R(-10, 14, 20, 1, 'sh') + R(-7, 15, 14, 1, 'sh');
    [[-4, -12], [-5, -13], [-5, -14], [-6, -15], [-7, -16]].forEach(([x, y]) => { out += R(x, y, 1, 1, 'a') + R(-x - 1, y, 1, 1, 'a'); });
    out += R(-10, -19, 3, 3, 'o') + R(-9, -18, 1, 1, 'orb') + R(7, -19, 3, 3, 'o') + R(8, -18, 1, 1, 'orb');
    out += R(-10, -18, 1, 1, 'orb') + R(-9, -19, 1, 1, 'orb') + R(8, -19, 1, 1, 'orb') + R(9, -18, 1, 1, 'orb');
    out += R(-9, 10, 6, 4, 'o') + R(-8, 10, 4, 3, 'd') + R(3, 10, 6, 4, 'o') + R(4, 10, 4, 3, 'd');
    // body: run-length rows of outline / light / base / dark pixels
    const rad = 12.6;
    for (let y = -13; y <= 12; y++) {
      let run = null;
      const flush = () => { if (run) { out += R(run.x, y, run.w, 1, run.c); run = null; } };
      for (let x = -13; x <= 13; x++) {
        const d = Math.hypot(x + 0.5, y + 0.5);
        let c = null;
        if (d <= rad) {
          const sh = (x + 0.5 + (y + 0.5) * 1.2) / (rad * 1.6);
          c = d > rad - 1.3 ? 'o' : sh < -0.38 ? 'l' : sh > 0.32 || d > rad - 2.4 && sh > 0 ? 'd' : 'b';
          if ((x / 7) ** 2 + ((y - 6) / 4.5) ** 2 < 1 && c !== 'o') c = 'bl';
        }
        if (c && run && run.c === c) run.w++;
        else { flush(); if (c) run = { x, w: 1, c }; }
      }
      flush();
    }
    out += R(-7, -9, 2, 1, 'hl') + R(-8, -8, 1, 2, 'hl');
    out += R(-10, -3, 1, 1, 'd') + R(9, -5, 1, 1, 'd') + R(7, 8, 2, 1, 'd');
    // cheeks, eyes
    out += R(-11, 1, 2, 1, 'ck') + R(9, 1, 2, 1, 'ck');
    for (const ex of [-8, 3]) {   // rounded eyes: 3-5-5-5-3 pixel rows with a dark rim underneath
      out += R(ex + 1, -6, 3, 1, 'ew') + R(ex, -5, 5, 4, 'ew') + R(ex + 1, -1, 3, 1, 'ew');
      out += R(ex + 1, 0, 3, 1, 'd') + R(ex - 1, -5, 1, 4, 'd') + R(ex + 5, -5, 1, 4, 'd');
    }
    SPRITE = out;
    return out;
  }
  function creatureSVG() {
    return `<svg class="cr" viewBox="-15 -21 30 38" shape-rendering="crispEdges" aria-hidden="true">
      <g class="cr-all">
        ${sprite()}
        <g class="cr-pupil">${R(-7, -4, 2, 3, 'pp')}${R(4, -4, 2, 3, 'pp')}${R(-7, -4, 1, 1, 'ew')}${R(4, -4, 1, 1, 'ew')}</g>
        <g class="cr-brows">${BROWS.calm}</g>
        <g class="cr-mouth">${MOUTH.smile}</g>
        <g class="cr-vein">${R(-12, -4, 1, 1, 'vn')}${R(-11, -3, 1, 1, 'vn')}${R(-12, -2, 1, 1, 'vn')}${R(11, -2, 1, 1, 'vn')}${R(10, -1, 1, 1, 'vn')}${R(11, 0, 1, 1, 'vn')}</g>
        <g class="cr-sweat">${R(11, -10, 1, 1, 'sw')}${R(10, -9, 3, 2, 'sw')}</g>
      </g>
    </svg>`;
  }

  function build(el) {
    A.el = el;
    el.innerHTML = `<div class="ar-ring" aria-hidden="true"></div><div class="ar-creature">${creatureSVG()}</div><div class="ar-seats"></div><div class="ar-fx"></div>`;
    A.cr = el.querySelector('.ar-creature');
    A.svg = el.querySelector('.cr');
    A.all = el.querySelector('.cr-all');
    A.pupils = el.querySelector('.cr-pupil');
    A.mouth = el.querySelector('.cr-mouth');
    A.brows = el.querySelector('.cr-brows');
    A.ring = el.querySelector('.ar-ring');
    A.seatsEl = el.querySelector('.ar-seats');
    A.fx = el.querySelector('.ar-fx');
    A.seats = new Map(); A.key = '';
    root.addEventListener('resize', () => layout());
  }

  // ---------- seats ----------
  function layout() {
    if (!A.el || A.el.hidden) return;
    const r = A.el.getBoundingClientRect();
    A.w = r.width; A.h = r.height;
    const ids = [...A.seats.keys()];
    const n = ids.length;
    // rotate the ring so you sit at the bottom, nearest your answer box
    const mi = Math.max(0, ids.indexOf(A.me));
    const rx = Math.max(60, A.w / 2 - 54), ry = Math.max(60, A.h / 2 - 46);
    const ringKey = Math.round(rx) + 'x' + Math.round(ry);
    if (A.ring && A.ring.dataset.k !== ringKey) {
      A.ring.dataset.k = ringKey;
      const n = Math.max(24, Math.round(Math.PI * (rx + ry) / 18));
      let html = '';
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; html += `<i style="left:${Math.round(A.w / 2 + Math.cos(a) * rx)}px;top:${Math.round(A.h / 2 + Math.sin(a) * ry)}px"></i>`; }
      A.ring.innerHTML = html;
    }
    ids.forEach((id, i) => {
      const a = Math.PI / 2 + ((i - mi) / Math.max(1, n)) * Math.PI * 2;
      const s = A.seats.get(id);
      s.x = A.w / 2 + Math.cos(a) * rx; s.y = A.h / 2 + Math.sin(a) * ry;
      s.el.style.left = s.x + 'px'; s.el.style.top = s.y + 'px';
    });
  }

  /** Re-render seats from a game view. avatar(p) returns avatar HTML. */
  function update(el, v, avatar) {
    if (A.el !== el) build(el);
    A.me = v.me; A.v = v;
    const ps = v.players.filter(p => p.connected || (v.mode === 'fuse' && !p.spectator && p.score) || p.out);
    const key = ps.map(p => p.id).join(',') + '|' + v.me;
    if (key !== A.key) {
      A.key = key;
      const keep = new Map();
      for (const p of ps) {
        let s = A.seats.get(p.id);
        if (!s) { s = { el: document.createElement('div'), sig: '' }; s.el.className = 'seat'; s.el.dataset.pid = p.id; }
        keep.set(p.id, s);
      }
      A.seatsEl.innerHTML = '';
      for (const [, s] of keep) A.seatsEl.appendChild(s.el);
      A.seats = keep;
      requestAnimationFrame(layout);
      layout();
    }
    const rows = v.reveal ? new Map(v.reveal.rows.map(r => [r.pid, r])) : null;
    for (const p of ps) {
      const s = A.seats.get(p.id);
      const turn = v.phase === 'fuse' && v.fuse && v.fuse.turn === p.id;
      let badge = '', sub = '';
      if (v.mode === 'fuse') {
        const lives = Math.max(0, p.lives), max = v.s.lives;
        sub = p.out ? 'out' : '<span class="hearts">' + '♥'.repeat(lives) + '<i>' + '♥'.repeat(Math.max(0, max - lives)) + '</i></span>';
      } else {
        sub = String(p.score);
        if (v.phase === 'answer') badge = p.done ? '<span class="seat-badge ok" title="Locked in">✓</span>' : '<span class="seat-badge think">…</span>';
        if (v.phase === 'reveal' && rows && rows.get(p.id)) {
          const r = rows.get(p.id);
          badge = r.answer ? `<span class="seat-badge t${r.tier}" title="${esc(r.answer)}"><i class="shape"></i></span>` : r.appeal ? '<span class="seat-badge">⚖</span>' : '';
        }
      }
      const cls = `seat ${p.id === v.me ? 'me' : ''} ${turn ? 'turn' : ''} ${p.out ? 'out' : ''} ${p.done && v.phase === 'answer' ? 'done' : ''} ${p.connected ? '' : 'gone'} ${s.hit ? 'hit' : ''}`;
      const html = `<div class="seat-av">${avatar(p)}${badge}${s.splat ? '<span class="splat"></span>' : ''}</div><div class="seat-name">${esc(p.name)}${p.id === v.me ? ' <b>(you)</b>' : ''}</div><div class="seat-sub">${sub}</div>`;
      if (s.sig !== cls + html) { s.sig = cls + html; s.el.className = cls; s.el.innerHTML = html; }
    }
  }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- per-frame animation ----------
  function frame(target, t) {
    if (!A.el || A.el.hidden) return;
    const v = A.v;
    if (!A.hold) A.target = target;
    const k = A.target < A.f ? 0.07 : 0.25;
    A.f += (A.target - A.f) * k;
    const f = A.f, calm = cfg.calm();
    // creak sounds as it swells past thresholds
    const th = [0.5, 0.7, 0.85, 0.95];
    let c = th.filter(x => f >= x).length;
    if (c > A.crossed && !A.hold) { snd.squeak(c); if (c >= 3) vibrate(10); }
    A.crossed = f < 0.3 ? 0 : Math.max(A.crossed, c);
    const breathe = calm ? 0 : Math.sin(t / 420) * 0.025 * (1 - f);
    const scale = 0.72 + 0.95 * Math.pow(f, 1.15) + breathe;
    const hue = 168 - 168 * Math.min(1, f * 1.05);
    let sx = 0, sy = 0;
    if (!calm && f > 0.62) { const amp = (f - 0.62) * 16; sx = (Math.random() - 0.5) * amp; sy = (Math.random() - 0.5) * amp; }
    // who to look at: the fuse holder, or (classic) cycle through people still thinking
    let look = null;
    if (v && v.phase === 'fuse' && v.fuse) look = v.fuse.turn;
    else if (v && v.phase === 'answer') {
      const waiting = v.players.filter(p => p.connected && !p.done).map(p => p.id);
      if (waiting.length) { if (!waiting.includes(A.look) || t - A.lookAt > 1400) { A.look = waiting[Math.floor(Math.random() * waiting.length)]; A.lookAt = t; } look = A.look; }
    }
    if (A.aim) look = A.aim;
    let lx = 0, ly = 0;
    const s = look && A.seats.get(look);
    if (s && A.w) { const dx = s.x - A.w / 2, dy = s.y - A.h / 2, d = Math.hypot(dx, dy) || 1; lx = dx / d; ly = dy / d; }
    A.cr.style.transform = `translate(calc(-50% + ${Math.round(sx + lx * 6 * (1 + f))}px), calc(-50% + ${Math.round(sy + ly * 5)}px)) scale(${(Math.round(scale * 20) / 20).toFixed(2)})`;
    A.svg.style.setProperty('--h', hue.toFixed(0));
    const px = Math.max(-1, Math.min(1, Math.round(lx * 1.4))), py = Math.max(-1, Math.min(1, Math.round(ly * 1.4)));
    const pk = px + ',' + py + (f > 0.7 ? 's' : '');
    if (A.pupils.dataset.k !== pk) { A.pupils.dataset.k = pk; A.pupils.setAttribute('transform', `translate(${px},${py})`); }
    const mood = A.mood || (f < 0.4 ? 'smile' : f < 0.72 ? 'flat' : 'strain');
    if (A.mouth.dataset.m !== mood) { A.mouth.dataset.m = mood; A.mouth.innerHTML = MOUTH[mood]; }
    const brow = mood === 'strain' || mood === 'open' ? 'angry' : f > 0.4 ? 'worried' : 'calm';
    if (A.brows.dataset.b !== brow) { A.brows.dataset.b = brow; A.brows.innerHTML = BROWS[brow]; }
    A.el.classList.toggle('sweaty', f > 0.55);
    A.el.classList.toggle('veiny', f > 0.8);
  }

  // ---------- events ----------
  async function shoot(pids, label) {
    if (!A.el || A.el.hidden) return;
    pids = pids.filter(id => A.seats.has(id));
    if (!pids.length) return;
    A.hold = 1; A.target = Math.max(A.f, 0.95);
    for (const id of pids) {
      const s = A.seats.get(id);
      A.aim = id; A.mood = 'open';
      await wait(cfg.calm() ? 50 : 260);
      snd.shoot();
      const goo = document.createElement('div');
      goo.className = 'ar-goo';
      A.fx.appendChild(goo);
      const x0 = A.w / 2, y0 = A.h / 2 + 10, mx = (x0 + s.x) / 2, my = Math.min(y0, s.y) - 40;
      if (goo.animate && !cfg.calm()) {
        await Promise.race([wait(420), goo.animate([
          { transform: `translate(${x0}px,${y0}px) scale(.4)` },
          { transform: `translate(${mx}px,${my}px) scale(1.25)`, offset: 0.5 },
          { transform: `translate(${s.x}px,${s.y}px) scale(1)` },
        ], { duration: 360, easing: 'cubic-bezier(.35,.1,.65,1)' }).finished.catch(() => {})]);
      }
      goo.remove();
      snd.splat();
      if (id === A.me) vibrate([60, 40, 90]);
      s.hit = true; s.splat = true;
      s.el.classList.add('hit');
      const av = s.el.querySelector('.seat-av');
      if (av && !av.querySelector('.splat')) av.insertAdjacentHTML('beforeend', '<span class="splat"></span>');
      const fl = document.createElement('div');
      fl.className = 'ar-float'; fl.textContent = label || 'Too slow!';
      fl.style.left = s.x + 'px'; fl.style.top = (s.y - 40) + 'px';
      A.fx.appendChild(fl); setTimeout(() => fl.remove(), 1600);
      setTimeout(() => { s.hit = false; s.el.classList.remove('hit'); }, 700);
      setTimeout(() => { s.splat = false; const sp = s.el.querySelector('.splat'); if (sp) sp.remove(); s.sig = ''; }, 3200);
      A.mood = 'grin';
      await wait(160);
    }
    A.aim = null;
    await wait(500);
    A.mood = null; A.hold = 0; A.target = 0; A.f = Math.min(A.f, 0.9);
    snd.phew();
  }
  function phew() { if (!A.el || A.el.hidden) return; A.hold = 0; A.target = 0; A.mood = 'smile'; snd.phew(); setTimeout(() => { A.mood = null; }, 900); }
  function pass(pid) {
    const s = A.seats.get(pid); if (!s) return;
    snd.pass();
    s.el.classList.remove('saved'); void s.el.offsetWidth; s.el.classList.add('saved');
    A.f = Math.max(0, A.f - 0.5);
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));

  root.Arena = { configure(c) { Object.assign(cfg, c); }, update, frame, shoot, phew, pass, layout };
})(window);
