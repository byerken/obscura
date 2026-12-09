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
  const prefs = Object.assign({ sound: true, music: false, motion: matchMedia('(prefers-reduced-motion: reduce)').matches, stars: true }, store.get('prefs', {}));
  const Meta = window.Meta, Chip = window.Chip;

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
    if (document.body.dataset.screen !== id) window.scrollTo(0, 0);   // only on a real screen change, not on every re-render
    document.body.dataset.screen = id;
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
  // ---------- photo framing: drag to pan, slider / wheel / pinch to zoom, square output ----------
  const crop = { img: null, url: '', z: 1, ox: 0, oy: 0, V: 256, ptrs: new Map(), pinch: null };
  const cropBase = () => crop.V / Math.min(crop.img.naturalWidth, crop.img.naturalHeight);
  function cropClamp() {
    const k = cropBase() * crop.z, dw = crop.img.naturalWidth * k, dh = crop.img.naturalHeight * k;
    crop.ox = Math.min(0, Math.max(crop.V - dw, crop.ox));
    crop.oy = Math.min(0, Math.max(crop.V - dh, crop.oy));
  }
  function cropRect() { const k = cropBase() * crop.z; return [-crop.ox / k, -crop.oy / k, crop.V / k]; }
  function cropDraw() {
    if (!crop.img) return;
    cropClamp();
    const cv = $('#cropCv'), c = cv.getContext('2d'), s = cv.width / crop.V, k = cropBase() * crop.z;
    c.imageSmoothingQuality = 'high';
    c.fillStyle = '#060814'; c.fillRect(0, 0, cv.width, cv.height);
    c.drawImage(crop.img, crop.ox * s, crop.oy * s, crop.img.naturalWidth * k * s, crop.img.naturalHeight * k * s);
    const [sx, sy, sw] = cropRect();
    for (const id of ['#cropP1', '#cropP2', '#cropP3']) { const p = $(id).getContext('2d'); p.imageSmoothingQuality = 'high'; p.drawImage(crop.img, sx, sy, sw, sw, 0, 0, 112, 112); }
    const zr = $('#cropZoom'); zr.value = Math.round(crop.z * 100); zr.style.setProperty('--p', ((crop.z * 100 - zr.min) / (zr.max - zr.min) * 100).toFixed(1) + '%');
  }
  function cropZoomTo(z, cx, cy) {
    if (cx == null) { cx = crop.V / 2; cy = crop.V / 2; }
    z = Math.min(5, Math.max(1, z));
    const k0 = cropBase() * crop.z, k1 = cropBase() * z;
    crop.ox = cx - (cx - crop.ox) / k0 * k1; crop.oy = cy - (cy - crop.oy) / k0 * k1;
    crop.z = z; cropDraw();
  }
  function cropReset() {
    crop.z = 1;
    const k = cropBase();
    crop.ox = (crop.V - crop.img.naturalWidth * k) / 2;
    crop.oy = (crop.V - crop.img.naturalHeight * k) / 2;
    // tall photos (usually portraits): start nearer the top so the face is in frame
    if (crop.img.naturalHeight > crop.img.naturalWidth * 1.15) crop.oy = (crop.V - crop.img.naturalHeight * k) * 0.22;
    cropDraw();
  }
  async function openCropper(file) {
    const url = URL.createObjectURL(file);
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; }).catch(e => { URL.revokeObjectURL(url); throw e; });
    if (!img.naturalWidth || !img.naturalHeight) { URL.revokeObjectURL(url); throw new Error('empty'); }
    if (crop.url) URL.revokeObjectURL(crop.url);
    Object.assign(crop, { img, url });
    if ($('#avatarDlg').open) $('#avatarDlg').close();
    $('#cropDlg').showModal();
    cropReset();
    $('#cropCv').focus({ preventScroll: true });
  }
  function closeCropper() {
    if ($('#cropDlg').open) $('#cropDlg').close();
    if (crop.url) URL.revokeObjectURL(crop.url);
    crop.img = null; crop.url = ''; crop.ptrs.clear(); crop.pinch = null;
  }
  function cropOutput() {
    const [sx, sy, sw] = cropRect();
    const c = document.createElement('canvas'); c.width = c.height = 112;
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
    x.drawImage(crop.img, sx, sy, sw, sw, 0, 0, 112, 112);
    return c.toDataURL('image/jpeg', 0.72);
  }
  {
    const cv = $('#cropCv');
    const local = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * crop.V, (e.clientY - r.top) / r.height * crop.V]; };
    cv.addEventListener('pointerdown', e => { if (!crop.img) return; cv.setPointerCapture(e.pointerId); crop.ptrs.set(e.pointerId, local(e)); crop.pinch = null; cv.classList.add('grab'); });
    cv.addEventListener('pointermove', e => {
      if (!crop.img || !crop.ptrs.has(e.pointerId)) return;
      const prev = crop.ptrs.get(e.pointerId), cur = local(e);
      crop.ptrs.set(e.pointerId, cur);
      if (crop.ptrs.size === 1) { crop.ox += cur[0] - prev[0]; crop.oy += cur[1] - prev[1]; cropDraw(); return; }
      const [a, b] = [...crop.ptrs.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (crop.pinch) { crop.ox += mid[0] - crop.pinch.mid[0]; crop.oy += mid[1] - crop.pinch.mid[1]; cropZoomTo(crop.z * d / crop.pinch.d, mid[0], mid[1]); }
      crop.pinch = { d: d || 1, mid };
    });
    const up = e => { crop.ptrs.delete(e.pointerId); crop.pinch = null; if (!crop.ptrs.size) cv.classList.remove('grab'); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { if (!crop.img) return; e.preventDefault(); const [x, y] = local(e); cropZoomTo(crop.z * Math.exp(-e.deltaY * 0.0015), x, y); }, { passive: false });
    cv.addEventListener('keydown', e => {
      if (!crop.img) return;
      const mv = { ArrowLeft: [8, 0], ArrowRight: [-8, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key];
      if (mv) { e.preventDefault(); crop.ox += mv[0]; crop.oy += mv[1]; cropDraw(); }
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); cropZoomTo(crop.z * 1.1); }
      else if (e.key === '-' || e.key === '_') { e.preventDefault(); cropZoomTo(crop.z / 1.1); }
      else if (e.key === 'Enter') { e.preventDefault(); $('#cropOk').click(); }
    });
    $('#cropZoom').addEventListener('input', e => { if (crop.img) cropZoomTo(+e.target.value / 100); });
    $('#cropIn').addEventListener('click', () => crop.img && cropZoomTo(crop.z * 1.15));
    $('#cropOut').addEventListener('click', () => crop.img && cropZoomTo(crop.z / 1.15));
    $('#cropReset').addEventListener('click', () => crop.img && cropReset());
    $('#cropBack').addEventListener('click', () => { closeCropper(); openAvatarPicker(); });
    $('#cropDlg').addEventListener('cancel', () => closeCropper());
    $('#cropOk').addEventListener('click', () => {
      if (!crop.img) return;
      const d = cropOutput();
      closeCropper();
      setMyAvatar('p:' + E.hashStr(d).toString(36), d);
      toast('Photo set as your character');
    });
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
      await openCropper(f);
    } catch (err) { toast('Couldn\'t read that image. Try a JPEG or PNG.'); }
  });

  // ---------- sound (chiptune, see chip.js) ----------
  Chip.configure({ sfx: () => prefs.sound });
  const sfx = {
    tier(t) { if (!prefs.sound) return; const n = [0, 60, 64, 67, 71, 76][t] || 55; Chip.sfx.coin(); if (t >= 4) setTimeout(() => Chip.sfx.select(), 90); void n; },
    miss() { Chip.sfx.error(); },
    tick() { Chip.sfx.tick(); },
    heart() { Chip.sfx.heart(); },
    skip() { Chip.sfx.whoosh(); },
    boom() { Chip.sfx.sad(); },
  };
  let audioArmed = false;
  document.addEventListener('pointerdown', () => {
    if (audioArmed) return; audioArmed = true;
    Chip.unlockAudio(); if (prefs.music) Chip.music(true);
  }, { capture: true });
  // hover blips and click clicks on game-style buttons
  let lastBlip = 0;
  document.addEventListener('pointerover', e => {
    const b = e.target.closest('.mbtn, .btn, .hb, .icon-btn, .chip span, .seg span');
    if (!b || (e.relatedTarget && b.contains(e.relatedTarget)) || b.disabled) return;
    const t = performance.now(); if (t - lastBlip < 45) return; lastBlip = t;
    if (audioArmed) Chip.sfx.blip();
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('.mbtn, .btn, .icon-btn');
    if (b && !b.disabled && !b.closest('.hb')) Chip.sfx.select();
  });

  window.Dive.configure({ sound: () => prefs.sound, calm: () => prefs.motion });
  window.Arena.configure({ sound: () => prefs.sound, calm: () => prefs.motion });

  // ---------- pixel world (see world.js) ----------
  window.World.init($('#sky'));
  window.__sky = { restart() { window.World.set({ on: prefs.stars, calm: prefs.motion }); } };
  window.__sky.restart();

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
    S.game = new Game({ settings: opts.settings, seed: opts.seed, solo: true, daily: opts.daily || null, noPowers: !!opts.challenge, custom: loadCustom(), onChange: onGameChange });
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
    if (v.daily && v.phase !== 'final' && v.phase !== 'lobby') saveDailyRun(v);
    if (v.phase !== 'lobby' && v.phase !== 'final' && (!prev || prev.phase === 'lobby' || prev.phase === 'final')) resetTally(v);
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
      { k: 'rounds', label: 'Rounds', type: 'range', min: 1, max: 20, show: s => s.mode === 'classic' },
      { k: 'timer', label: 'Answer time', type: 'range', min: 8, max: 90, unit: 's', show: s => s.mode === 'classic' },
      { k: 'lives', label: 'Lives', type: 'range', min: 1, max: 5, show: s => s.mode === 'fuse' },
      { k: 'fuseStart', label: 'Fuse length', type: 'range', min: 5, max: 40, unit: 's', show: s => s.mode === 'fuse' },
      { k: 'fuseMin', label: 'Shortest fuse', type: 'range', min: 3, max: s => s.fuseStart, unit: 's', show: s => s.mode === 'fuse' },
      { k: 'intro', label: 'Read / veto window', type: 'range', min: 2, max: 15, unit: 's' },
      { k: 'skipVote', label: party ? 'Topic skip vote' : 'Allow skipping topics', type: 'toggle' },
      { k: 'skipRule', label: 'Skip needs', type: 'select', opts: [['majority', 'More than half'], ['twothirds', 'Two-thirds'], ['unanimous', 'Everyone'], ['any', 'Any one player']], show: s => s.skipVote && party },
      { k: 'maxSkips', label: 'Max skips per game', type: 'range', min: 1, max: 10, show: s => s.skipVote },
      { k: 'spelling', label: 'Spelling help', type: 'seg', opts: [['strict', 'Strict'], ['standard', 'Standard'], ['lenient', 'Lenient']], help: { strict: 'Exact spelling only (accents, caps, punctuation and filler words still ignored).', standard: 'Typos, surnames, plurals and short forms are accepted automatically. Rare answers need closer spelling.', lenient: 'Even more forgiving with typos.' } },
      { k: 'attempts', label: 'Tries per round', type: 'range', min: 1, max: 11, inf: true, show: s => s.mode === 'classic' },
      { k: 'uniqueBonus', label: 'Lone star bonus (+20 unique)', type: 'toggle', show: s => party && s.mode === 'classic' },
      { k: 'appeals', label: 'Room can vote to accept appeals', type: 'toggle', show: s => party && s.mode === 'classic' },
      { k: 'cats', label: 'Categories', type: 'cats' },
    ];
  }
  // number settings are sliders with -1/+1 buttons; "inf" sliders treat their top notch as unlimited (stored as 0)
  const rngLabel = (f, n) => f.inf && n >= f.max ? 'Unlimited' : n + (f.unit || '');
  function rngPaint(el) {
    const f = { unit: el.dataset.unit, inf: !!el.dataset.inf, max: +el.max };
    el.style.setProperty('--p', ((el.value - el.min) / Math.max(1, el.max - el.min) * 100).toFixed(1) + '%');
    const out = el.closest('.setting').querySelector('.rng-val'); if (out) out.textContent = rngLabel(f, +el.value);
  }
  let sliding = false, pendingSettings = null;
  function renderSettings(v, editable) {
    if (sliding) { pendingSettings = [v, editable]; return; }   // don't rebuild a slider under the user's finger
    const s = v.s, form = $('#settingsForm');
    const schema = settingsSchema(v);
    const cats = CATS().concat(v.customCount ? ['Custom'] : []);
    form.innerHTML = schema.filter(f => !f.show || f.show(s)).map(f => {
      const dis = editable ? '' : 'disabled';
      if (f.type === 'seg') {
        return `<div class="setting"><span class="lbl">${f.label}</span><div class="seg">${f.opts.map(([val, l]) =>
          `<label><input type="radio" name="${f.k}" value="${val}" ${String(s[f.k]) === String(val) ? 'checked' : ''} ${dis}><span>${l}</span></label>`).join('')}</div>${f.help ? `<p class="help muted small">${esc(f.help[s[f.k]] || '')}</p>` : ''}</div>`;
      }
      if (f.type === 'range') {
        const max = typeof f.max === 'function' ? f.max(s) : f.max;
        const val = f.inf && !+s[f.k] ? max : Math.min(max, Math.max(f.min, +s[f.k]));
        const p = ((val - f.min) / Math.max(1, max - f.min) * 100).toFixed(1);
        return `<div class="setting range"><div class="rng-head"><span class="lbl">${f.label}</span><b class="rng-val">${rngLabel({ ...f, max }, val)}</b></div>
          <div class="rng-row"><button type="button" class="rng-btn" data-step="-1" aria-label="${f.label}: one less" ${dis}>−</button>
          <input type="range" name="${f.k}" min="${f.min}" max="${max}" step="1" value="${val}" style="--p:${p}%" aria-label="${f.label}" ${f.unit ? `data-unit="${f.unit}"` : ''} ${f.inf ? 'data-inf="1"' : ''} ${dis}>
          <button type="button" class="rng-btn" data-step="1" aria-label="${f.label}: one more" ${dis}>+</button></div></div>`;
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
      else if (el.type === 'range') s[el.name] = el.dataset.inf && +el.value >= +el.max ? 0 : +el.value;
      else s[el.name] = isNaN(+el.value) ? el.value : +el.value;
    }
    s.cats = [...f.querySelectorAll('input[name=cats]:checked')].map(i => i.value);
    if (!s.cats.length) { toast('Pick at least one category'); s.cats = S.view.s.cats; }
    return s;
  }
  {
    const form = $('#settingsForm');
    const commit = el => el.dispatchEvent(new Event('change', { bubbles: true }));
    const endSlide = () => { if (!sliding) return; sliding = false; if (pendingSettings) { const a = pendingSettings; pendingSettings = null; setTimeout(() => renderSettings(...a), 0); } };
    form.addEventListener('input', e => { if (e.target.type === 'range') { rngPaint(e.target); Chip.sfx.tick(); } });
    form.addEventListener('pointerdown', e => { if (e.target.type === 'range') sliding = true; });
    addEventListener('pointerup', endSlide); addEventListener('pointercancel', endSlide);
    // -/+ buttons: tap for one step, hold to keep stepping
    let rep = null;
    const stopRep = () => { if (!rep) return; clearTimeout(rep.t); const el = rep.el; rep = null; sliding = false; commit(el); endSlide(); };
    form.addEventListener('pointerdown', e => {
      const b = e.target.closest('.rng-btn'); if (!b || b.disabled) return;
      e.preventDefault();
      const el = b.parentElement.querySelector('input[type=range]'), d = +b.dataset.step;
      const step = () => { const n = Math.min(+el.max, Math.max(+el.min, +el.value + d)); if (n !== +el.value) { el.value = n; rngPaint(el); Chip.sfx.tick(); } };
      sliding = true; step();
      rep = { el, t: 0 };
      const again = ms => { rep.t = setTimeout(() => { if (!rep) return; step(); again(70); }, ms); };
      again(420);
    });
    addEventListener('pointerup', stopRep); addEventListener('pointercancel', stopRep);
    form.addEventListener('keydown', e => {   // keyboard users: Enter/Space on a -/+ button
      const b = e.target.closest('.rng-btn'); if (!b || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault(); const el = b.parentElement.querySelector('input[type=range]');
      el.value = Math.min(+el.max, Math.max(+el.min, +el.value + +b.dataset.step)); rngPaint(el); commit(el);
    });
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
      intro: v.fuse && (v.fuse.count || v.fuse.booms) ? `Same topic continues · ${v.fuse.count ? v.fuse.count + ' named so far' : 'nothing named yet'}` : v.skip && v.skip.enabled && v.skip.left > 0 ? 'Read the prompt · skip it now if you want' : 'Read the prompt',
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
    trackLock(v);
    renderFeedback(v, prev);
    renderTrail(v);
    maybeDive(v);
    roundLoot(v);
    renderHotbar(v);
    renderHint(v);
    renderCombo(v);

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
    if (prev && prev.phase !== v.phase && v.phase === 'reveal') S.revealAt = performance.now();
    if (prev && prev.phase !== v.phase) {
      if (v.phase === 'boom') sfx.boom();
    }
    if (prev && prev.skip && v.skip && v.skip.left < prev.skip.left && v.skip.last) { sfx.skip(); toast(v.solo ? 'Topic skipped' : `Skipped “${v.skip.last.q}” (${v.skip.last.votes}/${v.skip.last.of} voted)`, 3000); }
    if (prev && v.fuse && prev.fuse && v.fuse.count > prev.fuse.count) {
      const c = v.fuse.chain[v.fuse.chain.length - 1];
      if (c) {
        if (c.pid === v.me) { input.value = ''; window.Dive.pop({ tier: c.tier, pts: c.pts }); fuseLoot(v, c); }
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
      S.revealAt = performance.now();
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
          sfx.miss(); input.select(); fxFlash('rgba(217,112,127,.14)'); shake();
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
    const loot = S.loot && S.loot.key === lootKey(v) ? S.loot : null;
    const lootRow = loot ? `<div class="loot-row"><span class="xp">+${loot.xp} XP</span><span class="cn"><i class="coin"></i>+${loot.coins}</span>${loot.combo >= 2 ? `<span class="cb">🔥 x${loot.combo} combo</span>` : ''}${loot.fast ? '<span class="cb">⚡ fast</span>' : ''}${loot.isNew ? '<span class="new">📖 new codex entry</span>' : ''}${loot.dbl ? '<span class="cb">✖2 doubled</span>' : ''}</div>` : '';
    const codex = Meta.codex(r.q);
    const total = [1, 2, 3, 4, 5].reduce((n, t) => n + r.list[t].length, 0);
    const pct = total ? Math.round(100 * codex.size / total) : 0;
    return `<div class="reveal card">
      <ul class="rv-list">${rows}</ul>${timer}
      ${lootRow}
      <div class="center">${nextBtn}${v.solo ? '<div class="muted small" style="margin-top:6px">or press Enter</div>' : ''}</div>
      <div class="codex"><div class="codex-head"><span>📖 CODEX</span><span>${codex.size} / ${total} found</span></div><div class="xpbar"><i style="width:${pct}%"></i></div></div>
      ${answerListHTML(r.list, r.rows.map(x => x.answer).filter(Boolean), null, codex)}
    </div>`;
  }
  function answerListHTML(list, highlight, used, got) {
    const hl = new Set((highlight || []).map(x => x.toLowerCase()));
    const us = new Set((used || []).map(x => x.toLowerCase()));
    got = got || new Set();
    const total = [1, 2, 3, 4, 5].reduce((n, t) => n + list[t].length, 0);
    return `<details class="answers"><summary>See all ${total} accepted answers</summary>
      ${[5, 4, 3, 2, 1].filter(t => list[t].length).map(t => `<div class="al-tier t${t}"><div class="al-head">${tierBadge(t)} <span class="muted small">${TIERS[t].pts} pts</span></div>
        <p>${list[t].map(n => `<span class="${hl.has(n.toLowerCase()) ? 'hl' : ''} ${us.has(n.toLowerCase()) ? 'used' : ''} ${got.has(n) ? 'got' : ''}">${esc(n)}</span>`).join('')}</p></div>`).join('')}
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
      <p class="muted">${b.out ? (mine ? 'You\'re out of lives.' : 'They\'re out of the game.') : `${b.lives} ${b.lives === 1 ? 'life' : 'lives'} left.`}
        ${b.keep ? `<b class="keep">Same topic continues.</b> ${b.count ? b.count + ' named so far, no repeats.' : 'Nobody has named one yet.'}` : 'New topic coming up…'}</p>
      ${b.keep ? (b.usedNames.length ? `<div class="chips used-names">${b.usedNames.map(n => `<span class="chip"><span>${esc(n)}</span></span>`).join('')}</div>` : '') : answerListHTML(b.list, [], b.usedNames)}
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

  // ---------- loot, power-ups, combos, effects ----------
  const POWERS = [
    { k: 'time', ic: '⏳', name: '+10 sec', cost: 15, tip: 'Add 10 seconds to the clock' },
    { k: 'scout', ic: '🔍', name: 'Scout', cost: 25, tip: 'Reveal the shape of a rare answer' },
    { k: 'double', ic: '✖2', name: 'Double', cost: 40, tip: 'This round scores double' },
  ];
  function lootKey(v) { return v.seed + '|' + v.round + '|' + (v.topic ? v.topic.q : ''); }
  function resetTally(v) { S.tally = { xp: 0, coins: 0, ach: [], lvFrom: Meta.lv().lv, found: 0, key: v.seed }; }
  function comboOf(tiers) { let n = 0; for (let i = tiers.length - 1; i >= 0 && tiers[i] >= 3; i--) n++; return n; }

  // wait for the plunge (and any banner) to finish before showing loot effects
  function later(fn) {
    const go = () => { if (window.Dive.active() || S.bannerBusy) setTimeout(go, 160); else fn(); };
    go();
  }

  // remember how much time was left at the moment you locked in (for the Clutch trophy)
  function trackLock(v) {
    const r = v.rs && v.rs.result;
    const k = lootKey(v);
    if (v.phase === 'answer' && r && !r.miss && S.lockKey !== k) { S.lockKey = k; S.lockLeft = v.deadline - now(); }
  }

  function roundLoot(v) {
    if (v.mode !== 'classic' || v.phase !== 'reveal' || !v.reveal) return;
    const k = lootKey(v);
    if (S.lootDone === k) return;
    S.lootDone = k;
    const row = v.reveal.rows.find(x => x.pid === v.me);
    const meP = v.players.find(p => p.id === v.me);
    if (!row || !meP || meP.spectator) return;
    const pts = (row.pts || 0) + (row.bonus || 0);
    const r = v.rs && v.rs.result;
    const combo = row.tier >= 3 ? comboOf(v.myTiers || []) : 0;
    const fast = !!(r && !r.miss && r.secs != null && r.secs <= 5 && row.tier);
    const xp = pts + 5 + (combo >= 2 ? combo * 5 : 0);
    const coins = Math.floor(pts / 10) + (combo >= 2 ? combo : 0) + (fast ? 2 : 0);
    const isNew = row.answer ? Meta.discover(v.reveal.q, row.answer) : false;
    if (isNew && S.tally) S.tally.found++;
    S.loot = { key: k, xp, coins, combo, fast, isNew, dbl: !!row.double };
    S.bodyHTML = null;   // redraw the reveal card with the loot row
    later(() => {
      Meta.award(xp, coins, 'round');
      flyLoot(xp, coins);
      if (row.tier >= 3) Meta.unlock('star');
      if (row.tier >= 4) Meta.unlock('nebula');
      if (row.tier >= 5) Meta.unlock('quasar');
      if (combo >= 3) Meta.unlock('combo3');
      if (combo >= 5) Meta.unlock('combo5');
      if (r && !r.miss && row.tier && r.secs != null && r.secs <= 3) Meta.unlock('speed');
      if (row.tier && S.lockKey === k && S.lockLeft != null && S.lockLeft < 2000) Meta.unlock('clutch');
    });
  }
  function fuseLoot(v, c) {
    const xp = c.pts + 3, coins = Math.floor(c.pts / 10);
    Meta.discover(v.topic && v.topic.q, c.answer);
    later(() => {
      Meta.award(xp, coins, 'round'); flyLoot(xp, coins);
      if (c.tier >= 3) Meta.unlock('star');
      if (c.tier >= 4) Meta.unlock('nebula');
      if (c.tier >= 5) Meta.unlock('quasar');
    });
  }

  function renderHotbar(v) {
    const hb = $('#hotbar');
    const rs = v.rs || {};
    const on = v.powersOK && v.mode === 'classic' && (v.phase === 'intro' || (v.phase === 'answer' && !rs.result));
    if (!on) { hb.hidden = true; if (hb.innerHTML) hb.innerHTML = ''; return; }
    hb.hidden = false;
    const coins = Meta.get().coins, used = rs.powers || {};
    const html = POWERS.map(p => {
      const dis = used[p.k] || v.phase !== 'answer' || coins < p.cost;
      return `<button type="button" class="hb t-${p.k} ${used[p.k] ? 'used' : ''} ${p.k === 'double' && rs.double ? 'active-double' : ''}" data-power="${p.k}" ${dis ? 'disabled' : ''} title="${esc(p.tip)}${coins < p.cost && !used[p.k] ? ' (not enough coins)' : ''}"><span class="ic">${p.ic}</span><b>${esc(p.name)}</b><small><i class="coin"></i>${p.cost}</small></button>`;
    }).join('') + (v.phase === 'intro' ? '<div class="hotbar-note">Power-ups unlock when the clock starts</div>' : '');
    if (hb.innerHTML !== html) hb.innerHTML = html;
  }
  $('#hotbar').addEventListener('click', e => {
    const b = e.target.closest('[data-power]'); if (!b || b.disabled) return;
    const p = POWERS.find(x => x.k === b.dataset.power);
    if (!p || S.role !== 'solo' || !S.game) return;
    if (Meta.get().coins < p.cost) { toast('Not enough coins'); return; }
    if (!S.game.power(S.me, p.k)) return;
    Meta.spend(p.cost);
    Chip.sfx.power();
    const r = b.getBoundingClientRect();
    fxNum(r.left + r.width / 2, r.top - 6, `-${p.cost}`, 'var(--gold)');
    fxBurst(r.left + r.width / 2, r.top + r.height / 2, p.k === 'double' ? '#c98fb8' : p.k === 'scout' ? '#e3c26a' : '#8ccfdc');
    Meta.unlock('power');
    const v = S.game.view(S.me);
    if (v.rs && v.rs.powers && POWERS.every(x => v.rs.powers[x.k])) Meta.unlock('loadout');
    if (p.k === 'time') toast('+10 seconds!');
    if (p.k === 'double') toast('This round scores double!');
    input.focus({ preventScroll: true });
  });

  function renderHint(v) {
    const box = $('#hintBox');
    const h = v.rs && v.rs.hint;
    const on = h && (v.phase === 'answer' || v.phase === 'reveal') && !(v.phase === 'answer' && v.rs.result);
    if (!on || v.phase === 'reveal') { box.hidden = true; box.innerHTML = ''; return; }
    const html = `<span class="hk">🔍 Scout report · a ${TIERS[h.tier].name} answer looks like</span><span class="mask">${esc([...h.mask].map(c => c === ' ' ? ' ' : c).join(' '))}</span>`;
    box.hidden = false;
    if (box.innerHTML !== html) box.innerHTML = html;
  }

  function renderCombo(v) {
    const el = $('#combo');
    const n = v.mode === 'classic' ? comboOf(v.myTiers || []) : 0;
    el.hidden = n < 2;
    el.textContent = n >= 2 ? `🔥 x${n} COMBO` : '';
  }

  // ---------- effects ----------
  function fxNum(x, y, text, color, opts) {
    const el = document.createElement('div');
    el.className = 'fx-num'; el.textContent = text; el.style.left = x + 'px'; el.style.top = y + 'px';
    if (color) el.style.setProperty('--c', color);
    $('#fxLayer').appendChild(el);
    const dy = (opts && opts.dy) || -60;
    const a = el.animate([{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.2)', opacity: 1, offset: .2 }, { transform: `translate(-50%, calc(-50% + ${dy}px)) scale(1)`, opacity: 0 }],
      { duration: prefs.motion ? 600 : 1100, easing: 'steps(12)' });
    a.onfinish = () => el.remove(); setTimeout(() => el.remove(), 1500);
  }
  function fxBurst(x, y, color, n) {
    if (prefs.motion) return;
    for (let i = 0; i < (n || 14); i++) {
      const el = document.createElement('i');
      el.className = 'fx-px'; el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.setProperty('--c', color);
      $('#fxLayer').appendChild(el);
      const ang = Math.random() * Math.PI * 2, d = 40 + Math.random() * 70;
      const a = el.animate([{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(ang) * d}px), calc(-50% + ${Math.sin(ang) * d + 30}px))`, opacity: 0 }],
        { duration: 500 + Math.random() * 300, easing: 'steps(8)' });
      a.onfinish = () => el.remove(); setTimeout(() => el.remove(), 1000);
    }
  }
  function fxFlash(color) {
    if (prefs.motion) return;
    const el = document.createElement('div'); el.className = 'fx-flash'; el.style.setProperty('--c', color);
    $('#fxLayer').appendChild(el); setTimeout(() => el.remove(), 400);
  }
  function shake() {
    if (prefs.motion) return;
    document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake');
    setTimeout(() => document.body.classList.remove('shake'), 350);
  }
  // coins fly from the middle of the screen into the coin counter
  function flyLoot(xp, coins) {
    const target = $('#tbCoins').getBoundingClientRect();
    const sx = innerWidth / 2, sy = innerHeight * 0.42;
    fxNum(sx, sy - 30, `+${xp} XP`, 'var(--green)', { dy: -50 });
    const n = Math.min(8, Math.max(coins ? 1 : 0, Math.ceil(coins / 2)));
    if (!n || prefs.motion || !target.width) { renderChips(); if (coins) Chip.sfx.coin(); return; }
    for (let i = 0; i < n; i++) {
      const c = document.createElement('i'); c.className = 'coin';
      c.style.cssText = `position:absolute;left:${sx}px;top:${sy}px;width:16px;height:16px`;
      $('#fxLayer').appendChild(c);
      const mx = sx + (Math.random() - .5) * 160, my = sy - 40 - Math.random() * 60;
      const a = c.animate([{ transform: 'translate(-50%,-50%)' }, { transform: `translate(${mx - sx}px, ${my - sy}px)`, offset: .35 }, { transform: `translate(${target.left + 10 - sx}px, ${target.top + target.height / 2 - sy}px) scale(.7)` }],
        { duration: 700 + i * 70, easing: 'ease-in', delay: i * 40 });
      const done = () => { c.remove(); if (i === n - 1) { renderChips(true); Chip.sfx.coin(); } };
      a.onfinish = done; setTimeout(() => { if (c.isConnected) done(); }, 1600);
    }
  }

  // ---------- trophies, level-ups and banners ----------
  const bannerQ = [];
  function banner(text, sub, color, sound) {
    bannerQ.push({ text, sub, color, sound });
    if (!S.bannerBusy) nextBanner();
  }
  function nextBanner() {
    const b = bannerQ.shift();
    const el = $('#banner');
    if (!b) { S.bannerBusy = false; el.hidden = true; el.innerHTML = ''; return; }
    S.bannerBusy = true;
    el.style.setProperty('--bc', b.color || 'var(--gold)');
    el.innerHTML = `<div class="bn-band"></div><div class="bn-txt"><b>${esc(b.text)}</b>${b.sub ? `<small>${esc(b.sub)}</small>` : ''}</div>`;
    el.hidden = false;
    if (b.sound) b.sound();
    setTimeout(nextBanner, prefs.motion ? 1600 : 2250);
  }
  function achToast(ico, kicker, name, desc, cls) {
    const el = document.createElement('div');
    el.className = 'ach ' + (cls || '');
    el.innerHTML = `<span class="ai">${ico}</span><em>${esc(kicker)}</em><b>${esc(name)}</b><small>${esc(desc)}</small>`;
    $('#achStack').appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 350); }, 4200);
  }
  Meta.on(ev => {
    if (ev.type === 'award' && S.tally) { S.tally.xp += Math.round(ev.xp || 0); S.tally.coins += Math.round(ev.coins || 0); }
    if (ev.type === 'unlock') {
      if (S.tally) S.tally.ach.push(ev.ach);
      later(() => { achToast(ev.ach.ico, 'Trophy unlocked', ev.ach.name, ev.ach.desc); Chip.sfx.unlock(); renderProfile(); });
    }
    if (ev.type === 'levelup') {
      later(() => {
        banner('LEVEL UP!', `LV ${ev.to} · ${ev.title}`, 'var(--green)', () => Chip.sfx.levelup());
        achToast('🆙', 'Level up', `Level ${ev.to}`, `New title: ${ev.title}`, 'lvl');
      });
    }
    if (ev.type === 'spend' || ev.type === 'reset' || (ev.type === 'award' && ev.why !== 'round')) renderChips();
    if (ev.type === 'spend' && S.view) renderHotbar(S.view);
  });
  function renderChips(bump) {
    const m = Meta.get(), L = Meta.lv();
    $('#tbLv').textContent = 'LV ' + L.lv;
    $('#tbCoins b').textContent = m.coins;
    if (bump) { const c = $('#tbCoins'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
    if (S.view && document.body.dataset.screen === 'game') renderHotbar(S.view);
    renderProfile();
  }
  function renderProfile() {
    const m = Meta.get(), L = Meta.lv();
    $('#pcLv').textContent = 'LV ' + L.lv;
    $('#pcTitle').textContent = L.title;
    $('#pcXp').style.width = (100 * L.into / L.need).toFixed(1) + '%';
    $('#pcXpNum').textContent = `${L.into} / ${L.need} XP`;
    $('#pcCoins').textContent = m.coins;
    $('#pcAch').textContent = `${Object.keys(m.ach).length}/${Meta.ACH.length}`;
    $('#pcCodex').textContent = m.found;
    $('#pcTrophies').innerHTML = Meta.ACH.filter(a => m.ach[a.id]).map(a => `<span title="${esc(a.name)}: ${esc(a.desc)}">${a.ico}</span>`).join('');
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
      const frac = showClock ? Math.min(1, rem / total) : 0;
      $('#timerBar').style.transform = `scaleX(${frac})`;
      const lvl = v.phase === 'intro' ? 'hi' : frac > 0.5 ? 'hi' : frac > 0.25 ? 'mid' : 'low';
      if ($('#timerWrap').dataset.lvl !== lvl) $('#timerWrap').dataset.lvl = lvl;
      const waiting = v.phase === 'answer' && v.rs && v.rs.result;
      const hot = showClock && v.phase !== 'intro' && rem < 5000 && !waiting;
      document.body.classList.toggle('hot', hot);
      window.World.heat(hot ? 1 - rem / 5000 : 0);
      if (hot && secs !== S.lastBeep && secs > 0) { S.lastBeep = secs; if (secs <= 3) sfx.tick(); sfx.heart(); }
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
    } else if (S.heatOn !== false) { S.heatOn = false; window.World.heat(0); document.body.classList.remove('hot'); }
    if (document.body.dataset.screen === 'game') S.heatOn = true;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- FINAL ----------
  function shareText(v, mine) {
    const emojis = mine.tiers.map(t => t ? TIERS[t].emoji : '⬛').join('');
    if (v.daily) return `Bernargoat Daily #${dailyNo(v.daily)} · ${mine.score} pts\n${emojis}\n${BASE}`;
    return `Bernargoat · ${mine.score} pts${v.mode === 'fuse' ? ' (fuse)' : ''}\n${emojis}`;
  }
  function challengeLink(v, score) {
    const payload = { seed: v.seed, s: v.s, score, by: store.get('name', '') || 'A friend' };
    const enc = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return BASE + '?ch=' + enc;
  }
  // party rematch: everyone taps Play again; it starts by itself once all connected players are in
  function rematchHTML(v) {
    const isHost = v.me === v.hostId;
    const here = v.players.filter(p => p.connected);
    const inP = here.filter(p => p.again), me = here.find(p => p.id === v.me);
    const mineIn = !!(me && me.again);
    const who = inP.length ? inP.map(p => esc(p.name)).join(', ') : 'nobody yet';
    return `<div class="rematch">
      <button class="btn ${mineIn ? 'ok' : 'primary'} big" id="rematchBtn" aria-pressed="${mineIn}">${mineIn ? '✓ You\'re in' : '↻ Play again'}</button>
      <p class="small"><b>${inP.length} / ${here.length}</b> ready: ${who}.</p>
      <p class="muted small">${mineIn ? 'Starts as soon as everyone is in. Tap again to back out.' : 'Same room, same settings. Starts when everyone taps it.'}</p>
      ${isHost ? `<div class="row"><button class="btn small" id="rematchNow" ${inP.length ? '' : 'disabled'}>Start now</button><button class="btn small ghost" id="againBtn">Back to lobby</button></div>` : ''}
    </div>`;
  }
  function bindRematch() {
    const rb = $('#rematchBtn'); if (rb) rb.onclick = () => dispatch({ type: 'again' });
    const rn = $('#rematchNow'); if (rn) rn.onclick = () => dispatch({ type: 'start' });
    const ab = $('#againBtn'); if (ab) ab.onclick = () => dispatch({ type: 'lobby' });
  }
  function renderFinal(v, prev) {
    const isHost = v.me === v.hostId;
    // already on this results screen: only refresh the rematch box so the loot panel and scroll stay put
    if (prev && prev.phase === 'final' && !v.solo && $('#rematchBox')) { $('#rematchBox').innerHTML = rematchHTML(v); bindRematch(); return; }
    const mine = v.final.find(f => f.pid === v.me) || v.final[0] || { score: 0, tiers: [], answers: [] };
    const fresh = !!(prev && prev.phase !== 'final');
    if (fresh) { recordGame(v, mine); gameOverLoot(v, mine); }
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
        ${!v.solo ? `<div id="rematchBox">${rematchHTML(v)}</div>` : ''}
        ${fresh && S.tally ? lootPanelHTML() : ''}
        <div class="emoji-row">${mine.tiers.map(t => t ? `<span title="${TIERS[t].name}">${TIERS[t].emoji}</span>` : '<span title="Miss">⬛</span>').join('')}</div>
        ${podium}
        ${breakdown}
        <div class="final-actions">
          <button class="btn ${v.solo ? 'primary' : ''}" id="shareBtn">Copy result</button>
          ${v.solo && !v.daily ? '<button class="btn" id="challengeBtn">Copy challenge link</button>' : ''}
          ${v.solo && isHost && !v.daily ? '<button class="btn" id="againBtn">Play again</button>' : ''}
          <button class="btn ghost" id="homeBtn">Home</button>
        </div>
      </div>`;
    $('#shareBtn').onclick = () => copy(shareText(v, mine));
    const cb = $('#challengeBtn'); if (cb) cb.onclick = () => copy(`Can you beat my ${mine.score} on Bernargoat? Same prompts, same rules:\n${challengeLink(v, mine.score)}`);
    if (v.solo) { const ab = $('#againBtn'); if (ab) ab.onclick = () => { S.challenge = null; dispatch({ type: 'lobby' }); }; }
    else bindRematch();
    $('#homeBtn').onclick = () => { teardown(); show('home'); renderHome(); };
  }
  function gameOverLoot(v, mine) {
    const multi = v.final.length > 1;
    const st = store.get('stats', {}) || {};
    // banner first, so it plays before any level-up
    let text = 'GAME CLEAR', color = 'var(--gold)', snd = () => Chip.sfx.fanfare();
    if (v.daily) text = 'DAILY COMPLETE';
    else if (v.mode === 'fuse') {
      if (multi && mine.rank === 1) { text = 'LAST ONE STANDING'; color = 'var(--green)'; }
      else { text = 'BLOWN UP'; color = 'var(--red)'; snd = () => Chip.sfx.sad(); }
    } else if (multi) {
      if (mine.rank === 1) text = 'VICTORY!';
      else { text = `#${mine.rank} PLACE`; color = 'var(--accent)'; }
    } else {
      const r = mine.score / Math.max(1, v.rounds * 100);
      text = r >= 0.6 ? 'LEGENDARY RUN' : r >= 0.35 ? 'GREAT RUN' : 'GAME CLEAR';
      if (r >= 0.6) color = 'var(--t5)';
    }
    banner(text, `${mine.score} PTS · ${scoreRank(mine.score, v)}`, color, snd);
    // completion bonus
    const bonusXp = (v.daily ? 50 : 25) + (multi && mine.rank === 1 ? 25 : 0);
    const bonusCoins = (v.daily ? 20 : 10) + (multi && mine.rank === 1 ? 10 : 0);
    Meta.award(bonusXp, bonusCoins, 'game');
    Meta.gamePlayed();
    Meta.unlock('first');
    if (v.daily) Meta.unlock('daily');
    if ((st.streak || 0) >= 3 && v.daily) Meta.unlock('streak3');
    if (!v.solo && multi) Meta.unlock('party');
    if (!v.solo && multi && mine.rank === 1) Meta.unlock('winner');
    if (v.mode === 'classic' && mine.tiers.length >= 3 && mine.tiers.every(t => t > 0)) Meta.unlock('flawless');
    if (v.mode === 'classic' && mine.score >= 500) Meta.unlock('score500');
    renderChips();
  }
  function lootPanelHTML() {
    const t = S.tally, L = Meta.lv();
    const ups = L.lv > t.lvFrom ? `<div class="unlocked"><div><span>🆙</span><b>Level up! LV ${t.lvFrom} → LV ${L.lv} · ${esc(L.title)}</b></div></div>` : '';
    const ach = t.ach.length ? `<h3>Trophies unlocked</h3><div class="unlocked">${t.ach.map(a => `<div><span>${a.ico}</span><span><b>${esc(a.name)}</b><br><small class="muted">${esc(a.desc)}</small></span></div>`).join('')}</div>` : '';
    return `<div class="loot-pnl card">
      <h3>Loot this game</h3>
      <div class="loot-grid">
        <div class="xp"><b>+${t.xp}</b><small>XP</small></div>
        <div class="cn"><b>+${t.coins}</b><small>coins</small></div>
        <div class="cx"><b>+${t.found}</b><small>codex entries</small></div>
      </div>
      <div class="pc-lv"><span class="lv-badge">LV ${L.lv}</span><span class="pc-title">${esc(L.title)}</span></div>
      <div class="xpbar"><i style="width:${(100 * L.into / L.need).toFixed(1)}%"></i></div>
      ${ups}${ach}
    </div>`;
  }
  function scoreRank(score, v) {
    const max = (v.mode === 'fuse' ? 0 : v.rounds * 100);
    if (!max) return score >= 600 ? 'Event horizon' : score >= 300 ? 'Deep-sky observer' : score >= 100 ? 'Stargazer' : 'Streetlight';
    const r = score / max;
    return r >= 0.8 ? 'Event horizon — absurdly obscure' : r >= 0.6 ? 'Deep-sky observer' : r >= 0.4 ? 'Astronomer' : r >= 0.2 ? 'Stargazer' : 'Streetlight';
  }

  // ---------- one daily per device ----------
  // The run is saved as it goes. Leaving or reloading mid-daily locks it in with the score so far.
  function saveDailyRun(v) {
    const me = v.players.find(p => p.id === v.me);
    store.set('dailyRun', { d: v.daily, score: me ? me.score : 0, tiers: (v.myTiers || []).slice(0, 7), round: v.round });
  }
  function lockDaily(d, rec) {
    const st = store.get('stats', { games: 0, tiers: [0, 0, 0, 0, 0, 0], best: 0, daily: {}, streak: 0, bestStreak: 0, lastDaily: null });
    st.daily = st.daily || {};
    if (!st.daily[d]) {
      st.daily[d] = rec;
      const y = new Date(); y.setDate(y.getDate() - 1);
      st.streak = st.lastDaily === todayStr(y) ? (st.streak || 0) + 1 : 1;
      st.bestStreak = Math.max(st.bestStreak || 0, st.streak);
      st.lastDaily = d;
    }
    store.set('stats', st);
    const run = store.get('dailyRun', null); if (run && run.d === d) store.set('dailyRun', null);
    return st;
  }
  // a daily that was started but never reached the results screen
  function settleDailyRun() {
    const run = store.get('dailyRun', null);
    if (!run || !run.d) return;
    if (S.view && S.view.daily === run.d && S.view.phase !== 'final') return;   // still being played right now
    const st = store.get('stats', {}) || {};
    if (st.daily && st.daily[run.d]) { store.set('dailyRun', null); return; }
    lockDaily(run.d, { score: run.score || 0, tiers: run.tiers || [], answers: [], quit: true });
  }

  // ---------- stats ----------
  function recordGame(v, mine) {
    const st = store.get('stats', { games: 0, tiers: [0, 0, 0, 0, 0, 0], best: 0, daily: {}, streak: 0, bestStreak: 0, lastDaily: null });
    st.games++;
    mine.tiers.forEach(t => { st.tiers[t] = (st.tiers[t] || 0) + 1; });
    if (v.mode === 'classic') st.best = Math.max(st.best, mine.score);
    store.set('stats', st);
    if (v.daily) lockDaily(v.daily, { score: mine.score, tiers: mine.tiers, answers: mine.answers });
  }
  function renderStats() {
    const st = store.get('stats', { games: 0, tiers: [0, 0, 0, 0, 0, 0], best: 0, daily: {}, streak: 0, bestStreak: 0 });
    const y = new Date(); y.setDate(y.getDate() - 1);
    const streak = st.lastDaily === todayStr() || st.lastDaily === todayStr(y) ? st.streak : 0;
    const total = st.tiers.reduce((a, b) => a + b, 0) || 1;
    const dailies = Object.entries(st.daily || {}).sort().slice(-7);
    const m = Meta.get(), L = Meta.lv();
    $('#statsBody').innerHTML = `
      <div class="pc-lv"><span class="lv-badge">LV ${L.lv}</span><span class="pc-title">${esc(L.title)}</span><span class="muted small" style="margin-left:auto">${m.xp} XP total</span></div>
      <div class="xpbar"><i style="width:${(100 * L.into / L.need).toFixed(1)}%"></i></div>
      <div class="xp-num" style="margin-bottom:14px">${L.into} / ${L.need} XP to LV ${L.lv + 1}</div>
      <div class="stat-grid">
        <div><b>${st.games}</b><span>games</span></div>
        <div><b>${streak}</b><span>daily streak</span></div>
        <div><b>${st.bestStreak || 0}</b><span>best streak</span></div>
        <div><b>${st.best}</b><span>best classic</span></div>
      </div>
      <h3>Answers by tier</h3>
      <div class="tier-bars">${[5, 4, 3, 2, 1, 0].map(t => `<div class="tb t${t}"><span class="tbl">${t ? TIERS[t].emoji + ' ' + TIERS[t].name : '⬛ Miss'}</span><span class="bar"><i style="width:${(100 * (st.tiers[t] || 0) / total).toFixed(1)}%"></i></span><span class="n">${st.tiers[t] || 0}</span></div>`).join('')}</div>
      <h3>Trophies · ${Object.keys(m.ach).length}/${Meta.ACH.length}</h3>
      <div class="ach-grid">${Meta.ACH.map(a => `<div class="${m.ach[a.id] ? '' : 'locked'}"><span class="ai">${a.ico}</span><b>${esc(a.name)}</b><small>${esc(a.desc)}</small></div>`).join('')}</div>
      <p class="muted small">🪙 ${m.coins} coins · 📖 ${m.found} answers in your codex</p>
      ${dailies.length ? `<h3>Recent dailies</h3><ul class="dailies">${dailies.reverse().map(([d, r]) => `<li><span>#${dailyNo(d)}</span><span>${r.tiers.map(t => t ? TIERS[t].emoji : '⬛').join('')}</span><b>${r.score}</b></li>`).join('')}</ul>` : ''}
      <div class="row"><button class="btn small ghost" id="exportStats">Export my data</button><button class="btn small ghost" id="resetStats">Reset stats</button></div>`;
    $('#exportStats').onclick = () => copy(JSON.stringify(store.get('stats', {})));
    $('#resetStats').textContent = 'Reset everything';
    $('#resetStats').onclick = () => { if (confirm('Reset stats, levels, coins, trophies and codex on this device? This cannot be undone.')) { store.set('stats', null); Meta.reset(); renderStats(); renderHome(); } };
  }

  // ---------- HOME ----------
  $('#lobbyPlayers').addEventListener('click', e => { if (e.target.closest('[data-chg]')) openAvatarPicker(); });

  function renderHome() {
    renderAvatarBtn();
    settleDailyRun();
    const d = todayStr();
    const st = store.get('stats', {}) || {};
    const played = st.daily && st.daily[d];
    $('#dailyTitle').textContent = played ? `DAILY #${dailyNo(d)} ✓` : `DAILY QUEST #${dailyNo(d)}`;
    $('#dailyMeta').innerHTML = played ? `${played.quit ? 'Ended early' : 'Cleared'} · <b>${played.score}</b> pts${played.tiers.length ? ' ' + played.tiers.map(t => t ? TIERS[t].emoji : '⬛').join('') : ''} · tap to view` : 'Same 7 prompts for everyone today. Power-up free, so it\'s fair.';
    $('#dailyBtn').classList.toggle('done', !!played);
    renderChips();
    $('#nameInput').value = store.get('name', '') || '';
    $('#netNote').textContent = 'Share a 4-letter code. No accounts or downloads.';
  }
  $('#dailyBtn').addEventListener('click', () => {
    const d = todayStr();
    settleDailyRun();
    const st = store.get('stats', {}) || {};
    if (st.daily && st.daily[d]) {
      const r = st.daily[d];
      receive({ phase: 'final', daily: d, me: 'me', hostId: 'me', solo: true, mode: 'classic', rounds: 7, s: {}, final: [{ pid: 'me', player: 'You', score: r.score, tiers: r.tiers, answers: r.answers || [], rank: 1 }] });
      S.view = null;
      return;
    }
    store.set('dailyRun', { d, score: 0, tiers: [], round: 0 });   // counts as played from the first second
    startSolo({ settings: { mode: 'classic', rounds: 7, timer: 25, intro: 5, skipVote: true, maxSkips: 2, spelling: 'standard', attempts: 0, cats: CATS() }, seed: 'daily-' + d, daily: d, autostart: true });
  });
  $('#soloBtn').addEventListener('click', () => startSolo({ settings: store.get('settings', {}) }));
  $('#hostBtn').addEventListener('click', hostRoom);
  $('#joinBtn').addEventListener('click', () => joinRoom($('#codeInput').value));
  $('#codeInput').addEventListener('keydown', e => { if (e.key === 'Enter') joinRoom($('#codeInput').value); });
  $('#codeInput').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); });
  $('#nameInput').addEventListener('change', e => store.set('name', e.target.value.trim().slice(0, 16)));
  $('#brandBtn').addEventListener('click', () => {
    if (S.role && S.view && S.view.phase !== 'lobby' && S.view.phase !== 'final' && !confirm(S.view.daily ? 'Leave the daily? You only get one go per day, so it ends here with your score so far.' : 'Leave the current game?')) return;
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

  // ---------- title screen bits ----------
  $('#logo').innerHTML = [...'BERNARGOAT'].map((c, i) => `<span style="animation-delay:${-i * 0.18}s">${c}</span>`).join('');
  const SPLASH = ['203 topics!', 'Obvious is boring!', 'Dig deeper!', 'Now with power-ups!', 'Try Praseodymium!', 'No ads. No accounts.', 'Rarer = richer!', 'Collect the codex!', 'Bring 11 friends!', 'Quasars are real!', 'Skip the boring ones!', 'Mind the blob!'];
  let splashI = Math.floor(Math.random() * SPLASH.length);
  function setSplash() { $('#splash').textContent = SPLASH[splashI % SPLASH.length]; }
  $('#splash').addEventListener('click', () => { splashI++; setSplash(); Chip.sfx.blip(); });
  $('#splash').style.pointerEvents = 'auto';
  setSplash();
  $('#partyBtn').addEventListener('click', () => {
    const p = $('#partyPanel'), open = p.hidden;
    p.hidden = !open; $('#partyBtn').setAttribute('aria-expanded', String(open));
    $('#partyBtn .mb-go').textContent = open ? '▲' : '▼';
    if (open) setTimeout(() => $('#hostBtn').focus(), 30);
  });
  // arrow keys move through the main menu like a game
  document.addEventListener('keydown', e => {
    if (document.body.dataset.screen !== 'home' || document.querySelector('dialog[open]')) return;
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA')) return;
    const items = $$('#menu .mbtn, #partyPanel:not([hidden]) button').filter(b => b.offsetParent);
    let i = items.indexOf(a);
    i = e.key === 'ArrowDown' ? (i + 1) % items.length : (i <= 0 ? items.length - 1 : i - 1);
    items[i].focus(); Chip.sfx.blip(); e.preventDefault();
  });
  // music toggle
  function syncMusic() { $('#musicBtn').setAttribute('aria-pressed', String(!!prefs.music)); $('#prefMusic').checked = !!prefs.music; }
  $('#musicBtn').addEventListener('click', () => { prefs.music = !prefs.music; store.set('prefs', prefs); Chip.music(prefs.music); syncMusic(); });
  $('#prefMusic').addEventListener('change', e => { prefs.music = e.target.checked; store.set('prefs', prefs); Chip.music(prefs.music); syncMusic(); });
  syncMusic();
  // typing feel
  let lastType = 0;
  input.addEventListener('input', () => {
    const t = performance.now(); if (t - lastType > 30) { lastType = t; Chip.sfx.type(); }
    input.classList.remove('typing'); void input.offsetWidth; input.classList.add('typing');
  });
  // Enter continues after a solo reveal
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || !S.view || !S.view.solo || S.view.phase !== 'reveal' || window.Dive.active() || document.querySelector('dialog[open]')) return;
    if (S.view.reveal && S.view.reveal.voting) return;
    if (performance.now() - (S.revealAt || 0) < 500) return;
    e.preventDefault(); Chip.sfx.select(); dispatch({ type: 'next' });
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
