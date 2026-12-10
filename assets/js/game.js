/* Opening game: FJ XI v Rivals, eleven a side.
   Your eleven players are the eleven studies, in a 4-3-3. Tap a teammate to pass (each line shows how likely
   the pass is to be cut out), tap the goal to shoot, and when the rivals break, tap a defender to close them down.
   The first touch by each player signs him and unlocks that match. Every shot, yours and theirs, is priced by
   the real shot model from Match 09 (21,545 StatsBomb shots), including where the keeper stands.
   Pitch units are StatsBomb yards: x 0..120 (you attack to the right), y 0..80. */
(function () {
  const { P: PRJ, S: SD, STATUS } = window.Season;
  const $ = id => document.getElementById(id);
  const sec = $("matchday"), cv = $("pitch");
  if (!sec || !cv) return;
  const cx = cv.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const C = SD.p9 && SD.p9.game && SD.p9.game.coef;
  const byNo = Object.fromEntries(PRJ.map(p => [p.no, p]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = Math.random, hyp = Math.hypot;
  const KEY = "fj-xi-signed";
  const signed = new Set((() => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } })());
  const saveSigned = () => { try { localStorage.setItem(KEY, JSON.stringify([...signed])); } catch (e) {} };

  // ── the two teams ──────────────────────────────────────────────────────────
  const mk = (x, y, extra) => Object.assign({ bx: x, by: y, x, y, ph: rnd() * 6, face: 0, spd: 0 }, extra);
  const MINE = [["09", 6, 40], ["06", 30, 13], ["02", 25, 31], ["07", 25, 49], ["08", 30, 67], ["03", 52, 22], ["11", 46, 40], ["05", 52, 58],
    ["04", 80, 12], ["01", 86, 40], ["10", 80, 68]].map(([no, x, y]) => mk(x, y, { no, mine: true }));
  const OPP = [[116, 40], [100, 13], [102, 31], [102, 49], [100, 67], [84, 13], [86, 31], [86, 49], [84, 67], [66, 32], [66, 48]]
    .map(([x, y], i) => mk(x, y, { mine: false, gk: i === 0, face: Math.PI }));
  const myGK = MINE[0], oppGK = OPP[0], kickTaker = MINE[6];
  const name = p => byNo[p.no] ? byNo[p.no].short.replace(" · Leeds", "") : "";
  const tag = p => `#${+p.no} ${name(p)}`;

  // ── state ─────────────────────────────────────────────────────────────────
  const G = { mode: "ko", holder: kickTaker, target: null, carrier: null, presser: null, boost: null, boostT: 0, pressure: 0, grace: 0,
    my: 0, them: 0, clock: 0, ht: false, shots: [], against: [], passes: 0, passOK: 0, lost: 0, won: 0, deadT: 0, after: null,
    hover: null, carry: null, dribbles: 0, shake: 0, net: { side: 0, t: 0 }, atkT: 0, dive: null, shotInfo: null, running: true, flashT: 0 };
  const ball = { x: 48, y: 40, h: 0, fx: 0, fy: 0, tx: 0, ty: 0, t: 1, dur: 0, arc: 0, spin: 0, trail: [] };
  const parts = [];
  let W = 0, H = 0, DPR = 1, sc = 6, ox = 0, oy = 0, vert = false, last = performance.now();

  // ── layout ────────────────────────────────────────────────────────────────
  function resize() {
    { const tb = sec.querySelector(".g-title"), w0 = sec.clientWidth, v0 = innerHeight > w0 * 1.05, wide0 = !v0 && w0 >= 1100;
      sec.style.minHeight = "";
      const tEnd0 = tb ? tb.getBoundingClientRect().bottom - sec.getBoundingClientRect().top : 0;
      const need = wide0 ? tEnd0 + 140 : tEnd0 + 14 + (v0 ? 330 : 260) + (v0 ? 100 : 94);
      if (need > sec.clientHeight) sec.style.minHeight = Math.ceil(need) + "px"; }
    const r = sec.getBoundingClientRect();
    DPR = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; vert = H > W * 1.05;
    cv.width = W * DPR; cv.height = H * DPR; cx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const wide = !vert && W >= 1100, mid = !vert && !wide;
    const tb = sec.querySelector(".g-title"), tEnd = tb ? tb.getBoundingClientRect().bottom - r.top + 14 : 250;
    const top = vert || mid ? Math.max(vert ? 190 : 170, tEnd) : 118, bottom = vert ? 100 : mid ? 94 : 76;
    if (vert) { sc = Math.min((W - 20) / 80, (H - top - bottom) / 127); ox = (W - 80 * sc) / 2; oy = top + ((H - top - bottom) - 127 * sc) / 2; }
    else {
      const left = wide ? Math.min(480, W * .32) : 0, avail = W - left - 36;
      sc = Math.min(avail / 127, (H - top - bottom) / 80); ox = left + 18 + (avail - 127 * sc) / 2; oy = top + ((H - top - bottom) - 80 * sc) / 2;
    }
  }
  const P = (x, y) => vert ? [ox + y * sc, oy + (123.5 - x) * sc] : [ox + (x + 3.5) * sc, oy + y * sc];
  const inv = (sx, sy) => vert ? [123.5 - (sy - oy) / sc, (sx - ox) / sc] : [(sx - ox) / sc - 3.5, (sy - oy) / sc];
  const scrAng = a => vert ? Math.atan2(-Math.cos(a), Math.sin(a)) : a;   // pitch heading to screen heading

  // ── the real shot model (Match 09) ────────────────────────────────────────
  // s = shooter, k = keeper, both in the frame of a team attacking the goal at x = 120.
  function xgOf(s, k, press) {
    const GX = 120, P1 = 36, P2 = 44, dx = GX - s.x, dy = 40 - s.y, dist = Math.max(1.5, hyp(dx, dy));
    const a1 = Math.atan2(P1 - s.y, dx), a2 = Math.atan2(P2 - s.y, dx), angle = Math.abs(a2 - a1);
    if (!C) return clamp(1 / (1 + Math.exp(-(-1 + 2.4 * angle - .09 * dist))), .01, .9);
    const kd = Math.max(.5, hyp(k.x - s.x, k.y - s.y)), kang = Math.atan2(k.y - s.y, k.x - s.x), half = Math.atan2(1, kd);
    const lo = Math.min(a1, a2), hi = Math.max(a1, a2);
    const covered = Math.min(1, Math.max(0, Math.min(hi, kang + half) - Math.max(lo, kang - half)) / Math.max(angle, 1e-3));
    const f = { log_dist: Math.log(dist), angle, head: 0, setpiece: 0, volley: 0, first_time: 0, under_pressure: press ? 1 : 0,
      off_line: clamp(GX - k.x, 0, 18), off_centre: Math.abs(dx * (s.y - k.y) - (s.x - k.x) * dy) / dist, covered };
    const z = C.const + Object.keys(f).reduce((a, key) => a + (C[key] || 0) * f[key], 0);
    return clamp(1 / (1 + Math.exp(-z)), .01, .95);
  }
  const mirror = p => ({ x: 120 - p.x, y: 80 - p.y });

  // ── passing risk: how likely a defender cuts the ball out ─────────────────
  function risk(a, b) {
    const L = Math.max(1, hyp(b.x - a.x, b.y - a.y)); let keep = 1, best = 0, who = null, at = null;
    OPP.forEach(o => {
      if (o.gk && b.x < 104) return;
      const t = clamp(((o.x - a.x) * (b.x - a.x) + (o.y - a.y) * (b.y - a.y)) / (L * L), 0, 1);
      const px = a.x + t * (b.x - a.x), py = a.y + t * (b.y - a.y), d = hyp(o.x - px, o.y - py);
      const reach = 1.2 + t * L / 40 * 4.5;   // the longer the ball travels, the further a defender can get across
      if (d < reach && t > .05) { const c = (1 - d / reach) * .62; keep *= 1 - c; if (c > best) { best = c; who = o; at = { x: px, y: py }; } }
    });
    return { p: clamp(1 - keep + Math.max(0, L - 35) * .004, .02, .92), who, at };
  }
  const riskCol = p => p < .2 ? "200,255,58" : p < .45 ? "255,197,61" : "255,93,93";

  // ── movement ──────────────────────────────────────────────────────────────
  function steer(p, tx, ty, spd, dt) {
    const dx = tx - p.x, dy = ty - p.y, d = hyp(dx, dy);
    if (d < .05) { p.spd *= .8; return; }
    const step = Math.min(d, Math.min(spd, 1.5 + d * 2.4) * dt);
    p.x += dx / d * step; p.y += dy / d * step; p.spd = step / dt; p.ph += step * .55;
    if (step > .01) p.face = Math.atan2(dy, dx);
  }
  const nearest = (list, pt, skip) => { let b = null, bd = 1e9; list.forEach(o => { if (o === skip || o.gk) return; const d = hyp(o.x - pt.x, o.y - pt.y); if (d < bd) { bd = d; b = o; } }); return [b, bd]; };

  function shape(dt) {
    const bx = ball.x, by = ball.y, defending = G.mode === "opp", t = G.clock;
    const shift = clamp((bx - 52) * .45, -16, 22) + (defending ? -8 : 0);
    const line = Math.min(...OPP.slice(1, 5).map(o => o.x)) - 1;   // stay onside
    MINE.forEach((p, i) => {
      if ((p === G.holder && !defending && G.mode !== "dead") || p === G.target || p === G.boost) return;
      if (defending && G.chasers && G.chasers.includes(p)) return;
      let tx, ty;
      if (p === myGK) { tx = clamp(4 + Math.max(0, bx - 30) * .05, 3, 9); ty = clamp(40 + (by - 40) * .14, 36.5, 43.5); }
      else { tx = clamp(p.bx + shift + Math.sin(t * .7 + i) * 1.2, 4, defending ? 112 : line); ty = clamp(p.by + (by - 40) * .2 + Math.cos(t * .6 + i * 2) * 1.2, 3, 77); }
      steer(p, tx, ty, G.mode === "dead" ? 9 : 12, dt);
    });
    const oshift = clamp((bx - 70) * .32, -12, 10) + (defending ? -24 : 0);
    OPP.forEach((o, i) => {
      if (o === G.carrier || o === G.presser || (G.dive && o === oppGK)) return;
      let tx, ty;
      if (o.gk) { tx = 118.4 - clamp((bx - 80) * .04, 0, 2); ty = clamp(40 + (by - 40) * .14, 36.6, 43.4); }
      else { tx = clamp(o.bx + oshift + Math.sin(t * .8 + i * 1.3) * 1, 8, 117); ty = clamp(o.by + (by - 40) * .32, 3, 77); }
      steer(o, tx, ty, G.mode === "dead" ? 9 : 11, dt);
    });
  }

  // ── commentary, HUD, cards ────────────────────────────────────────────────
  const minute = () => Math.min(90, Math.floor(G.clock / 1.25));
  function say(t) { $("g-min").textContent = G.mode === "ko" && !G.clock ? "KO" : minute() + "'"; $("g-say").textContent = t; }
  function hud() { $("g-score").textContent = G.my; $("g-opp").textContent = G.them; $("g-unl").textContent = signed.size + "/11"; }
  let cardT = null;
  function openCard(no, fresh) {
    const p = byNo[no]; if (!p) return; const s = STATUS[p.id] || ["", ""];
    $("gc-k").textContent = `MATCH ${p.no} · ${fresh ? "SIGNED " + signed.size + "/11" : "IN YOUR XI"}`; $("gc-h").textContent = p.title; $("gc-p").textContent = p.q || p.sub;
    const st = $("gc-s"); st.textContent = s[1]; st.className = "pill " + s[0];
    $("gc-a").href = "matches/" + p.slug; $("g-card").classList.add("show");
    clearTimeout(cardT); if (fresh) cardT = setTimeout(() => { if (!$("g-card").matches(":hover")) gameCloseCard(); }, 3800);
  }
  window.gameCloseCard = () => $("g-card").classList.remove("show");
  function sign(p) {
    if (!p.mine || signed.has(p.no)) return false;
    signed.add(p.no); saveSigned(); hud(); openCard(p.no, true);
    window.fjEvent && fjEvent("game-sign-" + p.no);
    return true;
  }
  function burst(x, y, n, cols, power) {
    if (reduce) return; const [sx, sy] = P(x, y);
    for (let k = 0; k < n; k++) { const a = rnd() * 6.28, v = (power || 1) * (40 + rnd() * 160);
      parts.push({ x: sx, y: sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 1, col: cols[k % cols.length], s: 2 + rnd() * 3 }); }
  }
  function flash(text, col) { const g = $("g-goal"); g.textContent = text; g.style.color = col || ""; g.classList.toggle("them", !!col); g.classList.remove("on"); void g.offsetWidth; g.classList.add("on"); }

  // ── ball ──────────────────────────────────────────────────────────────────
  function kick(tx, ty, speed, arc) {
    ball.fx = ball.x; ball.fy = ball.y; ball.tx = tx; ball.ty = ty; ball.t = 0;
    ball.dur = Math.max(.22, hyp(tx - ball.x, ty - ball.y) / speed); ball.arc = arc;
  }

  // ── actions ───────────────────────────────────────────────────────────────
  function pass(m) {
    const h = G.holder; if (!h || m === h) return; G.carry = null;
    if (G.mode === "ko") { G.mode = "play"; say(`Kick-off! ${tag(h)} gets us going.`); }
    gameCloseCard(); G.passes++;
    const r = risk(h, m), L = hyp(m.x - h.x, m.y - h.y), arc = L > 28 ? L * .07 : L * .012;
    G.holder = null; G.pressure = 0;
    if (rnd() < r.p && r.who) {
      G.mode = "pass"; G.target = null; G.cut = r.who; kick(r.at.x, r.at.y, 40, arc * .5);
      say(`Read it! The pass towards ${tag(m)} is cut out.`);
    } else { G.mode = "pass"; G.target = m; G.cut = null; kick(m.x - 1, m.y, 40, arc); say(r.p > .45 ? `Risky ball towards ${tag(m)}...` : `${tag(h)} finds ${tag(m)}.`); }
  }
  function receive(m) {
    G.mode = "play"; G.holder = m; G.target = null; G.passOK++; G.grace = .55; G.pressure = 0;
    const fresh = sign(m), inRange = m.x > 84 && xgOf(m, oppGK, false) >= .04;
    if (!fresh) say(inRange ? `${tag(m)} is in range. Tap the goal to shoot!` : `${tag(m)} on the ball. Keep it moving.`);
    else say(`${tag(m)} signed: Match ${m.no} unlocked.${inRange ? " In range now: tap the goal!" : ""}`);
  }
  function shoot() {
    const h = G.holder; if (!h || G.mode !== "play") return;
    const d = hyp(120 - h.x, 40 - h.y);
    if (d > 38) { say(`Too far out (${Math.round(d)} yards). Work it past the halfway line of their half first.`); return; }
    gameCloseCard();
    const press = G.presser && hyp(G.presser.x - h.x, G.presser.y - h.y) < 3.2;
    const xg = xgOf(h, oppGK, press), r = rnd(), out = r < xg ? "goal" : r < xg + (1 - xg) * .55 ? "saved" : "wide";
    const ky = oppGK.y, aim = out === "goal" ? (ky > 40 ? 37 + rnd() * 1.2 : 41.8 + rnd() * 1.2) : out === "saved" ? clamp(ky + (rnd() - .5) * 3, 36.6, 43.4) : (rnd() < .5 ? 34 - rnd() * 3 : 46 + rnd() * 3);
    G.shotInfo = { who: h, xg, out, dist: d, aim, from: { x: h.x, y: h.y }, minute: minute() };
    G.shots.push(G.shotInfo); G.mode = "shot"; G.holder = null; G.pressure = 0;
    G.dive = { k: oppGK, ty: out === "goal" ? clamp(ky + (aim > ky ? -1 : 1) * 2.5, 35, 45) : out === "saved" ? aim : ky + (aim > ky ? 1.5 : -1.5), t: 0 };
    kick(out === "wide" ? 123 : 121.6, aim, 62, out === "wide" && rnd() < .5 ? 3 : .6);
    say(xg > .3 ? `Big chance for ${tag(h)}... (xG ${xg.toFixed(2)})` : xg > .12 ? `${tag(h)} shoots... (xG ${xg.toFixed(2)})` : `${tag(h)} tries his luck from there! (xG ${xg.toFixed(2)})`);
  }
  function shotLands() {
    const S = G.shotInfo;
    if (S.out === "goal") {
      G.my++; hud(); G.net = { side: 1, t: 1 }; G.shake = reduce ? 0 : 10; flash("GOAL!"); burst(119, S.aim, 70, ["#c8ff3a", "#ffffff", "#ffc53d"], 1.2);
      say(`GOAL! ${tag(S.who)} scores. ${S.xg < .15 ? "From an xG of " + S.xg.toFixed(2) + ": a worldie." : "xG " + S.xg.toFixed(2) + "."}`);
      window.fjEvent && fjEvent("game-goal");
      dead(2.4, () => restart("them"));
    } else if (S.out === "saved") {
      ball.x = oppGK.x - .8; ball.y = oppGK.y; burst(oppGK.x, oppGK.y, 14, ["#ffffff", "#9fb3a6"], .5);
      say(`Saved! The keeper gets across. That was xG ${S.xg.toFixed(2)}.`);
      dead(1.3, () => counter(OPP[6], "Their keeper rolls it out and they break."));
    } else {
      say(`Wide! ${tag(S.who)} drags it past the post. xG ${S.xg.toFixed(2)}.`);
      dead(1.3, () => counter(OPP[2], "Goal kick, and they push forward."));
    }
  }
  function lose(o, how) {
    G.carry = null; G.lost++; G.holder = null; G.pressure = 0; counter(o, how);
  }
  function counter(o, line) {
    G.mode = "opp"; G.carrier = o; G.atkT = 0; G.boost = null; G.dive = null; G.presser = null;
    ball.x = o.x - .9; ball.y = o.y; ball.t = 1; ball.h = 0;
    G.chasers = MINE.filter(p => p !== myGK).sort((a, b) => hyp(a.x - o.x, a.y - o.y) - hyp(b.x - o.x, b.y - o.y)).slice(0, 2);
    say(`${line} Tap a defender to close them down!`);
  }
  function winBack(p, how) {
    G.won++; G.carrier = null; G.chasers = null; G.boost = null; G.mode = "play"; G.holder = p; G.grace = .9; G.pressure = 0;
    burst(p.x, p.y, 10, ["#c8ff3a", "#ffffff"], .5);
    const fresh = sign(p); say(`${how} ${tag(p)} wins it back!${fresh ? " Signed: Match " + p.no + " unlocked." : ""}`);
  }
  function theyShoot() {
    const o = G.carrier, xg = xgOf(mirror(o), mirror(myGK), G.chasers && G.chasers.some(c => hyp(c.x - o.x, c.y - o.y) < 3.2));
    const r = rnd(), out = r < xg ? "goal" : r < xg + (1 - xg) * .55 ? "saved" : "wide";
    const ky = myGK.y, aim = out === "goal" ? (ky > 40 ? 37.2 : 42.8) : out === "saved" ? clamp(ky + (rnd() - .5) * 3, 36.6, 43.4) : (rnd() < .5 ? 33 : 47);
    G.against.push({ xg, out }); G.mode = "shot"; G.carrier = null; G.shotInfo = { them: true, xg, out, aim };
    G.dive = { k: myGK, ty: out === "goal" ? clamp(ky + (aim > ky ? -1 : 1) * 2.5, 35, 45) : out === "saved" ? aim : ky, t: 0 };
    kick(out === "wide" ? -3 : -1.6, aim, 58, .8);
    say(`They shoot! (xG ${xg.toFixed(2)})`);
  }
  function theirShotLands() {
    const S = G.shotInfo;
    if (S.out === "goal") {
      G.them++; hud(); G.net = { side: -1, t: 1 }; G.shake = reduce ? 0 : 6; flash("CONCEDED", "#ff5d5d");
      say(`They score. xG ${S.xg.toFixed(2)}. Your kick-off.`); dead(2.2, () => restart("us"));
    } else if (S.out === "saved") {
      ball.x = myGK.x + .8; ball.y = myGK.y; sign(myGK);
      say(`Saved by #9 Goalkeeper Position! Fitting. xG ${S.xg.toFixed(2)}.`);
      dead(1.1, () => { G.mode = "play"; G.holder = myGK; G.grace = 1.2; });
    } else { say(`Wide. Let off. Goal kick.`); dead(1.1, () => { G.mode = "play"; G.holder = myGK; G.grace = 1.2; sign(myGK); }); }
  }
  function dead(t, then) { G.mode = "dead"; G.deadT = t; G.after = then; G.holder = null; }
  function restart(who) {
    G.dive = null; G.carrier = null; G.chasers = null; G.presser = null; G.boost = null; G.pressure = 0;
    MINE.forEach(p => { p.x = p.bx - 8 + (p === kickTaker ? 9.5 : 0); p.y = p.by; }); OPP.forEach(o => { o.x = o.bx + 4; o.y = o.by; });
    if (who === "us") { G.mode = "ko"; G.holder = kickTaker; kickTaker.x = 58.5; kickTaker.y = 40; ball.x = 60; ball.y = 40; say("Your kick-off. Tap a teammate to pass."); }
    else { const o = OPP[9]; o.x = 61; o.y = 40; ball.x = 60; ball.y = 40; counter(o, "Their kick-off."); }
  }

  // ── per-frame update ──────────────────────────────────────────────────────
  function update(dt) {
    const live = G.mode !== "ko" && G.mode !== "ft";
    if (live) {
      G.clock += dt; const m = minute(); $("g-clock").textContent = m + "'"; $("g-min").textContent = m + "'";
      if (!G.ht && m >= 45) { G.ht = true; say("Half-time on the clock. Same again: quick passes, then shoot."); }
      if (m >= 90 && (G.mode === "play" || G.mode === "opp" || G.mode === "dead")) return endMatch();
    }
    shape(dt);
    // ball in flight
    if (ball.t < 1) {
      ball.t = Math.min(1, ball.t + dt / ball.dur);
      const e = G.mode === "shot" ? ball.t : 1 - Math.pow(1 - ball.t, 1.7);
      ball.x = ball.fx + (ball.tx - ball.fx) * e; ball.y = ball.fy + (ball.ty - ball.fy) * e; ball.h = Math.sin(Math.PI * ball.t) * ball.arc;
      ball.spin += dt * 18;
      if (G.mode === "pass" && G.target) steer(G.target, ball.tx + 1, ball.ty, 4, dt);
      if (G.mode === "pass" && G.cut) steer(G.cut, ball.tx, ball.ty, 12, dt);
      if (ball.t >= 1) {
        if (G.mode === "pass") { if (G.target) receive(G.target); else { const o = G.cut; G.cut = null; lose(o, "Intercepted!"); } }
        else if (G.mode === "shot") { G.shotInfo.them ? theirShotLands() : shotLands(); }
      }
    }
    if (G.dive) { G.dive.t += dt; const k = G.dive.k, d = G.dive.ty - k.y; if (G.dive.t > .12) k.y += Math.sign(d) * Math.min(Math.abs(d), 22 * dt); }
    // my possession: carry, press, pressure
    if (G.mode === "play" && G.holder) {
      const h = G.holder; G.grace = Math.max(0, G.grace - dt);
      const [pr, pd] = nearest(OPP, h); G.presser = pr;
      if (pr) { const gx = h.x + 1.6, gy = h.y + (pr.y > h.y ? 1 : -1) * .8; if (pd > 1.6) steer(pr, gx, gy, G.grace > 0 ? 5 : 10.5, dt); }
      if (G.carry) { steer(h, G.carry.x, G.carry.y, 7.8, dt); if (hyp(G.carry.x - h.x, G.carry.y - h.y) < .4) G.carry = null; }
      else if (pd > 9 && h !== myGK) steer(h, Math.min(h.x + 5, 104), h.y + (40 - h.y) * .1, 4, dt); else h.spd *= .85;
      if (pd < 3.2 && G.grace <= 0) G.pressure = Math.min(1, G.pressure + dt / 1.5); else G.pressure = Math.max(0, G.pressure - dt * .7);
      if (G.pressure >= 1) { burst(h.x, h.y, 12, ["#ff5d5d", "#ffffff"], .5); lose(pr, `Tackle! ${tag(h)} is caught in possession.`); }
      else { const off = R() / sc + .5; ball.x = h.x + Math.cos(h.face) * off; ball.y = h.y + Math.sin(h.face) * off; ball.h = 0; ball.spin += h.spd * dt * .8; }
    } else if (G.mode !== "play") G.presser = null;
    if (G.mode === "ko") { const h = G.holder; ball.x = h.x + R() / sc + .5; ball.y = h.y; }
    // their attack
    if (G.mode === "opp" && G.carrier) {
      const o = G.carrier; G.atkT += dt;
      steer(o, 12, 40 + Math.sin(G.atkT * 1.6) * 7, 10.5, dt);
      { const off = R() / sc + .5; ball.x = o.x + Math.cos(o.face) * off; ball.y = o.y + Math.sin(o.face) * off; } ball.h = 0; ball.spin += o.spd * dt * .8;
      G.boostT = Math.max(0, G.boostT - dt); if (!G.boostT) G.boost = null;
      const chase = [...(G.chasers || []), ...(G.boost ? [G.boost] : [])];
      chase.forEach(p => steer(p, o.x - .8, o.y, p === G.boost ? 16 : 10.8, dt));
      for (const p of chase) { const d = hyp(p.x - o.x, p.y - o.y); if (d < 2.1 && rnd() < dt * (p === G.boost ? 3.4 : 1.3)) { burst(o.x, o.y, 12, ["#c8ff3a", "#ffffff"], .5); return winBack(p, p === G.boost ? "Great tackle!" : "Back in possession:"); } }
      if (o.x < 15 || G.atkT > 10) theyShoot();
    }
    if (G.mode === "dead") { G.deadT -= dt; if (G.deadT <= 0) { const f = G.after; G.after = null; f && f(); } }
    if (G.net.t > 0) G.net.t = Math.max(0, G.net.t - dt * .8);
    G.shake = Math.max(0, G.shake - dt * 18); G.flashT = Math.max(0, G.flashT - dt);
    for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 260 * dt; q.vx *= .98; q.life -= dt * .9; if (q.life <= 0) parts.splice(i, 1); }
    const [bsx, bsy] = P(ball.x, ball.y); ball.trail.push([bsx, bsy - ball.h * sc * .6]); if (ball.trail.length > 12) ball.trail.shift();
  }

  // ── drawing ───────────────────────────────────────────────────────────────
  function line(pts, close) { cx.beginPath(); pts.forEach(([x, y], k) => { const [a, b] = P(x, y); k ? cx.lineTo(a, b) : cx.moveTo(a, b); }); if (close) cx.closePath(); cx.stroke(); }
  function rect(x, y, w, h) { line([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true); }
  function arcPts(cxp, cyp, r, a0, a1, keep) { const out = []; for (let k = 0; k <= 40; k++) { const a = a0 + (a1 - a0) * k / 40, p = [cxp + Math.cos(a) * r, cyp + Math.sin(a) * r]; if (!keep || keep(p)) out.push(p); } return out; }
  function drawPitch() {
    cx.fillStyle = "#040806"; cx.fillRect(0, 0, W, H);
    for (let i = 0; i < 12; i++) { const [a, b] = P(i * 10, 0), [c, d] = P(i * 10 + 10, 80); cx.fillStyle = i % 2 ? "#123f27" : "#0f3a23"; cx.fillRect(Math.min(a, c), Math.min(b, d), Math.abs(c - a), Math.abs(d - b)); }
    cx.strokeStyle = "rgba(240,255,235,.55)"; cx.lineWidth = 1.5;
    rect(0, 0, 120, 80); line([[60, 0], [60, 80]]); line(arcPts(60, 40, 10, 0, 6.29), true);
    rect(0, 18, 18, 44); rect(102, 18, 18, 44); rect(0, 30, 6, 20); rect(114, 30, 6, 20);
    line(arcPts(12, 40, 10, -1, 1, p => p[0] > 18)); line(arcPts(108, 40, 10, Math.PI - 1, Math.PI + 1, p => p[0] < 102));
    cx.fillStyle = "rgba(240,255,235,.7)"; [[60, 40], [12, 40], [108, 40]].forEach(([x, y]) => { const [a, b] = P(x, y); cx.beginPath(); cx.arc(a, b, 2, 0, 7); cx.fill(); });
    // goals with nets; the net bulges after a goal
    [[120, 1], [0, -1]].forEach(([gx, s]) => {
      const bul = G.net.side === s ? Math.sin(G.net.t * 18) * G.net.t * 1.4 : 0;
      cx.strokeStyle = "rgba(255,255,255,.28)"; cx.lineWidth = 1;
      for (let k = 0; k <= 8; k++) { const yy = 36 + k; line([[gx, yy], [gx + s * (2.4 + bul * Math.sin(k / 8 * Math.PI)), yy]]); }
      for (let k = 1; k <= 3; k++) line([[gx + s * k * .8, 36], [gx + s * k * .8 + s * bul * .4, 44]]);
      cx.strokeStyle = "#fff"; cx.lineWidth = 2.5; line([[gx, 36], [gx + s * 2.4, 36], [gx + s * 2.4, 44], [gx, 44]]);
    });
    const g = cx.createRadialGradient(W / 2, H * .1, 0, W / 2, H * .5, Math.max(W, H) * .8);
    g.addColorStop(0, "rgba(230,255,215,.10)"); g.addColorStop(1, "rgba(0,0,0,.55)"); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  }
  const R = () => Math.max(7, 1.85 * sc);
  function drawPlayer(p, fill, stroke, txt, txtCol, opts) {
    const [sx, sy] = P(p.x, p.y), r = R(), fa = scrAng(p.face), ca = Math.cos(fa), sa = Math.sin(fa);
    let ex = 1, ey = 1;
    if (opts && opts.dive) { ex = 2.1; ey = .8; }
    cx.fillStyle = "rgba(0,0,0,.33)"; cx.beginPath(); cx.ellipse(sx + r * .25, sy + r * .6, r * 1.05 * ex, r * .5, 0, 0, 7); cx.fill();
    if (!(opts && opts.dive)) {   // legs: stride with running speed
      const sw = Math.sin(p.ph * 2) * clamp(p.spd / 9, 0, 1) * r * .6;
      cx.fillStyle = "#0a120d";
      [-1, 1].forEach(s => { const lx = sx - sa * s * r * .42 + ca * sw * s, ly = sy + ca * s * r * .42 + sa * sw * s; cx.beginPath(); cx.ellipse(lx, ly, r * .34, r * .3, 0, 0, 7); cx.fill(); });
    }
    cx.save(); cx.translate(sx, sy); if (opts && opts.dive) cx.rotate(vert ? 0 : Math.PI / 2);
    cx.fillStyle = fill; cx.beginPath(); cx.ellipse(0, 0, r * (opts && opts.dive ? 1 : 1), r * (opts && opts.dive ? 2 : 1), 0, 0, 7); cx.fill();
    if (stroke) { cx.strokeStyle = stroke; cx.lineWidth = 2; if (opts && opts.dash) cx.setLineDash([3, 3]); cx.stroke(); cx.setLineDash([]); }
    cx.restore();
    if (opts && opts.sash) { cx.strokeStyle = "rgba(255,255,255,.75)"; cx.lineWidth = Math.max(1.5, r * .22); cx.beginPath(); cx.moveTo(sx - r * .6, sy - r * .5); cx.lineTo(sx + r * .6, sy + r * .5); cx.stroke(); }
    if (txt) { cx.fillStyle = txtCol; cx.font = `700 ${Math.round(r * .95)}px "JetBrains Mono", monospace`; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(txt, sx, sy + 1); }
    return [sx, sy, r];
  }
  function label(p, text, col) {
    const [sx, sy] = P(p.x, p.y), r = R();
    cx.font = `800 ${Math.max(11, Math.round(sc * 1.55))}px "Big Shoulders Display", sans-serif`; cx.textAlign = "center"; cx.textBaseline = "alphabetic";
    cx.lineWidth = 3; cx.strokeStyle = "rgba(0,0,0,.75)"; cx.strokeText(text.toUpperCase(), sx, sy + r + 14); cx.fillStyle = col || "#f2f6f1"; cx.fillText(text.toUpperCase(), sx, sy + r + 14);
  }
  function bubble(x, y, text, bg, fg) {
    cx.font = `700 ${Math.max(11, Math.round(sc * 1.35))}px "JetBrains Mono", monospace`; const w = cx.measureText(text).width + 18, h = Math.max(22, sc * 2.6);
    const bx = clamp(x - w / 2, 4, W - w - 4);
    cx.fillStyle = bg || "#c8ff3a"; cx.beginPath(); cx.roundRect ? cx.roundRect(bx, y - h / 2, w, h, h / 2) : cx.rect(bx, y - h / 2, w, h); cx.fill();
    cx.fillStyle = fg || "#061006"; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(text, bx + w / 2, y + 1);
    return { x: bx, y: y - h / 2, w, h };
  }
  let shootBtn = null;
  function draw(now) {
    const t = now / 1000;
    cx.save();
    if (G.shake > 0) cx.translate((rnd() - .5) * G.shake, (rnd() - .5) * G.shake);
    drawPitch();
    // passing options with their risk
    const h = G.holder, choosing = (G.mode === "play" || G.mode === "ko") && h;
    let pick = null;
    if (choosing) {
      MINE.forEach(m => {
        if (m === h) return; const r = risk(h, m); m._risk = r.p;
        const hot = G.hover === m, [a, b] = P(h.x, h.y), [c, d] = P(m.x, m.y);
        cx.strokeStyle = `rgba(${riskCol(r.p)},${hot ? .95 : .22})`; cx.lineWidth = hot ? 2.5 : 1.2; cx.setLineDash(hot ? [] : [4, 6]);
        cx.beginPath(); cx.moveTo(a, b); cx.lineTo(c, d); cx.stroke(); cx.setLineDash([]);
        if (!pick || (m.x > h.x - 4 && r.p < pick._risk + (pick.x > h.x - 4 ? 0 : 1))) pick = m;
      });
    }
    // players, back to front
    const all = [...MINE, ...OPP].sort((a, b) => vert ? (123.5 - a.x) - (123.5 - b.x) : a.y - b.y);
    all.forEach(p => {
      const diving = G.dive && G.dive.k === p && G.dive.t > .12 && G.dive.t < 1.6;
      if (p.mine) {
        const sg = signed.has(p.no), gk = p === myGK, fill = gk ? (sg ? "#ffb020" : "#2a1d05") : (sg ? "#c8ff3a" : "#0d2016");
        drawPlayer(p, fill, sg ? "rgba(0,0,0,.6)" : (gk ? "#ffb020" : "#c8ff3a"), String(+p.no), sg ? "#061006" : (gk ? "#ffb020" : "#c8ff3a"), { dash: !sg, dive: diving });
      } else drawPlayer(p, p.gk ? "#3aa0ff" : "#d8413a", "rgba(255,255,255,.55)", String(OPP.indexOf(p) + 1), "#fff", { dive: diving });
    });
    // holder: ring and pressure meter
    if (h && (G.mode === "play" || G.mode === "ko")) {
      const [sx, sy] = P(h.x, h.y), r = R();
      cx.strokeStyle = "#fff"; cx.lineWidth = 2; cx.beginPath(); cx.arc(sx, sy, r + 4 + (reduce ? 0 : Math.sin(t * 6)), 0, 7); cx.stroke();
      if (G.pressure > .02) { cx.strokeStyle = G.pressure > .6 ? "#ff5d5d" : "#ffc53d"; cx.lineWidth = 4; cx.beginPath(); cx.arc(sx, sy, r + 9, -Math.PI / 2, -Math.PI / 2 + G.pressure * 6.283); cx.stroke(); }
      label(h, name(h), "#c8ff3a");
    }
    if (G.hover && G.hover !== h && G.hover.mine) { const m = G.hover; label(m, name(m)); if (choosing && m._risk != null) { const [sx, sy] = P(m.x, m.y); bubble(sx, sy - R() - 18, `PASS RISK ${Math.round(m._risk * 100)}%`, `rgb(${riskCol(m._risk)})`); } }
    if (G.mode === "opp" && G.carrier) { const [sx, sy] = P(G.carrier.x, G.carrier.y); cx.strokeStyle = "#ff5d5d"; cx.lineWidth = 2.5; cx.beginPath(); cx.arc(sx, sy, R() + 5 + (reduce ? 0 : Math.sin(t * 8) * 1.5), 0, 7); cx.stroke(); }
    if (G.boost) { const [sx, sy] = P(G.boost.x, G.boost.y); cx.strokeStyle = "#c8ff3a"; cx.lineWidth = 3; cx.beginPath(); cx.arc(sx, sy, R() + 6, 0, 7); cx.stroke(); }
    if (G.carry && G.mode === "play") { const [a, b] = P(G.carry.x, G.carry.y); cx.strokeStyle = "rgba(255,255,255,.6)"; cx.lineWidth = 1.5; cx.setLineDash([3, 4]); cx.beginPath(); cx.arc(a, b, 7, 0, 7); cx.stroke(); cx.setLineDash([]); }
    // ball: trail, shadow, spinning ball lifted by its height
    { const [gx, gy] = P(ball.x, ball.y), lift = ball.h * sc * .6, rb = Math.max(3.6, .75 * sc) * (1 + ball.h * .05);
      if (ball.t < 1 && ball.trail.length > 2 && !reduce) { cx.lineCap = "round"; for (let k = 1; k < ball.trail.length; k++) { cx.strokeStyle = `rgba(255,255,255,${k / ball.trail.length * .35})`; cx.lineWidth = rb * k / ball.trail.length * 1.4; cx.beginPath(); cx.moveTo(...ball.trail[k - 1]); cx.lineTo(...ball.trail[k]); cx.stroke(); } }
      cx.fillStyle = "rgba(0,0,0,.4)"; cx.beginPath(); cx.ellipse(gx + 1.5, gy + 1.5, rb * (1 - Math.min(.5, ball.h * .04)), rb * .55, 0, 0, 7); cx.fill();
      const by = gy - lift; cx.fillStyle = "#fff"; cx.beginPath(); cx.arc(gx, by, rb, 0, 7); cx.fill(); cx.strokeStyle = "#0a120d"; cx.lineWidth = 1; cx.stroke();
      cx.fillStyle = "#1b241e"; for (let k = 0; k < 3; k++) { const a = ball.spin + k * 2.1, d = rb * .5 * Math.abs(Math.cos(ball.spin * .5 + k)); cx.beginPath(); cx.arc(gx + Math.cos(a) * d, by + Math.sin(a) * d, rb * .28, 0, 7); cx.fill(); } }
    // coaching
    shootBtn = null;
    const xgNow = h && G.mode === "play" && h.x > 84 ? xgOf(h, oppGK, G.presser && hyp(G.presser.x - h.x, G.presser.y - h.y) < 3.2) : 0;
    if (xgNow >= .04) {
      const xg = xgNow, [sx, sy] = P(h.x, h.y);
      shootBtn = bubble(sx, sy - R() - 20 + (reduce ? 0 : Math.sin(t * 5) * 2), `SHOOT · xG ${xg.toFixed(2)}`, xg < .06 ? "#ffc53d" : "#c8ff3a");
      const [gx, gy] = P(121, 40), rr = Math.max(14, 3.4 * sc) + (reduce ? 0 : Math.sin(t * 6) * 3);
      cx.strokeStyle = "#c8ff3a"; cx.lineWidth = 3; cx.beginPath(); cx.arc(gx, gy, rr, 0, 7); cx.stroke();
    } else if (choosing && pick && G.passes < 3) { const [sx, sy] = P(pick.x, pick.y); bubble(sx, sy - R() - 20 + (reduce ? 0 : Math.sin(t * 5) * 3), "👆 TAP TO PASS"); }
    if (G.mode === "opp" && G.chasers) { const near = nearest(MINE.filter(p => p !== myGK), G.carrier)[0]; if (near) { const [sx, sy] = P(near.x, near.y); bubble(sx, sy - R() - 20, "TAP TO CLOSE DOWN", "#ff5d5d", "#fff"); } }
    // particles
    parts.forEach(q => { cx.globalAlpha = Math.max(0, q.life); cx.fillStyle = q.col; cx.fillRect(q.x, q.y, q.s, q.s * 1.6); }); cx.globalAlpha = 1;
    cx.restore();
  }

  // ── full time ─────────────────────────────────────────────────────────────
  const ftEl = document.createElement("div"); ftEl.className = "g-ana g-ft"; ftEl.setAttribute("role", "dialog"); ftEl.setAttribute("aria-label", "Full-time report"); sec.appendChild(ftEl);
  function endMatch() {
    G.mode = "ft"; G.holder = null; G.carrier = null; G.presser = null; gameCloseCard(); $("g-clock").textContent = "FT";
    const xgF = G.shots.reduce((a, s) => a + s.xg, 0), xgA = G.against.reduce((a, s) => a + s.xg, 0);
    const acc = G.passes ? Math.round(100 * G.passOK / G.passes) : 0, res = G.my > G.them ? "Win" : G.my < G.them ? "Defeat" : "Draw";
    const verdict = !G.shots.length ? "No shots. Get the ball past their midfield quickly and shoot when the xG bubble appears."
      : G.my - xgF > .6 ? `Clinical: ${G.my} from ${xgF.toFixed(2)} expected goals. You finished better than the chances deserved.`
      : xgF - G.my > .6 ? `Wasteful: ${xgF.toFixed(2)} expected goals but ${G.my} scored. Shoot from closer in, where the model likes it.`
      : `About what the chances deserved: ${G.my} from ${xgF.toFixed(2)} expected goals.`;
    say(`Full time: FJ XI ${G.my}, Rivals ${G.them}.`);
    window.fjEvent && fjEvent("game-fulltime");
    ftEl.innerHTML = `<button class="x" type="button" aria-label="Close report">✕</button>
      <div class="k">Full time · ${res}</div>
      <h3>FJ XI ${G.my} <em class="goal">·</em> ${G.them} Rivals</h3>
      <div class="ga">${[[xgF.toFixed(2), "Your xG"], [xgA.toFixed(2), "Their xG"], [G.shots.length, "Shots"],
        [G.passes ? acc + "%" : "None", `Passes (${G.passOK}/${G.passes})`], [G.won, "Balls won back"], [signed.size + "/11", "Players signed"]]
        .map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join("")}</div>
      <p><b>Verdict.</b> ${verdict}</p>
      <p class="ga-data"><b>Where the numbers come from.</b> Every shot was priced by the shot model in <a href="matches/09-goalkeeper-position">Match 09</a>, fitted to 21,545 real shots, including how much of the goal the keeper covered.</p>
      <div class="ft-btns"><button type="button" class="ft-again">Play again</button><a href="#season">Explore the eleven matches ↓</a></div>`;
    ftEl.querySelector(".x").addEventListener("click", () => ftEl.classList.remove("show"));
    ftEl.querySelector(".ft-again").addEventListener("click", newMatch);
    ftEl.classList.add("show");
  }
  function newMatch() {
    ftEl.classList.remove("show"); Object.assign(G, { my: 0, them: 0, clock: 0, ht: false, shots: [], against: [], passes: 0, passOK: 0, lost: 0, won: 0 });
    hud(); $("g-clock").textContent = "KO"; restart("us");
  }

  // ── input ─────────────────────────────────────────────────────────────────
  const hitR = () => vert ? 7 : 5.5;
  function pickMine(x, y, rad) { let b = null, bd = rad; MINE.forEach(m => { const d = hyp(m.x - x, m.y - y); if (d < bd) { bd = d; b = m; } }); return b; }
  cv.addEventListener("pointerdown", e => {
    const r = cv.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top, [x, y] = inv(sx, sy);
    if (G.mode === "ft") return;
    if (shootBtn && sx >= shootBtn.x && sx <= shootBtn.x + shootBtn.w && sy >= shootBtn.y - 6 && sy <= shootBtn.y + shootBtn.h + 6) return shoot();
    if ((G.mode === "play") && x > 108 && Math.abs(y - 40) < 16) return shoot();
    if (G.mode === "opp") { const p = pickMine(x, y, 14); if (p && p !== myGK) { G.boost = p; G.boostT = 1.8; say(`${tag(p)} closes down!`); } return; }
    if (G.mode === "play" || G.mode === "ko") {
      const m = pickMine(x, y, hitR()); if (m && m !== G.holder) return pass(m);
      const h = G.holder; if (!h || m === h) return;
      if (G.mode === "ko") { G.mode = "play"; }
      G.carry = { x: clamp(x, h.x - 6, Math.min(h.x + 16, 117)), y: clamp(y, Math.max(2, h.y - 14), Math.min(78, h.y + 14)) };
      if (G.dribbles++ < 2) say(`${tag(h)} drives forward. Keep an eye on the pressure ring.`);
    }
  });
  cv.addEventListener("pointermove", e => {
    const r = cv.getBoundingClientRect(), [x, y] = inv(e.clientX - r.left, e.clientY - r.top);
    G.hover = pickMine(x, y, hitR());
    cv.style.cursor = G.hover || (x > 108 && Math.abs(y - 40) < 16) ? "pointer" : "";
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
  hud(); restart("us"); say("Your kick-off. Tap a teammate to pass.");
  window.__fjGame = { G, MINE, OPP, pass, shoot, ball, step: dt => { update(dt); draw(performance.now()); }, boost: p => { G.boost = p; G.boostT = 1.8; } };   // used by the automated test only
  requestAnimationFrame(frame);
})();
