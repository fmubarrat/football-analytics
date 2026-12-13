/* © 2026 Md Fayek Mubarrat Jamee. All rights reserved. Not licensed for reuse; see LICENSE. */
/* Home page: scoreboard, fixtures, eleven project reports, the 4-3-3 analytics lab. */
(function () {
  const { P, S, STATUS, FAN_IDS, pill, VIS, n, CALLS, myCalls, callTally } = window.Season;
  const calls = myCalls();
  const callTag = id => calls[id] == null ? "" : CALLS[id].ans == null ? '<span class="seen lk">◷ CALL LOCKED</span>' : calls[id] === CALLS[id].ans ? '<span class="seen">✓ CALLED IT</span>' : '<span class="seen no">✗ MISSED CALL</span>';
  let seen = []; try { seen = JSON.parse(localStorage.getItem("fj-watched") || "[]"); } catch (e) {}
  const gen = document.getElementById("gen"); if (gen) gen.textContent = S.generated || "";

  // how many matches have results, from the data itself
  { const ids = FAN_IDS, ft = ids.filter(k => STATUS[k][0] === "ft").length, w = ["None", "One", "Two", "Three", "Four", "Five", "Six"];
    const el = document.getElementById("season-state");
    if (el) el.textContent = `Of these six supporter projects, ${w[ft].toLowerCase()} ${ft === 1 ? "has" : "have"} results; ${w[ids.length - ft].toLowerCase()} ${ids.length - ft === 1 ? "is" : "are"} still in play. Each page says exactly what is done, what was tested and what cannot be claimed yet.` + (callTally().made ? ` Your calls so far: ${callTally().right} of ${callTally().decided} right.` : " Each match lets you call the result before you see it."); }
  // fixtures
  const fx = list => list.map(p => `
    <a class="fx" href="matches/${p.slug}">
      <span class="md">MATCH<b>${p.no}</b></span>
      <span class="t">${p.title}${seen.includes(p.id) ? '<span class="seen">✓ WATCHED</span>' : ""}${callTag(p.id)}<small>${p.sub}</small></span>
      ${pill(p.id)}<span class="go" aria-hidden="true">→</span>
    </a>`).join("");
  document.getElementById("fixtures").innerHTML = fx(P.filter(p => p.group === "fans"));
  const fp = document.getElementById("fixtures-players"); if (fp) fp.innerHTML = fx(P.filter(p => p.group === "players"));

  // analytics lab: 4-3-3
  const T = [
    { k: 1, x: 70, y: 220, t: "Privacy", pos: "Goalkeeper · last line", d: "Linking fan data by match and segment, never by person: re-identification audits, pseudonyms and small-cell suppression keep supporters out of the frame.", m: ["06"] },
    { k: 2, x: 190, y: 66, t: "Collection", pos: "Right back", d: "Reproducible, resumable collectors for public supporter discussion and match records, with usernames never requested.", m: ["02", "03", "04"] },
    { k: 5, x: 175, y: 172, t: "Ethics", pos: "Centre back", d: "What may be collected, stored and shown: no raw text republished, AI assistance disclosed, claims kept to what the design supports.", m: ["01", "06"] },
    { k: 4, x: 175, y: 268, t: "Annotation", pos: "Centre back", d: "Label schemes for sentiment, topic and sarcasm, a blind human test set, and an honest account of AI-drafted labels.", m: ["01"] },
    { k: 3, x: 190, y: 374, t: "Evaluation", pos: "Left back", d: "Macro-F1 with bootstrap intervals, leave-one-club-out forecasts and ablations: does a feature help on data the model has not seen?", m: ["01", "03"] },
    { k: 6, x: 345, y: 220, t: "Emotion NLP", pos: "Holding midfield", d: "Sentiment and 28-category emotion models applied to supporter comments, and tuned to football language where they fall short.", m: ["01", "02", "04", "05"] },
    { k: 8, x: 370, y: 104, t: "Topics", pos: "Central midfield", d: "What supporters are talking about: performance, players, the manager, owners, tickets, transfers and officials.", m: ["01", "05"] },
    { k: 10, x: 370, y: 336, t: "Narratives", pos: "Playmaker", d: "Match stories told in real time: how emotion rises and falls with goals, and how long a result lingers.", m: ["02"] },
    { k: 7, x: 545, y: 76, t: "Attendance", pos: "Right wing", d: "Demand for matchday: whether supporter mood adds anything once form, opponent and kick-off time are known.", m: ["03"] },
    { k: 9, x: 590, y: 220, t: "Pricing", pos: "Centre forward", d: "Ticket prices and protest: how big a conversational shock a price change causes, and how long it lasts.", m: ["04"] },
    { k: 11, x: 545, y: 364, t: "Behaviour", pos: "Left wing", d: "From what fans say to what fans do: the link between online mood and attendance, renewals and purchases.", m: ["03", "05", "06"] },
  ];
  const links = [[0, 2], [0, 3], [1, 2], [2, 3], [3, 4], [1, 6], [2, 5], [3, 5], [4, 7], [5, 6], [5, 7], [6, 8], [5, 9], [7, 10], [6, 9], [7, 9]];
  const svg = document.getElementById("formation"), NS = "http://www.w3.org/2000/svg";
  const mk = (tag, a, parent) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); (parent || svg).appendChild(e); return e; };
  mk("rect", { x: 0, y: 0, width: 680, height: 440, rx: 6, fill: "#0b2516" });
  for (let i = 0; i < 8; i++) mk("rect", { x: i * 85, y: 0, width: 42.5, height: 440, fill: "#0d2a19" });
  mk("rect", { class: "pline", x: 10, y: 10, width: 660, height: 420 });
  mk("line", { class: "pline", x1: 340, y1: 10, x2: 340, y2: 430 });
  mk("circle", { class: "pline", cx: 340, cy: 220, r: 56 });
  mk("rect", { class: "pline", x: 10, y: 120, width: 100, height: 200 }); mk("rect", { class: "pline", x: 570, y: 120, width: 100, height: 200 });
  mk("rect", { class: "pline", x: 10, y: 175, width: 34, height: 90 }); mk("rect", { class: "pline", x: 636, y: 175, width: 34, height: 90 });
  const passes = links.map(([a, b]) => ({ a, b, el: mk("line", { class: "pass", x1: T[a].x, y1: T[a].y, x2: T[b].x, y2: T[b].y }) }));
  const card = document.getElementById("lab-card");
  const nodes = T.map((p, i) => {
    const g = mk("g", { class: "pl", tabindex: 0, role: "button", "aria-label": p.t + ", " + p.pos });
    mk("circle", { cx: p.x, cy: p.y, r: 21 }, g);
    const num = mk("text", { class: "n", x: p.x, y: p.y + 4 }, g); num.textContent = p.k;
    const lab = mk("text", { x: p.x, y: p.y + 40 }, g); lab.textContent = p.t;
    const pick = () => select(i);
    g.addEventListener("click", pick); g.addEventListener("mouseenter", pick); g.addEventListener("focus", pick);
    g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
    return g;
  });
  function select(i) {
    const p = T[i];
    nodes.forEach((g, j) => g.classList.toggle("on", j === i));
    passes.forEach(ps => ps.el.classList.toggle("hot", ps.a === i || ps.b === i));
    const titles = Object.fromEntries(P.map(x => [x.id, x]));
    card.innerHTML = `<div class="pos">No. ${p.k} · ${p.pos}</div><h3>${p.t}</h3><p>${p.d}</p>
      <div class="links">${p.m.map(id => titles[id]).sort((a, b) => a.no.localeCompare(b.no)).map(t => `<a href="matches/${t.slug}">Match ${t.no} · ${t.short}</a>`).join("")}</div>`;
  }
  select(5);
})();
