/* © 2026 Md Fayek Mubarrat Jamee. All rights reserved. Not licensed for reuse; see LICENSE. */
/* In-match games for the player research matches (07 to 11). Every number a game uses comes from window.SEASON,
   the same results shown on the page. Best scores are kept in localStorage ("fj-games") for the season view. */
(function () {
  const host = document.getElementById("game"); if (!host || !window.Season) return;
  const { S, n } = window.Season, id = document.body.dataset.id;
  const pc = v => Math.round(v * 100), rnd = Math.random;
  const save = (score, label) => { try { const g = JSON.parse(localStorage.getItem("fj-games") || "{}"), o = g[id];
    if (!o || score > o.score) g[id] = { score, label }; localStorage.setItem("fj-games", JSON.stringify(g)); } catch (e) {} window.fjEvent && fjEvent(`game-${id}`); };
  const NS = "http://www.w3.org/2000/svg";

  /* ---------- 07 and 08: one change in the last half hour ---------- */
  function bench(kind) {
    let unit, rateFull, rateSub, note, fmt;
    if (kind === "07") {
      const B = S.p7.results.blocks.hsr.mean_per_min, L = S.p7.results.last15;
      unit = "metres of high-speed running"; fmt = v => String(Math.round(v));
      rateFull = m => m < 75 ? B["4"] : B["5"];                 // per tracked minute, full-match players, by block
      rateSub = () => L.sub.hsr_pm;                              // substitutes, measured in the last 15 minutes
      note = `Rates per tracked minute from Match 07: a full-match player runs ${B["4"].toFixed(1)} m/min at high speed between 60' and 75' and ${B["5"].toFixed(1)} m/min after 75'; substitutes ran ${L.sub.hsr_pm.toFixed(1)} m/min in the last 15 minutes, and that rate is used for all of the substitute's minutes.`;
    } else {
      const a = S.p8.results.late_60_75.pressures, b = S.p8.results.late_75_90.pressures;
      unit = "pressures"; fmt = v => v.toFixed(1);
      rateFull = m => (m < 75 ? a.starter_mean : b.starter_mean) / 15;
      rateSub = m => (m < 75 ? a.starter_mean + a.coef : b.starter_mean + b.coef) / 15;
      note = `Per-minute rates from Match 08: a full-match player makes ${a.starter_mean.toFixed(2)} pressures per 15 minutes between 60' and 75' and ${b.starter_mean.toFixed(2)} after 75'; the same player fresh off the bench makes ${a.coef.toFixed(2)} and ${b.coef.toFixed(2)} more.`;
    }
    const total = sub => { let t = 0; for (let m = 60; m < 90; m++) t += m >= sub ? rateSub(m) : rateFull(m); return t; };
    const opts = [60, 65, 70, 75, 80, 85, 90], none = total(90), best = Math.max(...opts.map(total));
    host.innerHTML = `<p class="g-lede">Your midfielder has played every minute. You have one change left for the last half hour. When do you make it? The outcome is the ${unit} your side gets from that position between 60' and 90'.</p>
      <div class="g-row" role="group" aria-label="Minute of the substitution">${opts.map(m => `<button type="button" class="g-btn" data-m="${m}">${m === 90 ? "No change" : m + "'"}</button>`).join("")}</div>
      <div class="g-out" aria-live="polite"><div class="g-track"><i style="width:0"></i><b class="g-par" style="left:${(none / best * 100).toFixed(1)}%"></b></div><p class="g-say">Pick a minute.</p></div>
      <p class="chart-cap">${note} Fresh substitutes were not compared with players who stayed on beyond these windows, so this is a calculator built from measured rates, not a forecast for one player.</p>`;
    host.querySelectorAll(".g-btn").forEach(b => b.addEventListener("click", () => {
      const m = +b.dataset.m, t = total(m);
      host.querySelectorAll(".g-btn").forEach(x => x.classList.toggle("on", x === b));
      host.querySelector(".g-track i").style.width = (t / best * 100).toFixed(1) + "%";
      host.querySelector(".g-say").innerHTML = m === 90 ? `<b>${fmt(t)}</b> ${unit} with no change. The marker shows this level.`
        : `<b>${fmt(t)}</b> ${unit}, <b>${t > none ? "+" : ""}${fmt(t - none)}</b> on making no change${t >= best - 1e-9 ? ". The earliest change gets the most from the position." : "."}`;
      save(Math.round(t / best * 100), m === 90 ? "No change" : `Change at ${m}'`);
    }));
  }

  /* ---------- 09: place the keeper, the model scores the chance ---------- */
  function keeper() {
    const c = S.p9.game && S.p9.game.coef; if (!c) return;
    const GX = 120, P1 = 36, P2 = 44;
    const F = (b, k) => {
      const dx = GX - b.x, dy = 40 - b.y, dist = Math.hypot(dx, dy);
      const a1 = Math.atan2(P1 - b.y, GX - b.x), a2 = Math.atan2(P2 - b.y, GX - b.x), angle = Math.abs(a2 - a1);
      const kd = Math.hypot(k.x - b.x, k.y - b.y), kang = Math.atan2(k.y - b.y, k.x - b.x), half = Math.atan2(1, kd);
      const lo = Math.min(a1, a2), hi = Math.max(a1, a2);
      const covered = Math.min(1, Math.max(0, Math.min(hi, kang + half) - Math.max(lo, kang - half)) / angle);
      return { log_dist: Math.log(dist), angle, head: b.head || 0, setpiece: 0, volley: b.volley || 0, first_time: b.ft || 0, under_pressure: 0,
               off_line: GX - k.x, off_centre: Math.abs(dx * (b.y - k.y) - (b.x - k.x) * dy) / dist, covered, kang, half };
    };
    const P = f => 1 / (1 + Math.exp(-(c.const + ["log_dist", "angle", "head", "setpiece", "volley", "first_time", "under_pressure", "off_line", "off_centre", "covered"].reduce((s, k) => s + c[k] * f[k], 0))));
    const SHOTS = [{ t: "Through on goal", x: 106, y: 40, ft: 1 }, { t: "Angle from the right", x: 112, y: 52 }, { t: "Edge of the box", x: 101, y: 35 }, { t: "Header from a cross", x: 113, y: 42, head: 1, ft: 1 }];
    const inArea = (b, k) => ({ x: Math.min(119.9, Math.max(Math.max(108, b.x + 1.2), k.x)), y: Math.min(52, Math.max(28, k.y)) });
    const bestFor = b => { let best = { p: 1 }; for (let x = Math.max(108, b.x + 1.2); x <= 119.9; x += .25) for (let y = 28; y <= 52; y += .25) { const p = P(F(b, { x, y })); if (p < best.p) best = { p, x, y }; } return best; };
    let i = 0, mine = 0, model = 0, saves = 0, k = { x: 119, y: 40 }, locked = false;
    host.innerHTML = `<p class="g-lede">Four shots, no pressure. Drag the keeper (or tap where he should stand), then let them shoot. You can retry any shot as often as you like. The goal chance comes from the Match 09 model fitted on ${n(S.p9.game.n)} real shots; it is compared with the spot the same model rates best.</p>
      <div class="g-kp"><svg class="g-box" viewBox="16 -2 48 24" tabindex="0" role="application" aria-label="Penalty area seen from above: drag the goalkeeper"></svg>
      <div class="g-side"><div class="g-k">Shot <b class="g-i">1</b> of 4 · <span class="g-t"></span></div><div class="g-big"><b class="g-p">–</b><span>goal chance with your keeper</span></div>
      <div class="g-cov"></div><div class="g-row"><button type="button" class="g-btn g-go">Shoot ⚽</button><button type="button" class="g-btn g-retry" hidden>Try this shot again</button></div><p class="g-say" aria-live="polite"></p></div></div>
      <p class="chart-cap">Keepers well off their line concede more in the data, mostly because they are off it when already beaten. The model learned that association, so it rewards staying close to the line: read it as "what the data says", not as coaching advice.</p>`;
    const svg = host.querySelector(".g-box"), mk = (tag, a, p) => { const e = document.createElementNS(NS, tag); for (const q in a) e.setAttribute(q, a[q]); (p || svg).appendChild(e); return e; };
    const sx = p => p.y, sy = p => 120.5 - p.x;          // goal at the top of the picture
    const draw = () => {
      const b = SHOTS[i], f = F(b, k), p = P(f); svg.innerHTML = "";
      mk("rect", { x: 16, y: -2, width: 48, height: 24, class: "g-grass" });
      mk("path", { d: `M18 .5H62M18 .5V18.5H62V.5M30 .5V6.5H50V.5`, class: "g-line" }); mk("circle", { cx: 40, cy: 12.5, r: .25, class: "g-dot" });
      mk("path", { d: `M36 .5V-1H44V.5`, class: "g-goal" });
      mk("path", { d: `M${sx(b)} ${sy(b)}L36 .5L44 .5Z`, class: "g-cone" });
      const hit = a => { const yy = b.y + Math.tan(a) * (120 - b.x); return Math.min(44, Math.max(36, yy)); };
      mk("path", { d: `M${sx(b)} ${sy(b)}L${hit(f.kang - f.half)} .5L${hit(f.kang + f.half)} .5Z`, class: "g-blk" });
      const g = mk("g", { class: "g-keeper" }); svg.setAttribute("aria-valuetext", `Keeper ${(120 - k.x).toFixed(1)} yards off the line; arrow keys move him`);
      const ux = Math.cos(f.kang + Math.PI / 2), uy = Math.sin(f.kang + Math.PI / 2);
      mk("line", { x1: k.y - uy, y1: 120.5 - (k.x - ux), x2: k.y + uy, y2: 120.5 - (k.x + ux), class: "g-arms" }, g);
      mk("circle", { cx: sx(k), cy: sy(k), r: .75, class: "g-gk" }, g);
      mk("circle", { cx: sx(b), cy: sy(b), r: .55, class: "g-ball" });
      host.querySelector(".g-i").textContent = i + 1; host.querySelector(".g-t").textContent = b.t;
      host.querySelector(".g-p").textContent = pc(p) + "%";
      host.querySelector(".g-cov").innerHTML = `Covers <b>${pc(f.covered)}%</b> of the goal · <b>${(120 - k.x).toFixed(1)}</b> yards off the line`;
    };
    const toPitch = ev => { const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY; const q = pt.matrixTransform(svg.getScreenCTM().inverse()); return { x: 120.5 - q.y, y: q.x }; };
    let drag = false;
    svg.addEventListener("pointerdown", ev => { if (locked) return; drag = true; svg.setPointerCapture(ev.pointerId); k = inArea(SHOTS[i], toPitch(ev)); draw(); });
    svg.addEventListener("pointermove", ev => { if (!drag || locked) return; k = inArea(SHOTS[i], toPitch(ev)); draw(); });
    svg.addEventListener("pointerup", () => drag = false);
    svg.addEventListener("keydown", ev => { if (locked) return; const st = { ArrowUp: [.5, 0], ArrowDown: [-.5, 0], ArrowLeft: [0, -.5], ArrowRight: [0, .5] }[ev.key]; if (!st) return; ev.preventDefault(); k = inArea(SHOTS[i], { x: k.x + st[0], y: k.y + st[1] }); draw(); });
    const go = host.querySelector(".g-go"), again = host.querySelector(".g-retry"), say = host.querySelector(".g-say");
    let last = null;
    go.addEventListener("click", () => {
      if (locked) { mine += last.p; model += last.best; if (!last.goal) saves++; i++; locked = false; again.hidden = true;
        if (i >= SHOTS.length) return finish(); k = { x: 119, y: 40 }; go.textContent = "Shoot ⚽"; say.textContent = ""; draw(); return; }
      const b = SHOTS[i], p = P(F(b, k)), best = bestFor(b), goal = rnd() < p, gap = pc(p) - pc(best.p); locked = true;
      last = { p, best: best.p, goal };
      say.innerHTML = `${goal ? "<b class='bad'>It went in this time.</b>" : "<b class='ok'>Saved!</b>"} Your position gave the shooter <b>${pc(p)}%</b>. The model's best spot (the lime ring) gives <b>${pc(best.p)}%</b>, ${(120 - best.x).toFixed(1)} yards off the line. ${gap <= 1 ? "You found it, or near enough." : `You were ${gap} points away: try moving towards the ring.`}`;
      mk("circle", { cx: best.y, cy: 120.5 - best.x, r: .75, class: "g-best" }); go.textContent = i === SHOTS.length - 1 ? "See how you did →" : "Next shot →"; again.hidden = false;
    });
    again.addEventListener("click", () => { locked = false; again.hidden = true; go.textContent = "Shoot ⚽"; say.textContent = "Same shot again. Move the keeper and have another go."; draw(); });
    function finish() {
      const score = Math.max(0, Math.round(100 * (1 - (mine - model) / Math.max(.01, mine))));
      host.querySelector(".g-kp").innerHTML = `<div class="g-end"><div class="g-big"><b>${mine.toFixed(2)}</b><span>expected goals conceded with your positioning</span></div><div class="g-big"><b>${model.toFixed(2)}</b><span>with the model's best spots</span></div><div class="g-big"><b>${saves} / 4</b><span>shots kept out this time</span></div></div><p class="g-say">${mine - model < .05 ? "Your positioning matched the model almost exactly." : `Your keeper conceded ${(mine - model).toFixed(2)} more expected goals than the model's best spots. Most of the gap usually comes from standing too far off the line.`}</p><button type="button" class="g-btn g-again">Play again</button>`;
      host.querySelector(".g-again").addEventListener("click", keeper); save(score, `${mine.toFixed(2)} xG conceded`);
    }
    draw();
  }

  /* ---------- 10: the shoot-out, as taker and as keeper ---------- */
  function shootout() {
    const r = S.p10.results, Z = r.zones, F = r.by_foot, nR = F["Right Foot"].n, nL = F["Left Foot"].n;
    const goalMouth = window.Season.goalMouth;
    let mode = "take", k = 0, score = 0, log = [];
    const start = m => { mode = m; k = 0; score = 0; log = []; render(); };
    function render() {
      const take = mode === "take";
      host.innerHTML = `<div class="g-row g-tabs" role="tablist"><button type="button" role="tab" class="g-btn ${take ? "on" : ""}" data-mode="take" aria-selected="${take}">Take the kicks</button><button type="button" role="tab" class="g-btn ${!take ? "on" : ""}" data-mode="keep" aria-selected="${!take}">Go in goal</button></div>
        <p class="g-lede">${take ? `Five kicks. Pick a zone; whether it goes in is drawn from what happened to the real penalties placed there (${n(r.n)} kicks, Match 10).` : `Five takers. Before each kick, pick where to dive. The kick goes where real penalties by takers with that foot went (${nR} right-footed, ${nL} left-footed kicks).`}</p>
        <div class="g-k">Kick <b>${Math.min(k + 1, 5)}</b> of 5 · ${take ? "goals" : "read right"}: <b>${score}</b> ${log.map(x => `<i class="g-pip ${x ? "y" : "n"}"></i>`).join("")}</div>
        <div class="g-pen">${take ? goalMouth(Z.map(z => Object.assign({}, z, { rate: null })), { pick: true, label: "Pick where to shoot" }).replace(/<text[^>]*class="gz[vn]"[^>]*>[^<]*<\/text>/g, "") : `<div class="g-taker"></div><div class="g-row">${["left", "centre", "right"].map(c => `<button type="button" class="g-btn g-dive" data-c="${c}">Dive ${c === "centre" ? "stay centre" : "to the taker's " + c}</button>`).join("")}</div>`}</div>
        <p class="g-say" aria-live="polite"></p>`;
      host.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => start(b.dataset.mode)));
      if (take) host.querySelectorAll(".gz.pickable").forEach(g => { const f = () => kick(g.dataset.r, g.dataset.c); g.addEventListener("click", f); g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); f(); } }); });
      else { const foot = rnd() < nR / (nR + nL) ? "Right Foot" : "Left Foot"; host.querySelector(".g-taker").innerHTML = `Taker ${k + 1}: <b>${foot === "Right Foot" ? "right-footed" : "left-footed"}</b>`;
        host.querySelectorAll(".g-dive").forEach(b => b.addEventListener("click", () => dive(foot, b.dataset.c))); }
    }
    function kick(rw, c) {
      if (k >= 5) return; const z = Z.find(q => q.row === rw && q.col === c), u = rnd();
      const out = u < z.rate ? "goal" : u < z.rate + z.saved / z.n ? "saved" : "missed"; k++; if (out === "goal") score++; log.push(out === "goal");
      render(); host.querySelector(".g-say").innerHTML = `${rw} ${c}: <b class="${out === "goal" ? "ok" : "bad"}">${out === "goal" ? "GOAL!" : out === "saved" ? "Saved this time" : "Just wide this time"}</b>. Real kicks there: ${pc(z.rate)}% scored, ${z.saved} saved, ${z.missed} off target, of ${z.n}.`;
      if (k >= 5) end();
    }
    function dive(foot, c) {
      if (k >= 5) return; const d = F[foot].dir, u = rnd(), went = u < d.left ? "left" : u < d.left + d.centre ? "centre" : "right", read = went === c;
      k++; if (read) score++; log.push(read);
      render(); host.querySelector(".g-say").innerHTML = `The ${foot === "Right Foot" ? "right" : "left"}-footer went <b>${went === "centre" ? "down the middle" : "to his " + went}</b>: <b class="${read ? "ok" : "bad"}">${read ? "you read it!" : "it went the other way this time"}</b>. Real ${foot === "Right Foot" ? "right" : "left"}-footers: ${pc(d.left)}% left, ${pc(d.centre)}% centre, ${pc(d.right)}% right.`;
      if (k >= 5) end();
    }
    function end() {
      const take = mode === "take", say = host.querySelector(".g-say");
      say.innerHTML += `<span class="g-fin">${take ? `<b>${score} of 5</b> scored. Real shoot-out takers scored ${pc(r.shootout.rate)}%, about 3.3 of 5; high kicks were scored ${pc(r.high_vs_low.high.rate)}% of the time.` : `<b>${score} of 5</b> read right. Diving at random reads about 1 in 3; always diving to a taker's natural side (a right-footer's left) reads about ${pc(F["Right Foot"].dir.left)}% of right-footers.`} <button type="button" class="g-btn g-again">Again</button></span>`;
      host.querySelector(".g-again").addEventListener("click", () => start(mode)); save(score * 20, `${score} of 5 ${take ? "scored" : "read"}`);
    }
    render();
  }

  /* ---------- 11: take him on, the map is hidden until you try ---------- */
  function takeon() {
    const Z = S.p11.results.dribble_zones, cells = Z.cells.filter(c => c.n >= 100), W = 600, H = 400, cw = W / Z.cols, ch = H / Z.rows;
    let tries = 0, wins = 0; const seen = new Set();
    host.innerHTML = `<p class="g-lede">Five take-ons. Pick where on the pitch to run at your man (you attack to the right). The result is drawn from the real success rate in that zone, from ${n(S.p11.results.dribbles.n)} dribbles in Match 11's data. Each zone's rate is shown once you have tried it.</p>
      <div class="g-k">Take-on <b class="g-i">1</b> of 5 · beaten <b class="g-w">0</b></div>
      <svg class="g-map" viewBox="0 0 ${W} ${H}" role="group" aria-label="Pitch zones: pick one to take on your man">
        <rect width="${W}" height="${H}" class="g-grass"/>
        ${cells.map(c => `<g class="g-cell" tabindex="0" role="button" data-k="${c.zx}-${c.zy}" aria-label="Zone ${c.zx + 1} up the pitch, ${c.zy + 1} across"><rect x="${c.zx * cw + 3}" y="${c.zy * ch + 3}" width="${cw - 6}" height="${ch - 6}" rx="5"/><text x="${c.zx * cw + cw / 2}" y="${c.zy * ch + ch / 2 + 6}" text-anchor="middle"></text></g>`).join("")}
        <path d="M${W / 2} 0V${H}M0 ${H * .2}H${W * .157}V${H * .8}H0M${W} ${H * .2}H${W * .843}V${H * .8}H${W}" class="g-line"/><circle cx="${W / 2}" cy="${H / 2}" r="${H * .135}" class="g-line"/>
      </svg><p class="g-say" aria-live="polite"></p>`;
    const reveal = (g, c) => { g.classList.add("seen"); g.querySelector("rect").style.fill = `rgba(200,255,58,${Math.max(.08, Math.min(.85, (c.rate - .4) / .45)).toFixed(2)})`; g.querySelector("text").textContent = pc(c.rate) + "%"; };
    host.querySelectorAll(".g-cell").forEach(g => { const c = cells.find(q => `${q.zx}-${q.zy}` === g.dataset.k);
      const f = () => { if (tries >= 5) return; tries++; const ok = rnd() < c.rate; if (ok) wins++; seen.add(g.dataset.k); reveal(g, c);
        host.querySelector(".g-i").textContent = Math.min(tries + 1, 5); host.querySelector(".g-w").textContent = wins;
        const say = host.querySelector(".g-say"); say.innerHTML = `${ok ? "<b class='ok'>Beaten him!</b>" : "<b class='bad'>He got a foot in this time.</b>"} Real take-ons in that zone: ${pc(c.rate)}% succeeded (${n(c.n)} tries).`;
        if (tries === 5) { const srt = cells.slice().sort((a, b) => b.rate - a.rate), top = srt[0], low = srt[srt.length - 1];
          const where = z => `${z.zx === Z.cols - 1 ? "in the last 20 metres" : z.zx === 0 ? "in your own last 20 metres" : "in midfield"}${z.zy === 0 || z.zy === Z.rows - 1 ? ", out wide" : ", centrally"}`;
          host.querySelectorAll(".g-cell").forEach(x => reveal(x, cells.find(q => `${q.zx}-${q.zy}` === x.dataset.k)));
          say.innerHTML += ` <span class="g-fin"><b>${wins} of 5</b> beaten. Across all zones ${pc(S.p11.results.dribbles.success)}% succeed; the most forgiving zone is ${pc(top.rate)}% (${where(top).slice(3)}) and the toughest ${pc(low.rate)}% (${where(low).slice(3)}). <button type="button" class="g-btn g-again">Again</button></span>`;
          host.querySelector(".g-again").addEventListener("click", takeon); save(wins * 20, `${wins} of 5 beaten`); } };
      g.addEventListener("click", f); g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); f(); } }); });
  }

  ({ "07": () => bench("07"), "08": () => bench("08"), "09": keeper, "10": shootout, "11": takeon }[id] || (() => {}))();
})();
