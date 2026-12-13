/* © 2026 Md Fayek Mubarrat Jamee. All rights reserved. Not licensed for reuse; see LICENSE. */
/* Tiny theme-aware SVG charts for the research pages. Colours come from CSS variables. */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const txt = (parent, x, y, s, attrs) => { const t = el("text", Object.assign({ x, y }, attrs || {}), parent); t.textContent = s; return t; };
  const nice = (lo, hi, n) => {
    const step0 = (hi - lo) / Math.max(1, n), mag = Math.pow(10, Math.floor(Math.log10(step0 || 1)));
    const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= step0) || step0;
    const out = []; for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(10));
    return out;
  };
  function frame(host, opts) {
    host.innerHTML = "";
    const W = opts.width || 760, H = opts.height || 300;
    const m = Object.assign({ t: 16, r: 16, b: 34, l: 46 }, opts.margin || {});
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "chart", role: "img", "aria-label": opts.label || "" }, host);
    return { svg, W, H, m, iw: W - m.l - m.r, ih: H - m.t - m.b };
  }
  function tooltip(host) {
    let tip = host.querySelector(".tip");
    if (!tip) { tip = document.createElement("div"); tip.className = "tip"; host.style.position = "relative"; host.appendChild(tip); }
    return tip;
  }

  /* line({ x:[...], series:[{name, y:[...], color, width, dash}], yLabel, xFormat, yFormat, bands:[{x0,x1,label}], marks:[{x,label,color}] }) */
  function line(host, o) {
    const f = frame(host, o), { svg, m, iw, ih } = f;
    const xs = o.x, all = o.series.flatMap(s => s.y.filter(v => v != null));
    let lo = o.yMin != null ? o.yMin : Math.min(...all), hi = o.yMax != null ? o.yMax : Math.max(...all);
    if (lo === hi) { lo -= 1; hi += 1; }
    const pad = (hi - lo) * 0.06; if (o.yMin == null) lo -= pad; if (o.yMax == null) hi += pad;
    const x0 = Math.min(...xs), x1 = Math.max(...xs);
    const X = v => m.l + (x1 === x0 ? iw / 2 : (v - x0) / (x1 - x0) * iw), Y = v => m.t + ih - (v - lo) / (hi - lo) * ih;
    const g = el("g", {}, svg);
    (o.bands || []).forEach(b => {
      el("rect", { x: X(b.x0), y: m.t, width: Math.max(1, X(b.x1) - X(b.x0)), height: ih, class: "band" }, g);
      if (b.label) txt(g, X(b.x0) + 4, b.bottom ? m.t + ih - 6 : m.t + 12, b.label, { class: "ann" });
    });
    nice(lo, hi, o.yTicks || 4).forEach(v => {
      el("line", { x1: m.l, x2: m.l + iw, y1: Y(v), y2: Y(v), class: v === 0 ? "zero" : "grid" }, g);
      txt(g, m.l - 8, Y(v) + 4, (o.yFormat || (a => a))(v), { class: "tick", "text-anchor": "end" });
    });
    const xt = o.xTicks || nice(x0, x1, 6);
    xt.forEach(v => txt(g, X(v), m.t + ih + 20, (o.xFormat || (a => a))(v), { class: "tick", "text-anchor": "middle" }));
    if (o.yLabel) txt(g, 0, 0, o.yLabel, { class: "axis", transform: `translate(12 ${m.t + ih / 2}) rotate(-90)`, "text-anchor": "middle" });
    (o.marks || []).forEach(mk => {
      el("line", { x1: X(mk.x), x2: X(mk.x), y1: m.t, y2: m.t + ih, class: "mark", style: mk.color ? `stroke:${mk.color}` : "" }, g);
      if (mk.label) txt(g, X(mk.x) + 4, m.t + (mk.dy || 12), mk.label, { class: "ann", style: mk.color ? `fill:${mk.color}` : "" });
    });
    o.series.forEach(s => {
      let d = "", pen = false;
      s.y.forEach((v, k) => { if (v == null) { pen = false; return; } d += (pen ? "L" : "M") + X(xs[k]).toFixed(1) + " " + Y(v).toFixed(1); pen = true; });
      el("path", { d, fill: "none", stroke: s.color || "var(--blue)", "stroke-width": s.width || 2, "stroke-dasharray": s.dash || "", "stroke-linejoin": "round", "stroke-linecap": "round", opacity: s.opacity || 1 }, g);
      (s.dots || []).forEach(k => el("circle", { cx: X(xs[k]), cy: Y(s.y[k]), r: 3.5, fill: s.color || "var(--blue)" }, g));
    });
    (o.points || []).forEach(p => {
      const c = el("circle", { cx: X(p.x), cy: Y(p.y), r: p.r || 4, fill: p.color || "var(--blue)", stroke: "var(--surface)", "stroke-width": 1.5 }, g);
      if (p.title) { const t = el("title", {}, c); t.textContent = p.title; }
    });
    if (o.cursor != null) el("line", { x1: X(o.cursor), x2: X(o.cursor), y1: m.t, y2: m.t + ih, stroke: "var(--blue)", "stroke-width": 2, opacity: .6 }, g);
    if (o.legend !== false && o.series.length > 1) legend(host, o.series);
    // hover readout
    const tip = tooltip(host), guide = el("line", { y1: m.t, y2: m.t + ih, class: "guide", visibility: "hidden" }, svg);
    const ov = el("rect", { x: m.l, y: m.t, width: iw, height: ih, fill: "transparent" }, svg);
    ov.addEventListener("pointermove", ev => {
      const r = svg.getBoundingClientRect(), sx = (ev.clientX - r.left) / r.width * f.W;
      const v = x0 + (sx - m.l) / iw * (x1 - x0);
      let k = 0; xs.forEach((xv, j) => { if (Math.abs(xv - v) < Math.abs(xs[k] - v)) k = j; });
      guide.setAttribute("x1", X(xs[k])); guide.setAttribute("x2", X(xs[k])); guide.setAttribute("visibility", "visible");
      tip.innerHTML = `<b>${(o.xFormat || (a => a))(xs[k])}</b>` + o.series.filter(s => s.y[k] != null && !s.noTip)
        .map(s => `<div><i style="background:${s.color || 'var(--blue)'}"></i>${s.name}: ${(o.tipFormat || o.yFormat || (a => a))(s.y[k])}</div>`).join("");
      tip.style.display = "block";
      const px = X(xs[k]) / f.W * r.width; tip.style.left = Math.min(px + 12, r.width - tip.offsetWidth - 4) + "px"; tip.style.top = "8px";
    });
    ov.addEventListener("pointerleave", () => { tip.style.display = "none"; guide.setAttribute("visibility", "hidden"); });
  }

  /* bars({ cats:[...], series:[{name, v:[...], color}], horizontal, valueFormat, max }) grouped bars */
  function bars(host, o) {
    const n = o.cats.length, sN = o.series.length;
    const f = frame(host, Object.assign({ height: o.horizontal ? 34 + n * (14 + 16 * sN) : 300, margin: o.horizontal ? { l: o.labelWidth || 170, r: 52, t: 8, b: 26 } : null }, o));
    const { svg, m, iw, ih } = f;
    const vals = o.series.flatMap(s => s.v);
    const hi = o.max != null ? o.max : Math.max(...vals) * 1.08, lo = Math.min(0, ...vals);
    const fmt = o.valueFormat || (a => a);
    const g = el("g", {}, svg);
    if (o.horizontal) {
      const X = v => m.l + (v - lo) / (hi - lo) * iw, band = ih / n, bh = Math.min(18, (band - 10) / sN);
      nice(lo, hi, 4).forEach(v => { el("line", { x1: X(v), x2: X(v), y1: m.t, y2: m.t + ih, class: v === 0 ? "zero" : "grid" }, g); txt(g, X(v), m.t + ih + 18, fmt(v), { class: "tick", "text-anchor": "middle" }); });
      o.cats.forEach((c, i) => {
        const y0 = m.t + i * band + (band - bh * sN) / 2;
        txt(g, m.l - 10, y0 + bh * sN / 2 + 4, c, { class: "cat", "text-anchor": "end" });
        o.series.forEach((s, j) => {
          const v = s.v[i], xa = X(Math.min(0, v)), w = Math.abs(X(v) - X(0));
          el("rect", { x: xa, y: y0 + j * bh, width: Math.max(1, w), height: bh - 2, rx: 3, fill: (s.colors && s.colors[i]) || s.color || "var(--blue)" }, g);
          txt(g, X(Math.max(0, v)) + 6, y0 + j * bh + bh / 2 + 3, fmt(v), { class: "val" });
        });
      });
    } else {
      const Y = v => m.t + ih - (v - lo) / (hi - lo) * ih, band = iw / n, bw = Math.min(34, (band - 12) / sN);
      nice(lo, hi, 4).forEach(v => { el("line", { x1: m.l, x2: m.l + iw, y1: Y(v), y2: Y(v), class: v === 0 ? "zero" : "grid" }, g); txt(g, m.l - 8, Y(v) + 4, fmt(v), { class: "tick", "text-anchor": "end" }); });
      o.cats.forEach((c, i) => {
        const x0 = m.l + i * band + (band - bw * sN) / 2;
        txt(g, m.l + i * band + band / 2, m.t + ih + 18, c, { class: "cat", "text-anchor": "middle" });
        o.series.forEach((s, j) => {
          const v = s.v[i];
          el("rect", { x: x0 + j * bw, y: Y(Math.max(0, v)), width: bw - 3, height: Math.max(1, Math.abs(Y(v) - Y(0))), rx: 3, fill: (s.colors && s.colors[i]) || s.color || "var(--blue)" }, g);
        });
      });
    }
    if (sN > 1 && o.legend !== false) legend(host, o.series);
  }

  function legend(host, series) {
    const d = document.createElement("div"); d.className = "legend";
    d.innerHTML = series.filter(s => s.name).map(s => `<span><i style="background:${s.color || 'var(--blue)'}"></i>${s.name}</span>`).join("");
    host.appendChild(d);
  }
  window.Charts = { line, bars };
})();
