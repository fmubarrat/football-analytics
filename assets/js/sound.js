/* Stadium sound. On by default; everything is synthesised with Web Audio (no files).
   Browsers only allow audio after the visitor's first tap, click or key, so the sound starts then
   (the home-page intro asks for that tap itself). The toggle switches it off and remembers the choice.
   window.FJSound.play(name, delaySeconds) · .ambience(level) · .unlock(on) */
(function () {
  const KEY = "fj-sound";
  let on = true; try { on = localStorage.getItem(KEY) !== "off"; } catch (e) {}
  let ctx = null, master = null, amb = null, noise = null, started = false, crowdTimer = null;
  const AMB = .05;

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
  function play(name, delay) { if (!on || !ctx || ctx.state !== "running" || !SFX[name]) return; SFX[name](ctx.currentTime + .02 + (delay || 0)); }

  // the crowd now and then: a swell or a burst of clapping, every 15 to 30 seconds
  function crowdLife() {
    clearTimeout(crowdTimer);
    crowdTimer = setTimeout(() => { if (on && !document.hidden) play(Math.random() < .6 ? "swell" : "claps"); crowdLife(); }, 15000 + Math.random() * 15000);
  }
  function start(withFlood) {
    if (started) return; started = true; init(); if (!ctx) return;
    ambience(AMB, 1.2); if (withFlood) play("flood", .05); crowdLife(); hideHint();
  }

  // toggle button, bottom right of every page
  const btn = document.createElement("button");
  btn.className = "snd"; btn.type = "button";
  const paint = () => { btn.setAttribute("aria-pressed", on); btn.innerHTML = `<span aria-hidden="true">${on ? "🔊" : "🔈"}</span> Sound ${on ? "on" : "off"}`; btn.classList.toggle("on", on); };
  const setOn = v => { on = v; try { localStorage.setItem(KEY, on ? "on" : "off"); } catch (er) {} paint(); };
  btn.addEventListener("pointerdown", e => e.stopPropagation());
  btn.addEventListener("click", e => {
    e.stopPropagation(); setOn(!on);
    window.fjEvent && fjEvent(on ? "sound-on" : "sound-off");
    if (on) { started = false; start(false); play("whistle", .1); } else { ambience(0, .2); clearTimeout(crowdTimer); }
  });
  paint(); document.body.appendChild(btn);

  // a small prompt while the browser is still holding the sound back
  let hint = null;
  function hideHint() { if (hint) { hint.classList.add("out"); setTimeout(() => hint && hint.remove(), 400); } }
  const introGate = document.documentElement.classList.contains("intro-on");
  if (on && !introGate) {
    hint = document.createElement("div"); hint.className = "snd-hint"; hint.setAttribute("role", "status");
    hint.innerHTML = `<span aria-hidden="true">🔊</span> Tap anywhere for stadium sound`;
    document.body.appendChild(hint);
    setTimeout(hideHint, 7000);
  }
  // start on the first gesture (the intro gate calls unlock itself)
  const go = () => { removeEventListener("pointerdown", go, true); removeEventListener("keydown", go, true); if (on) start(true); };
  if (!introGate) { addEventListener("pointerdown", go, true); addEventListener("keydown", go, true); }
  addEventListener("visibilitychange", () => { if (ctx) document.hidden ? ctx.suspend() : (on && ctx.resume()); });

  window.FJSound = {
    play, ambience: (l, tc) => ambience(l, tc),
    unlock(v) { setOn(v); if (v) { started = true; init(); crowdLife(); } },   // call inside a click
    get on() { return on; }, get running() { return !!ctx && ctx.state === "running"; },
  };
})();
