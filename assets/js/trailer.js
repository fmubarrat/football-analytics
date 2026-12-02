/* Opening trailer: about ten seconds of title cards under floodlights, then the game. Once per visit; any click or key skips it. */
(function () {
  const t = document.getElementById("trailer"), html = document.documentElement;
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
  let done = false;
  function end(e) {
    if (done) return; done = true;
    window.fjEvent && fjEvent(e ? "trailer-skipped" : "trailer-watched");
    try { sessionStorage.setItem("fj-intro", "1"); } catch (e) {}
    t.classList.add("out"); html.classList.remove("intro-on");
    removeEventListener("keydown", end);
    setTimeout(() => t.remove(), 650);
  }
  setTimeout(end, 10300);
  t.addEventListener("click", end);
  addEventListener("keydown", end);
})();
