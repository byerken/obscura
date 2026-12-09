/* Obscura pixel world: a low-res parallax night scene drawn on #sky.
   Far mountains, a city skyline with flickering windows, block ground with grass,
   twinkling stars, a moon, shooting stars and fireflies. Heat (0..1) tints it red. */
(function (root) {
  'use strict';
  const PX = 4;                 // CSS pixels per world pixel
  const P = 1024;               // world period: every layer repeats seamlessly
  const SKY = ['#0a0b22', '#0f1131', '#161842', '#1f1c52', '#2b1f5e', '#3c2366', '#532a6c', '#6d3170'];
  const HOT = ['#1a0610', '#260913', '#330c18', '#45101c', '#5a1520', '#701b22', '#882424', '#a03026'];

  function hash(n) { n = (n | 0) ^ 0x9e3779b9; n = Math.imul(n ^ (n >>> 16), 0x85ebca6b); n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
  function h2(a, b) { return hash(a * 374761 + b * 668265 + 1013); }
  function noise(x, seed, per) {
    per = Math.max(1, Math.round(per));
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    const a = hash((((i % per) + per) % per) + seed * 9973), b = hash(((((i + 1) % per) + per) % per) + seed * 9973);
    return a + (b - a) * u;
  }
  function lerpHex(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
    const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
    const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
    return `rgb(${r},${g},${bl})`;
  }

  // the skyline: fixed buildings across one period
  const BUILDINGS = [];
  for (let x = 0, k = 0; x < P; k++) {
    const w = 10 + Math.floor(hash(k * 7 + 1) * 16);
    const h = 14 + Math.floor(Math.pow(hash(k * 7 + 2), 1.6) * 46);
    const gap = Math.floor(hash(k * 7 + 3) * 4);
    BUILDINGS.push({ x, w, h, k, antenna: hash(k * 7 + 4) > 0.82, roof: hash(k * 7 + 5) > 0.6 });
    x += w + gap;
  }

  const W = { heat: 0, heatTarget: 0, on: true, calm: false };
  let cv, ctx, w = 0, h = 0, stars = [], flies = [], shoot = null, raf = 0, last = 0, t0 = performance.now();

  function size() {
    w = Math.ceil(innerWidth / PX); h = Math.ceil(innerHeight / PX);
    cv.width = w; cv.height = h;
    cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
    stars = [];
    const n = Math.round(w * h / 150);
    for (let i = 0; i < n; i++) {
      const y = Math.floor(Math.pow(hash(i * 3 + 11), 1.4) * h * 0.62);
      stars.push({ x: Math.floor(hash(i * 3 + 12) * w), y, p: hash(i * 3 + 13) * 6.28, big: hash(i * 3 + 14) > 0.93, c: hash(i * 3 + 15) > 0.85 ? '#ffe9a8' : hash(i * 3 + 15) > 0.7 ? '#a8f0ff' : '#ffffff' });
    }
    flies = Array.from({ length: Math.max(6, Math.round(w / 40)) }, (_, i) => ({ x: hash(i + 501) * w, y: h * (0.7 + hash(i + 601) * 0.22), p: hash(i + 701) * 6.28 }));
    draw(performance.now());
  }

  function ground(t) { return h - Math.max(14, Math.round(h * 0.11)); }

  function draw(now) {
    if (!ctx) return;
    const t = (now - t0) / 1000;
    const move = W.on && !W.calm;
    W.heat += (W.heatTarget - W.heat) * 0.06;
    const heat = W.heat;
    // sky bands with a dithered seam
    const horizon = Math.round(h * 0.78);
    const band = Math.ceil(horizon / SKY.length);
    for (let i = 0; i < SKY.length; i++) {
      ctx.fillStyle = heat > 0.01 ? lerpHex(SKY[i], HOT[i], heat) : SKY[i];
      ctx.fillRect(0, i * band, w, band + 1);
      if (i < SKY.length - 1) {
        ctx.fillStyle = heat > 0.01 ? lerpHex(SKY[i + 1], HOT[i + 1], heat) : SKY[i + 1];
        const y = (i + 1) * band - 2;
        for (let x = (i & 1); x < w; x += 2) ctx.fillRect(x, y, 1, 1);
        for (let x = (i & 1) + 1; x < w; x += 4) ctx.fillRect(x, y - 2, 1, 1);
      }
    }
    ctx.fillStyle = heat > 0.01 ? lerpHex(SKY[SKY.length - 1], HOT[HOT.length - 1], heat) : SKY[SKY.length - 1];
    ctx.fillRect(0, horizon, w, h - horizon);

    // stars
    for (const s of stars) {
      const a = move ? 0.35 + 0.65 * Math.abs(Math.sin(s.p + t * (0.6 + (s.p % 1)))) : 0.8;
      ctx.globalAlpha = a; ctx.fillStyle = s.c;
      ctx.fillRect(s.x, s.y, 1, 1);
      if (s.big && a > 0.75) { ctx.fillRect(s.x - 1, s.y, 3, 1); ctx.fillRect(s.x, s.y - 1, 1, 3); }
    }
    ctx.globalAlpha = 1;

    // moon
    const mx = Math.round(w * 0.82), my = Math.round(h * 0.16), mr = Math.max(7, Math.round(Math.min(w, h) * 0.05));
    ctx.fillStyle = 'rgba(255,240,200,.08)';
    ctx.fillRect(mx - mr - 3, my - mr - 3, mr * 2 + 7, mr * 2 + 7);
    for (let y = -mr; y <= mr; y++) {
      const half = Math.round(Math.sqrt(mr * mr - y * y));
      ctx.fillStyle = heat > 0.5 ? '#ffb38a' : '#fff1cf';
      ctx.fillRect(mx - half, my + y, half * 2 + 1, 1);
    }
    ctx.fillStyle = heat > 0.5 ? '#e08a66' : '#e4d2a8';
    [[-0.35, -0.2, 0.22], [0.3, 0.25, 0.18], [-0.05, 0.45, 0.12], [0.4, -0.4, 0.1]].forEach(([cx, cy, r]) => {
      const rr = Math.max(1, Math.round(mr * r));
      ctx.fillRect(Math.round(mx + cx * mr) - rr, Math.round(my + cy * mr) - rr, rr * 2, rr * 2);
    });

    // shooting star
    if (move && !shoot && Math.random() < 0.004) shoot = { x: Math.random() * w * 0.7, y: Math.random() * h * 0.3, life: 0 };
    if (shoot) {
      shoot.life += 1;
      for (let i = 0; i < 8; i++) {
        ctx.globalAlpha = (1 - i / 8) * (1 - shoot.life / 40);
        ctx.fillStyle = '#fff';
        ctx.fillRect(Math.round(shoot.x + shoot.life * 3 - i * 2), Math.round(shoot.y + shoot.life * 1.5 - i), 1, 1);
      }
      ctx.globalAlpha = 1;
      if (shoot.life > 40) shoot = null;
    }

    const gy = ground();
    // far mountains
    const off1 = move ? t * 2 : 0;
    for (let x = 0; x < w; x++) {
      const wx = x + off1;
      const m = noise(wx / 60, 1, P / 60) * 0.65 + noise(wx / 23, 2, Math.round(P / 23)) * 0.35;
      const top = Math.round(gy - 18 - m * h * 0.32);
      ctx.fillStyle = heat > 0.01 ? lerpHex('#2a2163', '#4a1630', heat) : '#2a2163';
      ctx.fillRect(x, top, 1, gy - top);
      if (m > 0.62) { ctx.fillStyle = heat > 0.5 ? '#c2556a' : '#7b6cc4'; ctx.fillRect(x, top, 1, Math.max(1, Math.round((m - 0.62) * 20))); }
    }

    // city skyline
    const off2 = move ? t * 5 : 0;
    const start = Math.floor(off2 / P) * P;
    for (let rep = start - P; rep < off2 + w + P; rep += P) {
      for (const b of BUILDINGS) {
        const bx = Math.round(rep + b.x - off2);
        if (bx > w || bx + b.w < 0) continue;
        const top = gy - b.h;
        ctx.fillStyle = heat > 0.01 ? lerpHex('#160f38', '#2a0a18', heat) : '#160f38';
        ctx.fillRect(bx, top, b.w, b.h);
        ctx.fillStyle = 'rgba(255,255,255,.06)';
        ctx.fillRect(bx, top, 1, b.h);
        if (b.roof) { ctx.fillStyle = '#160f38'; ctx.fillRect(bx + 2, top - 2, b.w - 4, 2); }
        if (b.antenna) { ctx.fillStyle = '#160f38'; ctx.fillRect(bx + (b.w >> 1), top - 7, 1, 7); ctx.fillStyle = (Math.floor(t * 1.5 + b.k) % 2) ? '#ff4d6d' : '#5a1020'; ctx.fillRect(bx + (b.w >> 1), top - 8, 1, 1); }
        for (let wy = top + 3; wy < gy - 3; wy += 3) {
          for (let wx = bx + 2; wx < bx + b.w - 2; wx += 3) {
            const r = h2(b.k * 31 + (wx - bx), wy - top);
            let lit = r > 0.62;
            if (move && r > 0.985) lit = Math.sin(t * 2 + r * 50) > 0;
            if (!lit) continue;
            ctx.fillStyle = r > 0.9 ? '#6ef0ff' : heat > 0.5 ? '#ff9b5a' : '#ffd36b';
            ctx.globalAlpha = 0.55 + r * 0.45;
            ctx.fillRect(wx, wy, 1, 1);
          }
        }
        ctx.globalAlpha = 1;
      }
    }

    // ground: blocks with a grass lip
    const off3 = move ? Math.floor(t * 10) : 0;
    const B = 4;
    for (let x = 0; x < w; x++) {
      const wx = x + off3;
      const col = Math.floor(wx / B);
      const step = Math.round(noise(col / 5, 3, Math.round(P / B / 5)) * 2) * 2;
      const top = gy + step;
      for (let y = top; y < h; y++) {
        const depth = y - top;
        let c;
        if (depth < 2) c = depth === 0 && h2(wx, 7) > 0.7 ? '#6ff2a6' : '#2fbf71';
        else if (depth < 3) c = h2(wx, 9) > 0.5 ? '#2fbf71' : '#3b2a1e';
        else {
          const bxi = Math.floor(wx / B), byi = Math.floor((y - gy) / B);
          const r = h2(bxi, byi);
          c = r > 0.88 ? '#4b4b5e' : r > 0.5 ? '#3b2a1e' : '#33241a';
          if ((wx % B === 0) || ((y - gy) % B === 0)) c = '#271a12';
        }
        ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1);
      }
      // grass tufts
      if (h2(wx, 3) > 0.86) { ctx.fillStyle = '#2fbf71'; ctx.fillRect(x, top - 1, 1, 1); }
      if (h2(wx, 5) > 0.97) { ctx.fillStyle = h2(wx, 6) > 0.5 ? '#ff6b9a' : '#ffd36b'; ctx.fillRect(x, top - 2, 1, 1); ctx.fillStyle = '#2fbf71'; ctx.fillRect(x, top - 1, 1, 1); }
    }

    // fireflies
    if (move) for (const f of flies) {
      f.x += Math.sin(t * 0.7 + f.p) * 0.15 + 0.05; if (f.x > w) f.x = 0;
      const fy = f.y + Math.sin(t * 1.3 + f.p * 2) * 4;
      const a = 0.5 + 0.5 * Math.sin(t * 3 + f.p * 5);
      ctx.globalAlpha = a; ctx.fillStyle = '#e8ff7a';
      ctx.fillRect(Math.round(f.x), Math.round(fy), 1, 1);
      ctx.globalAlpha = a * 0.3; ctx.fillRect(Math.round(f.x) - 1, Math.round(fy), 3, 1); ctx.fillRect(Math.round(f.x), Math.round(fy) - 1, 1, 3);
    }
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (document.hidden) return;
    if (now - last < 33) return;        // ~30 fps is plenty for pixel art
    last = now;
    draw(now);
  }

  root.World = {
    init(canvas) {
      cv = canvas; ctx = cv.getContext('2d');
      addEventListener('resize', size);
      size();
    },
    set(o) {
      Object.assign(W, o);
      cancelAnimationFrame(raf);
      if (W.on && !W.calm) raf = requestAnimationFrame(loop); else draw(performance.now());
    },
    heat(v) { W.heatTarget = Math.max(0, Math.min(1, v)); if (!W.on || W.calm) { W.heat = W.heatTarget; draw(performance.now()); } },
  };
})(window);
