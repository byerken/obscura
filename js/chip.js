/* Obscura chiptune: square/triangle/noise sound effects and a small looping track.
   Everything is synthesised with WebAudio; nothing is downloaded. */
(function (root) {
  'use strict';
  let ctx = null, master = null, noiseBuf = null;
  const cfg = { sfx: () => true, music: () => false };

  function ac() {
    if (!ctx) {
      const C = root.AudioContext || root.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
      master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);   // MIDI note → Hz

  function tone(note, at, dur, o) {
    o = o || {};
    const c = ac(); if (!c) return;
    const osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'square';
    const f = typeof note === 'number' && note < 128 ? hz(note) : note;
    osc.frequency.setValueAtTime(f, at);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, at + dur);
    const v = o.vol == null ? 0.05 : o.vol;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(v, at + 0.006);
    g.gain.setValueAtTime(v, at + Math.max(0.01, dur * 0.6));
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(g); g.connect(o.dest || master);
    osc.start(at); osc.stop(at + dur + 0.02);
  }
  function noise(at, dur, vol, hp) {
    const c = ac(); if (!c) return;
    const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
    s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = hp || 800;
    g.gain.setValueAtTime(vol || 0.05, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(at); s.stop(at + dur);
  }
  function seq(notes, step, o) {
    const c = ac(); if (!c) return;
    const t = c.currentTime + 0.01;
    notes.forEach((n, i) => { if (n != null) tone(n, t + i * step, (o && o.len) || step * 0.9, o); });
  }
  const on = () => cfg.sfx();

  const sfx = {
    blip() { if (!on()) return; const c = ac(); c && tone(84, c.currentTime, 0.03, { vol: 0.025 }); },
    select() { if (!on()) return; seq([79, 86], 0.05, { vol: 0.045 }); },
    back() { if (!on()) return; seq([74, 67], 0.05, { vol: 0.04 }); },
    type() { if (!on()) return; const c = ac(); c && noise(c.currentTime, 0.025, 0.035, 3000 + Math.random() * 3000); },
    error() { if (!on()) return; seq([50, 47], 0.08, { vol: 0.05, type: 'square' }); const c = ac(); c && noise(c.currentTime, 0.12, 0.04, 400); },
    coin() { if (!on()) return; seq([84, 91], 0.07, { vol: 0.04, len: 0.18 }); },
    power() { if (!on()) return; const c = ac(); if (!c) return; tone(220, c.currentTime, 0.35, { vol: 0.05, slide: 1760 }); seq([null, null, null, null, 84, 88, 91, 96], 0.04, { vol: 0.03, type: 'triangle' }); },
    tick() { if (!on()) return; const c = ac(); c && tone(96, c.currentTime, 0.04, { vol: 0.03 }); },
    heart() { if (!on()) return; const c = ac(); if (!c) return; tone(45, c.currentTime, 0.09, { type: 'triangle', vol: 0.12 }); tone(43, c.currentTime + 0.14, 0.12, { type: 'triangle', vol: 0.09 }); },
    levelup() { if (!on()) return; seq([72, 76, 79, 84, 88, 91, 96], 0.07, { vol: 0.045 }); seq([60, null, 64, null, 67, null, 72], 0.07, { vol: 0.06, type: 'triangle', len: 0.2 }); },
    unlock() { if (!on()) return; seq([79, 83, 86, 91], 0.09, { vol: 0.04, len: 0.16 }); seq([67, null, 71, null, 74], 0.09, { vol: 0.05, type: 'triangle', len: 0.3 }); },
    fanfare() { if (!on()) return; seq([67, 67, 67, 72, null, 76, 74, 79], 0.11, { vol: 0.045 }); seq([48, null, 55, null, 52, null, 55, 60], 0.11, { vol: 0.07, type: 'triangle', len: 0.2 }); },
    sad() { if (!on()) return; seq([67, 66, 65, 64], 0.18, { vol: 0.045, type: 'triangle', len: 0.3 }); },
    whoosh() { if (!on()) return; const c = ac(); c && noise(c.currentTime, 0.3, 0.05, 1200); },
  };

  // ---------- music: a short original loop (A minor, 112 bpm) ----------
  const BPM = 112, STEP = 60 / BPM / 2;           // eighth notes
  const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];   // Am F C G
  const LEAD = [
    76, null, 72, 74, 76, null, 79, 76,   74, null, 72, null, 69, null, 72, 74,
    72, null, 69, 72, 76, null, 74, 72,   71, null, 67, 71, 74, null, null, null,
  ];
  let mus = null;
  function musicStart() {
    const c = ac(); if (!c || mus) return;
    const bus = c.createGain(); bus.gain.value = 0.0001; bus.connect(master);
    bus.gain.linearRampToValueAtTime(0.55, c.currentTime + 1.5);
    mus = { bus, next: c.currentTime + 0.1, i: 0, timer: 0 };
    const pump = () => {
      while (mus && mus.next < c.currentTime + 0.25) {
        const i = mus.i, bar = Math.floor(i / 8) % 4, at = mus.next;
        const ch = CHORDS[bar];
        tone(ch[i % 3] + 12, at, STEP * 0.8, { vol: 0.018, dest: bus });                         // arp
        if (i % 2 === 0) tone(ch[0] - 12, at, STEP * 1.6, { vol: 0.05, type: 'triangle', dest: bus });  // bass
        const n = LEAD[i % LEAD.length];
        if (n && Math.floor(i / 32) % 2 === 1) tone(n, at, STEP * 0.9, { vol: 0.022, dest: bus });   // lead every other pass
        if (i % 4 === 2) { const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = 6000; g.gain.setValueAtTime(0.012, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.04); s.connect(f); f.connect(g); g.connect(bus); s.start(at); s.stop(at + 0.05); }
        mus.next += STEP; mus.i++;
      }
    };
    pump();
    mus.timer = setInterval(pump, 90);
  }
  function musicStop() {
    if (!mus) return;
    const m = mus; mus = null; clearInterval(m.timer);
    try { m.bus.gain.cancelScheduledValues(ctx.currentTime); m.bus.gain.setValueAtTime(m.bus.gain.value, ctx.currentTime); m.bus.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.4); } catch (e) { /* closed */ }
    setTimeout(() => { try { m.bus.disconnect(); } catch (e) { /* gone */ } }, 600);
  }

  root.Chip = {
    configure(c) { Object.assign(cfg, c); },
    sfx,
    music(onOff) { if (onOff) musicStart(); else musicStop(); },
    unlockAudio() { ac(); },
  };
})(window);
