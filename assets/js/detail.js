/* © 2026 Md Fayek Mubarrat Jamee. All rights reserved. Not licensed for reuse; see LICENSE. */
/* Match report pages. The page's <body data-id="NN"> picks the project; content comes from season.js. */
(function () {
  const { P, S, pill, VIS, n, esc, await_, fmtDate, CALLS, myCalls, callTally } = window.Season;
  const id = document.body.dataset.id, i = P.findIndex(p => p.id === id), p = P[i];
  const root = document.getElementById("report");
  const prev = P[i - 1], next = P[i + 1];
  const STORY = { "01": "Reading the terraces", "02": "The goal that changes everything", "03": "Before the gates open", "04": "The protest", "05": "The view from the directors\u2019 box", "06": "Full time", "07": "The last fifteen minutes", "08": "Fresh legs", "09": "The last line", "10": "Twelve yards", "11": "The final touch" };
  const done = !!(S["p" + +id] && (S["p" + +id].results || S["p" + +id].data)) && !(id === "01" && !(S.p1 && S.p1.results && !S.p1.results.pilot));
  // a scene of the film: minute on the clock, label, heading, body
  const scene = (min, label, title, html, wide) => `<section class="scene" data-min="${min}"><div class="ghost" aria-hidden="true">${min}</div>
    <div class="wrap ${wide ? "" : "scene-grid"}"><div class="scene-head rv"><div class="kicker">${min} · ${label}</div><h2>${title}</h2></div><div class="scene-body rv">${html}</div></div></section>`;
  try { const w = new Set(JSON.parse(localStorage.getItem("fj-watched") || "[]")); w.add(id); localStorage.setItem("fj-watched", JSON.stringify([...w])); } catch (e) {}

  /* ---------- opener graphics: one per project, drawn from its own data where it exists ---------- */
  function opArt() {
    const L = (d, dl, cls) => `<path pathLength="1" class="${cls || ""}" d="${d}" style="--d:${dl}s"/>`;
    const T = (x, y, t, dl, cls, extra) => `<text class="lbl ${cls || ""}" x="${x}" y="${y}" style="--d:${dl}s" ${extra || ""}>${t}</text>`;
    const path = (ys, x0, x1, y0, y1, rg) => {
      const v = (rg || ys).filter(y => y != null), lo = Math.min(...v), hi = Math.max(...v), span = (hi - lo) || 1; let d = "", pen = false;
      ys.forEach((y, k) => { if (y == null) { pen = false; return; } d += (pen ? "L" : "M") + (x0 + (x1 - x0) * k / (ys.length - 1)).toFixed(1) + " " + (y1 - (y1 - y0) * (y - lo) / span).toFixed(1); pen = true; });
      return d;
    };
    const svg = (kind, body, vb) => `<svg class="op-art ${kind}" viewBox="${vb || "-30 -30 1110 740"}" aria-hidden="true">${body}</svg>`;
    const pitch = () => svg("floor", `<g class="fillin">${[...Array(10)].map((_, k) => `<rect x="${k * 105}" y="0" width="52.5" height="680"/>`).join("")}</g><g class="ln">
      <rect pathLength="1" x="0" y="0" width="1050" height="680" style="--d:.05s"/>${L("M525 0V680", .3)}<circle pathLength="1" cx="525" cy="340" r="91.5" style="--d:.45s"/>
      <rect pathLength="1" x="0" y="138.5" width="165" height="403" style="--d:.55s"/><rect pathLength="1" x="885" y="138.5" width="165" height="403" style="--d:.55s"/></g>`);

    if (id === "01") {   // five systems in five lanes; the finish line is a question mark until the human labels exist
      const sys = ["VADER", "TWITTER-ROBERTA", "ZERO-SHOT NLI", "AI-DRAFTED LABELS", "FINE-TUNED DISTILROBERTA"];
      const r = S.p1 && S.p1.results && S.p1.results.sentiment, keys = r ? Object.keys(r) : [];
      const f1 = k => { if (!r) return null; const m = keys.find(x => x.toUpperCase().replace(/-/g, "").indexOf(sys[k].split(" ")[0].replace(/-/g, "")) === 0); return m ? r[m].macro_f1 : null; };
      return svg("floor", `<g class="fillin">${sys.map((_, k) => `<rect x="0" y="${60 + k * 120}" width="1050" height="120" opacity="${k % 2 ? .5 : 1}"/>`).join("")}</g>
        <g class="ln">${[0, 1, 2, 3, 4, 5].map(k => L(`M0 ${60 + k * 120}H1050`, .05 + k * .08)).join("")}${L("M940 40V680", .6, "finish")}</g>
        ${sys.map((n, k) => { const v = f1(k), y = 60 + k * 120;
          return T(500, y + 70, n, .7 + k * .08) + (v == null ? T(955, y + 78, "?", 1 + k * .1, "big") : `<rect class="bar" x="0" y="${y + 86}" width="${(v * 920).toFixed(0)}" height="14" style="--d:${1 + k * .1}s"/>` + T(955, y + 78, v.toFixed(2), 1 + k * .1, "big")); }).join("")}
        ${T(500, 30, r ? (S.p1.results.pilot ? `PILOT · SENTIMENT MACRO-F1 · ${S.p1.results.n_human} BLIND LABELS` : "SENTIMENT MACRO-F1 VS BLIND HUMAN LABELS") : "FIVE SYSTEMS · RESULTS AFTER THE HUMAN LABELS", .5)}`);
    }
    if (id === "02" && S.p2 && S.p2.results) {   // the average mood curve around a goal, for and against
      const st = S.p2.results.study, vol = st.for.vol.mean, vmax = Math.max(...vol);
      return svg("wall", `<g class="ln">${[0, 1, 2, 3, 4].map(k => L(`M0 ${100 + k * 120}H1050`, .05 + k * .05, "grid")).join("")}${L("M525 60V640", .3, "goal")}</g>
        <g class="fillin">${vol.map((v, k) => `<rect x="${(k * 1050 / vol.length + 6).toFixed(1)}" y="${(640 - v / vmax * 170).toFixed(1)}" width="${(1050 / vol.length - 12).toFixed(1)}" height="${(v / vmax * 170).toFixed(1)}"/>`).join("")}</g>
        <g class="ln">${L(path(st.against.net.mean, 0, 1050, 140, 460, st.for.net.mean.concat(st.against.net.mean)), .5, "red")}${L(path(st.for.net.mean, 0, 1050, 140, 460, st.for.net.mean.concat(st.against.net.mean)), .5, "hot")}</g>
        ${T(540, 50, "⚽ GOAL", .9, "lime")}${T(0, 50, "NET SENTIMENT ±12 MIN", .7)}${T(1050, 690, "COMMENT VOLUME", 1, "", 'text-anchor="end"')}
        ${T(1050, 110, "AFTER SCORING", 1.3, "lime", 'text-anchor="end"')}${T(1050, 500, "AFTER CONCEDING", 1.3, "redt", 'text-anchor="end"')}`);
    }
    if (id === "03") {   // the stadium from above: stands, seats, gates, pitch
      const ring = (i, dl) => `<rect pathLength="1" x="${i}" y="${i}" width="${1050 - 2 * i}" height="${680 - 2 * i}" rx="${Math.max(0, 150 - i)}" style="--d:${dl}s"/>`;
      return svg("floor", `<g class="ln">${ring(0, .05)}${ring(150, .3)}</g>
        <g class="seats">${[22, 44, 66, 88, 110, 132].map(i => `<rect x="${i}" y="${i}" width="${1050 - 2 * i}" height="${680 - 2 * i}" rx="${150 - i}"/>`).join("")}</g>
        <g class="fillin">${[...Array(6)].map((_, k) => `<rect x="${150 + k * 125}" y="150" width="62.5" height="380"/>`).join("")}</g>
        <g class="ln">${L("M525 150V530", .7)}<circle pathLength="1" cx="525" cy="340" r="60" style="--d:.8s"/></g>
        ${[[525, -12], [525, 704], [-14, 345], [1064, 345]].map(([x, y], k) => `<circle class="gate" cx="${x}" cy="${y}" r="9" style="--d:${1.1 + k * .1}s"/>`).join("")}`);
    }
    if (id === "04" && S.p4 && S.p4.results) {   // a match ticket with the real spike in pricing talk printed on it
      const e = S.p4.results.events.E1;
      return svg("wall", `<g class="ln"><path pathLength="1" class="tk" d="M0 0H760a30 30 0 0 0 60 0H1050V680H820a30 30 0 0 0 -60 0H0Z" style="--d:.05s"/></g>
        <g class="seats"><path d="M790 40V640"/></g>
        <g class="ln">${L(path(e.forecast, 50, 720, 200, 600, e.observed.concat(e.forecast)), .5, "dash")}${L(path(e.observed, 50, 720, 200, 600, e.observed.concat(e.forecast)), .6, "hot")}</g>
        ${T(50, 80, "ADMIT ONE · OLD TRAFFORD", .6)}${T(50, 130, "SHARE OF COMMENTS ABOUT PRICING", .8)}
        <text class="price" x="935" y="390" text-anchor="middle" style="--d:1s">£66</text>${T(935, 450, "ADULT", 1.1, "", 'text-anchor="middle"')}`);
    }
    if (id === "05" && S.p5 && S.p5.data) {   // the season as a heartbeat, with its alerts
      const D = S.p5.data, ys = D.daily.mood7, d0 = new Date(D.daily.date[0]), n = ys.length;
      const v = ys.filter(y => y != null), lo = Math.min(...v), hi = Math.max(...v);
      const pts = D.alerts.map(a => { const k = Math.round((new Date(a.date) - d0) / 864e5), y = ys[Math.max(0, Math.min(n - 1, k))]; return y == null ? null : [1050 * k / (n - 1), 520 - 380 * (y - lo) / ((hi - lo) || 1)]; }).filter(Boolean);
      return svg("wall", `<g class="ln">${[...Array(8)].map((_, k) => L(`M${k * 150} 80V640`, .05 + k * .03, "grid")).join("")}${[...Array(5)].map((_, k) => L(`M0 ${80 + k * 140}H1050`, .1 + k * .03, "grid")).join("")}
        ${L(path(ys, 0, 1050, 140, 520), .4, "hot")}</g>
        ${pts.map(([x, y], k) => `<circle class="gate al" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8" style="--d:${1.3 + k * .05}s"/>`).join("")}
        ${T(0, 50, "LEEDS UNITED 2023/24 · SUPPORTER MOOD, 7-DAY", .7)}${T(1050, 690, `${D.alerts.length} ALERTS`, 1.6, "redt", 'text-anchor="end"')}`);
    }
    if (id === "06") {   // records become pseudonyms, pseudonyms become segments, segments become one release
      const hex = k => ((k * 2654435761) >>> 0).toString(16).slice(0, 6);
      const recs = [...Array(8)].map((_, k) => [40, 20 + k * 82]), segs = [[420, 90], [420, 300], [420, 510]];
      return svg("floor", `${recs.map(([x, y], k) => `<g class="pop" style="--d:${.1 + k * .05}s"><rect class="card" x="${x}" y="${y}" width="230" height="58" rx="4"/><text class="lbl on" x="${x + 16}" y="${y + 36}">ID ${hex(k + 3)}…</text></g>`).join("")}
        <g class="ln">${recs.map(([x, y], k) => L(`M270 ${y + 29}C345 ${y + 29} 345 ${segs[k % 3][1] + 40} 420 ${segs[k % 3][1] + 40}`, .6 + k * .04, "thin")).join("")}
        ${segs.map(([x, y], k) => `<rect pathLength="1" x="${x}" y="${y}" width="340" height="80" rx="4" style="--d:${.8 + k * .1}s"/>`).join("")}
        ${segs.map(([x, y], k) => L(`M760 ${y + 40}C830 ${y + 40} 830 340 880 340`, 1.1 + k * .05, "thin")).join("")}
        <rect pathLength="1" x="880" y="270" width="170" height="140" rx="4" style="--d:1.3s"/></g>
        ${segs.map(([x, y], k) => T(x + 18, y + 48, ["SEASON TICKET", "LOCAL MATCH-BY-MATCH", "DISTANT MATCH-BY-MATCH"][k], 1 + k * .1, "sm")).join("")}
        ${T(965, 334, "RELEASE", 1.5, "lime", 'text-anchor="middle"')}${T(965, 366, "k ≥ 10", 1.6, "", 'text-anchor="middle"')}`);
    }
    const zc = (v, lo, hi) => Math.max(.06, Math.min(.85, (v - lo) / (hi - lo))).toFixed(2);
    if (id === "07" && S.p7 && S.p7.results) {   // six blocks of a match: high-speed running falls, sprinting falls further
      const B = S.p7.results.blocks, k6 = [0, 1, 2, 3, 4, 5], lab = ["0'", "15'", "30'", "45'", "60'", "75'"];
      return svg("wall", `<g class="ln">${L("M0 600H1050", .05, "goal")}${[0, 1, 2, 3].map(k => L(`M0 ${180 + k * 105}H1050`, .1 + k * .05, "grid")).join("")}</g>
        ${k6.map(k => { const v = B.hsr.relative[k], h = 420 * v;
          return `<rect class="col${k === 5 ? " end" : ""}" x="${40 + k * 170}" y="${(600 - h).toFixed(1)}" width="120" height="${h.toFixed(1)}" style="--d:${(.4 + k * .12).toFixed(2)}s"/>` +
            T(100 + k * 170, 640, lab[k], .6 + k * .1, "", 'text-anchor="middle"') + T(100 + k * 170, 585 - h, Math.round(v * 100) + "%", 1 + k * .1, k === 5 ? "lime" : "", 'text-anchor="middle"'); }).join("")}
        <g class="ln">${L(path(k6.map(k => B.spr.relative[k]), 100, 950, 180, 600, [0, 1]), 1.3, "red")}</g>
        ${T(0, 60, "HIGH-SPEED RUNNING PER MINUTE · FIRST 15 = 100%", .5)}${T(1050, 130, "SPRINTING", 1.7, "redt", 'text-anchor="end"')}`);
    }
    if (id === "08" && S.p8 && S.p8.results) {   // the fourth official's board, held up high
      const x = S.p8.results.late_75_90.pressures.pct_vs_starter;
      return svg("wall", `<g class="ln"><rect pathLength="1" x="230" y="0" width="590" height="330" rx="24" style="--d:.05s"/><rect pathLength="1" class="thin" x="252" y="22" width="546" height="286" rx="12" style="--d:.25s"/>${L("M525 44V286", .45, "grid")}${L("M505 330V560M545 330V560", .5, "goal")}</g>
        ${T(378, 84, "OUT", .7, "redt", 'text-anchor="middle"')}${T(672, 84, "IN", .7, "lime", 'text-anchor="middle"')}
        <text class="price r" x="378" y="230" text-anchor="middle" style="--d:.9s">90'</text><text class="price" x="672" y="230" text-anchor="middle" style="--d:1.1s">0'</text>
        ${T(378, 280, "IN HIS LEGS", 1.2, "sm", 'text-anchor="middle"')}${T(672, 280, "IN HIS LEGS", 1.3, "sm", 'text-anchor="middle"')}
        ${T(525, 640, `+${x.toFixed(1)}% PRESSURES IN THE LAST 15, SAME PLAYER`, 1.6, "lime", 'text-anchor="middle"')}`);
    }
    if (id === "09" && S.p9 && S.p9.results) {   // the box seen from behind the shooter: the goal the ball can see, and the slice the keeper blocks
      const k = 22, X = y => (y - 18) * k + 40, Y = x => (120 - x) * k, b = [104, 46], g = [118.2, 41.4];
      const kd = Math.hypot(g[0] - b[0], g[1] - b[1]), ka = Math.atan2(g[1] - b[1], g[0] - b[0]), hf = Math.atan2(1, kd);
      const hit = a => Math.min(44, Math.max(36, b[1] + Math.tan(a) * (120 - b[0])));
      const e1 = hit(ka - hf), e2 = hit(ka + hf), cov = Math.round(S.p9.results.gk_means.covered["50%"] * 100);
      return svg("floor", `<g class="fillin">${[0, 1, 2, 3, 4, 5].map(j => `<rect x="0" y="${j * 113}" width="1050" height="56"/>`).join("")}</g>
        <g class="ln">${L("M0 0H1050", .05)}<rect pathLength="1" x="${X(18)}" y="0" width="${X(62) - X(18)}" height="${Y(102)}" style="--d:.15s"/><rect pathLength="1" x="${X(30)}" y="0" width="${X(50) - X(30)}" height="${Y(114)}" style="--d:.3s"/>
        ${L(`M${X(36)} 0V-34H${X(44)}V0`, .4, "hot")}
        ${L(`M${X(b[1])} ${Y(b[0])}L${X(36)} 0`, .6, "thin")}${L(`M${X(b[1])} ${Y(b[0])}L${X(44)} 0`, .6, "thin")}</g>
        <path class="cone" d="M${X(b[1])} ${Y(b[0])}L${X(36)} 0L${X(44)} 0Z" style="--d:.9s"/>
        <path class="cone blk" d="M${X(b[1])} ${Y(b[0])}L${X(e1)} 0L${X(e2)} 0Z" style="--d:1.2s"/>
        <circle class="gate" cx="${X(40)}" cy="${Y(108)}" r="5" style="--d:.5s"/>
        <circle class="gate" cx="${X(b[1])}" cy="${Y(b[0])}" r="14" style="--d:.8s"/><circle class="gate kp" cx="${X(g[1])}" cy="${Y(g[0])}" r="17" style="--d:1.1s"/>
        ${T(525, 520, `A TYPICAL KEEPER BLOCKS ${cov}% OF THE GOAL`, 1.4, "lime", 'text-anchor="middle"')}${T(525, 570, "AS SEEN FROM THE BALL", 1.5, "", 'text-anchor="middle"')}`);
    }
    if (id === "10" && S.p10 && S.p10.results) {   // the goal from the spot, zones lit by how often they are scored
      const r = S.p10.results, gx = 105, gy = 170, gw = 840, gh = 280;
      const cells = ["high", "low"].map((rw, ri) => ["left", "centre", "right"].map((c, ci) => { const q = r.zones.find(z => z.row === rw && z.col === c);
        return `<rect class="hz" x="${gx + ci * gw / 3 + 6}" y="${gy + ri * gh / 2 + 6}" width="${gw / 3 - 12}" height="${gh / 2 - 12}" rx="6" style="fill:rgba(200,255,58,${zc(q.rate, .55, .95)});--d:${(1 + (ri * 3 + ci) * .08).toFixed(2)}s"/>` +
          T(gx + ci * gw / 3 + gw / 6, gy + ri * gh / 2 + gh / 4 + 8, Math.round(q.rate * 100) + "%", 1.4 + (ri * 3 + ci) * .08, "", 'text-anchor="middle"'); }).join("")).join("");
      return svg("wall", `${cells}<g class="ln">${L(`M${gx} ${gy + gh}V${gy}H${gx + gw}V${gy + gh}`, .1, "hot")}${L(`M0 ${gy + gh}H1050`, .05, "goal")}${L(`M300 ${gy + gh}L150 680M750 ${gy + gh}L900 680`, .4, "grid")}</g>
        <circle class="gate" cx="525" cy="610" r="18" style="--d:.7s"/>
        ${T(0, 80, `SHOOT-OUT ${Math.round(r.shootout.rate * 100)}% · DURING PLAY ${Math.round(r.in_game.rate * 100)}%`, .5, "lime")}${T(1050, 140, "SCORED, BY ZONE", .7, "", 'text-anchor="end"')}`);
    }
    if (id === "11" && S.p11 && S.p11.results) {   // the pitch as a take-on map: dribble success by 20 x 20 m zone
      const Z = S.p11.results.dribble_zones, cw = 1050 / Z.cols, ch = 680 / Z.rows;
      return svg("floor", `${Z.cells.map((c, j) => `<rect class="hz" x="${c.zx * cw + 4}" y="${c.zy * ch + 4}" width="${cw - 8}" height="${ch - 8}" rx="4" style="fill:rgba(200,255,58,${(zc(c.rate, .4, .85) * .5).toFixed(2)});--d:${(.8 + j * .03).toFixed(2)}s"/>`).join("")}
        <g class="ln"><rect pathLength="1" x="0" y="0" width="1050" height="680" style="--d:.05s"/>${L("M525 0V680", .3)}<circle pathLength="1" cx="525" cy="340" r="91.5" style="--d:.45s"/>
        <rect pathLength="1" x="0" y="138.5" width="165" height="403" style="--d:.55s"/><rect pathLength="1" x="885" y="138.5" width="165" height="403" style="--d:.55s"/></g>
        ${T(1050, -40, `TAKE-ONS THAT BEAT THE MAN · ${Math.round(S.p11.results.dribbles.success * 100)}% OVERALL · ATTACKING →`, 1.4, "lime", 'text-anchor="end"')}`);
    }
    return pitch();
  }

  const RESULTS = {
    "01": () => S.p1 && S.p1.results ? p1Results() : (() => {
      const P1 = S.p1 || {}, steps = [
        [true, `Annotation pool of ${n((P1.n_train || 0) + (P1.n_test || 0))} comments sampled from Leeds United, Manchester United and other club communities, with links, bots and deleted text removed`],
        [!!P1.ai_labels, `${n(P1.ai_labels)} training labels drafted with an AI assistant, and disclosed as such`],
        [!!P1.model_trained, "DistilRoBERTa fine-tuned on the drafted labels for sentiment and topic"],
        [true, "All five systems have made their predictions on the held-out test set"],
        [true, "Labelling tool built: keyboard-driven, and blind to the drafted labels"],
        [!!P1.human_labels, `Blind human labels for the ${n(P1.n_test)} test comments`],
        [false, "Scores with bootstrap 95% intervals, sarcastic vs plain accuracy, and error analysis"]];
      const k = steps.filter(x => x[0]).length;
      return `<div class="facts" style="margin-top:0"><div><b>${k} / ${steps.length}</b><span>steps complete</span></div><div><b>${n(P1.n_test)}</b><span>test comments to label blind</span></div><div><b>0</b><span>scores reported until then</span></div></div>
        <ol class="steps">${steps.map(([d, t]) => `<li class="${d ? "done" : "todo"}"><b>${d ? "✓" : "◷"}</b><span>${t}</span></li>`).join("")}</ol>
        <p class="chart-cap" style="margin-top:14px">A provisional run against the AI-drafted labels checks that the pipeline works end to end. It is not reported: scoring systems against labels that one of them produced would flatter it. The page fills in its scoreboard as soon as the human labels are in.</p>`;
    })(),
    "02": () => S.p2 && S.p2.results ? matchExplorer() : `<div class="note">All ${n(S.counts.leeds_live_threads)} live match threads are downloaded. Scoring every comment for sentiment and emotion is queued; the emotion traces and the goal-response study will appear here when it finishes.</div>`,
    "03": () => S.p3 && S.p3.results ? p3Results() : `<div class="note">Pre-match samples are collected for all 13 clubs, but coverage is uneven: smaller subreddits such as Hull City and Middlesbrough yield few comments, so their matches may fall below the minimum sample and be dropped. The hypotheses above are what the analysis will test; none of them is a finding.</div>`,
    "04": () => S.p4 && S.p4.results ? p4Results() : `<div class="note">The dated events come straight from r/reddevils post titles. The size and duration of the reaction will be estimated once the ${n(S.counts.reddevils_daily)} sampled comments are scored.</div>`,
    "05": () => "",
    "06": () => p6Results(),
    "07": () => S.p7 && S.p7.results ? p7Results() : "",
    "08": () => S.p8 && S.p8.results ? p8Results() : "",
    "09": () => S.p9 && S.p9.results ? p9Results() : "",
    "10": () => S.p10 && S.p10.results ? p10Results() : "",
    "11": () => S.p11 && S.p11.results ? p11Results() : "",
  };

  const C = S.counts || {};
  const FACTS = {
    "01": [["Data", `${n(S.p1 && S.p1.n_train)} training and ${n(S.p1 && S.p1.n_test)} test comments from ${n(C.subreddits)} club subreddits`],
           ["Method", "Five systems compared on sentiment, topic and sarcasm"],
           ["Evaluation", "Macro-F1 with bootstrap 95% intervals against blind human labels"],
           ["Club use", "Knowing whether a sentiment tool can be trusted on football language before acting on it"]],
    "02": [["Data", `${n(C.leeds_thread_comments)} comments from ${n(C.leeds_live_threads)} live Leeds United match threads, 2023/24, with goal minutes`],
           ["Method", "Comments placed on the match clock; event windows of 12 minutes either side of each goal"],
           ["Evaluation", "Bootstrap 95% intervals across goals"],
           ["Club use", "Reading how supporters react to goals and results, and when to communicate after a match"]],
    "03": [["Data", `${n(C.prematch)} pre-match comments from 13 Championship clubs, plus official attendances`],
           ["Method", "Fixed effects with club-clustered errors; leave-one-club-out ridge and gradient boosting"],
           ["Evaluation", "Out-of-sample forecast error with bootstrap 95% intervals"],
           ["Club use", "Deciding whether online mood is worth tracking for demand forecasts"]],
    "04": [["Data", `Sampled r/reddevils comments, Oct 2024 to Apr 2025, and ${n(S.p4 && S.p4.events && S.p4.events.length)} dated events`],
           ["Method", "Structural time-series forecast of what would have happened without the event, with match-day controls"],
           ["Evaluation", "Simulated intervals on the cumulative excess; a second event as a check"],
           ["Club use", "Measuring how loud a pricing decision is online, for how long, and whether it turns into anger"]],
    "05": [["Data", `${n(C.leeds_daily)} sampled Leeds United comments across the 2023/24 season`],
           ["Method", "Weekly sentiment and topic aggregates; alerts when the negative share is 2 SD above normal"],
           ["Evaluation", "Model-confidence monitor; the topic model still awaits human validation"],
           ["Club use", "A weekly supporter-mood briefing for a communications or supporter-liaison team"]],
    "06": [["Data", "Synthetic supporter, ticketing and survey records; no real people"],
           ["Method", "HMAC-SHA256 pseudonyms, linkage by match and segment, k-anonymity audit, small-cell suppression"],
           ["Evaluation", "Re-identification risk and effect estimates before and after protection"],
           ["Club use", "A template for sharing fan data with researchers without exposing individuals"]],
    "07": [["Data", "SkillCorner open broadcast tracking: 20 A-League 2024/25 matches, 10 frames a second"],
           ["Method", "Distance, high-speed running and sprinting per tracked minute, by 15-minute block; transient fatigue after each player's peak 5 minutes"],
           ["Evaluation", "Players resampled for 95% intervals"],
           ["Player use", "Spotting when output drops, to plan substitutions, recovery and conditioning"]],
    "08": [["Data", "StatsBomb open event data: 879 matches, 2004 to 2024"],
           ["Method", "Same player as late substitute and as full-match starter; player and team-match fixed effects"],
           ["Evaluation", "Errors clustered by match; checks by competition type and time window"],
           ["Player use", "Evidence on how much late-match work is lost to fatigue, for rotation and substitution timing"]],
    "09": [["Data", "21,545 non-penalty shots with freeze frames from the same 879 matches"],
           ["Method", "Goal probability with and without three goalkeeper position measures"],
           ["Evaluation", "Match-grouped cross-validation (AUC, log loss); odds ratios with match-clustered errors"],
           ["Player use", "Positioning evidence for goalkeepers and goalkeeper coaches"]],
    "10": [["Data", "464 penalties from the same 879 matches: 283 during play, 181 in 20 shoot-outs"],
           ["Method", "Conversion by setting, shoot-out situation and zone of the goal"],
           ["Evaluation", "Wilson 95% intervals; the shoot-out gap resampled by match"],
           ["Player use", "Penalty practice under pressure, and placement evidence for takers and keepers"]],
    "11": [["Data", "760,950 open-play passes and 33,713 dribbles from the same 879 matches"],
           ["Method", "Cross-fitted pass-difficulty model; completion above expected with appearance, player and team-match fixed effects"],
           ["Evaluation", "Errors clustered by match; substitutes' settling-in resampled by match"],
           ["Player use", "When technique slips, and how long substitutes need to settle, for warm-ups and match preparation"]],
  };
  const factsBox = `<dl class="mfacts">${FACTS[id].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}<div><dt>Status</dt><dd>${window.Season.STATUS[id][1]}</dd></div></dl>`;
  const resHTML = RESULTS[id]();
  const limits = `<ul class="l"><li>The data is synthetic, so the effect sizes are chosen, not discovered. The point is the method, not the numbers.</li><li>A real release also needs a data protection impact assessment, a data-sharing agreement and ethical approval.</li><li>Differential privacy would add formal guarantees on top of suppression; it is a natural next step.</li></ul>`;
  const LIMITS = {
    "07": ["Broadcast tracking misses replays and close-ups (about a fifth of each block) and only 59% of positions are seen on camera; the rest are estimated by SkillCorner.", "Twenty matches from one league. The pattern matches earlier tracking studies, but the exact numbers are this sample's.", "Part of the dip after a peak spell may be the game calming down, not only tired players."],
    "08": ["Substitutes may be told to press, so part of the gap may be role, not fatigue.", "Starters tired enough to be taken off are not in the comparison, which if anything makes the gap smaller than the true effect.", "Pressures are on-ball defensive actions recorded by analysts, not a physical measure."],
    "09": ["These are associations: a keeper covering little of the goal is often a keeper already beaten by a pass or a cross.", "The freeze frame is one instant; it does not show the keeper's stance, balance or movement.", "Penalties are excluded: they need a different study (Match 10)."],
    "10": ["Twenty shoot-outs is a small sample: only 14 kicks where a miss lost the shoot-out and 18 where a goal won it, so those two rates are reported but not compared.", "Shoot-out takers are not the same players as in-match takers; part of the gap may be who takes them, not only pressure.", "Placement is where the ball crossed the line, not where the taker aimed, and the keeper's dive direction is not in the data."],
    "11": ["Players still on the pitch at 90 minutes are the ones coaches chose to keep on, so the full-match group may be those having a good game.", "The difficulty model sees the pass, not the receiver's run or the defender's position, so some late-match changes in risk are not captured.", "Effects are about one to one and a half percentage points: real and consistent, but small next to the 85% of passes that are completed."],
  };
  const ending = id === "06"
    ? scene("90'", "Full time", "Findings", p6Findings()) + scene("90+'", "Post-match", "Limits", limits)
    : LIMITS[id] && done ? scene("90'", "Full time", "Final whistle", `<p>The results above are final for this match.</p>`) + scene("90+'", "Post-match", "Limits", `<ul class="l">${LIMITS[id].map(t => `<li>${t}</li>`).join("")}</ul>`)
    : done ? scene("90'", "Full time", "Final whistle", `<p>The results above are final for this match.</p>`) : "";
  const GAME_T = { "07": "Make the change", "08": "Make the change", "09": "Put the keeper in position", "10": "The shoot-out", "11": "Take him on" };
  const nextCard = next
    ? `<a class="nu" href="${next.slug}"><span class="kicker">Next match · ${next.no}</span><b>${next.title}</b><span class="arrow">Walk out →</span></a>`
    : `<a class="nu" href="../#season"><span class="kicker">Season over</span><b>Back to the fixtures</b><span class="arrow">→</span></a>`;
  root.innerHTML = `
    <div class="bug"><button class="b-fj" type="button" data-card aria-label="Open Fayek Mubarrat's player card" title="Open my player card">Fayek</button><span class="b-m">Match ${p.no}</span><b class="b-t" id="mclock">PRE</b><span class="b-s ${done ? "ft" : "live"}">${done ? "FT" : "● LIVE"}</span></div>
    <div class="l3" id="l3" role="status"><b id="l3k">Pre-match</b><span id="mlabel">The tunnel. Scroll to walk out.</span></div>
    <section class="opener" id="opener" aria-label="Match ${p.no} introduction">
      <div class="op-lights" aria-hidden="true"></div>
      ${opArt()}
      <div class="wrap op-txt">
        <a class="back" href="../#season">← All 11 projects</a>
        <div class="op-strip"><b>Match ${p.no}</b><span>${STORY[id]}</span></div>
        <h1>${p.title}</h1>
        <p class="op-q">${p.q}</p>
        <div class="op-meta">${pill(p.id)}<a class="op-ko" href="#sc0">Kick off ↓</a></div>
        <nav class="op-time" id="op-time" aria-label="Jump to a part of this match"></nav>
      </div>
    </section>
    ${scene("0'", "Kick-off", "The question", `<p class="q">${p.q}</p><div class="txt"><p>${p.desc}</p></div>${factsBox}`)}
    ${scene("15'", "First half", "How it was played", `<ol class="plays">${p.method.map(m => `<li>${m}</li>`).join("")}</ol>`)}
    <section class="scene" data-min="45'"><div class="ghost" aria-hidden="true">HT</div><div class="wrap"><div class="scene-head rv"><div class="kicker">45' · Half-time</div><h2>${id === "05" ? "The dashboard" : "The match in data"}</h2></div><div class="panel rv vis" id="vis"></div></div></section>
    ${scene("60'", "Your call", "Call it before you see it", `<div class="call" id="call"><p class="cq">${CALLS[id].q}</p><div class="opts" role="group" aria-label="Your prediction">${CALLS[id].opts.map((o, k) => `<button type="button" data-k="${k}">${o}</button>`).join("")}</div><div class="call-out" id="call-out" aria-live="polite"></div></div>`)}
    ${resHTML ? scene("70'", "Second half", done ? "The result" : id === "01" && S.p1 && S.p1.results ? "Pilot result" : "Where it stands", resHTML) : ""}
    ${["07", "08", "09", "10", "11"].includes(id) && done ? scene("80'", "Your turn", GAME_T[id], `<div class="mgame" id="game"></div>`, true) : ""}
    ${ending}
    <section class="scene post" data-min="FT"><div class="wrap">
      <div class="kicker rv">After the match</div>
      <div class="tech rv">${p.tech.map(t => `<span>${t}</span>`).join("")}</div>
      <p class="chart-cap rv" style="margin-top:12px">Code lives in my research repository and will be published alongside the results.</p>
      <div class="next-up rv">${nextCard}<a class="nu ghosty" href="../#matchday"><span class="kicker">Back to the pitch</span><b>Play the opening game</b><span class="arrow">⚽</span></a></div>
      ${prev ? `<p style="margin-top:18px"><a class="more" href="${prev.slug}">← Previous: Match ${prev.no} · ${prev.short}</a></p>` : ""}
    </div></section>`;

  root.classList.toggle("is-ft", done);
  // the call: pick once, then the verdict (or "locked in" while the result does not exist yet)
  const sfx = name => name && window.FJSound && window.FJSound.play(name);
  function showCall(pick, fresh) {
    const C = CALLS[id], box = document.getElementById("call"), out = document.getElementById("call-out");
    box.classList.add("made");
    box.querySelectorAll("button").forEach((b, k) => { b.disabled = true; b.classList.toggle("pick", k === pick); if (C.ans != null) b.classList.toggle("ans", k === C.ans); });
    const t = callTally(), tally = `<span class="tally">Your season: <b>${t.right} of ${t.decided}</b> matched the data${t.locked ? ` · ${t.locked} locked in` : ""}</span>`;
    if (C.ans == null) { out.innerHTML = `<p><b class="lk">◷ Locked in.</b> You picked ${C.opts[pick]}. The answer appears here once the human labels are in.</p>${tally}`; if (fresh) sfx("whistle"); }
    else if (pick === C.ans) { out.innerHTML = `<p><b class="ok">✓ Called it.</b> ${C.why()}</p>${tally}`; if (fresh) sfx("roar"); }
    else { out.innerHTML = `<p><b class="lk">Good shout.</b> The data says “${C.opts[C.ans]}”. ${C.why()}</p>${tally}`; if (fresh) sfx("whistle"); }
  }
  { const m = myCalls();
    if (m[id] != null) showCall(m[id], false);
    else document.querySelectorAll("#call button").forEach(b => b.addEventListener("click", () => {
      const k = +b.dataset.k, mm = myCalls(); mm[id] = k; try { localStorage.setItem("fj-calls", JSON.stringify(mm)); } catch (e) {}
      showCall(k, true); window.fjEvent && fjEvent(`call-${id}-${CALLS[id].ans == null ? "locked" : k === CALLS[id].ans ? "right" : "wrong"}`); })); }  // replay tags only once a match has results
  if (id === "05") renderDashboard(document.getElementById("vis"));
  else VIS[id](document.getElementById("vis"), true);
  if (id === "06") p6Charts();
  if (id === "02" && S.p2 && S.p2.results) bindExplorer();

  // broadcast commentary: one line per scene, from the data where possible
  const r2 = S.p2 && S.p2.results, r3 = S.p3 && S.p3.results, r4 = S.p4 && S.p4.results, r6 = S.p6 && S.p6.results;
  const SAY = {
    "01": { "0'": "Can general sentiment tools read supporter sarcasm?", "15'": "Five systems, one blind human-labelled test set",
            "45'": "The benchmark board", "70'": S.p1 && S.p1.results ? (S.p1.results.pilot ? `Pilot result: ${S.p1.results.n_human} blind labels` : "The benchmark result") : "Pipeline built; blind test labels come next" },
    "02": { "0'": "How fast does mood swing when a goal goes in?", "15'": "Every comment placed on the match clock",
            "45'": r2 ? `Average response to ${n(r2.goal_counts.for + r2.goal_counts.against)} goals` : "The goal-response study",
            "70'": r2 ? `Volume peaks ${r2.lag_minutes.for} minutes after a goal; mood moves about ±${Math.max(Math.abs(r2.effect.for.mean), Math.abs(r2.effect.against.mean)).toFixed(1)}` : "Scoring in progress",
            "90'": r2 ? "Final whistle" : "No final whistle yet" },
    "03": { "0'": "Does pre-match mood predict the crowd?", "15'": "Form, opponent and timing first, then sentiment",
            "45'": "Thirteen Championship clubs", "70'": r3 ? "Verdict: sentiment adds nothing out of sample" : "Still in play",
            "90'": r3 ? "Final whistle: a clean null result" : "No final whistle yet" },
    "04": { "0'": "What happened when tickets went to £66?", "15'": "A forecast of the weeks without the event",
            "45'": "The ticket and the timeline",
            "70'": r4 ? `Pricing talk ran ×${r4.events.E1.relative_week1.toFixed(1)} the forecast; anger stayed flat` : "Scoring in progress",
            "90'": r4 ? "Final whistle" : "No final whistle yet" },
    "05": { "0'": "A weekly supporter-mood briefing for a club", "15'": "One season, scored week by week",
            "45'": "Replay the 2023/24 season: press play", "90'": "Live with real data" },
    "07": { "0'": "Do players run less as the match goes on?", "15'": "Every player as a speed trace", "45'": "Running by 15-minute block",
            "70'": "Output falls late, and dips after every intense spell", "90'": "Final whistle", "90+'": "Post-match: the limits" },
    "08": { "0'": "Fresh legs or tired legs: same player, last 15 minutes", "15'": "The player compared with himself", "45'": "Fresh vs full match",
            "70'": "Fresh substitutes press about a fifth more", "90'": "Final whistle", "90+'": "Post-match: the limits" },
    "09": { "0'": "Where was the keeper when the shot was struck?", "15'": "Pitch geometry from the freeze frame", "45'": "Goal rate by distance and cover",
            "70'": "The keeper's position adds real information", "90'": "Final whistle", "90+'": "Post-match: the limits" },
    "10": { "0'": "Same kick, same spot: what does pressure change?", "15'": "Every penalty, in play and in shoot-outs", "45'": "Where penalties go in",
            "70'": "Shoot-out kicks are scored less often", "90'": "Final whistle", "90+'": "Post-match: the limits" },
    "11": { "0'": "Does touch fade with the legs?", "15'": "Every pass scored against its difficulty", "45'": "Passing above expected, minute by minute",
            "70'": "Technique holds; substitutes need time to settle", "90'": "Final whistle", "90+'": "Post-match: the limits" },
    "06": { "0'": "Can fan data be linked without exposing anyone?", "15'": "Pseudonyms, k-anonymity and suppression",
            "45'": "How the linkage works", "70'": "Effects survive protection", "90'": "Full time: findings", "90+'": "Post-match: the limits" },
  };
  for (const k in SAY) SAY[k]["60'"] = "Your call: predict it before the result";
  ["07", "08", "09", "10", "11"].forEach(k => { if (SAY[k]) SAY[k]["80'"] = "Your turn: play it with the real numbers"; });
  const say = m => (SAY[id] && SAY[id][m]) || (m === "FT" ? "Full time. Next match, or back to the pitch." : "");

  // reveal scenes, run the clock, play the tunnel
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -10% 0px" });
  document.querySelectorAll(".rv").forEach(e => io.observe(e));
  const clockEl = document.getElementById("mclock"), lab = document.getElementById("mlabel"), scenes = [...document.querySelectorAll(".scene")];
  let lastKey = null, l3t = null, ticking = false; const heard = new Set(); const l3 = document.getElementById("l3");
  // chapter bar in the opener: one stop per scene, built from the scenes themselves
  scenes.forEach((sc, k) => sc.id = "sc" + k);
  document.getElementById("op-time").innerHTML = scenes.map((sc, k) => {
    const kk = sc.querySelector(".kicker"), lbl = kk ? kk.textContent.split("·").pop().trim() : "";
    return `<a href="#sc${k}" style="--d:${(1 + k * .07).toFixed(2)}s"><b>${sc.dataset.min === "FT" ? "FT" : sc.dataset.min}</b><span>${sc.dataset.min === "FT" ? "After the match" : lbl}</span></a>`; }).join("");
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  function frame() {
    ticking = false;
    // read everything first, then write, so the browser lays out once per frame
    const tops = scenes.map(sc => sc.getBoundingClientRect().top);
    let cur = null;
    tops.forEach((t, k) => { if (t < innerHeight * .45) cur = scenes[k]; if (t < innerHeight * .8 && !scenes[k].classList.contains("cut")) scenes[k].classList.add("cut"); });
    const key = cur ? cur.dataset.min : "PRE";
    if (key !== lastKey) {
      lastKey = key; clockEl.textContent = cur ? key : "PRE";
      if (!heard.has(key)) { heard.add(key); sfx(key === "0'" ? "whistle" : key === "70'" && done ? "swell" : done && (key === "90'" || (key === "FT" && !heard.has("90'"))) ? "fulltime" : ""); }
      const k = cur && cur.querySelector(".kicker");
      document.getElementById("l3k").textContent = cur ? (k ? k.textContent.trim() : "Full time") : "Pre-match";
      lab.textContent = cur ? (say(key) || (k ? k.textContent.split("·").pop().trim() : "")) : "Pre-match. Kick off when ready.";
      l3.classList.remove("on"); clearTimeout(l3t);
      if (cur) { void l3.offsetWidth; l3.classList.add("on"); l3t = setTimeout(() => l3.classList.remove("on"), 5200); }
    }
  }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ---------- Matches 07 to 09: player research ---------- */
  function p7Results() {
    const r = S.p7.results, B = r.blocks, pc = v => Math.round(v * 100), ci = (k, b) => `${pc(B[k].ci[b][0])} to ${pc(B[k].ci[b][1])}%`, t = r.transient, L = r.last15;
    return `<p><b>Running falls late in the match.</b> In the last 15 minutes, full-match players covered ${pc(B.dist.relative[5])}% of the distance per minute they covered in the first 15 (95% interval ${ci("dist", 5)}), did ${pc(B.hsr.relative[5])}% of the high-speed running (${ci("hsr", 5)}) and ${pc(B.spr.relative[5])}% of the sprinting (${ci("spr", 5)}). ${Math.round(B.dist.second_half_change_pct.share_players_lower * 100)}% of players covered less ground per minute after half-time.</p>
      <p><b>Intense spells are followed by a dip.</b> In the 5 minutes after each player's most intense 5 minutes, his high-speed running was ${pc(t.next_vs_avg)}% of his own average (${pc(t.ci[0])} to ${pc(t.ci[1])}%, ${n(t.n)} player-halves).</p>
      <p><b>Substitutes bring the intensity back.</b> In the last 15 minutes, substitutes did ${L.sub.hsr_pm.toFixed(1)} m of high-speed running per minute against ${L.full.hsr_pm.toFixed(1)} m for players who had played the whole match (${n(L.sub.n)} substitute appearances; descriptive only).</p>`;
  }
  function p8Results() {
    const r = S.p8.results, x = r.late_75_90.pressures, y = r.late_60_75.pressures, ps = (k, q) => (100 * q[k] / q.starter_mean).toFixed(0);
    const T = r.late_75_90_tournaments.pressures, Lg = r.late_75_90_leagues.pressures;
    return `<div class="facts" style="margin-top:0"><div><b>+${x.pct_vs_starter.toFixed(1)}%</b><span>pressures per 15 minutes when fresh, same player</span></div><div><b>${n(r.late_75_90.n_players_both_roles)}</b><span>players seen in both roles</span></div><div><b>${n(r.n_matches)}</b><span>matches</span></div></div>
      <p><b>The same player presses more when fresh.</b> In the last 15 minutes of normal time a player made ${x.coef.toFixed(2)} more pressures per 15 minutes when he had just come on than when he had played the whole match, on a starter average of ${x.starter_mean.toFixed(2)} (95% interval ${ps("lo", x)} to ${ps("hi", x)}%).</p>
      <p><b>The gap grows as the match goes on.</b> Between minutes 60 and 75 it was ${y.pct_vs_starter.toFixed(0)}% (${ps("lo", y)} to ${ps("hi", y)}%). It holds in leagues (${Lg.pct_vs_starter.toFixed(0)}%) and international tournaments (${T.pct_vs_starter.toFixed(0)}%).</p>`;
  }
  function p9Results() {
    const r = S.p9.results, a = r.all_shots, o = r.on_target, c = a.odds_ratio_per_sd.covered, co = o.odds_ratio_per_sd.covered;
    return `<p><b>The keeper's position adds information.</b> A model that knows only the shot (distance, angle, body part, set piece, first time, under pressure) reaches an AUC of ${a.base.auc.toFixed(3)}; adding where the keeper stands raises it to ${a.with_gk.auc.toFixed(3)}, close to StatsBomb's own xG (${a.sb_xg_auc.toFixed(3)}).</p>
      <p><b>Covering the goal matters most.</b> Each extra ${Math.round(c.sd * 100)} percentage points of goal covered went with ${Math.round((1 - c.or_) * 100)}% lower odds of a goal (odds ratio ${c.or_.toFixed(2)}, 95% interval ${c.lo.toFixed(2)} to ${c.hi.toFixed(2)}), and ${Math.round((1 - co.or_) * 100)}% lower odds on shots on target (${co.or_.toFixed(2)}, ${co.lo.toFixed(2)} to ${co.hi.toFixed(2)}).</p>
      <p><b>Off the line is a warning sign, not a cause.</b> Keepers further off their line conceded more, mostly because they are off it when already beaten or rushing out in a one-on-one.</p>`;
  }

  function p10Results() {
    const r = S.p10.results, pc = v => Math.round(v * 100), ci = q => `${pc(q.ci[0])} to ${pc(q.ci[1])}%`, st = r.by_state, d = r.shootout_minus_in_game, rf = r.by_foot["Right Foot"].dir, lf = r.by_foot["Left Foot"].dir;
    return `<p><b>Shoot-outs are harder.</b> Takers scored ${pc(r.shootout.rate)}% of shoot-out kicks (${ci(r.shootout)}) against ${pc(r.in_game.rate)}% of penalties during play (${ci(r.in_game)}): ${pc(-d.diff)} points lower, 95% interval ${pc(-d.ci[1])} to ${pc(-d.ci[0])}. Keepers saved ${r.shootout.saved} of ${r.shootout.n} shoot-out kicks.</p>
      <p><b>The decisive kicks are too few to judge.</b> Kicks where a goal won the shoot-out went in ${pc(st.goal_wins.rate)}% of the time (${st.goal_wins.n} kicks) and kicks where a miss lost it ${pc(st.miss_loses.rate)}% (${st.miss_loses.n} kicks). The intervals overlap almost entirely, so this sample cannot say whether "must score" kicks are harder.</p>
      <p><b>Height beats corners.</b> Kicks above about 1.3 m went in ${pc(r.high_vs_low.high.rate)}% of the time against ${pc(r.high_vs_low.low.rate)}% for low kicks: keepers saved ${r.high_vs_low.high.saved} high kicks and ${r.high_vs_low.low.saved} low ones. Right-footed takers went to their left ${pc(rf.left)}% of the time; left-footed takers to their right ${pc(lf.right)}%.</p>`;
  }
  function p11Results() {
    const r = S.p11.results, W = r.full_match.window_vs_first, L = r.last15_sub_vs_full.effect, st = r.settling, pt = v => (v * 100).toFixed(1), dw = r.dribbles.window_vs_first[4], c0 = r.full_match.curve[0], c5 = r.full_match.curve[5];
    return `<p><b>Passing does not fade.</b> For full-match outfield players, completion above what each pass's difficulty predicts was ${pt(W[4].coef)} points higher in the last 15 minutes than in the first 15, inside the same player's same match (95% interval ${pt(W[4].lo)} to ${pt(W[4].hi)}). Raw completion barely moved (${pt(c0.comp)}% to ${pt(c5.comp)}%) while the passes attempted got harder (expected ${pt(c0.xc)}% to ${pt(c5.xc)}%).</p>
      <p><b>Fresh legs, colder touch.</b> In the last 15 minutes the same player passed ${pt(-L.coef)} points less accurately when he had just come on than when he had played the whole match (${pt(-L.hi)} to ${pt(-L.lo)}; ${n(r.last15_sub_vs_full.n_players_both_roles)} players seen in both roles). The gap is largest in a substitute's first 5 minutes (${pt(st[0].above)} points) and has mostly closed after 15 (${pt(st[3].above)}, interval including zero).</p>
      <p><b>Take-ons hold up too.</b> ${pt(r.dribbles.success)}% of ${n(r.dribbles.n)} dribbles beat the defender, fewer the nearer the goal: ${pt(Math.min(...r.dribble_zones.cells.filter(c => c.zx === r.dribble_zones.cols - 1).map(c => c.rate)))} to ${pt(Math.max(...r.dribble_zones.cells.filter(c => c.zx === r.dribble_zones.cols - 1).map(c => c.rate)))}% in the last 20 metres; for full-match players, success in the last 15 minutes was ${pt(dw.coef)} points from the first 15 (${pt(dw.lo)} to ${pt(dw.hi)}): no sign of decline.</p>
      <p class="chart-cap">Put together with Match 07: legs tire late in a match, but touch and passing hold up. The cost shows up in substitutes who need a few minutes to settle.</p>`;
  }

  /* ---------- Match 06 extras ---------- */
  function p6Results() {
    return `<div class="panel" style="margin-top:4px"><h4>How identifiable is each release?</h4><p class="chart-cap">Share of the 20,000 synthetic supporters who are unique, or in a group under five, on the listed fields.</p><div id="c-risk"></div></div>
      <div class="panel" style="margin-top:14px"><h4>Supporter mood and attendance by segment</h4><p class="chart-cap">Released aggregates only. Match-by-match buyers follow the mood series; season-ticket holders hardly move.</p><div id="c-rates"></div></div>
      <div class="panel" style="margin-top:14px"><h4>Does aggregation lose the signal?</h4><p class="chart-cap">Effect of a one-standard-deviation change in mood on the log-odds of attending, by segment.</p><div id="c-eff"></div></div>`;
  }
  function p6Findings() {
    const r = S.p6.results, lv = Object.keys(r.risk), L = r.effects["Local match-by-match"], ST = r.effects["Season ticket"];
    return `<p><b>Raw ticketing data is identifying.</b> Every synthetic supporter is unique on exact age, gender, full postcode and seat block, and after coarsening to age band and postcode district about ${Math.round(r.risk[lv[1]].unique_pct)}% are still unique. Individual records should never leave the club, even without names.</p>
      <p><b>Segment-level linkage keeps the signal.</b> For local match-by-match buyers, the estimate from released aggregates is ${L.aggregate_estimate.toFixed(3)} against ${L.individual_estimate.toFixed(3)} from individual records. Match-by-match buyers are about ${Math.round(L.aggregate_estimate / ST.aggregate_estimate)} times more sensitive to mood than season-ticket holders.</p>
      <p><b>Suppression costs little at this grain.</b> No match × segment cell fell below 10. At segment × postcode district × age band, ${Math.round(r.pct_cells_suppressed_segment_x_district_x_age)}% of cells would be suppressed, which shows where the line should be drawn.</p>
      <p>Both routes slightly underestimate the value used to generate the data because individual tastes vary. That is a property of the model, the same in both, not a cost of aggregation.</p>`;
  }
  function p6Charts() {
    const r = S.p6.results, lv = Object.keys(r.risk), pct = v => Math.round(v) + "%";
    Charts.bars(document.getElementById("c-risk"), { cats: ["Exact age, gender, postcode, block", "Age band, gender, district, block", "Age band, postcode district", "Segment only (released)"],
      horizontal: true, labelWidth: 230, max: 100, valueFormat: pct,
      series: [{ name: "Unique (k = 1)", v: lv.map(l => r.risk[l].unique_pct), color: "var(--lime)" }, { name: "In a group under 5", v: lv.map(l => r.risk[l].k_lt5_pct), color: "#5fa37a" }] });
    const segs = Object.keys(r.rates);
    Charts.line(document.getElementById("c-rates"), { x: r.mood.map((_, k) => k + 1), yMin: 0, yMax: 1, yFormat: v => Math.round(v * 100) + "%", xFormat: v => "Match " + v,
      xTicks: [1, 5, 10, 15, 20, 23], tipFormat: v => (v * 100).toFixed(1) + "%",
      series: segs.map((s, k) => ({ name: s, y: r.rates[s], color: ["var(--lime)", "#5fd0ff", "var(--amber)"][k] }))
        .concat([{ name: "Supporter mood (scaled)", y: r.mood.map(v => .55 + v * .08), color: "var(--muted)", dash: "4 4", width: 1.5 }]) });
    Charts.bars(document.getElementById("c-eff"), { cats: segs, horizontal: true, labelWidth: 190, valueFormat: v => v.toFixed(2),
      series: [{ name: "Value used to generate the data", v: segs.map(s => r.effects[s].true_beta), color: "var(--muted)" },
               { name: "From individual records", v: segs.map(s => r.effects[s].individual_estimate), color: "#5fa37a" },
               { name: "From released aggregates", v: segs.map(s => r.effects[s].aggregate_estimate), color: "var(--lime)" }] });
  }

  /* ---------- Match 02 results: per-match explorer ---------- */
  function matchExplorer() {
    const r = S.p2.results;
    return `<div class="facts" style="margin-top:0"><div><b>${n(r.n_matches)}</b><span>matches with a usable live thread</span></div><div><b>${n(r.n_comments)}</b><span>comments placed on the match clock</span></div>
      <div><b>${n(r.goal_counts.for)} / ${n(r.goal_counts.against)}</b><span>goals scored / conceded in the study</span></div></div>
      <div class="txt" style="margin-top:18px">
      <p><b>The thread reacts within minutes.</b> Comment volume peaks about ${r.lag_minutes.for} minutes after a goal, at about ${r.study.for.vol.mean[12 + r.lag_minutes.for].toFixed(1)} times the match's average rate after a Leeds goal.</p>
      <p><b>Scoring and conceding move the mood by about the same amount.</b> In the five minutes after a Leeds goal, net sentiment sits ${r.effect.for.mean.toFixed(2)} above its pre-goal level; after a goal conceded it sits ${Math.abs(r.effect.against.mean).toFixed(2)} below (net sentiment runs from −1 to +1).</p>
      <p><b>The last fifteen minutes follow the result.</b> Net sentiment ends at ${r.end_of_match_by_result.W.mean.toFixed(2)} in wins (${r.end_of_match_by_result.W.count} matches), ${r.end_of_match_by_result.D.mean.toFixed(2)} in draws (${r.end_of_match_by_result.D.count}) and ${r.end_of_match_by_result.L.mean.toFixed(2)} in defeats (${r.end_of_match_by_result.L.count}). Even wins end slightly below zero: live threads are a critical place.</p>
      <p class="chart-cap">Sentiment and emotion come from off-the-shelf models (Twitter-RoBERTa, GoEmotions) without football fine-tuning, so read levels with care; the changes around goals are the more reliable part.</p></div>
      <div class="panel" style="margin-top:14px"><h4>One match, minute by minute</h4><select id="mx" style="background:#030604;color:var(--chalk);border:1px solid var(--line-2);padding:8px;border-radius:4px;font:inherit;max-width:100%">
      ${r.matches.map((m, k) => `<option value="${k}">${fmtDate(m.date)} · ${m.home ? "v" : "at"} ${esc(m.opponent)} · ${esc(m.result || "")} ${esc(m.home ? m.score : String(m.score).split("-").reverse().join("-"))}</option>`).join("")}</select><div id="mx-c" style="margin-top:12px"></div></div>`;
  }
  function bindExplorer() {
    const r = S.p2.results, sel = document.getElementById("mx");
    const draw = () => {
      const m = r.matches[+sel.value], t = m.timeline.t;
      Charts.line(document.getElementById("mx-c"), { x: t, height: 280, xTicks: [0, 15, 30, 45, 78, 93, 108], xFormat: v => (v <= 50 ? Math.round(v) : Math.round(v - 18)) + "'",
        bands: [{ x0: 46, x1: 62, label: "HT", bottom: true }], marks: m.goals.map(g => ({ x: g.t, label: g.side === "for" ? "⚽ Leeds" : "⚽ opp", color: g.side === "for" ? "var(--lime)" : "var(--red)" })),
        series: [{ name: "Net sentiment", y: m.timeline.net, color: "var(--chalk)" }, { name: "Joy + excitement", y: m.timeline.pos_emo, color: "var(--lime)", width: 1.5 },
                 { name: "Anger + annoyance + disappointment", y: m.timeline.neg_emo, color: "var(--red)", width: 1.5 }],
        yFormat: v => v.toFixed(1), tipFormat: v => v.toFixed(2) });
    };
    sel.addEventListener("change", draw); draw();
  }
  function p1Results() {
    const r = S.p1.results, se = r.sentiment, f = v => v.toFixed(2), ci = c => `${f(c[0])} to ${f(c[1])}`;
    const sys = Object.keys(se).sort((a, b) => se[b].macro_f1 - se[a].macro_f1);
    const off = sys.filter(k => k !== "AI-drafted labels")[0], ft = se["Fine-tuned DistilRoBERTa"], va = se["VADER"];
    const bs = r.sentiment_by_sarcasm, tw = bs["Twitter-RoBERTa"], ir = r.sarcasm["Twitter-RoBERTa irony"], ai = r.sarcasm["AI-drafted labels"];
    const nSar = Math.round(r.sarcasm_rate_ref * r.n_human), tops = Object.keys(r.topic).sort((a, b) => r.topic[b].macro_f1 - r.topic[a].macro_f1);
    const pilot = r.pilot ? `<div class="note" style="margin-top:0;margin-bottom:16px"><b>Pilot result.</b> Scored on the first ${r.n_human} of ${S.p1.n_test} test comments that I have labelled blind. The intervals are wide, and the ranking can change as labelling continues; the claims below are limited to what ${r.n_human} comments support.</div>` : "";
    return `${pilot}<div class="facts" style="margin-top:0"><div><b>${r.n_human}</b><span>comments labelled blind${r.pilot ? " so far" : ""}</span></div><div><b>${Math.round(r.sarcasm_rate_ref * 100)}%</b><span>of them sarcastic, by my reading</span></div>
      <div><b>${f(r.kappa_ai_vs_ref.sentiment)}</b><span>agreement of AI-drafted labels with mine (Cohen's κ, sentiment)</span></div></div>
      <div class="panel" style="margin-top:14px"><h4>Sentiment, macro-F1 against my blind labels (95% bootstrap interval)</h4><table class="bench"><thead><tr><th>System</th><th style="text-align:center">Macro-F1</th><th style="text-align:center">95% interval</th><th style="text-align:center">Accuracy</th></tr></thead>
      <tbody>${sys.map(k => `<tr><td class="sys">${k}</td><td class="v">${f(se[k].macro_f1)}</td><td class="v">${ci(se[k].ci)}</td><td class="v">${Math.round(se[k].acc * 100)}%</td></tr>`).join("")}</tbody></table></div>
      <div class="txt" style="margin-top:18px">
      <p><b>A general lexicon reads supporters badly.</b> VADER scores ${f(va.macro_f1)} (${ci(va.ci)}), the lowest of the five. Its interval only just overlaps that of the best off-the-shelf model.</p>
      <p><b>The best off-the-shelf model is only moderate.</b> ${off} reaches ${f(se[off].macro_f1)} (${ci(se[off].ci)}). Its accuracy falls from ${Math.round(tw.plain * 100)}% on plain comments to ${Math.round(tw.sarcastic * 100)}% on the ${nSar} sarcastic ones, the pattern the benchmark was built to test, though ${nSar} comments are too few to call it settled.</p>
      <p><b>Fine-tuning on AI-drafted labels did not help, at least not yet.</b> The fine-tuned DistilRoBERTa scores ${f(ft.macro_f1)} (${ci(ft.ci)}), not better than the off-the-shelf model. With ${r.n_human} comments the two cannot be separated.</p>
      <p><b>Sarcasm detectors miss most sarcasm.</b> I marked ${Math.round(r.sarcasm_rate_ref * 100)}% of comments as sarcastic. A dedicated irony model finds few of them (F1 ${f(ir.f1)}), and the AI-drafted labels flagged only ${ai.flagged}.</p>
      <p><b>AI-drafted labels are useful but not a substitute for people.</b> They score highest, ${f(se["AI-drafted labels"].macro_f1)}, yet agree with my labels only moderately (κ ${f(r.kappa_ai_vs_ref.sentiment)} for sentiment, ${f(r.kappa_ai_vs_ref.topic)} for topic). That is why the test set is labelled blind by a person, and why models trained on those labels inherit their errors.</p>
      <p><b>Topic is hard for every system.</b> The best topic macro-F1 is ${f(r.topic[tops[0]].macro_f1)} (${tops[0]}); several of the eight topics have only one to six examples so far, so topic scores are the least stable part of this pilot.</p>
      <p class="chart-cap">Sentiment and topic labels are mine, made without seeing any system's output. The AI-drafted labels were produced by an AI assistant (Claude) and are disclosed as such. No comment text is published.</p></div>`;
  }
  function p3Results() {
    const r = S.p3.results, c = r.coef, A = r.ablation, rg = A.Ridge, gb = A["Gradient boosting"], pp = v => (v * 100).toFixed(2);
    const rows = Object.entries(c).filter(([k]) => k.endsWith("_z"));
    const NM = { sent_net: "Net sentiment", sent_neg: "Share negative", anger: "Anger", optimism: "Optimism", log_volume: "Comment volume" };
    return `<div class="facts" style="margin-top:0"><div><b>${n(r.n_matches)}</b><span>home league matches, ${r.n_clubs} clubs</span></div><div><b>${pp(rg.mae_base)}% → ${pp(rg.mae_full)}%</b><span>forecast error without → with sentiment (ridge)</span></div>
      <div><b>${r.corr_sent_form.toFixed(2)}</b><span>correlation of mood with recent form</span></div></div>
      <div class="txt" style="margin-top:18px">
      <p><b>Fan mood did not help predict attendance.</b> Forecasting each club's crowds from a model trained on the other clubs, adding pre-match sentiment moved the average error by ${pp(rg.diff)} points with ridge regression (95% interval ${pp(rg.diff_ci[0])} to ${pp(rg.diff_ci[1])}) and ${pp(gb.diff)} points with gradient boosting (${pp(gb.diff_ci[0])} to ${pp(gb.diff_ci[1])}). Both intervals include zero.</p>
      <p><b>Inside the sample the picture looks better than it is.</b> Adding the five sentiment terms raises R² from ${r.r2_base.toFixed(2)} to ${r.r2_full.toFixed(2)}, and their joint test gives p = ${r.wald_p.toFixed(4)}. But no single term is clearly different from zero, and a clustered test with only ${r.n_clubs} clubs is known to reject too often. I treat the out-of-sample result as the answer.</p>
      <p><b>Why so little signal:</b> attendance hardly moves. Within a club, the standard deviation of crowds from match to match is only ${Math.min(...Object.values(r.club_sd_pct)).toFixed(1)}% to ${Math.max(...Object.values(r.club_sd_pct)).toFixed(1)}%, most likely because most seats are sold as season tickets before any pre-match mood forms.</p>
      <ul class="hyp" style="margin-top:14px"><li><b>H1</b>Partly supported. Mood does move with form, but weakly (r = ${r.corr_sent_form.toFixed(2)}), so raw correlations are only slightly inflated.</li>
      <li><b>H2</b>Supported. With form, opponent and timing controlled, sentiment adds nothing measurable out of sample.</li>
      <li><b>H3</b>Not tested. It needs each club's split of season-ticket and match-by-match sales, which I do not have.</li></ul>
      <p class="chart-cap">Hull City and Watford had too few matches with at least 20 pre-match comments and dropped out, leaving ${r.n_clubs} of 13 clubs. Reddit posters are not a random sample of ticket buyers.</p></div>
      <div class="panel" style="margin-top:14px"><h4>Forecast error, leave one club out (mean absolute error, %)</h4><div id="p3-abl"></div></div>
      <div class="panel" style="margin-top:14px"><h4>Sentiment terms in the fixed-effects model (log attendance per SD, 95% CI)</h4><table class="bench"><thead><tr><th>Feature</th><th style="text-align:center">Estimate</th><th style="text-align:center">95% CI</th><th style="text-align:center">p</th></tr></thead>
      <tbody>${rows.map(([k, v]) => `<tr><td class="sys">${NM[k.replace("_z", "")] || k}</td><td class="v">${v.b.toFixed(3)}</td><td class="v">[${v.lo.toFixed(3)}, ${v.hi.toFixed(3)}]</td><td class="v">${v.p.toFixed(2)}</td></tr>`).join("")}</tbody></table></div>`;
  }
  function p4Results() {
    const R = S.p4.results, e = R.events.E1, e2 = R.events.E2, T = R.tone, pc = v => (v * 100).toFixed(1) + "%", ci = c => `${c[0].toFixed(2)} to ${c[1].toFixed(2)}`;
    return `<div class="facts" style="margin-top:0"><div><b>${(e.pre_mean * 100).toFixed(1)}%</b><span>of comments about pricing, six weeks before</span></div><div><b>${(e.post_week1_mean * 100).toFixed(1)}%</b><span>in the first week after</span></div>
      <div><b>×${e.relative_week1.toFixed(1)}</b><span>vs the model's forecast without the event</span></div></div>
      <div class="panel" style="margin-top:14px"><h4>Daily share of pricing comments vs forecast</h4><div id="p4-c"></div></div>
      <div class="txt" style="margin-top:18px">
      <p><b>Attention jumped, anger did not.</b> After the £66 statement, talk about pricing ran at about ${e.relative_week1.toFixed(1)} times the forecast in the first week (cumulative excess ${ci(e.excess_ci)} share-days, an interval clear of zero). The average anger score across the whole forum did not rise with it: ×${e.anger.relative_week1.toFixed(2)} of forecast, with an interval that includes zero.</p>
      <p><b>The second event was weaker.</b> When 2025/26 season-ticket prices were confirmed, pricing talk ran at ×${e2.relative_week1.toFixed(1)} of forecast, but the interval (${ci(e2.excess_ci)}) includes zero, so I do not count it as a clear effect.</p>
      <p><b>Pricing comments are more negative.</b> ${pc(T.pricing.neg)} of the ${n(T.pricing.n)} pricing comments read as negative, against ${pc(T.other.neg)} of the other ${n(T.other.n)}.</p>
      <p class="chart-cap">r/reddevils, ${n(R.n_comments)} sampled comments over ${R.n_days} days. A comment counts as "pricing" if it matches a fixed keyword rule (ticket, price, season ticket, £66, protest, afford and similar), set before looking at the results. The news broke late on 26 November and the after period starts on 27 November, so the first evening of reaction counts in the baseline; that makes the estimate conservative. Comment share is a measure of attention online, not of how many supporters were affected.</p></div>`;
  }
  if (id === "03" && S.p3 && S.p3.results) {
    const a = S.p3.results.ablation, k = Object.keys(a);
    Charts.bars(document.getElementById("p3-abl"), { cats: k, horizontal: true, labelWidth: 150, valueFormat: v => v.toFixed(2),
      series: [{ name: "Club average only", v: k.map(m => a[m].mae_mean_only * 100), color: "var(--muted)" }, { name: "Baseline features", v: k.map(m => a[m].mae_base * 100), color: "#5fa37a" },
               { name: "Baseline + sentiment", v: k.map(m => a[m].mae_full * 100), color: "var(--lime)" }] });
  }
  if (id === "04" && S.p4 && S.p4.results) {
    const e = S.p4.results.events.E1, x = e.dates.map((_, k) => k), t0 = e.forecast.findIndex(v => v != null);
    Charts.line(document.getElementById("p4-c"), { x, height: 280, yMin: 0, xFormat: k => fmtDate(e.dates[k]).replace(/ \d{4}$/, ""), xTicks: [0, 14, 28, t0, t0 + 14, x.length - 1],
      marks: [{ x: t0, label: "After period starts" }], yFormat: v => (v * 100).toFixed(0) + "%", tipFormat: v => (v * 100).toFixed(2) + "%",
      series: [{ name: "Observed", y: e.observed, color: "var(--lime)" }, { name: "Forecast without the event", y: e.forecast, color: "var(--chalk)", dash: "5 4" },
               { name: "", y: e.lo.map(v => v == null ? null : Math.max(0, v)), color: "var(--muted)", width: 1, noTip: true }, { name: "", y: e.hi, color: "var(--muted)", width: 1, noTip: true }] });
  }

  /* ---------- Match 05: the dashboard ---------- */
  function renderDashboard(el) {
    const D = S.p5 && S.p5.data;
    if (!D) {
      VIS["05"](el, true);
      el.insertAdjacentHTML("beforeend", `<div class="note">This is the dashboard's layout with no data behind it. It will switch on automatically when the football topic model from Match 02 has scored the Leeds United sample. Nothing shown here is a result.</div>`);
      return;
    }
    const W = D.weekly, nW = W.week.length;
    const TOP = { performance: "Team performance", players: "Players", manager: "Manager & tactics", club: "Owners & club", tickets: "Tickets & matchday", transfers: "Transfers", officials: "Referees & opponents" };
    el.innerHTML = `<h4>Club Pulse · Leeds United 2023/24 replay · ${n(D.n_comments)} sampled comments</h4>
      <div class="dash-ctrl"><button id="play" aria-label="Play replay">▶</button><input type="range" id="wk" min="0" max="${nW - 1}" value="${nW - 1}" aria-label="Select week"><span class="wk" id="wkl"></span><button class="ghost" id="latest">Latest</button></div>
      <div class="tiles"><div><div class="l">Mood</div><div class="v" id="t1"></div><div class="d" id="t1d"></div></div><div><div class="l">Negative</div><div class="v" id="t2"></div><div class="d" id="t2d"></div></div>
        <div><div class="l">Top concern</div><div class="v txt" id="t3"></div><div class="d" id="t3d"></div></div><div><div class="l">Model confidence</div><div class="v" id="t4"></div><div class="d" id="t4d"></div></div></div>
      <div class="dash-grid"><div class="panel"><h4>Mood over the season</h4><div id="cm"></div></div><div class="panel"><h4>Alerts</h4><div class="alerts" id="al"></div></div></div>
      <div class="dash-grid"><div class="panel"><h4>Topics this week · colour = how negative</h4><div id="ct"></div></div><div class="panel"><h4>Model monitoring · unsure predictions</h4><div id="cd"></div></div></div>
      <p class="chart-cap" style="margin-top:12px">Independent prototype, not affiliated with Leeds United. No comment text is published here, only aggregates. Topics come from the football topic model in Match 02, which was trained on AI-drafted labels and is still awaiting human validation, so read the topic split as provisional.</p>`;
    const sl = el.querySelector("#wk"), day0 = new Date(D.daily.date[0]), di = s => Math.round((new Date(s) - day0) / 864e5);
    const res = { W: "var(--lime)", D: "var(--amber)", L: "var(--red)" };
    const negCol = v => `hsl(${Math.round(100 - 100 * Math.max(0, Math.min(1, (v - .2) / .4)))} 85% 55%)`;
    const draw = () => {
      const i = +sl.value, end = new Date(new Date(W.week[i]).getTime() + 6 * 864e5), m = Math.round(W.net[i] * 100), dm = i ? m - Math.round(W.net[i - 1] * 100) : 0;
      el.querySelector("#wkl").textContent = "Week of " + fmtDate(W.week[i]);
      el.querySelector("#t1").textContent = (m > 0 ? "+" : "") + m;
      const d1 = el.querySelector("#t1d"); d1.textContent = i ? (dm >= 0 ? "▲ " : "▼ ") + Math.abs(dm) + " vs last week" : ""; d1.className = "d " + (dm >= 0 ? "up" : "down");
      el.querySelector("#t2").textContent = Math.round(W.neg[i] * 100) + "%";
      const sc = Object.keys(TOP).map(t => [t, (W.topics[t][i] || 0) * (W.topic_neg[t][i] || 0)]).sort((a, b) => b[1] - a[1]);
      el.querySelector("#t3").textContent = TOP[sc[0][0]]; el.querySelector("#t3d").textContent = Math.round((W.topic_neg[sc[0][0]][i] || 0) * 100) + "% of it negative";
      el.querySelector("#t4").textContent = Math.round((1 - W.low_conf[i]) * 100) + "%"; el.querySelector("#t4d").textContent = n(W.n[i]) + " comments this week";
      const pts = D.matches.filter(mt => D.daily.date.includes(mt.date)).map(mt => ({ x: di(mt.date), y: (D.daily.mood7[D.daily.date.indexOf(mt.date)] || 0) * 100, color: res[mt.result] || "var(--muted)", title: `${fmtDate(mt.date)} ${mt.home ? "v" : "at"} ${mt.opp} ${mt.score}` }));
      Charts.line(el.querySelector("#cm"), { x: D.daily.date.map(di), height: 280, legend: false, cursor: di(W.week[i]) + 3, points: pts,
        series: [{ name: "Mood (7-day)", y: D.daily.mood7.map(v => v == null ? null : v * 100), color: "var(--chalk)" }],
        xTicks: D.daily.date.filter(d => d.endsWith("-01")).map(di).filter((_, k) => k % 2 === 0), xFormat: v => new Date(day0.getTime() + v * 864e5).toLocaleDateString("en-GB", { month: "short", year: "2-digit" }), yFormat: v => Math.round(v) });
      const cats = Object.keys(TOP);
      Charts.bars(el.querySelector("#ct"), { cats: cats.map(c => TOP[c]), horizontal: true, labelWidth: 160, valueFormat: v => Math.round(v * 100) + "%",
        series: [{ name: "", v: cats.map(c => W.topics[c][i] || 0), colors: cats.map(c => negCol(W.topic_neg[c][i] || 0)) }] });
      Charts.line(el.querySelector("#cd"), { x: W.week.map((_, k) => k), height: 220, yMin: 0, legend: false, cursor: i, series: [{ name: "Unsure", y: W.low_conf.map(v => v * 100), color: "var(--amber)" }],
        xTicks: [0, nW - 1], xFormat: k => fmtDate(W.week[k]).replace(/ \d{4}$/, ""), yFormat: v => Math.round(v) + "%" });
      const al = el.querySelector("#al"), shown = D.alerts.filter(a => new Date(a.date) <= end).reverse();
      al.innerHTML = shown.length ? "" : '<p class="chart-cap">No alerts yet this season.</p>';
      shown.forEach((a, k) => { const dv = document.createElement("div"); dv.className = "alert" + (k > 2 ? " old" : "");
        dv.innerHTML = `<div class="h"><b>${fmtDate(a.date)}</b><span>${Math.round(a.neg * 100)}% negative</span></div><div class="t">Main topic: ${TOP[a.topic] || "Other"}${a.match ? `<br>Nearest match: ${a.match.home ? "v" : "at"} ${esc(a.match.opp)}, ${fmtDate(a.match.date).replace(/ \d{4}$/, "")}: ${esc(a.match.result || "")} ${esc(a.match.home ? a.match.score : String(a.match.score).split("-").reverse().join("-"))}` : ""}</div>`;
        al.appendChild(dv); });
    };
    let tm = null;
    el.querySelector("#play").addEventListener("click", e => { if (tm) { clearInterval(tm); tm = null; e.target.textContent = "▶"; return; } if (+sl.value >= nW - 1) sl.value = 0; e.target.textContent = "❚❚";
      tm = setInterval(() => { if (+sl.value >= nW - 1) { clearInterval(tm); tm = null; e.target.textContent = "▶"; return; } sl.value = +sl.value + 1; draw(); }, 600); });
    el.querySelector("#latest").addEventListener("click", () => { sl.value = nW - 1; draw(); });
    sl.addEventListener("input", draw); draw();
  }
})();
