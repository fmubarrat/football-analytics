/* © 2026 Md Fayek Mubarrat Jamee. All rights reserved. Not licensed for reuse; see LICENSE. */
/* ==========================================================================
   The Season: content for the eleven projects and the visual for each one.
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
    "07": S.p7 && S.p7.results ? ["ft", "Full time"] : ["wait", "Pending"],
    "08": S.p8 && S.p8.results ? ["ft", "Full time"] : ["wait", "Pending"],
    "09": S.p9 && S.p9.results ? ["ft", "Full time"] : ["wait", "Pending"],
    "10": S.p10 && S.p10.results ? ["ft", "Full time"] : ["wait", "Pending"],
    "11": S.p11 && S.p11.results ? ["ft", "Full time"] : ["wait", "Pending"],
  };
  const FAN_IDS = ["01", "02", "03", "04", "05", "06"];
  const pill = id => `<span class="pill ${STATUS[id][0]}">${STATUS[id][1]}</span>`;

  const P = [
    { id: "02", group: "fans", no: "01", slug: "01-match-emotion-leeds", short: "Match Emotion · Leeds",
      title: "Match Minute-by-Minute Emotion: Leeds United",
      q: "When a goal goes in, how fast and how far does supporter mood swing, and does it recover?",
      sub: "Live match threads aligned with goal minutes",
      desc: "Reddit match threads are a live record of how supporters feel while the ball is in play. Aligning every comment with the match clock turns them into an emotion trace for each game, and averaging across goals shows the typical response to scoring and conceding.",
      method: ["Every comment in r/LeedsUnited's live match threads for 2023/24, league, cups and play-offs.",
               "Kick-off times and goal minutes from Wikipedia season pages; comments placed on the match clock allowing for half-time and stoppage time.",
               "Each comment scored for sentiment (Twitter-RoBERTa) and emotion (GoEmotions RoBERTa).",
               "Event study: sentiment and comment volume in the 12 minutes either side of each goal, against the pre-goal baseline, with bootstrap intervals."],
      tech: ["Arctic Shift Reddit archive", "Wikipedia API", "Twitter-RoBERTa", "GoEmotions", "pandas", "Bootstrap CIs"] },
    { id: "01", group: "fans", no: "02", slug: "02-sentiment-benchmark", short: "Sentiment Benchmark",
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
    { id: "03", group: "fans", no: "03", slug: "03-sentiment-attendance", short: "Sentiment & Attendance",
      title: "Does Fan Sentiment Predict Attendance?",
      q: "Does pre-match supporter sentiment add anything to an attendance model once form, opponent and fixture timing are known?",
      sub: "13 Championship clubs, 2023/24",
      desc: "Clubs track attendance closely but rarely connect it to what supporters say in the days before a game. This study asks the honest version of the question: not whether mood and crowds move together (form drives both), but whether sentiment adds information beyond what a club already knows.",
      method: ["Home league matches for 13 Championship clubs, with attendance and kick-off details from Wikipedia.",
               "Pre-match comment samples from each club's subreddit on days −6, −4 and −2 before kick-off.",
               "Baseline features: the opponent's average home crowd, derby, midweek, evening kick-off, holiday fixture, month, points per game and recent form.",
               "Tests: fixed-effects regression with club-clustered errors, and leave-one-club-out forecasts with and without sentiment features."],
      tech: ["statsmodels", "scikit-learn", "Gradient boosting", "Ridge regression", "Wikipedia API", "Arctic Shift"] },
    { id: "04", group: "fans", no: "04", slug: "04-ticket-price-66", short: "£66 Ticket Price Study",
      title: "Ticket Price Protest Event Study: Manchester United £66",
      q: "How did supporter conversation change when remaining match tickets went to £66, and how long did the reaction last?",
      sub: "r/reddevils, October 2024 to April 2025",
      desc: "Price changes are one of the few decisions a club controls directly, and they can provoke organised protest. This event study measures the size and duration of the conversational shock, separating it from ordinary match-day swings.",
      method: ["r/reddevils comments sampled three times a day (06:00, 14:00 and 20:00 UTC), 15 Oct 2024 to 4 Apr 2025.",
               "Events dated from the subreddit itself (post titles and timestamps), from the Supporters' Trust statement to the 2025/26 season ticket announcement.",
               "Outcome: the daily share of comments about tickets and prices, from a transparent keyword rule checked against the topic model.",
               "Structural time-series model fitted on the six weeks before each event with match-day controls, forecast forward; the gap is the estimated excess (the CausalImpact approach)."],
      tech: ["statsmodels UnobservedComponents", "Event study", "Twitter-RoBERTa", "GoEmotions", "pandas"] },
    { id: "05", group: "fans", no: "05", slug: "05-club-pulse", short: "Club Pulse Dashboard",
      title: "Club Pulse Dashboard",
      q: "What would a supporter-sentiment tool for club staff look like, and what should it watch?",
      sub: "A football intelligence prototype",
      desc: "Models are only useful if someone at a club can read them in a minute. Club Pulse replays a season week by week: supporter mood, the topics behind it, alerts on unusual days, and a monitor of the model's own confidence so language drift is caught early.",
      method: ["Leeds United's 2023/24 season replayed from a daily sample of up to 100 r/LeedsUnited comments.",
               "Sentiment, emotion and the football topic classifier from Match 02 applied to every comment.",
               "Alerts when the negative share rises two standard deviations above the previous four weeks, labelled with the dominant topic and nearest match.",
               "A drift panel tracking the share of low-confidence predictions, the signal to re-label and retrain."],
      tech: ["Vanilla JS", "SVG charts", "Python aggregation", "Twitter-RoBERTa", "GoEmotions", "DistilRoBERTa topic model"] },
    { id: "06", group: "fans", no: "06", slug: "06-privacy-safe-linking", short: "Privacy-Safe Linking",
      title: "Privacy-Safe Fan Data Linking",
      q: "Can a club learn how supporter mood relates to ticket sales without ever linking a post to a named supporter?",
      sub: "Synthetic club, 20,000 supporters, 23 home matches",
      desc: "Matching social media accounts to ticket holders is invasive and hard to justify under UK GDPR. The alternative is to link the two sources only by match, time window and supporter segment. This study tests that design on a synthetic club before any real data exists.",
      method: ["A synthetic club of 20,000 supporters with age, gender, postcode, seat block and ticket type; attendance depends on segment, personal taste and a weekly mood series.",
               "Re-identification audit: the share of supporters who are unique, or in groups under five, at each level of detail a club might release.",
               "Release pipeline: keyed HMAC-SHA256 pseudonyms, aggregation to match × segment cells, suppression of cells under 10.",
               "Utility check: the effect of mood on attendance estimated from individual records and from the released aggregates only."],
      tech: ["Python", "pandas", "statsmodels", "HMAC-SHA256", "k-anonymity audit", "Small-cell suppression"] },
    { id: "07", group: "players", no: "07", slug: "07-workload-fatigue", short: "Workload & Fatigue",
      title: "How Running Output Changes Across a Match",
      q: "Do players run less as a match goes on, and how quickly do they recover after their most intense spell?",
      sub: "Broadcast tracking, 20 A-League matches",
      desc: "Coaches and sports scientists plan training and substitutions around how much players can repeat high-intensity work. Tracking data turns every player into a speed trace, so the drop in running late in a match, and the dip after an intense spell, can be measured player by player.",
      method: ["SkillCorner open broadcast tracking data: 20 Australian A-League 2024/25 matches at 10 frames per second (MIT licence).",
               "Speeds from positions smoothed over half a second; jumps above 12 m/s treated as tracking errors.",
               "Distance, high-speed running (above 19.8 km/h) and sprinting (above 25.2 km/h) per minute of tracked time, in six 15-minute blocks.",
               "Full-match outfield players compared with their own first 15 minutes; players resampled for 95% intervals.",
               "Transient fatigue: high-speed running in the 5 minutes after each player's most intense 5 minutes, against his own average."],
      tech: ["Python", "pandas", "NumPy", "SkillCorner tracking", "Bootstrap CIs"] },
    { id: "08", group: "players", no: "08", slug: "08-fresh-substitutes", short: "Fresh Legs",
      title: "Fresh Legs: Substitutes Against Tired Starters",
      q: "In the last 15 minutes, does the same player do more when he has just come on than when he has played the whole match?",
      sub: "Event data, 879 matches",
      desc: "Substitutions are the main tool a coach has to manage fatigue during a match. Comparing each player with himself, fresh off the bench and at the end of a full match, shows how much work is lost to tiredness while holding the player and the match fixed.",
      method: ["StatsBomb open event data: 879 matches (World Cups 2018 and 2022, Euros 2020 and 2024, Copa America 2024, Bundesliga 2023/24, and La Liga, Ligue 1 and MLS matches).",
               "For every outfield player: minutes on the pitch and actions in each 15-minute window of normal time.",
               "Pressures (pressing an opponent on the ball), on-ball actions, duels and ball recoveries per 15 minutes on the pitch.",
               "Same player, same team and match: player and team-match fixed effects, with errors clustered by match. 918 players appear both as late substitutes and as full-match starters."],
      tech: ["Python", "pandas", "Fixed-effects regression", "Clustered errors", "StatsBomb open data"] },
    { id: "09", group: "players", no: "09", slug: "09-goalkeeper-position", short: "Goalkeeper Position",
      title: "Where the Goalkeeper Stands",
      q: "Does the goalkeeper's position at the moment of the shot change the chance of a goal, beyond where the shot is taken from?",
      sub: "21,545 shots with freeze frames",
      desc: "Goalkeeper coaches work on positioning: how far off the line to stand and how to narrow the angle. Event data records where the keeper was at the instant of every shot, so the link between position and goals can be measured across thousands of shots.",
      method: ["Every non-penalty shot in the same 879 StatsBomb matches whose freeze frame shows the defending goalkeeper.",
               "Keeper measures: distance off the goal line, distance from the line between ball and goal centre, and the share of the goal mouth his body covers as seen from the ball.",
               "Goal probability from shot features alone (distance, angle, head or foot, set piece, volley, first time, under pressure), then with the keeper measures added.",
               "Match-grouped 5-fold cross-validation; odds ratios with match-clustered errors."],
      tech: ["Python", "scikit-learn", "statsmodels", "Logistic regression", "Pitch geometry"] },
    { id: "10", group: "players", no: "10", slug: "10-penalties-under-pressure", short: "Penalties Under Pressure",
      title: "Penalties Under Pressure",
      q: "Do penalty takers score less often in a shoot-out than during a match, and where does the ball go when they do?",
      sub: "464 penalties, 20 shoot-outs",
      desc: "A penalty is the same kick from the same spot whatever the moment, so any change in how often it goes in comes from the taker and the keeper, not the situation on the pitch. Comparing match penalties with shoot-out kicks, and kicks that decide a shoot-out with ordinary ones, is a direct look at pressure. Placement shows what takers can control.",
      method: ["Every penalty in the same 879 StatsBomb matches: 283 taken during play and 181 in 20 shoot-outs (World Cups 2018 and 2022, Euros 2020 and 2024, Copa America 2024).",
               "For each shoot-out kick: its order and the score before it, which tells whether a goal would win the shoot-out or a miss would lose it.",
               "Placement from where the ball crossed the line, in six zones of the goal seen from the taker: left, centre and right, low and high.",
               "Wilson 95% intervals for each rate; the shoot-out gap resampled by match (2,000 draws)."],
      tech: ["Python", "pandas", "Bootstrap CIs", "Wilson intervals", "StatsBomb open data"] },
    { id: "11", group: "players", no: "11", slug: "11-technique-late-in-matches", short: "Technique Late On",
      title: "Does Technique Hold Up Late in Matches?",
      q: "Do players pass less accurately as they tire, once the difficulty of each pass is taken into account?",
      sub: "760,950 passes, 33,713 dribbles",
      desc: "Running falls late in a match (Match 07), but coaches also worry about touch and decisions. Raw pass completion is misleading, because teams play differently when they lead or chase a game. Scoring every pass against how hard it was separates technique from tactics, and following substitutes from the moment they come on shows how long it takes to settle.",
      method: ["Every open-play pass and dribble in regulation time in the same 879 StatsBomb matches.",
               "Expected completion from pass length, direction, start and end points, height, body part and pressure: a gradient-boosting model, cross-fitted so no pass is scored by a model that saw its match.",
               "Completion above expected per player per 15 minutes; full-match outfield players compared with their own first 15 minutes (appearance fixed effects, errors clustered by match).",
               "Last 15 minutes: substitutes who came on at 60' or later against full-match starters, same player across matches and same team and match.",
               "Dribble success by pitch zone and by period of the match."],
      tech: ["Python", "scikit-learn", "Gradient boosting", "Fixed-effects regression", "Clustered errors", "StatsBomb open data"] },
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

  function vWorkload(el) {
    const r = S.p7 && S.p7.results;
    if (!r || !window.Charts) { el.innerHTML = await_("Results pending"); return; }
    const B = r.blocks, x = [0, 1, 2, 3, 4, 5], pc = v => Math.round(v * 100);
    const ser = (k, name, color) => [{ name, y: x.map(b => B[k].relative[b]), color, width: 2.5 },
      { name: "", y: x.map(b => B[k].ci[b][0]), color, width: 1, opacity: .3, noTip: true }, { name: "", y: x.map(b => B[k].ci[b][1]), color, width: 1, opacity: .3, noTip: true }];
    el.innerHTML = `<h4>Running per minute in each 15-minute block · first block = 100%</h4><p class="chart-cap">${n(r.n_full_match_players)} full-match outfield performances in ${r.n_matches} matches. Faint lines: 95% intervals.</p><div class="c"></div>
      <div class="facts"><div><b>${pc(B.dist.relative[5])}%</b><span>distance per minute, last 15 vs first 15</span></div><div><b>${pc(B.hsr.relative[5])}%</b><span>high-speed running, last 15 vs first 15</span></div><div><b>${pc(r.transient.next_vs_avg)}%</b><span>high-speed running in the 5 minutes after a player's peak spell, vs his average</span></div></div>`;
    const lab = ["0-15'", "15-30'", "30-45'", "45-60'", "60-75'", "75-90'"];
    Charts.line(el.querySelector(".c"), { x, height: 270, xTicks: x, xFormat: v => lab[v], yFormat: v => pc(v) + "%", marks: [{ x: 2.5, label: "HT" }],
      series: [...ser("dist", "Distance", "var(--chalk)"), ...ser("hsr", "High-speed running", "var(--lime)"), ...ser("spr", "Sprinting", "var(--red)")] });
  }
  function vSubs(el) {
    const r = S.p8 && S.p8.results;
    if (!r || !window.Charts) { el.innerHTML = await_("Results pending"); return; }
    const L = r.late_75_90, ks = ["pressures", "onball", "duels", "recoveries"], nm = ["Pressures", "On-ball actions", "Duels", "Ball recoveries"];
    const pct = k => L[k].pct_vs_starter, lo = k => 100 * L[k].lo / L[k].starter_mean, hi = k => 100 * L[k].hi / L[k].starter_mean;
    el.innerHTML = `<h4>Same player, last 15 minutes: fresh substitute vs full-match starter</h4><p class="chart-cap">Difference per 15 minutes on the pitch, as a share of the starter average, after holding the player and the match fixed. ${n(r.late_75_90.n_players_both_roles)} players appear in both roles.</p><div class="c"></div>
      <table class="bench" style="margin-top:12px"><thead><tr><th>Action</th><th style="text-align:center">Starter avg</th><th style="text-align:center">Fresh vs starter</th><th style="text-align:center">95% interval</th></tr></thead>
      <tbody>${ks.map((k, i) => `<tr><td class="sys">${nm[i]}</td><td class="v">${L[k].starter_mean.toFixed(2)}</td><td class="v">${pct(k) > 0 ? "+" : ""}${pct(k).toFixed(1)}%</td><td class="v">${lo(k).toFixed(1)} to ${hi(k).toFixed(1)}%</td></tr>`).join("")}</tbody></table>`;
    Charts.bars(el.querySelector(".c"), { horizontal: true, cats: nm, labelWidth: 130, series: [{ name: "Fresh vs starter", v: ks.map(k => +pct(k).toFixed(1)), colors: ks.map(k => L[k].lo > 0 ? "var(--lime)" : "var(--muted)") }], valueFormat: v => (v > 0 ? "+" : "") + v + "%" });
  }
  function vKeeper(el) {
    const r = S.p9 && S.p9.results;
    if (!r) { el.innerHTML = await_("Results pending"); return; }
    const rows = r.goal_rate_by_cover, dists = [...new Set(rows.map(d => d.dist_band))], covs = ["<10%", "10-20%", "20-30%", "30-45%", "45%+"];
    const cell = (d, c) => { const x = rows.find(q => q.dist_band === d && q.cov_band === c); if (!x || x.size < 30) return `<td class="v"><span class="dash">n&lt;30</span></td>`;
      return `<td class="v" style="background:rgba(200,255,58,${Math.min(.85, x.mean * 1.6).toFixed(2)});color:${x.mean > .3 ? "#06110a" : "inherit"}">${Math.round(x.mean * 100)}%<small style="display:block;opacity:.7;font-size:.65rem">${n(x.size)}</small></td>`; };
    el.innerHTML = `<h4>Goal rate by shot distance and how much of the goal the keeper covers</h4><p class="chart-cap">Share of the goal mouth the keeper's body blocks as seen from the ball, at the moment of the shot. Non-penalty shots; small numbers are shot counts.</p>
      <div class="bench-wrap"><table class="bench"><thead><tr><th>Distance (yards)</th>${covs.map(c => `<th style="text-align:center">${c} covered</th>`).join("")}</tr></thead>
      <tbody>${dists.map(d => `<tr><td class="sys">${d}</td>${covs.map(c => cell(d, c)).join("")}</tr>`).join("")}</tbody></table></div>
      <div class="facts"><div><b>${r.all_shots.base.auc.toFixed(3)} → ${r.all_shots.with_gk.auc.toFixed(3)}</b><span>goal prediction (AUC) without → with the keeper's position</span></div><div><b>${r.all_shots.sb_xg_auc.toFixed(3)}</b><span>StatsBomb's own xG, which also uses the keeper</span></div><div><b>${n(r.n_used)}</b><span>shots, ${n(r.n_goals)} goals</span></div></div>`;
  }

  /* goal mouth from the taker's view: six zones, conversion and share of kicks */
  function goalMouth(zs, opts) {
    const o = opts || {}, W = 600, H = 250, gx = 40, gy = 30, gw = 520, gh = 200;
    const z = (r, c) => zs.find(q => q.row === r && q.col === c);
    const cells = ["high", "low"].map((r, ri) => ["left", "centre", "right"].map((c, ci) => {
      const q = z(r, c), x = gx + ci * gw / 3, y = gy + ri * gh / 2, a = q && q.rate != null ? Math.max(.08, (q.rate - .55) * 2.2) : 0;
      return `<g class="gz${o.pick ? " pickable" : ""}" data-r="${r}" data-c="${c}"${o.pick ? ` tabindex="0" role="button" aria-label="Shoot ${r} ${c}"` : ""}>
        <rect x="${x + 3}" y="${y + 3}" width="${gw / 3 - 6}" height="${gh / 2 - 6}" rx="4" fill="rgba(200,255,58,${a.toFixed(2)})" stroke="var(--line-2)"/>
        ${q ? `<text x="${x + gw / 6}" y="${y + gh / 4 - 2}" text-anchor="middle" class="gzv">${Math.round(q.rate * 100)}%</text><text x="${x + gw / 6}" y="${y + gh / 4 + 20}" text-anchor="middle" class="gzn">${q.n} kicks · ${Math.round(q.share * 100)}% of all</text>` : ""}</g>`; }).join("")).join("");
    return `<svg class="goalmouth" viewBox="0 0 ${W} ${H + 20}" role="img" aria-label="${o.label || "Penalty conversion by zone of the goal"}">
      <rect x="0" y="${gy + gh}" width="${W}" height="4" fill="var(--line-2)"/>
      ${cells}
      <path d="M${gx} ${gy + gh}V${gy}H${gx + gw}V${gy + gh}" fill="none" stroke="var(--chalk)" stroke-width="7" stroke-linejoin="round"/>
      <text x="${gx}" y="${H + 16}" class="gzl">Taker's left</text><text x="${gx + gw}" y="${H + 16}" class="gzl" text-anchor="end">Taker's right</text></svg>`;
  }
  function vPenalty(el) {
    const r = S.p10 && S.p10.results;
    if (!r) { el.innerHTML = await_("Results pending"); return; }
    const pc = v => Math.round(v * 100), ig = r.in_game, so = r.shootout, d = r.shootout_minus_in_game;
    el.innerHTML = `<h4>Where penalties go in, from the taker's view</h4><p class="chart-cap">All ${n(r.n)} penalties. Each zone shows the share scored and how many kicks went there; brighter means more often scored. Kicks wide or over count against the nearest zone.</p>
      ${goalMouth(r.zones)}
      <div class="facts"><div><b>${pc(ig.rate)}%</b><span>scored during matches (${ig.goals} of ${ig.n})</span></div><div><b>${pc(so.rate)}%</b><span>scored in shoot-outs (${so.goals} of ${so.n})</span></div><div><b>${pc(d.diff)} pts</b><span>shoot-out gap, 95% interval ${pc(d.ci[0])} to ${pc(d.ci[1])}</span></div><div><b>${pc(r.high_vs_low.high.rate)}% vs ${pc(r.high_vs_low.low.rate)}%</b><span>high kicks vs low kicks scored</span></div></div>`;
  }
  function vTechnique(el) {
    const r = S.p11 && S.p11.results;
    if (!r || !window.Charts) { el.innerHTML = await_("Results pending"); return; }
    const W = r.full_match.window_vs_first, x = [0, 1, 2, 3, 4, 5], pt = v => (v * 100).toFixed(1);
    const y = [0, ...W.map(w => w.coef * 100)], lo = [0, ...W.map(w => w.lo * 100)], hi = [0, ...W.map(w => w.hi * 100)];
    const L = r.last15_sub_vs_full.effect, st = r.settling;
    el.innerHTML = `<h4>Passing above expected, full-match players · change from their first 15 minutes</h4><p class="chart-cap">Percentage points of completion above what each pass's difficulty predicts, inside the same player's same match. ${n(r.full_match.n_passes)} passes by ${n(r.full_match.n_appearances)} full-match performances. Faint lines: 95% intervals.</p><div class="c"></div>
      <h4 style="margin-top:22px">Substitutes settling in · passing above expected by minutes since coming on</h4><p class="chart-cap">Substitutes who came on at 60' or later. Zero is exactly as accurate as the passes' difficulty predicts.</p><div class="c2"></div>
      <div class="facts"><div><b>+${pt(W[4].coef)} pts</b><span>last 15 vs first 15, same full-match player (${pt(W[4].lo)} to ${pt(W[4].hi)})</span></div><div><b>${pt(L.coef)} pts</b><span>fresh substitute vs the same player after a full match, last 15 (${pt(L.lo)} to ${pt(L.hi)})</span></div><div><b>${r.xc_auc.toFixed(3)}</b><span>accuracy (AUC) of the pass-difficulty model</span></div></div>`;
    const lab = ["0-15'", "15-30'", "30-45'", "45-60'", "60-75'", "75-90'"];
    Charts.line(el.querySelector(".c"), { x, height: 250, xTicks: x, xFormat: v => lab[v], yFormat: v => (v > 0 ? "+" : "") + v.toFixed(1), tipFormat: v => (v > 0 ? "+" : "") + v.toFixed(2) + " pts", marks: [{ x: 2.5, label: "HT" }],
      series: [{ name: "Above expected vs first 15", y, color: "var(--lime)", width: 2.5, dots: x }, { name: "", y: lo, color: "var(--lime)", width: 1, opacity: .3, noTip: true }, { name: "", y: hi, color: "var(--lime)", width: 1, opacity: .3, noTip: true }] });
    Charts.bars(el.querySelector(".c2"), { horizontal: true, labelWidth: 120, max: .5, cats: st.map(s => s.since + " min on"), series: [{ name: "Above expected", v: st.map(s => +(s.above * 100).toFixed(2)), colors: st.map(s => s.hi < 0 ? "var(--red)" : "var(--muted)") }], valueFormat: v => (v > 0 ? "+" : "") + v + " pts" });
  }

  const VIS = { "01": vBenchmark, "02": vTimeline, "03": vClubs, "04": vTicket, "05": vPulse, "06": vPrivacy, "07": vWorkload, "08": vSubs, "09": vKeeper, "10": vPenalty, "11": vTechnique };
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
  CALLS["07"] = { q: "In the last 15 minutes, how much high-speed running do full-match players do, compared with the first 15?",
    opts: ["About the same", "About 70% of it", "About 40% of it"],
    ans: S.p7 && S.p7.results ? (v => v > .9 ? 0 : v > .55 ? 1 : 2)(S.p7.results.blocks.hsr.relative[5]) : null,
    why: () => { const b = S.p7.results.blocks; return `High-speed running fell to ${Math.round(b.hsr.relative[5] * 100)}% of the first 15 minutes, and sprinting to ${Math.round(b.spr.relative[5] * 100)}%.`; } };
  CALLS["08"] = { q: "Same player, last 15 minutes: how many more pressures does he make fresh off the bench than after a full match?",
    opts: ["About the same", "About 20% more", "About twice as many"],
    ans: S.p8 && S.p8.results ? (v => v < 8 ? 0 : v < 60 ? 1 : 2)(S.p8.results.late_75_90.pressures.pct_vs_starter) : null,
    why: () => { const x = S.p8.results.late_75_90.pressures; return `${x.pct_vs_starter.toFixed(1)}% more pressures per 15 minutes (95% interval ${(100 * x.lo / x.starter_mean).toFixed(0)} to ${(100 * x.hi / x.starter_mean).toFixed(0)}%).`; } };
  CALLS["09"] = { q: "Add the goalkeeper's position to a model that knows where every shot was taken. What happens to its accuracy?",
    opts: ["Nothing changes", "It improves clearly", "It becomes almost perfect"],
    ans: S.p9 && S.p9.results ? (g => g < .005 ? 0 : g < .1 ? 1 : 2)(S.p9.results.all_shots.with_gk.auc - S.p9.results.all_shots.base.auc) : null,
    why: () => { const r = S.p9.results.all_shots; return `AUC rose from ${r.base.auc.toFixed(3)} to ${r.with_gk.auc.toFixed(3)}, close to StatsBomb's own xG (${r.sb_xg_auc.toFixed(3)}). Shots stay hard to predict: most chances are decided by the strike itself.`; } };
  CALLS["10"] = { q: "Penalties scored during matches against penalties in shoot-outs. What happens in the shoot-out?",
    opts: ["Scored as often", "Scored a little less often", "Scored far less often"],
    ans: S.p10 && S.p10.results ? (d => d.ci[1] >= 0 ? 0 : d.diff > -.2 ? 1 : 2)(S.p10.results.shootout_minus_in_game) : null,
    why: () => { const r = S.p10.results; return `${Math.round(r.shootout.rate * 100)}% in shoot-outs against ${Math.round(r.in_game.rate * 100)}% during matches: ${Math.round(-r.shootout_minus_in_game.diff * 100)} points lower (95% interval ${Math.round(-r.shootout_minus_in_game.ci[1] * 100)} to ${Math.round(-r.shootout_minus_in_game.ci[0] * 100)}).`; } };
  CALLS["11"] = { q: "In the last 15 minutes, once pass difficulty is accounted for, how accurate is the same player's passing compared with his first 15?",
    opts: ["Clearly worse", "No worse, slightly better", "Much better"],
    ans: S.p11 && S.p11.results ? (w => w.hi < 0 ? 0 : w.coef < .03 ? 1 : 2)(S.p11.results.full_match.window_vs_first[4]) : null,
    why: () => { const w = S.p11.results.full_match.window_vs_first[4]; return `${(w.coef * 100).toFixed(1)} percentage points above his first 15 minutes (95% interval ${(w.lo * 100).toFixed(1)} to ${(w.hi * 100).toFixed(1)}). Legs tire; technique holds.`; } };
  const myCalls = () => { try { return JSON.parse(localStorage.getItem("fj-calls") || "{}"); } catch (e) { return {}; } };
  const callTally = () => { const m = myCalls(), ids = Object.keys(m).filter(k => CALLS[k]);
    const res = ids.filter(k => CALLS[k].ans != null);
    return { made: ids.length, decided: res.length, right: res.filter(k => m[k] === CALLS[k].ans).length, locked: ids.length - res.length }; };

  // one-line headline per study, from the same results the match pages show (falls back to the subtitle)
  const HEADS = {
    "02": () => { const r = S.p2.results; return `Thread volume peaks ${r.lag_minutes.for} minutes after a goal, at ${r.study.for.vol.mean[12 + r.lag_minutes.for].toFixed(1)}× its normal rate`; },
    "01": () => { const r = S.p1.results.sentiment, b = Object.keys(r).filter(k => k !== "AI-drafted labels").sort((x, y) => r[y].macro_f1 - r[x].macro_f1)[0]; const pil = S.p1.results.pilot ? `In a ${S.p1.results.n_human}-label pilot, ` : ""; return `${pil}${b} reads supporters best: macro-F1 ${r[b].macro_f1.toFixed(2)}`; },
    "03": () => { if (!S.p3.results) throw 0; return "Pre-match mood adds nothing to crowd forecasts once form and fixture are known"; },
    "04": () => { const e = S.p4.results.events.E1; return `After the £66 statement, pricing talk ran ×${e.relative_week1.toFixed(1)} the forecast; anger stayed flat`; },
    "05": () => `${S.p5.data.alerts.length} negative-mood alerts across one Leeds season, week by week`,
    "06": () => `${Math.round(Object.values(S.p6.results.risk)[1].unique_pct)}% of supporters stay unique after coarsening: release segments only`,
    "07": () => { const b = S.p7.results.blocks; return `High-speed running falls to ${Math.round(b.hsr.relative[5] * 100)}% of the opening 15 minutes`; },
    "08": () => { const x = S.p8.results.late_75_90.pressures; return `Fresh substitutes press ${x.pct_vs_starter.toFixed(0)}% more in the last 15 minutes`; },
    "09": () => { const r = S.p9.results.all_shots; return `Adding the keeper's position lifts shot-model AUC from ${r.base.auc.toFixed(3)} to ${r.with_gk.auc.toFixed(3)}`; },
    "10": () => { const r = S.p10.results; return `Shoot-out penalties: ${Math.round(r.shootout.rate * 100)}% scored, against ${Math.round(r.in_game.rate * 100)}% during matches`; },
    "11": () => { const w = S.p11.results.full_match.window_vs_first[4]; return `Late in matches, passing is ${(w.coef * 100).toFixed(1)} points above the first 15 minutes: technique holds`; }
  };
  const HEAD = p => { try { return HEADS[p.id]() || p.sub; } catch (e) { return p.sub; } };

  window.Season = { P, S, STATUS, FAN_IDS, pill, VIS, n, esc, await_, fmtDate, CALLS, myCalls, callTally, goalMouth, HEAD };
})();
