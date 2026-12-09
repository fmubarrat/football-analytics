/* ==========================================================================
   The Season: content for the six projects and the visual for each one.
   Numbers come only from window.SEASON (data/season.js, built by tools/build_data.py).
   When a result is missing, the visual shows an explicit "awaiting" state.
   ========================================================================== */
(function () {
  const S = window.SEASON || {};
  const C = S.counts || {};
  const n = v => (v == null ? "—" : Number(v).toLocaleString("en-GB"));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const await_ = t => `<span class="await">◷ ${t}</span>`;
  const fmtDate = s => new Date(s).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  const STATUS = {
    "01": S.p1 && S.p1.results ? (S.p1.results.pilot ? ["live", `Pilot result · ${S.p1.results.n_human} of ${S.p1.n_test || 200} labelled`] : ["ft", "Full time"]) : ["live", "Model training · human labels pending"],
    "02": S.p2 && S.p2.results ? ["ft", "Full time"] : ["live", "Data collected · scoring pending"],
    "03": S.p3 && S.p3.results ? ["ft", "Full time"] : ["live", "Data collection in progress"],
    "04": S.p4 && S.p4.results ? ["ft", "Full time"] : ["live", "Data collected · scoring pending"],
    "05": S.p5 && S.p5.data ? ["ft", "Live with real data"] : ["live", "Dashboard built · data integration pending"],
    "06": S.p6 && S.p6.results ? ["ft", "Full time · complete"] : ["wait", "Pending"],
  };
  const pill = id => `<span class="pill ${STATUS[id][0]}">${STATUS[id][1]}</span>`;

  const P = [
    { id: "02", no: "01", slug: "01-match-emotion-leeds", short: "Match Emotion · Leeds",
      title: "Match Minute-by-Minute Emotion: Leeds United",
      q: "When a goal goes in, how fast and how far does supporter mood swing, and does it recover?",
      sub: "Live match threads aligned with goal minutes",
      desc: "Reddit match threads are a live record of how supporters feel while the ball is in play. Aligning every comment with the match clock turns them into an emotion trace for each game, and averaging across goals shows the typical response to scoring and conceding.",
      method: ["Every comment in r/LeedsUnited's live match threads for 2023/24, league, cups and play-offs.",
               "Kick-off times and goal minutes from Wikipedia season pages; comments placed on the match clock allowing for half-time and stoppage time.",
               "Each comment scored for sentiment (Twitter-RoBERTa) and emotion (GoEmotions RoBERTa).",
               "Event study: sentiment and comment volume in the 12 minutes either side of each goal, against the pre-goal baseline, with bootstrap intervals."],
      tech: ["Arctic Shift Reddit archive", "Wikipedia API", "Twitter-RoBERTa", "GoEmotions", "pandas", "Bootstrap CIs"] },
    { id: "01", no: "02", slug: "02-sentiment-benchmark", short: "Sentiment Benchmark",
      title: "Football Fan Sentiment Benchmark",
      q: "How well do general sentiment tools read supporter banter and sarcasm, and does a football-tuned model do better?",
      sub: "Five systems, one human-labelled test set",
      desc: "Off-the-shelf sentiment models are trained on product reviews and tweets. Supporter talk is full of irony, rivalry and in-jokes (\"great, another 0-0\"). This benchmark measures how much that costs, on sentiment, topic and sarcasm, and whether a small model tuned on football language closes the gap.",
      method: ["Annotation pool sampled from Leeds United and Manchester United comments plus posts from 12 other club subreddits, with links, bots and deleted text removed.",
               "Training labels for 1,200 items drafted with an AI assistant (Claude), and disclosed as such.",
               "A 200-item test set labelled blind by me, without seeing the drafted labels: sentiment, one of eight topics, and sarcasm.",
               "Systems compared: VADER, Twitter-RoBERTa, zero-shot DeBERTa-v3, the AI-drafted labels themselves, and DistilRoBERTa fine-tuned on the drafted labels.",
               "Macro-F1 with bootstrap 95% intervals; accuracy on sarcastic vs plain comments; error analysis."],
      tech: ["Python", "PyTorch", "Hugging Face Transformers", "scikit-learn", "VADER", "DeBERTa-v3 zero-shot", "Annotation tool (HTML/JS)"] },
    { id: "03", no: "03", slug: "03-sentiment-attendance", short: "Sentiment & Attendance",
      title: "Does Fan Sentiment Predict Attendance?",
      q: "Does pre-match supporter sentiment add anything to an attendance model once form, opponent and fixture timing are known?",
      sub: "13 Championship clubs, 2023/24",
      desc: "Clubs track attendance closely but rarely connect it to what supporters say in the days before a game. This study asks the honest version of the question: not whether mood and crowds move together (form drives both), but whether sentiment adds information beyond what a club already knows.",
      method: ["Home league matches for 13 Championship clubs, with attendance and kick-off details from Wikipedia.",
               "Pre-match comment samples from each club's subreddit on days −6, −4 and −2 before kick-off.",
               "Baseline features: the opponent's average home crowd, derby, midweek, evening kick-off, holiday fixture, month, points per game and recent form.",
               "Tests: fixed-effects regression with club-clustered errors, and leave-one-club-out forecasts with and without sentiment features."],
      tech: ["statsmodels", "scikit-learn", "Gradient boosting", "Ridge regression", "Wikipedia API", "Arctic Shift"] },
    { id: "04", no: "04", slug: "04-ticket-price-66", short: "£66 Ticket Price Study",
      title: "Ticket Price Protest Event Study: Manchester United £66",
      q: "How did supporter conversation change when remaining match tickets went to £66, and how long did the reaction last?",
      sub: "r/reddevils, October 2024 to April 2025",
      desc: "Price changes are one of the few decisions a club controls directly, and they can provoke organised protest. This event study measures the size and duration of the conversational shock, separating it from ordinary match-day swings.",
      method: ["r/reddevils comments sampled three times a day (06:00, 14:00 and 20:00 UTC), 15 Oct 2024 to 4 Apr 2025.",
               "Events dated from the subreddit itself (post titles and timestamps), from the Supporters' Trust statement to the 2025/26 season ticket announcement.",
               "Outcome: the daily share of comments about tickets and prices, from a transparent keyword rule checked against the topic model.",
               "Structural time-series model fitted on the six weeks before each event with match-day controls, forecast forward; the gap is the estimated excess (the CausalImpact approach)."],
      tech: ["statsmodels UnobservedComponents", "Event study", "Twitter-RoBERTa", "GoEmotions", "pandas"] },
    { id: "05", no: "05", slug: "05-club-pulse", short: "Club Pulse Dashboard",
      title: "Club Pulse Dashboard",
      q: "What would a supporter-sentiment tool for club staff look like, and what should it watch?",
      sub: "A football intelligence prototype",
      desc: "Models are only useful if someone at a club can read them in a minute. Club Pulse replays a season week by week: supporter mood, the topics behind it, alerts on unusual days, and a monitor of the model's own confidence so language drift is caught early.",
      method: ["Leeds United's 2023/24 season replayed from a daily sample of up to 100 r/LeedsUnited comments.",
               "Sentiment, emotion and the football topic classifier from Match 02 applied to every comment.",
               "Alerts when the negative share rises two standard deviations above the previous four weeks, labelled with the dominant topic and nearest match.",
               "A drift panel tracking the share of low-confidence predictions, the signal to re-label and retrain."],
      tech: ["Vanilla JS", "SVG charts", "Python aggregation", "Twitter-RoBERTa", "GoEmotions", "DistilRoBERTa topic model"] },
    { id: "06", no: "06", slug: "06-privacy-safe-linking", short: "Privacy-Safe Linking",
      title: "Privacy-Safe Fan Data Linking",
      q: "Can a club learn how supporter mood relates to ticket sales without ever linking a post to a named supporter?",
      sub: "Synthetic club, 20,000 supporters, 23 home matches",
      desc: "Matching social media accounts to ticket holders is invasive and hard to justify under UK GDPR. The alternative is to link the two sources only by match, time window and supporter segment. This study tests that design on a synthetic club before any real data exists.",
      method: ["A synthetic club of 20,000 supporters with age, gender, postcode, seat block and ticket type; attendance depends on segment, personal taste and a weekly mood series.",
               "Re-identification audit: the share of supporters who are unique, or in groups under five, at each level of detail a club might release.",
               "Release pipeline: keyed HMAC-SHA256 pseudonyms, aggregation to match × segment cells, suppression of cells under 10.",
               "Utility check: the effect of mood on attendance estimated from individual records and from the released aggregates only."],
      tech: ["Python", "pandas", "statsmodels", "HMAC-SHA256", "k-anonymity audit", "Small-cell suppression"] },
  ];

  /* ---------------- visuals ---------------- */
  function vBenchmark(el, full) {
    const r = S.p1 && S.p1.results;
    const sys = ["VADER", "Twitter-RoBERTa", "Zero-shot NLI", "AI-drafted labels", "Fine-tuned DistilRoBERTa"];
    const cell = (task, k, key) => {
      const v = r && r[task] && r[task][k];
      return v ? `<td class="v">${(v[key] * 100).toFixed(1)}</td>` : `<td class="v"><span class="dash">— —</span></td>`;
    };
    const best = task => r ? Object.entries(r[task]).sort((a, b) => b[1].macro_f1 - a[1].macro_f1)[0][0] : null;
    el.innerHTML = `
      <h4>Benchmark scoreboard · macro-F1 (%)</h4>
      <div class="bench-wrap"><table class="bench">
        <thead><tr><th>System</th><th style="text-align:center">Sentiment</th><th style="text-align:center">Topic</th><th style="text-align:center">Sarcasm</th></tr></thead>
        <tbody>${sys.map(k => `<tr><td class="sys">${k}</td>${cell("sentiment", k, "macro_f1")}${r && r.topic[k] ? cell("topic", k, "macro_f1") : '<td class="v"><span class="dash">' + (r ? "n/a" : "— —") + "</span></td>"}${
          k === "AI-drafted labels" || k === "Twitter-RoBERTa" ? (r ? `<td class="v">${((r.sarcasm[k === "Twitter-RoBERTa" ? "Twitter-RoBERTa irony" : k] || {}).f1 * 100 || 0).toFixed(1)}</td>` : '<td class="v"><span class="dash">— —</span></td>') : '<td class="v"><span class="dash">n/a</span></td>'}</tr>`).join("")}</tbody>
      </table></div>
      <div style="margin-top:14px">${r ? (r.pilot ? `<span class="pill live">Pilot: scored on ${n(r.n_human)} blind human labels · intervals are wide</span>` : `<span class="pill ft">Scored on ${n(r.n_test)} human-labelled comments</span>`) : await_("Awaiting human annotation · final evaluation pending")}</div>
      <div class="flow">
        <div><b>${n(S.p1 && S.p1.ai_labels)}</b><span>training labels drafted with an AI assistant</span></div>
        <div><b>${n(S.p1 && S.p1.n_test)}</b><span>test comments, labelled blind by me</span></div>
        <div><b>3</b><span>label layers: sentiment · 8 topics · sarcasm</span></div>
      </div>`;
    if (r) el.querySelectorAll("tbody tr").forEach((tr, i) => { if (sys[i] === best("sentiment")) tr.children[1].classList.add("best"); if (sys[i] === best("topic")) tr.children[2].classList.add("best"); });
  }

  function vTimeline(el, full) {
    const r = S.p2 && S.p2.results;
    if (r && window.Charts) {
      el.innerHTML = `<h4>Average response to a goal · ${n(r.goal_counts.for + r.goal_counts.against)} goals</h4><p class="chart-cap">Change in net sentiment against the pre-goal baseline, minutes relative to the goal. Shaded lines: 95% intervals.</p><div class="c"></div>`;
      const x = r.study.for.net.mean.map((_, i) => i - 12);
      Charts.line(el.querySelector(".c"), { x, height: 260, xFormat: v => (v > 0 ? "+" : "") + v + "'", xTicks: [-12, -6, 0, 6, 12], marks: [{ x: 0, label: "Goal" }],
        series: [{ name: "Leeds score", y: r.study.for.net.mean, color: "var(--lime)", width: 2.5 },
                 { name: "Leeds concede", y: r.study.against.net.mean, color: "var(--red)", width: 2.5 },
                 { name: "", y: r.study.for.net.lo, color: "var(--lime)", width: 1, opacity: .3, noTip: true }, { name: "", y: r.study.for.net.hi, color: "var(--lime)", width: 1, opacity: .3, noTip: true },
                 { name: "", y: r.study.against.net.lo, color: "var(--red)", width: 1, opacity: .3, noTip: true }, { name: "", y: r.study.against.net.hi, color: "var(--red)", width: 1, opacity: .3, noTip: true }],
        yFormat: v => (v > 0 ? "+" : "") + v.toFixed(2) });
      return;
    }
    el.innerHTML = `
      <h4>Match timeline · one trace per game</h4>
      <div class="tl-wrap">
        <div class="tl-halves" style="margin-left:108px"><div>FIRST HALF · 0'–45'</div><div class="ht">HT</div><div>SECOND HALF · 46'–90+'</div></div>
        <div class="tl-lane"><span>Comments / min</span><div class="tl-track">${await_("Scoring in progress")}</div></div>
        <div class="tl-lane"><span>Net sentiment</span><div class="tl-track">${await_("Scoring in progress")}</div></div>
        <div class="tl-lane"><span>Joy vs anger</span><div class="tl-track">${await_("Scoring in progress")}</div></div>
        <div class="tl-lane"><span>Goals</span><div class="tl-track"><span class="mono" style="font-size:.7rem;color:var(--muted)">from Wikipedia match records · aligned after scoring</span></div></div>
        <div class="tl-ticks"><span>0'</span><span>15'</span><span>30'</span><span>45'</span><span>HT</span><span>60'</span><span>75'</span><span>90+'</span></div>
      </div>
      <div class="facts">
        <div><b>${n(C.leeds_live_threads)}</b><span>live match threads (2023/24)</span></div>
        <div><b>${n(C.leeds_thread_comments)}</b><span>comments collected, including post-match threads</span></div>
        <div><b>2</b><span>models per comment: sentiment and 28 emotions</span></div>
      </div>`;
  }

  function vClubs(el, full) {
    const r = S.p3 && S.p3.results;
    const cov = (S.p3 && S.p3.coverage) || [];
    const max = Math.max(1, ...cov.map(c => c.prematch));
    el.innerHTML = `
      <h4>Data coverage · average home crowd 2023/24 (Wikipedia)</h4>
      <div class="clubs">${cov.map(c => `<div class="club ${c.prematch ? "" : "pending"}"><b>${esc(c.club)}</b>
        <div class="att">${c.avg_att ? n(c.avg_att) + " avg" : "—"}</div>
        <div class="bar"><i style="width:${Math.round(100 * c.prematch / max)}%"></i></div>
        <div class="n">${c.prematch ? n(c.prematch) + " pre-match comments" : "downloading"}</div></div>`).join("")}</div>
      ${r ? `<div class="facts"><div><b>${n(r.n_matches)}</b><span>home matches modelled</span></div><div><b>${r.wald_p < 0.001 ? "<0.001" : r.wald_p.toFixed(3)}</b><span>joint test of sentiment terms (p)</span></div>
        <div><b>${(r.ablation["Ridge"].diff * 100).toFixed(2)}</b><span>change in forecast error with sentiment (log-points × 100)</span></div></div>`
          : `<ul class="hyp"><li><b>H1</b>Pre-match sentiment moves with recent form, so raw correlations with attendance will be inflated.</li>
              <li><b>H2</b>Once form, opponent and timing are controlled, sentiment adds little for clubs that sell out on season tickets.</li>
              <li><b>H3</b>Any added value shows up for clubs with more match-by-match buyers.</li></ul>
             <div style="margin-top:14px">${await_("Hypotheses to be tested · no results yet")}</div>`}`;
  }

  function vTicket(el, full) {
    const r = S.p4 && S.p4.results;
    const ev = (S.p4 && S.p4.events) || [];
    el.innerHTML = `
      <div class="ticket" role="img" aria-label="Stylised match ticket showing a price of £66">
        <div class="main"><div class="t1">Admit one · remaining 2024/25 home matches</div><div class="price">£66</div>
          <div class="t2">Flat price · reported 26 Nov 2024</div><div class="barcode"></div></div>
        <div class="stub"><b>EVENT STUDY</b></div>
      </div>
      <ul class="events">${ev.map(e => `<li><b>${fmtDate(e.date).replace(/ 20(\d\d)$/, " '$1")}</b><span>${esc(e.desc)}${e.comments ? ` <span class="mono" style="color:var(--muted);font-size:.72rem">· ${n(e.comments)} comments</span>` : ""}</span></li>`).join("")}</ul>
      <p class="chart-cap" style="margin-top:8px">Dates and descriptions from r/reddevils post titles and timestamps.</p>
      ${r ? `<div class="facts"><div><b>×${r.events.E1.relative_week1.toFixed(1)}</b><span>pricing talk in week one vs forecast</span></div><div><b>${(r.events.E1.peak * 100).toFixed(1)}%</b><span>peak daily share of pricing comments</span></div></div>`
          : `<div class="facts"><div><b>${n(C.reddevils_daily)}</b><span>comments sampled, three slices a day</span></div><div><b>${n(C.reddevils_posts)}</b><span>posts, Sep 2024 to Mar 2025</span></div></div><div style="margin-top:14px">${await_("Scoring pending · no findings yet")}</div>`}`;
  }

  function vPulse(el, full) {
    const live = S.p5 && S.p5.data;
    el.innerHTML = `
      <div class="broadcast">
        <div class="bc-bar"><span><b>CLUB PULSE</b> · Leeds United 2023/24 replay</span><span>${live ? "● LIVE DATA" : "Layout preview"}</span></div>
        <div class="bc-grid">
          <div>Mood</div><div>Negative share</div><div>Top concern</div><div>Model confidence</div>
          <div class="wide">Mood over the season · match results</div><div class="tall">Alerts feed</div>
          <div class="half">Topics this week</div><div class="half">Model monitoring</div>
        </div>
        ${live ? "" : `<div class="bc-stamp"><span>Layout preview · no data connected<br>Waiting for the topic model from Match 02</span></div>`}
      </div>`;
  }

  function vPrivacy(el, full) {
    const r = S.p6 && S.p6.results;
    if (!r) { el.innerHTML = await_("Results pending"); return; }
    const L = r.effects["Local match-by-match"], risk = r.risk, lv = Object.keys(risk);
    el.innerHTML = `
      <div class="ft-board"><div class="ft">FT</div><div class="sc">
        <div><b>${Math.round(risk[lv[0]].unique_pct)}%</b><span>raw records unique on age, gender, postcode, seat</span></div>
        <div><b>${Math.round(risk[lv[3]].unique_pct)}%</b><span>unique in the released data</span></div>
        <div><b>${Math.abs(L.aggregate_estimate - L.individual_estimate).toFixed(3)}</b><span>gap: aggregate vs individual estimate</span></div>
      </div></div>
      <svg class="arch" viewBox="0 0 640 250" role="img" aria-label="Data flow: supporter records stay inside the club; only pseudonymised, aggregated, suppressed match-by-segment counts cross to the analyst, where they are joined with sentiment by match window.">
        <defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--lime)"/></marker></defs>
        <rect class="zone" x="8" y="22" width="300" height="218" rx="6"/><text class="ttl" x="22" y="46">Inside the club</text>
        <rect class="zone" x="364" y="22" width="268" height="218" rx="6"/><text class="ttl" x="378" y="46">Research side</text>
        <line class="wall" x1="336" y1="16" x2="336" y2="246"/><text x="342" y="242" style="fill:var(--red);font-size:10px">no person-level data</text>
        <rect class="node" x="22" y="62" width="128" height="44" rx="4"/><text x="32" y="82">Ticketing records</text><text x="32" y="97" style="fill:var(--muted)">20,000 supporters</text>
        <rect class="node" x="22" y="124" width="128" height="44" rx="4"/><text x="32" y="144">HMAC pseudonyms</text><text x="32" y="159" style="fill:var(--muted)">key stays in club</text>
        <rect class="node key" x="164" y="124" width="136" height="44" rx="4"/><text x="174" y="144">Match × segment</text><text x="174" y="159" style="fill:var(--muted)">cells under 10 cut</text>
        <rect class="node" x="380" y="62" width="236" height="44" rx="4"/><text x="392" y="82">Supporter sentiment index</text><text x="392" y="97" style="fill:var(--muted)">by match window</text>
        <rect class="node key" x="380" y="150" width="236" height="56" rx="4"/><text x="392" y="172">Linked by match + segment</text><text x="392" y="190" style="fill:var(--muted)">effect of mood on attendance</text>
        <path class="flowline" d="M86 106 V122"/><path class="flowline" d="M150 146 H162"/><path class="flowline" d="M300 146 C330 146 340 178 378 178"/><path class="flowline" d="M498 106 V148"/>
      </svg>`;
  }

  const VIS = { "01": vBenchmark, "02": vTimeline, "03": vClubs, "04": vTicket, "05": vPulse, "06": vPrivacy };
  /* "Call it": one prediction per match. The answer is computed from the data, so it is null (locked in) until a result exists. */
  const inc0 = c => c && c[0] <= 0 && c[1] >= 0;
  const CALLS = {
    "01": { q: "Which system will read supporter sentiment best against my blind human labels?",
            opts: ["VADER", "Twitter-RoBERTa", "Zero-shot NLI", "Fine-tuned DistilRoBERTa"],
            ans: (() => { const r = S.p1 && S.p1.results && !S.p1.results.pilot && S.p1.results.sentiment; if (!r) return null;
              const best = Object.keys(r).filter(k => k !== "AI-drafted labels").sort((a, b) => r[b].macro_f1 - r[a].macro_f1)[0];
              const k = ["VADER", "Twitter-RoBERTa", "Zero-shot", "Fine-tuned"].findIndex(o => best.indexOf(o) === 0); return k < 0 ? null : k; })(),
            why: () => { const r = S.p1.results.sentiment, b = Object.keys(r).filter(k => k !== "AI-drafted labels").sort((x, y) => r[y].macro_f1 - r[x].macro_f1)[0];
              return `${b} scored highest, macro-F1 ${r[b].macro_f1.toFixed(2)}.`; } },
    "02": { q: "After a Leeds goal, how long until the match thread is at its loudest?",
            opts: ["About 2 minutes", "About 10 minutes", "Not until half-time"],
            ans: S.p2 && S.p2.results ? (S.p2.results.lag_minutes.for <= 5 ? 0 : S.p2.results.lag_minutes.for <= 15 ? 1 : 2) : null,
            why: () => { const r = S.p2.results; return `Volume peaks about ${r.lag_minutes.for} minutes after a goal, at ${r.study.for.vol.mean[12 + r.lag_minutes.for].toFixed(1)} times the match's average rate.`; } },
    "03": { q: "Does pre-match supporter mood help forecast the size of the crowd?",
            opts: ["Yes, clearly", "A little", "No measurable help"],
            ans: S.p3 && S.p3.results ? (inc0(S.p3.results.ablation.Ridge.diff_ci) && inc0(S.p3.results.ablation["Gradient boosting"].diff_ci) ? 2 : 1) : null,
            why: () => "Out of sample, adding sentiment did not reduce forecast error for either model; both intervals include zero. Crowds hardly move, because most seats are season tickets." },
    "04": { q: "After the £66 ticket statement, what happened on r/reddevils?",
            opts: ["More talk and more anger", "More talk, anger flat", "Hardly any change"],
            ans: S.p4 && S.p4.results ? (() => { const e = S.p4.results.events.E1, talk = e.excess_ci[0] > 0, angry = e.anger.excess_ci[0] > 0; return !talk ? 2 : angry ? 0 : 1; })() : null,
            why: () => { const e = S.p4.results.events.E1; return `Pricing talk ran at ×${e.relative_week1.toFixed(1)} the forecast in the first week; anger was ×${e.anger.relative_week1.toFixed(2)}, with an interval that includes no change.`; } },
    "05": { q: "How many negative-mood alerts fired across Leeds United's 2023/24 season?",
            opts: ["About 3", "About 14", "About 40"],
            ans: S.p5 && S.p5.data ? [3, 14, 40].map(v => Math.abs(v - S.p5.data.alerts.length)).reduce((b, d, k, a) => d < a[b] ? k : b, 0) : null,
            why: () => `${S.p5.data.alerts.length} alerts across the season, each one a spell when the negative share ran 2 standard deviations above normal. Press play on the dashboard to watch them arrive.` },
    "06": { q: "Coarsen the records to age band, gender, postcode district and seat block. How many supporters are still unique?",
            opts: ["Almost none", "About 1 in 5", "More than half"],
            ans: S.p6 && S.p6.results ? (v => v < 5 ? 0 : v < 40 ? 1 : 2)(Object.values(S.p6.results.risk)[1].unique_pct) : null,
            why: () => `${Math.round(Object.values(S.p6.results.risk)[1].unique_pct)}% are still unique, and ${Math.round(Object.values(S.p6.results.risk)[1].k_lt5_pct)}% sit in a group smaller than five. Only segment-level releases are safe.` },
  };
  const myCalls = () => { try { return JSON.parse(localStorage.getItem("fj-calls") || "{}"); } catch (e) { return {}; } };
  const callTally = () => { const m = myCalls(), ids = Object.keys(m).filter(k => CALLS[k]);
    const res = ids.filter(k => CALLS[k].ans != null);
    return { made: ids.length, decided: res.length, right: res.filter(k => m[k] === CALLS[k].ans).length, locked: ids.length - res.length }; };

  window.Season = { P, S, STATUS, pill, VIS, n, esc, await_, fmtDate, CALLS, myCalls, callTally };
})();
