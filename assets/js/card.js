/* Fayek's player card. Opens from any [data-card] trigger (the FJ in the score bug, the About section). Stats come from the data. */
(function () {
  const Sn = window.Season || {}, S = Sn.S || window.SEASON || {}, C = S.counts || {}, ST = Sn.STATUS || {};
  const ids = Object.keys(ST), ft = ids.filter(k => ST[k][0] === "ft").length;
  const k = v => v >= 1000 ? Math.round(v / 1000) + "K" : String(v);
  const up = location.pathname.indexOf("/matches/") >= 0 ? "../" : "";
  const stats = [[ids.length || 6, "STD", "studies"], [ft, "FT", "with results"], [k(C.total_texts || 0), "TXT", "texts collected"],
                 [C.subreddits || 15, "CLB", "fan communities"], [1, "PUB", "paper published"], [1, "TLK", "research talk"]];
  const dlg = document.createElement("dialog");
  dlg.className = "pcard-dlg"; dlg.setAttribute("aria-label", "Player card: Md Fayek Mubarrat Jamee");
  dlg.innerHTML = `<div class="pcard">
      <button class="pc-x" type="button" aria-label="Close card">✕</button>
      <div class="pc-top">
        <div class="pc-rt"><b>${ids.length || 6}</b><span>MATCHES</span><i>RES</i></div>
        <img src="${up}assets/img/fj.jpg" alt="Portrait of Md Fayek Mubarrat Jamee" width="520" height="412">
      </div>
      <div class="pc-name"><b>FAYEK JAMEE</b><span>Md Fayek Mubarrat Jamee</span></div>
      <div class="pc-pos">Analytics · NLP · Data</div>
      <dl class="pc-stats">${stats.map(([v, a, t]) => `<div title="${t}"><dd>${v}</dd><dt>${a}</dt></div>`).join("")}</dl>
      <ul class="pc-info">
        <li><span>Day job</span>Senior Technology Consultant, EY · 7+ years building data systems</li>
        <li><span>Training</span>B.Sc. Information &amp; Communication Engineering, BUP</li>
        <li><span>Signing</span>Open to MSc and PhD research positions, 2027</li>
      </ul>
      <div class="pc-links">
        <a href="https://fmubarrat.github.io/portfolio/" target="_blank" rel="noopener">Portfolio</a>
        <a href="https://github.com/fmubarrat" target="_blank" rel="noopener">GitHub</a>
        <a href="https://www.linkedin.com/in/md-fayek-mubarrat-jamee/" target="_blank" rel="noopener">LinkedIn</a>
        <a href="mailto:fmubarrat@gmail.com">Email</a>
      </div>
      <p class="pc-key">STD studies · FT with results · TXT texts collected · CLB fan communities · PUB published · TLK talks</p>
    </div>`;
  document.body.appendChild(dlg);
  const open = e => {
    if (e) e.preventDefault();
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
    window.FJSound && window.FJSound.play("swell");
    window.fjEvent && window.fjEvent("player-card");
  };
  const close = () => { dlg.classList.add("closing"); setTimeout(() => { dlg.classList.remove("closing"); dlg.close ? dlg.close() : dlg.removeAttribute("open"); }, 180); };
  dlg.querySelector(".pc-x").addEventListener("click", close);
  dlg.addEventListener("click", e => { if (e.target === dlg) close(); });   // click outside the card
  document.addEventListener("click", e => { const t = e.target.closest && e.target.closest("[data-card]"); if (t) open(e); });
  document.addEventListener("keydown", e => { const t = e.target.closest && e.target.closest("[data-card]"); if (t && (e.key === "Enter" || e.key === " ")) open(e); });
})();
