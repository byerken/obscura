/* Obscura progression: XP and levels, coins, achievements and the answer codex.
   Stored in this browser only. */
(function (root) {
  'use strict';
  const KEY = 'obscura.meta';
  const TITLES = ['Streetlight', 'Lamplighter', 'Stargazer', 'Skywatcher', 'Astronomer', 'Navigator', 'Comet Chaser', 'Deep-Sky Diver', 'Void Walker', 'Event Horizon'];
  const ACH = [
    { id: 'first',    ico: '🎮', name: 'Press Start',      desc: 'Finish your first game.' },
    { id: 'star',     ico: '⭐', name: 'Rare Find',        desc: 'Land a Star answer.' },
    { id: 'nebula',   ico: '🌌', name: 'Deep Cut',         desc: 'Land a Nebula answer.' },
    { id: 'quasar',   ico: '💠', name: 'One in a Billion', desc: 'Land a Quasar answer.' },
    { id: 'combo3',   ico: '🔥', name: 'On Fire',          desc: 'Three Star-or-better answers in a row.' },
    { id: 'combo5',   ico: '☄️', name: 'Unstoppable',      desc: 'Five Star-or-better answers in a row.' },
    { id: 'speed',    ico: '⚡', name: 'Quick Draw',       desc: 'Lock in a valid answer within 3 seconds.' },
    { id: 'clutch',   ico: '⏱️', name: 'Clutch',           desc: 'Lock in with under 2 seconds left.' },
    { id: 'flawless', ico: '🛡️', name: 'Flawless',         desc: 'Finish a classic game without a single miss.' },
    { id: 'score500', ico: '💯', name: 'High Roller',      desc: 'Score 500+ in one classic game.' },
    { id: 'daily',    ico: '☀️', name: 'Daily Driver',     desc: 'Finish a daily quest.' },
    { id: 'streak3',  ico: '📅', name: 'Habit Forming',    desc: 'Play the daily three days in a row.' },
    { id: 'party',    ico: '🎉', name: 'Party Animal',     desc: 'Finish a party game.' },
    { id: 'winner',   ico: '🏆', name: 'Top of the Room',  desc: 'Win a party game against at least one friend.' },
    { id: 'power',    ico: '🧪', name: 'Tooled Up',        desc: 'Use a power-up.' },
    { id: 'loadout',  ico: '🎒', name: 'Full Loadout',     desc: 'Use all three power-ups in one round.' },
    { id: 'codex50',  ico: '📖', name: 'Collector',        desc: 'Discover 50 different answers.' },
    { id: 'lvl5',     ico: '🎖️', name: 'Veteran',          desc: 'Reach level 5.' },
    { id: 'lvl10',    ico: '👑', name: 'Legend',           desc: 'Reach level 10.' },
    { id: 'games25',  ico: '🕹️', name: 'Regular',          desc: 'Play 25 games.' },
  ];

  function load() {
    let m = null;
    try { m = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* ignore */ }
    m = Object.assign({ xp: 0, coins: 50, ach: {}, codex: {}, found: 0, games: 0 }, m || {});
    return m;
  }
  let M = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(M)); } catch (e) { /* private mode: progress lasts this visit */ } }

  // XP needed to go from level L to L+1
  const need = L => 50 + 50 * L;
  function level(xp) {
    let L = 1, x = xp;
    while (x >= need(L) && L < 99) { x -= need(L); L++; }
    return { lv: L, into: x, need: need(L), title: TITLES[Math.min(TITLES.length, L) - 1] };
  }

  const listeners = new Set();
  const emit = (ev) => listeners.forEach(f => { try { f(ev); } catch (e) { /* listener error */ } });

  const api = {
    ACH, TITLES, level,
    get() { return M; },
    lv() { return level(M.xp); },
    on(f) { listeners.add(f); },
    award(xp, coins, why) {
      const before = level(M.xp);
      M.xp += Math.max(0, Math.round(xp || 0));
      M.coins += Math.max(0, Math.round(coins || 0));
      const after = level(M.xp);
      save();
      emit({ type: 'award', xp, coins, why, before, after });
      if (after.lv > before.lv) {
        emit({ type: 'levelup', from: before.lv, to: after.lv, title: after.title });
        if (after.lv >= 5) api.unlock('lvl5');
        if (after.lv >= 10) api.unlock('lvl10');
      }
      return { before, after };
    },
    spend(n) {
      if (M.coins < n) return false;
      M.coins -= n; save(); emit({ type: 'spend', coins: n });
      return true;
    },
    has(id) { return !!M.ach[id]; },
    unlock(id) {
      if (M.ach[id]) return false;
      const a = ACH.find(x => x.id === id); if (!a) return false;
      M.ach[id] = Date.now(); save();
      emit({ type: 'unlock', ach: a });
      return true;
    },
    gamePlayed() { M.games++; save(); if (M.games >= 25) api.unlock('games25'); },
    codex(q) { return new Set(M.codex[q] || []); },
    discover(q, name) {
      if (!q || !name) return false;
      const list = M.codex[q] || (M.codex[q] = []);
      if (list.includes(name)) return false;
      list.push(name); M.found++; save();
      if (M.found >= 50) api.unlock('codex50');
      return true;
    },
    reset() { M = Object.assign(load(), { xp: 0, coins: 50, ach: {}, codex: {}, found: 0, games: 0 }); save(); emit({ type: 'reset' }); },
  };
  root.Meta = api;
})(window);
