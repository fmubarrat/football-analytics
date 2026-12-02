/* Opening trailer. A gate first ("Enter the stadium"): that tap is what lets the browser play sound.
   Then about ten seconds of title cards under floodlights, scored: each floodlight clunks on, the crowd builds,
   a hit under each card, the kick-off whistle and a roar. Once per visit; any click or key skips it. */
(function () {
  const t = document.getElementById("trailer"), html = document.documentElement, SND = () => window.FJSound;
  if (!t) return;
  if (html.classList.contains("no-intro")) { t.remove(); return; }
  // a crowd of silhouettes, three rows deep
  const svg = t.querySelector(".tr-crowd"), NS = "http://www.w3.org/2000/svg";
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  [[120, 11, "#0f2417", 70], [170, 15, "#0a1a10", 54], [225, 20, "#050d08", 42]].forEach(([base, r, fill, n], row) => {
    const g = document.createElementNS(NS, "g"); g.setAttribute("class", "row r" + row); g.setAttribute("fill", fill);
    for (let k = 0; k < n; k++) {
      const x = (k + rnd() * .6) * (1600 / n), y = base - rnd() * 10, rr = r * (.85 + rnd() * .3);
      const c = document.createElementNS(NS, "circle"); c.setAttribute("cx", x); c.setAttribute("cy", y - rr * 2.4); c.setAttribute("r", rr); g.appendChild(c);
      const b = document.createElementNS(NS, "rect"); b.setAttribute("x", x - rr * 1.5); b.setAttribute("y", y - rr * 1.2); b.setAttribute("width", rr * 3); b.setAttribute("height", rr * 4); b.setAttribute("rx", rr); g.appendChild(b);
      if (row === 2 && rnd() < .35) { const a = document.createElementNS(NS, "rect"); a.setAttribute("x", x + rr * (rnd() < .5 ? -1.9 : 1.2)); a.setAttribute("y", y - rr * 5.2); a.setAttribute("width", rr * .7); a.setAttribute("height", rr * 4.4); a.setAttribute("rx", rr * .35); g.appendChild(a); }
    }
    svg.appendChild(g);
  });

  // the gate
  t.classList.add("tr-wait");
  const gate = document.createElement("div"); gate.className = "tr-gate";
  gate.innerHTML = `<div class="tr-gate-in"><small>Season 2026 · Matchday</small>
    <button class="tr-in" type="button"><span aria-hidden="true">🔊</span> Enter the stadium</button>
    <button class="tr-quiet" type="button">Enter without sound</button>
    <p id="tr-count">Starting without sound in 3…</p></div><button class="tr-pill" type="button" hidden><span aria-hidden="true">🔊</span> Tap for sound</button>`;
  t.appendChild(gate);
  setTimeout(() => { try { gate.querySelector(".tr-in").focus({ preventScroll: true }); } catch (e) {} }, 50);

  let begun = false, done = false, heard = false; const timers = [];
  // nobody waits at the gate: after three seconds the intro starts on its own, silently
  let left = 3; const cnt = gate.querySelector("#tr-count"), pill = gate.querySelector(".tr-pill");
  const tick = setInterval(() => { left--; if (left > 0) cnt.textContent = `Starting without sound in ${left}…`; else { clearInterval(tick); begin(false, true); } }, 1000);
  const at = (s, f) => timers.push(setTimeout(f, s * 1000));
  function begin(withSound, auto) {
    if (begun) return; begun = true; clearInterval(tick);
    const S = SND(); if (S && !auto) S.unlock(withSound); heard = withSound && !auto;
    gate.querySelector(".tr-gate-in").remove(); gate.classList.add("out");
    if (auto && S && S.on) { t.appendChild(pill); pill.hidden = false; }   // the pill lives on above the trailer
    setTimeout(() => gate.remove(), 450);
    t.classList.remove("tr-wait");
    window.fjEvent && fjEvent(auto ? "intro-auto" : withSound ? "intro-sound" : "intro-quiet");
    if (S) {   // the score is always scheduled; it is silent until sound is unlocked
      S.ambience(0, .05);
      [.3, .7, 1.1, 1.5].forEach(s => at(s, () => S.play("flood")));          // the four floodlight banks
      at(1.7, () => { S.play("boom"); S.ambience(.03, 1.5); });                  // Season 2026
      at(3.8, () => { S.play("boom"); S.ambience(.06, 1.2); });                  // Six matches.
      at(5.05, () => { S.play("boom"); S.play("claps", .3); });                  // One question.
      at(6.3, () => { S.play("boom"); S.play("swell"); S.ambience(.1, .8); });   // the crowd rises into shot
      at(8.8, () => { S.play("whistle"); S.play("roar", .15); });                // Kick-off
    }
    at(10.3, end);
  }
  function soundNow() {   // a tap during a silent intro: sound starts from this moment
    const S = SND(); if (!S || heard) return; heard = true; S.unlock(true); S.ambience(.07, .8); S.play("swell"); pill.remove();
    window.fjEvent && fjEvent("intro-sound-late");
  }
  function end(e) {
    if (done) return; done = true;
    timers.forEach(clearTimeout);
    const S = SND();
    clearInterval(tick);
    if (!heard && S && e) S.unlock(S.on);           // skipped at the gate: the click still counts as the go-ahead for sound
    if (S) S.ambience(.05, 1.2);
    window.fjEvent && fjEvent(e ? "trailer-skipped" : "trailer-watched");
    try { sessionStorage.setItem("fj-intro", "1"); } catch (er) {}
    t.classList.add("out"); html.classList.remove("intro-on");
    removeEventListener("keydown", onKey);
    setTimeout(() => t.remove(), 650);
  }
  function onKey(e) {
    if (!begun && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); begin(!(e.target && e.target.classList && e.target.classList.contains("tr-quiet"))); return; }
    if (e.key === "Tab") return;
    end(e);
  }
  gate.querySelector(".tr-in").addEventListener("click", e => { e.stopPropagation(); begin(true); });
  gate.querySelector(".tr-quiet").addEventListener("click", e => { e.stopPropagation(); begin(false); });
  t.querySelector(".tr-skip").addEventListener("click", e => { e.stopPropagation(); end(e); });
  pill.addEventListener("click", e => { e.stopPropagation(); soundNow(); });
  t.addEventListener("click", e => { if (!begun) begin(true); else if (!heard && SND() && SND().on) soundNow(); else end(e); });
  addEventListener("keydown", onKey);
})();
