/* Obscura UI controller. */
(function () {
  'use strict';
  const E = window.Engine;
  const { Game, DEFAULTS, clampSettings, CATS, AVATARS } = window.GameCore;
  const TIERS = E.TIERS;
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 10);
  const BASE = location.origin + location.pathname;
  const EPOCH = Date.UTC(2026, 11, 1); // Daily #1 = 2026-12-01

  // ---------- storage ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem('obscura.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('obscura.' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };
  const ss = {
    get(k) { try { return sessionStorage.getItem('obscura.' + k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem('obscura.' + k, v); } catch (e) { /* ignore */ } },
  };
  const prefs = Object.assign({ sound: true, motion: matchMedia('(prefers-reduced-motion: reduce)').matches, stars: true }, store.get('prefs', {}));

  // ---------- state ----------
  const S = {
    role: null,          // 'solo' | 'host' | 'guest'
    game: null,          // Game (solo/host only)
    net: null,
    conns: new Map(),    // host: conn -> pid
    me: null,
    view: null,
    offset: 0,
    roundKey: '',
    autoSent: '',
    challenge: null,
    lastBeep: -1,
    seq: 0,
    lastSeq: 0,
    resync: null,
  };

  // ---------- helpers ----------
  function show(id) {
    ['home', 'lobby', 'game', 'final'].forEach(s => { $('#' + s).hidden = s !== id; });
    document.body.dataset.screen = id;
    window.scrollTo(0, 0);
  }
  let toastT;
  function toast(msg, ms) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms || 2400);
  }
  function tierBadge(tier, extra) {
    if (!tier) return `<span class="badge t0">✕ Miss</span>`;
    const t = TIERS[tier];
    return `<span class="badge t${tier}"><i class="shape"></i>${t.name}${extra ? ' ' + extra : ''}</span>`;
  }
  function todayStr(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function dailyNo(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return Math.floor((Date.UTC(y, m - 1, d) - EPOCH) / 86400000) + 1;
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast('Copied to clipboard'); }
    catch (e) { window.prompt('Copy this:', text); }
  }
  myName.peek = () => ($('#nameInput').value || store.get('name', '') || '?').trim();
  function myName() {
    let n = ($('#nameInput').value || '').trim();
    if (!n) { n = 'Stargazer ' + Math.floor(10 + Math.random() * 89); $('#nameInput').value = n; }
    store.set('name', n);
    return n.slice(0, 16);
  }
  function now() { return Date.now() + S.offset; }

  // ---------- avatars ----------
  const PHOTO_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
  const photos = new Map();   // hash -> data URL (yours and other players')
  function myAvatar() {
    let av = store.get('avatar', null);
    if (av && av.startsWith('p:')) {
      const d = store.get('photo', null);
      if (d && PHOTO_RE.test(d)) photos.set(av.slice(2), d); else av = null;
    }
    if (!av || !(av.startsWith('p:') || (av.startsWith('e:') && AVATARS.includes(av.slice(2))))) {
      av = 'e:' + AVATARS[Math.floor(Math.random() * AVATARS.length)];
      store.set('avatar', av);
    }
    return av;
  }
  function myPhoto() { const av = myAvatar(); return av.startsWith('p:') && photos.has(av.slice(2)) ? { t: 'photo', h: av.slice(2), d: photos.get(av.slice(2)) } : null; }
  function avatarHTML(p, cls) {
    const av = p.av || '', hue = E.hashStr(p.id || p.name || '') % 360;
    const label = esc(p.name || '');
    if (av.startsWith('p:') && photos.has(av.slice(2))) return `<span class="avatar photo ${cls || ''}" role="img" aria-label="${label}" style="--h:${hue};background-image:url('${photos.get(av.slice(2))}')"></span>`;
    if (av.startsWith('e:')) return `<span class="avatar emo ${cls || ''}" role="img" aria-label="${label}" style="--h:${hue}">${esc(av.slice(2))}</span>`;
    return `<span class="avatar ${cls || ''}" style="--h:${hue}">${esc((p.name || '?')[0])}</span>`;
  }
  async function photoFromFile(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const sz = Math.min(img.naturalWidth, img.naturalHeight);
      if (!sz) throw new Error('empty');
      const c = document.createElement('canvas'); c.width = c.height = 112;
      c.getContext('2d').drawImage(img, (img.naturalWidth - sz) / 2, (img.naturalHeight - sz) / 2, sz, sz, 0, 0, 112, 112);
      return c.toDataURL('image/jpeg', 0.72);
    } finally { URL.revokeObjectURL(url); }
  }
  function setMyAvatar(av, photo) {
    if (photo) { store.set('photo', photo); photos.set(av.slice(2), photo); }
    store.set('avatar', av);
    renderAvatarBtn();
    if (S.role === 'guest' && S.net && photo) S.net.send({ t: 'photo', h: av.slice(2), d: photo });
    if (S.role) dispatch({ type: 'avatar', av });
  }
  function renderAvatarBtn() { $('#avatarBtn').innerHTML = avatarHTML({ id: 'me', name: myName.peek(), av: myAvatar() }); }
  function openAvatarPicker() {
    const cur = myAvatar();
    $('#avGrid').innerHTML = AVATARS.map(a => `<button type="button" role="option" aria-selected="${cur === 'e:' + a}" data-av="${a}">${a}</button>`).join('');
    const d = store.get('photo', null);
    $('#avPhotoPrev').innerHTML = d && PHOTO_RE.test(d) ? `<button type="button" class="btn ghost small" data-usephoto="1">${avatarHTML({ id: 'me', name: 'Your photo', av: 'p:' + E.hashStr(d).toString(36) }, cur.startsWith('p:') ? 'sel' : '')}</button>` : '';
    $('#avatarDlg').showModal();
  }
  $('#avatarBtn').addEventListener('click', openAvatarPicker);
  $('#avGrid').addEventListener('click', e => {
    const b = e.target.closest('[data-av]'); if (!b) return;
    setMyAvatar('e:' + b.dataset.av); sfx.skip(); $('#avatarDlg').close();
  });
  $('#avPhotoPrev').addEventListener('click', e => {
    if (!e.target.closest('[data-usephoto]')) return;
    const d = store.get('photo', null); if (!d) return;
    setMyAvatar('p:' + E.hashStr(d).toString(36), d); $('#avatarDlg').close();
  });
  $('#avFile').addEventListener('change', async e => {
    const f = e.target.files && e.target.files[0]; e.target.value = '';
    if (!f) return;
    try {
      const d = await photoFromFile(f);
      setMyAvatar('p:' + E.hashStr(d).toString(36), d);
      $('#avatarDlg').close(); toast('Photo set as your character');
    } catch (err) { toast('Couldn\'t read that image. Try a JPEG or PNG.'); }
  });

  // ---------- sound ----------
  let actx = null;
  function beep(freq, dur, type, vol, slide) {
    if (!prefs.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, actx.currentTime + dur);
      g.gain.setValueAtTime(vol || 0.08, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
      o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + dur);
    } catch (e) { /* audio unavailable */ }
  }
  const sfx = {
    tier(t) { const f = [0, 330, 392, 523, 659, 880][t] || 220; beep(f, 0.18, 'triangle', 0.09); if (t >= 4) setTimeout(() => beep(f * 1.5, 0.25, 'sine', 0.07), 110); if (t === 5) setTimeout(() => beep(f * 2, 0.4, 'sine', 0.06), 230); },
    miss() { beep(180, 0.25, 'sawtooth', 0.04, 90); },
    tick() { beep(880, 0.05, 'square', 0.03); },
    skip() { beep(500, 0.15, 'sine', 0.06, 900); },
    boom() { beep(120, 0.6, 'sawtooth', 0.09, 40); },
  };

  window.Dive.configure({ sound: () => prefs.sound, calm: () => prefs.motion });
  window.Arena.configure({ sound: () => prefs.sound, calm: () => prefs.motion });

  // ---------- starfield ----------
  (function sky() {
    const c = $('#sky'), x = c.getContext('2d');
    let stars = [], w, h, raf;
    function size() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = c.width = innerWidth * dpr; h = c.height = innerHeight * dpr;
      c.style.width = innerWidth + 'px'; c.style.height = innerHeight + 'px';
      const n = Math.round((innerWidth * innerHeight) / 5000);
      const r = E.rng(7);
      stars = Array.from({ length: n }, () => ({ x: r() * w, y: r() * h, r: (r() * r() * 1.6 + 0.3) * dpr, p: r() * 6.28, s: 0.4 + r() * 1.4, hue: r() < 0.15 ? (r() < 0.5 ? 45 : 190) : 220 }));
      draw(0);
    }
    function draw(t) {
      x.clearRect(0, 0, w, h);
      const anim = prefs.stars && !prefs.motion;
      for (const s of stars) {
        const a = anim ? 0.45 + 0.55 * Math.abs(Math.sin(s.p + t * 0.0006 * s.s)) : 0.75;
        x.fillStyle = `hsla(${s.hue},80%,${s.hue === 220 ? 92 : 75}%,${a})`;
        x.beginPath(); x.arc(s.x, s.y, s.r, 0, 6.283); x.fill();
      }
    }
    function loop(t) { draw(t); raf = requestAnimationFrame(loop); }
    window.addEventListener('resize', size);
    size();
    window.__sky = { restart() { cancelAnimationFrame(raf); if (prefs.stars && !prefs.motion) raf = requestAnimationFrame(loop); else draw(0); } };
    window.__sky.restart();
  })();

  // ---------- custom topics ----------
  function loadCustom() {
    return store.get('custom', []).map(c => { const r = E.parseCustom(c.q, c.a); return r.topic; }).filter(Boolean);
  }

  // ---------- game wiring ----------
  function dispatch(a) {
    if (S.role === 'guest') S.net && S.net.send({ t: 'act', a });
    else if (S.game) S.game.handle(S.me, a);
  }
  let flushQueued = false;
  function onGameChange() {
    if (flushQueued) return;
    flushQueued = true;
    queueMicrotask(() => {
      flushQueued = false;
      const g = S.game; if (!g) return;
      if (S.role === 'host' && S.net) {
        const need = [...g.players.values()].map(p => p.av || '').filter(av => av.startsWith('p:') && photos.has(av.slice(2))).map(av => av.slice(2));
        for (const [conn, pid] of S.conns) {
          const sent = conn.photosSent || (conn.photosSent = new Set());
          const miss = need.filter(h => !sent.has(h));
          if (miss.length) { const map = {}; miss.forEach(h => { map[h] = photos.get(h); sent.add(h); }); S.net.send(conn, { t: 'photos', map }); }
          S.net.send(conn, { t: 'view', seq: ++S.seq, v: g.view(pid) });
        }
      }
      receive(g.view(S.me));
    });
  }
  function teardown() {
    if (S.game) S.game.destroy();
    if (S.net) S.net.close();
    clearInterval(S.resync);
    S.role = null; S.game = null; S.net = null; S.conns = new Map(); S.view = null; S.offset = 0; S.challenge = null;
    S.roundKey = ''; S.autoSent = ''; S.bodyHTML = null; $('#phaseBody').innerHTML = ''; $('#feedback').innerHTML = '';
    history.replaceState(null, '', BASE);
  }

  function startSolo(opts) {
    teardown();
    S.role = 'solo'; S.me = 'me';
    S.challenge = opts.challenge || null;
    S.game = new Game({ settings: opts.settings, seed: opts.seed, solo: true, daily: opts.daily || null, custom: loadCustom(), onChange: onGameChange });
    S.game.addPlayer('me', store.get('name', 'You') || 'You', true, myAvatar());
    if (opts.autostart) S.game.start('me'); else onGameChange();
  }

  function hostRoom() {
    if (!window.Net.available()) return toast('Multiplayer library failed to load — check your connection.');
    const name = myName();
    teardown();
    S.role = 'host'; S.me = 'h-' + uid();
    S.game = new Game({ settings: store.get('settings', { mode: 'fuse' }), custom: loadCustom(), onChange: onGameChange });
    S.game.addPlayer(S.me, name, true, myAvatar());
    $('#hostBtn').disabled = true; $('#hostBtn').textContent = 'Opening room…';
    S.net = window.Net.host({
      onReady(api) {
        S.net = api;
        clearInterval(S.resync);
        S.resync = setInterval(() => { if (S.game && S.role === 'host') onGameChange(); }, 3000);
        $('#hostBtn').disabled = false; $('#hostBtn').textContent = 'Host a room';
        history.replaceState(null, '', BASE + '?room=' + api.code);
        onGameChange();
      },
      onData(conn, msg) {
        if (!msg || typeof msg !== 'object') return;
        if (msg.t === 'hello') {
          const g = S.game;
          if (g.active().length >= 12 && !(msg.pid && g.players.has(msg.pid))) { S.net.send(conn, { t: 'error', msg: 'Room is full (12 max).' }); return; }
          let pid = msg.pid && g.players.has(msg.pid) && !g.players.get(msg.pid).connected ? msg.pid : 'p-' + uid();
          S.conns.set(conn, pid);
          S.net.send(conn, { t: 'welcome', pid, code: S.net.code });
          g.addPlayer(pid, msg.name, false, msg.av);
          toast(`${String(msg.name || 'Someone').slice(0, 16)} joined`);
        } else if (msg.t === 'photo') {
          if (typeof msg.h === 'string' && /^[a-z0-9]{3,14}$/.test(msg.h) && typeof msg.d === 'string' && msg.d.length < 60000 && PHOTO_RE.test(msg.d) && E.hashStr(msg.d).toString(36) === msg.h) { photos.set(msg.h, msg.d); onGameChange(); }
        } else if (msg.t === 'act') {
          const pid = S.conns.get(conn);
          if (pid) S.game.handle(pid, msg.a);
        }
      },
      onLeave(conn) {
        const pid = S.conns.get(conn); S.conns.delete(conn);
        if (pid && S.game) { const p = S.game.players.get(pid); if (p) toast(`${p.name} left`); S.game.removePlayer(pid); }
      },
      onError(m) {
        $('#hostBtn').disabled = false; $('#hostBtn').textContent = 'Host a room';
        toast(m, 5000);
        if (S.role === 'host') { teardown(); show('home'); renderHome(); }
      },
    });
  }

  function joinRoom(code) {
    code = String(code || '').toUpperCase().replace(/[^A-Z]/g, '');
    if (code.length !== 4) return toast('Room codes are 4 letters.');
    if (!window.Net.available()) return toast('Multiplayer library failed to load — check your connection.');
    const name = myName();
    teardown();
    S.role = 'guest';
    $('#joinBtn').disabled = true; $('#joinBtn').textContent = '…';
    const reset = () => { $('#joinBtn').disabled = false; $('#joinBtn').textContent = 'Join'; };
    S.lastSeq = 0;
    S.net = window.Net.join(code, {
      onOpen(api) {
        reset(); ss.set('cid.' + code, api.cid);
        api.send({ t: 'hello', name, av: myAvatar(), pid: ss.get('pid.' + code) });
        const ph = myPhoto(); if (ph) api.send(ph);   // after hello: the host ignores strangers
        history.replaceState(null, '', BASE + '?room=' + code);
      },
      onData(msg) {
        if (!msg || typeof msg !== 'object') return;
        if (msg.t === 'welcome') { S.me = msg.pid; ss.set('pid.' + code, msg.pid); }
        else if (msg.t === 'photos' && msg.map && typeof msg.map === 'object') {
          for (const [h, d] of Object.entries(msg.map)) if (/^[a-z0-9]{3,14}$/.test(h) && typeof d === 'string' && PHOTO_RE.test(d)) photos.set(h, d);
          if (S.view) { const v = S.view; S.view = null; S.bodyHTML = null; receive(v); }
        }
        else if (msg.t === 'view') {
          if (msg.seq && msg.seq <= S.lastSeq) return;
          S.lastSeq = msg.seq || 0;
          S.offset = msg.v.now - Date.now();
          if (S.view && JSON.stringify(S.view) === JSON.stringify(Object.assign({}, msg.v, { now: S.view.now }))) return;
          receive(msg.v);
        }
        else if (msg.t === 'error') { toast(msg.msg, 4000); teardown(); show('home'); }
      },
      onClose() { reset(); toast('The host closed the room.', 4000); teardown(); show('home'); renderHome(); },
      onError(m) { reset(); toast(m, 5000); teardown(); show('home'); renderHome(); },
    }, ss.get('cid.' + code));
  }
  window.addEventListener('pagehide', () => { if (S.net) S.net.close(); });

  // ---------- view dispatch ----------
  function receive(v) {
    const prev = S.view;
    S.view = v;
    if (v.phase === 'lobby') { show('lobby'); renderLobby(v); return; }
    if (v.phase === 'final') { show('final'); renderFinal(v, prev); return; }
    show('game');
    renderGame(v, prev);
  }

  // ---------- LOBBY ----------
  function settingsSchema(v) {
    const party = !v.solo;
    return [
      { k: 'mode', label: 'Mode', type: 'seg', opts: [['classic', 'Classic'], ['fuse', 'Fuse']], help: { classic: 'Everyone answers each prompt. Rarer answers score more.', fuse: 'Take turns naming answers before the fuse burns out. No repeats. Lose all your lives and you\'re out.' } },
      { k: 'rounds', label: 'Rounds', type: 'select', opts: [3, 5, 7, 10, 15].map(n => [n, n]), show: s => s.mode === 'classic' },
      { k: 'timer', label: 'Answer time', type: 'select', opts: [15, 20, 25, 35, 45, 60].map(n => [n, n + 's']), show: s => s.mode === 'classic' },
      { k: 'lives', label: 'Lives', type: 'select', opts: [1, 2, 3, 4, 5].map(n => [n, n]), show: s => s.mode === 'fuse' },
      { k: 'fuseStart', label: 'Fuse length', type: 'select', opts: [10, 15, 20, 30].map(n => [n, n + 's']), show: s => s.mode === 'fuse' },
      { k: 'fuseMin', label: 'Shortest fuse', type: 'select', opts: [4, 6, 8, 10].map(n => [n, n + 's']), show: s => s.mode === 'fuse' },
      { k: 'intro', label: 'Read / veto window', type: 'select', opts: [3, 5, 8, 12].map(n => [n, n + 's']) },
      { k: 'skipVote', label: party ? 'Topic skip vote' : 'Allow skipping topics', type: 'toggle' },
      { k: 'skipRule', label: 'Skip needs', type: 'select', opts: [['majority', 'More than half'], ['twothirds', 'Two-thirds'], ['unanimous', 'Everyone'], ['any', 'Any one player']], show: s => s.skipVote && party },
      { k: 'maxSkips', label: 'Max skips per game', type: 'select', opts: [1, 2, 3, 5, 10].map(n => [n, n]), show: s => s.skipVote },
      { k: 'spelling', label: 'Spelling help', type: 'seg', opts: [['strict', 'Strict'], ['standard', 'Standard'], ['lenient', 'Lenient']], help: { strict: 'Exact spelling only (accents, caps, punctuation and filler words still ignored).', standard: 'Typos, surnames, plurals and short forms are accepted automatically. Rare answers need closer spelling.', lenient: 'Even more forgiving with typos.' } },
      { k: 'attempts', label: 'Tries per round', type: 'select', opts: [[1, '1'], [3, '3'], [5, '5'], [0, 'Unlimited']], show: s => s.mode === 'classic' },
      { k: 'uniqueBonus', label: 'Lone star bonus (+20 unique)', type: 'toggle', show: s => party && s.mode === 'classic' },
      { k: 'appeals', label: 'Room can vote to accept appeals', type: 'toggle', show: s => party && s.mode === 'classic' },
      { k: 'cats', label: 'Categories', type: 'cats' },
    ];
  }
  function renderSettings(v, editable) {
    const s = v.s, form = $('#settingsForm');
    const schema = settingsSchema(v);
    const cats = CATS().concat(v.customCount ? ['Custom'] : []);
    form.innerHTML = schema.filter(f => !f.show || f.show(s)).map(f => {
      const dis = editable ? '' : 'disabled';
      if (f.type === 'seg') {
        return `<div class="setting"><span class="lbl">${f.label}</span><div class="seg">${f.opts.map(([val, l]) =>
          `<label><input type="radio" name="${f.k}" value="${val}" ${String(s[f.k]) === String(val) ? 'checked' : ''} ${dis}><span>${l}</span></label>`).join('')}</div>${f.help ? `<p class="help muted small">${esc(f.help[s[f.k]] || '')}</p>` : ''}</div>`;
      }
      if (f.type === 'select') {
        return `<label class="setting inline"><span class="lbl">${f.label}</span><select name="${f.k}" ${dis}>${f.opts.map(([val, l]) => `<option value="${val}" ${String(s[f.k]) === String(val) ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
      }
      if (f.type === 'toggle') {
        return `<label class="toggle"><input type="checkbox" name="${f.k}" ${s[f.k] ? 'checked' : ''} ${dis}><span>${f.label}</span></label>`;
      }
      if (f.type === 'cats') {
        return `<div class="setting"><span class="lbl">${f.label}</span><div class="chips">${cats.map(c =>
          `<label class="chip"><input type="checkbox" name="cats" value="${esc(c)}" ${s.cats.includes(c) ? 'checked' : ''} ${dis}><span>${esc(c)}</span></label>`).join('')}</div></div>`;
      }
      return '';
    }).join('');
  }
  function readSettings() {
    const f = $('#settingsForm'), s = Object.assign({}, S.view.s);
    for (const el of f.elements) {
      if (!el.name || el.name === 'cats') continue;
      if (el.type === 'radio') { if (el.checked) s[el.name] = el.value; }
      else if (el.type === 'checkbox') s[el.name] = el.checked;
      else s[el.name] = isNaN(+el.value) ? el.value : +el.value;
    }
    s.cats = [...f.querySelectorAll('input[name=cats]:checked')].map(i => i.value);
    if (!s.cats.length) { toast('Pick at least one category'); s.cats = S.view.s.cats; }
    return s;
  }
  $('#settingsForm').addEventListener('change', () => {
    if (S.role === 'guest' || !S.view) return;
    const s = readSettings();
    store.set('settings', Object.assign({}, store.get('settings', {}), s));
    dispatch({ type: 'settings', s });
  });

  function renderLobby(v) {
    const isHost = v.me === v.hostId;
    const solo = v.solo;
    $('#lobbyEyebrow').textContent = solo ? 'Solo' : 'Party room';
    $('#lobbyTitle').textContent = solo ? 'Set up your game' : (isHost ? 'Your room' : 'Waiting for the host');
    $('#roomCodeBox').hidden = solo || !S.net || !S.net.code;
    if (S.net && S.net.code) $('#roomCode').textContent = S.net.code;
    $('#playersCard').hidden = solo;
    $('#customCard').hidden = !isHost;
    const live = v.players.filter(p => p.connected);
    $('#playerCount').textContent = `· ${live.length}`;
    $('#lobbyPlayers').innerHTML = live.map(p => `<li>${avatarHTML(p)}${esc(p.name)}${p.host ? ' <span class="tag">host</span>' : ''}${p.id === v.me ? ' <span class="tag you">you</span><button class="btn tiny ghost chg" type="button" data-chg="1">Change character</button>' : ''}</li>`).join('');
    $('#lobbyHint').textContent = isHost ? (live.length < 2 ? 'Share the code or invite link. You can also start alone.' : 'Everyone in? Hit start.') : 'The host picks the settings.';
    $('#settingsRO').textContent = isHost ? '' : '(host controls)';
    renderSettings(v, isHost);
    $('#startBtn').hidden = !isHost;
    $('#startBtn').textContent = solo ? 'Start' : 'Start game';
    renderCustomList();
  }
  function renderCustomList() {
    const list = store.get('custom', []);
    $('#customList').innerHTML = list.map((c, i) => `<li><span>${esc(c.q)}</span><button class="btn tiny ghost" data-del="${i}" type="button">Remove</button></li>`).join('') || '';
  }
  $('#customAdd').addEventListener('click', () => {
    const q = $('#customQ').value, a = $('#customA').value;
    const r = E.parseCustom(q, a);
    if (r.error) { $('#customMsg').textContent = r.error; return; }
    const list = store.get('custom', []); list.push({ q: q.trim(), a }); store.set('custom', list);
    $('#customQ').value = ''; $('#customA').value = ''; $('#customMsg').textContent = `Added (${E.compile(r.topic).entries.length} answers). Tick “Custom” in categories.`;
    syncCustom(true);
  });
  $('#customList').addEventListener('click', e => {
    const b = e.target.closest('[data-del]'); if (!b) return;
    const list = store.get('custom', []); list.splice(+b.dataset.del, 1); store.set('custom', list);
    syncCustom(false);
  });
  function syncCustom(added) {
    if (!S.game) return;
    const topics = loadCustom();
    S.game.custom = topics;
    if (added && !S.game.s.cats.includes('Custom')) S.game.s.cats = S.game.s.cats.concat('Custom');
    if (!topics.length) S.game.s.cats = S.game.s.cats.filter(c => c !== 'Custom');
    if (!S.game.s.cats.length) S.game.s.cats = CATS();
    S.game.changed();
  }
  $('#startBtn').addEventListener('click', () => dispatch({ type: 'start' }));
  $('#leaveBtn').addEventListener('click', () => { teardown(); show('home'); renderHome(); });
  $('#copyInvite').addEventListener('click', () => S.net && copy(BASE + '?room=' + S.net.code));

  // ---------- GAME ----------
  const input = $('#answerInput');
  function renderGame(v, prev) {
    const meP = v.players.find(p => p.id === v.me);
    const key = v.round + '|' + (v.topic ? v.topic.q : '');
    const newTopic = key !== S.roundKey;
    if (newTopic) { S.roundKey = key; input.value = ''; S.autoSent = ''; }

    // HUD
    $('#roundLabel').textContent = v.mode === 'fuse' ? `Topic ${v.round}` : `Round ${Math.min(v.round, v.rounds)}/${v.rounds}`;
    $('#catLabel').textContent = v.topic ? v.topic.cat : '';
    setScore(meP ? meP.score : 0);
    $('#promptText').textContent = v.topic ? v.topic.q : '…';
    document.body.dataset.phase = v.phase;

    // phase label
    const myTurn = v.fuse && v.fuse.turn === v.me;
    const turnP = v.fuse && v.players.find(p => p.id === v.fuse.turn);
    $('#phaseLabel').textContent = {
      intro: v.skip && v.skip.enabled && v.skip.left > 0 ? 'Read the prompt · skip it now if you want' : 'Read the prompt',
      answer: 'Answer now',
      reveal: 'Results',
      fuse: myTurn ? 'Your turn. You\'re holding the fuse!' : `${turnP ? turnP.name : '…'} is holding the fuse`,
      boom: 'Boom!',
    }[v.phase] || '';

    // skip box
    renderSkip(v);

    // answer form
    const rs = v.rs || {};
    const canType = (v.phase === 'answer' && !rs.result) || (v.phase === 'fuse' && myTurn);
    const showForm = v.phase === 'answer' || v.phase === 'intro' || v.phase === 'fuse';
    $('#answerForm').hidden = !showForm || (v.phase === 'answer' && !!rs.result) || (meP && (meP.spectator || meP.out) && v.phase === 'fuse');
    input.disabled = !canType;
    $('#answerBtn').disabled = !canType;
    input.placeholder = v.phase === 'intro' ? 'Get ready…' : v.phase === 'fuse' && !myTurn ? `Waiting for ${turnP ? turnP.name : '…'}` : 'Type your answer…';
    if (canType && (newTopic || (prev && (prev.phase !== v.phase || (prev.fuse && prev.fuse.turn !== v.fuse.turn))))) setTimeout(() => input.focus({ preventScroll: true }), 30);

    // feedback
    renderFeedback(v, prev);
    renderTrail(v);
    maybeDive(v);

    // body
    const body = $('#phaseBody');
    let html = '';
    if (v.phase === 'reveal') html = revealHTML(v);
    else if (v.phase === 'fuse' || (v.phase === 'intro' && v.mode === 'fuse')) html = fuseHTML(v);
    else if (v.phase === 'boom') html = boomHTML(v);
    if (html !== S.bodyHTML) {
      const open = body.querySelector('details.answers[open]');
      S.bodyHTML = html; body.innerHTML = html;
      if (open && body.querySelector('details.answers')) body.querySelector('details.answers').open = true;
    }

    // sounds on transitions
    if (prev && prev.phase !== v.phase) {
      if (v.phase === 'boom') sfx.boom();
    }
    if (prev && prev.skip && v.skip && v.skip.left < prev.skip.left && v.skip.last) { sfx.skip(); toast(v.solo ? 'Topic skipped' : `Skipped “${v.skip.last.q}” (${v.skip.last.votes}/${v.skip.last.of} voted)`, 3000); }
    if (prev && v.fuse && prev.fuse && v.fuse.count > prev.fuse.count) {
      const c = v.fuse.chain[v.fuse.chain.length - 1];
      if (c) {
        if (c.pid === v.me) { input.value = ''; window.Dive.pop({ tier: c.tier, pts: c.pts }); }
        else sfx.tier(c.tier);
      }
    }

    // sideboard + arena
    renderSide(v);
    renderArena(v, prev);
  }

  function arenaOn(v) { return (!v.solo || v.mode === 'fuse') && ['intro', 'answer', 'reveal', 'fuse', 'boom'].includes(v.phase); }
  function renderArena(v, prev) {
    const el = $('#arena');
    const on = arenaOn(v);
    el.hidden = !on;
    $('#game').classList.toggle('has-arena', on);
    if (!on) return;
    window.Arena.update(el, v, p => avatarHTML(p));
    if (!prev) return;
    // fuse: the holder ran out of time
    if (prev.phase === 'fuse' && v.phase === 'boom' && v.boom) {
      window.Arena.shoot([v.boom.pid], v.boom.out ? 'Out!' : '−1 ♥');
    }
    // fuse: an answer got through, the fuse passes on
    if (prev.fuse && v.fuse && v.fuse.count > prev.fuse.count) {
      const c = v.fuse.chain[v.fuse.chain.length - 1];
      if (c) window.Arena.pass(c.pid);
    }
    // classic: the clock ran out on everyone who hadn't locked in
    if (prev.phase === 'answer' && v.phase === 'reveal' && v.reveal) {
      const missed = v.reveal.rows.filter(r => !r.answer && !r.appeal).map(r => r.pid);
      if (missed.length) window.Arena.shoot(missed, 'Too slow!'); else window.Arena.phew();
    }
  }

  // ---------- the plunge (answer reveal), score count-up, round trail ----------
  function setScore(target) {
    S.scoreTarget = target;
    if (window.Dive.active()) return;
    const el = $('#scoreLabel');
    const from = S.shownScore == null ? target : S.shownScore;
    S.shownScore = target;
    if (from === target || target < from || prefs.motion) { cancelAnimationFrame(S.scoreRaf); el.textContent = target; return; }
    const t0 = performance.now();
    cancelAnimationFrame(S.scoreRaf);
    const f = () => {
      const u = Math.min(1, (performance.now() - t0) / 700);
      el.textContent = Math.round(from + (target - from) * (1 - Math.pow(1 - u, 3)));
      if (u < 1) S.scoreRaf = requestAnimationFrame(f);
    };
    f();
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  }

  function renderTrail(v) {
    const el = $('#trail');
    if (v.mode !== 'classic' || !['intro', 'answer', 'reveal'].includes(v.phase) || v.rounds > 20) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    // while the plunge is playing, don't spoil the result in the trail
    let tiers = (v.myTiers || []).slice();
    if (window.Dive.active() && v.phase === 'reveal') tiers = tiers.slice(0, -1);
    const fresh = tiers.length > (S.trailCount || 0) && S.trailKey === v.seed;
    S.trailKey = v.seed; S.trailCount = tiers.length;
    let html = '';
    for (let i = 0; i < v.rounds; i++) {
      if (i < tiers.length) {
        const t = tiers[i];
        html += t ? `<i class="t${t} ${fresh && i === tiers.length - 1 ? 'new' : ''}" title="Round ${i + 1}: ${TIERS[t].name}"><span class="shape"></span></i>` : `<i class="miss" title="Round ${i + 1}: no answer"></i>`;
      } else html += `<i class="empty ${i === tiers.length && v.phase !== 'reveal' ? 'now' : ''}"></i>`;
    }
    if (el.innerHTML !== html) el.innerHTML = html;
  }

  function maybeDive(v) {
    if (v.mode !== 'classic' || !['answer', 'reveal'].includes(v.phase)) return;
    const meP = v.players.find(p => p.id === v.me);
    if (!meP || meP.spectator) return;
    const key = v.seed + '|' + S.roundKey;
    const row = v.phase === 'reveal' && v.reveal ? v.reveal.rows.find(x => x.pid === v.me) : null;
    // lone-star bonus only becomes known at the reveal
    if (row && row.bonus && S.bonusShown !== key) {
      S.bonusShown = key;
      const show = () => window.Dive.pop({ tier: 3, label: '✦ Lone star', pts: row.bonus });
      if (window.Dive.active()) S.afterDive = show; else setTimeout(show, 250);
    }
    if (S.dived === key) return;
    const r = v.rs && v.rs.result;
    if (!r && !row) return;
    S.dived = key;
    if ((r && r.appeal) || (row && row.appeal)) return;
    const miss = r ? !!r.miss : !row.answer;
    if (miss && !v.solo) return;   // the arena creature handles misses in party games
    const tier = miss ? 0 : (r ? r.tier : row.tier);
    const before = v.phase === 'reveal' ? (v.myTiers || []).slice(0, -1) : (v.myTiers || []);
    let streak = 0;
    if (tier >= 3) { streak = 1; for (let i = before.length - 1; i >= 0 && before[i] >= 3; i--) streak++; }
    const st = store.get('stats', null);
    const firstEver = tier >= 4 && !(st && st.tiers && st.tiers[tier]) && !before.includes(tier);
    const text = r ? r.text : row && row.text;
    window.Dive.play({
      tier, miss, name: r ? r.name : row.answer, text, pts: r ? r.pts : row.pts,
      fixed: !!(r ? r.fixed : row.fuzzy), taxed: !!(r ? r.fuzzy && r.tier >= 3 : row.fuzzy && row.tier >= 3),
      timeUp: miss && !text, streak, firstEver,
    }).then(() => {
      setScore(S.scoreTarget);
      if (S.view) renderTrail(S.view);
      if (S.afterDive) { const f = S.afterDive; S.afterDive = null; setTimeout(f, 150); }
    });
  }

  function renderSkip(v) {
    const box = $('#skipBox');
    const k = v.skip;
    if (!k || !k.enabled || !['intro', 'answer', 'fuse'].includes(v.phase)) { box.innerHTML = ''; return; }
    const meP = v.players.find(p => p.id === v.me);
    if (!k.can || !meP || meP.spectator) {
      box.innerHTML = k.left <= 0 && v.phase === 'intro' ? `<span class="muted small">No skips left this game</span>` : '';
      return;
    }
    const n = v.players.filter(p => p.connected && !p.spectator).length;
    const pips = Array.from({ length: n }, (_, i) => `<i class="${i < k.votes ? 'on' : ''}"></i>`).join('');
    const solo = n === 1;
    box.innerHTML = `<button class="btn skip ${k.mine ? 'voted' : ''}" id="skipBtn" type="button">${k.mine ? '✓ Voted to skip' : '↷ Skip topic'}</button>
      ${solo ? `<span class="muted small">${k.left} skip${k.left === 1 ? '' : 's'} left</span>` :
      `<span class="skip-meter" title="${k.votes} of ${k.need} needed"><span class="pips">${pips}</span><span class="small">${k.votes}/${k.need} to skip · ${esc(v.ruleLabel)} · ${k.left} left</span></span>`}`;
  }
  $('#skipBox').addEventListener('click', e => { if (e.target.closest('#skipBtn')) dispatch({ type: 'skip' }); });

  function renderFeedback(v, prev) {
    const fb = $('#feedback'), rs = v.rs || {};
    let html = '';
    const prevRs = prev && prev.rs;
    if (v.phase === 'answer' || v.phase === 'fuse') {
      if (rs.result && v.phase === 'answer') {
        const r = rs.result;
        if (r.miss) html = `<div class="fb locked miss">${tierBadge(0)} <span>No valid answer this round.</span></div>`;
        else if (r.appeal) html = `<div class="fb locked"><span class="badge appeal">⚖ Appeal</span> <span>“${esc(r.text)}” goes to a room vote after the round.</span></div>`;
        else html = `<div class="fb locked">${tierBadge(r.tier)} <b>${esc(r.name)}</b> <span class="pts">+${r.pts}</span>${r.fuzzy && r.tier >= 3 ? ' <span class="tag" title="Big spelling corrections and partial names of Star+ answers pay 60%">spelling tax</span>' : ''}${r.fixed && r.text ? ` <span class="muted small">(you typed “${esc(r.text)}”)</span>` : ''}<span class="muted small wait">Waiting for others…</span></div>`;
      } else if (rs.feedback) {
        const f = rs.feedback;
        const left = v.mode === 'classic' && rs.max > 0 ? `<span class="muted small">${Math.max(0, rs.max - rs.attempts)} ${rs.max - rs.attempts === 1 ? 'try' : 'tries'} left</span>` : '';
        const icon = { nope: '✗', unknown: '?', amb: '⋯', close: '≈', recycled: '♻', used: '↺', empty: '…' }[f.kind] || '✗';
        html = `<div class="fb bad ${f.kind}"><span class="ico">${icon}</span><span>${f.text ? `<b>${esc(f.text)}</b>: ` : ''}${esc(f.msg)}</span>${left}
          ${rs.canAppeal ? `<button class="btn small ghost" data-act="appeal" type="button" title="The room votes after the round. If most agree, it counts as a Star.">⚖ Appeal “${esc(rs.lastRejected)}”</button>` : ''}</div>`;
        if (prevRs && JSON.stringify(prevRs.feedback) !== JSON.stringify(f)) {
          sfx.miss(); input.select();
          const form = $('#answerForm'); form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
        }
      }
    }
    if (fb.innerHTML !== html) fb.innerHTML = html;
  }
  $('#feedback').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    dispatch({ type: b.dataset.act });
  });

  $('#answerForm').addEventListener('submit', e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    const v = S.view;
    dispatch({ type: 'submit', text });
    if (v && v.phase === 'fuse') setTimeout(() => { if (S.view && S.view.fuse && S.view.fuse.turn !== S.me) input.value = ''; }, 120);
  });

  function revealHTML(v) {
    const r = v.reveal; if (!r) return '';
    const isHost = v.me === v.hostId;
    const last = v.round >= v.rounds;
    const multi = r.rows.length > 1;
    const rows = r.rows.map(row => {
      let status = '';
      if (row.appeal && row.appeal.status === 'open') {
        const mine = row.pid === v.me;
        const yes = row.appeal.yes.includes(v.me), no = row.appeal.no.includes(v.me);
        status = mine ? `<span class="muted small">Room is voting… (${row.appeal.yes.length}✓ ${row.appeal.no.length}✗)</span>` :
          `<span class="vote"><button class="btn tiny ${yes ? 'primary' : ''}" data-vote="${esc(row.pid)}" data-yes="1">✓ Accept</button><button class="btn tiny ${no ? 'danger' : ''}" data-vote="${esc(row.pid)}" data-yes="0">✗ Reject</button></span>`;
      }
      const tags = [
        row.bonus ? `<span class="tag gold">+${row.bonus} lone star</span>` : '',
        row.shared ? `<span class="tag">shared ×${row.shared}</span>` : '',
        row.fuzzy && row.tier >= 3 ? `<span class="tag">spelling tax</span>` : '',
        row.crowd ? `<span class="tag gold">room approved</span>` : '',
        row.appeal && row.appeal.status === 'rejected' ? `<span class="tag">appeal rejected</span>` : '',
      ].join('');
      const ans = row.answer ? esc(row.answer) : row.appeal ? `“${esc(row.text)}” <span class="badge appeal">⚖ appeal</span>` : `<span class="muted">${row.text ? '“' + esc(row.text) + '”' : 'no answer'}</span>`;
      return `<li class="rv ${row.pid === v.me ? 'me' : ''}">${multi ? `<span class="who">${esc(row.player)}</span>` : ''}<span class="ans">${ans}</span>${tierBadge(row.tier)}<span class="pts">${row.pts + row.bonus ? '+' + (row.pts + row.bonus) : '0'}</span><span class="tags">${tags}${status}</span></li>`;
    }).join('');
    const timer = r.voting ? `<p class="muted small center">Appeal voting closes in <b data-countdown="${r.voteDeadline}">…</b>s</p>` : '';
    const nextBtn = isHost || v.solo
      ? `<button class="btn primary big" data-act2="next">${last ? 'See final results →' : 'Next round →'}</button>`
      : `<p class="muted center">Waiting for the host to continue…</p>`;
    return `<div class="reveal card">
      <ul class="rv-list">${rows}</ul>${timer}
      <div class="center">${nextBtn}</div>
      ${answerListHTML(r.list, r.rows.map(x => x.answer).filter(Boolean))}
    </div>`;
  }
  function answerListHTML(list, highlight, used) {
    const hl = new Set((highlight || []).map(x => x.toLowerCase()));
    const us = new Set((used || []).map(x => x.toLowerCase()));
    const total = [1, 2, 3, 4, 5].reduce((n, t) => n + list[t].length, 0);
    return `<details class="answers"><summary>See all ${total} accepted answers</summary>
      ${[5, 4, 3, 2, 1].filter(t => list[t].length).map(t => `<div class="al-tier t${t}"><div class="al-head">${tierBadge(t)} <span class="muted small">${TIERS[t].pts} pts</span></div>
        <p>${list[t].map(n => `<span class="${hl.has(n.toLowerCase()) ? 'hl' : ''} ${us.has(n.toLowerCase()) ? 'used' : ''}">${esc(n)}</span>`).join('')}</p></div>`).join('')}
    </details>`;
  }
  function fuseHTML(v) {
    const f = v.fuse || { chain: [] };
    const chain = f.chain.slice().reverse().map((c, i) => `<li class="${c.pid === v.me ? 'me' : ''} ${i === 0 ? 'new' : ''}">${tierBadge(c.tier)}<b>${esc(c.answer)}</b><span class="muted small">${esc(c.player)} · +${c.pts}</span></li>`).join('');
    return `<div class="fuse card">
      <div class="fuse-head"><span class="muted small">${f.count || 0} answer${f.count === 1 ? '' : 's'} so far · fuse ${f.turnLen || v.s.fuseStart}s</span></div>
      <ul class="chain">${chain || '<li class="muted">No answers yet. The first one sets the pace.</li>'}</ul>
    </div>`;
  }
  function boomHTML(v) {
    const b = v.boom; if (!b) return '';
    const mine = b.pid === v.me;
    return `<div class="boom card">
      <div class="boom-burst" aria-hidden="true"></div>
      <h3>${mine ? 'Your fuse burned out!' : esc(b.player) + '\'s fuse burned out!'}</h3>
      <p class="muted">${b.out ? (mine ? 'You\'re out of lives.' : 'They\'re out of the game.') : `${b.lives} ${b.lives === 1 ? 'life' : 'lives'} left.`} Next topic coming up…</p>
      ${answerListHTML(b.list, [], b.usedNames)}
    </div>`;
  }
  $('#phaseBody').addEventListener('click', e => {
    const n = e.target.closest('[data-act2]'); if (n) { dispatch({ type: n.dataset.act2 }); return; }
    const vb = e.target.closest('[data-vote]'); if (vb) dispatch({ type: 'vote', target: vb.dataset.vote, yes: vb.dataset.yes === '1' });
  });

  function renderSide(v) {
    const ps = v.players.filter(p => p.connected || p.score);
    $('#sideBoard').hidden = v.solo && ps.length <= 1;
    $('#game').classList.toggle('solo', $('#sideBoard').hidden);
    const sorted = ps.slice().sort((a, b) => b.score - a.score);
    $('#gamePlayers').innerHTML = sorted.map(p => {
      const status = v.phase === 'answer' ? (p.done ? '<span class="dot ok" title="Answered">●</span>' : '<span class="dot" title="Thinking">○</span>')
        : v.mode === 'fuse' ? `<span class="lives">${'◆'.repeat(Math.max(0, p.lives))}${'◇'.repeat(Math.max(0, v.s.lives - Math.max(0, p.lives)))}</span>` : '';
      const turn = v.fuse && v.fuse.turn === p.id && v.phase === 'fuse';
      return `<li class="${p.id === v.me ? 'me' : ''} ${p.out ? 'out' : ''} ${turn ? 'turn' : ''} ${p.connected ? '' : 'gone'}">${avatarHTML(p)}<span class="nm">${esc(p.name)}${p.skip ? ' <span title="Voted to skip">↷</span>' : ''}</span>${status}<span class="sc">${p.score}</span></li>`;
    }).join('');
  }

  // ---------- clock loop ----------
  function frame() {
    const v = S.view;
    if (v && document.body.dataset.screen === 'game') {
      let end = 0, total = 1;
      if (v.phase === 'intro') { end = v.deadline; total = v.s.intro * 1000; }
      else if (v.phase === 'answer') { end = v.deadline; total = v.s.timer * 1000; }
      else if (v.phase === 'fuse' && v.fuse) { end = v.fuse.turnDeadline; total = v.fuse.turnLen * 1000; }
      const rem = Math.max(0, end - now());
      const secs = Math.ceil(rem / 1000);
      const clock = $('#clock');
      const showClock = ['intro', 'answer', 'fuse'].includes(v.phase);
      clock.textContent = showClock ? secs : '';
      $('#timerBar').style.transform = `scaleX(${showClock ? Math.min(1, rem / total) : 0})`;
      const hot = showClock && v.phase !== 'intro' && rem < 5000;
      document.body.classList.toggle('hot', hot);
      if (hot && secs !== S.lastBeep && secs > 0 && secs <= 3) { S.lastBeep = secs; sfx.tick(); }
      // auto-submit whatever is typed when time runs out
      const rs = v.rs || {};
      const key = S.roundKey + '|' + (v.fuse ? v.fuse.turn + v.fuse.count : '');
      if (rem <= 60 && input.value.trim() && S.autoSent !== key && !input.disabled &&
          ((v.phase === 'answer' && !rs.result) || (v.phase === 'fuse' && v.fuse.turn === v.me))) {
        S.autoSent = key;
        dispatch({ type: 'submit', text: input.value.trim() });
      }
      if (!$('#arena').hidden) {
        const swell = (v.phase === 'answer' || v.phase === 'fuse') ? Math.min(1, Math.max(0, 1 - rem / total)) : 0;
        window.Arena.frame(swell, performance.now());
      }
      const cd = document.querySelector('[data-countdown]');
      if (cd) cd.textContent = Math.max(0, Math.ceil((+cd.dataset.countdown - now()) / 1000));
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- FINAL ----------
  function shareText(v, mine) {
    const emojis = mine.tiers.map(t => t ? TIERS[t].emoji : '⬛').join('');
    if (v.daily) return `Obscura Daily #${dailyNo(v.daily)} · ${mine.score} pts\n${emojis}\n${BASE}`;
    return `Obscura · ${mine.score} pts${v.mode === 'fuse' ? ' (fuse)' : ''}\n${emojis}`;
  }
  function challengeLink(v, score) {
    const payload = { seed: v.seed, s: v.s, score, by: store.get('name', '') || 'A friend' };
    const enc = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return BASE + '?ch=' + enc;
  }
  function renderFinal(v, prev) {
    const isHost = v.me === v.hostId;
    const mine = v.final.find(f => f.pid === v.me) || v.final[0] || { score: 0, tiers: [], answers: [] };
    if (prev && prev.phase !== 'final') recordGame(v, mine);
    const multi = v.final.length > 1;
    const podium = multi ? `<ol class="podium">${v.final.map(f => `<li class="${f.pid === v.me ? 'me' : ''} r${f.rank}"><span class="rk">${f.rank}</span>${avatarHTML({ id: f.pid, name: f.player, av: f.av })}<b>${esc(f.player)}</b><span class="em">${f.tiers.map(t => t ? TIERS[t].emoji : '⬛').join('')}</span><span class="sc">${f.score}</span></li>`).join('')}</ol>` : '';
    const rank = scoreRank(mine.score, v);
    const breakdown = mine.answers.length ? `<ul class="breakdown">${mine.answers.map(a => `<li><span class="q">${esc(a.q)}</span><span class="a">${esc(a.answer)}</span>${tierBadge(a.tier)}<span class="pts">+${a.pts}</span></li>`).join('')}</ul>` : '';
    const ch = S.challenge;
    const chLine = ch ? `<p class="challenge-result">${mine.score > ch.score ? '🏆 You beat' : mine.score === ch.score ? '🤝 You tied' : 'You didn\'t quite beat'} ${esc(ch.by)}'s ${ch.score}.</p>` : '';
    $('#final').innerHTML = `
      <div class="final-wrap">
        <div class="eyebrow">${v.daily ? 'Daily #' + dailyNo(v.daily) : v.mode === 'fuse' ? 'Fuse · game over' : 'Game over'}</div>
        <h2 class="final-score"><span>${mine.score}</span> <small>pts</small></h2>
        <p class="rank-title">${rank}</p>
        ${chLine}
        <div class="emoji-row">${mine.tiers.map(t => t ? `<span title="${TIERS[t].name}">${TIERS[t].emoji}</span>` : '<span title="Miss">⬛</span>').join('')}</div>
        ${podium}
        ${breakdown}
        <div class="final-actions">
          <button class="btn primary" id="shareBtn">Copy result</button>
          ${v.solo && !v.daily ? '<button class="btn" id="challengeBtn">Copy challenge link</button>' : ''}
          ${isHost && !v.daily ? `<button class="btn" id="againBtn">${v.solo ? 'Play again' : 'Back to lobby'}</button>` : ''}
          ${!isHost ? '<p class="muted small">Waiting for the host to start another game…</p>' : ''}
          <button class="btn ghost" id="homeBtn">Home</button>
        </div>
      </div>`;
    $('#shareBtn').onclick = () => copy(shareText(v, mine));
    const cb = $('#challengeBtn'); if (cb) cb.onclick = () => copy(`Can you beat my ${mine.score} on Obscura? Same prompts, same rules:\n${challengeLink(v, mine.score)}`);
    const ab = $('#againBtn'); if (ab) ab.onclick = () => { if (v.solo) { S.challenge = null; dispatch({ type: 'lobby' }); } else dispatch({ type: 'lobby' }); };
    $('#homeBtn').onclick = () => { teardown(); show('home'); renderHome(); };
  }
  function scoreRank(score, v) {
    const max = (v.mode === 'fuse' ? 0 : v.rounds * 100);
    if (!max) return score >= 600 ? 'Event horizon' : score >= 300 ? 'Deep-sky observer' : score >= 100 ? 'Stargazer' : 'Streetlight';
    const r = score / max;
    return r >= 0.8 ? 'Event horizon — absurdly obscure' : r >= 0.6 ? 'Deep-sky observer' : r >= 0.4 ? 'Astronomer' : r >= 0.2 ? 'Stargazer' : 'Streetlight';
  }

  // ---------- stats ----------
  function recordGame(v, mine) {
    const st = store.get('stats', { games: 0, tiers: [0, 0, 0, 0, 0, 0], best: 0, daily: {}, streak: 0, bestStreak: 0, lastDaily: null });
    st.games++;
    mine.tiers.forEach(t => { st.tiers[t] = (st.tiers[t] || 0) + 1; });
    if (v.mode === 'classic') st.best = Math.max(st.best, mine.score);
    if (v.daily && !st.daily[v.daily]) {
      st.daily[v.daily] = { score: mine.score, tiers: mine.tiers, answers: mine.answers };
      const y = new Date(); y.setDate(y.getDate() - 1);
      st.streak = st.lastDaily === todayStr(y) ? st.streak + 1 : 1;
      st.bestStreak = Math.max(st.bestStreak || 0, st.streak);
      st.lastDaily = v.daily;
    }
    store.set('stats', st);
  }
  function renderStats() {
    const st = store.get('stats', { games: 0, tiers: [0, 0, 0, 0, 0, 0], best: 0, daily: {}, streak: 0, bestStreak: 0 });
    const y = new Date(); y.setDate(y.getDate() - 1);
    const streak = st.lastDaily === todayStr() || st.lastDaily === todayStr(y) ? st.streak : 0;
    const total = st.tiers.reduce((a, b) => a + b, 0) || 1;
    const dailies = Object.entries(st.daily || {}).sort().slice(-7);
    $('#statsBody').innerHTML = `
      <div class="stat-grid">
        <div><b>${st.games}</b><span>games</span></div>
        <div><b>${streak}</b><span>daily streak</span></div>
        <div><b>${st.bestStreak || 0}</b><span>best streak</span></div>
        <div><b>${st.best}</b><span>best classic</span></div>
      </div>
      <h3>Answers by tier</h3>
      <div class="tier-bars">${[5, 4, 3, 2, 1, 0].map(t => `<div class="tb t${t}"><span class="tbl">${t ? TIERS[t].emoji + ' ' + TIERS[t].name : '⬛ Miss'}</span><span class="bar"><i style="width:${(100 * (st.tiers[t] || 0) / total).toFixed(1)}%"></i></span><span class="n">${st.tiers[t] || 0}</span></div>`).join('')}</div>
      ${dailies.length ? `<h3>Recent dailies</h3><ul class="dailies">${dailies.reverse().map(([d, r]) => `<li><span>#${dailyNo(d)}</span><span>${r.tiers.map(t => t ? TIERS[t].emoji : '⬛').join('')}</span><b>${r.score}</b></li>`).join('')}</ul>` : ''}
      <div class="row"><button class="btn small ghost" id="exportStats">Export my data</button><button class="btn small ghost" id="resetStats">Reset stats</button></div>`;
    $('#exportStats').onclick = () => copy(JSON.stringify(store.get('stats', {})));
    $('#resetStats').onclick = () => { if (confirm('Reset all stats on this device?')) { store.set('stats', null); renderStats(); renderHome(); } };
  }

  // ---------- HOME ----------
  $('#lobbyPlayers').addEventListener('click', e => { if (e.target.closest('[data-chg]')) openAvatarPicker(); });

  function renderHome() {
    renderAvatarBtn();
    const d = todayStr();
    $('#dailyTitle').textContent = `Daily #${dailyNo(d)}`;
    const st = store.get('stats', {}) || {};
    const played = st.daily && st.daily[d];
    $('#dailyMeta').innerHTML = played ? `Done today · <b>${played.score}</b> pts ${played.tiers.map(t => t ? TIERS[t].emoji : '⬛').join('')}` : 'Same 7 prompts for everyone, every day. 25 seconds each.';
    $('#dailyBtn').textContent = played ? 'View today\'s result' : 'Start the daily';
    $('#nameInput').value = store.get('name', '') || '';
    $('#netNote').textContent = 'Share a 4-letter code. No accounts or downloads.';
  }
  $('#dailyBtn').addEventListener('click', () => {
    const d = todayStr();
    const st = store.get('stats', {}) || {};
    if (st.daily && st.daily[d]) {
      const r = st.daily[d];
      receive({ phase: 'final', daily: d, me: 'me', hostId: 'me', solo: true, mode: 'classic', rounds: 7, s: {}, final: [{ pid: 'me', player: 'You', score: r.score, tiers: r.tiers, answers: r.answers || [], rank: 1 }] });
      S.view = null;
      return;
    }
    startSolo({ settings: { mode: 'classic', rounds: 7, timer: 25, intro: 5, skipVote: true, maxSkips: 2, spelling: 'standard', attempts: 0, cats: CATS() }, seed: 'daily-' + d, daily: d, autostart: true });
  });
  $('#soloBtn').addEventListener('click', () => startSolo({ settings: store.get('settings', {}) }));
  $('#hostBtn').addEventListener('click', hostRoom);
  $('#joinBtn').addEventListener('click', () => joinRoom($('#codeInput').value));
  $('#codeInput').addEventListener('keydown', e => { if (e.key === 'Enter') joinRoom($('#codeInput').value); });
  $('#codeInput').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); });
  $('#nameInput').addEventListener('change', e => store.set('name', e.target.value.trim().slice(0, 16)));
  $('#brandBtn').addEventListener('click', () => {
    if (S.role && S.view && S.view.phase !== 'lobby' && S.view.phase !== 'final' && !confirm('Leave the current game?')) return;
    teardown(); show('home'); renderHome();
  });

  // ---------- modals & prefs ----------
  $$('[data-open]').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.open;
    if (id === 'stats') renderStats();
    $('#' + id).showModal();
  }));
  $$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
  $('#prefSound').checked = prefs.sound; $('#prefMotion').checked = prefs.motion; $('#prefStars').checked = prefs.stars;
  document.body.classList.toggle('calm', prefs.motion);
  ['Sound', 'Motion', 'Stars'].forEach(k => $('#pref' + k).addEventListener('change', e => {
    prefs[k.toLowerCase()] = e.target.checked; store.set('prefs', prefs);
    document.body.classList.toggle('calm', prefs.motion); window.__sky.restart();
  }));

  // keyboard: Esc on fuzzy prompt → keep typing; Enter handled by form
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && S.view && S.view.rs && S.view.rs.pending) input.focus();
  });

  // ---------- boot ----------
  function boot() {
    renderHome();
    const q = new URLSearchParams(location.search);
    const room = q.get('room');
    const ch = q.get('ch');
    if (ch) {
      try {
        const p = JSON.parse(decodeURIComponent(escape(atob(ch.replace(/-/g, '+').replace(/_/g, '/')))));
        startSolo({ autostart: true, settings: clampSettings(p.s), seed: String(p.seed), challenge: { score: +p.score || 0, by: String(p.by || 'A friend').slice(0, 16) } });
        toast(`${String(p.by || 'A friend').slice(0, 16)} scored ${+p.score || 0}. Can you beat it?`, 4000);
        return;
      } catch (e) { toast('That challenge link looks broken.'); }
    }
    show('home');
    if (room) {
      $('#codeInput').value = room.toUpperCase().slice(0, 4);
      $('#nameInput').focus();
      toast('Enter your name and press Join', 3500);
    }
  }
  boot();
})();
