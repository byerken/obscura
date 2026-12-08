/* Obscura engine: answer normalisation, matching (exploit-resistant), scoring, seeded RNG. */
(function (root) {
  'use strict';

  const TIERS = [null,
    { n: 1, key: 'moon',   name: 'Moon',   desc: 'Obvious',          pts: 10,  emoji: '🌙' },
    { n: 2, key: 'planet', name: 'Planet', desc: 'Solid',            pts: 25,  emoji: '🪐' },
    { n: 3, key: 'star',   name: 'Star',   desc: 'Rare',             pts: 50,  emoji: '⭐' },
    { n: 4, key: 'nebula', name: 'Nebula', desc: 'Deep cut',         pts: 75,  emoji: '🌌' },
    { n: 5, key: 'quasar', name: 'Quasar', desc: 'One in a billion', pts: 100, emoji: '💠' },
  ];
  const SPELLING_TAX = 0.6;      // fuzzy (corrected) answers at Star+ earn 60%
  const CROWD_TIER = 3;          // tier awarded to answers the room votes to accept
  const UNIQUE_BONUS = 20;

  const ARTICLE_RE = /^\s*(the|a|an)\s+/;

  function fold(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/ß/g, 'ss').replace(/ð/g, 'd').replace(/þ/g, 'th')
      .normalize('NFD').replace(/[̀-ͯ]/g, '');
  }
  function squash(s) {
    return s.replace(/\+\+/g, 'pp').replace(/#/g, 'sharp').replace(/&/g, 'and')
      .replace(ARTICLE_RE, '').replace(/[^a-z0-9]/g, '');
  }
  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function keyFor(topic, raw) {
    let s = fold(raw).trim();
    if (topic.strip && topic.strip.length) {
      const words = topic.strip.slice().sort((a, b) => b.length - a.length);
      s = ' ' + s + ' ';
      for (const w of words) s = s.replace(new RegExp('(^|\\s)' + escapeRe(w) + '(?=\\s|$)', 'g'), ' ');
      s = s.trim();
    }
    return squash(s);
  }

  // ---------- compile a topic into a lookup index ----------
  function compile(topic) {
    if (topic._c) return topic._c;
    const entries = [];
    const map = new Map();
    const lines = String(topic.a || '').split('\n');
    let sawTier = false;
    for (const line of lines) {
      const m = /^\s*([1-5])\s*:(.*)$/.exec(line);
      let tier, body;
      if (m) { tier = +m[1]; body = m[2]; sawTier = true; }
      else if (line.trim()) { tier = 3; body = line; }   // custom topics: untiered lines count as Star
      else continue;
      for (let tok of body.split(',')) {
        tok = tok.trim();
        if (!tok || tok.includes('?')) continue;
        const aliases = tok.split('/').map(t => t.trim()).filter(Boolean);
        if (!aliases.length) continue;
        const keys = [];
        for (const al of aliases) {
          const k = keyFor(topic, al);
          if (k && !map.has(k) && !keys.includes(k)) keys.push(k);
        }
        if (!keys.length) continue;
        const idx = entries.length;
        entries.push({ i: idx, name: aliases[0], tier, keys });
        keys.forEach(k => map.set(k, idx));
      }
    }
    const no = new Map();
    for (const [k, v] of Object.entries(topic.no || {})) no.set(squash(fold(k)), v);
    const amb = new Map();
    for (const [k, v] of Object.entries(topic.amb || {})) amb.set(squash(fold(k)), v);
    const byFirst = new Map();
    for (const [k, idx] of map) {
      const f = k[0];
      if (!byFirst.has(f)) byFirst.set(f, []);
      byFirst.get(f).push([k, idx]);
    }
    topic._c = { entries, map, no, amb, byFirst, sawTier };
    return topic._c;
  }

  // Optimal string alignment distance with early exit.
  function osa(a, b, max) {
    const la = a.length, lb = b.length;
    if (Math.abs(la - lb) > max) return max + 1;
    let prev2 = null, prev = new Array(lb + 1), cur = new Array(lb + 1);
    for (let j = 0; j <= lb; j++) prev[j] = j;
    for (let i = 1; i <= la; i++) {
      cur[0] = i;
      let rowMin = cur[0];
      for (let j = 1; j <= lb; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
        cur[j] = v;
        if (v < rowMin) rowMin = v;
      }
      if (rowMin > max) return max + 1;
      const t = prev2 || new Array(lb + 1);
      prev2 = prev; prev = cur; cur = t;
    }
    return prev[lb];
  }

  // How many typos are tolerated, by spelling mode and word length.
  function allowance(len, mode) {
    if (mode === 'strict') return 0;
    if (mode === 'lenient') return len >= 8 ? 2 : len >= 4 ? 1 : 0;
    return len >= 10 ? 2 : len >= 6 ? 1 : 0; // standard
  }

  function variants(n) {
    const v = [n];
    if (n.length > 3) {
      if (n.endsWith('ies')) v.push(n.slice(0, -3) + 'y');
      if (n.endsWith('es')) v.push(n.slice(0, -2));
      if (n.endsWith('s')) v.push(n.slice(0, -1));
    }
    v.push(n + 's');
    return v;
  }

  /**
   * Match a raw answer against a topic.
   * opts: { spelling: 'strict'|'standard'|'lenient', recycled: Set<string> (inputs this player used in earlier rounds), used: Set<entryIdx> }
   * Returns { ok, entry, tier, name, fuzzy, key } or { ok:false, reason, msg }
   */
  function match(topic, raw, opts) {
    opts = opts || {};
    const c = compile(topic);
    const n = keyFor(topic, raw);
    if (!n) return { ok: false, reason: 'empty', msg: 'Type an answer first.' };
    if (n.length > 60) return { ok: false, reason: 'unknown', msg: 'That\'s a bit long.' };

    // 1) exact (with simple plural variants)
    for (const k of variants(n)) {
      if (c.map.has(k)) return hit(c, c.map.get(k), false, n, opts);
    }
    // 2) known wrong answers -> teach something
    if (c.no.has(n)) return { ok: false, reason: 'nope', msg: c.no.get(n), key: n };
    if (c.amb.has(n)) return { ok: false, reason: 'amb', msg: c.amb.get(n), key: n, free: true };
    // 3) person topics: "Firstname Surname" where surname is a key
    if (topic.person) {
      let best = null;
      for (const [k, idx] of c.map) {
        if (k.length >= 4 && n.length > k.length && n.endsWith(k) && n.length - k.length <= 14) {
          if (!best || k.length > best[0].length) best = [k, idx];
        }
      }
      if (best) return hit(c, best[1], false, n, opts);
    }
    // 4) fuzzy — guarded against the "type the same word everywhere" exploit
    const allowFuzzy = opts.spelling !== 'strict' && !(opts.recycled && opts.recycled.has(n));
    if (allowFuzzy) {
      const cand = c.byFirst.get(n[0]) || [];
      let bestD = 99, bestIdx = new Set();
      for (const [k, idx] of cand) {
        const max = allowance(Math.min(n.length, k.length), opts.spelling);
        if (!max) continue;
        const d = osa(n, k, max);
        if (d > max) continue;
        if (d < bestD) { bestD = d; bestIdx = new Set([idx]); }
        else if (d === bestD) bestIdx.add(idx);
      }
      if (bestIdx.size === 1) return hit(c, [...bestIdx][0], true, n, opts);
      if (bestIdx.size > 1) return { ok: false, reason: 'close', msg: 'Close to several answers — check your spelling.', key: n };
    }
    if (opts.recycled && opts.recycled.has(n)) {
      return { ok: false, reason: 'recycled', msg: 'You already tried that word in an earlier round — no recycling.', key: n };
    }
    return { ok: false, reason: 'unknown', msg: 'Not on our list.', key: n };
  }

  function hit(c, idx, fuzzy, n, opts) {
    const e = c.entries[idx];
    if (opts.used && opts.used.has(idx)) return { ok: false, reason: 'used', msg: `"${e.name}" was already said.`, key: n, free: true };
    return { ok: true, entry: idx, tier: e.tier, name: e.name, fuzzy, key: n };
  }

  function points(tier, fuzzy) {
    const p = TIERS[tier] ? TIERS[tier].pts : 0;
    return fuzzy && tier >= 3 ? Math.round(p * SPELLING_TAX) : p;
  }

  function answerList(topic) {
    const c = compile(topic);
    const out = { 1: [], 2: [], 3: [], 4: [], 5: [] };
    for (const e of c.entries) out[e.tier].push(e.name);
    return out;
  }

  // ---------- seeded RNG ----------
  function hashStr(s) {
    let h = 1779033703 ^ s.length;
    for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  }
  function rng(seed) {
    let a = typeof seed === 'number' ? seed >>> 0 : hashStr(String(seed));
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, r) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // ---------- custom topics ----------
  function parseCustom(q, text) {
    q = String(q || '').trim().slice(0, 120);
    text = String(text || '').slice(0, 20000);
    if (!q) return { error: 'Give your topic a question.' };
    // allow newline- or comma-separated plain lists, or "1: a, b" tier lines
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    const a = lines.join('\n');
    const topic = { id: 'c' + hashStr(q + a).toString(36), cat: 'Custom', q, a, custom: true };
    const c = compile(topic);
    if (c.entries.length < 3) { delete topic._c; return { error: 'Add at least 3 answers.' }; }
    delete topic._c;
    return { topic };
  }

  const api = { TIERS, SPELLING_TAX, CROWD_TIER, UNIQUE_BONUS, fold, keyFor, compile, match, points, answerList, osa, allowance, hashStr, rng, shuffle, parseCustom };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
