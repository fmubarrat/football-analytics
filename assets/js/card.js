/* © 2026 Md Fayek Mubarrat Jamee. All rights reserved. Not licensed for reuse; see LICENSE. */
/* Fayek's player card + scouting report. Opens from any [data-card] trigger (the FJ in the score bug, the About section)
   and from the FJ player in the opening game (window.FJCard.open). Season stats come from the data; the rest is from the CV. */
(function () {
  const Sn = window.Season || {}, S = Sn.S || window.SEASON || {}, C = S.counts || {}, ST = Sn.STATUS || {}, PR = Sn.P || [];
  const ids = Object.keys(ST), ft = ids.filter(k => ST[k][0] === "ft").length;
  const kfmt = v => v >= 1000 ? Math.round(v / 1000) + "K" : String(v);
  const n = v => Number(v).toLocaleString("en-GB");
  const up = location.pathname.indexOf("/matches/") >= 0 ? "../" : "";
  const stats = [[ids.length || 11, "Projects"], [ft, "Finished"], [kfmt(C.total_texts || 0), "Comments &amp; posts"],
                 [C.subreddits || 15, "Fan communities"], [1, "Paper published"], [2, "Talks"]];

  // one headline per study, from the results where they exist
  const r2 = S.p2 && S.p2.results, r3 = S.p3 && S.p3.results, r4 = S.p4 && S.p4.results, d5 = S.p5 && S.p5.data, r6 = S.p6 && S.p6.results;
  const LINE = {
    "01": "Five systems on a blind human-labelled test set. Pipeline built; scores follow the labels.",
    "02": r2 ? `Thread volume peaks ${r2.lag_minutes.for} min after a goal; mood moves +${r2.effect.for.mean.toFixed(2)} / ${r2.effect.against.mean.toFixed(2)}.` : "Live match threads on the match clock.",
    "03": r3 ? `${r3.n_matches} matches, ${r3.n_clubs} clubs: mood adds nothing out of sample. A clean null result.` : "Pre-match mood vs attendance.",
    "04": r4 ? `Pricing talk ×${r4.events.E1.relative_week1.toFixed(1)} the forecast after £66; anger flat.` : "Event study of the £66 tickets.",
    "05": d5 ? `${n(d5.n_comments)} comments scored week by week; ${d5.alerts.length} alerts across 2023/24.` : "Weekly supporter-mood briefing.",
    "07": S.p7 && S.p7.results ? `High-speed running in the last 15 minutes: ${Math.round(S.p7.results.blocks.hsr.relative[5] * 100)}% of the first 15.` : "Running output across a match.",
    "08": S.p8 && S.p8.results ? `Same player, last 15 minutes: +${S.p8.results.late_75_90.pressures.pct_vs_starter.toFixed(0)}% pressures when fresh.` : "Fresh substitutes vs tired starters.",
    "09": S.p9 && S.p9.results ? `Keeper position lifts goal prediction from ${S.p9.results.all_shots.base.auc.toFixed(2)} to ${S.p9.results.all_shots.with_gk.auc.toFixed(2)} AUC.` : "Goalkeeper position and goals.",
    "06": r6 ? "Simulated supporters (20,000): pseudonyms, k-anonymity and suppression; effects survive protection." : "Privacy-safe linkage template.",
    "10": S.p10 && S.p10.results && Sn.HEAD ? Sn.HEAD({ id: "10" }) + "." : "Penalties under pressure.",
    "11": S.p11 && S.p11.results && Sn.HEAD ? Sn.HEAD({ id: "11" }) + "." : "Technique late in matches.",
  };
  const season = PR.map(p => `<li><a href="${up}matches/${p.slug}"><b>${p.no}</b><span><em>${p.short}</em>${LINE[p.id] || ""}</span><i class="${(ST[p.id] || ["live"])[0]}">${(ST[p.id] || ["", ""])[0] === "ft" ? "FT" : "LIVE"}</i></a></li>`).join("");

  const sec = (h, body) => `<section class="sr-sec"><h4>${h}</h4>${body}</section>`;
  const rows = a => `<ul class="sr-rows">${a.map(([k, v]) => `<li><span>${k}</span><div>${v}</div></li>`).join("")}</ul>`;

  const dlg = document.createElement("dialog");
  dlg.className = "pcard-dlg"; dlg.setAttribute("aria-label", "Player card and scouting report: Md Fayek Mubarrat Jamee");
  dlg.innerHTML = `<div class="pc-wrap">
    <button class="pc-x" type="button" aria-label="Close card">✕</button>
    <div class="pcard">
      <div class="pc-top">
        <div class="pc-rt"><b>${ids.length || 11}</b><span>Projects</span><em>Bangladesh</em></div>
        <img src="${up}assets/img/fayek.jpg?v=4" alt="Portrait of Md Fayek Mubarrat Jamee" width="800" height="800">
      </div>
      <div class="pc-name"><b>FAYEK MUBARRAT</b><span>Md Fayek Mubarrat Jamee</span></div>
      <div class="pc-pos">Analytics · NLP · Data</div>
      <dl class="pc-stats">${stats.map(([v, a]) => `<div><dd>${v}</dd><dt>${a}</dt></div>`).join("")}</dl>
      <div class="pc-foot"><span>Club</span><b>Senior Tech Consultant, Ernst &amp; Young · Dhaka</b><span>Status</span><b class="lime">Open to research collaborations</b></div>
      <div class="pc-links">
        <a href="https://fmubarrat.github.io/portfolio/" target="_blank" rel="noopener">Portfolio</a>
        <a href="https://github.com/fmubarrat" target="_blank" rel="noopener">GitHub</a>
        <a href="https://www.linkedin.com/in/md-fayek-mubarrat-jamee/" target="_blank" rel="noopener">LinkedIn</a>
        <a href="mailto:fmubarrat@gmail.com">Email</a>
      </div>
    </div>
    <div class="sreport">
      <div class="sr-head"><span class="kicker">Scouting report</span><h3>Reads the game from the stands outward</h3>
        <p>Text mining and NLP researcher with seven years of building data systems in industry. Studies what supporters say online, what it can and cannot predict, and how fan data can be used without exposing anyone.</p></div>
      ${sec("Profile", rows([
        ["Position", "Football analytics researcher · text mining &amp; NLP · data engineering"],
        ["Based", "Dhaka, Bangladesh"],
        ["Languages", "English, Bengali"]]))}
      ${sec("This season · eleven projects", `<ul class="sr-season">${season}</ul><p class="sr-note">${n(C.total_texts || 0)} comments and posts from ${C.subreddits || 15} supporter communities, linked to match times, goals and attendances (projects 01 to 06). No usernames stored. Player projects 07 to 11 use public SkillCorner tracking and StatsBomb event data.</p>`)}
      ${sec("Career", rows([
        ["2024 – now", "<b>Senior Technology Consultant</b>, Ernst &amp; Young (EY), Dhaka. Leads data-driven enterprise applications; builds data-processing and visualisation pipelines for decision support."],
        ["2022 – 2024", "<b>Senior Software Engineer</b>, Ernst &amp; Young. High-performance Java Spring Boot back ends, optimised SQL pipelines for large-scale data, API specifications."],
        ["2019 – 2022", "<b>Software Developer</b>, Southtech Group, Dhaka. Core business applications in Java and Spring MVC."]]))}
      ${sec("Academy", rows([
        ["2015 – 2019", "<b>B.Sc. Information &amp; Communication Engineering</b>, Bangladesh University of Professionals."],
        ["Thesis", "A Comparative Analysis of Machine Learning Classifiers for Detecting Fake News: text classification of online news."]]))}
      ${sec("Previous seasons", rows([
        ["Football", "<b>Messi spatiotemporal analysis</b>: 599 matches of StatsBomb event data; YOLO + ByteTrack player tracking with camera-motion correction; 52 unit tests."],
        ["Health", "<b>Motion Mirror</b>: webcam hand-motor assessment in the browser, five activities mapped to clinical tests. Presented at VRxchange, York University, Nov 2026."],
        ["Health", "<b>Parkinson's hand kinematics</b>: markerless 3D hand trajectories from smartphone video, 16 features, person-grouped evaluation. Manuscript in preparation."],
        ["Health", "<b>PlateletVision</b>: YOLOv8-Nano giant-platelet detection for dengue monitoring, 96.56% mAP@50 on BCCD."]]))}
      ${sec("Honours", rows([
        ["2026", "Talk: “A Mirror at Home”, VRxchange, York University (online), 26 Nov"],
        ["2018", "Paper: “Fake News Detection using Different Machine Learning Approaches”, 3rd SCSE, University of Dhaka (printed proceedings), with poster"],
        ["2017", "Runner-up, DIU Android App Contest · Technical Instructor, C programming workshops"],
        ["2016", "Runner-up, IUT CSE Fest"]]))}
      ${sec("Attributes", `<div class="sr-tags">${["Hugging Face Transformers", "RoBERTa / DistilRoBERTa fine-tuning", "Zero-shot (DeBERTa-v3)", "GoEmotions", "VADER", "Annotation design", "Macro-F1 + bootstrap CIs",
        "Python", "PyTorch", "scikit-learn", "statsmodels", "Fixed effects", "Structural time series", "Leave-one-group-out CV",
        "Resumable API collectors", "SQL", "pandas", "Java Spring Boot", "Docker", "Git / Linux",
        "HMAC pseudonyms", "k-anonymity", "Small-cell suppression", "OpenCV", "YOLOv8", "ByteTrack", "MediaPipe", "JavaScript / SVG", "LaTeX"].map(t => `<span>${t}</span>`).join("")}</div>`)}
    </div>
  </div>`;
  document.body.appendChild(dlg);

  const open = e => {
    if (e && e.preventDefault) e.preventDefault();
    if (dlg.open) return;
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
    dlg.querySelector(".sreport").scrollTop = 0;
    window.FJSound && window.FJSound.play("swell");
    window.fjEvent && window.fjEvent("player-card");
  };
  const close = () => { dlg.classList.add("closing"); setTimeout(() => { dlg.classList.remove("closing"); dlg.close ? dlg.close() : dlg.removeAttribute("open"); }, 180); };
  dlg.querySelector(".pc-x").addEventListener("click", close);
  dlg.addEventListener("click", e => { if (e.target === dlg) close(); });   // click outside the card
  document.addEventListener("click", e => { const t = e.target.closest && e.target.closest("[data-card]"); if (t) open(e); });
  window.FJCard = { open, close };
})();
