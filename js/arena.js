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

  // ---------- creature ----------
  const MOUTH = {
    smile: 'M-15,16 Q0,30 15,16',
    flat: 'M-12,22 Q0,21 12,22',
    strain: 'M-13,25 Q0,13 13,25',
    open: 'M-13,14 Q0,44 13,14 Q0,22 -13,14 Z',
    grin: 'M-18,12 Q0,38 18,12 Q0,20 -18,12 Z',
  };
  function creatureSVG() {
    return `<svg class="cr" viewBox="-110 -110 220 220" aria-hidden="true">
      <defs><radialGradient id="crGrad" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"></stop><stop offset=".32" class="s1"></stop><stop offset="1" class="s2"></stop></radialGradient></defs>
      <g class="cr-all">
        <g class="cr-ant"><path d="M-20,-46 Q-30,-74 -46,-84" /><path d="M20,-46 Q30,-74 46,-84" /><circle class="cr-orb" cx="-47" cy="-86" r="8" /><circle class="cr-orb" cx="47" cy="-86" r="8" /></g>
        <ellipse class="cr-foot" cx="-26" cy="52" rx="15" ry="9" /><ellipse class="cr-foot" cx="26" cy="52" rx="15" ry="9" />
        <circle class="cr-body" r="56" fill="url(#crGrad)" />
        <ellipse cx="0" cy="22" rx="32" ry="24" fill="#fff" opacity=".13" />
        <circle class="cr-spot" cx="-34" cy="-26" r="5" /><circle class="cr-spot" cx="38" cy="-18" r="4" /><circle class="cr-spot" cx="30" cy="36" r="5" />
        <path class="cr-vein" d="M-46,-6 l8,4 l-3,7 M44,6 l-8,3 l3,7" />
        <circle class="cr-cheek" cx="-37" cy="12" r="7" /><circle class="cr-cheek" cx="37" cy="12" r="7" />
        <g class="cr-eye" transform="translate(-19,-12)"><circle r="15" fill="#fff" /><circle class="cr-pupil" r="7" fill="#0b0d1a" /><circle class="cr-shine" r="2.6" cx="-3" cy="-3" fill="#fff" /></g>
        <g class="cr-eye" transform="translate(19,-12)"><circle r="15" fill="#fff" /><circle class="cr-pupil" r="7" fill="#0b0d1a" /><circle class="cr-shine" r="2.6" cx="-3" cy="-3" fill="#fff" /></g>
        <path class="cr-brow l" d="M-32,-33 L-9,-31" /><path class="cr-brow r" d="M9,-31 L32,-33" />
        <path class="cr-mouth" d="${MOUTH.smile}" />
        <path class="cr-sweat" d="M50,-34 q7,11 0,15 q-7,-4 0,-15z" />
      </g>
    </svg>`;
  }

  function build(el) {
    A.el = el;
    el.innerHTML = `<div class="ar-ring" aria-hidden="true"></div><div class="ar-creature">${creatureSVG()}</div><div class="ar-seats"></div><div class="ar-fx"></div>`;
    A.cr = el.querySelector('.ar-creature');
    A.svg = el.querySelector('.cr');
    A.all = el.querySelector('.cr-all');
    A.pupils = [...el.querySelectorAll('.cr-pupil')];
    A.mouth = el.querySelector('.cr-mouth');
    A.brows = [...el.querySelectorAll('.cr-brow')];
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
    A.cr.style.transform = `translate(calc(-50% + ${sx + lx * 6 * (1 + f)}px), calc(-50% + ${sy + ly * 5}px)) scale(${scale.toFixed(3)})`;
    A.svg.style.setProperty('--h', hue.toFixed(0));
    A.svg.style.setProperty('--glow', (0.35 + f * 0.65).toFixed(2));
    A.pupils.forEach(p => p.setAttribute('transform', `translate(${(lx * 6).toFixed(1)},${(ly * 6).toFixed(1)}) scale(${(1 - f * 0.35).toFixed(2)})`));
    const mood = A.mood || (f < 0.4 ? 'smile' : f < 0.72 ? 'flat' : 'strain');
    if (A.mouth.dataset.m !== mood) { A.mouth.dataset.m = mood; A.mouth.setAttribute('d', MOUTH[mood]); A.mouth.classList.toggle('filled', mood === 'open' || mood === 'grin'); }
    const angry = mood === 'strain' || mood === 'open';
    A.brows[0].setAttribute('transform', angry ? 'rotate(14 -20 -32)' : f > 0.4 ? 'rotate(-8 -20 -32)' : '');
    A.brows[1].setAttribute('transform', angry ? 'rotate(-14 20 -32)' : f > 0.4 ? 'rotate(8 20 -32)' : '');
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
