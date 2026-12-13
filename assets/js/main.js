/* © 2026 Md Fayek Mubarrat Jamee. All rights reserved. Not licensed for reuse; see LICENSE. */
/* Navigation, mobile menu, active section, quick scroll reveal. */
// clean addresses: /matches/01-sentiment-benchmark instead of ...html (GitHub Pages serves both)
if (/^https?:$/.test(location.protocol) && /\.html$/.test(location.pathname)) { try { history.replaceState(null, "", location.pathname.replace(/(index)?\.html$/, "") + location.search + location.hash); } catch (e) {} }
window.fjEvent = name => { try { window.goatcounter && window.goatcounter.count && window.goatcounter.count({ path: name, title: name, event: true }); } catch (e) {} };
(function () {
  const btn = document.querySelector(".menu-btn"), links = document.querySelector(".nav-links");
  if (btn && links) {
    btn.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      btn.setAttribute("aria-expanded", open); btn.textContent = open ? "✕" : "☰";
    });
    links.querySelectorAll("a").forEach(a => a.addEventListener("click", () => { links.classList.remove("open"); btn.setAttribute("aria-expanded", false); btn.textContent = "☰"; }));
  }
  const els = document.querySelectorAll(".rv");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach(e => io.observe(e));
    const navA = [...document.querySelectorAll('.nav-links a[href^="#"]')];
    const secs = navA.map(a => document.querySelector(a.getAttribute("href"))).filter(Boolean);
    const so = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) navA.forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id));
    }), { rootMargin: "-45% 0px -50% 0px" });
    secs.forEach(s => so.observe(s));
  } else els.forEach(e => e.classList.add("in"));
})();
