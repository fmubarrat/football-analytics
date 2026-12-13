/* © 2026 Md Fayek Mubarrat Jamee. All rights reserved. Not licensed for reuse; see LICENSE. */
/* Intro sound only. Everything is synthesised with Web Audio (no files).
   Browsers allow audio only after the visitor's first tap, so the home-page intro asks for that tap with a pill.
   When the intro ends, the sound fades out and the rest of the site stays silent: there is no toggle,
   no crowd bed and no effects on the match pages (visitors found sound on the pages annoying).
   window.FJSound.play(name, delaySeconds) · .ambience(level) · .unlock(on) · .stop() */
(function () {
  let on = true, ended = false;
  let ctx = null, master = null, amb = null, noise = null;

  function init() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = .9;
    const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
    // two seconds of pink-ish noise, reused by every crowd sound
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = .997 * b0 + w * .029; b1 = .985 * b1 + w * .032; b2 = .95 * b2 + w * .048; d[i] = (b0 + b1 + b2 + w * .02) * .9; }
    noise = buf;
    // crowd bed: two bands of noise that breathe slowly, like a stand murmuring
    amb = ctx.createGain(); amb.gain.value = 0; amb.connect(master);
    [[480, .6, .09], [1100, 1.1, .13]].forEach(([f, q, r], k) => {
      const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f; bp.Q.value = q;
      const g = ctx.createGain(); g.gain.value = k ? .45 : 1;
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = r; lg.gain.value = k ? .2 : .3; lfo.connect(lg); lg.connect(g.gain);
      src.connect(bp); bp.connect(g); g.connect(amb); src.start(0, k * .7); lfo.start();
    });
  }
  function ambience(level, tc) { if (!amb) return; amb.gain.cancelScheduledValues(ctx.currentTime); amb.gain.setTargetAtTime(on ? level : 0, ctx.currentTime, tc || .6); }

  function burst(t0, dur, f0, f1, peak, q, type) {
    const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type || "bandpass"; f.Q.value = q || .8;
    f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(peak, t0 + Math.min(.01 + dur * .25, .5)); g.gain.exponentialRampToValueAtTime(.0008, t0 + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t0, Math.random()); s.stop(t0 + dur + .05);
  }
  function tone(t0, dur, f0, f1, peak, type) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || "sine";
    o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(peak, t0); g.gain.exponentialRampToValueAtTime(.0008, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + .02);
  }
  function whistle(t0, dur) {
    // a pea whistle: a high tone warbled fast by the pea
    const o = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain(), hp = ctx.createBiquadFilter();
    o.type = "triangle"; o.frequency.value = 2650; m.frequency.value = 34; mg.gain.value = 110;
    m.connect(mg); mg.connect(o.frequency); hp.type = "highpass"; hp.frequency.value = 1400;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.08, t0 + .02); g.gain.setValueAtTime(.08, t0 + dur - .05); g.gain.linearRampToValueAtTime(0, t0 + dur);
    o.connect(hp); hp.connect(g); g.connect(master); o.start(t0); m.start(t0); o.stop(t0 + dur + .02); m.stop(t0 + dur + .02);
  }
  function hum(t0, dur, peak) {
    // the buzz of a floodlight warming up: mains hum through a low-pass
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = "sawtooth"; o.frequency.value = 100; o2.type = "square"; o2.frequency.value = 50; lp.type = "lowpass"; lp.frequency.value = 420;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(peak, t0 + .08); g.gain.exponentialRampToValueAtTime(.0008, t0 + dur);
    o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(master); o.start(t0); o2.start(t0); o.stop(t0 + dur + .02); o2.stop(t0 + dur + .02);
  }
  const SFX = {
    whistle: t => whistle(t, .55),
    fulltime: t => { whistle(t, .28); whistle(t + .4, .28); whistle(t + .8, 1.1); },
    roar: t => { burst(t, 2.6, 380, 900, .5, .5); burst(t + .1, 2.2, 1200, 1800, .18, 1.2); },
    groan: t => burst(t, 1.6, 700, 220, .32, .9),
    swell: t => burst(t, 1.8, 300, 650, .16, .6),
    // a bank of floodlights switching on: heavy relay clunk, a metallic snap, then the hum
    flood: t => { tone(t, .35, 90, 38, .55); burst(t, .09, 3000, 1800, .35, 1.5, "highpass"); burst(t + .005, .5, 900, 300, .12, 1); hum(t + .02, 1.6, .05); },
    // a cinematic hit under a title card
    boom: t => { tone(t, 1.4, 70, 30, .6); burst(t, 1.2, 400, 80, .2, .7, "lowpass"); },
    // three claps from the stand
    claps: t => [0, .32, .64].forEach(k => burst(t + k, .12, 1800, 1400, .22, .9)),
  };
  function play(name, delay) { if (ended || !on || !ctx || ctx.state !== "running" || !SFX[name]) return; SFX[name](ctx.currentTime + .02 + (delay || 0)); }

  // the intro is over: fade out, then release the audio device; nothing plays after this
  function stop() {
    ended = true;
    if (!ctx) return;
    if (amb) ambience(0, .25);
    master.gain.setTargetAtTime(0, ctx.currentTime, .25);
    setTimeout(() => { if (ctx && ctx.state !== "closed") ctx.suspend(); }, 1500);
  }

  addEventListener("visibilitychange", () => { if (ctx && !ended) document.hidden ? ctx.suspend() : (on && ctx.resume()); });

  window.FJSound = {
    play, stop, ambience: (l, tc) => { if (!ended) ambience(l, tc); },
    unlock(v) { on = !!v; if (v && !ended) init(); },   // call inside a click
    get on() { return on && !ended; }, get running() { return !ended && !!ctx && ctx.state === "running"; },
  };
})();
