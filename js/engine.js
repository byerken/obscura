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

  // "Henry 8" / "Henry 8th" -> "henry viii", so numbers and Roman numerals match each other
  const ROMAN = ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii', 'xiii', 'xiv', 'xv', 'xvi', 'xvii', 'xviii', 'xix', 'xx'];
  function numerals(s) {
    return s.replace(/(^|\s)(\d{1,2})(?:st|nd|rd|th)?(?=\s|$)/g, (m, sp, d) => (+d >= 1 && +d <= 20 ? sp + ROMAN[+d] : m));
  }

  function keyFor(topic, raw) {
    let s = numerals(fold(raw).trim());
    if (topic.strip && topic.strip.length) {
      const words = topic.strip.slice().sort((a, b) => b.length - a.length);
      const orig = s;
      s = ' ' + s + ' ';
      for (const w of words) s = s.replace(new RegExp('(^|\\s)' + escapeRe(w) + '(?=\\s|$)', 'g'), ' ');
      s = s.trim() || orig;   // a bare "river" stays "river"
    }
    return squash(s);
  }

  // How many typos are tolerated, by spelling mode and word length.
  // Obvious answers are forgiven generously; rare ones need closer spelling, so junk words can't land on them.
  function allowance(len, mode, rare) {
    if (mode === 'strict') return 0;
    if (mode === 'lenient') return rare ? (len >= 9 ? 2 : len >= 5 ? 1 : 0) : (len >= 7 ? 2 : len >= 3 ? 1 : 0);
    return rare ? (len >= 10 ? 2 : len >= 6 ? 1 : 0) : (len >= 8 ? 2 : len >= 4 ? 1 : 0); // standard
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

  // Words too generic to identify an answer on their own.
  const WEAK = new Set(('the a an of and or in on at to de du da di del la le les el los van von der den ' +
    'new old north south east west northern southern eastern western central upper lower great greater little lesser ' +
    'big small grand common royal saint st san santa mount mt lake river island islands isle sea ocean gulf bay ' +
    'republic kingdom united federal democratic people peoples state states city county ' +
    'black white red blue green yellow brown grey gray dark light pink purple orange ' +
    'american english french german italian spanish dutch japanese chinese russian irish scottish welsh british swiss ' +
    'king queen lord sir lady jr junior senior ii iii one two first second').split(' '));
  // Filler a player might add around an answer ("an oak tree", "cheddar cheese").
  const FILLER = new Set('the a an of my some type kind sort species breed variety brand name called'.split(' '));

  function words(s) { return s.split(/[^a-z0-9+#]+/).map(w => squash(w)).filter(Boolean); }
  function stem(w) { return w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w; }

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
        entries.push({ i: idx, name: aliases[0], tier, keys, aliases });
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
    // word index: distinctive words inside multi-word answers ("Lincoln", "Romeo", "Retriever")
    const wordIdx = new Map();
    for (const e of entries) {
      for (const al of e.aliases) {
        let ws = words(fold(al));
        if (ws.length < 2) continue;
        if (topic.person) ws = ws.slice(-1);   // people: surname only, never a first name
        for (const w of ws) {
          const sw = stem(w);
          if (sw.length < 3 || WEAK.has(sw)) continue;
          if (!wordIdx.has(sw)) wordIdx.set(sw, new Set());
          wordIdx.get(sw).add(e.i);
        }
      }
    }
    // words from the prompt itself are filler when typed around an answer ("Name a type of tree" -> "oak tree")
    const qWords = new Set(words(fold(topic.q || '')).map(stem).filter(w => w !== 'name'));
    topic._c = { entries, map, no, amb, byFirst, sawTier, wordIdx, qWords, words: topic.words !== false && !topic.noPartial };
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

  function exactLookup(c, n) {
    for (const k of variants(n)) if (c.map.has(k)) return c.map.get(k);
    return -1;
  }

  // closest key(s) within the typo allowance; first letter must match
  function nearest(c, pairs, n, mode) {
    let bestD = 99, best = new Set();
    for (const [k, idx] of pairs) {
      if (k[0] !== n[0]) continue;
      const max = allowance(Math.min(n.length, k.length), mode, c.entries[idx].tier >= 3);
      if (!max) continue;
      const d = osa(n, k, max);
      if (d > max) continue;
      if (d < bestD) { bestD = d; best = new Set([idx]); }
      else if (d === bestD) best.add(idx);
    }
    return { d: bestD, set: best };
  }

  function namesOf(c, set) { return [...set].slice(0, 3).map(i => c.entries[i].name); }
  function whichOne(c, set, n) {
    if (set.size > 4) return { ok: false, reason: 'amb', msg: 'Too vague. Be more specific.', key: n, free: true };
    const ns = namesOf(c, set);
    return { ok: false, reason: 'amb', msg: `Which one? ${ns.slice(0, -1).join(', ')} or ${ns[ns.length - 1]}?`, key: n, free: true };
  }

  /**
   * Match a raw answer against a topic. Forgiving like a human referee:
   *  exact / plurals -> filler words removed -> distinctive word ("Lincoln") -> typo fix -> unique abbreviation.
   * Guarded against the "type the same junk word everywhere" exploit: corrections need the right first letter,
   * and a word you already tried in an earlier round only counts if it's exactly right.
   * opts: { spelling: 'strict'|'standard'|'lenient', recycled: Set<string>, used: Set<entryIdx> }
   * Returns { ok, entry, tier, name, fuzzy (taxed), fixed (corrected), key } or { ok:false, reason, msg }
   */
  function match(topic, raw, opts) {
    opts = opts || {};
    const c = compile(topic);
    const n = keyFor(topic, raw);
    if (!n) return { ok: false, reason: 'empty', msg: 'Type an answer first.' };
    if (n.length > 60) return { ok: false, reason: 'unknown', msg: 'That\'s a bit long.' };
    const mode = opts.spelling || 'standard';
    const recycled = !!(opts.recycled && opts.recycled.has(n));

    // 1) exact (with simple plural variants)
    let idx = exactLookup(c, n);
    if (idx >= 0) return hit(c, idx, 0, n, opts);
    // 2) known wrong answers -> teach something
    if (c.no.has(n)) return { ok: false, reason: 'nope', msg: c.no.get(n), key: n };
    if (c.amb.has(n)) return { ok: false, reason: 'amb', msg: c.amb.get(n), key: n, free: true };

    // 3) drop filler and prompt words: "an oak tree", "cheddar cheese", "new york state"
    let toks = words(fold(raw).trim());
    const core = toks.filter(w => !FILLER.has(w) && !c.qWords.has(stem(w)));
    if (core.length && core.length < toks.length) {
      const n2 = core.join('');
      idx = exactLookup(c, n2);
      if (idx >= 0) return hit(c, idx, 0, n, opts);
      if (c.no.has(n2)) return { ok: false, reason: 'nope', msg: c.no.get(n2), key: n };
      toks = core;
    }
    const nc = toks.join('') || n;

    if (!recycled) {
      // 4) person topics: "Firstname Surname" where surname is a key
      if (topic.person) {
        let best = null;
        for (const [k, i] of c.map) {
          if (k.length >= 4 && nc.length > k.length && nc.endsWith(k) && nc.length - k.length <= 14) {
            if (!best || k.length > best[0].length) best = [k, i];
          }
        }
        if (best) return hit(c, best[1], 0, n, opts);
      }
      // 5a) a full answer inside a short phrase: "bald eagle", "a murder of crows", "light blue"
      if (toks.length >= 2 && toks.length <= 4) {
        const set = new Set();
        for (const w of toks) {
          if (w.length < 3 || FILLER.has(w)) continue;
          const i = exactLookup(c, w);
          if (i >= 0) set.add(i);
        }
        if (set.size === 1) {
          const i = [...set][0];
          return hit(c, i, c.entries[i].tier >= 3 ? 2 : 0, n, opts);
        }
      }
      // 5) distinctive word(s) of a longer answer: "Lincoln", "Romeo", "golden retriever" -> "golden"
      const strong = c.words ? toks.map(stem).filter(w => w.length >= 3 && !WEAK.has(w)) : [];
      if (strong.length && strong.join('').length >= 4) {
        let set = null;
        for (const w of strong) {
          const s = c.wordIdx.get(w);
          if (!s) { set = null; break; }
          set = set ? new Set([...set].filter(x => s.has(x))) : new Set(s);
          if (!set.size) break;
        }
        if (set && set.size === 1) {
          const i = [...set][0], rare = c.entries[i].tier >= 3;
          if (!rare || Math.max(...strong.map(w => w.length)) >= 5) return hit(c, i, rare ? 2 : 0, n, opts);
        }
        if (set && set.size > 1) return whichOne(c, set, n);
      }
    }

    // 6) typo fix
    if (!recycled && mode !== 'strict') {
      const r = nearest(c, c.byFirst.get(nc[0]) || [], nc, mode);
      if (r.set.size === 1) return hit(c, [...r.set][0], r.d, n, opts);
      if (r.set.size > 1) return whichOne(c, r.set, n);
      // 7) unique abbreviation of an obvious answer: "swim" -> Swimming
      if (nc.length >= 4 && !WEAK.has(nc)) {
        const set = new Set();
        for (const [k, i] of c.byFirst.get(nc[0]) || []) if (k.startsWith(nc) && nc.length * 2 >= k.length) set.add(i);
        if (set.size === 1 && c.entries[[...set][0]].tier <= 2) return hit(c, [...set][0], 0, n, opts);
      }
    }
    if (recycled) return { ok: false, reason: 'recycled', msg: 'Not on our list, and you already tried that word in an earlier round, so it has to be spelled exactly.', key: n };
    return { ok: false, reason: 'unknown', msg: 'Not on our list.', key: n };
  }

  // dist 0 = exact, 1 = one typo (free), 2 = bigger correction or a partial name of a rare answer (spelling tax at Star+)
  function hit(c, idx, dist, n, opts) {
    const e = c.entries[idx];
    if (opts.used && opts.used.has(idx)) return { ok: false, reason: 'used', msg: `"${e.name}" was already said.`, key: n, free: true };
    return { ok: true, entry: idx, tier: e.tier, name: e.name, fuzzy: dist >= 2, fixed: dist >= 1, key: n };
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
