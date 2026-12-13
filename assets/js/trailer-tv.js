/* © 2026 Md Fayek Mubarrat Jamee. All rights reserved. Not licensed for reuse; see LICENSE. */
/* Broadcast edition of the opening trailer (index.html), about 11 seconds.
   Floodlights snap on, "Season 2026", I lead the team out as captain, then the team: eleven studies as eleven players,
   so visitors know that every player on the pitch is one of my research projects. Then the kick-off whistle.
   Every card is scaled to fit the screen. Plays silently (browsers allow sound only after a tap); a tap turns the sound on,
   and the sound stops when the intro ends. Any key, a click or "Skip intro" leaves at any time. */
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

  // the team: one shirt per study, from the same data as the match pages
  const xi = document.getElementById("tr-xi");
  if (xi && window.Season) {
    xi.innerHTML = window.Season.P.slice().sort((a, b) => a.no.localeCompare(b.no)).map((p, k) =>
      `<li style="--i:${k}"><span class="sh">${+p.no}</span><span class="nm">${p.short.replace(" · Leeds", "")}</span></li>`).join("");
  }
  // scale each card so all of it is visible between the letterbox bars
  function fit() {
    const availH = innerHeight * .78 - 36, availW = innerWidth - 32;
    t.querySelectorAll(".fit").forEach(f => {
      f.style.setProperty("--fit", 1);
      f.style.setProperty("--fit", Math.max(.6, Math.min(1, availH / f.offsetHeight, availW / f.offsetWidth)).toFixed(3));
    });
  }
  fit(); addEventListener("resize", fit); if (document.fonts) document.fonts.ready.then(fit);
  // no gate: the intro plays straight away, silently, with a small "tap for sound" pill
  let begun = false, done = false, heard = false; const timers = [];
  const pill = document.createElement("button"); pill.className = "tr-pill"; pill.type = "button"; pill.hidden = true;
  pill.innerHTML = `<span aria-hidden="true">🔊</span> Tap for sound`;
  const at = (s, f) => timers.push(setTimeout(f, s * 1000));
  function begin(withSound, auto) {
    if (begun) return; begun = true;
    const S = SND(); if (S && !auto) S.unlock(withSound); heard = withSound && !auto;
    if (auto && S && S.on) { t.appendChild(pill); pill.hidden = false; }
    window.fjEvent && fjEvent(auto ? "intro-auto" : withSound ? "intro-sound" : "intro-quiet");
    if (S) {   // the score is always scheduled; it is silent until sound is unlocked
      S.ambience(0, .05);
      [.15, .45, .75, 1.05].forEach(s => at(s, () => S.play("flood")));     // the four floodlight banks, one by one, each with its beam
      at(1.1, () => { S.play("boom"); S.ambience(.03, 1.5); });                   // Season 2026
      at(2.6, () => { S.play("boom"); S.play("claps", .3); S.ambience(.06, 1.2); });   // the captain leads out
      at(5.9, () => { S.play("boom"); S.play("swell"); S.ambience(.1, .8); });   // the team; the crowd rises into shot
      at(9.9, () => { S.play("whistle"); S.play("roar", .15); });                // Kick-off
    }
    at(11.5, end);
  }
  function soundNow() {   // a tap during a silent intro: sound starts from this moment
    const S = SND(); if (!S || heard) return; heard = true; S.unlock(true); S.ambience(.07, .8); S.play("swell"); pill.remove();
    window.fjEvent && fjEvent("intro-sound-late");
  }
  function end(e) {
    if (done) return; done = true;
    timers.forEach(clearTimeout);
    const S = SND();
    if (S) S.stop();   // the sound belongs to the intro only; the rest of the site is silent
    window.fjEvent && fjEvent(e ? "trailer-skipped" : "trailer-watched");
    try { sessionStorage.setItem("fj-intro", "1"); } catch (er) {}
    t.classList.add("out"); html.classList.remove("intro-on");
    removeEventListener("keydown", onKey); removeEventListener("resize", fit);
    setTimeout(() => t.remove(), 650);
  }
  function onKey(e) {
    if (e.key === "Tab" || e.key === "Shift") return;
    end(e);
  }
  t.querySelector(".tr-skip").addEventListener("click", e => { e.stopPropagation(); end(e); });
  pill.addEventListener("click", e => { e.stopPropagation(); soundNow(); });
  t.addEventListener("click", e => { if (!heard && SND() && SND().on) soundNow(); else end(e); });
  addEventListener("keydown", onKey);
  begin(false, true);
})();
