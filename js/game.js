/* Obscura game state machine. Runs only on the host (or locally in solo).
 * Every client — including the host's own screen — renders from view(playerId). */
(function (root) {
  'use strict';
  const E = root.Engine || (typeof require !== 'undefined' ? require('./engine.js') : null);
  const ALL = () => (root.OBSCURA_TOPICS || []);

  const CATS = () => [...new Set(ALL().map(t => t.cat))];
  // preset characters; a player's avatar is 'e:<one of these>' or 'p:<photo hash>'
  const AVATARS = ['🦊', '🐼', '🐸', '🦉', '🐙', '🦄', '🐯', '🐨', '🐧', '🦖', '🐵', '🐰', '👽', '🤖', '👻', '🐲', '🦁', '🐻', '🐷', '🦈', '🐝', '🦜', '🐢', '🦩', '🧙', '🧛', '🧜', '🥷', '🦸', '🧑‍🚀', '🐱', '🐶'];
  function cleanAvatar(av) {
    av = String(av || '');
    if (av.startsWith('e:') && AVATARS.includes(av.slice(2))) return av;
    if (/^p:[a-z0-9]{3,14}$/.test(av)) return av;
    return '';
  }
  const DEFAULTS = () => ({
    mode: 'classic',      // 'classic' (everyone answers, rarity scoring) | 'fuse' (pass the fuse, lives)
    rounds: 7,
    timer: 25,            // classic answer time (s)
    intro: 5,             // reading + veto window (s)
    skipVote: true,       // allow the room to vote a topic away
    skipRule: 'majority', // 'majority' (>50%) | 'twothirds' | 'unanimous' | 'any'
    maxSkips: 3,
    spelling: 'standard', // 'strict' | 'standard' | 'lenient'
    attempts: 0,          // wrong guesses allowed per round (0 = unlimited)
    uniqueBonus: true,    // +20 if nobody else in the room gave your answer
    appeals: true,        // rejected answers can be put to a room vote
    lives: 3,             // fuse mode
    fuseStart: 15,        // fuse mode: first turn length (s), shrinks 1s per pass
    fuseMin: 6,
    cats: CATS(),
  });
  const RULES = {
    majority: n => Math.floor(n / 2) + 1,
    twothirds: n => Math.ceil((2 * n) / 3),
    unanimous: n => n,
    any: () => 1,
  };
  const RULE_LABEL = { majority: 'more than half', twothirds: 'two-thirds', unanimous: 'everyone', any: 'any one player' };

  const FUSE_TOPIC_ANSWERS = 10, FUSE_TOPIC_BOOMS = 2;
  function clampSettings(s) {
    const d = DEFAULTS();
    const o = Object.assign({}, d, s || {});
    const num = (v, lo, hi, def) => { v = Math.round(+v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def; };
    o.mode = o.mode === 'fuse' ? 'fuse' : 'classic';
    o.rounds = num(o.rounds, 1, 20, 7);
    o.timer = num(o.timer, 8, 90, 25);
    o.intro = num(o.intro, 2, 15, 5);
    o.maxSkips = num(o.maxSkips, 0, 10, 3);
    o.attempts = num(o.attempts, 0, 10, 0);
    o.lives = num(o.lives, 1, 5, 3);
    o.fuseStart = num(o.fuseStart, 5, 40, 15);
    o.fuseMin = num(o.fuseMin, 3, o.fuseStart, 6);
    o.skipRule = RULES[o.skipRule] ? o.skipRule : 'majority';
    o.spelling = ['strict', 'standard', 'lenient'].includes(o.spelling) ? o.spelling : 'standard';
    o.skipVote = !!o.skipVote; o.uniqueBonus = !!o.uniqueBonus; o.appeals = !!o.appeals;
    const cats = CATS().concat(['Custom']);
    o.cats = Array.isArray(o.cats) ? o.cats.filter(c => cats.includes(c)) : d.cats;
    // categories added since these settings were saved start switched on
    const known = Array.isArray(o.knownCats) ? o.knownCats : ['Geography', 'Science', 'Nature', 'Food & Drink', 'Culture', 'Sports & Games', 'Words'];
    for (const c of CATS()) if (!known.includes(c) && !o.cats.includes(c)) o.cats.push(c);
    o.knownCats = CATS();
    if (!o.cats.length) o.cats = d.cats;
    return o;
  }

  class Game {
    constructor(opts) {
      opts = opts || {};
      this.s = clampSettings(opts.settings);
      this.seed = opts.seed || Math.random().toString(36).slice(2, 10);
      this.solo = !!opts.solo;
      this.powersOK = !!opts.solo && !opts.daily && !opts.noPowers;   // solo free play only: dailies and challenges stay fair
      this.daily = opts.daily || null;
      this.onChange = opts.onChange || (() => {});
      this.now = opts.now || (() => Date.now());
      this.players = new Map();
      this.order = [];
      this.hostId = null;
      this.custom = opts.custom || [];
      this.phase = 'lobby';
      this.round = 0;
      this.topic = null;
      this.deadline = 0;
      this.skipVotes = new Set();
      this.skipsUsed = 0;
      this.lastSkipped = null;
      this.history = [];
      this.reveal = null;
      this.fuse = null;
      this.boom = null;
      this.outOrder = [];
      this.games = 0;
      if (opts.autoTick !== false) this._iv = setInterval(() => this.tick(), 150);
    }
    destroy() { clearInterval(this._iv); }
    changed() { this.onChange(); }

    // ---------- players ----------
    addPlayer(id, name, isHost, av) {
      name = String(name || 'Player').replace(/\s+/g, ' ').trim().slice(0, 16) || 'Player';
      av = cleanAvatar(av);
      let p = this.players.get(id);
      if (p) { p.connected = true; p.name = name; if (av) p.av = av; this.changed(); return p; }
      p = { id, name, av, score: 0, lives: this.s.lives, connected: true, host: !!isHost, hist: new Set(), tiers: [], answers: [], out: false,
        spectator: this.phase !== 'lobby' && this.phase !== 'final' && this.s.mode === 'fuse', rs: null };
      this.players.set(id, p);
      this.order.push(id);
      if (isHost) this.hostId = id;
      if (this.phase === 'intro' || this.phase === 'answer') p.rs = this.freshRs();
      this.changed();
      return p;
    }
    removePlayer(id) {
      const p = this.players.get(id);
      if (!p) return;
      p.connected = false;
      this.skipVotes.delete(id);
      if (this.phase === 'lobby') { this.players.delete(id); this.order = this.order.filter(x => x !== id); }
      if (this.fuse && this.phase === 'fuse' && this.fuse.turn === id) this.passTurn(false);
      this.checkSkip();
      this.checkAllDone();
      this.changed();
    }
    active() { return [...this.players.values()].filter(p => p.connected && !p.spectator); }
    alive() { return this.active().filter(p => !p.out); }
    isHost(id) { return id === this.hostId; }

    // ---------- topics ----------
    pool() {
      const base = ALL().filter(t => this.s.cats.includes(t.cat));
      const custom = this.s.cats.includes('Custom') ? this.custom : [];
      const all = base.concat(custom);
      return all.length ? all : ALL();
    }
    buildDeck() {
      const ids = this.pool().map(t => t.id);
      this.deck = E.shuffle(ids, E.rng(this.seed));
      this.deckPos = 0; this.deckLaps = 0;
    }
    topicById(id) { return ALL().find(t => t.id === id) || this.custom.find(t => t.id === id); }
    drawTopic() {
      if (this.deckPos >= this.deck.length) {
        this.deckLaps++;
        this.deck = E.shuffle(this.deck, E.rng(this.seed + ':' + this.deckLaps));
        this.deckPos = 0;
      }
      return this.topicById(this.deck[this.deckPos++]);
    }

    // ---------- lifecycle ----------
    setSettings(by, s) {
      if (!this.isHost(by) || this.phase !== 'lobby') return;
      this.s = clampSettings(Object.assign({}, this.s, s));
      this.players.forEach(p => { p.lives = this.s.lives; });
      this.changed();
    }
    setCustom(by, list) {
      if (!this.isHost(by)) return;
      this.custom = list || [];
      this.changed();
    }
    start(by) {
      if (by != null && !this.isHost(by)) return;
      if (!this.active().length && !this.players.size) return;
      if (this.games > 0 && !this.daily) this.seed = this.seed + '+' + this.games;
      this.games++;
      this.buildDeck();
      this.players.forEach(p => {
        p.score = 0; p.lives = this.s.lives; p.out = false; p.spectator = !p.connected; p.tiers = []; p.answers = []; p.hist = new Set(); p.rs = null; p.again = false;
      });
      this.round = 0; this.skipsUsed = 0; this.history = []; this.outOrder = []; this.lastSkipped = null; this.reveal = null; this.boom = null;
      if (this.s.mode === 'fuse') this.fuseInit(); else this.newRound();
    }
    toLobby(by) {
      if (by != null && !this.isHost(by)) return;
      this.phase = 'lobby';
      for (const [id, p] of [...this.players]) if (!p.connected) { this.players.delete(id); this.order = this.order.filter(x => x !== id); }
      this.players.forEach(p => { p.spectator = false; p.out = false; p.rs = null; p.again = false; });
      this.changed();
    }
    // after a party game anyone can vote for a rematch; it starts with the same settings once every connected player is in
    wantAgain(id) {
      const p = this.players.get(id);
      if (this.phase !== 'final' || !p) return;
      p.again = !p.again;
      const here = [...this.players.values()].filter(q => q.connected);
      if (here.length && here.every(q => q.again)) return this.start();
      this.changed();
    }

    freshRs() { return { attempts: 0, result: null, pending: null, feedback: null, lastRejected: null, tried: [], powers: {}, hint: null, double: false }; }

    // ---------- classic ----------
    newRound() {
      this.round++;
      if (this.round > this.s.rounds) return this.finish();
      this.players.forEach(p => { if (p.connected) p.spectator = false; });
      this.topic = this.drawTopic();
      this.beginIntro();
    }
    beginIntro(keep) {
      this.phase = 'intro';
      this.skipVotes = new Set();
      this.deadline = this.now() + this.s.intro * 1000;
      this.players.forEach(p => { p.rs = this.freshRs(); });
      if (this.fuse && !keep) { Object.assign(this.fuse, { used: new Set(), chain: [], booms: 0, logged: 0 }); }
      if (this.fuse) this.fuse.turnLen = this.s.fuseStart;
      this.changed();
    }
    tick() {
      const t = this.now();
      if (this.phase === 'intro' && t >= this.deadline) {
        if (this.s.mode === 'fuse') this.fuseBegin();
        else { this.phase = 'answer'; this.answerStart = t; this.deadline = t + this.s.timer * 1000; this.changed(); }
      } else if (this.phase === 'answer' && t >= this.deadline + 800) {
        this.endAnswer();
      } else if (this.phase === 'reveal' && this.reveal && this.reveal.voting && t >= this.reveal.voteDeadline) {
        this.closeVotes();
      } else if (this.phase === 'fuse' && t >= this.fuse.turnDeadline + 300) {
        this.pop();
      } else if (this.phase === 'boom' && t >= this.deadline) {
        this.afterBoom();
      }
    }

    needVotes() { return RULES[this.s.skipRule](Math.max(1, this.active().length)); }
    canSkip() {
      if (!this.s.skipVote || this.skipsUsed >= this.s.maxSkips) return false;
      if (this.phase === 'intro') return true;
      if (this.phase === 'answer') return !this.active().some(p => p.rs && p.rs.result && !p.rs.result.miss);
      if (this.phase === 'fuse') return this.fuse.chain.length === 0;
      return false;
    }
    voteSkip(id) {
      const p = this.players.get(id);
      if (!p || p.spectator || !this.canSkip()) return;
      if (this.skipVotes.has(id)) this.skipVotes.delete(id); else this.skipVotes.add(id);
      this.checkSkip();
      this.changed();
    }
    checkSkip() {
      if (!this.canSkip() || !this.skipVotes.size) return;
      const act = new Set(this.active().map(p => p.id));
      const votes = [...this.skipVotes].filter(id => act.has(id)).length;
      if (votes >= this.needVotes()) {
        this.skipsUsed++;
        this.lastSkipped = { q: this.topic.q, votes, of: act.size };
        this.topic = this.drawTopic();
        if (this.s.mode === 'fuse') { this.fuse.turnLen = this.s.fuseStart; }
        this.beginIntro();
      }
    }

    submit(id, text) {
      if (this.phase === 'fuse') return this.fuseSubmit(id, text);
      if (this.phase !== 'answer') return;
      const p = this.players.get(id);
      if (!p || p.spectator || !p.rs || p.rs.result) return;
      const rs = p.rs;
      text = String(text || '').slice(0, 80);
      const r = E.match(this.topic, text, { spelling: this.s.spelling, recycled: p.hist });
      if (r.key) rs.tried.push(r.key);
      if (r.ok) this.lock(p, r, text);
      else {
        if (!r.free && r.reason !== 'empty') rs.attempts++;
        rs.pending = null;
        rs.feedback = { kind: r.reason, msg: r.msg, text };
        if (r.reason === 'unknown') rs.lastRejected = text;
        if (this.s.attempts > 0 && rs.attempts >= this.s.attempts) rs.result = { miss: true, text };
      }
      this.checkAllDone();
      this.changed();
    }
    confirm(id) {
      const p = this.players.get(id);
      if (!p || !p.rs || !p.rs.pending) return;
      if (this.phase === 'fuse') return this.fuseAccept(p, Object.assign({ fuzzy: true }, p.rs.pending));
      if (this.phase !== 'answer' || p.rs.result) return;
      this.lock(p, Object.assign({ fuzzy: true }, p.rs.pending), p.rs.pending.text);
      this.checkAllDone();
      this.changed();
    }
    appeal(id) {
      const p = this.players.get(id);
      if (!p || this.phase !== 'answer' || !p.rs || p.rs.result || !p.rs.lastRejected) return;
      if (!this.s.appeals || this.active().length < 2) return;
      p.rs.result = { appeal: true, text: p.rs.lastRejected };
      p.rs.feedback = null; p.rs.pending = null;
      this.checkAllDone();
      this.changed();
    }
    lock(p, r, text) {
      p.rs.result = { entry: r.entry, tier: r.tier, name: r.name, fuzzy: !!r.fuzzy, fixed: !!(r.fixed || r.fuzzy), text, secs: Math.max(0, Math.round((this.now() - (this.answerStart || this.now())) / 100) / 10) };
      p.rs.pending = null; p.rs.feedback = null;
    }
    checkAllDone() {
      if (this.phase !== 'answer') return;
      const act = this.active();
      if (act.length && act.every(p => p.rs && p.rs.result)) this.endAnswer();
    }
    endAnswer() {
      if (this.phase !== 'answer') return;
      const act = this.active();
      const counts = new Map();
      act.forEach(p => { const r = p.rs && p.rs.result; if (r && r.entry != null) counts.set(r.entry, (counts.get(r.entry) || 0) + 1); });
      const rows = [];
      for (const p of act) {
        const r = (p.rs && p.rs.result) || { miss: true, text: '' };
        const row = { pid: p.id, player: p.name, text: r.text || '', tier: 0, pts: 0, bonus: 0, fuzzy: !!r.fuzzy };
        if (r.entry != null) {
          row.answer = r.name; row.tier = r.tier; row.pts = E.points(r.tier, r.fuzzy) * (p.rs.double ? 2 : 1);
          if (p.rs.double) row.double = true;
          if (this.s.uniqueBonus && act.length >= 2 && counts.get(r.entry) === 1) row.bonus = E.UNIQUE_BONUS;
          if (counts.get(r.entry) > 1) row.shared = counts.get(r.entry);
        } else if (r.appeal) {
          row.appeal = { yes: [], no: [], status: 'open' };
        } else row.miss = true;
        p.score += row.pts + row.bonus;
        p.tiers.push(row.tier);
        p.answers.push({ q: this.topic.q, answer: row.answer || r.text || '—', tier: row.tier, pts: row.pts + row.bonus });
        (p.rs ? p.rs.tried : []).forEach(k => p.hist.add(k));
        rows.push(row);
      }
      rows.sort((a, b) => (b.pts + b.bonus) - (a.pts + a.bonus));
      const voting = rows.some(r => r.appeal);
      this.reveal = { q: this.topic.q, cat: this.topic.cat, rows, list: E.answerList(this.topic), voting, voteDeadline: voting ? this.now() + 15000 : 0 };
      this.history.push({ q: this.topic.q, rows: rows.map(r => ({ pid: r.pid, tier: r.tier })) });
      this.phase = 'reveal';
      this.changed();
    }
    vote(id, target, yes) {
      if (this.phase !== 'reveal' || !this.reveal || !this.reveal.voting || id === target) return;
      const p = this.players.get(id);
      if (!p || p.spectator) return;
      const row = this.reveal.rows.find(r => r.pid === target && r.appeal && r.appeal.status === 'open');
      if (!row) return;
      row.appeal.yes = row.appeal.yes.filter(x => x !== id);
      row.appeal.no = row.appeal.no.filter(x => x !== id);
      (yes ? row.appeal.yes : row.appeal.no).push(id);
      const eligible = this.active().length - 1;
      const done = this.reveal.rows.filter(r => r.appeal && r.appeal.status === 'open').every(r => r.appeal.yes.length + r.appeal.no.length >= eligible);
      if (done) this.closeVotes(); else this.changed();
    }
    closeVotes() {
      if (!this.reveal || !this.reveal.voting) return;
      const eligible = Math.max(1, this.active().length - 1);
      for (const row of this.reveal.rows) {
        if (!row.appeal || row.appeal.status !== 'open') continue;
        const p = this.players.get(row.pid);
        if (row.appeal.yes.length > eligible / 2) {
          row.appeal.status = 'approved';
          row.tier = E.CROWD_TIER; row.pts = E.TIERS[E.CROWD_TIER].pts; row.answer = row.text; row.crowd = true;
          if (p) {
            p.score += row.pts; p.tiers[p.tiers.length - 1] = row.tier;
            const a = p.answers[p.answers.length - 1]; if (a) { a.tier = row.tier; a.pts = row.pts; a.answer = row.text; }
          }
          const h = this.history[this.history.length - 1]; const hr = h && h.rows.find(x => x.pid === row.pid); if (hr) hr.tier = row.tier;
        } else { row.appeal.status = 'rejected'; row.miss = true; }
      }
      this.reveal.voting = false;
      this.reveal.rows.sort((a, b) => (b.pts + b.bonus) - (a.pts + a.bonus));
      this.changed();
    }
    next(id) {
      if (id != null && !this.isHost(id)) return;
      if (this.phase === 'reveal') {
        if (this.reveal && this.reveal.voting) this.closeVotes();
        this.newRound();
      }
    }

    // ---------- fuse ----------
    fuseInit() {
      const r = E.rng(this.seed + ':order');
      this.fuse = { order: E.shuffle(this.active().map(p => p.id), r), turnIdx: 0, used: new Set(), chain: [], booms: 0, logged: 0, turnLen: this.s.fuseStart, turn: null, turnDeadline: 0, topics: 0 };
      this.fuseTopic();
    }
    fuseTopic() {
      this.fuse.topics++;
      this.round = this.fuse.topics;
      this.topic = this.drawTopic();
      this.beginIntro();
    }
    fuseBegin() {
      this.phase = 'fuse';
      const f = this.fuse;
      const alive = f.order.filter(id => { const p = this.players.get(id); return p && p.connected && !p.out; });
      if (!alive.includes(f.turn)) f.turn = alive[f.turnIdx % Math.max(1, alive.length)] || alive[0];
      f.turnDeadline = this.now() + f.turnLen * 1000;
      this.changed();
    }
    fuseSubmit(id, text) {
      const f = this.fuse;
      if (this.phase !== 'fuse' || f.turn !== id) return;
      const p = this.players.get(id);
      const rs = p.rs || (p.rs = this.freshRs());
      text = String(text || '').slice(0, 80);
      const r = E.match(this.topic, text, { spelling: this.s.spelling, recycled: p.hist, used: f.used });
      if (r.key) rs.tried.push(r.key);
      if (r.ok) return this.fuseAccept(p, Object.assign({ text }, r));
      rs.pending = null; rs.feedback = { kind: r.reason, msg: r.msg, text };
      this.changed();
    }
    fuseAccept(p, r) {
      const f = this.fuse;
      if (this.phase !== 'fuse' || f.turn !== p.id) return;
      if (f.used.has(r.entry)) { p.rs.pending = null; p.rs.feedback = { kind: 'used', msg: 'Already said!' }; return this.changed(); }
      f.used.add(r.entry);
      const pts = E.points(r.tier, r.fuzzy);
      p.score += pts;
      p.tiers.push(r.tier);
      p.answers.push({ q: this.topic.q, answer: r.name, tier: r.tier, pts });
      f.chain.push({ pid: p.id, player: p.name, answer: r.name, tier: r.tier, pts, fuzzy: !!r.fuzzy, text: r.text });
      p.rs.pending = null; p.rs.feedback = null;
      p.rs.tried.forEach(k => p.hist.add(k));
      f.turnLen = Math.max(this.s.fuseMin, f.turnLen - 1);
      this.passTurn(true);
    }
    passTurn(restart) {
      const f = this.fuse;
      const alive = f.order.filter(id => { const p = this.players.get(id); return p && p.connected && !p.out; });
      if (!alive.length) return this.finish();
      const i = alive.indexOf(f.turn);
      f.turn = alive[(i + 1) % alive.length];
      if (restart || this.phase === 'fuse') f.turnDeadline = this.now() + f.turnLen * 1000;
      const np = this.players.get(f.turn); if (np) np.rs = this.freshRs();
      this.changed();
    }
    pop() {
      const f = this.fuse;
      const p = this.players.get(f.turn);
      if (p) {
        p.lives--;
        if (p.lives <= 0) { p.out = true; this.outOrder.push(p.id); }
        (p.rs ? p.rs.tried : []).forEach(k => p.hist.add(k));
      }
      // a topic lives on through booms until it has had 10+ answers, 2 booms, or is nearly used up
      f.booms++;
      const alive = f.order.filter(id => { const q = this.players.get(id); return q && q.connected && !q.out; });
      const ending = f.order.length > 1 ? alive.length <= 1 : alive.length === 0;
      const left = E.compile(this.topic).entries.length - f.used.size;
      const keep = !ending && f.chain.length < FUSE_TOPIC_ANSWERS && f.booms < FUSE_TOPIC_BOOMS && left > 2;
      this.boom = { pid: f.turn, player: p ? p.name : '?', lives: p ? p.lives : 0, out: p ? p.out : false, q: this.topic.q, chain: f.chain.slice(), keep,
        count: f.chain.length, booms: f.booms, list: keep ? null : E.answerList(this.topic), usedNames: f.chain.map(c => c.answer) };
      this.history.push({ q: this.topic.q, rows: f.chain.slice(f.logged).map(c => ({ pid: c.pid, tier: c.tier })), boom: f.turn });
      f.logged = f.chain.length;
      this.phase = 'boom';
      this.deadline = this.now() + 6000;
      this.changed();
    }
    afterBoom() {
      const f = this.fuse;
      const alive = f.order.filter(id => { const p = this.players.get(id); return p && p.connected && !p.out; });
      const multi = f.order.length > 1;
      if ((multi && alive.length <= 1) || (!multi && alive.length === 0) || f.topics >= 40) return this.finish();
      // the player after the one who popped starts the next topic
      const idx = f.order.indexOf(this.boom.pid);
      for (let k = 1; k <= f.order.length; k++) {
        const cand = f.order[(idx + k) % f.order.length];
        if (alive.includes(cand)) { f.turn = cand; break; }
      }
      if (!this.players.get(this.boom.pid).out && !multi) f.turn = this.boom.pid;
      f.turnLen = this.s.fuseStart;
      const keep = this.boom.keep;
      this.boom = null;
      if (keep) this.beginIntro(true); else this.fuseTopic();
    }

    finish() {
      this.phase = 'final';
      const ps = [...this.players.values()].filter(p => !p.spectator || p.answers.length || p.tiers.length);
      let standings;
      if (this.s.mode === 'fuse' && this.fuse && this.fuse.order.length > 1) {
        const outRank = id => { const i = this.outOrder.indexOf(id); return i < 0 ? 1e9 : i; };
        standings = ps.sort((a, b) => (outRank(b.id) - outRank(a.id)) || (b.score - a.score));
      } else standings = ps.sort((a, b) => b.score - a.score);
      this.final = standings.map((p, i) => ({ pid: p.id, player: p.name, av: p.av || '', score: p.score, tiers: p.tiers.slice(), answers: p.answers.slice(), rank: i + 1, out: p.out }));
      this.changed();
    }

    // ---------- solo power-ups ----------
    power(id, kind) {
      const p = this.players.get(id);
      if (!this.powersOK || this.phase !== 'answer' || !p || !p.rs || p.rs.result || p.rs.powers[kind]) return false;
      const rs = p.rs;
      if (kind === 'time') this.deadline += 10000;
      else if (kind === 'double') rs.double = true;
      else if (kind === 'scout') {
        const tried = new Set(rs.tried);
        const pool = E.compile(this.topic).entries.filter(e => e.tier >= 3 && !e.keys.some(k => tried.has(k)) && /^[A-Za-z]/.test(e.name));
        const pick = pool.filter(e => e.tier === 3).concat(pool.filter(e => e.tier === 4));
        const e = (pick.length ? pick : pool)[Math.floor(Math.random() * (pick.length || pool.length))];
        if (!e) return false;
        const shape = e.name.replace(/[A-Za-z0-9\u00C0-\u024F]/g, '_');
        rs.hint = { tier: e.tier, mask: e.name[0].toUpperCase() + shape.slice(1), words: e.name.split(/\s+/).length };
      } else return false;
      rs.powers[kind] = true;
      this.changed();
      return true;
    }

    // ---------- dispatcher ----------
    handle(id, a) {
      if (!a || typeof a !== 'object') return;
      switch (a.type) {
        case 'submit': return this.submit(id, a.text);
        case 'avatar': { const p = this.players.get(id), av = cleanAvatar(a.av); if (p && av) { p.av = av; this.changed(); } return; }
        case 'confirm': return this.confirm(id);
        case 'appeal': return this.appeal(id);
        case 'skip': return this.voteSkip(id);
        case 'vote': return this.vote(id, a.target, !!a.yes);
        case 'next': return this.next(id);
        case 'power': return this.power(id, a.kind);
        case 'start': return this.start(id);
        case 'lobby': return this.toLobby(id);
        case 'again': return this.wantAgain(id);
        case 'settings': return this.setSettings(id, a.s);
      }
    }

    // ---------- personalised view ----------
    view(id) {
      const me = this.players.get(id);
      const t = this.now();
      const v = {
        phase: this.phase, now: t, deadline: this.deadline, me: id, hostId: this.hostId, solo: this.solo, daily: this.daily,
        seed: this.seed, s: Object.assign({}, this.s), powersOK: this.powersOK, round: this.round, rounds: this.s.rounds, mode: this.s.mode,
        ruleLabel: RULE_LABEL[this.s.skipRule], customCount: this.custom.length,
        players: this.order.map(pid => this.players.get(pid)).filter(Boolean).map(p => ({
          id: p.id, name: p.name, av: p.av || '', score: p.score, lives: p.lives, connected: p.connected, host: p.host, out: p.out, spectator: p.spectator,
          done: !!(p.rs && p.rs.result), skip: this.skipVotes.has(p.id), again: !!p.again,
        })),
      };
      v.myTiers = me && me.tiers ? me.tiers.slice(-60) : [];
      if (this.topic && this.phase !== 'lobby') v.topic = { q: this.topic.q, cat: this.topic.cat, custom: !!this.topic.custom };
      if (['intro', 'answer', 'fuse'].includes(this.phase)) {
        v.skip = { can: this.canSkip(), votes: [...this.skipVotes].length, need: this.needVotes(), mine: this.skipVotes.has(id), left: this.s.maxSkips - this.skipsUsed, enabled: this.s.skipVote, last: this.lastSkipped };
      }
      if (me && me.rs) {
        const rs = me.rs;
        v.rs = { attempts: rs.attempts, max: this.s.attempts, feedback: rs.feedback, pending: rs.pending ? { name: rs.pending.name, tier: rs.pending.tier, text: rs.pending.text } : null,
          result: rs.result ? Object.assign({}, rs.result, { pts: rs.result.entry != null ? E.points(rs.result.tier, rs.result.fuzzy) * (rs.double ? 2 : 1) : 0, double: rs.double }) : null,
          powers: Object.assign({}, rs.powers), hint: rs.hint, double: rs.double,
          canAppeal: !!(this.s.appeals && this.active().length >= 2 && rs.lastRejected && !rs.result && this.phase === 'answer'), lastRejected: rs.lastRejected };
      }
      if (this.phase === 'reveal' && this.reveal) v.reveal = this.reveal;
      if ((this.phase === 'fuse' || this.phase === 'intro') && this.fuse) {
        v.fuse = { turn: this.fuse.turn, turnDeadline: this.fuse.turnDeadline, turnLen: this.fuse.turnLen, chain: this.fuse.chain.slice(-30), count: this.fuse.chain.length, booms: this.fuse.booms };
      }
      if (this.phase === 'boom') v.boom = this.boom;
      if (this.phase === 'final') { v.final = this.final; v.history = this.history; }
      return v;
    }
  }

  const api = { Game, DEFAULTS, clampSettings, RULE_LABEL, CATS, AVATARS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GameCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
