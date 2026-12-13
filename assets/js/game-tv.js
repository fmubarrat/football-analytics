/* © 2026 Md Fayek Mubarrat Jamee. All rights reserved. Not licensed for reuse; see LICENSE. */
/* Opening game, broadcast edition: a relaxed kickabout filmed like a TV match.
   The camera sits high behind the near touchline and follows the ball; the pitch is drawn in perspective.
   Your eleven players are the eleven studies: every touch puts that study's real headline result in a TV caption.
   Coach Fayek (me) paces the touchline as manager: tap him for my player card. No clock, no tackles, no conceding.
   In the attacking third the pitch glows where the shot model from Match 09 (21,545 StatsBomb shots) rates chances
   highest, given where the keeper stands. Goals get a slow-motion replay.
   World units are StatsBomb yards: x 0..120 (you attack to the right), y 0..80 (far touchline 0, near touchline 80). */
(function () {
  const { P: PRJ, S: SD, STATUS, HEAD } = window.Season;
  const $ = id => document.getElementById(id);
  const sec = $("matchday"), cv = $("pitch");
  if (!sec || !cv) return;
  const cx = cv.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const C = SD.p9 && SD.p9.game && SD.p9.game.coef;
  const byNo = Object.fromEntries(PRJ.map(p => [p.no, p]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = Math.random, hyp = Math.hypot, lerp = (a, b, t) => a + (b - a) * t;
  const KEY = "fj-xi-signed";
  const signed = new Set((() => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } })());
  const saveSigned = () => { try { localStorage.setItem(KEY, JSON.stringify([...signed])); } catch (e) {} };

  // ── the two teams, and me ─────────────────────────────────────────────────
  const SKIN = ["#8d5a3b", "#c68a5e", "#e0b08a", "#6b4129", "#b97a50", "#f0c9a5"], HAIR = ["#1a1410", "#2b1d12", "#4a3020", "#0d0d0d", "#6b4a2a"];
  const mk = (x, y, i, extra) => Object.assign({ bx: x, by: y, x, y, ph: rnd() * 6, face: 0, spd: 0, skin: SKIN[i % 6], hair: HAIR[(i * 3) % 5] }, extra);
  const MINE = [["09", 6, 40], ["06", 30, 13], ["02", 25, 31], ["07", 25, 49], ["08", 30, 67], ["03", 52, 22], ["11", 46, 40], ["05", 52, 58],
    ["04", 80, 12], ["01", 86, 40], ["10", 80, 68]].map(([no, x, y], i) => mk(x, y, i, { no, mine: true }));
  const OPP = [[116, 40], [100, 13], [102, 31], [102, 49], [100, 67], [84, 13], [86, 31], [86, 49], [84, 67], [68, 32], [68, 48]]
    .map(([x, y], i) => mk(x, y, i + 2, { mine: false, gk: i === 0, face: Math.PI }));
  const ALL = [...MINE, ...OPP];
  const myGK = MINE[0], oppGK = OPP[0], kickTaker = MINE[6];
  const FJ = mk(40, 82.6, 4, { fj: true, face: -Math.PI / 2 });
  const name = p => byNo[p.no] ? byNo[p.no].short.replace(" · Leeds", "") : "";
  const tag = p => `#${+p.no} ${name(p)}`;

  // ── state ─────────────────────────────────────────────────────────────────
  const G = { mode: "play", holder: kickTaker, target: null, cut: null, carry: null, hover: null, goals: 0, shots: 0, passes: 0, dribbles: 0,
    shotInfo: null, dive: null, deadT: 0, after: null, cele: null, net: 0, shake: 0, runT: 2, runner: null, runTo: null,
    heatT: 0, heatA: 0, t: 0, idle: 0, tipped: new Set(), running: true, rec: [], replay: null };
  const ball = { x: 56, y: 40, h: 0, fx: 0, fy: 0, tx: 0, ty: 0, t: 1, dur: 0, arc: 0, spin: 0 };
  const parts = [];
  let W = 0, H = 0, DPR = 1, vert = false, last = performance.now();

  // ── the broadcast camera ──────────────────────────────────────────────────
  // camera height HC yards, YC yards from the far touchline; F is the focal length in pixels
  const HC = 45, YC = 140, CAM = { x: 30, z: reduce ? 1 : .82, a: 0 };
  let T = 120, B = 600, TTL = 0, NAVB = 64, TICK = 646, LEFT = 0, Vx = 0, Vy = 0, F = 1000, Hy = 0;
  const WIDE = () => !vert && W >= 960;
  const fjScreenX = () => WIDE() ? LEFT + Math.max(120, (W - LEFT) * .1) : W / 2;
  function proj(x, y, z) {
    const zd = Math.max(4, YC - y), s = F / zd;
    return [Vx + (x - CAM.x) * s * CAM.z, Vy + (Hy + (HC - (z || 0)) * s - CAM.a) * CAM.z, s * CAM.z];
  }
  function rowY(Y) {   // world y of the ground at screen row Y
    const sy = CAM.a + (Y - Vy) / CAM.z + 0;
    return sy <= Hy + 1 ? -1e9 : YC - HC * F / (sy - Hy);
  }
  function unproj(X, Y) { const y = rowY(Y); if (y < -1e8) return null; const s = F / (YC - y); return [CAM.x + (X - Vx) / (s * CAM.z), y]; }

  function resize() {
    sec.style.minHeight = "";
    const w0 = sec.clientWidth, v0 = innerHeight > w0 * 1.05, wide0 = !v0 && w0 >= 960;
    if (!wide0) {
      const tb = sec.querySelector(".g-title"), tEnd0 = tb ? tb.getBoundingClientRect().bottom - sec.getBoundingClientRect().top : 0;
      const need = tEnd0 + 14 + (v0 ? 380 : 300) + 96;
      if (need > sec.clientHeight) sec.style.minHeight = Math.ceil(need) + "px";
    }
    const r = sec.getBoundingClientRect();
    DPR = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; vert = H > W * 1.05;
    cv.width = W * DPR; cv.height = H * DPR; cx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const hud = sec.querySelector(".g-hud"), hudEnd = hud ? hud.getBoundingClientRect().bottom - r.top + 10 : 120;
    const tb = sec.querySelector(".g-title"), tEnd = tb ? tb.getBoundingClientRect().bottom - r.top + 10 : 250;
    const nv = document.querySelector(".nav"), tk = sec.querySelector(".g-ticker");
    NAVB = nv ? Math.max(0, nv.getBoundingClientRect().bottom - r.top) : 64; TICK = tk ? tk.getBoundingClientRect().top - r.top : H - 44;
    const wide = WIDE();
    LEFT = 0; TTL = tEnd;
    T = wide ? hudEnd + 18 : Math.max(hudEnd, tEnd) + 18; B = TICK - (wide ? 46 : 52);
    Vx = (LEFT + W) / 2; Vy = (T + B) / 2;
    // fit the depth from the far touchline (y = -1) to just past the near one (y = 84) between T and B
    F = (B - T) / (HC * (1 / (YC - 84) - 1 / (YC + 1))); Hy = T - HC * F / (YC + 1);
    CAM.a = Vy;   // zoom anchor: identity at zoom 1
    if (wide) { const l0 = fjScreenX() + 120, cw = Math.min(700, W - l0 - 24); sec.style.setProperty("--cl", (l0 + (W - 24 - l0 - cw) / 2) + "px"); sec.style.setProperty("--cw", cw + "px"); }
    sec.style.setProperty("--vx", Vx + "px"); sec.style.setProperty("--pt", T + "px"); sec.style.setProperty("--vw", (W - LEFT) + "px");
    sec.style.setProperty("--navb", NAVB + "px"); sec.style.setProperty("--tick", (H - TICK) + "px");
    buildTex();
  }

  // ── textures: the pitch seen from above, drawn into perspective in thin strips ──
  const tex = document.createElement("canvas"), crowd = document.createElement("canvas"), glow = document.createElement("canvas"), cell = document.createElement("canvas");
  const TX0 = -12, TY0 = -6, TW = 144, TH = 92; let TR = 10, texB = tex, crowdB = crowd;
  cell.width = 16; cell.height = 21; glow.width = 160; glow.height = 210;
  function buildTex() {
    TR = W < 700 ? 8 : 11; tex.width = TW * TR; tex.height = TH * TR;
    const g = tex.getContext("2d"); g.setTransform(TR, 0, 0, TR, -TX0 * TR, -TY0 * TR);
    g.fillStyle = "#0b2a18"; g.fillRect(TX0, TY0, TW, TH);
    for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? "#1b5a34" : "#16502d"; g.fillRect(i * 10, 0, 10, 80); }
    for (let j = 0; j < 8; j++) { g.fillStyle = j % 2 ? "rgba(255,255,255,.022)" : "rgba(0,0,0,.03)"; g.fillRect(0, j * 10, 120, 10); }
    for (let k = 0; k < 9000; k++) { g.fillStyle = rnd() < .5 ? "rgba(0,0,0,.1)" : "rgba(200,255,180,.05)"; g.fillRect(TX0 + rnd() * TW, TY0 + rnd() * TH, .22, .12); }
    g.strokeStyle = "rgba(245,255,240,.9)"; g.lineWidth = .17; g.lineJoin = "round";
    g.strokeRect(0, 0, 120, 80); g.beginPath(); g.moveTo(60, 0); g.lineTo(60, 80); g.stroke(); g.beginPath(); g.arc(60, 40, 10, 0, 7); g.stroke();
    [[0, 1], [120, -1]].forEach(([gx, s]) => { g.strokeRect(s > 0 ? 0 : 102, 18, 18, 44); g.strokeRect(s > 0 ? 0 : 114, 30, 6, 20);
      g.beginPath(); g.arc(gx + s * 12, 40, 10, s > 0 ? -.927 : Math.PI - .927, s > 0 ? .927 : Math.PI + .927); g.stroke();
      g.fillStyle = "rgba(245,255,240,.9)"; g.beginPath(); g.arc(gx + s * 12, 40, .3, 0, 7); g.fill(); });
    g.beginPath(); g.arc(60, 40, .35, 0, 7); g.fill();
    [[0, 0, 0], [0, 80, -Math.PI / 2], [120, 0, Math.PI / 2], [120, 80, Math.PI]].forEach(([x, y, a]) => { g.beginPath(); g.arc(x, y, 1, a, a + Math.PI / 2); g.stroke(); });
    // the crowd in the far stand
    crowd.width = 1600; crowd.height = 220; const q = crowd.getContext("2d");
    const cg = q.createLinearGradient(0, 0, 0, 220); cg.addColorStop(0, "#050a07"); cg.addColorStop(1, "#0c1a12"); q.fillStyle = cg; q.fillRect(0, 0, 1600, 220);
    for (let row = 0; row < 11; row++) for (let k = 0; k < 150; k++) {
      const x = (k + rnd() * .7) * (1600 / 150), y = 14 + row * 19 + rnd() * 4, r = 3.2 + row * .25, col = ["#c8ff3a", "#e8efe9", "#d8413a", "#7aa7ff", "#ffc53d", "#2a3a30"][Math.floor(rnd() * 6)];
      q.globalAlpha = .1 + row * .028; q.fillStyle = col; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill(); q.fillRect(x - r * 1.2, y + r * .8, r * 2.4, r * 2.2);
    }
    q.globalAlpha = 1; for (let k = 0; k < 7; k++) { q.fillStyle = "rgba(0,0,0,.55)"; q.fillRect(k * 240 + 110, 0, 8, 220); }   // stairways
    // frozen copies draw far faster than live canvases, which software renderers re-filter on every call
    texB = tex; crowdB = crowd;
    if (window.createImageBitmap) { createImageBitmap(tex).then(b => { texB = b; }).catch(() => {}); createImageBitmap(crowd).then(b => { crowdB = b; }).catch(() => {}); }
  }
  function heat() {   // xG from every 2-yard cell of the attacking third, keeper where he stands now
    const g = cell.getContext("2d"), img = g.createImageData(16, 21), d = img.data;
    for (let i = 0; i < 16; i++) for (let j = 0; j < 21; j++) {
      const x = 89 + i * 2, y = 19 + j * 2, edge = i === 0 || j === 0 || j === 20 || x >= 117, xg = edge ? 0 : xgOf({ x, y }, oppGK), k = (j * 16 + i) * 4;
      d[k] = 200; d[k + 1] = 255; d[k + 2] = 58; d[k + 3] = Math.round(clamp((xg - .03) * 1.6, 0, .55) * 255);
    }
    g.putImageData(img, 0, 0);
    const G2 = glow.getContext("2d"); G2.clearRect(0, 0, 160, 210); G2.imageSmoothingEnabled = true; G2.drawImage(cell, 0, 0, 160, 210);
  }

  // ── the real shot model (Match 09) ────────────────────────────────────────
  function xgOf(s, k) { return xgParts(s, k).xg; }
  function xgParts(s, k) {   // the model's own inputs, kept for the goal analysis
    const GX = 120, P1 = 36, P2 = 44, dx = GX - s.x, dy = 40 - s.y, dist = Math.max(1.5, hyp(dx, dy));
    const a1 = Math.atan2(P1 - s.y, dx), a2 = Math.atan2(P2 - s.y, dx), angle = Math.abs(a2 - a1);
    if (!C) return { xg: clamp(1 / (1 + Math.exp(-(-1 + 2.4 * angle - .09 * dist))), .01, .9), dist, angle, covered: null, off_line: clamp(GX - k.x, 0, 18) };
    const kd = Math.max(.5, hyp(k.x - s.x, k.y - s.y)), kang = Math.atan2(k.y - s.y, k.x - s.x), half = Math.atan2(1, kd);
    const lo = Math.min(a1, a2), hi = Math.max(a1, a2);
    const covered = Math.min(1, Math.max(0, Math.min(hi, kang + half) - Math.max(lo, kang - half)) / Math.max(angle, 1e-3));
    const f = { log_dist: Math.log(dist), angle, head: 0, setpiece: 0, volley: 0, first_time: 0, under_pressure: 0,
      off_line: clamp(GX - k.x, 0, 18), off_centre: Math.abs(dx * (s.y - k.y) - (s.x - k.x) * dy) / dist, covered };
    const z = C.const + Object.keys(f).reduce((a, key) => a + (C[key] || 0) * f[key], 0);
    return { xg: clamp(1 / (1 + Math.exp(-z)), .01, .95), dist, angle, covered, off_line: f.off_line };
  }
  const oneIn = xg => xg >= .5 ? "better than 1 in 2" : `about 1 in ${Math.max(2, Math.round(1 / xg))}`;

  // ── passing risk ──────────────────────────────────────────────────────────
  function risk(a, b) {
    const L = Math.max(1, hyp(b.x - a.x, b.y - a.y)); let keep = 1, best = 0, who = null, at = null;
    OPP.forEach(o => {
      if (o.gk && b.x < 104) return;
      const t = clamp(((o.x - a.x) * (b.x - a.x) + (o.y - a.y) * (b.y - a.y)) / (L * L), 0, 1);
      const px = a.x + t * (b.x - a.x), py = a.y + t * (b.y - a.y), d = hyp(o.x - px, o.y - py);
      const reach = 1.1 + t * L / 40 * 3.6;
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
  function nearestOpp(h) { if (!h) return [null, 1e9]; let b = null, bd = 1e9; OPP.forEach(o => { if (o.gk) return; const d = hyp(o.x - h.x, o.y - h.y); if (d < bd) { bd = d; b = o; } }); return [b, bd]; }
  function shape(dt) {
    const bx = ball.x, by = ball.y, t = G.t, h = G.holder;
    const shift = clamp((bx - 52) * .45, -14, 22);
    const line = Math.min(...OPP.slice(1, 5).map(o => o.x)) - 1;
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
      else if (o === shadow && G.mode === "play" && h) { tx = h.x + 4.5; ty = h.y + (40 - h.y) * .12; spd = 6; }
      else { tx = clamp(o.bx + oshift + Math.sin(t * .6 + i * 1.3) * 1, 8, 117); ty = clamp(o.by + (by - 40) * .32, 3, 77); }
      steer(o, tx, ty, spd, dt);
    });
    // FJ paces the technical area, staying in the left part of the shot
    const fx = unproj(fjScreenX(), proj(0, 82.6)[1]);
    if (fx) {   // he holds his spot in the shot, walking as the camera pans
      const tx = clamp(fx[0], -4, 124), x0 = FJ.x; FJ.x = G.t < .1 ? tx : FJ.x + (tx - FJ.x) * Math.min(1, dt * 9); FJ.y = 82.6;
      const v = Math.abs(FJ.x - x0) / Math.max(dt, 1e-3); FJ.spd = Math.min(8, v); FJ.ph += Math.abs(FJ.x - x0) * .55;
    }
    FJ.face = ball.x > FJ.x ? -.3 : Math.PI + .3;
  }

  // ── coach ticker, HUD, TV caption ─────────────────────────────────────────
  function say(t) { $("g-say").textContent = t; G.idle = 0; G.shout = 2.4; const tk = sec.querySelector(".g-ticker"); if (tk) sec.style.setProperty("--tk", tk.offsetHeight + "px"); }
  function tip(key, t) { if (G.tipped.has(key)) return false; G.tipped.add(key); say(t); return true; }
  function hud() { $("g-score").textContent = G.goals; $("g-unl").textContent = signed.size + "/11"; }
  let capT = 0;
  function caption(no, k, h, p, pill, href, cta) {
    $("gc-k").textContent = k; $("gc-h").textContent = h; $("gc-p").textContent = p;
    const st = $("gc-s"); st.textContent = pill ? pill[1] : ""; st.className = "pill " + (pill ? pill[0] : "");
    const a = $("gc-a"); a.href = href; a.textContent = cta;
    const c = $("g-card"); c.dataset.no = no; c.classList.remove("show"); void c.offsetWidth; c.classList.add("show");
    clearTimeout(capT); const hide = () => { if (c.matches(":hover, :focus-within")) capT = setTimeout(hide, 1500); else c.classList.remove("show"); };
    capT = setTimeout(hide, 7000);   // like a broadcast graphic: it slides away, and the next touch brings the next one
  }
  function openCard(no, fresh) {
    const p = byNo[no]; if (!p) return;
    caption(String(+p.no), `PROJECT ${p.no} · ${fresh ? "NEW TEAMMATE " + signed.size + "/11" : "ON THE BALL"}`, p.short.replace(" · Leeds", " (Leeds)"), HEAD(p), STATUS[p.id] || null, "matches/" + p.slug, "See the project →");
  }
  window.gameCloseCard = () => $("g-card").classList.remove("show");
  function present(m, fresh) { if (!m.fj && !(signed.size === 11 && fresh)) openCard(m.no, fresh); }
  function sign(p) {
    if (!p.mine || signed.has(p.no)) return false;
    signed.add(p.no); saveSigned(); hud(); sparkle(p);
    window.fjEvent && fjEvent("game-sign-" + p.no);
    if (signed.size === 11) {
      flash("FULL SQUAD!"); burst(p.x, p.y, 1.5, 90, ["#c8ff3a", "#ffffff", "#ffc53d"], 1.3);
      caption("XI", "SQUAD COMPLETE · 11/11", "All eleven studies met", "Every player on this pitch is one of my research projects. Open any of the eleven to see it in full.", null, "#season", "See all ↓");
      window.fjEvent && fjEvent("game-full-squad");
    }
    return true;
  }
  function burst(x, y, z, n, cols, power) {
    if (reduce) return; const [sx, sy] = proj(x, y, z);
    for (let k = 0; k < n; k++) { const a = rnd() * 6.28, v = (power || 1) * (60 + rnd() * 190);
      parts.push({ x: sx, y: sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 110, life: 1, col: cols[k % cols.length], s: 3 + rnd() * 4, rot: rnd() * 6, vr: (rnd() - .5) * 12, g: 320 }); }
  }
  function sparkle(p) {
    if (reduce) return; const [sx, sy, s] = proj(p.x, p.y, 2.4);
    for (let k = 0; k < 18; k++) { const a = k / 18 * 6.28, v = 70 + rnd() * 60;
      parts.push({ x: sx, y: sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .9, col: k % 2 ? "#c8ff3a" : "#ffffff", s: 2.5 + s * .05, rot: 0, vr: 0, g: 0, star: true }); }
  }
  function flash(text) { const g = $("g-goal"); g.textContent = text; g.classList.remove("them", "on"); void g.offsetWidth; g.classList.add("on"); }

  // ── ball and actions ──────────────────────────────────────────────────────
  function kick(tx, ty, speed, arc) { ball.fx = ball.x; ball.fy = ball.y; ball.tx = tx; ball.ty = ty; ball.t = 0; ball.dur = Math.max(.25, hyp(tx - ball.x, ty - ball.y) / speed); ball.arc = arc; }
  function pass(m) {
    const h = G.holder; if (!h || m === h || G.mode !== "play") return;
    G.carry = null; G.passes++; G.sel = null;
    const r = risk(h, m), L = hyp(m.x - h.x, m.y - h.y), arc = L > 26 ? L * .09 : L * .02;
    G.holder = null; G.mode = "pass";
    if (rnd() < r.p && r.who) { G.target = null; G.cut = r.who; kick(r.at.x, r.at.y, 34, arc * .5); say(`Read by the rival! That lane was ${Math.round(r.p * 100)}% risky.`); }
    else { G.target = m; G.cut = null; kick(m.x + (G.runner === m ? 2 : 0), m.y, 34, arc); say(`${tag(h)} finds ${tag(m)}.`); }
  }
  function touch(p, fresh) { const pt = { x: p.x, y: p.y, no: p.no, t: G.t }; if (fresh || !G.move) G.move = [pt]; else G.move.push(pt); if (G.move.length > 14) G.move.shift(); }
  function receive(m) {
    G.mode = "play"; G.holder = m; G.target = null; touch(m);
    const fresh = sign(m), xg = m.x > 80 ? xgOf(m, oppGK) : 0; present(m, fresh);
    if (fresh) { if (signed.size < 11) say(`${tag(m)} joins in: Project ${m.no} unlocked. ${11 - signed.size} teammates still to meet.`); }
    else if (xg >= .06) say(`${tag(m)} is in the glow. Tap the goal to shoot!`);
    else if (G.passes >= 4 && !G.dribbles) tip("dribble", "Tip: tap the grass to dribble. Nobody will tackle you.");
    else if (m.x > 70) tip("glow", "See the lime glow by their goal? That is where my shot model (Project 09) rates chances highest. Get into it and shoot.");
    else say(`${tag(m)} on the ball. Lime lanes are safe, red ones get cut out.`);
  }
  function recover(at) {
    let b = null, bd = 1e9; MINE.forEach(p => { if (p === myGK) return; const d = hyp(p.x - at.x, p.y - at.y); if (d < bd) { bd = d; b = p; } });
    G.cut = null; G.mode = "loose"; G.target = b; G.moveReset = true; kick(clamp(at.x - 4, 5, 110), clamp(at.y + (rnd() - .5) * 6, 4, 76), 22, 1.2);
  }
  function shoot() {
    const h = G.holder; if (!h || G.mode !== "play") return;
    const d = hyp(120 - h.x, 40 - h.y);
    if (d > 40) { say(`${Math.round(d)} yards is too far. Get within 40 yards, ideally into the glow.`); return; }
    G.carry = null; G.shots++;
    const parts = xgParts(h, oppGK), xg = parts.xg, win = clamp(.4 + xg * 2.2, .4, .95), r = rnd(), out = r < win ? "goal" : r < win + (1 - win) * .6 ? "saved" : "wide";
    const ky = oppGK.y, aim = out === "goal" ? (ky > 40 ? 36.9 + rnd() * 1.3 : 41.8 + rnd() * 1.3) : out === "saved" ? clamp(ky + (rnd() - .5) * 3, 36.6, 43.4) : (rnd() < .5 ? 34.5 - rnd() * 3 : 45.5 + rnd() * 3);
    const last = G.move && G.move[G.move.length - 1], chain = (G.move || []).slice();
    if (!last || last.no !== h.no || hyp(last.x - h.x, last.y - h.y) > 1) chain.push({ x: h.x, y: h.y, no: h.no, t: G.t });
    G.shotInfo = { who: h, xg, out, aim, t: G.t, from: { x: h.x, y: h.y }, k: { x: oppGK.x, y: oppGK.y }, parts, chain }; G.mode = "shot"; G.holder = null;
    G.dive = { k: oppGK, ty: out === "goal" ? clamp(ky + (aim > ky ? -1 : 1) * 2.5, 35, 45) : out === "saved" ? aim : ky + (aim > ky ? 1.5 : -1.5), t: 0 };
    const arc = out === "wide" && rnd() < .5 ? 3.2 : 1.1; G.shotInfo.arc = arc; G.shotInfo.diveTo = G.dive.ty;
    kick(out === "wide" ? 123 : 121.4, aim, 60, arc);
    say(`${tag(h)} shoots!`);
  }
  function shotLands() {
    const S = G.shotInfo;
    if (S.out === "goal") {
      G.goals++; hud(); G.net = 1; G.shake = reduce ? 0 : 9; flash("GOAL!"); burst(120, S.aim, 1.5, 90, ["#c8ff3a", "#ffffff", "#ffc53d"], 1.2);
      say(`GOAL! ${tag(S.who)} scores. In real matches, chances like that go in ${oneIn(S.xg)} (xG ${S.xg.toFixed(2)}).`);
      const s = S.who, crew = [s, ...MINE.filter(p => p !== s && p !== myGK).sort((a, b) => hyp(a.x - s.x, a.y - s.y) - hyp(b.x - s.x, b.y - s.y)).slice(0, 3)];
      G.cele = { p: s, crew, fx: 110, fy: 76 };   // towards the camera, by the corner flag
      window.fjEvent && fjEvent("game-goal");
      const goalT = G.t;
      dead(1.6, () => { if (reduce) return showAna(S); startReplay(S.t - .9, goalT + .5); });
    } else if (S.out === "saved") {
      ball.x = oppGK.x - .8; ball.y = oppGK.y; ball.h = .8; burst(oppGK.x, oppGK.y, 1, 12, ["#ffffff", "#9fb3a6"], .5);
      const near = MINE.filter(p => p !== myGK && p.x > 96).sort((a, b) => hyp(a.x - 112, a.y - 40) - hyp(b.x - 112, b.y - 40))[0];
      if (near && rnd() < .6) { say(`Parried! The rebound drops to ${tag(near)}. Shoot again!`); G.mode = "loose"; G.target = near; kick(clamp(near.x + 1, 100, 114), clamp(near.y, 30, 50), 20, 1); }
      else { say(`Saved! Real chances like that go in ${oneIn(S.xg)}. Get closer, into the brightest glow, for an easier finish.`); dead(1.8, () => restart(MINE[2], "Their keeper clears, and #2 brings it down. Build again.")); }
    } else {
      say(`Just wide! Real chances like that go in ${oneIn(S.xg)}. The closer you get, the better.`);
      dead(1.8, () => restart(MINE[2], "Goal kick to them, straight back to #2. Build again."));
    }
  }
  function dead(t, then) { G.mode = "dead"; G.deadT = t; G.after = then; G.holder = null; }
  function restart(who, line) {
    G.dive = null; G.cele = null; G.runner = null; G.cut = null; G.target = null; G.carry = null; G.replay = null; sec.classList.remove("g-replaying");
    if (who === kickTaker) { MINE.forEach(p => { p.x = p.bx - 6; p.y = p.by; }); OPP.forEach(o => { o.x = o.bx + 2; o.y = o.by; }); kickTaker.x = 56; kickTaker.y = 40; }
    G.mode = "play"; G.holder = who; ball.x = who.x + 1; ball.y = who.y; ball.t = 1; ball.h = 0; present(who, false); touch(who, true); hideAna();
    say(line || "Your ball. Tap a teammate to pass.");
  }

  // ── slow-motion replay ────────────────────────────────────────────────────
  function snap() { G.rec.push({ t: G.t, p: ALL.map(q => [q.x, q.y, q.ph, q.spd, q.face]), b: [ball.x, ball.y, ball.h, ball.spin], dv: G.dive ? G.dive.t : -1 }); while (G.rec.length && G.t - G.rec[0].t > 4.5) G.rec.shift(); }
  function startReplay(t0, t1) {
    const fr = G.rec.filter(f => f.t >= t0 && f.t <= t1); if (fr.length < 10) return showAna(G.shotInfo);
    G.replay = { fr, i: 0, rt: fr[0].t, end: fr[fr.length - 1].t, dive: G.shotInfo && G.shotInfo.out === "goal" ? { k: oppGK, ty: G.dive ? G.dive.ty : oppGK.y } : null };
    G.mode = "replay"; sec.classList.add("g-replaying"); say("Replay. Watch it again, in slow motion.");
  }
  function stepReplay(dt) {
    const R = G.replay; R.rt += dt * .38;
    while (R.i < R.fr.length - 2 && R.fr[R.i + 1].t < R.rt) R.i++;
    const a = R.fr[R.i], b = R.fr[R.i + 1] || a, u = b.t > a.t ? clamp((R.rt - a.t) / (b.t - a.t), 0, 1) : 0;
    ALL.forEach((q, k) => { const A = a.p[k], Bq = b.p[k]; q.x = lerp(A[0], Bq[0], u); q.y = lerp(A[1], Bq[1], u); q.ph = lerp(A[2], Bq[2], u); q.spd = A[3]; q.face = A[4]; });
    ball.x = lerp(a.b[0], b.b[0], u); ball.y = lerp(a.b[1], b.b[1], u); ball.h = lerp(a.b[2], b.b[2], u); ball.spin = a.b[3];
    G.dive = a.dv >= 0 && R.dive ? { k: oppGK, ty: R.dive.ty, t: a.dv } : null;
    if (R.rt >= R.end) { G.replay = null; sec.classList.remove("g-replaying"); showAna(G.shotInfo); }
  }

  // ── goal analysis: the move and the shot drawn on the pitch, the numbers in a panel ──
  const ana = document.createElement("div"); ana.className = "g-ana"; ana.setAttribute("role", "dialog"); ana.setAttribute("aria-label", "Goal analysis"); sec.appendChild(ana);
  let anaT = 0;
  function skipReplay() { G.replay = null; sec.classList.remove("g-replaying"); showAna(G.shotInfo); }
  ana.addEventListener("keydown", e => { if (e.key === "Escape") { e.preventDefault(); playOn(); } });
  function hideAna() { if (!ana.classList.contains("show")) return; ana.classList.remove("show"); sec.classList.remove("g-analysing"); clearTimeout(anaT); }
  function playOn() { const had = ana.contains(document.activeElement); hideAna(); G.ana = null; restart(kickTaker, "Back to the centre. Go again whenever you like."); if (had) cv.focus({ preventScroll: true }); }
  function showAna(S) {
    if (!S) return restart(kickTaker);
    // freeze the players where they stood when the shot was struck
    const fr = G.rec.reduce((b, f) => !b || Math.abs(f.t - S.t) < Math.abs(b.t - S.t) ? f : b, null);
    if (fr) ALL.forEach((q, k) => { q.x = fr.p[k][0]; q.y = fr.p[k][1]; q.spd = 0; q.face = fr.p[k][4]; });
    oppGK.x = S.k.x; oppGK.y = S.k.y; ball.x = 120.6; ball.y = S.aim; ball.h = .6; G.dive = null; G.cele = null;
    G.mode = "analysis"; G.ana = S; G.holder = null; window.gameCloseCard(); $("g-goal").classList.remove("on");
    const P = S.parts, Rp = SD.p9 && SD.p9.results, m = v => (v * .9144).toFixed(1) + " m";
    const passes = S.chain.reduce((n, c, i) => n + (i && c.no !== S.chain[i - 1].no ? 1 : 0), 0), build = Math.max(0, S.t - S.chain[0].t);
    const kind = S.xg >= .3 ? "a big chance" : S.xg >= .12 ? "a good chance" : S.xg >= .05 ? "a half-chance" : "a long shot";
    const route = S.chain.filter((c, i) => !i || c.no !== S.chain[i - 1].no).map(c => "#" + (+c.no)).join(" → ");
    const cov = P.covered == null ? null : Math.round(P.covered * 100), realCov = Rp && Rp.gk_means && Math.round(Rp.gk_means.covered.mean * 100);
    const gap = Math.abs(S.aim - S.k.y);
    ana.innerHTML = `<button class="x" type="button" aria-label="Close the analysis">✕</button>
      <div class="k">Goal analysis · ${tag(S.who)}</div>
      <h3>${route} → <em>Goal</em></h3>
      <div class="ga">${[[S.xg.toFixed(2), "xG (my shot model)"], [m(P.dist), "Distance"], [Math.round(P.angle * 180 / Math.PI) + "°", "Angle to the posts"],
        [cov == null ? "-" : cov + "%", "Goal the keeper covered"], [passes, passes === 1 ? "Pass in the move" : "Passes in the move"], [build.toFixed(1) + " s", "Build-up"]]
        .map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join("")}</div>
      <p>It was ${kind}: in real matches, shots like this go in <b>${oneIn(S.xg)}</b>. Their keeper stood ${m(P.off_line)} off his line${cov == null ? "" : ` and covered ${cov}% of the goal${realCov ? ` (real keepers average ${realCov}%)` : ""}`}, and you placed it ${m(gap)} from him.</p>
      <p class="ga-data"><b>The model:</b> trained on ${Rp ? Rp.n_used.toLocaleString("en-GB") : "21,545"} real StatsBomb shots, and it knows where the keeper stood. <a href="matches/09-goalkeeper-position">See Project 09 →</a></p>
      <div class="ga-key"><span><i class="mv"></i>The move</span><span><i class="sh"></i>The shot</span><span><i class="an"></i>Angle to the posts</span><span><i class="kp"></i>Keeper</span></div>
      <button class="btn lime ga-go" type="button">Play on ▶</button>`;
    ana.querySelector(".x").addEventListener("click", playOn); ana.querySelector(".ga-go").addEventListener("click", playOn);
    ana.classList.add("show"); sec.classList.add("g-analysing"); ana.scrollTop = 0; setTimeout(() => { const b = ana.querySelector(".ga-go"); b && b.focus({ preventScroll: true }); }, 60);
    clearTimeout(anaT); anaT = setTimeout(() => { if (G.mode === "analysis" && !ana.matches(":hover, :focus-within")) playOn(); }, 30000);
    say(`Goal analysis: the dashed line is the move, the arrow is the shot. Press Play on when you are ready.`);
    window.fjEvent && fjEvent("game-goal-analysis");
  }
  function drawAna(t) {   // on the grass: angle cone, the move, the keeper; in the air: the shot
    const S = G.ana; if (!S) return;
    const P = (x, y, z) => proj(x, y, z || 0), line = (pts, col, w, dash) => { cx.strokeStyle = col; cx.lineWidth = w; cx.setLineDash(dash || []); cx.beginPath(); pts.forEach(([x, y], k) => k ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.stroke(); cx.setLineDash([]); };
    const f = S.from, a = P(f.x, f.y), p1 = P(120, 36), p2 = P(120, 44);
    cx.fillStyle = "rgba(200,255,58,.13)"; cx.beginPath(); cx.moveTo(a[0], a[1]); cx.lineTo(p1[0], p1[1]); cx.lineTo(p2[0], p2[1]); cx.closePath(); cx.fill();
    line([a, p1], "rgba(200,255,58,.45)", 1.5, [3, 4]); line([a, p2], "rgba(200,255,58,.45)", 1.5, [3, 4]);
    const ch = S.chain;
    for (let i = 1; i < ch.length; i++) { const A = ch[i - 1], B = ch[i], seg = []; for (let k = 0; k <= 12; k++) { const u = k / 12; seg.push(P(lerp(A.x, B.x, u), lerp(A.y, B.y, u))); } line(seg, "#c8ff3a", 3, [9, 6]); }
    ch.forEach((c, i) => { if (i && c.no === ch[i - 1].no) return; const [x, y] = P(c.x, c.y); cx.fillStyle = "#08130c"; cx.strokeStyle = "#c8ff3a"; cx.lineWidth = 2; cx.beginPath(); cx.arc(x, y, 11, 0, 7); cx.fill(); cx.stroke();
      cx.fillStyle = "#c8ff3a"; cx.font = `800 13px "Big Shoulders Display", sans-serif`; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(String(+c.no), x, y + 1); });
    const k0 = P(S.k.x, S.k.y), k1 = P(S.k.x, S.diveTo); line([k0, k1], "#ffb020", 2.5, [5, 4]);
    cx.fillStyle = "#ffb020"; cx.beginPath(); cx.arc(k0[0], k0[1], 6, 0, 7); cx.fill();
    const [, , s0] = P(f.x, f.y), rr = s0 * (1.2 + S.xg * 7) * (reduce ? 1 : 1 + Math.sin(t * 3) * .05);
    cx.strokeStyle = "rgba(200,255,58,.9)"; cx.lineWidth = 2.5; ell(a[0], a[1], rr, rr * .36); cx.stroke();
  }
  function drawAnaShot() {
    const S = G.ana; if (!S) return; const f = S.from, pts = [];
    for (let k = 0; k <= 24; k++) { const u = k / 24; pts.push(proj(lerp(f.x, 120.3, u), lerp(f.y, S.aim, u), Math.sin(Math.PI * u) * S.arc + u * .9)); }
    cx.strokeStyle = "rgba(0,0,0,.5)"; cx.lineWidth = 7; cx.lineCap = "round"; cx.beginPath(); pts.forEach(([x, y], k) => k ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.stroke();
    cx.strokeStyle = "#ffffff"; cx.lineWidth = 3.5; cx.beginPath(); pts.forEach(([x, y], k) => k ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.stroke();
    const [ex, ey] = pts[24], [qx, qy] = pts[21], ang = Math.atan2(ey - qy, ex - qx);
    cx.fillStyle = "#ffffff"; cx.beginPath(); cx.moveTo(ex, ey); cx.lineTo(ex - 14 * Math.cos(ang - .45), ey - 14 * Math.sin(ang - .45)); cx.lineTo(ex - 14 * Math.cos(ang + .45), ey - 14 * Math.sin(ang + .45)); cx.fill();
    const [bx, by, bs] = proj(f.x, f.y); bubble(bx, by - bs * 4.6 - 16, `xG ${S.xg.toFixed(2)} · ${oneIn(S.xg)}`, "#c8ff3a");
  }

  // ── per-frame update ──────────────────────────────────────────────────────
  function update(dt) {
    G.t += dt; G.idle += dt; G.shout = Math.max(0, (G.shout || 0) - dt);
    // camera: follow the ball, dolly in at the start, push in during replays
    const half = (W - LEFT) / 2 / (proj(0, ball.y)[2] / CAM.z) / CAM.z;
    const focus = G.mode === "analysis" && G.ana ? Math.max(G.ana.from.x, 120 - half * 1.25) : ball.x + (G.mode === "replay" ? 4 : 6);
    const wantX = clamp(focus, half - 8, 128 - half);
    CAM.x += (wantX - CAM.x) * Math.min(1, dt * (G.mode === "replay" ? 3 : 1.8));
    const wantZ = G.mode === "replay" ? 1.6 : 1;
    CAM.z += (wantZ - CAM.z) * Math.min(1, dt * (G.t < 3 ? .9 : 2.2));
    const anchor = G.mode === "replay" ? Hy + HC * F / (YC - ball.y) : Vy;
    CAM.a += (anchor - CAM.a) * Math.min(1, dt * 2.5);
    if (G.mode === "replay") { stepReplay(dt); tail(dt); return; }
    if (G.mode === "analysis") { tail(dt); return; }
    shape(dt);
    if (ball.t < 1) {
      ball.t = Math.min(1, ball.t + dt / ball.dur);
      const e = G.mode === "shot" ? ball.t : 1 - Math.pow(1 - ball.t, 1.7);
      ball.x = ball.fx + (ball.tx - ball.fx) * e; ball.y = ball.fy + (ball.ty - ball.fy) * e; ball.h = Math.sin(Math.PI * ball.t) * ball.arc;
      ball.spin += dt * 18;
      if ((G.mode === "pass" || G.mode === "loose") && G.target) steer(G.target, ball.tx - 1, ball.ty, G.mode === "loose" ? 10 : 5, dt);
      if (G.mode === "pass" && G.cut) steer(G.cut, ball.tx, ball.ty, 12, dt);
      if (ball.t >= 1) {
        if (G.mode === "pass") { if (G.target) receive(G.target); else { const at = { x: ball.x, y: ball.y }; burst(at.x, at.y, .3, 8, ["#ff6b6b", "#ffffff"], .4); recover(at); } }
        else if (G.mode === "loose") { const m = G.target; G.target = null; G.mode = "play"; G.holder = m; touch(m, G.moveReset); G.moveReset = false; const fresh = sign(m); present(m, fresh); if (!fresh && !/rebound/i.test($("g-say").textContent)) say(`${tag(m)} wins it straight back. Try a lime lane.`); }
        else if (G.mode === "shot") shotLands();
      }
    }
    if (G.dive) { G.dive.t += dt; const k = G.dive.k, d = G.dive.ty - k.y; if (G.dive.t > .12) k.y += Math.sign(d) * Math.min(Math.abs(d), 22 * dt); }
    if (G.mode === "play" && G.holder) {
      const h = G.holder;
      if (G.carry) { steer(h, G.carry.x, G.carry.y, 12, dt); if (hyp(G.carry.x - h.x, G.carry.y - h.y) < .4) { G.carry = null; receive(h); } }
      else h.spd *= .85;
      const off = .75; ball.x = h.x + Math.cos(h.face) * off; ball.y = h.y + Math.sin(h.face) * off * .6 + .25; ball.h = 0; ball.spin += h.spd * dt * .8;
      if (G.idle > 9 && G.passes < 2) say("Tap any teammate to pass. Each one shows you one of my eleven studies.");
    }
    if (G.mode === "dead") { G.deadT -= dt; if (G.deadT <= 0) { const f = G.after; G.after = null; f && f(); } }
    const want = G.holder && G.holder.x > 58 && G.mode === "play" ? 1 : G.mode === "shot" || G.mode === "loose" ? G.heatA : 0;
    G.heatA += (want - G.heatA) * Math.min(1, dt * 3);
    G.heatT -= dt; if (G.heatT <= 0) { heat(); G.heatT = .25; }
    snap(); tail(dt);
  }
  function tail(dt) {
    G.net = Math.max(0, G.net - dt * .7); G.shake = Math.max(0, G.shake - dt * 16);
    for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.g * dt; q.vx *= .97; if (q.star) q.vy *= .97; q.rot += q.vr * dt; q.life -= dt * (q.star ? 1.6 : .75); if (q.life <= 0) parts.splice(i, 1); }
  }

  // ── drawing ───────────────────────────────────────────────────────────────
  const KIT = {
    met: { shirt: "#a8dc1e", hi: "#e9ff9a", trim: "rgba(10,30,10,.5)", sleeve: "#93c816", shorts: "#0e1b12", sock: "#c8ff3a", num: "#0a1a0c" },
    new: { shirt: "#1b3626", hi: "#36624a", trim: "#c8ff3a", sleeve: "#183222", shorts: "#0e1b12", sock: "#24402f", num: "#c8ff3a" },
    gk: { shirt: "#f29a10", hi: "#ffd685", trim: "rgba(40,20,0,.5)", sleeve: "#d98a0c", shorts: "#1a1408", sock: "#f29a10", num: "#1a1005" },
    gkNew: { shirt: "#3a2a0c", hi: "#6b5021", trim: "#ffb020", sleeve: "#30230a", shorts: "#1a1408", sock: "#3a2a0c", num: "#ffb020" },
    opp: { shirt: "#cf3a31", hi: "#ff8478", trim: "rgba(255,255,255,.45)", sleeve: "#b42f27", shorts: "#f2f2f2", sock: "#cf3a31", num: "#fff" },
    oppGk: { shirt: "#2384de", hi: "#86c8ff", trim: "rgba(255,255,255,.5)", sleeve: "#1d72c2", shorts: "#0f2a45", sock: "#2384de", num: "#fff" },
    fj: { shirt: "#0e1712", hi: "#3a5243", trim: "#c8ff3a", sleeve: "#0e1712", shorts: "#0e1712", sock: "#0e1712", num: "#c8ff3a" }
  };
  function ell(x, y, rx, ry) { cx.beginPath(); cx.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, 7); }
  function limb(x1, y1, x2, y2, w, col) { cx.strokeStyle = col; cx.lineWidth = w; cx.lineCap = "round"; cx.beginPath(); cx.moveTo(x1, y1); cx.lineTo(x2, y2); cx.stroke(); }
  function figure(p, kit, num, k) {
    const [sx, sy, s] = proj(p.x, p.y), u = s * 1.4 * (k || 1);
    if (sx < -60 || sx > W + 60) return null;
    const diving = G.dive && G.dive.k === p && G.dive.t > .12 && G.dive.t < 1.8;
    const run = clamp(p.spd / 8, 0, 1), sw = reduce ? 0 : Math.sin(p.ph * 2) * run, dir = Math.cos(p.face) >= 0 ? 1 : -1, bob = reduce ? 0 : Math.abs(sw) * u * .08;
    cx.fillStyle = "rgba(0,0,0,.38)"; ell(sx + u * .25, sy + u * .05, u * (diving ? 1.6 : .8), u * .26); cx.fill();
    cx.save(); cx.translate(sx, sy);
    if (diving) { const side = G.dive.ty > p.y ? 1 : -1; cx.translate(0, -u * .6); cx.rotate(side * 1.25); cx.translate(0, u * .6); }
    cx.translate(0, -bob);
    [[-1, sw], [1, -sw]].forEach(([side, ph]) => { const fx = side * u * .2 + ph * u * .38 * dir, fy = -Math.max(0, ph) * u * .22;
      limb(side * u * .17, -u * 1.0, fx, fy - u * .1, u * .26, kit.sock); cx.fillStyle = "#0d1210"; ell(fx + dir * u * .08, fy - u * .04, u * .2, u * .11); cx.fill(); });
    cx.fillStyle = kit.shorts; cx.beginPath(); cx.roundRect ? cx.roundRect(-u * .4, -u * 1.3, u * .8, u * .42, u * .1) : cx.rect(-u * .4, -u * 1.3, u * .8, u * .42); cx.fill();
    const point = p.fj && G.shout > 0 && !reduce ? (ball.x > p.x ? 1 : -1) : 0;
    [[-1, -sw], [1, sw]].forEach(([side, ph]) => { let hx = side * u * .58 + ph * u * .3 * dir, hy = -u * 1.42;
      if (side === point) { const wave = Math.sin(G.t * 9) * u * .08; hx = side * u * 1.05; hy = -u * 2.7 + wave; }
      limb(side * u * .44, -u * 2.05, hx, hy, u * .22, kit.sleeve); cx.fillStyle = p.skin; ell(hx, hy + u * .04, u * .11, u * .11); cx.fill(); });
    const gr = cx.createLinearGradient(-u * .5, -u * 2.2, u * .5, -u * 1.2); gr.addColorStop(0, kit.hi); gr.addColorStop(1, kit.shirt);
    cx.fillStyle = gr; cx.beginPath(); cx.roundRect ? cx.roundRect(-u * .5, -u * 2.2, u, u * .98, [u * .3, u * .3, u * .14, u * .14]) : cx.rect(-u * .5, -u * 2.2, u, u * .98); cx.fill();
    cx.strokeStyle = kit.trim; cx.lineWidth = Math.max(1, u * .07); cx.stroke();
    if (num && u > 7) { cx.fillStyle = kit.num; cx.font = `800 ${Math.round(u * .64)}px "Big Shoulders Display", sans-serif`; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(num, 0, -u * 1.66); }
    cx.fillStyle = p.skin; ell(0, -u * 2.55, u * .34, u * .36); cx.fill();
    cx.fillStyle = p.hair; cx.beginPath(); cx.ellipse(-dir * u * .04, -u * 2.66, u * .35, u * .27, 0, Math.PI, Math.PI * 2); cx.fill();
    cx.beginPath(); cx.arc(-dir * u * .18, -u * 2.58, u * .2, 0, 7); cx.fill();
    cx.restore();
    return [sx, sy, u];
  }
  // me: a touchline manager, facing the pitch (his back to the camera). Dark jacket with lime trim, the quiff, sunglasses, stubble.
  const CK = { top: "#14181c", hi: "#2a3138", trim: "#c8ff3a", legs: "#1b1f24", shoe: "#0b0d0f", skin: "#c8916a", skinD: "#a8724f", hair: "#15100c", hairHi: "#4a3a2e" };
  function coachFig(p, k) {
    const [sx, sy, s] = proj(p.x, p.y), u = s * 1.4 * (k || 1);
    if (sx < -60 || sx > W + 60) return null;
    const run = clamp(p.spd / 4, 0, 1), sw = reduce ? 0 : Math.sin(p.ph * 2) * run, bob = reduce ? 0 : Math.abs(sw) * u * .06;
    const point = G.shout > 0 && !reduce ? (ball.x > p.x ? 1 : -1) : 0, wave = point ? Math.sin(G.t * 9) * u * .07 : 0;
    cx.fillStyle = "rgba(0,0,0,.4)"; ell(sx, sy + u * .04, u * .75, u * .22); cx.fill();
    cx.save(); cx.translate(sx, sy - bob);
    [-1, 1].forEach(d => { const lift = Math.max(0, d * sw) * u * .16; limb(d * u * .17, -u * 1.25, d * u * .2, -u * .14 - lift, u * .3, CK.legs); cx.fillStyle = CK.shoe; ell(d * u * .24, -u * .06 - lift, u * .2, u * .1); cx.fill(); });
    const arm = (d, up) => {
      const ax = d * u * .48, ay = -u * 2.08, ex = up ? d * u * .95 : d * u * .62, ey = up ? -u * 2.5 + wave : -u * 1.6, hx = up ? d * u * 1.2 : d * u * .6, hy = up ? -u * 2.95 + wave : -u * 1.18;
      limb(ax, ay, ex, ey, u * .26, CK.top); limb(ex, ey, hx, hy, u * .23, CK.top); cx.fillStyle = CK.skin; ell(hx, hy, u * .11, u * .12); cx.fill();
    };
    arm(-1, point === -1); arm(1, point === 1);
    const g = cx.createLinearGradient(-u * .5, -u * 2.2, u * .5, -u * 1.1); g.addColorStop(0, CK.hi); g.addColorStop(1, CK.top);
    cx.fillStyle = g; cx.beginPath();
    cx.moveTo(-u * .52, -u * 2.0); cx.quadraticCurveTo(-u * .5, -u * 2.2, -u * .25, -u * 2.22); cx.lineTo(u * .25, -u * 2.22); cx.quadraticCurveTo(u * .5, -u * 2.2, u * .52, -u * 2.0);
    cx.lineTo(u * .44, -u * 1.15); cx.lineTo(-u * .44, -u * 1.15); cx.closePath(); cx.fill();
    cx.strokeStyle = "rgba(0,0,0,.35)"; cx.lineWidth = Math.max(1, u * .04); cx.stroke();
    // collar and the name across the back
    cx.fillStyle = CK.hi; cx.beginPath(); cx.roundRect ? cx.roundRect(-u * .24, -u * 2.3, u * .48, u * .14, u * .05) : cx.rect(-u * .24, -u * 2.3, u * .48, u * .14); cx.fill();
    cx.strokeStyle = CK.trim; cx.lineWidth = Math.max(1, u * .04); cx.beginPath(); cx.moveTo(-u * .24, -u * 2.17); cx.lineTo(u * .24, -u * 2.17); cx.stroke();
    if (u >= 18) { cx.fillStyle = CK.trim; cx.font = `900 ${Math.max(7, Math.round(u * .3))}px "Big Shoulders Display", sans-serif`; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText("FAYEK", 0, -u * 1.9); }
    cx.strokeStyle = CK.trim; cx.lineWidth = Math.max(1, u * .035); cx.beginPath(); cx.moveTo(-u * .44, -u * 1.24); cx.lineTo(u * .44, -u * 1.24); cx.stroke();
    // neck, ears, the back of the head: the quiff on top, faded short at the back
    const hy = -u * 2.66;
    cx.fillStyle = CK.skinD; cx.fillRect(-u * .13, -u * 2.4, u * .26, u * .16);
    cx.fillStyle = CK.skin; ell(-u * .35, hy + u * .03, u * .07, u * .1); cx.fill(); ell(u * .35, hy + u * .03, u * .07, u * .1); cx.fill();
    cx.fillStyle = CK.skinD; ell(0, hy, u * .34, u * .4); cx.fill();
    cx.save(); ell(0, hy, u * .34, u * .4); cx.clip();
    cx.fillStyle = "rgba(21,16,12,.55)"; cx.fillRect(-u * .4, hy - u * .1, u * .8, u * .34);
    cx.restore();
    cx.fillStyle = CK.hair; cx.beginPath();
    cx.moveTo(-u * .35, hy + u * .06);
    cx.bezierCurveTo(-u * .42, hy - u * .3, -u * .36, hy - u * .55, -u * .16, hy - u * .62);
    cx.bezierCurveTo(-u * .02, hy - u * .78, u * .3, hy - u * .8, u * .42, hy - u * .6);
    cx.bezierCurveTo(u * .48, hy - u * .45, u * .42, hy - u * .2, u * .35, hy + u * .06);
    cx.quadraticCurveTo(0, hy - u * .04, -u * .35, hy + u * .06);
    cx.fill();
    cx.strokeStyle = CK.hairHi; cx.lineWidth = Math.max(1, u * .035); cx.lineCap = "round";
    [[-.24, -.2, .02, -.66], [-.04, -.18, .22, -.7], [.14, -.16, .36, -.56]].forEach(([a, b, c, d]) => { cx.beginPath(); cx.moveTo(u * a, hy + u * b); cx.quadraticCurveTo(u * (a + c) / 2 - u * .05, hy + u * (b + d) / 2 - u * .06, u * c, hy + u * d); cx.stroke(); });
    cx.strokeStyle = "#050505"; cx.lineWidth = Math.max(1, u * .03); cx.beginPath(); cx.moveTo(-u * .37, hy - u * .04); cx.lineTo(-u * .3, hy - u * .02); cx.moveTo(u * .37, hy - u * .04); cx.lineTo(u * .3, hy - u * .02); cx.stroke();
    cx.restore();
    return [sx, sy, u];
  }
  function goalFrame(gx, s0) {   // posts 8 yards apart, 2.67 high, net 2 yards deep
    const dx = s0 > 0 ? 2.2 : -2.2, bul = s0 > 0 ? Math.sin(G.net * 16) * G.net * .9 : 0, P = (x, y, z) => proj(x, y, z);
    const pts = { a: P(gx, 36, 0), b: P(gx, 44, 0), at: P(gx, 36, 4.2), bt: P(gx, 44, 4.2), c: P(gx + dx + bul, 36.4, 0), d: P(gx + dx + bul, 43.6, 0), ct: P(gx + dx * .5 + bul, 36.4, 3.5), dt: P(gx + dx * .5 + bul, 43.6, 3.5) };
    cx.fillStyle = "rgba(255,255,255,.06)"; cx.beginPath(); [pts.at, pts.ct, pts.dt, pts.bt].forEach(([x, y], k) => k ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.closePath(); cx.fill();
    cx.beginPath(); [pts.ct, pts.c, pts.d, pts.dt].forEach(([x, y], k) => k ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.closePath(); cx.fill();
    cx.strokeStyle = "rgba(255,255,255,.28)"; cx.lineWidth = 1;
    for (let k = 0; k <= 8; k++) { const y = 36.4 + k * .9, A = P(gx + dx + bul * Math.sin(k / 8 * Math.PI), y, 0), Bt = P(gx + dx * .5 + bul * .5, y, 3.5), Ct = P(gx, y, 4.2); cx.beginPath(); cx.moveTo(A[0], A[1]); cx.lineTo(Bt[0], Bt[1]); cx.lineTo(Ct[0], Ct[1]); cx.stroke(); }
    for (let k = 1; k <= 3; k++) { const z = k * 1.05, A = P(gx + dx * (1 - z / 7) + bul, 36.4, z), Bt = P(gx + dx * (1 - z / 7) + bul, 43.6, z); cx.beginPath(); cx.moveTo(A[0], A[1]); cx.lineTo(Bt[0], Bt[1]); cx.stroke(); }
    const w = Math.max(2, pts.a[2] * .14); cx.strokeStyle = "#fff"; cx.lineWidth = w; cx.lineCap = "round";
    cx.beginPath(); cx.moveTo(...pts.a.slice(0, 2)); cx.lineTo(...pts.at.slice(0, 2)); cx.lineTo(...pts.bt.slice(0, 2)); cx.lineTo(...pts.b.slice(0, 2)); cx.stroke();
  }
  function label(sx, sy, text, col) {
    cx.font = `800 ${Math.max(12, Math.round(H * .02))}px "Big Shoulders Display", sans-serif`; cx.textAlign = "center"; cx.textBaseline = "alphabetic";
    cx.lineWidth = 4; cx.strokeStyle = "rgba(0,0,0,.85)"; cx.strokeText(text.toUpperCase(), sx, sy); cx.fillStyle = col || "#f2f6f1"; cx.fillText(text.toUpperCase(), sx, sy);
  }
  function bubble(x, y, text, bg, fg) {
    cx.font = `700 ${Math.max(11, Math.round(H * .018))}px "JetBrains Mono", monospace`; const w = cx.measureText(text).width + 22, h = Math.max(26, H * .038);
    const bx = clamp(x - w / 2, 4, W - w - 4);
    const rr = (o) => { cx.beginPath(); cx.roundRect ? cx.roundRect(bx - o, y - h / 2 - o + (o ? 3 : 0), w + o * 2, h + o * 2, h / 2 + o) : cx.rect(bx - o, y - h / 2 - o, w + o * 2, h + o * 2); };
    cx.fillStyle = "rgba(0,0,0,.45)"; rr(3); cx.fill(); cx.fillStyle = bg || "#c8ff3a"; rr(0); cx.fill();
    cx.fillStyle = fg || "#061006"; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(text, bx + w / 2, y + 1);
    return { x: bx, y: y - h / 2, w, h };
  }
  let shootBtn = null, chips = [];
  function draw(now) {
    const t = now / 1000;
    cx.save(); cx.imageSmoothingQuality = "low";
    if (G.shake > 0) cx.translate((rnd() - .5) * G.shake, (rnd() - .5) * G.shake);
    // night sky and floodlight haze
    const sky = cx.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#020504"); sky.addColorStop(1, "#06100a"); cx.fillStyle = sky; cx.fillRect(-20, -20, W + 40, H + 40);
    // the far stand: a wall rising behind the far touchline, with a little parallax
    { const [l, top] = proj(-60, -7, 16), [r, bot] = proj(180, -7, 0), off = (CAM.x * 6) % 1600;
      if (bot > -10) { cx.drawImage(crowdB, off, 0, Math.min(1600 - off, 900), 220, l, top, r - l, bot - top); }
      cx.fillStyle = "rgba(0,0,0,.35)"; cx.fillRect(l, top, r - l, (bot - top) * .25); }
    // floodlight glare along the stand roof
    cx.globalCompositeOperation = "lighter";
    [-20, 30, 90, 140].forEach(x => { const [sx, sy] = proj(x, -8, 22), gr = cx.createRadialGradient(sx, sy, 0, sx, sy, H * .5); gr.addColorStop(0, "rgba(255,250,220,.22)"); gr.addColorStop(1, "rgba(255,250,220,0)"); cx.fillStyle = gr; cx.fillRect(sx - H * .5, sy - H * .5, H, H); });
    cx.globalCompositeOperation = "source-over";
    // the pitch, strip by strip
    const step = 3, yTop = Math.max(0, proj(0, TY0)[1] - 2), yBot = H;
    for (let Y = Math.floor(yTop); Y < yBot; Y += step) {
      let y0 = rowY(Y), y1 = rowY(Y + step); if (y1 < TY0 || y0 > TY0 + TH || y0 < -1e8) continue;
      y0 = Math.max(TY0, y0); y1 = Math.min(TY0 + TH, y1); if (y1 <= y0) continue;
      const ym = (y0 + y1) / 2, xl = proj(TX0, ym)[0], xr = proj(TX0 + TW, ym)[0];
      cx.drawImage(texB, 0, (y0 - TY0) * TR, tex.width, Math.max(.5, (y1 - y0) * TR), xl, Y, xr - xl, step + .7);
      if (G.heatA > .02 && ym > 18 && ym < 60) {
        const gl = proj(88, ym)[0], gr2 = proj(120, ym)[0];
        cx.globalAlpha = G.heatA * (reduce ? 1 : .85 + Math.sin(t * 2.2) * .15); cx.drawImage(glow, 0, (y0 - 18) / 42 * 210, 160, Math.max(.5, (y1 - y0) / 42 * 210), gl, Y, gr2 - gl, step + .7); cx.globalAlpha = 1;
      }
    }
    // far advertising boards
    { const segs = ["READING THE GAME", "FAYEK MUBARRAT", "ELEVEN STUDIES", "OPEN DATA", "FAYEK MUBARRAT", "MATCHDAY 2026"];
      for (let k = 0; k < 7; k++) { const x0 = -6 + k * 19.5, [l, top] = proj(x0, -2.6, 1), [r, bot] = proj(x0 + 19.2, -2.6, 0); if (r < 0 || l > W) continue;
        cx.fillStyle = k % 2 ? "#c8ff3a" : "#0d2216"; cx.fillRect(l, top, r - l, bot - top);
        cx.fillStyle = k % 2 ? "#061006" : "#c8ff3a"; cx.font = `900 ${Math.max(7, Math.round((bot - top) * .62))}px "Big Shoulders Display", sans-serif`; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(segs[k % 6], (l + r) / 2, (top + bot) / 2 + 1); } }
    // passing lanes on the grass
    const h = G.holder, choosing = G.mode === "play" && h; let pick = null;
    if (choosing) {
      MINE.forEach(m => {
        if (m === h) return; const r = risk(h, m); m._risk = r.p;
        const hot = G.hover === m, mx = (h.x + m.x) / 2 - (m.y - h.y) * .1, my = (h.y + m.y) / 2 + (m.x - h.x) * .1;
        cx.strokeStyle = `rgba(${riskCol(r.p)},${hot ? .95 : .35})`; cx.lineWidth = hot ? 3.5 : 1.6; cx.setLineDash(hot ? [12, 7] : [4, 8]); cx.lineDashOffset = reduce ? 0 : -t * 28;
        cx.beginPath(); for (let k = 0; k <= 14; k++) { const u = k / 14, x = (1 - u) * (1 - u) * h.x + 2 * u * (1 - u) * mx + u * u * m.x, y = (1 - u) * (1 - u) * h.y + 2 * u * (1 - u) * my + u * u * m.y, [sx, sy] = proj(x, y); k ? cx.lineTo(sx, sy) : cx.moveTo(sx, sy); } cx.stroke(); cx.setLineDash([]);
        const [vx, vy] = proj(m.x, m.y), seen = vx > LEFT + 50 && vx < W - 50 && vy > T + 50 && vy < B && !(WIDE() && vx < 380 && vy < TTL + 60); m._seen = seen;
        if (seen && !signed.has(m.no) && (!pick || r.p < pick._risk)) pick = m;
      });
      if (!pick) MINE.forEach(m => { if (m !== h && m._seen && m.x > h.x && (!pick || m._risk < pick._risk)) pick = m; });
      const [sx, sy, s] = proj(h.x, h.y); cx.strokeStyle = "rgba(200,255,58,.95)"; cx.lineWidth = 3; ell(sx, sy, s * 1.1 + (reduce ? 0 : Math.sin(t * 5) * 2), s * .38); cx.stroke();
    }
    if (G.carry && G.mode === "play") { const [a, b, s] = proj(G.carry.x, G.carry.y); cx.strokeStyle = "rgba(255,255,255,.75)"; cx.lineWidth = 2; cx.setLineDash([4, 5]); ell(a, b, s * .7, s * .25); cx.stroke(); cx.setLineDash([]); }
    // everything that stands up, back to front: players, goals, FJ and the ball
    const items = ALL.map(p => ({ y: p.y, f: () => p.mine ? figure(p, p === myGK ? (signed.has(p.no) ? KIT.gk : KIT.gkNew) : (signed.has(p.no) ? KIT.met : KIT.new), String(+p.no)) : figure(p, p.gk ? KIT.oppGk : KIT.opp, "") }));
    items.push({ y: 40.2, f: () => goalFrame(120, 1) }, { y: 40.2, f: () => goalFrame(0, -1) });
    items.push({ y: ball.y + .01, f: () => {
      const [gx, gy, s] = proj(ball.x, ball.y, 0), [bx, by] = proj(ball.x, ball.y, ball.h), rb = Math.max(4, s * .5);
      cx.fillStyle = "rgba(0,0,0,.42)"; ell(gx + rb * .3, gy, rb * (1 - Math.min(.5, ball.h * .06)), rb * .4); cx.fill();
      const bg = cx.createRadialGradient(bx - rb * .35, by - rb * .35, rb * .1, bx, by, rb); bg.addColorStop(0, "#fff"); bg.addColorStop(1, "#c9d2cc");
      cx.fillStyle = bg; cx.beginPath(); cx.arc(bx, by - rb, rb, 0, 7); cx.fill(); cx.strokeStyle = "#0a120d"; cx.lineWidth = 1; cx.stroke();
      cx.fillStyle = "#1b241e"; for (let k = 0; k < 3; k++) { const a = ball.spin + k * 2.1, d = rb * .5 * Math.abs(Math.cos(ball.spin * .5 + k)); cx.beginPath(); cx.arc(bx + Math.cos(a) * d, by - rb + Math.sin(a) * d, rb * .26, 0, 7); cx.fill(); } } });
    if (G.mode === "analysis") drawAna(t);
    items.sort((a, b) => a.y - b.y).forEach(it => it.f());
    if (G.mode === "analysis") drawAnaShot();
    // labels and coaching
    if (h && G.mode === "play") { const [sx, sy] = proj(h.x, h.y); label(sx, sy + Math.max(18, H * .03), name(h), "#c8ff3a"); }
    if (G.hover && G.hover !== h && G.hover.mine) { const m = G.hover, [sx, sy, s] = proj(m.x, m.y); label(sx, sy + Math.max(18, H * .03), name(m)); if (choosing && m._risk != null) bubble(sx, sy - s * 4.3 - 16, `PASS RISK ${Math.round(m._risk * 100)}%`, `rgb(${riskCol(m._risk)})`); }
    chips = [];
    if (choosing) {
      let top = T + 26; const card = $("g-card");
      if (!WIDE() && card.classList.contains("show")) top = Math.max(top, card.getBoundingClientRect().bottom - sec.getBoundingClientRect().top + 24);
      const lo = LEFT + 6, hi = W - 6, want = [];
      MINE.forEach(m => { if (m === h) return; const [sx, sy, s] = proj(m.x, m.y); if (sx < lo || sx > hi) want.push({ m, left: sx < lo, y: clamp(sy - s * 2, top, B - 26) }); });
      [true, false].forEach(side => {   // keep markers on one side apart, and above the coach's badge where they would meet
        const col = want.filter(c => c.left === side).sort((a, b) => a.y - b.y), mx = side ? lo + 20 : hi - 20;
        const floor = coachBox && mx + 24 > coachBox.x && mx - 24 < coachBox.x + coachBox.w ? Math.min(B - 26, coachBox.y - 26) : B - 26;
        const ceil = side && WIDE() ? Math.max(top, TTL + 22) : top;   // the corner text sits above the left markers
        col.forEach(c => { c.y = clamp(c.y, ceil, floor); });
        col.forEach((c, k) => { if (k) c.y = Math.max(c.y, col[k - 1].y + 46); });
        for (let k = col.length - 1; k >= 0; k--) { const lim = k === col.length - 1 ? floor : col[k + 1].y - 46; if (col[k].y > lim) col[k].y = lim; }
      });
      want.forEach(({ m, left, y }) => {
        const x = left ? lo + 20 : hi - 20, met = signed.has(m.no), col = `rgb(${riskCol(m._risk || 0)})`;
        const sel = G.hover === m; cx.fillStyle = sel ? "#1b3a26" : "rgba(4,10,6,.9)"; cx.strokeStyle = sel ? "#ffffff" : col; cx.lineWidth = sel ? 4 : 2.5; cx.beginPath(); cx.arc(x, y, 20, 0, 7); cx.fill(); cx.stroke();
        cx.fillStyle = col; cx.beginPath(); const d = left ? -1 : 1; cx.moveTo(x + d * 29, y); cx.lineTo(x + d * 21, y - 7); cx.lineTo(x + d * 21, y + 7); cx.fill();
        cx.fillStyle = met ? "#c8ff3a" : "#f2f6f1"; cx.font = `800 17px "Big Shoulders Display", sans-serif`; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(String(+m.no), x, y + 1);
        chips.push({ m, x, y });
      });
    }
    shootBtn = null;
    const xgNow = h && G.mode === "play" && hyp(120 - h.x, 40 - h.y) <= 40 ? xgOf(h, oppGK) : 0;
    if (xgNow >= .02 && h.x > 78) {
      const [sx, sy, s] = proj(h.x, h.y), good = xgNow >= .06;
      shootBtn = bubble(sx, sy - s * 4.3 - 18 + (reduce ? 0 : Math.sin(t * 5) * 2), `⚽ SHOOT · xG ${xgNow.toFixed(2)}`, good ? "#c8ff3a" : "#ffc53d");
      const [gx, gy] = proj(120, 40, 2.1), rr = Math.max(16, proj(120, 40)[2] * 3.4) + (reduce ? 0 : Math.sin(t * 6) * 3);
      cx.strokeStyle = good ? "#c8ff3a" : "rgba(255,197,61,.8)"; cx.lineWidth = 3; ell(gx, gy, rr * .5, rr * .9); cx.stroke();
    } else if (choosing && pick && (G.passes < 3 || G.idle > 6)) { const [sx, sy, s] = proj(pick.x, pick.y); bubble(sx, sy - s * 4.3 - 18 + (reduce ? 0 : Math.sin(t * 5) * 3), "👆 TAP TO PASS"); }
    parts.forEach(q => { cx.globalAlpha = Math.max(0, Math.min(1, q.life)); cx.fillStyle = q.col;
      if (q.star) { cx.beginPath(); cx.arc(q.x, q.y, q.s * q.life, 0, 7); cx.fill(); }
      else { cx.save(); cx.translate(q.x, q.y); cx.rotate(q.rot); cx.fillRect(-q.s / 2, -q.s * .8, q.s, q.s * 1.6); cx.restore(); } });
    cx.globalAlpha = 1;
    cx.restore();
    // broadcast finish: vignette, the left column's shade, letterbox during replays
    const vg = cx.createRadialGradient(Vx, Vy, Math.min(W, H) * .35, Vx, Vy, Math.max(W, H) * .8); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.5)"); cx.fillStyle = vg; cx.fillRect(0, 0, W, H);
    if (LEFT) { const lg = cx.createLinearGradient(0, 0, LEFT + 80, 0); lg.addColorStop(0, "rgba(3,7,5,.94)"); lg.addColorStop(.75, "rgba(3,7,5,.8)"); lg.addColorStop(1, "rgba(3,7,5,0)"); cx.fillStyle = lg; cx.fillRect(0, 0, LEFT + 80, H); }
    coach(t);
    const lb = G.mode === "replay" ? H * .06 : 0; G.lb = (G.lb || 0) + (lb - (G.lb || 0)) * .15;
    if (G.lb > .5) { cx.fillStyle = "#000"; cx.fillRect(0, 0, W, NAVB + G.lb); cx.fillRect(0, TICK - G.lb, W, H - TICK + G.lb); }
  }

  // the coach: a spotlight on the touchline, a bigger figure, and a badge with my photo
  let coachBox = null;
  function coach(t) {
    if (G.mode === "analysis") { coachBox = null; return; }   // the panel sits where he stands
    const [sx, sy, s] = proj(FJ.x, FJ.y), talk = G.shout > 0, hot = G.hover === FJ;
    if (sx < -80 || sx > W + 80) { coachBox = null; return; }
    cx.save(); cx.globalCompositeOperation = "lighter";
    const R = s * 5, gl = cx.createRadialGradient(sx, sy, 0, sx, sy, R); gl.addColorStop(0, "rgba(220,255,140,.34)"); gl.addColorStop(1, "rgba(200,255,58,0)");
    cx.fillStyle = gl; cx.save(); cx.translate(sx, sy); cx.scale(1, .36); cx.beginPath(); cx.arc(0, 0, R, 0, 7); cx.restore(); cx.fill();
    const beam = cx.createLinearGradient(0, sy - s * 9, 0, sy); beam.addColorStop(0, "rgba(255,255,230,0)"); beam.addColorStop(1, "rgba(255,255,230,.12)");
    cx.fillStyle = beam; cx.beginPath(); cx.moveTo(sx - s * .6, sy - s * 9); cx.lineTo(sx + s * .6, sy - s * 9); cx.lineTo(sx + s * 2.6, sy); cx.lineTo(sx - s * 2.6, sy); cx.fill();
    cx.restore();
    cx.strokeStyle = `rgba(200,255,58,${.55 + (reduce ? 0 : Math.sin(t * 4) * .3)})`; cx.lineWidth = 2.5; ell(sx, sy, s * 2.2, s * .75); cx.stroke();
    const fig = coachFig(FJ, WIDE() ? 1.3 : 1);
    if (!fig || G.mode === "replay" || G.mode === "analysis") { coachBox = null; return; }   // off the edge, or a replay: no badge
    const u = fig[2];
    // the badge
    fs = Math.max(16, Math.round(H * .024)), small = Math.max(11, Math.round(H * .016));
    cx.font = `900 ${fs}px "Big Shoulders Display", sans-serif`; const w1 = cx.measureText("COACH FAYEK").width;
    cx.font = `600 ${small}px "JetBrains Mono", monospace`; const nar = !WIDE(), sub = hot ? (nar ? "My card ↗" : "Open my player card ↗") : (nar ? "Tap: my card" : "Tap for my player card"), w2 = cx.measureText(sub).width;
    const bw = Math.max(w1, w2) + 36, bh = fs + small + 22, bob = reduce ? 0 : Math.sin(t * 2.4) * 2;
    const bx = clamp(sx - bw / 2, 6, W - bw - 6), by = sy - u * 3.55 - bh - 10 + bob;
    cx.fillStyle = "rgba(0,0,0,.45)"; cx.beginPath(); cx.roundRect ? cx.roundRect(bx - 2, by + 2, bw + 4, bh + 4, bh / 2) : cx.rect(bx, by, bw, bh); cx.fill();
    cx.fillStyle = "#08130c"; cx.strokeStyle = talk || hot ? "#ffffff" : "#c8ff3a"; cx.lineWidth = 2;
    cx.beginPath(); cx.roundRect ? cx.roundRect(bx, by, bw, bh, bh / 2) : cx.rect(bx, by, bw, bh); cx.fill(); cx.stroke();
    cx.beginPath(); cx.moveTo(sx - 7, by + bh); cx.lineTo(sx, by + bh + 9); cx.lineTo(sx + 7, by + bh); cx.closePath(); cx.fillStyle = talk || hot ? "#ffffff" : "#c8ff3a"; cx.fill();
    const ax = bx + 18, ay = by + bh / 2;
    cx.textAlign = "left"; cx.textBaseline = "alphabetic";
    cx.fillStyle = "#ffffff"; cx.font = `900 ${fs}px "Big Shoulders Display", sans-serif`; cx.fillText("COACH FAYEK", ax, ay - 1);
    cx.fillStyle = "#c8ff3a"; cx.font = `600 ${small}px "JetBrains Mono", monospace`; cx.fillText(sub, ax, ay + small + 3);
    coachBox = { x: bx, y: by, w: bw, h: bh + 10 };
  }

  // ── input ─────────────────────────────────────────────────────────────────
  function pick(sx, sy) { if (coachBox && sx >= coachBox.x && sx <= coachBox.x + coachBox.w && sy >= coachBox.y && sy <= coachBox.y + coachBox.h) return FJ;
    { const [fx, fy, fs] = proj(FJ.x, FJ.y); if (hyp(fx - sx, fy - fs * 2.6 - sy) < Math.max(30, fs * 3)) return FJ; }
    const c = chips.find(c => hyp(c.x - sx, c.y - sy) < 28); if (c) return c.m; let b = null, bd = Math.max(26, H * .04);
    MINE.forEach(m => { const [px, py, s] = proj(m.x, m.y), d = hyp(px - sx, py - s * 2.1 - sy); if (d < Math.max(bd, s * 2.4) && d < (b ? b.d : 1e9)) b = { m, d }; }); return b && b.m; }
  cv.addEventListener("pointerdown", e => {
    const r = cv.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top;
    const m0 = pick(sx, sy); if (m0 === FJ) { window.FJCard && window.FJCard.open(); return; }
    if (G.mode === "replay") return skipReplay();
    if (G.mode === "analysis") return playOn();
    if (G.mode !== "play") return;
    if (shootBtn && sx >= shootBtn.x && sx <= shootBtn.x + shootBtn.w && sy >= shootBtn.y - 6 && sy <= shootBtn.y + shootBtn.h + 6) return shoot();
    if (m0 && m0 !== G.holder) return pass(m0);
    const w = unproj(sx, sy); if (!w) return;
    const [x, y] = w, [gx, gy, gs] = proj(120, 40, 2.1);
    if ((x > 108 && Math.abs(y - 40) < 14) || hyp(sx - gx, sy - gy) < gs * 4) return shoot();
    const h = G.holder; if (!h || m0 === h || x < -2 || x > 122 || y < -2 || y > 82) return;
    G.carry = { x: clamp(x, h.x - 12, Math.min(h.x + 30, 116)), y: clamp(y, Math.max(2, h.y - 24), Math.min(78, h.y + 24)) };
    if (!G.dribbles++) say(`${tag(h)} carries it forward. Nobody will tackle you, so take your time.`);
  });
  cv.addEventListener("pointermove", e => {
    const r = cv.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top;
    G.hover = pick(sx, sy); const w = unproj(sx, sy);
    cv.style.cursor = G.hover || (w && w[0] > 108 && Math.abs(w[1] - 40) < 14) ? "pointer" : "crosshair";
  });
  cv.addEventListener("pointerleave", () => { G.hover = null; });
  // keyboard play, once the pitch has focus: arrows choose a teammate, Enter passes, Space shoots, C opens my card
  const order = () => MINE.filter(m => m !== G.holder).sort((a, b) => a.x - b.x || a.y - b.y);
  cv.addEventListener("keydown", e => {
    const k = e.key;
    if (k === "c" || k === "C") { e.preventDefault(); window.FJCard && window.FJCard.open(); return; }
    if (G.mode === "replay" && (k === "Enter" || k === " ")) { e.preventDefault(); skipReplay(); return; }
    if (G.mode === "analysis" && (k === "Enter" || k === " " || k === "Escape")) { e.preventDefault(); playOn(); return; }
    if (G.mode !== "play" || !G.holder) return;
    if (/^Arrow/.test(k)) {
      e.preventDefault(); const o = order(), fwd = k === "ArrowRight" || k === "ArrowDown"; let i = o.indexOf(G.sel);
      i = i < 0 ? (fwd ? 0 : o.length - 1) : (i + (fwd ? 1 : -1) + o.length) % o.length; G.sel = o[i]; G.hover = G.sel;
      say(`${tag(G.sel)} selected, pass risk ${Math.round(risk(G.holder, G.sel).p * 100)}%. Press Enter to pass.`); return;
    }
    if (k === "Enter" && G.sel && G.sel !== G.holder) { e.preventDefault(); const m = G.sel; G.sel = null; G.hover = null; pass(m); return; }
    if (k === " " || k === "s" || k === "S") { e.preventDefault(); shoot(); }
  });
  cv.addEventListener("focus", () => { if (G.kbTip) return; G.kbTip = true; say("Keyboard: arrow keys choose a teammate, Enter passes, Space shoots, C opens my player card."); });
  addEventListener("keydown", e => {   // Space shoots from anywhere on the page that isn't a control
    if (e.code !== "Space" || !G.running || G.mode !== "play") return;
    const tg = e.target; if (tg === cv || (tg && /INPUT|TEXTAREA|BUTTON|A|SELECT/.test(tg.tagName))) return;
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
  hud(); heat(); restart(kickTaker, "I'm Coach Fayek. Tap a teammate to pass, tap the grass to dribble, tap me for my player card. No clock, no tackles.");
  window.__fjGame = { G, MINE, OPP, FJ, pass, shoot, ball, xgOf, proj, CAM, chips: () => chips, step: dt => { update(dt); draw(performance.now()); } };   // used by the automated test only
  requestAnimationFrame(frame);
})();
