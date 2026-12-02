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
    if (running) {
      clock += dt; const minute = Math.min(90, Math.floor(clock * 1.1)); $("g-clock").textContent = minute + "'";
      const sp = reduce ? .35 : 1;
      foes.forEach(f => { f.x = f.bx + Math.sin(clock * .9 * sp + f.a) * 4; f.y = f.by + Math.cos(clock * 1.1 * sp + f.a * 1.7) * 7; });
      keeper.y = 32 + Math.sin(clock * 1.6 * sp) * 3;
      if (ball.t < 1) {
        ball.t = Math.min(1, ball.t + dt * (ball.shot ? 2.2 : 1.5)); const e = 1 - Math.pow(1 - ball.t, 2);
        ball.x = ball.fx + (ball.tx - ball.fx) * e; ball.y = ball.fy + (ball.ty - ball.fy) * e;
        if (!ball.shot) for (const f of foes) if (Math.hypot(f.x - ball.x, f.y - ball.y) < 2.6 && ball.t > .12 && ball.t < .9) { ball.t = 1; holder = -1; say("Intercepted! A defender reads the pass. Back to you: try a different lane."); break; }
        if (ball.t >= 1 && (ball.shot || ball.to)) arrive();
      } else { const h = holder >= 0 ? mates[holder] : me; ball.x = h.x + 1.6; ball.y = h.y + .6; }
    }
    drawPitch();
    const src = holder >= 0 ? mates[holder] : me;
    mates.forEach(m => { if (m.id === holder) return; cx.strokeStyle = m.unlocked ? "rgba(200,255,58,.14)" : "rgba(200,255,58,.32)"; cx.setLineDash([4, 6]); cx.lineWidth = 1.2; cx.beginPath(); cx.moveTo(...P(src.x, src.y)); cx.lineTo(...P(m.x, m.y)); cx.stroke(); cx.setLineDash([]); });
    foes.forEach(f => player(f.x, f.y, "#d23a3a", "", null, "", clock));
    player(keeper.x, keeper.y, "#ffb020", "", null, "", clock);
    mates.forEach(m => player(m.x, m.y, m.unlocked ? "#c8ff3a" : "#e9f0ea", PRJ[m.id].id, m.id === holder ? "#c8ff3a" : (m.unlocked ? null : "rgba(200,255,58,.6)"), ["Benchmark", "Emotion", "Attendance", "£66", "Pulse", "Privacy"][m.id], clock));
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
  function bubble(x, y, text) {
    cx.font = `700 ${Math.max(11, Math.round(sc * 1.25))}px "JetBrains Mono", monospace`; const w = cx.measureText(text).width + 18, h = Math.max(24, sc * 2.4);
    const bx = Math.max(4, Math.min(W - w - 4, x - w / 2));
    cx.fillStyle = "#c8ff3a"; cx.beginPath(); if (cx.roundRect) cx.roundRect(bx, y - h / 2, w, h, h / 2); else cx.rect(bx, y - h / 2, w, h); cx.fill();
    cx.fillStyle = "#061006"; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(text, bx + w / 2, y + 1);
  }
  function say(t) { $("g-min").textContent = Math.min(90, Math.floor(clock * 1.1)) + "'"; $("g-say").textContent = t; }
  function pass(m) { passes++; ball.fx = ball.x; ball.fy = ball.y; ball.tx = m.x - 1.2; ball.ty = m.y; ball.t = 0; ball.shot = false; ball.to = m; }
  function arrive() {
    if (ball.shot) {
      ball.shot = false; holder = -1;
      if (Math.abs(ball.ty - keeper.y) > 3.2) { goals++; $("g-score").textContent = goals; flash(); say(goals === 1 ? "GOAL! First of the season. The data is listening." : "GOAL! Another one. The crowd is on its feet."); }
      else say("Saved! The keeper gets a hand to it. Play it around and go again.");
      return;
    }
    const m = ball.to; ball.to = null; holder = m.id;
    if (!m.unlocked) { m.unlocked = true; updUnlocked(); }
    openCard(m.id);
    say(m.x >= 60 ? `Into the final third: Match ${PRJ[m.id].id} has it. Now tap the goal to shoot!` : `Lovely ball to Match ${PRJ[m.id].id}. Keep passing: get it to 05 or 06, past the dashed line, then shoot.`);
  }
  function updUnlocked() { $("g-unl").textContent = mates.filter(m => m.unlocked).length + "/6"; }
  function flash() { const g = $("g-goal"); g.classList.remove("on"); void g.offsetWidth; g.classList.add("on"); }
  function openCard(i) {
    const p = PRJ[i], s = STATUS[p.id];
    $("gc-k").textContent = "MATCH " + p.id + " · UNLOCKED"; $("gc-h").textContent = p.title; $("gc-p").textContent = p.q;
    const st = $("gc-s"); st.textContent = s[1]; st.className = "pill " + s[0];
    $("gc-a").href = "matches/" + p.slug + ".html"; $("g-card").classList.add("show");
  }
  window.gameCloseCard = () => $("g-card").classList.remove("show");
  cv.addEventListener("pointerdown", e => {
    const r = cv.getBoundingClientRect(), [x, y] = inv(e.clientX - r.left, e.clientY - r.top);
    if (Math.hypot(me.x - x, me.y - y) < (vert ? 5.5 : 4.5) && window.FJCard) { window.FJCard.open(); return; }   // FJ is me: open my player card
    if (ball.t < 1) return;
    if (x > 91 && y > 20 && y < 44) {
      const src = holder >= 0 ? mates[holder] : me;
      if (src.x < 60) { say("Too far out to shoot. Pass to 05 or 06 first (past the dashed line), then tap the goal."); return; }
      ball.fx = ball.x; ball.fy = ball.y; ball.tx = 101; ball.ty = Math.max(28, Math.min(36, y)); ball.t = 0; ball.shot = true; holder = -1; gameCloseCard(); say("He shoots..."); return;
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
  document.querySelectorAll("[data-pick]").forEach(b => b.addEventListener("click", () => { const i = +b.dataset.pick; passes++; mates[i].unlocked = true; updUnlocked(); holder = i; openCard(i); say(`Straight to Match ${PRJ[i].id}: ${PRJ[i].title}.`); }));
  requestAnimationFrame(frame);
})();
