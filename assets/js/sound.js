/* Stadium sound, off by default. Everything is synthesised with Web Audio: no files, nothing plays until the visitor turns it on.
   window.FJSound.play("whistle" | "fulltime" | "roar" | "groan" | "swell"). */
(function () {
  const KEY = "fj-sound";
  let on = false; try { on = localStorage.getItem(KEY) === "on"; } catch (e) {}
  let ctx = null, master = null, amb = null, noise = null;

  function init() {
    if (ctx) return ctx.state === "suspended" ? ctx.resume() : null;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = .9; master.connect(ctx.destination);
    // two seconds of pink-ish noise, reused by every crowd sound
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = .997 * b0 + w * .029; b1 = .985 * b1 + w * .032; b2 = .95 * b2 + w * .048; d[i] = (b0 + b1 + b2 + w * .02) * .9; }
    noise = buf;
    // crowd ambience: band-passed noise that breathes slowly
    const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 520; bp.Q.value = .6;
    amb = ctx.createGain(); amb.gain.value = 0;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .09; lg.gain.value = .012; lfo.connect(lg); lg.connect(amb.gain);
    src.connect(bp); bp.connect(amb); amb.connect(master); src.start(); lfo.start();
  }
  function ambience(level) { if (!amb) return; amb.gain.cancelScheduledValues(ctx.currentTime); amb.gain.setTargetAtTime(level, ctx.currentTime, .6); }

  function burst(t0, dur, f0, f1, peak, q) {
    const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.Q.value = q || .8;
    f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(peak, t0 + dur * .25); g.gain.exponentialRampToValueAtTime(.0008, t0 + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t0, Math.random()); s.stop(t0 + dur + .05);
  }
  function whistle(t0, dur) {
    // a pea whistle: a high tone warbled fast by the pea
    const o = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain(), hp = ctx.createBiquadFilter();
    o.type = "triangle"; o.frequency.value = 2650; m.frequency.value = 34; mg.gain.value = 110;
    m.connect(mg); mg.connect(o.frequency); hp.type = "highpass"; hp.frequency.value = 1400;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.075, t0 + .02); g.gain.setValueAtTime(.075, t0 + dur - .05); g.gain.linearRampToValueAtTime(0, t0 + dur);
    o.connect(hp); hp.connect(g); g.connect(master); o.start(t0); m.start(t0); o.stop(t0 + dur + .02); m.stop(t0 + dur + .02);
  }
  const SFX = {
    whistle: t => whistle(t, .55),
    fulltime: t => { whistle(t, .28); whistle(t + .4, .28); whistle(t + .8, 1.1); },
    roar: t => { burst(t, 2.6, 380, 900, .5, .5); burst(t + .1, 2.2, 1200, 1800, .18, 1.2); },
    groan: t => burst(t, 1.6, 700, 220, .32, .9),
    swell: t => burst(t, 1.8, 300, 650, .16, .6),
  };
  function play(name) { if (!on || !ctx || ctx.state !== "running" || !SFX[name]) return; SFX[name](ctx.currentTime + .02); }

  // toggle button, bottom right of every page
  const btn = document.createElement("button");
  btn.className = "snd"; btn.type = "button";
  const paint = () => { btn.setAttribute("aria-pressed", on); btn.innerHTML = `<span aria-hidden="true">${on ? "🔊" : "🔈"}</span> Sound ${on ? "on" : "off"}`; btn.classList.toggle("on", on); };
  btn.addEventListener("click", e => {
    e.stopPropagation(); on = !on; try { localStorage.setItem(KEY, on ? "on" : "off"); } catch (er) {}
    paint();
    window.fjEvent && fjEvent(on ? "sound-on" : "sound-off");
    if (on) { init(); ambience(.035); setTimeout(() => play("whistle"), 60); } else ambience(0);
  });
  paint(); document.body.appendChild(btn);
  // remembered "on": browsers only allow audio after a gesture, so start on the first one
  if (on) { const go = () => { init(); ambience(.035); removeEventListener("pointerdown", go); removeEventListener("keydown", go); }; addEventListener("pointerdown", go); addEventListener("keydown", go); }
  addEventListener("visibilitychange", () => { if (ctx) document.hidden ? ctx.suspend() : (on && ctx.resume()); });

  window.FJSound = { play, get on() { return on; } };
})();
