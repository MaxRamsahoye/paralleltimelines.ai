/* Parallel Timelines diagram: single-screen horizontal map. No dependencies. */
(function () {
  "use strict";

  const T = PT.timelines;
  const I = PT.interventions;
  const NOW = 2026.95; // December 2026
  const X0 = 2026.5, X1 = 2046.6;
  const S_MAX = 2040;
  const NS = "http://www.w3.org/2000/svg";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const state = { w: T.map((t) => t.weight), S: NOW, hover: null, pin: null, lane: -1 };

  /* ---------------- model ---------------- */
  const norm = (w) => { const s = w.reduce((a, b) => a + b, 0) || 1; return w.map((x) => x / s); };
  const score = (iv) => norm(state.w).reduce((a, p, i) => a + p * iv.v[i], 0);
  const shortV = (iv) => (iv.v[0] + iv.v[1]) / 2;
  const longV = (iv) => (iv.v[3] + iv.v[4]) / 2;
  function cls(iv) {
    if (Math.min(...iv.v) >= 2) return "robust";
    const d = shortV(iv) - longV(iv);
    return d >= 1.25 ? "short" : d <= -1.25 ? "long" : "hedge";
  }
  const CLS = { robust: "Robust core", short: "Short bets", hedge: "Hedges", long: "Long bets" };
  const inTime = (iv, k, S = state.S) => S + iv.lead <= T[k].year;
  const totals = T.map((t, k) => I.reduce((a, iv) => a + iv.v[k], 0));
  const laneFrac = (k, S = state.S) => I.reduce((a, iv) => a + (inTime(iv, k, S) ? iv.v[k] : 0), 0) / totals[k];
  const reach = (S = state.S) => norm(state.w).reduce((a, p, k) => a + p * laneFrac(k, S), 0);
  const pct = (x) => Math.round(x * 100) + "%";
  const yrLabel = (S) => (S < NOW + 0.05 ? "NOW" : String(Math.floor(S + 0.05)));

  /* ---------------- svg helpers ---------------- */
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function txt(parent, x, y, s, attrs = {}) { const t = el("text", Object.assign({ x, y }, attrs), parent); t.textContent = s; return t; }

  /* =====================================================================
     MAIN TIMELINE
     ===================================================================== */
  const svg = $("#tl");
  const plot = $("#plot");
  let G = null; // geometry
  let dotsById = {};

  function geometry() {
    const W = plot.clientWidth, H = plot.clientHeight;
    const top = 44, bottom = 24, padL = 8, padR = 22;
    const laneTop = top + 4, laneBot = H - bottom;
    const space = (laneBot - laneTop) / T.length;
    const X = (y) => padL + ((y - X0) / (X1 - X0)) * (W - padL - padR);
    const year = (x) => X0 + ((x - padL) / (W - padL - padR)) * (X1 - X0);
    return { W, H, top, bottom, laneTop, laneBot, space, X, year, yc: (k) => laneTop + space * (k + 0.5) };
  }

  function render() {
    G = geometry();
    if (G.W < 50 || G.H < 50) return;
    const { W, H, X, yc, space, laneTop, laneBot } = G;
    const p = norm(state.w);
    const maxP = Math.max(...p, 0.01);
    const S = state.S;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.innerHTML = "";
    dotsById = {};

    const defs = el("defs", {}, svg);
    const ht = el("pattern", { id: "ht", width: 5, height: 5, patternUnits: "userSpaceOnUse" }, defs);
    el("circle", { cx: 2.5, cy: 2.5, r: 1.35, fill: "#8b0000" }, ht);
    const hatch = el("pattern", { id: "hatch", width: 6, height: 6, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
    el("line", { x1: 0, y1: 0, x2: 0, y2: 6, stroke: "#9a988c", "stroke-width": 1 }, hatch);

    /* --- year grid & ruler --- */
    const grid = el("g", {}, svg);
    for (let y = 2027; y <= 2046; y++) {
      const x = X(y);
      el("line", { x1: x, x2: x, y1: G.top - 6, y2: laneBot, stroke: "#000", opacity: y % 5 === 0 ? 0.13 : 0.06 }, grid);
      el("line", { x1: x, x2: x, y1: G.top - 8, y2: G.top - (y % 5 === 0 ? 15 : 12), stroke: "#000" }, grid);
      if (y % 2 === 0 || y === 2027) txt(grid, x, G.top - 19, y, { class: "t-tick", "text-anchor": "middle", opacity: y % 5 === 0 ? 1 : 0.55 });
    }
    el("line", { x1: 0, x2: W, y1: G.top - 8, y2: G.top - 8, stroke: "#000" }, grid);
    const ruler = el("rect", { x: 0, y: 0, width: W, height: G.top - 2, fill: "transparent", class: "ruler" }, svg);

    /* --- lanes --- */
    const lanesG = el("g", {}, svg);
    T.forEach((t, k) => {
      const y = yc(k);
      const bh = space * (0.2 + 0.62 * (p[k] / maxP));
      const D = t.year;
      const xD = X(Math.min(D, X1));
      const xS = X(S);
      const xN = X(NOW);
      const closed = S >= D;
      const g = el("g", { opacity: state.lane >= 0 && state.lane !== k ? 0.55 : 1 }, lanesG);
      // window band
      if (!closed) el("rect", { x: xS, y: y - bh / 2, width: Math.max(0, xD - xS), height: bh, fill: "#8b0000", opacity: 0.075 }, g);
      // time already spent waiting
      if (S > NOW + 0.02) el("rect", { x: xN, y: y - bh / 2, width: Math.min(xS, xD) - xN, height: bh, fill: "url(#hatch)", opacity: 0.7 }, g);
      // post-threshold
      if (D <= X1) {
        el("rect", { x: xD, y: y - bh / 2, width: X(X1) - xD, height: bh, fill: "url(#ht)", opacity: 0.85 }, g);
        el("line", { x1: xD, x2: xD, y1: y - bh / 2 - 5, y2: y + bh / 2 + 5, stroke: "#8b0000", "stroke-width": 2 }, g);
        txt(g, xD + 4, y - bh / 2 - 4, `AI R&D automated · ${D}`, { class: "t-small", style: "fill:#8b0000" });
      } else {
        txt(g, X(X1) - 2, y - bh / 2 - 4, "automated after 2045 →", { class: "t-small", "text-anchor": "end", style: "fill:#8b0000" });
      }
      // centre line
      el("line", { x1: xN, x2: X(X1), y1: y, y2: y, stroke: "#000", "stroke-width": 0.6, opacity: 0.35 }, g);
      if (!closed) {
        el("line", { x1: xS, x2: xD, y1: y, y2: y, stroke: "#000", "stroke-width": 1.6 }, g);
        const yrs = Math.min(D, 2099) - S;
        const label = D > X1 ? `${yrs.toFixed(0)}+ yr window` : `${yrs.toFixed(1)} yr window`;
        if (xD - xS > 90) txt(g, xS + 6, y + bh / 2 + 11, label, { class: "t-win" });
        else if (xD - xS > 38) txt(g, xS + 4, y + bh / 2 + 11, yrs.toFixed(1), { class: "t-win" });
      } else {
        txt(g, xS + 6, y + bh / 2 + 11, `WINDOW CLOSED ${(S - D).toFixed(1)} yr ago`, { class: "t-win", style: "fill:#8b0000" });
      }
    });

    /* --- maturity columns --- */
    const colsG = el("g", {}, svg);
    const byLead = {};
    I.forEach((iv) => (byLead[iv.lead] = byLead[iv.lead] || []).push(iv));
    Object.keys(byLead).map(Number).sort((a, b) => a - b).forEach((L) => {
      const ivs = byLead[L].slice().sort((a, b) => score(b) - score(a));
      const xm = X(S + L);
      el("line", { x1: xm, x2: xm, y1: laneTop - 2, y2: laneBot, stroke: "#000", "stroke-dasharray": "1.5 3", opacity: 0.45 }, colsG);
      txt(colsG, xm, H - 8, `+${L} yr`, { class: "t-mono", "text-anchor": "middle" });
      const cols = Math.min(3, ivs.length);
      const rows = Math.ceil(ivs.length / cols);
      const sp = Math.max(7, Math.min(10.5, (space - 10) / rows));
      T.forEach((t, k) => {
        const ok = S + L <= t.year;
        ivs.forEach((iv, n) => {
          const c = n % cols, r = Math.floor(n / cols);
          const cx = xm + (c - (cols - 1) / 2) * sp;
          const cy = yc(k) + (r - (rows - 1) / 2) * sp;
          const v = iv.v[k];
          const rad = v === 0 ? 1.1 : (1.3 + v * 1.0) * Math.min(1, sp / 9.5);
          const g = el("g", { class: "dot" }, colsG);
          el("circle", { cx, cy, r: sp / 2, fill: "transparent" }, g); // hit area
          const ring = el("circle", { cx, cy, r: rad + 2.4, fill: "none", stroke: "#000", "stroke-width": 1.2, opacity: 0 }, g);
          el("circle", ok
            ? { cx, cy, r: rad, fill: v === 0 ? "#000" : "#8b0000", opacity: v === 0 ? 0.35 : 1 }
            : { cx, cy, r: Math.max(rad, 1.6), fill: "#fffff8", stroke: "#8f8d82", "stroke-width": 1, "stroke-dasharray": v >= 2 ? "none" : "1.5 1.2" }, g);
          g.addEventListener("mouseenter", (e) => { setHover(iv.id); showTip(e, iv, k); });
          g.addEventListener("mousemove", (e) => moveTip(e));
          g.addEventListener("mouseleave", () => { setHover(null); hideTip(); });
          g.addEventListener("click", () => togglePin(iv.id));
          (dotsById[iv.id] = dotsById[iv.id] || []).push({ g, ring });
        });
      });
    });

    /* --- start line + handle --- */
    const xs = X(S);
    if (S > NOW + 0.05) {
      el("line", { x1: X(NOW), x2: X(NOW), y1: G.top - 8, y2: laneBot, stroke: "#000", "stroke-width": 1, "stroke-dasharray": "2 2" }, svg);
      txt(svg, X(NOW) - 4, laneBot + 14, "now", { class: "t-mono", "text-anchor": "end" });
    }
    el("line", { x1: xs, x2: xs, y1: G.top - 8, y2: laneBot + 4, stroke: "#8b0000", "stroke-width": 2 }, svg);
    const hg = el("g", { class: "handle", tabindex: 0, role: "slider", "aria-label": "Start year", "aria-valuemin": 2026, "aria-valuemax": S_MAX, "aria-valuenow": Math.floor(S), "aria-valuetext": `Start ${yrLabel(S)}` }, svg);
    const label = S < NOW + 0.05 ? "◀ START NOW ▶" : `◀ START ${yrLabel(S)} ▶`;
    const pw = label.length * 7.1 + 14;
    const px = Math.max(0, Math.min(W - pw, xs - pw / 2));
    el("rect", { class: "pill", x: px, y: 2, width: pw, height: 20, rx: 10, fill: "#8b0000" }, hg);
    txt(hg, px + pw / 2, 16, label, { class: "t-handle", "text-anchor": "middle" });
    el("path", { d: `M${xs - 5} ${G.top - 14} L${xs + 5} ${G.top - 14} L${xs} ${G.top - 8} Z`, fill: "#8b0000" }, svg);

    wireDrag(ruler, hg);
    applyHighlight();
    placeLaneHtml();
  }

  /* ---------------- dragging ---------------- */
  function setS(S) {
    state.S = Math.max(NOW, Math.min(S_MAX, Math.round(S * 20) / 20));
    refresh();
  }
  function wireDrag(ruler, handle) {
    const start = (e) => {
      e.preventDefault();
      stopPlay();
      const r = svg.getBoundingClientRect();
      const move = (ev) => setS(G.year(ev.clientX - r.left));
      move(e);
      const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    };
    ruler.addEventListener("pointerdown", start);
    handle.addEventListener("pointerdown", start);
    handle.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 1 : 0.25;
      if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); setS(state.S + step); focusHandle(); }
      if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); setS(state.S - step); focusHandle(); }
      if (e.key === "Home") { e.preventDefault(); setS(NOW); focusHandle(); }
      if (e.key === "End") { e.preventDefault(); setS(S_MAX); focusHandle(); }
    });
  }
  const focusHandle = () => { const h = $(".handle", svg); if (h) h.focus(); };

  /* =====================================================================
     LANE LABELS & READOUTS (HTML, aligned to SVG lanes)
     ===================================================================== */
  function buildLaneHtml() {
    const L = $("#laneLabels"), R = $("#laneReadouts");
    T.forEach((t, k) => {
      const d = document.createElement("div");
      d.className = "lane-l";
      d.innerHTML = `<div class="nm">${t.name}<span class="n">T${k + 1}</span></div>
        <div class="wn">${t.window}</div>
        <div class="cr"><input type="range" min="0" max="100" value="${state.w[k]}" aria-label="Credence in ${t.name}" id="w${k}"><output id="o${k}"></output></div>`;
      d.addEventListener("click", (e) => {
        if (e.target.tagName === "INPUT") return;
        state.lane = state.lane === k ? -1 : k;
        refresh();
      });
      d.querySelector("input").addEventListener("input", (e) => { state.w[k] = +e.target.value; refresh(); });
      L.appendChild(d);
      const r = document.createElement("div");
      r.className = "lane-r";
      r.innerHTML = `<div class="v" id="rv${k}"></div><div class="k" id="rk${k}"></div><div class="bar"><i id="rb${k}"></i></div>`;
      R.appendChild(r);
    });
  }
  function placeLaneHtml() {
    if (!G) return;
    $$(".lane-l").forEach((d, k) => { d.style.top = G.yc(k) + "px"; d.classList.toggle("sel", state.lane === k); });
    $$(".lane-r").forEach((d, k) => (d.style.top = G.yc(k) + "px"));
  }
  function paintLaneHtml() {
    const p = norm(state.w);
    T.forEach((t, k) => {
      $("#w" + k).value = state.w[k];
      $("#o" + k).textContent = pct(p[k]);
      const f = laneFrac(k);
      const n = I.filter((iv) => inTime(iv, k)).length;
      $("#rv" + k).textContent = pct(f);
      $("#rk" + k).innerHTML = `of value reachable<br>${n}/${I.length} in time`;
      $("#rb" + k).style.width = f * 100 + "%";
      $("#rv" + k).parentElement.classList.toggle("closed", n === 0);
    });
  }

  /* =====================================================================
     COST OF WAITING
     ===================================================================== */
  function paintCost() {
    const svgC = $("#costChart");
    const W = svgC.clientWidth || 300, H = svgC.clientHeight || 100;
    svgC.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svgC.setAttribute("preserveAspectRatio", "none");
    svgC.innerHTML = "";
    const m = { l: 30, r: 6, t: 6, b: 16 };
    const X = (s) => m.l + ((s - NOW) / (S_MAX - NOW)) * (W - m.l - m.r);
    const Y = (v) => m.t + (1 - v) * (H - m.t - m.b);
    [0, 0.5, 1].forEach((v) => {
      el("line", { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), stroke: "#000", opacity: v === 0 ? 0.8 : 0.12 }, svgC);
      txt(svgC, m.l - 5, Y(v) + 3, pct(v), { class: "t-small", "text-anchor": "end" });
    });
    [[NOW, "now"], [2030, "2030"], [2035, "2035"], [2040, "2040"]].forEach(([s, l]) =>
      txt(svgC, X(s), H - 3, l, { class: "t-small", "text-anchor": s === NOW ? "start" : s === 2040 ? "end" : "middle" }));
    const path = (f) => {
      let d = "";
      for (let s = NOW; s <= S_MAX + 0.001; s += 0.05) d += (d ? "L" : "M") + X(s).toFixed(1) + " " + Y(f(s)).toFixed(1);
      return d;
    };
    T.forEach((t, k) => el("path", { d: path((s) => laneFrac(k, s)), fill: "none", stroke: "#000", "stroke-width": 0.8, "stroke-dasharray": "1 2.5", opacity: state.lane === k ? 0.9 : 0.4 }, svgC));
    const area = path(reach) + `L${X(S_MAX)} ${Y(0)} L${X(NOW)} ${Y(0)} Z`;
    el("path", { d: area, fill: "#8b0000", opacity: 0.08 }, svgC);
    el("path", { d: path(reach), fill: "none", stroke: "#8b0000", "stroke-width": 2 }, svgC);
    const xs = X(state.S);
    el("line", { x1: xs, x2: xs, y1: m.t, y2: H - m.b, stroke: "#8b0000", "stroke-width": 1 }, svgC);
    el("circle", { cx: xs, cy: Y(reach()), r: 3.5, fill: "#8b0000" }, svgC);

    const r0 = reach(NOW), r = reach();
    $("#achNum").textContent = pct(r);
    $("#achSub").textContent = state.S < NOW + 0.05 ? "of portfolio value reachable if we start now" : `reachable if serious effort starts in ${yrLabel(state.S)}`;
    const note = $("#costNote");
    if (state.S < NOW + 0.05) {
      note.innerHTML = `Even starting today, <b>${pct(1 - r0)}</b> of the value is out of reach, mostly in the Sprint world. Drag the start line to see what waiting costs.`;
    } else {
      const p = norm(state.w);
      const loss = T.map((t, k) => ({ k, l: p[k] * (laneFrac(k, NOW) - laneFrac(k)) })).sort((a, b) => b.l - a.l);
      const tot = r0 - r;
      const top = loss.filter((x) => x.l > 0.004).slice(0, 2).map((x) => T[x.k].name);
      note.innerHTML = tot > 0.004
        ? `Waiting until ${yrLabel(state.S)} costs <b>${Math.round(tot * 100)} points</b>, most of it in ${top.join(" and ")}. ${tot > 0.3 ? "Long-lead work started late misses even the middle worlds." : "Short worlds close first."}`
        : `No loss yet. Every world's window is still open for everything.`;
    }
  }

  /* =====================================================================
     INTERVENTION CHIPS
     ===================================================================== */
  function paintChips() {
    const host = $("#chipRows");
    host.innerHTML = "";
    ["robust", "short", "hedge", "long"].forEach((c) => {
      const ivs = I.filter((iv) => cls(iv) === c).sort((a, b) => score(b) - score(a));
      const row = document.createElement("div");
      row.className = "crow";
      row.innerHTML = `<span class="cl ${c}">${CLS[c]}</span><span class="cs"></span>`;
      const cs = row.querySelector(".cs");
      ivs.forEach((iv) => {
        const b = document.createElement("button");
        b.className = "ivchip";
        b.dataset.id = iv.id;
        const pips = T.map((t, k) => `<i class="${inTime(iv, k) ? "on" : ""}"></i>`).join("");
        const nOk = T.filter((t, k) => inTime(iv, k)).length;
        if (!nOk) b.classList.add("dim");
        b.innerHTML = `${iv.short}<span class="pips" aria-hidden="true">${pips}</span><span class="ld">${iv.lead}y</span>`;
        b.title = `${iv.name}: in time in ${nOk} of 5 worlds`;
        b.addEventListener("mouseenter", () => setHover(iv.id));
        b.addEventListener("mouseleave", () => setHover(null));
        b.addEventListener("focus", () => setHover(iv.id));
        b.addEventListener("blur", () => setHover(null));
        b.addEventListener("click", () => togglePin(iv.id));
        cs.appendChild(b);
      });
      host.appendChild(row);
    });
  }

  /* =====================================================================
     HIGHLIGHT / DETAIL / TOOLTIP
     ===================================================================== */
  function setHover(id) { state.hover = id; applyHighlight(); paintDetail(); }
  function togglePin(id) { state.pin = state.pin === id ? null : id; applyHighlight(); paintDetail(); }
  function applyHighlight() {
    const focus = state.hover || state.pin;
    Object.entries(dotsById).forEach(([id, arr]) => arr.forEach(({ g, ring }) => {
      g.style.opacity = focus && id !== focus ? 0.18 : 1;
      ring.setAttribute("opacity", id === focus ? 1 : 0);
    }));
    $$(".ivchip").forEach((b) => {
      b.classList.toggle("pin", b.dataset.id === state.pin);
      b.classList.toggle("hl", b.dataset.id === state.hover);
    });
  }
  function paintDetail() {
    const d = $("#detail");
    const id = state.hover || state.pin;
    if (id) {
      const iv = I.find((x) => x.id === id);
      const yr = state.S + iv.lead;
      d.innerHTML = `<h3>${iv.name}</h3>
        <div class="meta">${CLS[cls(iv)].replace(/s$/, "")} · ${PT.categories[iv.cat]} · ${iv.lead}-yr lead · pays off ${yr < 2027 ? "2027" : Math.floor(yr)}${state.pin === id ? " · pinned" : ""}</div>
        <div class="vals">${T.map((t, k) => `<div><b class="${inTime(iv, k) ? "v" + iv.v[k] : "late"}">${inTime(iv, k) ? iv.v[k] : "late"}</b>${t.name}</div>`).join("")}</div>
        <p>${iv.what}</p><p><em>${iv.profile}</em></p>`;
      return;
    }
    if (state.lane >= 0) {
      const k = state.lane, t = T[k];
      const wins = I.filter((iv) => inTime(iv, k)).sort((a, b) => b.v[k] - a.v[k] || a.lead - b.lead).slice(0, 5).map((iv) => iv.short);
      d.innerHTML = `<h3>${t.name} <span style="font-family:var(--mono);font-size:11px;color:var(--muted)">T${k + 1} · ${t.window}</span></h3>
        <div class="meta">${pct(norm(state.w)[k])} credence · deadline ${t.year > 2045 ? "after 2045" : t.year} · ${pct(laneFrac(k))} reachable</div>
        <p>${t.blurb}</p>
        <p style="font-size:13.5px"><b>Leverage:</b> ${t.leverage}<br><b>Best moves still in time:</b> ${wins.length ? wins.join(", ") : "none; the window has closed"}</p>`;
      return;
    }
    d.innerHTML = `<h3>How to read the map</h3><ol>
      <li><b>Lanes are worlds</b>, ending when AI research is automated. Height = your credence.</li>
      <li><b>Dots are interventions</b>, paying off at start + lead time. Solid = in time, hollow = too late; size = value in that world.</li>
      <li><b>Drag the start line</b> or press ▶ to watch the windows close.</li></ol>`;
  }
  const tip = $("#tip");
  function showTip(e, iv, k) {
    const ok = inTime(iv, k);
    tip.innerHTML = `<b>${iv.name}</b><br>${T[k].name}: value ${iv.v[k]}/3 · ${ok ? `<span class="r">in time</span>` : "too late"}<br>lead ${iv.lead} yr → pays off ${Math.floor(state.S + iv.lead)}`;
    tip.hidden = false;
    moveTip(e);
  }
  function moveTip(e) {
    const r = tip.getBoundingClientRect();
    let x = e.clientX + 14, y = e.clientY + 14;
    if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 14;
    if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 14;
    tip.style.left = x + "px";
    tip.style.top = y + "px";
  }
  const hideTip = () => (tip.hidden = true);

  /* =====================================================================
     HEADER CONTROLS
     ===================================================================== */
  function buildPresets() {
    const host = $("#presets");
    ["default", "even", "short", "median", "long"].forEach((key) => {
      const b = document.createElement("button");
      b.className = "chipbtn";
      b.dataset.preset = key;
      b.textContent = key === "default" ? "Default" : PT.presets[key].label;
      b.addEventListener("click", () => { state.w = PT.presets[key].w.slice(); refresh(); });
      host.appendChild(b);
    });
  }
  function paintPresets() {
    const p = norm(state.w);
    $$("#presets .chipbtn").forEach((b) => {
      const q = norm(PT.presets[b.dataset.preset].w);
      b.setAttribute("aria-pressed", q.every((x, i) => Math.abs(x - p[i]) < 0.005));
    });
  }
  function buildSigns() {
    const sel = $("#signSel");
    PT.signposts.forEach((s, n) => {
      const o = document.createElement("option");
      o.value = n;
      o.textContent = s.sign;
      sel.appendChild(o);
    });
    sel.addEventListener("change", () => {
      const s = PT.signposts[+sel.value];
      if (!s) return;
      const first = sel.options[0];
      if (s.toward.length) {
        const total = state.w.reduce((a, b) => a + b, 0) || 100;
        const add = (total * 0.25) / s.toward.length;
        state.w = state.w.map((x, k) => Math.round(x * 0.75 + (s.toward.includes(k) ? add : 0)));
        first.textContent = `✓ Shifted toward ${s.toward.map((k) => T[k].name).join(", ")}`;
        refresh();
      } else {
        first.textContent = "✓ No timeline shift: re-score tractability";
      }
      sel.value = "";
      clearTimeout(sel._t);
      sel._t = setTimeout(() => (first.textContent = "Apply what you observe…"), 3500);
    });
  }

  let raf = null;
  function stopPlay() {
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    const b = $("#playBtn");
    b.classList.remove("playing");
    b.textContent = state.S > NOW + 0.05 ? "↺ Back to now" : "▶ Wait and watch";
  }
  function buildPlay() {
    const b = $("#playBtn");
    b.addEventListener("click", () => {
      if (raf) return stopPlay();
      if (state.S > NOW + 0.05) { setS(NOW); return stopPlay(); }
      b.classList.add("playing");
      b.textContent = "❚❚ Pause";
      const t0 = performance.now(), from = state.S, dur = 9000;
      const tick = (t) => {
        const f = Math.min(1, (t - t0) / dur);
        state.S = from + (S_MAX - from) * f;
        refresh();
        if (f < 1) raf = requestAnimationFrame(tick);
        else { raf = null; stopPlay(); }
      };
      raf = requestAnimationFrame(tick);
    });
  }
  function buildAbout() {
    const m = $("#about");
    const open = () => { m.hidden = false; $("#aboutClose").focus(); };
    const close = () => { m.hidden = true; $("#aboutBtn").focus(); };
    $("#aboutBtn").addEventListener("click", open);
    $("#aboutClose").addEventListener("click", close);
    m.addEventListener("click", (e) => e.target === m && close());
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!m.hidden) close();
        else if (state.pin || state.lane >= 0) { state.pin = null; state.lane = -1; refresh(); }
      }
    });
  }

  /* ---------------- shareable URL state ---------------- */
  function readHash() {
    const h = new URLSearchParams(location.hash.slice(1));
    const w = (h.get("w") || "").split(",").map(Number);
    if (w.length === 5 && w.every((x) => x >= 0 && x <= 100)) state.w = w;
    const s = parseFloat(h.get("start"));
    if (s >= 2026 && s <= S_MAX) state.S = Math.max(NOW, s);
  }
  let hashT = null;
  function writeHash() {
    clearTimeout(hashT);
    hashT = setTimeout(() => {
      const s = state.S < NOW + 0.05 ? "" : `&start=${state.S.toFixed(1)}`;
      history.replaceState(null, "", `#w=${state.w.join(",")}${s}`);
    }, 250);
  }

  /* ---------------- refresh ---------------- */
  function refresh() {
    render();
    paintLaneHtml();
    paintCost();
    paintChips();
    applyHighlight();
    paintDetail();
    paintPresets();
    if (!raf) {
      const b = $("#playBtn");
      b.textContent = state.S > NOW + 0.05 ? "↺ Back to now" : "▶ Wait and watch";
    }
    writeHash();
  }

  readHash();
  buildLaneHtml();
  buildPresets();
  buildSigns();
  buildPlay();
  buildAbout();
  refresh();
  new ResizeObserver(() => { render(); paintCost(); }).observe(plot);
  if (document.fonts) document.fonts.ready.then(() => refresh());
})();
