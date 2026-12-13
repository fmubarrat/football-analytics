/* © 2026 Md Fayek Mubarrat Jamee. All rights reserved. Not licensed for reuse; see LICENSE. */
/* Opening game: a relaxed training session with FJ XI, eleven a side.
   Your eleven players are the eleven studies. Tap a teammate to pass, tap grass to dribble, tap the goal to shoot.
   Nobody tackles you, there is no clock and you cannot concede: the rivals only stand in passing lanes.
   The first touch by each player introduces his study. In the attacking third the pitch glows where the real
   shot model from Match 09 (21,545 StatsBomb shots) rates a chance highest, given where the keeper stands.
   Pitch units are StatsBomb yards: x 0..120 (you attack to the right), y 0..80. */
(function () {
  const { P: PRJ, S: SD, STATUS } = window.Season;
  const $ = id => document.getElementById(id);
  const sec = $("matchday"), cv = $("pitch");
  if (!sec || !cv) return;
  const cx = cv.getContext("2d");
  const pc = document.createElement("canvas");            // the pitch, drawn once per resize
  const hc = document.createElement("canvas"); hc.width = 16; hc.height = 21;   // xG glow, 2-yard cells
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const C = SD.p9 && SD.p9.game && SD.p9.game.coef;
  const byNo = Object.fromEntries(PRJ.map(p => [p.no, p]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = Math.random, hyp = Math.hypot;
  const KEY = "fj-xi-signed";
  const signed = new Set((() => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } })());
  const saveSigned = () => { try { localStorage.setItem(KEY, JSON.stringify([...signed])); } catch (e) {} };

  // ── the two teams ──────────────────────────────────────────────────────────
  const SKIN = ["#8d5a3b", "#c68a5e", "#e0b08a", "#6b4129", "#b97a50", "#f0c9a5"], HAIR = ["#1a1410", "#2b1d12", "#4a3020", "#0d0d0d", "#6b4a2a"];
  const mk = (x, y, i, extra) => Object.assign({ bx: x, by: y, x, y, ph: rnd() * 6, face: 0, spd: 0, skin: SKIN[i % 6], hair: HAIR[(i * 3) % 5] }, extra);
  const MINE = [["09", 6, 40], ["06", 30, 13], ["02", 25, 31], ["07", 25, 49], ["08", 30, 67], ["03", 52, 22], ["11", 46, 40], ["05", 52, 58],
    ["04", 80, 12], ["01", 86, 40], ["10", 80, 68]].map(([no, x, y], i) => mk(x, y, i, { no, mine: true }));
  const OPP = [[116, 40], [100, 13], [102, 31], [102, 49], [100, 67], [84, 13], [86, 31], [86, 49], [84, 67], [68, 32], [68, 48]]
    .map(([x, y], i) => mk(x, y, i + 2, { mine: false, gk: i === 0, face: Math.PI }));
  const myGK = MINE[0], oppGK = OPP[0], kickTaker = MINE[6];
  const FJ = mk(44, 81.9, 4, { fj: true, face: Math.PI / 2 });   // me, the manager, in the technical area: tap for my player card
  const name = p => byNo[p.no] ? byNo[p.no].short.replace(" · Leeds", "") : "";
  const tag = p => `#${+p.no} ${name(p)}`;

  // ── state ─────────────────────────────────────────────────────────────────
  const G = { mode: "play", holder: kickTaker, target: null, cut: null, carry: null, hover: null, goals: 0, shots: 0, passes: 0, dribbles: 0,
    shotInfo: null, dive: null, deadT: 0, after: null, cele: null, net: { t: 0 }, shake: 0, runT: 2, runner: null, runTo: null,
    heatT: 0, heatA: 0, t: 0, idle: 0, tipped: new Set(), running: true };
  const ball = { x: 48, y: 40, h: 0, fx: 0, fy: 0, tx: 0, ty: 0, t: 1, dur: 0, arc: 0, spin: 0, trail: [] };
  const parts = [];
  let W = 0, H = 0, DPR = 1, sc = 6, ox = 0, oy = 0, vert = false, last = performance.now();

  // ── layout ────────────────────────────────────────────────────────────────
  const WIDE = () => !vert && W >= 960;
  function resize() {
    sec.style.minHeight = "";
    const w0 = sec.clientWidth, v0 = innerHeight > w0 * 1.05, wide0 = !v0 && w0 >= 960;
    if (!wide0) {   // stacked layouts: the title sits above the pitch, so make room for both
      const tb = sec.querySelector(".g-title"), tEnd0 = tb ? tb.getBoundingClientRect().bottom - sec.getBoundingClientRect().top : 0;
      const need = tEnd0 + 14 + (v0 ? 330 : 260) + (v0 ? 100 : 94);
      if (need > sec.clientHeight) sec.style.minHeight = Math.ceil(need) + "px";
    }
    const r = sec.getBoundingClientRect();
    DPR = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; vert = H > W * 1.05;
    cv.width = W * DPR; cv.height = H * DPR; cx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const hud = sec.querySelector(".g-hud"), hudEnd = hud ? hud.getBoundingClientRect().bottom - r.top + 8 : 120;
    const tb = sec.querySelector(".g-title"), tEnd = tb ? tb.getBoundingClientRect().bottom - r.top + 12 : 250;
    const M = 5;   // yards kept around the pitch for the boards and for FJ on the touchline
    if (vert) {
      const top = Math.max(hudEnd, tEnd), bottom = 96;
      sc = Math.min((W - 24) / (80 + 2 * M), (H - top - bottom) / 127); ox = (W - 80 * sc) / 2; oy = top + ((H - top - bottom) - 127 * sc) / 2;
    } else {
      const wide = WIDE(), left = wide ? Math.min(420, W * .29) + 44 : 0, top = wide ? hudEnd : Math.max(hudEnd, tEnd), bottom = wide ? 50 : 90, avail = W - left - 28;
      sc = Math.min(avail / 127, (H - top - bottom) / (80 + 2 * M));
      ox = left + (avail - 127 * sc) / 2; oy = top + M * sc + ((H - top - bottom) - (80 + 2 * M) * sc) / 2;
    }
    buildPitch();
  }
  const P = (x, y) => vert ? [ox + y * sc, oy + (123.5 - x) * sc] : [ox + (x + 3.5) * sc, oy + y * sc];
  const inv = (sx, sy) => vert ? [123.5 - (sy - oy) / sc, (sx - ox) / sc] : [(sx - ox) / sc - 3.5, (sy - oy) / sc];
  const scrAng = a => vert ? Math.atan2(-Math.cos(a), Math.sin(a)) : a;   // pitch heading to screen heading
  const pitchTf = g => vert ? g.transform(0, -sc, sc, 0, ox, oy + 123.5 * sc) : g.transform(sc, 0, 0, sc, ox + 3.5 * sc, oy);

  // ── the real shot model (Match 09) ────────────────────────────────────────
  function xgOf(s, k) {
    const GX = 120, P1 = 36, P2 = 44, dx = GX - s.x, dy = 40 - s.y, dist = Math.max(1.5, hyp(dx, dy));
    const a1 = Math.atan2(P1 - s.y, dx), a2 = Math.atan2(P2 - s.y, dx), angle = Math.abs(a2 - a1);
    if (!C) return clamp(1 / (1 + Math.exp(-(-1 + 2.4 * angle - .09 * dist))), .01, .9);
    const kd = Math.max(.5, hyp(k.x - s.x, k.y - s.y)), kang = Math.atan2(k.y - s.y, k.x - s.x), half = Math.atan2(1, kd);
    const lo = Math.min(a1, a2), hi = Math.max(a1, a2);
    const covered = Math.min(1, Math.max(0, Math.min(hi, kang + half) - Math.max(lo, kang - half)) / Math.max(angle, 1e-3));
    const f = { log_dist: Math.log(dist), angle, head: 0, setpiece: 0, volley: 0, first_time: 0, under_pressure: 0,
      off_line: clamp(GX - k.x, 0, 18), off_centre: Math.abs(dx * (s.y - k.y) - (s.x - k.x) * dy) / dist, covered };
    const z = C.const + Object.keys(f).reduce((a, key) => a + (C[key] || 0) * f[key], 0);
    return clamp(1 / (1 + Math.exp(-z)), .01, .95);
  }
  const oneIn = xg => xg >= .5 ? "better than 1 in 2" : `about 1 in ${Math.max(2, Math.round(1 / xg))}`;

  // ── passing risk: how likely a rival cuts the ball out ────────────────────
  function risk(a, b) {
    const L = Math.max(1, hyp(b.x - a.x, b.y - a.y)); let keep = 1, best = 0, who = null, at = null;
    OPP.forEach(o => {
      if (o.gk && b.x < 104) return;
      const t = clamp(((o.x - a.x) * (b.x - a.x) + (o.y - a.y) * (b.y - a.y)) / (L * L), 0, 1);
      const px = a.x + t * (b.x - a.x), py = a.y + t * (b.y - a.y), d = hyp(o.x - px, o.y - py);
      const reach = 1.1 + t * L / 40 * 3.6;   // the longer the ball travels, the further a rival can get across
      if (d < reach && t > .08 && t < .97) { const c = (1 - d / reach) * .35; keep *= 1 - c; if (c > best) { best = c; who = o; at = { x: px, y: py }; } }
    });
    return { p: clamp(1 - keep + Math.max(0, L - 45) * .002, .02, .6), who, at };
  }
  const riskCol = p => p < .2 ? "200,255,58" : p < .45 ? "255,197,61" : "255,107,107";

  // ── movement ──────────────────────────────────────────────────────────────
  function steer(p, tx, ty, spd, dt) {
    const dx = tx - p.x, dy = ty - p.y, d = hyp(dx, dy);
    if (d < .05) { p.spd *= .8; return; }
    const step = Math.min(d, Math.min(spd, 1.2 + d * 2.2) * dt);
    p.x += dx / d * step; p.y += dy / d * step; p.spd = step / dt; p.ph += step * .55;
    if (step > .01) p.face = Math.atan2(dy, dx);
  }
  function shape(dt) {
    const bx = ball.x, by = ball.y, t = G.t, h = G.holder;
    const shift = clamp((bx - 52) * .45, -14, 22);
    const line = Math.min(...OPP.slice(1, 5).map(o => o.x)) - 1;   // stay onside
    // every few seconds one attacker or midfielder makes a forward run to offer an option
    G.runT -= dt;
    if (G.runT <= 0 && h && G.mode === "play") {
      const pool = MINE.filter(p => p !== h && p !== myGK && p.bx > 40);
      G.runner = pool[Math.floor(rnd() * pool.length)];
      G.runTo = { x: clamp(Math.max(G.runner.x, bx) + 8 + rnd() * 10, 30, line), y: clamp(G.runner.y + (rnd() - .5) * 18, 6, 74) };
      G.runT = 3.2 + rnd() * 2;
    }
    MINE.forEach((p, i) => {
      if (p === h || p === G.target) return;
      if (G.cele && G.cele.crew.includes(p)) { const s = G.cele.p; if (p === s) steer(p, G.cele.fx, G.cele.fy, 9, dt); else steer(p, s.x - 1.5 * Math.cos(i), s.y - 1.5 * Math.sin(i), 9.5, dt); return; }
      if (p === G.runner && G.runTo) { steer(p, G.runTo.x, G.runTo.y, 9, dt); if (hyp(p.x - G.runTo.x, p.y - G.runTo.y) < .6) G.runner = null; return; }
      let tx, ty;
      if (p === myGK) { tx = clamp(4 + Math.max(0, bx - 30) * .05, 3, 9); ty = clamp(40 + (by - 40) * .14, 36.5, 43.5); }
      else { tx = clamp(p.bx + shift + Math.sin(t * .5 + i) * 1.4, 4, line); ty = clamp(p.by + (by - 40) * .2 + Math.cos(t * .45 + i * 2) * 1.4, 3, 77); }
      steer(p, tx, ty, 8, dt);
    });
    const oshift = clamp((bx - 70) * .32, -12, 10), [shadow] = nearestOpp(h);
    OPP.forEach((o, i) => {
      if (o === G.cut || (G.dive && o === oppGK)) return;
      let tx, ty, spd = 7;
      if (o.gk) { tx = 118.4 - clamp((bx - 80) * .04, 0, 2); ty = clamp(40 + (by - 40) * .14, 36.6, 43.4); }
      else if (o === shadow && G.mode === "play" && h) { tx = h.x + 4.5; ty = h.y + (40 - h.y) * .12; spd = 6; }   // shadows the ball, never tackles
      else { tx = clamp(o.bx + oshift + Math.sin(t * .6 + i * 1.3) * 1, 8, 117); ty = clamp(o.by + (by - 40) * .32, 3, 77); }
      steer(o, tx, ty, spd, dt);
    });
  }
  function nearestOpp(h) { if (!h) return [null, 1e9]; let b = null, bd = 1e9; OPP.forEach(o => { if (o.gk) return; const d = hyp(o.x - h.x, o.y - h.y); if (d < bd) { bd = d; b = o; } }); return [b, bd]; }

  // ── coach, HUD, cards ─────────────────────────────────────────────────────
  function say(t) { $("g-say").textContent = t; G.idle = 0; }
  function tip(key, t) { if (G.tipped.has(key)) return false; G.tipped.add(key); say(t); return true; }
  function hud() { $("g-score").textContent = G.goals; $("g-unl").textContent = signed.size + "/11"; }
  let cardT = null;
  function card(k, h, p, pill, href, cta, autoClose) {
    $("gc-k").textContent = k; $("gc-h").textContent = h; $("gc-p").textContent = p;
    const st = $("gc-s"); st.textContent = pill ? pill[1] : ""; st.className = "pill " + (pill ? pill[0] : ""); st.style.display = pill ? "" : "none";
    const a = $("gc-a"); a.href = href; a.textContent = cta; $("g-card").classList.add("show");
    clearTimeout(cardT); if (autoClose) cardT = setTimeout(() => { if (!$("g-card").matches(":hover")) gameCloseCard(); }, autoClose);
  }
  function openCard(no, fresh, onBall) {
    const p = byNo[no]; if (!p) return;
    card(`${onBall ? "ON THE BALL · " : ""}MATCH ${p.no}${fresh ? " · NEW TEAMMATE " + signed.size + "/11" : ""}`, p.title, p.q || p.sub, STATUS[p.id] || null, "matches/" + p.slug, "Watch the match →", fresh && !WIDE() ? 4200 : 0);
    const c = $("g-card"); c.classList.remove("ping"); void c.offsetWidth; c.classList.add("ping"); setTimeout(() => c.classList.remove("ping"), 450);
  }
  function present(m, fresh) {   // wide screens: the panel follows the ball; small screens: a pop-up for new teammates
    if (m.fj || signed.size === 11 && fresh) return;
    if (WIDE()) openCard(m.no, fresh, true); else if (fresh) openCard(m.no, true, false);
  }
  window.gameCloseCard = () => $("g-card").classList.remove("show");
  function sign(p) {
    if (!p.mine || signed.has(p.no)) return false;
    signed.add(p.no); saveSigned(); hud(); sparkle(p);
    window.fjEvent && fjEvent("game-sign-" + p.no);
    if (signed.size === 11) {
      flash("FULL SQUAD!"); burst(p.x, p.y, 90, ["#c8ff3a", "#ffffff", "#ffc53d"], 1.3);
      card("SQUAD COMPLETE · 11/11", "You have met all eleven studies", "Every player on this pitch is one piece of research. Scroll down to watch any of the eleven matches in full.", null, "#season", "See all eleven matches ↓", 0);
      window.fjEvent && fjEvent("game-full-squad");
    }
    return true;
  }
  function burst(x, y, n, cols, power) {
    if (reduce) return; const [sx, sy] = P(x, y);
    for (let k = 0; k < n; k++) { const a = rnd() * 6.28, v = (power || 1) * (50 + rnd() * 170);
      parts.push({ x: sx, y: sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: 1, col: cols[k % cols.length], s: 2.5 + rnd() * 3.5, rot: rnd() * 6, vr: (rnd() - .5) * 12, g: 300 }); }
  }
  function sparkle(p) {
    if (reduce) return; const [sx, sy] = P(p.x, p.y);
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.28, v = 60 + rnd() * 50;
      parts.push({ x: sx, y: sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .9, col: k % 2 ? "#c8ff3a" : "#ffffff", s: 2.5, rot: 0, vr: 0, g: 0, star: true }); }
  }
  function flash(text) { const g = $("g-goal"); g.textContent = text; g.classList.remove("them", "on"); void g.offsetWidth; g.classList.add("on"); }

  // ── ball ──────────────────────────────────────────────────────────────────
  function kick(tx, ty, speed, arc) {
    ball.fx = ball.x; ball.fy = ball.y; ball.tx = tx; ball.ty = ty; ball.t = 0;
    ball.dur = Math.max(.25, hyp(tx - ball.x, ty - ball.y) / speed); ball.arc = arc;
  }

  // ── actions ───────────────────────────────────────────────────────────────
  function pass(m) {
    const h = G.holder; if (!h || m === h || G.mode !== "play") return;
    G.carry = null; if (!WIDE()) gameCloseCard(); G.passes++;
    const r = risk(h, m), L = hyp(m.x - h.x, m.y - h.y), arc = L > 26 ? L * .08 : L * .015;
    G.holder = null; G.mode = "pass";
    if (rnd() < r.p && r.who) { G.target = null; G.cut = r.who; kick(r.at.x, r.at.y, 34, arc * .5); say(`Read by the rival! That lane was ${Math.round(r.p * 100)}% risky.`); }
    else { G.target = m; G.cut = null; kick(m.x + (G.runner === m ? 2 : 0), m.y, 34, arc); say(`${tag(h)} finds ${tag(m)}.`); }
  }
  function receive(m) {
    G.mode = "play"; G.holder = m; G.target = null;
    const fresh = sign(m), xg = m.x > 80 ? xgOf(m, oppGK) : 0; present(m, fresh);
    if (fresh) { if (signed.size < 11) say(`${tag(m)} joins in: Match ${m.no} unlocked. ${11 - signed.size} teammates still to meet.`); }
    else if (xg >= .08) say(`${tag(m)} is in the glow: xG ${xg.toFixed(2)}, ${oneIn(xg)} go in from here. Tap the goal!`);
    else if (G.passes >= 4 && !G.dribbles) tip("dribble", "Tip: tap open grass to dribble. Nobody will tackle you.");
    else if (m.x > 70) tip("glow", "See the lime glow by their goal? That is where the Match 09 shot model rates chances highest. Get into it and shoot.");
    else say(`${tag(m)} on the ball. Lime lanes are safe, red ones get cut out.`);
  }
  function recover(at) {   // a cut-out pass: the ball pops loose and the nearest teammate picks it up
    let b = null, bd = 1e9; MINE.forEach(p => { if (p === myGK) return; const d = hyp(p.x - at.x, p.y - at.y); if (d < bd) { bd = d; b = p; } });
    G.cut = null; G.mode = "loose"; G.target = b; kick(clamp(at.x - 4, 5, 110), clamp(at.y + (rnd() - .5) * 6, 4, 76), 22, 1.2);
  }
  function shoot() {
    const h = G.holder; if (!h || G.mode !== "play") return;
    const d = hyp(120 - h.x, 40 - h.y);
    if (d > 40) { say(`${Math.round(d)} yards is too far. Get within 40 yards, ideally into the glow.`); return; }
    if (!WIDE()) gameCloseCard(); G.carry = null; G.shots++;
    const xg = xgOf(h, oppGK), win = clamp(.4 + xg * 2.2, .4, .95), r = rnd(), out = r < win ? "goal" : r < win + (1 - win) * .6 ? "saved" : "wide";
    const ky = oppGK.y, aim = out === "goal" ? (ky > 40 ? 36.9 + rnd() * 1.3 : 41.8 + rnd() * 1.3) : out === "saved" ? clamp(ky + (rnd() - .5) * 3, 36.6, 43.4) : (rnd() < .5 ? 34.5 - rnd() * 3 : 45.5 + rnd() * 3);
    G.shotInfo = { who: h, xg, out, aim }; G.mode = "shot"; G.holder = null;
    G.dive = { k: oppGK, ty: out === "goal" ? clamp(ky + (aim > ky ? -1 : 1) * 2.5, 35, 45) : out === "saved" ? aim : ky + (aim > ky ? 1.5 : -1.5), t: 0 };
    kick(out === "wide" ? 123 : 121.6, aim, 60, out === "wide" && rnd() < .5 ? 3 : .7);
    say(`${tag(h)} shoots!`);
  }
  function shotLands() {
    const S = G.shotInfo;
    if (S.out === "goal") {
      G.goals++; hud(); G.net.t = 1; G.shake = reduce ? 0 : 8; flash("GOAL!"); burst(119, S.aim, 80, ["#c8ff3a", "#ffffff", "#ffc53d"], 1.2);
      say(`GOAL! ${tag(S.who)} scores. In real matches, chances like that go in ${oneIn(S.xg)} (xG ${S.xg.toFixed(2)}).`);
      const s = S.who, fy = s.y < 40 ? 4 : 76, crew = [s, ...MINE.filter(p => p !== s && p !== myGK).sort((a, b) => hyp(a.x - s.x, a.y - s.y) - hyp(b.x - s.x, b.y - s.y)).slice(0, 3)];
      G.cele = { p: s, crew, fx: 112, fy };
      window.fjEvent && fjEvent("game-goal");
      dead(3, () => restart(kickTaker, "Back to the centre. Go again whenever you like."));
    } else if (S.out === "saved") {
      ball.x = oppGK.x - .8; ball.y = oppGK.y; burst(oppGK.x, oppGK.y, 12, ["#ffffff", "#9fb3a6"], .5);
      const near = MINE.filter(p => p !== myGK && p.x > 96).sort((a, b) => hyp(a.x - 112, a.y - 40) - hyp(b.x - 112, b.y - 40))[0];
      if (near && rnd() < .6) {   // a parry: the rebound drops to a teammate
        say(`Parried! The rebound drops to ${tag(near)}. Shoot again!`);
        G.mode = "loose"; G.target = near; kick(clamp(near.x + 1, 100, 114), clamp(near.y, 30, 50), 20, 1);
      } else {
        say(`Saved! Real chances like that go in ${oneIn(S.xg)}. Get closer to the goal, in the brightest glow, for an easier finish.`);
        dead(1.8, () => restart(MINE[2], "Their keeper clears, and #2 brings it down. Build again."));
      }
    } else {
      say(`Just wide! Real chances like that go in ${oneIn(S.xg)}. The closer you get, the better.`);
      dead(1.8, () => restart(MINE[2], "Goal kick to them, straight back to #2. Build again."));
    }
  }
  function dead(t, then) { G.mode = "dead"; G.deadT = t; G.after = then; G.holder = null; }
  function restart(who, line) {
    G.dive = null; G.cele = null; G.runner = null; G.cut = null; G.target = null; G.carry = null;
    if (who === kickTaker) { MINE.forEach(p => { p.x = p.bx - 6; p.y = p.by; }); OPP.forEach(o => { o.x = o.bx + 2; o.y = o.by; }); kickTaker.x = 56; kickTaker.y = 40; }
    G.mode = "play"; G.holder = who; ball.x = who.x + 1; ball.y = who.y; ball.t = 1; ball.h = 0; if (WIDE()) present(who, false);
    say(line || "Your ball. Tap a teammate to pass.");
  }

  // ── per-frame update ──────────────────────────────────────────────────────
  function update(dt) {
    G.t += dt; G.idle += dt; FJ.face = Math.PI / 2; FJ.spd = 0;
    shape(dt);
    if (ball.t < 1) {
      ball.t = Math.min(1, ball.t + dt / ball.dur);
      const e = G.mode === "shot" ? ball.t : 1 - Math.pow(1 - ball.t, 1.7);
      ball.x = ball.fx + (ball.tx - ball.fx) * e; ball.y = ball.fy + (ball.ty - ball.fy) * e; ball.h = Math.sin(Math.PI * ball.t) * ball.arc;
      ball.spin += dt * 18;
      if ((G.mode === "pass" || G.mode === "loose") && G.target) steer(G.target, ball.tx - 1, ball.ty, G.mode === "loose" ? 10 : 5, dt);
      if (G.mode === "pass" && G.cut) steer(G.cut, ball.tx, ball.ty, 12, dt);
      if (ball.t >= 1) {
        if (G.mode === "pass") { if (G.target) receive(G.target); else { const at = { x: ball.x, y: ball.y }; burst(at.x, at.y, 8, ["#ff6b6b", "#ffffff"], .4); recover(at); } }
        else if (G.mode === "loose") { const m = G.target; G.target = null; G.mode = "play"; G.holder = m; const fresh = sign(m); present(m, fresh); if (!fresh && !/rebound/i.test($("g-say").textContent)) say(`${tag(m)} wins it straight back. Try a lime lane.`); }
        else if (G.mode === "shot") shotLands();
      }
    }
    if (G.dive) { G.dive.t += dt; const k = G.dive.k, d = G.dive.ty - k.y; if (G.dive.t > .12) k.y += Math.sign(d) * Math.min(Math.abs(d), 22 * dt); }
    if (G.mode === "play" && G.holder) {
      const h = G.holder;
      if (G.carry) { steer(h, G.carry.x, G.carry.y, 12, dt); if (hyp(G.carry.x - h.x, G.carry.y - h.y) < .4) { G.carry = null; receive(h); } }
      else h.spd *= .85;
      const off = R() / sc * .9 + .3; ball.x = h.x + Math.cos(h.face) * off; ball.y = h.y + Math.sin(h.face) * off; ball.h = 0; ball.spin += h.spd * dt * .8;
      if (G.idle > 9 && G.passes < 2) say("Tap any teammate to pass. Each new teammate shows you one of the eleven studies.");
    }
    if (G.mode === "dead") { G.deadT -= dt; if (G.deadT <= 0) { const f = G.after; G.after = null; f && f(); } }
    // the xG glow fades in when you reach the attacking half
    const want = G.holder && G.holder.x > 58 && G.mode === "play" ? 1 : G.mode === "shot" || G.mode === "loose" ? G.heatA : 0;
    G.heatA += (want - G.heatA) * Math.min(1, dt * 3);
    G.heatT -= dt; if (G.heatT <= 0) { heat(); G.heatT = .2; }
    G.net.t = Math.max(0, G.net.t - dt * .7); G.shake = Math.max(0, G.shake - dt * 16);
    for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.g * dt; q.vx *= .97; if (q.star) q.vy *= .97; q.rot += q.vr * dt; q.life -= dt * (q.star ? 1.6 : .8); if (q.life <= 0) parts.splice(i, 1); }
    const [bsx, bsy] = P(ball.x, ball.y); ball.trail.push([bsx, bsy - ball.h * sc * .6]); if (ball.trail.length > 12) ball.trail.shift();
  }
  function heat() {   // xG for a shot from every 2-yard cell of the attacking third, with the keeper where he is now
    // built in screen orientation (no rotated drawImage, which some browsers skip)
    const cw = vert ? 21 : 16, ch = vert ? 16 : 21; if (hc.width !== cw || hc.height !== ch) { hc.width = cw; hc.height = ch; }
    const g = hc.getContext("2d"), img = g.createImageData(cw, ch), d = img.data;
    for (let i = 0; i < 16; i++) for (let j = 0; j < 21; j++) {
      const x = 89 + i * 2, y = 19 + j * 2, edge = i === 0 || j === 0 || j === 20 || x >= 117, xg = edge ? 0 : xgOf({ x, y }, oppGK), k = (vert ? (15 - i) * 21 + j : j * 16 + i) * 4;
      d[k] = 200; d[k + 1] = 255; d[k + 2] = 58; d[k + 3] = Math.round(clamp((xg - .03) * 1.5, 0, .5) * 255);
    }
    g.putImageData(img, 0, 0);
  }

  // ── drawing: the stadium and pitch, cached per resize ─────────────────────
  function buildPitch() {
    pc.width = W * DPR; pc.height = H * DPR; const g = pc.getContext("2d"); g.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.fillStyle = "#030604"; g.fillRect(0, 0, W, H);
    for (let k = 0; k < W * H / 70; k++) { g.fillStyle = `rgba(${["200,255,58", "255,255,255", "255,93,93", "120,170,255"][k % 4]},${(.04 + rnd() * .1).toFixed(2)})`; g.fillRect(rnd() * W, rnd() * H, 1.6, 1.6); }   // the crowd
    g.save(); pitchTf(g);
    g.fillStyle = "#0a2416"; g.fillRect(-9, -7, 138, 94);                      // run-off
    for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? "#17502f" : "#134728"; g.fillRect(i * 10, 0, 10, 80); }
    for (let j = 0; j < 8; j++) { g.fillStyle = j % 2 ? "rgba(255,255,255,.025)" : "rgba(0,0,0,.035)"; g.fillRect(0, j * 10, 120, 10); }
    for (let k = 0; k < 2600; k++) { g.fillStyle = rnd() < .5 ? "rgba(0,0,0,.09)" : "rgba(190,255,170,.05)"; g.fillRect(rnd() * 120, rnd() * 80, .35, .18); }
    // advertising boards along both touchlines
    [[-4.2, -2.6], [82.6, 84.2]].forEach(([a, b], s) => { g.fillStyle = "#07120b"; g.fillRect(-2, a, 124, b - a);
      for (let k = 0; k < 6; k++) { const x0 = -2 + k * 20.7; g.fillStyle = k % 2 ? "rgba(200,255,58,.85)" : "rgba(14,32,20,1)"; g.fillRect(x0 + .3, a + .25, 20.1, b - a - .5);
        g.save(); g.translate(x0 + 10.35, (a + b) / 2); if (s === 0 && !vert) g.rotate(0); g.scale(.1, .1); g.fillStyle = k % 2 ? "#061006" : "rgba(200,255,58,.9)"; g.font = "900 11px 'Big Shoulders Display', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText(["READING THE GAME", "FJ ANALYTICS", "ELEVEN STUDIES", "FJ ANALYTICS", "OPEN DATA", "FJ ANALYTICS"][k], 0, 1); g.restore(); } });
    // markings
    g.strokeStyle = "rgba(245,255,240,.82)"; g.lineWidth = .3; g.lineJoin = "round";
    const L = pts => { g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
    g.strokeRect(0, 0, 120, 80); L([[60, 0], [60, 80]]); g.beginPath(); g.arc(60, 40, 10, 0, 7); g.stroke();
    [[0, 1], [120, -1]].forEach(([gx, s]) => { g.strokeRect(s > 0 ? 0 : 102, 18, 18, 44); g.strokeRect(s > 0 ? 0 : 114, 30, 6, 20);
      g.beginPath(); g.arc(gx + s * 12, 40, 10, s > 0 ? -.927 : Math.PI - .927, s > 0 ? .927 : Math.PI + .927); g.stroke();
      g.fillStyle = "rgba(245,255,240,.85)"; g.beginPath(); g.arc(gx + s * 12, 40, .35, 0, 7); g.fill(); });
    g.beginPath(); g.arc(60, 40, .4, 0, 7); g.fill();
    [[0, 0, 0], [0, 80, -Math.PI / 2], [120, 0, Math.PI / 2], [120, 80, Math.PI]].forEach(([x, y, a]) => { g.beginPath(); g.arc(x, y, 1, a, a + Math.PI / 2); g.stroke();
      g.fillStyle = "#ffc53d"; g.fillRect(x - .25, y - .25, .5, .5); });   // corner flags
    g.restore();
    // floodlights and vignette
    g.globalCompositeOperation = "lighter";
    [[-5, -6], [125, -6], [-5, 86], [125, 86]].forEach(([x, y]) => { const [sx, sy] = P(x, y), rr = 70 * sc, gr = g.createRadialGradient(sx, sy, 0, sx, sy, rr);
      gr.addColorStop(0, "rgba(255,252,225,.10)"); gr.addColorStop(1, "rgba(255,252,225,0)"); g.fillStyle = gr; g.fillRect(0, 0, W, H); });
    g.globalCompositeOperation = "source-over";
    const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .75);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.55)"); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  }
  function drawGoals() {
    cx.save(); pitchTf(cx);
    [[120, 1], [0, -1]].forEach(([gx, s]) => {
      const bul = s > 0 ? Math.sin(G.net.t * 16) * G.net.t * 1.3 : 0;
      cx.fillStyle = "rgba(255,255,255,.07)"; cx.fillRect(Math.min(gx, gx + s * 2.4), 36, 2.4, 8);
      cx.strokeStyle = "rgba(255,255,255,.3)"; cx.lineWidth = .08;
      for (let k = 0; k <= 16; k++) { const yy = 36 + k / 2; cx.beginPath(); cx.moveTo(gx, yy); cx.lineTo(gx + s * (2.4 + bul * Math.sin(k / 16 * Math.PI)), yy); cx.stroke(); }
      for (let k = 1; k <= 5; k++) { cx.beginPath(); cx.moveTo(gx + s * k * .45, 36); cx.lineTo(gx + s * (k * .45 + bul * .5), 40); cx.lineTo(gx + s * k * .45, 44); cx.stroke(); }
      cx.fillStyle = "rgba(0,0,0,.35)"; cx.fillRect(gx + (s > 0 ? .1 : -.6), 36.2, .5, 8);   // crossbar shadow
      cx.fillStyle = "#fff"; cx.fillRect(gx - .2, 35.6, .4, 8.8); cx.fillRect(gx - .2, 35.6, s * 2.6, .4); cx.fillRect(gx - .2, 44, s * 2.6, .4);
    });
    cx.restore();
  }

  // ── drawing: players ──────────────────────────────────────────────────────
  const R = () => Math.max(9.5, 2.7 * sc);
  const U = () => R() * .9;                                   // figure unit: a player stands about 3 units tall
  function ell(x, y, rx, ry, rot) { cx.beginPath(); cx.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot || 0, 0, 7); }
  function limb(x1, y1, x2, y2, w, col) { cx.strokeStyle = col; cx.lineWidth = w; cx.lineCap = "round"; cx.beginPath(); cx.moveTo(x1, y1); cx.lineTo(x2, y2); cx.stroke(); }
  function drawPlayer(p, kit, num) {
    const [sx, sy] = P(p.x, p.y), u = U(), diving = G.dive && G.dive.k === p && G.dive.t > .12 && G.dive.t < 1.8;
    const run = clamp(p.spd / 8, 0, 1), s = reduce ? 0 : Math.sin(p.ph * 2) * run, dir = Math.cos(scrAng(p.face)) >= 0 ? 1 : -1;
    const bob = reduce ? 0 : Math.abs(s) * u * .08;
    cx.fillStyle = "rgba(0,0,0,.35)"; ell(sx + u * .15, sy, u * (diving ? 1.5 : .75), u * .26, 0); cx.fill();
    cx.save(); cx.translate(sx, sy);
    if (diving) { const side = (vert ? (G.dive.ty > p.y ? -1 : 1) : (G.dive.ty > p.y ? 1 : -1)); cx.translate(0, -u * .9); cx.rotate(side * 1.35); cx.translate(0, u * .9); }
    cx.translate(0, -bob);
    // legs, socks and boots
    [[-1, s], [1, -s]].forEach(([side, ph]) => { const fx = side * u * .2 + ph * u * .38 * dir, fy = -Math.max(0, ph) * u * .22;
      limb(side * u * .17, -u * 1.0, fx, fy - u * .1, u * .26, kit.sock); cx.fillStyle = "#0d1210"; ell(fx + dir * u * .08, fy - u * .04, u * .2, u * .11, 0); cx.fill(); });
    // shorts
    cx.fillStyle = kit.shorts; cx.beginPath(); cx.roundRect ? cx.roundRect(-u * .4, -u * 1.3, u * .8, u * .42, u * .1) : cx.rect(-u * .4, -u * 1.3, u * .8, u * .42); cx.fill();
    // arms swing against the legs
    [[-1, -s], [1, s]].forEach(([side, ph]) => { const hx = side * u * .58 + ph * u * .3 * dir, hy = -u * 1.42;
      limb(side * u * .44, -u * 2.05, hx, hy, u * .22, kit.sleeve); cx.fillStyle = p.skin; ell(hx, hy + u * .04, u * .11, u * .11, 0); cx.fill(); });
    // shirt with the number on it
    const gr = cx.createLinearGradient(-u * .5, -u * 2.2, u * .5, -u * 1.2); gr.addColorStop(0, kit.hi); gr.addColorStop(1, kit.shirt);
    cx.fillStyle = gr; cx.beginPath(); cx.roundRect ? cx.roundRect(-u * .5, -u * 2.2, u, u * .98, [u * .3, u * .3, u * .14, u * .14]) : cx.rect(-u * .5, -u * 2.2, u, u * .98); cx.fill();
    cx.strokeStyle = kit.trim; cx.lineWidth = Math.max(1, u * .07); cx.stroke();
    if (num) { cx.fillStyle = kit.num; cx.font = `800 ${Math.max(8, Math.round(u * .62))}px "Big Shoulders Display", sans-serif`; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(num, 0, -u * 1.66); }
    // head and hair
    cx.fillStyle = p.skin; ell(0, -u * 2.55, u * .34, u * .36, 0); cx.fill();
    cx.fillStyle = p.hair; cx.beginPath(); cx.ellipse(-dir * u * .04, -u * 2.66, u * .35, u * .27, 0, Math.PI, Math.PI * 2); cx.fill();
    cx.beginPath(); cx.arc(-dir * u * .18, -u * 2.58, u * .2, 0, 7); cx.fill();
    cx.restore();
    return [sx, sy, u];
  }
  function label(p, text, col) {
    const [sx, sy] = P(p.x, p.y), r = R();
    cx.font = `800 ${Math.max(11, Math.round(sc * 1.6))}px "Big Shoulders Display", sans-serif`; cx.textAlign = "center"; cx.textBaseline = "alphabetic";
    cx.lineWidth = 3.5; cx.strokeStyle = "rgba(0,0,0,.8)"; cx.strokeText(text.toUpperCase(), sx, sy + r * .5 + 13); cx.fillStyle = col || "#f2f6f1"; cx.fillText(text.toUpperCase(), sx, sy + r * .5 + 13);
  }
  function bubble(x, y, text, bg, fg) {
    cx.font = `700 ${Math.max(11, Math.round(sc * 1.4))}px "JetBrains Mono", monospace`; const w = cx.measureText(text).width + 20, h = Math.max(24, sc * 2.8);
    const bx = clamp(x - w / 2, 4, W - w - 4);
    cx.shadowColor = "rgba(0,0,0,.5)"; cx.shadowBlur = 10; cx.fillStyle = bg || "#c8ff3a"; cx.beginPath(); cx.roundRect ? cx.roundRect(bx, y - h / 2, w, h, h / 2) : cx.rect(bx, y - h / 2, w, h); cx.fill(); cx.shadowBlur = 0;
    cx.fillStyle = fg || "#061006"; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(text, bx + w / 2, y + 1);
    return { x: bx, y: y - h / 2, w, h };
  }
  const KIT = {   // met teammates wear lime; teammates you have not met yet wear dark green with a lime number
    met: { shirt: "#a8dc1e", hi: "#e9ff9a", trim: "rgba(10,30,10,.5)", sleeve: "#93c816", shorts: "#0e1b12", sock: "#c8ff3a", num: "#0a1a0c" },
    new: { shirt: "#1b3626", hi: "#36624a", trim: "#c8ff3a", sleeve: "#183222", shorts: "#0e1b12", sock: "#24402f", num: "#c8ff3a" },
    gk: { shirt: "#f29a10", hi: "#ffd685", trim: "rgba(40,20,0,.5)", sleeve: "#d98a0c", shorts: "#1a1408", sock: "#f29a10", num: "#1a1005" },
    gkNew: { shirt: "#3a2a0c", hi: "#6b5021", trim: "#ffb020", sleeve: "#30230a", shorts: "#1a1408", sock: "#3a2a0c", num: "#ffb020" },
    opp: { shirt: "#cf3a31", hi: "#ff8478", trim: "rgba(255,255,255,.45)", sleeve: "#b42f27", shorts: "#f2f2f2", sock: "#cf3a31", num: "#fff" },
    fj: { shirt: "#0e1712", hi: "#33473b", trim: "#c8ff3a", sleeve: "#0e1712", shorts: "#0e1712", sock: "#0e1712", num: "#c8ff3a" },
    oppGk: { shirt: "#2384de", hi: "#86c8ff", trim: "rgba(255,255,255,.5)", sleeve: "#1d72c2", shorts: "#0f2a45", sock: "#2384de", num: "#fff" }
  };

  // ── drawing: one frame ────────────────────────────────────────────────────
  let shootBtn = null;
  function draw(now) {
    const t = now / 1000;
    cx.save();
    if (G.shake > 0) cx.translate((rnd() - .5) * G.shake, (rnd() - .5) * G.shake);
    cx.drawImage(pc, 0, 0, W, H);
    // the xG glow
    if (G.heatA > .02) { const [a, b] = P(88, 18), [c, d] = P(120, 60); cx.save(); cx.globalAlpha = G.heatA * (reduce ? 1 : .85 + Math.sin(t * 2.2) * .15); cx.imageSmoothingEnabled = true;
      cx.drawImage(hc, Math.min(a, c), Math.min(b, d), Math.abs(c - a), Math.abs(d - b)); cx.restore(); }
    drawGoals();
    // passing lanes, coloured by risk
    const h = G.holder, choosing = G.mode === "play" && h;
    let pick = null;
    if (choosing) {
      MINE.forEach(m => {
        if (m === h) return; const r = risk(h, m); m._risk = r.p;
        const hot = G.hover === m, [a, b] = P(h.x, h.y), [c, d] = P(m.x, m.y), mx = (a + c) / 2 - (d - b) * .08, my = (b + d) / 2 + (c - a) * .08;
        cx.strokeStyle = `rgba(${riskCol(r.p)},${hot ? .95 : .3})`; cx.lineWidth = hot ? 3 : 1.4; cx.setLineDash(hot ? [10, 6] : [3, 7]); cx.lineDashOffset = reduce ? 0 : -t * 26;
        cx.beginPath(); cx.moveTo(a, b); cx.quadraticCurveTo(mx, my, c, d); cx.stroke(); cx.setLineDash([]);
        if (!signed.has(m.no) && (!pick || r.p < pick._risk)) pick = m;
      });
      if (!pick) MINE.forEach(m => { if (m !== h && m.x > h.x && (!pick || m._risk < pick._risk)) pick = m; });
    }
    // ground rings under the ball carrier and the pass target
    if (h && G.mode === "play") { const [sx, sy] = P(h.x, h.y), u = U(); cx.strokeStyle = "rgba(200,255,58,.95)"; cx.lineWidth = 2.5; ell(sx, sy, u * 1.15 + (reduce ? 0 : Math.sin(t * 5) * 1.5), u * .42, 0); cx.stroke(); }
    if (G.carry && G.mode === "play") { const [a, b] = P(G.carry.x, G.carry.y); cx.strokeStyle = "rgba(255,255,255,.7)"; cx.lineWidth = 1.5; cx.setLineDash([3, 4]); ell(a, b, 9, 5, 0); cx.stroke(); cx.setLineDash([]); }
    // players, back to front
    const all = [...MINE, ...OPP, FJ].sort((a, b) => P(a.x, a.y)[1] - P(b.x, b.y)[1]);
    all.forEach(p => {
      if (p.fj) drawPlayer(p, KIT.fj, "FJ");
      else if (p.mine) { const sg = signed.has(p.no), gk = p === myGK; drawPlayer(p, gk ? (sg ? KIT.gk : KIT.gkNew) : (sg ? KIT.met : KIT.new), String(+p.no)); }
      else drawPlayer(p, p.gk ? KIT.oppGk : KIT.opp, "");
    });
    if (h && G.mode === "play") label(h, name(h), "#c8ff3a");
    { const [sx, sy] = P(FJ.x, FJ.y); bubble(sx, sy - U() * 3.1 - 8 + (reduce ? 0 : Math.sin(t * 3) * 2), G.hover === FJ ? "MY PLAYER CARD" : "FJ · TAP ME", "#0b1a11", "#c8ff3a"); }
    if (G.hover && G.hover !== h && G.hover.mine) { const m = G.hover; label(m, name(m)); if (choosing && m._risk != null) { const [sx, sy] = P(m.x, m.y); bubble(sx, sy - U() * 3.3 - 14, `PASS RISK ${Math.round(m._risk * 100)}%`, `rgb(${riskCol(m._risk)})`); } }
    // ball: trail, shadow, spinning ball lifted by its height
    { const [gx, gy] = P(ball.x, ball.y), lift = ball.h * sc * .6, rb = Math.max(3.8, .78 * sc) * (1 + ball.h * .05);
      if (ball.t < 1 && ball.trail.length > 2 && !reduce) { cx.lineCap = "round"; for (let k = 1; k < ball.trail.length; k++) { cx.strokeStyle = `rgba(255,255,255,${k / ball.trail.length * .35})`; cx.lineWidth = rb * k / ball.trail.length * 1.4; cx.beginPath(); cx.moveTo(...ball.trail[k - 1]); cx.lineTo(...ball.trail[k]); cx.stroke(); } }
      cx.fillStyle = "rgba(0,0,0,.4)"; ell(gx + 1.5 + lift * .3, gy + 1.5, rb * (1 - Math.min(.5, ball.h * .04)), rb * .55, 0); cx.fill();
      const by = gy - lift, bg = cx.createRadialGradient(gx - rb * .35, by - rb * .35, rb * .1, gx, by, rb);
      bg.addColorStop(0, "#ffffff"); bg.addColorStop(1, "#c9d2cc"); cx.fillStyle = bg; cx.beginPath(); cx.arc(gx, by, rb, 0, 7); cx.fill(); cx.strokeStyle = "#0a120d"; cx.lineWidth = 1; cx.stroke();
      cx.fillStyle = "#1b241e"; for (let k = 0; k < 3; k++) { const a = ball.spin + k * 2.1, d = rb * .5 * Math.abs(Math.cos(ball.spin * .5 + k)); cx.beginPath(); cx.arc(gx + Math.cos(a) * d, by + Math.sin(a) * d, rb * .26, 0, 7); cx.fill(); } }
    // coaching bubbles
    shootBtn = null;
    const xgNow = h && G.mode === "play" && hyp(120 - h.x, 40 - h.y) <= 40 ? xgOf(h, oppGK) : 0;
    if (xgNow >= .02 && h.x > 78) {
      const [sx, sy] = P(h.x, h.y), good = xgNow >= .06;
      shootBtn = bubble(sx, (vert ? sy + R() * .5 + 40 : sy - U() * 3.3 - 16) + (reduce ? 0 : Math.sin(t * 5) * 2), `⚽ SHOOT · xG ${xgNow.toFixed(2)}`, good ? "#c8ff3a" : "#ffc53d");
      const [gx, gy] = P(121, 40), rr = Math.max(14, 3.4 * sc) + (reduce ? 0 : Math.sin(t * 6) * 3);
      cx.strokeStyle = good ? "#c8ff3a" : "rgba(255,197,61,.8)"; cx.lineWidth = 3; cx.beginPath(); cx.arc(gx, gy, rr, 0, 7); cx.stroke();
    } else if (choosing && pick && (G.passes < 3 || G.idle > 6)) { const [sx, sy] = P(pick.x, pick.y); bubble(sx, sy - U() * 3.3 - 16 + (reduce ? 0 : Math.sin(t * 5) * 3), "👆 TAP TO PASS"); }
    // particles: confetti and sparkles
    parts.forEach(q => { cx.globalAlpha = Math.max(0, Math.min(1, q.life)); cx.fillStyle = q.col;
      if (q.star) { cx.beginPath(); cx.arc(q.x, q.y, q.s * q.life, 0, 7); cx.fill(); }
      else { cx.save(); cx.translate(q.x, q.y); cx.rotate(q.rot); cx.fillRect(-q.s / 2, -q.s * .8, q.s, q.s * 1.6); cx.restore(); } });
    cx.globalAlpha = 1;
    cx.restore();
  }

  // ── input ─────────────────────────────────────────────────────────────────
  function pickMine(sx, sy) { const u = U(); let b = null, bd = Math.max(24, u * 1.9);
    [...MINE, FJ].forEach(m => { const [px, py] = P(m.x, m.y), d = hyp(px - sx, py - u * 1.3 - sy); if (d < bd) { bd = d; b = m; } }); return b; }
  cv.addEventListener("pointerdown", e => {
    const r = cv.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top, [x, y] = inv(sx, sy);
    const m0 = pickMine(sx, sy); if (m0 === FJ) { window.FJCard && window.FJCard.open(); return; }
    if (G.mode !== "play") return;
    if (shootBtn && sx >= shootBtn.x && sx <= shootBtn.x + shootBtn.w && sy >= shootBtn.y - 6 && sy <= shootBtn.y + shootBtn.h + 6) return shoot();
    const m = pickMine(sx, sy);
    if (m && m !== G.holder) return pass(m);
    if (x > 108 && Math.abs(y - 40) < 14) return shoot();
    const h = G.holder; if (!h || m === h || x < -2 || x > 122 || y < -2 || y > 82) return;
    G.carry = { x: clamp(x, h.x - 12, Math.min(h.x + 30, 116)), y: clamp(y, Math.max(2, h.y - 24), Math.min(78, h.y + 24)) };
    if (!G.dribbles++) say(`${tag(h)} carries it forward. Nobody will tackle you, so take your time.`);
  });
  cv.addEventListener("pointermove", e => {
    const r = cv.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top, [x, y] = inv(sx, sy);
    G.hover = pickMine(sx, sy);
    cv.style.cursor = G.hover || (x > 108 && Math.abs(y - 40) < 14) ? "pointer" : "crosshair";
  });
  cv.addEventListener("pointerleave", () => { G.hover = null; });
  addEventListener("keydown", e => {
    if (e.code !== "Space" || !G.running || G.mode !== "play") return;
    const t = e.target; if (t && /INPUT|TEXTAREA|BUTTON|A/.test(t.tagName)) return;
    e.preventDefault(); shoot();
  });
  document.querySelectorAll("[data-no]").forEach(b => b.addEventListener("click", () => openCard(b.dataset.no, false)));

  // ── loop ──────────────────────────────────────────────────────────────────
  new IntersectionObserver(es => { G.running = es[0].isIntersecting; last = performance.now(); }).observe(sec);
  document.addEventListener("visibilitychange", () => { last = performance.now(); });
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (G.running && !document.hidden) { update(dt); draw(now); }
    requestAnimationFrame(frame);
  }
  addEventListener("resize", resize); resize(); if (document.fonts) document.fonts.ready.then(resize);
  hud(); heat(); restart(kickTaker, "I'm FJ, the manager on the touchline. Tap a teammate to pass, tap the grass to dribble. No clock, no tackles. Tap me for my player card.");
  window.__fjGame = { G, MINE, OPP, pass, shoot, ball, xgOf, P, step: dt => { update(dt); draw(performance.now()); } };   // used by the automated test only
  requestAnimationFrame(frame);
})();
