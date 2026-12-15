/* Parallel Timelines — interactive layer. No dependencies. */
(function () {
  "use strict";

  const T = PT.timelines;
  const I = PT.interventions;
  const NOW = 2026.95; // December 2026
  const SVGNS = "http://www.w3.org/2000/svg";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const state = {
    w: T.map((t) => t.weight),
    focus: -1,
    cats: new Set(Object.keys(PT.categories)),
    sort: "score",
    open: new Set(),
    posture: "P",
  };

  /* ---------------- maths ---------------- */
  const norm = (w) => {
    const s = w.reduce((a, b) => a + b, 0) || 1;
    return w.map((x) => x / s);
  };
  const score = (iv, w = state.w) => norm(w).reduce((a, p, i) => a + p * iv.v[i], 0);
  const shortV = (iv) => (iv.v[0] + iv.v[1]) / 2;
  const longV = (iv) => (iv.v[3] + iv.v[4]) / 2;
  function cls(iv) {
    if (Math.min(...iv.v) >= 2) return "robust";
    const d = shortV(iv) - longV(iv);
    if (d >= 1.25) return "short";
    if (d <= -1.25) return "long";
    return "hedge";
  }
  const CLS_LABEL = { robust: "Robust core", short: "Short bet", long: "Long bet", hedge: "Hedge" };
  const gauss = (x, m, s) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));
  function density(y, w = state.w) {
    const p = norm(w);
    return T.reduce((a, t, i) => a + p[i] * gauss(y, t.year, t.spread), 0);
  }
  function weightedMedian(w = state.w) {
    let acc = 0, total = 0;
    for (let y = 2025; y < 2060; y += 0.05) total += density(y, w);
    for (let y = 2025; y < 2060; y += 0.05) {
      acc += density(y, w);
      if (acc >= total / 2) return y;
    }
    return 2060;
  }
  function status(iv, k) {
    // Is the intervention in time for world k (or, if k = -1, for most worlds)?
    const ready = NOW + iv.lead;
    if (k >= 0) {
      const slack = T[k].year - ready;
      return slack >= 1 ? "open" : slack >= 0 ? "closing" : "closed";
    }
    const p = norm(state.w);
    const inTime = T.reduce((a, t, i) => a + (t.year - ready >= 0 ? p[i] : 0), 0);
    return inTime >= 0.75 ? "open" : inTime >= 0.4 ? "closing" : "closed";
  }
  const pct = (x) => Math.round(x * 100) + "%";

  /* ---------------- svg helpers ---------------- */
  function el(tag, attrs = {}, parent) {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function text(parent, x, y, str, attrs = {}) {
    const t = el("text", Object.assign({ x, y }, attrs), parent);
    t.textContent = str;
    return t;
  }

  /* =====================================================================
     STICKY VISUAL
     ===================================================================== */
  const V = { W: 455, H: 340, top: 8, bottom: 300, x0: 2026, x1: 2046 };
  const vx = (y) => ((y - V.x0) / (V.x1 - V.x0)) * V.W;
  const THR = 150; // automated-AI-R&D threshold, px above bottom
  function capability(t, k) {
    const tl = T[k];
    const h0 = 58;
    const a = Math.log(THR / h0) / (tl.year - NOW);
    let h = THR * Math.exp(a * (t - tl.year));
    if (t > tl.year) h *= Math.exp(1.6 * (t - tl.year)); // intelligence explosion
    if (k === 4) h = Math.min(h, THR * 0.88 + (t - NOW) * 0.6); // plateau
    return Math.min(h, (V.bottom - V.top) * 1.6);
  }

  const viz = { svg: $("#vizMain") };
  function buildViz() {
    const svg = viz.svg;
    svg.innerHTML = "";
    const defs = el("defs", {}, svg);
    const cp = el("clipPath", { id: "vclip" }, defs);
    el("rect", { x: 0, y: V.top, width: V.W, height: V.bottom - V.top }, cp);

    viz.field = el("g", {}, svg);
    // halftone dot grid, radius driven by arrival density
    const step = 5;
    viz.dots = [];
    for (let x = step / 2; x < V.W; x += step) {
      for (let y = V.top + step / 2; y < V.bottom; y += step) {
        const c = el("circle", { cx: x, cy: y, r: 0, fill: "#8b0000" }, viz.field);
        viz.dots.push({ c, x, y });
      }
    }
    // frame
    el("rect", { x: 0, y: V.top, width: V.W, height: V.bottom - V.top, fill: "none", stroke: "#000", "stroke-width": 0.6, opacity: 0.25 }, svg);

    // threshold line
    const ty = V.bottom - THR;
    el("line", { x1: 0, x2: V.W, y1: ty, y2: ty, stroke: "#000", "stroke-dasharray": "2 3", "stroke-width": 1 }, svg);
    viz.thrLabel = [ty];

    // curves
    viz.curveLayer = el("g", {}, svg);
    viz.curves = T.map((t, k) => {
      let d = "";
      for (let yr = NOW; yr <= V.x1 + 0.01; yr += 0.1) {
        const X = vx(yr), Y = V.bottom - capability(yr, k);
        d += (d ? "L" : "M") + X.toFixed(1) + " " + Y.toFixed(1);
      }
      const g = el("g", { "clip-path": "url(#vclip)" }, viz.curveLayer);
      const halo = el("path", { d, fill: "none", stroke: "#fffff8", "stroke-width": 5, opacity: 0.9 }, g);
      const p = el("path", { d, fill: "none", stroke: "#000", "stroke-width": 1.3, "stroke-dasharray": "1.5 3", "stroke-linecap": "round" }, g);
      return { g, p, halo };
    });

    // deadline markers on threshold
    viz.marks = T.map((t, k) => {
      if (t.year > V.x1) return null;
      const g = el("g", {}, svg);
      el("circle", { cx: vx(t.year), cy: ty, r: 3.2, fill: "#fffff8", stroke: "#000", "stroke-width": 1 }, g);
      return g;
    });

    // threshold label sits above the curves
    el("rect", { x: V.W - 108, y: ty - 17, width: 104, height: 14, fill: "#fffff8", rx: 2 }, svg);
    text(svg, V.W - 6, ty - 6, "Automated AI R&D", { class: "fig-label", "text-anchor": "end", style: "font-size:9.5px;font-weight:600;fill:#000" });

    // now line
    el("line", { x1: vx(NOW), x2: vx(NOW), y1: V.top, y2: V.bottom, stroke: "#000", "stroke-width": 1, "stroke-dasharray": "1 2.5" }, svg);
    viz.nowDot = el("circle", { cx: vx(NOW), cy: V.bottom - 58, r: 4, fill: "#8b0000" }, svg);

    // focus deadline band
    viz.band = el("rect", { x: 0, y: V.top, width: 0, height: V.bottom - V.top, fill: "#fffff8", opacity: 0 }, svg);
    svg.insertBefore(viz.band, viz.field.nextSibling);

    // axis
    [2026, 2030, 2035, 2040, 2045].forEach((y) => {
      el("line", { x1: vx(y), x2: vx(y), y1: V.bottom, y2: V.bottom + 4, stroke: "#000" }, svg);
      text(svg, vx(y), V.bottom + 16, String(y), { class: "fig-label", "text-anchor": y === 2026 ? "start" : "middle" });
    });
    text(svg, V.W, V.bottom + 30, "→ year AI research is automated", { class: "fig-label", "text-anchor": "end", style: "fill:#6b6b66" });

    // badge
    viz.badgeG = el("g", {}, svg);
    viz.badgeR = el("rect", { x: 12, y: 20, height: 24, rx: 4, fill: "#fff", stroke: "#000", "stroke-width": 0.6 }, viz.badgeG);
    viz.badgeT = text(viz.badgeG, 21, 36.5, "", { class: "badge-yr" });

    // legend
    const lg = $("#vLegend");
    lg.innerHTML = "";
    T.forEach((t, k) => {
      const s = document.createElement("span");
      s.dataset.k = k;
      s.innerHTML = `<svg viewBox="0 0 22 6"><line x1="1" x2="21" y1="3" y2="3" stroke="currentColor" stroke-width="1.6" stroke-dasharray="1.5 3" stroke-linecap="round"/></svg>${t.name}`;
      s.addEventListener("click", () => setFocus(state.focus === k ? -1 : k, true));
      lg.appendChild(s);
    });

    // squares
    viz.sq = {};
    I.forEach((iv) => {
      const i = document.createElement("i");
      i.textContent = iv.cat[0];
      i.title = iv.name;
      viz.sq[iv.id] = i;
    });
    // credence dots
    const row = $("#dotRow");
    row.innerHTML = "";
    viz.cdots = [];
    for (let n = 0; n < 50; n++) {
      const i = document.createElement("i");
      row.appendChild(i);
      viz.cdots.push(i);
    }
  }

  function paintField() {
    let max = 0;
    for (let y = V.x0; y <= V.x1; y += 0.1) max = Math.max(max, density(y));
    const H = V.bottom - V.top;
    viz.dots.forEach((d) => {
      const year = V.x0 + (d.x / V.W) * (V.x1 - V.x0);
      const dens = density(year) / max; // 0..1
      const h = 0.12 + dens * 0.88; // height of the mountain
      const fromBottom = (V.bottom - d.y) / H; // 0..1
      let v = (h - fromBottom) / 0.22; // soft edge
      v = Math.max(0, Math.min(1, v));
      const r = 0.25 + v * 1.55 * (0.55 + 0.45 * dens);
      d.c.setAttribute("r", (v <= 0 ? 0.35 : r).toFixed(2));
      d.c.setAttribute("opacity", v <= 0 ? 0.25 : (0.35 + 0.65 * v).toFixed(2));
    });
  }

  function paintViz() {
    const k = state.focus;
    const p = norm(state.w);
    viz.curves.forEach((c, i) => {
      const on = i === k;
      c.p.setAttribute("stroke", on ? "#8b0000" : "#000");
      c.p.setAttribute("stroke-width", on ? 2.4 : 1.3);
      c.p.setAttribute("stroke-dasharray", on ? "none" : "1.5 3");
      c.p.setAttribute("opacity", k === -1 ? 0.35 + 0.65 * Math.min(1, p[i] * 3.2) : on ? 1 : 0.3);
      c.halo.setAttribute("opacity", on ? 0.9 : 0);
      if (on) viz.curveLayer.appendChild(c.g);
    });
    viz.marks.forEach((m, i) => {
      if (!m) return;
      const c = m.querySelector("circle");
      c.setAttribute("fill", i === k ? "#8b0000" : "#fffff8");
      c.setAttribute("stroke", i === k ? "#8b0000" : "#000");
      c.setAttribute("r", i === k ? 4.5 : 3.2);
    });
    // fade field after the focused deadline
    if (k >= 0 && T[k].year <= V.x1) {
      const x = vx(T[k].year);
      viz.band.setAttribute("x", x);
      viz.band.setAttribute("width", V.W - x);
      viz.band.setAttribute("opacity", 0.55);
    } else viz.band.setAttribute("opacity", 0);

    const med = weightedMedian();
    const label = k === -1 ? `NOW · ALL WORLDS` : `${T[k].name.toUpperCase()} · ${T[k].window}`;
    viz.badgeT.textContent = label;
    viz.badgeR.setAttribute("width", label.length * 7.9 + 18);

    // status squares
    const groups = { open: $("#sqOpen"), closing: $("#sqClosing"), closed: $("#sqClosed") };
    Object.values(groups).forEach((g) => (g.innerHTML = ""));
    let inTime = 0;
    const ordered = I.slice().sort((a, b) => a.lead - b.lead || score(b) - score(a));
    ordered.forEach((iv) => {
      const st = status(iv, k);
      if (st !== "closed") inTime++;
      const sq = viz.sq[iv.id];
      sq.className = st;
      const val = k >= 0 ? iv.v[k] : score(iv);
      sq.style.opacity = st === "closed" ? 0.75 : (0.35 + 0.65 * (val / 3)).toFixed(2);
      sq.title = `${iv.name}: ${iv.lead}-yr lead time`;
      groups[st].appendChild(sq);
    });

    // stats
    if (k === -1) {
      $("#stP").textContent = "100%";
      $("#stD").textContent = "~" + Math.round(med);
      $("#stD").nextElementSibling.textContent = "Median";
      $("#stL").textContent = (med - NOW).toFixed(1);
    } else {
      $("#stP").textContent = pct(p[k]);
      $("#stD").textContent = T[k].year > 2045 ? "2045+" : T[k].year;
      $("#stD").nextElementSibling.textContent = "Deadline";
      $("#stL").textContent = T[k].year > 2045 ? "18+" : (T[k].year - NOW).toFixed(1);
    }
    $("#stO").textContent = `${inTime}/${I.length}`;

    // credence dots
    const share = k === -1 ? p[0] + p[1] : p[k];
    const on = Math.round(share * 50);
    viz.cdots.forEach((d, n) => d.classList.toggle("on", n >= 50 - on));
    $("#dotOff").innerHTML = `○ <b>${pct(1 - share)}</b> ${k === -1 ? "longer worlds" : "other worlds"}`;
    $("#dotOn").innerHTML = `<b>${pct(share)}</b> ${k === -1 ? "short worlds (Sprint+Rush)" : T[k].name} ●`;

    $$("#vLegend span").forEach((s) => s.classList.toggle("on", +s.dataset.k === k));
    $$(".map th[data-k]").forEach((th) => th.classList.toggle("hl", +th.dataset.k === k));
  }

  let lockFocus = false;
  function setFocus(k, manual) {
    if (manual) lockFocus = k !== -1;
    if (state.focus === k) return;
    state.focus = k;
    paintViz();
  }

  /* =====================================================================
     FIVE WORLDS
     ===================================================================== */
  function buildWorlds() {
    const host = $("#worldsList");
    host.innerHTML = "";
    T.forEach((t, k) => {
      const sec = document.createElement("section");
      sec.className = "step tl";
      sec.dataset.focus = k;
      sec.id = "world-" + t.name.toLowerCase().replace(/\s+/g, "-");
      sec.innerHTML = `
        <div class="yearmark"><span class="dot"></span>Timeline ${k + 1} · AI R&amp;D automated ${t.window}</div>
        <div class="tl-head" style="margin-top:28px"><h3>${t.name}</h3><span class="tl-tag cred" data-k="${k}"></span></div>
        <p>${t.blurb}</p>
        <p class="lev">LEVERAGE: ${t.leverage.toUpperCase()}</p>
        <div class="wins"><span class="wins-label" style="border:0;color:var(--muted);padding:0">What wins here</span></div>
        <div class="wins late" style="margin-top:8px"><span class="wins-label" style="border:0;color:var(--muted);padding:0">Arrives too late here if started now</span></div>`;
      host.appendChild(sec);
    });
    paintWorlds();
  }
  function paintWorlds() {
    const p = norm(state.w);
    $$("#worldsList .tl").forEach((sec, k) => {
      sec.querySelector(".cred").textContent = `${pct(p[k])} credence`;
      const wins = sec.querySelector(".wins:not(.late)");
      $$("span:not(.wins-label)", wins).forEach((s) => s.remove());
      I.slice()
        .sort((a, b) => b.v[k] - a.v[k] || (status(a, k) === "closed") - (status(b, k) === "closed") || a.lead - b.lead || score(b) - score(a))
        .slice(0, 6)
        .forEach((iv) => {
          const s = document.createElement("span");
          s.textContent = iv.short;
          s.title = iv.name;
          wins.appendChild(s);
        });
      const late = sec.querySelector(".wins.late");
      $$("span:not(.wins-label)", late).forEach((s) => s.remove());
      const lateOnes = I.filter((iv) => status(iv, k) === "closed").sort((a, b) => b.lead - a.lead);
      if (!lateOnes.length) {
        late.style.display = "none";
      } else {
        late.style.display = "";
        lateOnes.forEach((iv) => {
          const s = document.createElement("span");
          s.textContent = iv.short;
          s.style.cssText = "border-color:#999;color:#777;border-style:dashed";
          late.appendChild(s);
        });
      }
    });
  }

  /* =====================================================================
     CREDENCES
     ===================================================================== */
  function buildCredence() {
    const pr = $("#presets");
    Object.entries(PT.presets).forEach(([key, p]) => {
      const b = document.createElement("button");
      b.className = "chip small";
      b.textContent = p.label;
      b.dataset.preset = key;
      b.addEventListener("click", () => setWeights(p.w.slice()));
      pr.appendChild(b);
    });
    const rows = $("#credRows");
    T.forEach((t, k) => {
      const r = document.createElement("div");
      r.className = "cred-row";
      r.innerHTML = `<label for="w${k}">${t.name}<small>${t.window.toUpperCase()}</small></label>
        <input type="range" id="w${k}" min="0" max="100" step="1" value="${state.w[k]}">
        <output for="w${k}" id="o${k}"></output>`;
      r.querySelector("input").addEventListener("input", (e) => {
        state.w[k] = +e.target.value;
        refresh();
      });
      rows.appendChild(r);
    });
  }
  function paintCredence() {
    const p = norm(state.w);
    T.forEach((t, k) => {
      $("#w" + k).value = state.w[k];
      $("#o" + k).textContent = pct(p[k]);
    });
    const bar = $("#credBar");
    bar.innerHTML = "";
    p.forEach((x, k) => {
      const s = document.createElement("span");
      s.style.width = x * 100 + "%";
      s.style.background = `rgba(139,0,0,${0.95 - k * 0.18})`;
      s.title = `${T[k].name}: ${pct(x)}`;
      bar.appendChild(s);
    });
    $$("#presets .chip").forEach((b) => {
      const pw = norm(PT.presets[b.dataset.preset].w);
      const same = pw.every((x, i) => Math.abs(x - p[i]) < 0.005);
      b.setAttribute("aria-pressed", same);
    });
  }
  function setWeights(w) {
    state.w = w.map((x) => Math.max(0, Math.round(x)));
    refresh();
  }

  /* =====================================================================
     THE MAP
     ===================================================================== */
  function cellSVG(v) {
    // value 0..3 → share of a 7x4 dot grid filled, spread evenly on diagonals
    let s = `<svg width="36" height="22" viewBox="0 0 36 22" aria-label="value ${v} of 3">`;
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 7; c++) {
        const on = v === 3 || (v === 2 && (c + r) % 3 !== 2) || (v === 1 && (c + r) % 3 === 0);
        s += `<circle cx="${3 + c * 5}" cy="${3.5 + r * 5}" r="${on ? 1.9 : 0.6}" fill="${on ? "#8b0000" : "#000"}" opacity="${on ? 1 : 0.25}"/>`;
      }
    return s + "</svg>";
  }
  function buildMapControls() {
    const host = $("#catFilters");
    const all = document.createElement("button");
    all.className = "chip mono";
    all.textContent = "ALL";
    all.addEventListener("click", () => {
      state.cats = new Set(Object.keys(PT.categories));
      paintMap();
    });
    host.appendChild(all);
    Object.entries(PT.categories).forEach(([k, label]) => {
      const b = document.createElement("button");
      b.className = "chip mono";
      b.dataset.cat = k;
      b.textContent = label.toUpperCase();
      b.addEventListener("click", () => {
        const allOn = state.cats.size === Object.keys(PT.categories).length;
        if (allOn) state.cats = new Set([k]);
        else if (state.cats.has(k)) {
          state.cats.delete(k);
          if (!state.cats.size) state.cats = new Set(Object.keys(PT.categories));
        } else state.cats.add(k);
        paintMap();
      });
      host.appendChild(b);
    });
    $("#sortSel").addEventListener("change", (e) => {
      state.sort = e.target.value;
      paintMap();
    });
    $("#mapKey").innerHTML =
      `<span class="k">${cellSVG(0)} none</span><span class="k">${cellSVG(1)} some</span><span class="k">${cellSVG(2)} substantial</span><span class="k">${cellSVG(3)} top priority</span>`;
  }
  function sorted() {
    const by = {
      score: (a, b) => score(b) - score(a),
      robust: (a, b) => Math.min(...b.v) - Math.min(...a.v) || score(b) - score(a),
      short: (a, b) => shortV(b) - shortV(a) || score(b) - score(a),
      long: (a, b) => longV(b) - longV(a) || score(b) - score(a),
      lead: (a, b) => b.lead - a.lead || score(b) - score(a),
    }[state.sort];
    return I.slice().sort(by);
  }
  function paintMap() {
    const allOn = state.cats.size === Object.keys(PT.categories).length;
    $$("#catFilters .chip").forEach((b) => {
      b.setAttribute("aria-pressed", b.dataset.cat ? !allOn && state.cats.has(b.dataset.cat) : allOn);
    });
    const tbl = $("#mapTable");
    let h = `<thead><tr><th class="name-h">Intervention</th>`;
    T.forEach((t, k) => (h += `<th data-k="${k}" class="${k === state.focus ? "hl" : ""}">${t.name}<span class="yr">${t.window.replace("after ", "&gt;")}</span></th>`));
    h += `<th style="text-align:right">Value</th><th class="cls-h" style="text-align:right">Class</th></tr></thead><tbody>`;
    sorted().forEach((iv) => {
      if (!state.cats.has(iv.cat)) return;
      const sc = score(iv);
      const c = cls(iv);
      const open = state.open.has(iv.id);
      h += `<tr class="row" data-id="${iv.id}" aria-expanded="${open}" tabindex="0">
        <td class="name">${iv.name}<span class="cat">${PT.categories[iv.cat]} · ${iv.lead}-yr lead</span></td>
        ${iv.v.map((v) => `<td class="cell">${cellSVG(v)}</td>`).join("")}
        <td class="score">${sc.toFixed(2)}<span class="bar" style="width:${(sc / 3) * 60}px"></span></td>
        <td class="cls"><span class="badge ${c}">${CLS_LABEL[c]}</span></td></tr>`;
      if (open) {
        const best = T.filter((t, k) => iv.v[k] === Math.max(...iv.v)).map((t) => t.name).join(", ");
        const worst = T.filter((t, k) => iv.v[k] === Math.min(...iv.v)).map((t) => t.name).join(", ");
        const late = T.filter((t, k) => status(iv, k) === "closed").map((t) => t.name);
        h += `<tr class="detail"><td colspan="8"><div class="inner">
          <p><strong>What.</strong> ${iv.what}</p>
          <p><strong>Why this profile.</strong> ${iv.profile}</p>
          <div class="meta">BEST IN: ${best.toUpperCase()} · WEAKEST IN: ${worst.toUpperCase()} · LEAD TIME: ${iv.lead} YR${iv.lead > 1 ? "S" : ""}${late.length ? " · TOO LATE IF STARTED NOW FOR: " + late.join(", ").toUpperCase() : ""}</div>
        </div></td></tr>`;
      }
    });
    tbl.innerHTML = h + "</tbody>";
    $$("tr.row", tbl).forEach((tr) => {
      const toggle = () => {
        const id = tr.dataset.id;
        state.open.has(id) ? state.open.delete(id) : state.open.add(id);
        paintMap();
      };
      tr.addEventListener("click", toggle);
      tr.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggle();
        }
      });
    });
  }

  /* =====================================================================
     ROBUSTNESS PLANE
     ===================================================================== */
  function buildPlane() {
    const svg = $("#plane");
    svg.innerHTML = "";
    const m = { l: 64, r: 20, t: 24, b: 56 };
    const W = 700 - m.l - m.r, H = 520 - m.t - m.b;
    const X = (v) => m.l + (v / 3.3) * W;
    const Y = (v) => m.t + H - (v / 3.3) * H;
    // quadrant guides
    el("rect", { x: X(1.8), y: Y(3.3), width: X(3.3) - X(1.8), height: Y(1.8) - Y(3.3), fill: "rgba(0,0,0,.035)" }, svg);
    el("line", { x1: X(0), x2: X(3.3), y1: Y(0), y2: Y(3.3), stroke: "#000", "stroke-dasharray": "1 4", opacity: 0.4 }, svg);
    el("line", { x1: m.l, x2: m.l + W, y1: Y(0), y2: Y(0), class: "fig-axis" }, svg);
    el("line", { x1: m.l, x2: m.l, y1: Y(0), y2: Y(3.3), class: "fig-axis" }, svg);
    [0, 1, 2, 3].forEach((v) => {
      text(svg, X(v), Y(0) + 16, v, { class: "fig-label", "text-anchor": "middle" });
      text(svg, m.l - 10, Y(v) + 3, v, { class: "fig-label", "text-anchor": "end" });
    });
    text(svg, m.l + W, Y(0) + 38, "VALUE IF TIMELINES ARE SHORT  (Sprint, Rush) →", { class: "fig-label", "text-anchor": "end" });
    const yl = text(svg, 0, 0, "VALUE IF TIMELINES ARE LONG  (Long Haul, Plateau) →", { class: "fig-label", "text-anchor": "start" });
    yl.setAttribute("transform", `translate(${m.l - 36},${Y(0)}) rotate(-90)`);
    text(svg, X(3.25), Y(3.2), "ROBUST CORE", { class: "fig-label", "text-anchor": "end", style: "font-weight:600;fill:#000" });
    text(svg, X(3.25), Y(0.15), "SHORT BETS", { class: "fig-label", "text-anchor": "end", style: "font-weight:600;fill:#8b0000" });
    text(svg, X(0.85), Y(3.2), "LONG BETS", { class: "fig-label", style: "font-weight:600;fill:#000" });
    text(svg, X(0.08), Y(0.15), "LOW PRIORITY", { class: "fig-label", style: "fill:#999" });

    // group points sharing coordinates
    const groups = {};
    I.forEach((iv) => {
      const key = shortV(iv) + "," + longV(iv);
      (groups[key] = groups[key] || []).push(iv);
    });
    const tip = el("g", { opacity: 0 }, null);
    Object.values(groups).forEach((g) => {
      g.forEach((iv, n) => {
        const ang = (n / g.length) * Math.PI * 2 - Math.PI / 2;
        const rad = g.length > 1 ? 9 + g.length * 1.6 : 0;
        const cx = X(shortV(iv)) + Math.cos(ang) * rad;
        const cy = Y(longV(iv)) + Math.sin(ang) * rad;
        const c = cls(iv);
        const a = el("g", { class: "plane-dot", tabindex: 0 }, svg);
        const t = el("title", {}, a);
        t.textContent = `${iv.name} (${CLS_LABEL[c]})`;
        el("circle", {
          cx, cy, r: 5.5,
          fill: c === "robust" ? "#000" : c === "short" ? "#8b0000" : "#fffff8",
          stroke: c === "short" ? "#8b0000" : c === "hedge" ? "#777" : "#000",
          "stroke-width": 1.3,
          "stroke-dasharray": c === "long" ? "2 1.5" : "none",
        }, a);
        const show = () => {
          tip.innerHTML = "";
          const label = iv.short;
          const w = label.length * 6.9 + 14;
          const tx = Math.min(cx + 10, 700 - w - 4), ty = cy - 26;
          el("rect", { x: tx, y: ty, width: w, height: 18, rx: 3, fill: "#fff", stroke: "#000", "stroke-width": 0.6 }, tip);
          text(tip, tx + 7, ty + 12.5, label, { class: "plane-tip" });
          tip.setAttribute("opacity", 1);
          svg.appendChild(tip);
        };
        a.addEventListener("mouseenter", show);
        a.addEventListener("focus", show);
        a.addEventListener("mouseleave", () => tip.setAttribute("opacity", 0));
        a.addEventListener("click", () => {
          state.open.add(iv.id);
          state.cats = new Set(Object.keys(PT.categories));
          paintMap();
          const row = $(`#mapTable tr[data-id="${iv.id}"]`);
          if (row) row.scrollIntoView({ behavior: "smooth", block: "center" });
        });
      });
    });
    svg.appendChild(tip);
  }

  /* =====================================================================
     LEAD-TIME CHART
     ===================================================================== */
  function buildLead() {
    const svg = $("#leadChart");
    svg.innerHTML = "";
    const rows = I.filter((iv) => iv.lead >= 2).sort((a, b) => b.lead - a.lead || score(b) - score(a));
    const m = { l: 190, r: 16, t: 40, b: 30 };
    const rowH = (380 - m.t - m.b) / rows.length;
    const x0 = 2026.5, x1 = 2045;
    const X = (y) => m.l + ((y - x0) / (x1 - x0)) * (700 - m.l - m.r);
    T.forEach((t, k) => {
      if (t.year > x1) {
        text(svg, 700 - m.r, 14, "Plateau →", { class: "fig-label", "text-anchor": "end" });
        return;
      }
      el("line", { x1: X(t.year), x2: X(t.year), y1: m.t - 14, y2: 380 - m.b, stroke: "#000", "stroke-dasharray": "3 3", opacity: 0.55 }, svg);
      text(svg, X(t.year), 14, t.name, { class: "fig-label", "text-anchor": "middle", style: "fill:#000" });
      text(svg, X(t.year), 26, t.year, { class: "fig-label", "text-anchor": "middle" });
    });
    el("line", { x1: X(NOW), x2: X(NOW), y1: m.t - 6, y2: 380 - m.b, stroke: "#8b0000", "stroke-width": 1.2 }, svg);
    text(svg, X(NOW) + 4, m.t - 4, "now", { class: "fig-label", style: "fill:#8b0000" });
    rows.forEach((iv, n) => {
      const y = m.t + n * rowH;
      text(svg, m.l - 10, y + rowH / 2 + 3.5, iv.short, { class: "fig-label", "text-anchor": "end", style: "font-size:10.5px;fill:#000" });
      const end = NOW + iv.lead;
      el("rect", { x: X(NOW), y: y + rowH * 0.22, width: X(end) - X(NOW), height: rowH * 0.56, fill: "#8b0000", opacity: 0.9 }, svg);
      // the payoff tail, dotted
      for (let yy = end + 0.35; yy < x1; yy += 0.35) {
        el("circle", { cx: X(yy), cy: y + rowH / 2, r: 0.9, fill: "#8b0000", opacity: 0.45 }, svg);
      }
      const missed = T.filter((t) => t.year < end).map((t) => t.name);
      if (missed.length) {
        const lbl = `too late for ${missed.join(" & ")}`;
        el("rect", { x: X(end) + 3, y: y + rowH / 2 - 6, width: lbl.length * 5.5 + 6, height: 11, fill: "#fffff8" }, svg);
        text(svg, X(end) + 6, y + rowH / 2 + 3, lbl, { class: "fig-label", style: "font-size:9px" });
      }
    });
    el("line", { x1: m.l, x2: 700 - m.r, y1: 380 - m.b, y2: 380 - m.b, class: "fig-axis" }, svg);
    [2030, 2035, 2040, 2045].forEach((y) => text(svg, X(y), 380 - m.b + 15, y, { class: "fig-label", "text-anchor": "middle" }));
  }

  /* =====================================================================
     POSTURES
     ===================================================================== */
  const POSTURES = {
    S: { name: "Posture S: All-in on Sprint", w: [65, 35, 0, 0, 0],
      text: "Treat the next two years as the only years that count. Put every resource into today's labs, today's governments and techniques that work on today's models.",
      plus: "It is right about urgency, and right that leverage per person is highest in short worlds.",
      minus: "It drops every long-lead intervention and spends long-timeline capital, such as credibility and trust, quickly. If 2028 passes uneventfully, it has little left." },
    M: { name: "Posture M: Bet the Median", w: [0, 15, 70, 15, 0],
      text: "Plan for automation of AI research in the early-to-mid 2030s, the modal forecast, and build what that world needs.",
      plus: "It looks balanced, and it is easy to justify to funders and policymakers.",
      minus: "It is unprepared in both tails: it has no emergency playbook for Sprint and no slow institutions for Long Haul. A median is not a world." },
    L: { name: "Posture L: The Long Game", w: [0, 0, 15, 50, 35],
      text: "Build the science, the people and the institutions for a long and gradual transition.",
      plus: "It builds durable capacity and protects credibility.",
      minus: "It has nothing ready if the deadline is 2028, which is exactly where its blind spot costs the most." },
    P: { name: "Parallel: a portfolio across worlds", w: null,
      text: "Fund the robust core first. Then build a credence-weighted mix of short bets, hedges and long bets, and write down in advance the signposts that will trigger rebalancing.",
      plus: "It is never the best choice in hindsight and never a catastrophe. It is the posture that survives being wrong.",
      minus: "It needs coordination: individuals specialise so that the ecosystem can diversify. Somebody has to own each world." },
  };
  function portfolio(w, n = 8) {
    return I.slice().sort((a, b) => score(b, w) - score(a, w) || a.lead - b.lead).slice(0, n);
  }
  function worldProfile(port) {
    return T.map((t, k) => port.reduce((a, iv) => a + iv.v[k], 0) / port.length);
  }
  function paintPosture() {
    const key = state.posture;
    const P = POSTURES[key];
    const w = P.w || state.w;
    const port = portfolio(w);
    const prof = worldProfile(port);
    const yours = port.reduce((a, iv) => a + score(iv), 0) / port.length;
    const parallel = portfolio(state.w);
    const parYours = parallel.reduce((a, iv) => a + score(iv), 0) / parallel.length;
    const missing = parallel.filter((iv) => !port.includes(iv));
    $$(".tree .end").forEach((b) => b.setAttribute("aria-pressed", b.dataset.posture === key));

    // per-world bars
    let bars = `<svg viewBox="0 0 640 110" style="width:100%;height:auto;display:block;margin:12px 0 6px">`;
    T.forEach((t, k) => {
      const x = 10 + k * 126;
      const h = (prof[k] / 3) * 64;
      bars += `<rect x="${x}" y="${76 - h}" width="96" height="${h}" fill="${prof[k] === Math.min(...prof) ? "#fffff8" : "#8b0000"}" stroke="#8b0000"/>`;
      bars += `<text x="${x + 48}" y="${70 - h}" text-anchor="middle" class="fig-label" style="fill:#000;font-weight:600">${prof[k].toFixed(1)}</text>`;
      bars += `<text x="${x + 48}" y="94" text-anchor="middle" class="fig-label">${t.name.toUpperCase()}</text>`;
    });
    bars += `<line x1="0" x2="640" y1="76" y2="76" stroke="#000"/></svg>`;

    $("#postureDetail").innerHTML = `
      <p class="box-title">${P.name}</p>
      <p>${P.text}</p>
      <p><strong>Strength.</strong> ${P.plus}<br><strong>Blind spot.</strong> ${P.minus}</p>
      <p class="mono" style="font-size:11.5px;letter-spacing:.3px;margin:0">AVERAGE VALUE OF ITS TOP-8 PORTFOLIO IN EACH WORLD (0–3). THE HOLLOW BAR IS ITS WORST WORLD</p>
      ${bars}
      <p style="font-size:18px;line-height:1.45">Judged by <em>your</em> credences, this portfolio scores <strong>${yours.toFixed(2)}</strong>${key === "P" ? "" : `, against <strong>${parYours.toFixed(2)}</strong> for the parallel portfolio`}. Its worst world scores <strong>${Math.min(...prof).toFixed(1)}</strong>.${
        missing.length && key !== "P" ? ` It leaves out: <em>${missing.map((m) => m.short).join(", ")}</em>.` : ""}</p>`;
  }
  function buildPostures() {
    $$(".tree .end").forEach((b) =>
      b.addEventListener("click", () => {
        state.posture = b.dataset.posture;
        paintPosture();
      })
    );
  }

  /* =====================================================================
     SIGNPOSTS
     ===================================================================== */
  function buildSigns() {
    const tbl = $("#signTable");
    let h = "<tbody>";
    PT.signposts.forEach((s, n) => {
      h += `<tr data-n="${n}" style="cursor:pointer" tabindex="0" title="Apply this signpost to your credences">
        <td class="s">${s.sign}<small>${s.note}</small></td>
        <td class="t">${T.map((t, k) => `<span class="pip ${s.toward.includes(k) ? "on" : ""}" title="${t.name}">T${k + 1}</span>`).join("")}</td></tr>`;
    });
    tbl.innerHTML = h + "</tbody>";
    $$("tr", tbl).forEach((tr) => {
      const apply = () => {
        const s = PT.signposts[+tr.dataset.n];
        if (!s.toward.length) {
          flash(tr, "No timeline shift. Re-score the map instead.");
          return;
        }
        const total = state.w.reduce((a, b) => a + b, 0) || 100;
        const add = (total * 0.25) / s.toward.length;
        const w = state.w.map((x, k) => x * 0.75 + (s.toward.includes(k) ? add : 0));
        setWeights(w);
        flash(tr, "Applied: credence shifted toward " + s.toward.map((k) => T[k].name).join(", ") + ".");
      };
      tr.addEventListener("click", apply);
      tr.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), apply()));
    });
  }
  function flash(tr, msg) {
    let n = tr.querySelector(".flash");
    if (!n) {
      n = document.createElement("span");
      n.className = "flash mono";
      n.style.cssText = "display:block;font-size:11px;color:#8b0000;margin-top:6px;letter-spacing:.2px";
      tr.querySelector("td.s").appendChild(n);
    }
    n.textContent = msg.toUpperCase();
    clearTimeout(n._t);
    n._t = setTimeout(() => n.remove(), 3200);
  }

  /* =====================================================================
     CHROME: tabs, footnotes, drawer, scroll
     ===================================================================== */
  function buildTabs() {
    $$(".chips [role=tab]").forEach((tab) =>
      tab.addEventListener("click", () => {
        const was = tab.getAttribute("aria-selected") === "true";
        $$(".chips [role=tab]").forEach((t) => {
          t.setAttribute("aria-selected", "false");
          $("#" + t.getAttribute("aria-controls")).hidden = true;
        });
        if (!was) {
          tab.setAttribute("aria-selected", "true");
          $("#" + tab.getAttribute("aria-controls")).hidden = false;
        }
      })
    );
  }
  function buildFootnotes() {
    let pop = null;
    $$("sup.fn").forEach((s, n) => {
      s.textContent = n + 1;
      s.tabIndex = 0;
      const open = () => {
        close();
        pop = document.createElement("div");
        pop.className = "fn-pop";
        pop.innerHTML = s.dataset.note;
        document.body.appendChild(pop);
        const r = s.getBoundingClientRect();
        const left = Math.min(window.scrollX + r.left - 20, window.scrollX + document.documentElement.clientWidth - 380);
        pop.style.left = Math.max(12, left) + "px";
        pop.style.top = window.scrollY + r.bottom + 8 + "px";
      };
      s.addEventListener("click", (e) => {
        e.stopPropagation();
        pop ? close() : open();
      });
      s.addEventListener("mouseenter", open);
      s.addEventListener("focus", open);
      s.addEventListener("mouseleave", () => setTimeout(() => pop && !pop.matches(":hover") && close(), 120));
    });
    function close() {
      if (pop) pop.remove();
      pop = null;
    }
    document.addEventListener("click", close);
    document.addEventListener("keydown", (e) => e.key === "Escape" && close());
  }
  function buildDrawer() {
    const d = $("#drawer"), sc = $("#scrim");
    const open = (e) => {
      e && e.preventDefault();
      d.classList.add("open");
      sc.classList.add("open");
    };
    const close = () => {
      d.classList.remove("open");
      sc.classList.remove("open");
    };
    $("#menuBtn").addEventListener("click", open);
    $("#contentsBtn").addEventListener("click", open);
    $("#drawerClose").addEventListener("click", close);
    sc.addEventListener("click", close);
    $$("#drawer a").forEach((a) => a.addEventListener("click", close));
  }
  function watchScroll() {
    const steps = $$(".step");
    const pick = () => {
      if (lockFocus) return;
      const mid = window.innerHeight * 0.45;
      let cur = null;
      for (const s of steps) {
        const r = s.getBoundingClientRect();
        if (r.top <= mid) cur = s;
      }
      setFocus(cur ? +cur.dataset.focus : -1);
    };
    let ticking = false;
    window.addEventListener("scroll", () => {
      if (lockFocus && !ticking) {
        // release a legend lock once the reader scrolls a fair distance
        const y = window.scrollY;
        if (watchScroll._y == null) watchScroll._y = y;
        if (Math.abs(y - watchScroll._y) > 400) {
          lockFocus = false;
          watchScroll._y = null;
        }
      } else watchScroll._y = null;
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(() => {
          pick();
          ticking = false;
        });
      }
    }, { passive: true });
    pick();
  }

  /* ---------------- refresh ---------------- */
  function refresh() {
    paintCredence();
    paintField();
    paintViz();
    paintWorlds();
    paintMap();
    buildLead();
    paintPosture();
  }

  buildViz();
  buildWorlds();
  buildCredence();
  buildMapControls();
  buildPlane();
  buildPostures();
  buildSigns();
  buildTabs();
  buildFootnotes();
  buildDrawer();
  refresh();
  watchScroll();
})();
