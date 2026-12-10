/* Home hero: the squad. Eleven finished studies as a 4-3-3 on the pitch. Each shirt opens its match;
   three dots under it show watched, called and played. Team rating and a scouting report sit beside it.
   Progress comes from this browser only (fj-watched, fj-calls, fj-games). */
(function () {
  const { P, CALLS, pill } = window.Season;
  const pitch = document.getElementById("xi-pitch"), hud = document.getElementById("xi-hud");
  if (!pitch || !hud) return;
  const J = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || d); } catch (e) { return JSON.parse(d); } };
  const w = new Set(J("fj-watched", "[]")), c = J("fj-calls", "{}"), g = J("fj-games", "{}");
  const GAMES = ["07", "08", "09", "10", "11"];
  const by = Object.fromEntries(P.map(p => [p.no, p]));
  // [match no, position, x %, y %], attacking upwards
  const XI = [["09", "GK", 50, 89], ["06", "LB", 14, 70], ["02", "CB", 37, 74], ["07", "CB", 63, 74], ["08", "RB", 86, 70],
    ["03", "CM", 22, 49], ["11", "CM", 50, 54], ["05", "CM", 78, 49], ["04", "LW", 17, 23], ["01", "ST", 50, 15], ["10", "RW", 83, 23]];
  const POSN = { GK: "Goalkeeper", LB: "Left back", CB: "Centre back", RB: "Right back", CM: "Central midfield", LW: "Left wing", ST: "Striker", RW: "Right wing" };
  const label = p => p.short.replace(" · Leeds", "").replace(" Study", "").replace(" Dashboard", "");
  const next = [...P].sort((a, b) => a.no - b.no).find(p => !w.has(p.id));

  XI.forEach(([no, pos, x, y], i) => {
    const p = by[no]; if (!p) return;
    const on = w.has(p.id), called = c[p.id] != null, played = !!g[p.id];
    const a = document.createElement("a");
    a.className = "xt" + (on ? " on" : "") + (no === "01" ? " cap" : "") + (p === next ? " nx" : "");
    a.href = "matches/" + p.slug; a.style.left = x + "%"; a.style.top = y + "%"; a.style.setProperty("--d", i * 45 + "ms");
    a.dataset.no = no; a.dataset.pos = pos;
    a.setAttribute("aria-label", `Match ${no}, ${p.title}${on ? ", watched" : ""}`);
    a.innerHTML = `<span class="sh">${+no}<span class="dots" aria-hidden="true"><i class="${on ? "y" : ""}"></i><i class="${called ? "y" : ""}"></i><i class="${played ? "y" : ""}"></i></span></span>
      <span class="nm">${label(p)}</span><span class="ps">${pos}</span>`;
    a.addEventListener("mouseenter", () => scout(no)); a.addEventListener("focus", () => scout(no));
    pitch.appendChild(a);
  });
  // the ball waits at the feet of the next signing (or the striker once the squad is complete)
  { const spot = XI.find(r => r[0] === (next ? next.no : "01")), b = document.createElement("span");
    b.className = "xball"; b.setAttribute("aria-hidden", "true"); b.style.left = (spot[2] + 8) + "%"; b.style.top = (spot[3] + 0.5) + "%"; pitch.appendChild(b); }

  const nCalls = Object.keys(CALLS).length, calls = Object.keys(c).filter(k => CALLS[k]).length, games = GAMES.filter(k => g[k]).length;
  const done = w.size + calls + games, max = 11 + nCalls + GAMES.length, rating = Math.round(40 + 59 * done / max);
  const bar = (t, v, m) => `<div class="xr"><span>${t}</span><b>${v} / ${m}</b></div><div class="xb"><span style="width:${v / m * 100}%"></span></div>`;
  hud.innerHTML = `<div class="xh-top"><div><div class="kicker">Your team rating</div><div class="xrate">${rating}<small> / 99</small></div></div>
      <button class="xcard" type="button" data-card aria-label="Open my player card" title="Open my player card">FJ</button></div>
    ${bar("Players signed", w.size, 11)}${bar("Calls made", calls, nCalls)}${bar("Games beaten", games, GAMES.length)}
    <div class="xscout" id="xi-scout" aria-live="polite"></div>`;
  const sc = document.getElementById("xi-scout");
  function scout(no) {
    const p = by[no], pos = XI.find(r => r[0] === no)[1], on = w.has(p.id);
    sc.innerHTML = `<div class="kicker">${p === next && !on ? "Next signing" : "Scouting report"} · #${+no} ${POSN[pos]}</div>
      <h3>${p.title}</h3><p>${p.q || p.sub}</p>
      <div class="xs-row">${pill(p.id)}${GAMES.includes(p.id) ? '<span class="xs-g">Game inside</span>' : ""}</div>
      <a class="btn lime" href="matches/${p.slug}">${on ? "Watch again" : "Watch the match"} →</a>`;
  }
  scout(next ? next.no : "01");
})();
