/* Opening game: "Pass to Play". Pass to teammates (the six projects) past moving defenders; each completed
   pass unlocks that match. Work it into the final third and shoot. Landscape pitch on wide screens,
   portrait pitch (attacking upwards) on phones. Progress is remembered per browser. */
(function () {
  const { P: PRJ, STATUS } = window.Season;
  const sec = document.getElementById("matchday"), cv = document.getElementById("pitch"), cx = cv.getContext("2d");
  const $ = id => document.getElementById(id);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const KEY = "fj-watched";
  const watched = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } };
  const markWatched = id => { try { const w = new Set(watched()); w.add(id); localStorage.setItem(KEY, JSON.stringify([...w])); } catch (e) {} };

  let W, H, DPR, sc, ox, oy, vert;
  const mates = [{ x: 22, y: 32 }, { x: 38, y: 12 }, { x: 40, y: 52 }, { x: 56, y: 30 }, { x: 72, y: 14 }, { x: 74, y: 50 }]
    .map((p, i) => ({ ...p, id: i, unlocked: watched().includes(PRJ[i].id) }));
  const me = { x: 8, y: 32 };
  const foes = [[48, 22, 0], [48, 42, 2], [64, 32, 1], [84, 24, 3], [84, 40, 4]].map(([x, y, a]) => ({ x, y, a, bx: x, by: y }));
  const keeper = { x: 97, y: 32 };
  const ball = { x: 9.6, y: 32.6, t: 1, fx: 0, fy: 0, tx: 0, ty: 0, shot: false, to: null };
  let holder = -1, goals = 0, passes = 0, clock = 0, last = performance.now(), running = true;
  let move = [], shotInfo = null, replay = null, after = null, netT = 0;
  const kp = { mode: null, t: 0, y0: 32 };
  let ft = false, ht = false; const log = { shots: [], passes: 0, lost: 0, moves: [] };
  const minuteNow = () => Math.min(90, Math.floor(clock * 1.1));
  const startMove = () => { move = [{ x: me.x, y: me.y, who: "FJ", t: clock }]; };
  startMove();

  function resize() {
    // grow the section when the window is short, so the title never runs into the picker
    { const tb = document.querySelector('#matchday .g-title'), w0 = sec.clientWidth, v0 = innerHeight > w0 * 1.05, wide0 = !v0 && w0 >= 1100;
      sec.style.minHeight = '';
      const tEnd0 = tb ? tb.getBoundingClientRect().bottom - sec.getBoundingClientRect().top : 0;
      const need = wide0 ? tEnd0 + 140 : tEnd0 + 14 + (v0 ? 300 : 260) + (v0 ? 100 : 94);
      if (need > sec.clientHeight) sec.style.minHeight = Math.ceil(need) + 'px'; }
    const r = sec.getBoundingClientRect();
    DPR = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; vert = H > W * 1.05;
    cv.width = W * DPR; cv.height = H * DPR; cx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const wide = !vert && W >= 1100, mid = !vert && !wide;
    const tb = document.querySelector('#matchday .g-title'), tEnd = tb ? tb.getBoundingClientRect().bottom - r.top + 14 : 250;
    const top = vert || mid ? Math.max(vert ? 200 : 180, tEnd) : 124, bottom = vert ? 100 : mid ? 94 : 74;
    if (vert) { sc = Math.min((W - 24) / 68, (H - top - bottom) / 106); ox = (W - 64 * sc) / 2; oy = top + ((H - top - bottom) - 103 * sc) / 2; }
    else {
      const left = wide ? Math.min(500, W * .34) : 0, avail = W - left - 40;
      sc = Math.min(avail / 106, (H - top - bottom) / 68); ox = left + 20 + (avail - 100 * sc) / 2; oy = top + ((H - top - bottom) - 64 * sc) / 2;
    }
  }
  // pitch (x 0..100 along length, y 0..64 across) -> screen
  const P = (x, y) => vert ? [ox + y * sc, oy + (103 - x) * sc] : [ox + x * sc, oy + y * sc];
  const inv = (sx, sy) => vert ? [103 - (sy - oy) / sc, (sx - ox) / sc] : [(sx - ox) / sc, (sy - oy) / sc];
  function rect(x, y, w, h, fill) { const [a, b] = P(x, y), [c, d] = P(x + w, y + h); const rx = Math.min(a, c), ry = Math.min(b, d), rw = Math.abs(c - a), rh = Math.abs(d - b); fill ? cx.fillRect(rx, ry, rw, rh) : cx.strokeRect(rx, ry, rw, rh); }

  function drawPitch() {
    cx.fillStyle = "#040806"; cx.fillRect(0, 0, W, H);
    for (let i = 0; i < 10; i++) { cx.fillStyle = i % 2 ? "#123f27" : "#0f3a23"; rect(i * 10, 0, 10, 64, true); }
    cx.strokeStyle = "rgba(240,255,235,.55)"; cx.lineWidth = 1.5;
    rect(0, 0, 100, 64); cx.beginPath(); cx.moveTo(...P(50, 0)); cx.lineTo(...P(50, 64)); cx.stroke();
    cx.beginPath(); cx.arc(...P(50, 32), 9 * sc, 0, 7); cx.stroke();
    rect(0, 14, 16, 36); rect(84, 14, 16, 36); rect(0, 24, 6, 16); rect(94, 24, 6, 16);
    cx.fillStyle = "rgba(255,255,255,.12)"; rect(100, 27.5, 3, 9, true); cx.strokeStyle = "#fff"; cx.lineWidth = 2.5; rect(100, 27.5, 3, 9);
    // final third hint
    cx.strokeStyle = "rgba(200,255,58,.18)"; cx.setLineDash([6, 8]); cx.lineWidth = 1; cx.beginPath(); cx.moveTo(...P(60, 0)); cx.lineTo(...P(60, 64)); cx.stroke(); cx.setLineDash([]);
    const g = cx.createRadialGradient(W / 2, H * .05, 0, W / 2, H * .45, Math.max(W, H) * .8);
    g.addColorStop(0, "rgba(230,255,215,.12)"); g.addColorStop(1, "rgba(0,0,0,.6)"); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  }
  function player(x, y, col, num, ring, label, t) {
    const [px, py] = P(x, y), r = Math.max(10, 2.2 * sc);
    cx.fillStyle = "rgba(0,0,0,.35)"; cx.beginPath(); cx.ellipse(px + 2, py + r * .8, r, r * .45, 0, 0, 7); cx.fill();
    if (ring) { cx.strokeStyle = ring; cx.lineWidth = 2; cx.beginPath(); cx.arc(px, py, r + 5 + (reduce ? 0 : Math.sin(t * 4) * 1.5), 0, 7); cx.stroke(); }
    cx.fillStyle = col; cx.beginPath(); cx.arc(px, py, r, 0, 7); cx.fill();
    if (num) { cx.fillStyle = col === "#c8ff3a" ? "#061006" : "#0a140e"; cx.font = `700 ${Math.round(r * .9)}px "JetBrains Mono", monospace`; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(num, px, py + 1); }
    if (label) { cx.font = `800 ${Math.max(11, Math.round(sc * 1.5))}px "Big Shoulders Display", sans-serif`; cx.fillStyle = "#f2f6f1"; cx.textAlign = "center"; cx.textBaseline = "alphabetic"; cx.fillText(label.toUpperCase(), px, py + r + 15); }
  }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (running && !ft) {
      clock += dt; const minute = Math.min(90, Math.floor(clock * 1.1)); $("g-clock").textContent = minute + "'";
      if (!ht && minute >= 45) { ht = true; say("Half-time on the clock. Second half under way: keep passing, and finish your chances."); }
      if (minute >= 90 && ball.t >= 1 && !after && !ball.shot) { endMatch(); }
      const sp = reduce ? .35 : 1;
      foes.forEach(f => { f.x = f.bx + Math.sin(clock * .9 * sp + f.a) * 4; f.y = f.by + Math.cos(clock * 1.1 * sp + f.a * 1.7) * 7; });
      const patrol = 32 + Math.sin(clock * 1.6 * sp) * 3;
      if (!kp.mode) keeper.y = patrol;
      else if (kp.mode === "react") { kp.t += dt; if (kp.t > .25) { const d = shotInfo.ty - keeper.y; keeper.y += Math.sign(d) * Math.min(Math.abs(d), 3.2 * dt); } }
      else if (kp.mode === "down") { kp.t += dt; if (kp.t > 1.4) { kp.mode = "up"; kp.t = 0; } }
      else if (kp.mode === "up") { kp.t += dt; keeper.y += (patrol - keeper.y) * Math.min(1, dt * 4); if (kp.t > .9) kp.mode = null; }
      if (netT > 0) netT = Math.max(0, netT - dt);
      if (ball.t < 1) {
        ball.t = Math.min(1, ball.t + dt * (ball.shot ? 1 / shotInfo.flight : 1.5)); const e = ball.shot ? ball.t : 1 - Math.pow(1 - ball.t, 2);
        ball.x = ball.fx + (ball.tx - ball.fx) * e; ball.y = ball.fy + (ball.ty - ball.fy) * e;
        if (!ball.shot) for (const f of foes) if (Math.hypot(f.x - ball.x, f.y - ball.y) < 2.6 && ball.t > .12 && ball.t < .9) { ball.t = 1; holder = -1; log.lost++; startMove(); say("Intercepted! A defender reads the pass. Back to you: try a different lane."); break; }
        if (ball.t >= 1 && (ball.shot || ball.to)) arrive();
      } else if (after) {
        after.t = Math.min(1, after.t + dt / after.dur); const e = 1 - Math.pow(1 - after.t, 2);
        ball.x = after.fx + (after.tx - after.fx) * e; ball.y = after.fy + (after.ty - after.fy) * e;
        if (after.t >= 1) { after.wait -= dt; if (after.wait <= 0) { const f = after.then; after = null; if (f) f(); } }
      } else { const h = holder >= 0 ? mates[holder] : me; ball.x = h.x + 1.6; ball.y = h.y + .6; }
    }
    drawPitch();
    const src = holder >= 0 ? mates[holder] : me;
    mates.forEach(m => { if (m.id === holder) return; cx.strokeStyle = m.unlocked ? "rgba(200,255,58,.14)" : "rgba(200,255,58,.32)"; cx.setLineDash([4, 6]); cx.lineWidth = 1.2; cx.beginPath(); cx.moveTo(...P(src.x, src.y)); cx.lineTo(...P(m.x, m.y)); cx.stroke(); cx.setLineDash([]); });
    foes.forEach(f => player(f.x, f.y, "#d23a3a", "", null, "", clock));
    drawKeeper();
    if (netT > 0) {   // the net bulges after a goal
      cx.strokeStyle = "rgba(255,255,255,.7)"; cx.lineWidth = 1;
      for (let k = 0; k <= 6; k++) { const yy = 27.5 + k * 1.5, bulge = Math.sin(netT * 20 + k) * netT * 1.2; cx.beginPath(); cx.moveTo(...P(100, yy)); cx.lineTo(...P(102.4 + bulge, yy)); cx.stroke(); }
    }
    if (replay) drawReplay();
    if (ft) drawShotMap();
    mates.forEach(m => player(m.x, m.y, m.unlocked ? "#c8ff3a" : "#e9f0ea", PRJ[m.id].no, m.id === holder ? "#c8ff3a" : (m.unlocked ? null : "rgba(200,255,58,.6)"), ["Emotion", "Benchmark", "Attendance", "£66", "Pulse", "Privacy"][m.id], clock));
    player(me.x, me.y, "#c8ff3a", "FJ", holder < 0 ? "#fff" : null, "Tap me", clock);
    // coaching: where to tap next
    if (ball.t >= 1 && running) {
      const bob = reduce ? 0 : Math.sin(clock * 5) * 3;
      if (passes === 0) { const m = mates[0], [mx, my] = P(m.x, m.y); bubble(mx, my - Math.max(10, 2.2 * sc) - 22 + bob, "👆 TAP TO PASS"); }
      else if (holder >= 0 && mates[holder].x >= 60) {
        const [gx, gy] = P(101.5, 32), rr = Math.max(14, 3 * sc) + (reduce ? 0 : Math.sin(clock * 6) * 3);
        cx.strokeStyle = "#c8ff3a"; cx.lineWidth = 3; cx.beginPath(); cx.arc(gx, gy, rr, 0, 7); cx.stroke();
        bubble(vert ? gx : gx - rr - 70, vert ? gy + rr + 22 : gy - rr - 14 + bob, "TAP GOAL TO SHOOT");
      } else if (holder >= 0 && passes < 4) { const nx = [4, 5].map(k => mates[k]).sort((a, b) => Math.hypot(a.x - mates[holder].x, a.y - mates[holder].y) - Math.hypot(b.x - mates[holder].x, b.y - mates[holder].y))[0], [mx, my] = P(nx.x, nx.y); bubble(mx, my - Math.max(10, 2.2 * sc) - 22 + bob, "PASS HERE TO SHOOT"); }
    }
    const [bx, by] = P(ball.x, ball.y); cx.fillStyle = "#fff"; cx.beginPath(); cx.arc(bx, by, Math.max(4.5, sc * .8), 0, 7); cx.fill(); cx.strokeStyle = "#000"; cx.lineWidth = 1; cx.stroke();
    requestAnimationFrame(frame);
  }
  function drawKeeper() {
    const diving = (kp.mode === "react" && kp.t > .25 && Math.abs(keeper.y - kp.y0) > .4) || kp.mode === "down";
    if (!diving) { player(keeper.x, keeper.y, "#ffb020", "", null, "", clock); return; }
    const [px, py] = P(keeper.x, keeper.y), r = Math.max(10, 2.2 * sc), dir = Math.sign(keeper.y - kp.y0) || 1, rot = vert ? 0 : Math.PI / 2;
    cx.fillStyle = "rgba(0,0,0,.35)"; cx.beginPath(); cx.ellipse(px + 3, py + 4, r * 2.1, r * .8, rot, 0, 7); cx.fill();
    cx.fillStyle = "#ffb020"; cx.beginPath(); cx.ellipse(px, py, r * 2, r * .85, rot, 0, 7); cx.fill();
    cx.strokeStyle = "#0a140e"; cx.lineWidth = 1.5; cx.stroke();
    const u = 2 * r / sc;   // gloves at full stretch, toward the dive
    [[-.7, 1], [.7, 1]].forEach(([ox]) => { const [gx, gy] = P(keeper.x + ox, keeper.y + dir * u); cx.fillStyle = "#fff"; cx.beginPath(); cx.arc(gx, gy, r * .38, 0, 7); cx.fill(); cx.strokeStyle = "#0a140e"; cx.stroke(); });
  }
  function drawReplay() {
    const R = replay, S = R.S, pts = R.pts;
    cx.save(); cx.lineCap = "round";
    cx.strokeStyle = "rgba(200,255,58,.85)"; cx.lineWidth = 2.5; cx.setLineDash([7, 6]);
    cx.beginPath(); pts.forEach((p, k) => { const [a, b] = P(p.x, p.y); k ? cx.lineTo(a, b) : cx.moveTo(a, b); }); cx.stroke(); cx.setLineDash([]);
    pts.forEach((p, k) => { const [a, b] = P(p.x, p.y); cx.fillStyle = "#061006"; cx.beginPath(); cx.arc(a, b - Math.max(10, 2.2 * sc) - 12, 9, 0, 7); cx.fill();
      cx.fillStyle = "#c8ff3a"; cx.font = `700 11px "JetBrains Mono", monospace`; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(k + 1, a, b - Math.max(10, 2.2 * sc) - 11); });
    const [ax, ay] = P(S.from.x, S.from.y), [bx, by] = P(100.5, S.ty);
    cx.fillStyle = "rgba(200,255,58,.22)"; cx.strokeStyle = "#c8ff3a"; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(ax, ay, 8 + S.xg * 46, 0, 7); cx.fill(); cx.stroke();
    cx.strokeStyle = S.outcome === "goal" ? "#ffffff" : "#ffb020"; cx.lineWidth = 3.5; cx.beginPath(); cx.moveTo(ax, ay); cx.lineTo(bx, by); cx.stroke();
    const an = Math.atan2(by - ay, bx - ax); cx.fillStyle = cx.strokeStyle; cx.beginPath(); cx.moveTo(bx, by); cx.lineTo(bx - 14 * Math.cos(an - .4), by - 14 * Math.sin(an - .4)); cx.lineTo(bx - 14 * Math.cos(an + .4), by - 14 * Math.sin(an + .4)); cx.fill();
    bubble(ax - (8 + S.xg * 46) - 46, ay, `xG ${S.xg.toFixed(2)}`);
    cx.restore();
  }
  function bubble(x, y, text) {
    cx.font = `700 ${Math.max(11, Math.round(sc * 1.25))}px "JetBrains Mono", monospace`; const w = cx.measureText(text).width + 18, h = Math.max(24, sc * 2.4);
    const bx = Math.max(4, Math.min(W - w - 4, x - w / 2));
    cx.fillStyle = "#c8ff3a"; cx.beginPath(); if (cx.roundRect) cx.roundRect(bx, y - h / 2, w, h, h / 2); else cx.rect(bx, y - h / 2, w, h); cx.fill();
    cx.fillStyle = "#061006"; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(text, bx + w / 2, y + 1);
  }
  function say(t) { $("g-min").textContent = Math.min(90, Math.floor(clock * 1.1)) + "'"; $("g-say").textContent = t; }
  function pass(m) { passes++; hideAna(); if (!move.length) startMove(); ball.fx = ball.x; ball.fy = ball.y; ball.tx = m.x - 1.2; ball.ty = m.y; ball.t = 0; ball.shot = false; ball.to = m; }
  function arrive() {
    if (ball.shot) {
      ball.shot = false; holder = -1;
      const S = shotInfo, gap = Math.abs(S.ty - keeper.y), reach = 1.5, M = 1.05, snd = n => window.FJSound && window.FJSound.play(n);
      Object.assign(S, { dive: Math.abs(keeper.y - S.k0) * M, short: Math.max(0, gap - reach) * M, placed: Math.abs(S.ty - S.k0) * M,
        build: S.at - move[0].t, chain: move.map(p => p.who), passes: move.length - 1, minute: minuteNow() });
      kp.mode = "down"; kp.t = 0;
      const home = () => { after = { fx: ball.x, fy: ball.y, tx: me.x + 1.6, ty: me.y + .6, t: 0, dur: 1.1, wait: 0, then: () => { holder = -1; startMove(); } }; };
      if (gap > reach) {
        S.outcome = "goal"; goals++; $("g-score").textContent = goals; flash(); netT = .9; snd("roar");
        after = { fx: ball.x, fy: ball.y, tx: 102.4, ty: S.ty, t: 0, dur: .14, wait: 1.8, then: home };
        say(goals === 1 ? "GOAL! First of the season. The keeper is beaten all ends up." : "GOAL! Another one. The crowd is on its feet.");
        window.fjEvent && fjEvent("game-goal");
      } else if (gap <= .6) {
        S.outcome = "caught"; snd("groan");
        after = { fx: ball.x, fy: ball.y, tx: keeper.x - 1, ty: keeper.y, t: 0, dur: .1, wait: 1.4, then: home };
        say("Caught! The keeper reads it, holds on, and rolls it out. Play it around and go again.");
        window.fjEvent && fjEvent("game-save");
      } else {
        S.outcome = "saved"; snd("groan"); const dir = Math.sign(S.ty - S.k0) || 1;
        after = { fx: ball.x, fy: ball.y, tx: 93 - Math.random() * 4, ty: Math.max(3, Math.min(61, S.ty + dir * 13)), t: 0, dur: .55, wait: 1.1, then: home };
        say("Tipped away! A full-stretch save. Place it further from where he stands.");
        window.fjEvent && fjEvent("game-save");
      }
      log.shots.push(S); log.moves.push(S.passes); replay = { pts: move.slice(), S }; showAna(S);
      return;
    }
    const m = ball.to; ball.to = null; holder = m.id; log.passes++; move.push({ x: m.x, y: m.y, who: PRJ[m.id].no, t: clock });
    if (!m.unlocked) { m.unlocked = true; updUnlocked(); }
    openCard(m.id);
    say(m.x >= 60 ? `Into the final third: Match ${PRJ[m.id].no} has it. Now tap the goal to shoot!` : `Lovely ball to Match ${PRJ[m.id].no}. Keep passing: get it to 05 or 06, past the dashed line, then shoot.`);
  }
  function drawShotMap() {
    log.shots.forEach(S => {
      const [ax, ay] = P(S.from.x, S.from.y), [bx, by] = P(100.5, S.ty), r = Math.max(10, 2.2 * sc) + 7 + S.xg * 50, goal = S.outcome === "goal";
      cx.strokeStyle = goal ? "rgba(255,255,255,.55)" : "rgba(255,176,32,.45)"; cx.lineWidth = 1.5; cx.setLineDash(goal ? [] : [4, 4]);
      cx.beginPath(); cx.moveTo(ax, ay); cx.lineTo(bx, by); cx.stroke(); cx.setLineDash([]);
      cx.beginPath(); cx.arc(ax, ay, r, 0, 7); cx.fillStyle = goal ? "rgba(200,255,58,.55)" : "rgba(255,176,32,.12)"; cx.fill();
      cx.strokeStyle = goal ? "#c8ff3a" : "#ffb020"; cx.lineWidth = 2; cx.stroke();
    });
  }
  function endMatch() {
    ft = true; holder = -1; ball.x = 50; ball.y = 32; kp.mode = null; hideAna(); gameCloseCard();
    $("g-clock").textContent = "FT";
    window.FJSound && window.FJSound.play("fulltime");
    say(goals ? `Full time! ${goals} goal${goals > 1 ? "s" : ""} on the board. Here is how the match went.` : "Full time! Goalless. Here is how the match went.");
    window.fjEvent && fjEvent("game-fulltime");
    showFT();
  }
  const ftEl = document.createElement("div"); ftEl.className = "g-ana g-ft"; ftEl.setAttribute("role", "dialog"); ftEl.setAttribute("aria-label", "Full-time analysis"); sec.appendChild(ftEl);
  function showFT() {
    const sh = log.shots, n = sh.length, xg = sh.reduce((a, S) => a + S.xg, 0), saved = sh.filter(S => S.outcome !== "goal").length;
    const tried = log.passes + log.lost, acc = tried ? Math.round(100 * log.passes / tried) : 0, unl = mates.filter(m => m.unlocked).length;
    const best = n ? sh.slice().sort((a, b) => b.xg - a.xg)[0] : null, longest = log.moves.length ? Math.max(...log.moves) : 0;
    const avgD = n ? sh.reduce((a, S) => a + S.dist, 0) / n : 0, diff = goals - xg;
    const verdict = !n ? "No shots: you kept the ball but never tested the keeper. Get it to 05 or 06 and shoot."
      : diff > .5 ? `Clinical. ${goals} goal${goals === 1 ? "" : "s"} from ${xg.toFixed(2)} expected goals: you finished better than the chances deserved.`
      : diff < -.5 ? `Wasteful. ${xg.toFixed(2)} expected goals but ${goals} scored: the keeper won this one.`
      : `About what the chances deserved: ${goals} goal${goals === 1 ? "" : "s"} from ${xg.toFixed(2)} expected goals.`;
    const tip = !n ? "" : avgD > 25 ? `Your average shot came from ${avgD.toFixed(1)} m. Shots from that far give the keeper time to get across, so place them away from where he stands.`
      : "Shots from closer in leave the keeper less time to react; you made good use of that.";
    const Sd = window.Season && window.Season.S, r2 = Sd && Sd.p2 && Sd.p2.results;
    ftEl.innerHTML = `<button class="x" type="button" aria-label="Close analysis">✕</button>
      <div class="k">Full time · match analysis</div>
      <h3>FJ ${goals} <em class="goal">·</em> ${saved} saved</h3>
      <div class="ga">${[[goals, goals === 1 ? "Goal" : "Goals"], [n, n === 1 ? "Shot" : "Shots"], [xg.toFixed(2), "Expected goals (xG)"],
        [tried ? `${acc}%` : "None", tried ? `Pass accuracy (${log.passes}/${tried})` : "Passes played"], [`${unl}/6`, "Matches unlocked"], [longest, "Longest move (passes)"]]
        .map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join("")}</div>
      <p><b>Verdict.</b> ${verdict}</p>
      ${best ? `<p><b>Best chance:</b> ${best.chain.join(" → ")}, xG ${best.xg.toFixed(2)} from ${best.dist.toFixed(1)} m, ${best.outcome === "goal" ? "scored" : best.outcome === "caught" ? "caught by the keeper" : "saved"}. ${tip}</p>` : ""}
      ${log.lost ? `<p>${log.lost} pass${log.lost === 1 ? " was" : "es were"} intercepted: the defenders read passes played across their path.</p>` : ""}
      ${goals && r2 ? `<p class="ga-data"><b>In the real data</b> (Match 01): each Leeds goal lifted net supporter sentiment by about ${r2.effect.for.mean.toFixed(2)}, and wins ended matches at ${r2.end_of_match_by_result.W.mean.toFixed(2)} against ${r2.end_of_match_by_result.L.mean.toFixed(2)} in defeats. <a href="matches/01-match-emotion-leeds">See Match 01 →</a></p>` : ""}
      <small>On the pitch: every shot, sized by xG. Filled = goal, outlined = saved. xG here is a simple distance-and-angle formula for the game.</small>
      <div class="ft-btns"><button type="button" class="ft-again">Play again</button><a href="#season">Explore the six matches ↓</a></div>`;
    ftEl.querySelector(".x").addEventListener("click", () => ftEl.classList.remove("show"));
    ftEl.querySelector(".ft-again").addEventListener("click", restart);
    ftEl.classList.add("show");
  }
  function restart() {
    ft = false; ht = false; goals = 0; clock = 0; passes = 0; holder = -1; after = null; replay = null; netT = 0; kp.mode = null;
    log.shots = []; log.passes = 0; log.lost = 0; log.moves = [];
    ball.t = 1; ball.shot = false; ball.to = null; startMove();
    $("g-score").textContent = 0; $("g-clock").textContent = "0'"; ftEl.classList.remove("show");
    say("Kick-off. You have the ball: tap a numbered teammate to pass and open their match.");
    window.FJSound && window.FJSound.play("whistle");
  }
  function updUnlocked() { $("g-unl").textContent = mates.filter(m => m.unlocked).length + "/6"; }
  function flash() { const g = $("g-goal"); g.classList.remove("on"); void g.offsetWidth; g.classList.add("on"); }
  function openCard(i) {
    const p = PRJ[i], s = STATUS[p.id];
    $("gc-k").textContent = "MATCH " + p.no + " · UNLOCKED"; $("gc-h").textContent = p.title; $("gc-p").textContent = p.q;
    const st = $("gc-s"); st.textContent = s[1]; st.className = "pill " + s[0];
    $("gc-a").href = "matches/" + p.slug; $("g-card").classList.add("show");
  }
  const ana = document.createElement("div"); ana.className = "g-ana"; ana.setAttribute("role", "dialog"); ana.setAttribute("aria-label", "Shot analysis"); sec.appendChild(ana);
  function hideAna() { ana.classList.remove("show"); replay = null; }
  function showAna(S) {
    gameCloseCard();
    const m = v => v.toFixed(1) + " m", goal = S.outcome === "goal", Sd = window.Season && window.Season.S, r2 = Sd && Sd.p2 && Sd.p2.results;
    const kind = S.xg > .3 ? "a big chance" : S.xg > .12 ? "a half-chance" : "a long shot";
    ana.innerHTML = `<button class="x" type="button" aria-label="Close analysis">✕</button>
      <div class="k">${goal ? "Goal analysis" : "Shot analysis"} · ${S.minute}'</div>
      <h3>${S.chain.join(" → ")} → <em class="${S.outcome}">${goal ? "Goal" : S.outcome === "caught" ? "Caught" : "Saved"}</em></h3>
      <div class="ga">${[[S.xg.toFixed(2), "Expected goals (xG)"], [m(S.dist), "Shot distance"], [Math.round(S.speed * 3.6) + " km/h", "Shot speed"],
        [Math.round(S.ang * 180 / Math.PI) + "°", "Angle to goal"], [S.passes, S.passes === 1 ? "Pass in the move" : "Passes in the move"], [S.build.toFixed(1) + " s", "Build-up time"]]
        .map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join("")}</div>
      <p>${goal ? `It was ${kind}, placed ${m(S.placed)} from where the keeper stood. He dived ${m(S.dive)} and finished ${m(S.short)} short.`
               : `It was ${kind}, placed ${m(S.placed)} from the keeper. He dived ${m(S.dive)} and got ${S.outcome === "caught" ? "his body behind it" : "a glove to it"}. Closer in, or further from where he stands, beats him.`}</p>
      ${goal && r2 ? `<p class="ga-data"><b>In the real data</b> (Match 01): after a Leeds goal, net supporter sentiment rises ${r2.effect.for.mean > 0 ? "+" : ""}${r2.effect.for.mean.toFixed(2)} and the live match thread is loudest about ${r2.lag_minutes.for} minutes later. <a href="matches/01-match-emotion-leeds">See Match 01 →</a></p>` : ""}
      <small>Dashed line: the move. Arrow: the shot. Circle: xG. xG here is a simple distance-and-angle formula for the game, not a model fitted to real shots.</small>`;
    ana.querySelector(".x").addEventListener("click", hideAna);
    ana.classList.add("show");
  }
  window.gameCloseCard = () => $("g-card").classList.remove("show");
  cv.addEventListener("pointerdown", e => {
    const r = cv.getBoundingClientRect(), [x, y] = inv(e.clientX - r.left, e.clientY - r.top);
    if (Math.hypot(me.x - x, me.y - y) < (vert ? 5.5 : 4.5) && window.FJCard) { window.FJCard.open(); return; }   // FJ is me: open my player card
    if (ft || ball.t < 1 || after) return;
    if (x > 91 && y > 20 && y < 44) {
      const src = holder >= 0 ? mates[holder] : me;
      if (src.x < 60) { say("Too far out to shoot. Pass to 05 or 06 first (past the dashed line), then tap the goal."); return; }
      const ty = Math.max(28, Math.min(36, y)), M = 1.05;   // pitch units to metres
      const dist = Math.hypot(100 - src.x, 32 - src.y) * M, ang = Math.abs(Math.atan2(36.5 - src.y, 100 - src.x) - Math.atan2(27.5 - src.y, 100 - src.x));
      const xg = 1 / (1 + Math.exp(-(-1 + 2.6 * ang - .08 * dist))), speed = 25 + Math.random() * 7;
      shotInfo = { from: { x: src.x, y: src.y }, ty, dist, ang, xg, speed, flight: Math.hypot(101 - ball.x, ty - ball.y) * M / speed, k0: keeper.y, at: clock };
      kp.mode = "react"; kp.t = 0; kp.y0 = keeper.y; hideAna();
      ball.fx = ball.x; ball.fy = ball.y; ball.tx = 101; ball.ty = ty; ball.t = 0; ball.shot = true; holder = -1; gameCloseCard();
      say(xg > .3 ? "Big chance... he shoots!" : xg > .12 ? "He shoots..." : "Speculative... he tries his luck from there!"); return;
    }
    let best = null, bd = vert ? 8 : 6;
    mates.forEach(m => { const d = Math.hypot(m.x - x, m.y - y); if (d < bd && m.id !== holder) { bd = d; best = m; } });
    if (best) { gameCloseCard(); pass(best); }
  });
  cv.addEventListener("pointermove", e => {
    const r = cv.getBoundingClientRect(), [x, y] = inv(e.clientX - r.left, e.clientY - r.top);
    const hot = Math.hypot(me.x - x, me.y - y) < 4 || mates.some(m => Math.hypot(m.x - x, m.y - y) < 4) || (x > 91 && y > 20 && y < 44);
    cv.style.cursor = hot ? "pointer" : "";
  });
  // pause when off-screen
  new IntersectionObserver(es => { running = es[0].isIntersecting; last = performance.now(); }).observe(sec);
  addEventListener("resize", resize); resize(); if (document.fonts) document.fonts.ready.then(resize); updUnlocked();
  // accessible route: the match chips open the same card
  document.querySelectorAll("[data-pick]").forEach(b => b.addEventListener("click", () => { const i = +b.dataset.pick; if (ft) { ftEl.classList.remove("show"); restart(); } passes++; hideAna(); move = [{ x: me.x, y: me.y, who: "FJ", t: clock }, { x: mates[i].x, y: mates[i].y, who: PRJ[i].no, t: clock }]; mates[i].unlocked = true; updUnlocked(); holder = i; openCard(i); say(`Straight to Match ${PRJ[i].no}: ${PRJ[i].title}.`); }));
  requestAnimationFrame(frame);
})();
