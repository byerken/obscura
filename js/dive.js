/* Obscura "plunge": the answer reveal.
 * Your answer launches into deep space. Every rarity zone it passes gets a ping and a beat of suspense;
 * the rarer the answer, the farther it flies before it lands. Moon (384,400 km) … Quasar (12.9 billion light-years).
 */
(function (root) {
  'use strict';
  const KM_LY = 9.4607e12;
  const Z = [
    { name: 'Launch', km: 100 },
    { key: 'moon', name: 'Moon', km: 384400, where: 'Lunar orbit', col: '#c7cfe2',
      lines: ['The obvious one. Everybody said that.', 'Safe and sound.', 'A classic for a reason.', 'Everyone\'s first thought.'] },
    { key: 'planet', name: 'Planet', km: 4.5e9, where: 'Past the outer planets', col: '#4fd1c5',
      lines: ['Solid pick.', 'Not bad at all.', 'Getting somewhere.', 'Respectable orbit.'] },
    { key: 'star', name: 'Star', km: 4.0e13, where: 'Interstellar space', col: '#f6c945',
      lines: ['Rare find!', 'Now we\'re exploring!', 'Few people get this far.', 'Bright idea!'] },
    { key: 'nebula', name: 'Nebula', km: 1.27e16, where: 'Deep sky', col: '#d46bff',
      lines: ['Deep cut!!', 'Where did that come from?!', 'Seriously obscure!', 'Lost in the nebula!'] },
    { key: 'quasar', name: 'Quasar', km: 1.22e23, where: 'The edge of the universe', col: '#6ef0ff',
      lines: ['ONE IN A BILLION!!!', 'Galaxy brain!', 'Off the charts!', 'Nobody saw that coming!'] },
  ];
  const PTS = [0, 10, 25, 50, 75, 100];
  const cfg = { sound: () => true, calm: () => false };
  let busy = null;

  // ---------- helpers ----------
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const easeInOut = u => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const easeOut = u => 1 - Math.pow(1 - u, 3);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function vibrate(p) { try { const ua = navigator.userActivation; if (navigator.vibrate && (!ua || ua.hasBeenActive)) navigator.vibrate(p); } catch (e) { /* no haptics */ } }

  // distance shown for a gauge position g in [0,1] (each fifth is one zone; log-scale inside a zone)
  function kmAt(g) {
    const seg = clamp(g, 0, 1) * 5, i = Math.min(4, Math.floor(seg)), f = seg - i;
    const a = Math.log10(Z[i].km), b = Math.log10(Z[i + 1].km);
    return Math.pow(10, a + (b - a) * f);
  }
  function fmtDist(km) {
    if (km < 1e6) return Math.round(km).toLocaleString('en-US') + ' km';
    if (km < 1e9) return (km / 1e6).toFixed(1) + ' million km';
    if (km < 1e12) return (km / 1e9).toFixed(1) + ' billion km';
    const ly = km / KM_LY;
    if (ly < 10) return ly.toFixed(2) + ' light-years';
    if (ly < 1e6) return Math.round(ly).toLocaleString('en-US') + ' light-years';
    if (ly < 1e9) return (ly / 1e6).toFixed(1) + ' million light-years';
    return (ly / 1e9).toFixed(1) + ' billion light-years';
  }

  // ---------- sound ----------
  let ac = null, noiseBuf = null;
  function audio() {
    if (!cfg.sound()) return null;
    try {
      ac = ac || new (root.AudioContext || root.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      if (!noiseBuf) {
        noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      return ac;
    } catch (e) { return null; }
  }
  function tone(freq, at, dur, type, vol, slideTo) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + (at || 0);
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.08, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  // rising whoosh + engine hum for the whole flight; returns a stop() function
  function flightSound(ms) {
    const a = audio(); if (!a) return () => {};
    const t = a.currentTime, d = ms / 1000;
    const src = a.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(2600, t + d);
    const g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.25); g.gain.setValueAtTime(0.05, t + d);
    src.connect(bp); bp.connect(g); g.connect(a.destination); src.start(t);
    const o = a.createOscillator(), og = a.createGain(), lp = a.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(55, t); o.frequency.exponentialRampToValueAtTime(110, t + d);
    lp.type = 'lowpass'; lp.frequency.value = 500;
    og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.035, t + 0.3);
    o.connect(lp); lp.connect(og); og.connect(a.destination); o.start(t);
    return () => {
      const n = a.currentTime;
      g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.exponentialRampToValueAtTime(0.0001, n + 0.25);
      og.gain.cancelScheduledValues(n); og.gain.setValueAtTime(og.gain.value, n); og.gain.exponentialRampToValueAtTime(0.0001, n + 0.25);
      src.stop(n + 0.3); o.stop(n + 0.3);
    };
  }
  const NOTES = [0, 523.25, 659.25, 783.99, 987.77, 1318.5];
  function zonePing(k) { tone(NOTES[k], 0, 0.22, 'triangle', 0.09); tone(NOTES[k] * 2, 0.05, 0.16, 'sine', 0.03); }
  function landSound(t) {
    if (t === 1) { tone(392, 0, 0.18, 'sine', 0.09, 330); tone(523, 0.08, 0.3, 'triangle', 0.07); return; }
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093];
    const n = [0, 1, 2, 3, 4, 6, 7][t];
    for (let i = 0; i < n; i++) tone(chord[i], i * 0.07, 0.5 + t * 0.12, i % 2 ? 'sine' : 'triangle', 0.07);
    if (t >= 4) { tone(130.8, 0, 0.9, 'sawtooth', 0.04, 65); tone(chord[2] * 2, 0.45, 0.9, 'sine', 0.05); }
    if (t === 5) {
      const a = audio();
      if (a) { // sparkle
        for (let i = 0; i < 14; i++) tone(2000 + Math.random() * 2400, 0.35 + i * 0.05, 0.12, 'sine', 0.025);
      }
      tone(1046.5, 0.6, 1.4, 'triangle', 0.05); tone(1318.5, 0.6, 1.4, 'triangle', 0.04); tone(1567.98, 0.6, 1.4, 'triangle', 0.04);
    }
  }
  function missSound() { tone(300, 0, 0.35, 'sawtooth', 0.05, 110); tone(160, 0.25, 0.4, 'sine', 0.06, 70); }
  function countTick(i) { tone(1400 + i * 40, 0, 0.03, 'square', 0.015); }

  // ---------- canvas: warp starfield + particles ----------
  function makeScene(canvas) {
    const x = canvas.getContext('2d');
    const dpr = Math.min(2, root.devicePixelRatio || 1);
    let w, h, cx, cy;
    function size() {
      w = canvas.width = innerWidth * dpr; h = canvas.height = innerHeight * dpr;
      canvas.style.width = innerWidth + 'px'; canvas.style.height = innerHeight + 'px';
      cx = w / 2; cy = h * 0.42;
    }
    size();
    const N = Math.round(clamp(innerWidth * innerHeight / 3500, 120, 420));
    const stars = Array.from({ length: N }, () => ({ x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2, z: Math.random(), pz: 0 }));
    const parts = [];
    let speed = 0.002, tint = '#c7cfe2', flash = 0;
    function frame() {
      x.fillStyle = 'rgba(3,5,14,0.38)';
      x.fillRect(0, 0, w, h);
      const sc = Math.max(w, h) * 0.55;
      x.lineCap = 'round';
      for (const s of stars) {
        s.pz = s.z;
        s.z -= speed;
        if (s.z <= 0.02) { s.x = (Math.random() - 0.5) * 2; s.y = (Math.random() - 0.5) * 2; s.z = 1; s.pz = 1; continue; }
        const px = cx + (s.x / s.z) * sc, py = cy + (s.y / s.z) * sc;
        const ox = cx + (s.x / s.pz) * sc, oy = cy + (s.y / s.pz) * sc;
        if (px < -50 || px > w + 50 || py < -50 || py > h + 50) { s.z = 1; s.pz = 1; continue; }
        const b = 1 - s.z;
        x.strokeStyle = b > 0.6 ? '#ffffff' : tint;
        x.globalAlpha = clamp(b * 1.4, 0.15, 1);
        x.lineWidth = (0.6 + b * 2.2) * dpr;
        x.beginPath(); x.moveTo(ox, oy); x.lineTo(px, py); x.stroke();
      }
      x.globalAlpha = 1;
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.x += p.vx; p.y += p.vy; p.vx *= p.drag; p.vy *= p.drag; p.vy += p.g; p.life -= p.decay;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        x.globalAlpha = clamp(p.life, 0, 1);
        x.fillStyle = p.c;
        if (p.star) { drawStar(p.x, p.y, p.s * dpr); } else { x.beginPath(); x.arc(p.x, p.y, p.s * dpr, 0, 6.283); x.fill(); }
      }
      x.globalAlpha = 1;
      if (flash > 0) { x.fillStyle = `rgba(255,255,255,${flash})`; x.fillRect(0, 0, w, h); flash *= 0.86; if (flash < 0.01) flash = 0; }
    }
    function drawStar(px, py, r) {
      x.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; x.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); }
      x.closePath(); x.fill();
    }
    function burst(tier, col) {
      const n = [16, 26, 46, 80, 130, 200][tier] || 20;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283, v = (2 + Math.random() * (3 + tier * 2.2)) * dpr;
        parts.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.955, g: 0.02 * dpr, life: 1 + Math.random() * 0.6, decay: 0.012 + Math.random() * 0.01,
          c: Math.random() < 0.25 ? '#ffffff' : col, s: 1.2 + Math.random() * (1.5 + tier * 0.5), star: tier >= 3 && Math.random() < 0.35 });
      }
      if (tier >= 4) flash = tier === 5 ? 0.85 : 0.35;
    }
    function fizzle() {
      for (let i = 0; i < 14; i++) { const a = Math.random() * 6.283, v = (0.5 + Math.random() * 1.5) * dpr; parts.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.94, g: 0.05 * dpr, life: 0.8, decay: 0.02, c: '#8c8fa3', s: 1.5 }); }
    }
    return { frame, size, burst, fizzle, set speed(v) { speed = v; }, set tint(c) { tint = c; } };
  }

  // ---------- the overlay ----------
  function build(o) {
    const el = document.createElement('div');
    el.className = 'dive';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Answer result');
    el.innerHTML = `<canvas class="dv-canvas" aria-hidden="true"></canvas>
      <div class="dv-gauge" aria-hidden="true"><div class="dv-track"><div class="dv-fill"></div><i class="dv-probe"></i></div>
        <ol>${[1, 2, 3, 4, 5].map(k => `<li class="t${k}" style="top:${k * 20}%"><i class="shape"></i><span>${Z[k].name}</span></li>`).join('')}</ol></div>
      <div class="dv-center">
        <div class="dv-answer">${esc(o.name || o.text || '')}</div>
        <div class="dv-dist">0 km</div>
        <div class="dv-zone">Launching…</div>
        <div class="dv-land" hidden></div>
      </div>
      <div class="dv-hint">tap to skip</div>
      <div class="sr-only" aria-live="assertive"></div>`;
    document.body.appendChild(el);
    return el;
  }

  async function play(o) {
    if (busy) { busy.skip(true); await busy.done; }
    const calm = cfg.calm();
    const tier = o.miss ? 0 : clamp(o.tier | 0, 1, 5);
    const el = build(o);
    const q = s => el.querySelector(s);
    const scene = calm ? null : makeScene(q('.dv-canvas'));
    const state = { skip: false, landed: false, closing: false };
    let resolveDone;
    const done = new Promise(r => { resolveDone = r; });
    const ctl = { done, skip(force) { if (state.landed || force) state.closing = true; state.skip = true; } };
    busy = ctl;
    const onKey = e => { if (['Enter', ' ', 'Escape'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); ctl.skip(); } };
    el.addEventListener('pointerdown', () => ctl.skip());
    document.addEventListener('keydown', onKey, true);
    const onResize = () => scene && scene.size();
    root.addEventListener('resize', onResize);

    let raf = 0, g = 0, vel = 0;
    const loop = () => {
      q('.dv-probe').style.top = (g * 100) + '%';
      q('.dv-fill').style.height = (g * 100) + '%';
      q('.dv-dist').textContent = fmtDist(kmAt(g));
      if (scene) { scene.speed = 0.004 + vel * 0.05; scene.frame(); }
      raf = requestAnimationFrame(loop);
    };
    requestAnimationFrame(() => el.classList.add('in'));
    raf = requestAnimationFrame(loop);

    const zoneEl = q('.dv-zone');
    const setZone = (k, txt) => {
      zoneEl.textContent = txt;
      zoneEl.style.color = k ? Z[k].col : '';
      zoneEl.classList.remove('pop'); void zoneEl.offsetWidth; zoneEl.classList.add('pop');
    };

    // ---- flight ----
    if (tier === 0) {
      setZone(0, o.timeUp ? 'Time\'s up…' : 'Launching…');
      const stop = flightSound(700);
      await animate(450, u => { g = 0.09 * easeOut(u); vel = 0.3 * (1 - u); }, state, calm);
      stop(); missSound();
      if (scene) scene.fizzle();
      el.classList.add('shake-s');
      await animate(500, u => { g = 0.09 * (1 - easeInOut(u)); vel = 0; }, state, calm);
    } else {
      await wait(calm ? 80 : 260);
      const hop = k => (calm ? 160 : 360 + k * 55 + (k === tier ? 160 : 0));
      const total = [...Array(tier)].reduce((n, _, i) => n + hop(i + 1) + (calm ? 40 : 170), 0);
      const stop = flightSound(total);
      for (let k = 1; k <= tier; k++) {
        const from = (k - 1) / 5, to = k / 5;
        setZone(k - 1, k === 1 ? 'Leaving orbit…' : 'Going deeper…');
        if (scene) scene.tint = Z[k].col;
        el.style.setProperty('--zc', Z[k].col);
        await animate(hop(k), u => { const e = k === tier ? easeOut(u) : easeInOut(u); g = from + (to - from) * e; vel = k === tier ? (1 - u) : Math.sin(u * Math.PI) * (0.6 + k * 0.1); }, state, calm);
        g = to; vel = 0.05;
        q(`.dv-gauge li.t${k}`).classList.add('hit');
        el.dataset.zone = k;
        if (k < tier) {
          zonePing(k); vibrate(12);
          setZone(k, `${Z[k].name} ✓`);
          await wait(state.skip ? 0 : calm ? 40 : 170);
        }
      }
      stop();
    }

    // ---- landing ----
    state.landed = true;
    vel = 0;
    const land = q('.dv-land');
    const pts = o.pts != null ? o.pts : PTS[tier];
    if (tier === 0) {
      setZone(0, '');
      land.innerHTML = `<div class="dv-tier t0"><span class="dv-name">${o.timeUp ? 'Time\'s up' : 'No signal'}</span></div>
        <div class="dv-line">${esc(o.reason || (o.timeUp ? 'No answer locked in this round.' : 'No valid answer this round.'))}</div>`;
      vibrate([30, 40, 30]);
    } else {
      const zz = Z[tier];
      setZone(tier, zz.where);
      el.classList.add('landed'); el.dataset.tier = tier;
      if (scene) scene.burst(tier, zz.col);
      landSound(tier);
      vibrate(tier >= 5 ? [40, 30, 40, 30, 120] : tier >= 4 ? [30, 30, 80] : tier >= 3 ? [40] : [15]);
      if (!calm && tier >= 4) el.classList.add(tier === 5 ? 'shake-l' : 'shake-m');
      const extras = [];
      if (o.firstEver) extras.push(`<span class="dv-chip gold">✦ Your first ${zz.name}!</span>`);
      if (o.streak >= 2) extras.push(`<span class="dv-chip hot">🔥 Deep streak ×${o.streak}</span>`);
      if (o.taxed) extras.push('<span class="dv-chip">spelling tax</span>');
      if (o.fixed && o.text && !o.taxed) extras.push(`<span class="dv-chip">you typed “${esc(o.text)}”</span>`);
      land.innerHTML = `<div class="dv-tier t${tier}"><i class="shape"></i><span class="dv-name">${[...zz.name.toUpperCase()].map((c, i) => `<b style="animation-delay:${i * 45}ms">${c}</b>`).join('')}</span></div>
        <div class="dv-pts t${tier}">+<span>0</span></div>
        <div class="dv-line">${esc(pick(zz.lines))}</div>
        ${extras.length ? `<div class="dv-extras">${extras.join('')}</div>` : ''}`;
      // points count-up
      const span = land.querySelector('.dv-pts span');
      const steps = Math.min(12, Math.max(4, Math.round(pts / 8)));
      (async () => { for (let i = 1; i <= steps; i++) { await wait(calm ? 10 : 38); span.textContent = Math.round(pts * i / steps); if (!calm) countTick(i); } })();
    }
    land.hidden = false;
    q('.sr-only').textContent = tier ? `${Z[tier].name}: ${o.name}, plus ${pts} points.` : 'No valid answer.';
    q('.dv-hint').textContent = 'tap to continue';

    const hold = tier === 0 ? 1100 : [0, 1200, 1350, 1700, 2100, 2700][tier];
    state.skip = false;
    const t0 = performance.now();
    await new Promise(r => { const iv = setInterval(() => { if (state.skip || performance.now() - t0 > hold) { clearInterval(iv); r(); } }, 40); });

    // ---- close ----
    el.classList.add('out');
    await wait(calm ? 60 : 280);
    cancelAnimationFrame(raf);
    document.removeEventListener('keydown', onKey, true);
    root.removeEventListener('resize', onResize);
    el.remove();
    if (busy === ctl) busy = null;
    resolveDone();
    return done;
  }

  function animate(ms, step, state, calm) {
    return new Promise(res => {
      const t0 = performance.now();
      const f = () => {
        const u = state.skip ? 1 : clamp((performance.now() - t0) / ms, 0, 1);
        step(u);
        if (u >= 1) res(); else requestAnimationFrame(f);
      };
      if (calm) { step(1); setTimeout(res, Math.min(ms, 120)); } else requestAnimationFrame(f);
    });
  }

  /** Quick celebration that doesn't block play (fuse mode, bonuses). */
  function pop(o) {
    const tier = clamp(o.tier | 0, 0, 5);
    const el = document.createElement('div');
    el.className = `dv-pop t${tier}`;
    el.innerHTML = `${tier ? '<i class="shape"></i>' : ''}<b>${esc(o.label || (tier ? Z[tier].name : ''))}</b>${o.pts ? `<span>+${o.pts}</span>` : ''}`;
    document.body.appendChild(el);
    if (o.sound !== false) { if (tier) zonePing(tier); if (tier >= 3) setTimeout(() => landSound(Math.min(tier, 4) - 1), 60); }
    vibrate(tier >= 4 ? [20, 30, 40] : 15);
    setTimeout(() => el.remove(), 1500);
  }

  root.Dive = { configure(c) { Object.assign(cfg, c); }, play, pop, active: () => !!busy, zones: Z };
})(window);
