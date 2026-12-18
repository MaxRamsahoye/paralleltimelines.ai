/* Parallel Timelines v2: threat priorities by time to RSI. No dependencies. */
(function () {
  "use strict";
  const { NOW, threats: TH, interventions: IV, presets } = PT2;
  const END = 2047;
  const W_MIN = 1, W_MAX = 19;
  const NS = "http://www.w3.org/2000/svg";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const COLOR = { loc: "#8b0000", pow: "#b2463b", race: "#d08a7f", theft: "#ebc2b9", bio: "#2b2b28", cyber: "#5e5d57", econ: "#9a988d", grad: "#c9c7ba" };
  const SHORT = { loc: "control", pow: "power", race: "race", theft: "theft", bio: "bio", cyber: "cyber", grad: "disempowerment", econ: "economy" };
  const ORDER = ["loc", "pow", "race", "theft", "bio", "cyber", "econ", "grad"];

  const state = { W: 6, hoverT: null, hoverI: null };

  /* ---------------- model ---------------- */
  function rawThreat(t, W) {
    const reach = t.withRSI ? 1 : Math.max(0, Math.min(1, (W - t.onset) / t.ramp));
    return t.sev * reach * Math.exp(-W / t.prep);
  }
  function shares(W) {
    const raw = TH.map((t) => rawThreat(t, W));
    const s = raw.reduce((a, b) => a + b, 0) || 1;
    const out = {};
    TH.forEach((t, i) => (out[t.id] = raw[i] / s));
    return out;
  }
  const fit = (iv, W) => (iv.lead <= W ? 1 : 0.1);
  function ranked(W) {
    const sh = shares(W);
    const raw = IV.map((iv) => ({ iv, v: Object.entries(iv.a).reduce((a, [t, x]) => a + sh[t] * x, 0) * fit(iv, W) }));
    const max = Math.max(...raw.map((r) => r.v)) || 1;
    raw.forEach((r) => (r.score = Math.round((r.v / max) * 100)));
    return raw.sort((a, b) => b.v - a.v || a.iv.lead - b.iv.lead);
  }
  const robust = new Set(IV.map((iv) => iv.id).filter((id) => {
    for (let W = 2; W <= 15; W++) if (ranked(W).slice(0, 6).every((r) => r.iv.id !== id)) return false;
    return true;
  }));
  const pct = (x) => Math.round(x * 100) + "%";
  const byId = (id) => TH.find((t) => t.id === id);

  /* ---------------- timeline ---------------- */
  const tl = $("#tl"), axis = $("#axis"), rowsEl = $("#rows");
  const frac = (y) => (y - NOW) / (END - NOW);

  function buildAxis() {
    axis.innerHTML = `<span class="now" style="left:0">now</span>`;
    for (let y = 2027; y <= END; y++) {
      const major = y % 5 === 0;
      axis.insertAdjacentHTML("beforeend", `<span class="tk${major ? " major" : ""}" style="left:${frac(y) * 100}%"></span>`);
      if (y % 2 === 0 && y > 2028) axis.insertAdjacentHTML("beforeend", `<span class="tl-y${major ? " major" : ""}" style="left:${frac(y) * 100}%">${y}</span>`);
    }
  }
  function buildRows() {
    IV.forEach((iv) => {
      const r = document.createElement("div");
      r.className = "row";
      r.dataset.id = iv.id;
      const tags = Object.entries(iv.a).filter(([, x]) => x >= 0.5).map(([t]) => SHORT[t]).join(" · ");
      r.innerHTML = `<div class="nm"><span class="rk"></span><span>${iv.name}</span>${robust.has(iv.id) ? '<span class="star" title="Robust: top six in every window from 2 to 15 years">★</span>' : ""}</div>
        <div class="track"><span class="grid"></span><span class="bar in"></span><span class="bar late"></span><span class="tags">${iv.lead} yr · ${tags}</span></div>
        <div class="sc"></div>`;
      r.addEventListener("mouseenter", (e) => { state.hoverI = iv.id; highlight(); showTip(e, iv); });
      r.addEventListener("mousemove", moveTip);
      r.addEventListener("mouseleave", () => { state.hoverI = null; highlight(); hideTip(); });
      rowsEl.appendChild(r);
    });
  }
  function paintTimeline() {
    const W = state.W;
    const rsiYear = NOW + W;
    const L = axis.offsetLeft, TW = axis.offsetWidth;
    const xR = L + frac(rsiYear) * TW;
    $("#rsi").style.left = xR + "px";
    const post = $("#post");
    post.style.left = xR + "px";
    $("#flag").textContent = `◀ RSI ${Math.floor(rsiYear)} ▶`;
    $("#flag").setAttribute("aria-valuenow", W);
    $("#flag").setAttribute("aria-valuetext", `${W} years until RSI, ${Math.floor(rsiYear)}`);

    const list = ranked(W);
    const h = rowsEl.clientHeight / IV.length;
    list.forEach((r, i) => {
      const row = rowsEl.querySelector(`[data-id="${r.iv.id}"]`);
      row.style.top = i * h + "px";
      row.style.height = h + "px";
      row.querySelector(".rk").textContent = i + 1;
      row.querySelector(".sc").textContent = r.score;
      const lead = r.iv.lead;
      const inYrs = Math.min(lead, W), lateYrs = Math.max(0, lead - W);
      const span = END - NOW;
      const bi = row.querySelector(".bar.in"), bl = row.querySelector(".bar.late");
      bi.style.left = "0%";
      bi.style.width = (inYrs / span) * 100 + "%";
      bi.style.opacity = (0.3 + 0.7 * (r.score / 100)).toFixed(2);
      bl.style.left = (inYrs / span) * 100 + "%";
      bl.style.width = (lateYrs / span) * 100 + "%";
      bl.style.display = lateYrs ? "" : "none";
      row.querySelector(".tags").style.left = (lead / span) * 100 + "%";
    });
  }

  /* ---------------- threats ---------------- */
  function buildThreats() {
    const host = $("#threatRows");
    ORDER.forEach((id) => {
      const t = byId(id);
      const r = document.createElement("div");
      r.className = "trow";
      r.dataset.id = id;
      r.innerHTML = `<span class="tn">${t.name}</span><span class="tb"><i style="background:${COLOR[id]}"></i></span><span class="tp"></span>`;
      r.addEventListener("mouseenter", (e) => { state.hoverT = id; highlight(); showThreatTip(e, t); });
      r.addEventListener("mousemove", moveTip);
      r.addEventListener("mouseleave", () => { state.hoverT = null; highlight(); hideTip(); });
      host.appendChild(r);
    });
  }
  function paintThreats() {
    const sh = shares(state.W);
    const max = Math.max(...Object.values(sh));
    $$(".trow").forEach((r) => {
      const v = sh[r.dataset.id];
      r.querySelector("i").style.width = (v / max) * 100 + "%";
      r.querySelector(".tp").textContent = pct(v);
    });
  }

  /* ---------------- shift chart ---------------- */
  const svg = $("#shift");
  function el(tag, a, p) { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function paintShift() {
    const Wd = svg.clientWidth, Hd = svg.clientHeight;
    if (Wd < 20 || Hd < 20) return;
    svg.setAttribute("viewBox", `0 0 ${Wd} ${Hd}`);
    svg.innerHTML = "";
    const m = { l: 28, r: 4, t: 4, b: 16 };
    const X = (w) => m.l + ((w - W_MIN) / (W_MAX - W_MIN)) * (Wd - m.l - m.r);
    const Y = (v) => m.t + (1 - v) * (Hd - m.t - m.b);
    const steps = [];
    for (let w = W_MIN; w <= W_MAX + 1e-9; w += 0.25) steps.push(w);
    const S = steps.map((w) => shares(w));
    const base = steps.map(() => 0);
    const bands = [];
    ORDER.forEach((id) => {
      const lo = base.slice();
      steps.forEach((w, i) => (base[i] += S[i][id]));
      let d = "";
      steps.forEach((w, i) => (d += (i ? "L" : "M") + X(w).toFixed(1) + " " + Y(base[i]).toFixed(1)));
      for (let i = steps.length - 1; i >= 0; i--) d += "L" + X(steps[i]).toFixed(1) + " " + Y(lo[i]).toFixed(1);
      const dim = (state.hoverT && state.hoverT !== id) || (state.hoverI && !(IV.find((x) => x.id === state.hoverI).a[id] > 0));
      el("path", { d: d + "Z", fill: COLOR[id], opacity: dim ? 0.18 : 0.92, stroke: "#fffff8", "stroke-width": 0.6 }, svg);
      bands.push({ id, lo: lo.slice(), hi: base.slice(), dim });
    });
    // labels: thickest point of each band that fits inside the chart and doesn't collide
    const placed = [];
    bands.forEach(({ id, lo, hi, dim }) => {
      const name = byId(id).name, tw = name.length * 5.9 + 8;
      const cand = steps.map((w, i) => ({ i, th: Y(lo[i]) - Y(hi[i]) })).sort((a, b) => b.th - a.th);
      for (const c of cand) {
        if (c.th < 13) break;
        const x = X(steps[c.i]);
        if (x - tw / 2 < m.l + 2 || x + tw / 2 > Wd - m.r - 2) continue;
        const y = (Y(lo[c.i]) + Y(hi[c.i])) / 2;
        const box = { x0: x - tw / 2, x1: x + tw / 2, y0: y - 7, y1: y + 7 };
        if (placed.some((p) => !(box.x1 < p.x0 || box.x0 > p.x1 || box.y1 < p.y0 || box.y0 > p.y1))) continue;
        placed.push(box);
        const t = el("text", { x, y: y + 3.5, "text-anchor": "middle", class: "t-lab", fill: ["loc", "pow", "bio", "cyber"].includes(id) ? "#fff" : "#000", opacity: dim ? 0.3 : 1 }, svg);
        t.textContent = name;
        break;
      }
    });
    [0, 0.5, 1].forEach((v) => { const t = el("text", { x: m.l - 4, y: Y(v) + 3, "text-anchor": "end", class: "t-small" }, svg); t.textContent = pct(v); });
    [1, 5, 10, 15, 19].forEach((w) => { const t = el("text", { x: X(w), y: Hd - 3, "text-anchor": w === 1 ? "start" : w === 19 ? "end" : "middle", class: "t-small" }, svg); t.textContent = w + (w === 19 ? " yrs to RSI" : ""); });
    const xs = X(state.W);
    el("line", { x1: xs, x2: xs, y1: m.t - 2, y2: Hd - m.b + 2, stroke: "#000", "stroke-width": 1.5 }, svg);
    el("circle", { cx: xs, cy: m.t - 2, r: 3.5, fill: "#000" }, svg);
    svg._X = X;
    svg._m = m;
  }
  function wireShift() {
    const set = (e) => {
      const r = svg.getBoundingClientRect();
      const { l, r: rr } = svg._m;
      const w = W_MIN + ((e.clientX - r.left - l) / (r.width - l - rr)) * (W_MAX - W_MIN);
      setW(w);
    };
    svg.addEventListener("pointerdown", (e) => {
      set(e);
      const mv = (ev) => set(ev);
      const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); };
      window.addEventListener("pointermove", mv);
      window.addEventListener("pointerup", up);
    });
  }

  /* ---------------- insight ---------------- */
  function paintInsight() {
    const W = state.W, sh = shares(W);
    const top = Object.entries(sh).sort((a, b) => b[1] - a[1]);
    const pre = TH.filter((t) => !t.withRSI).reduce((a, t) => a + sh[t.id], 0);
    const late = IV.filter((iv) => iv.lead > W);
    const yrs = W === 1 ? "1 year" : `${W} years`;
    let s = `With <b>${yrs}</b> until RSI, <b>${byId(top[0][0]).name}</b> (${pct(top[0][1])}) and <b>${byId(top[1][0]).name}</b> (${pct(top[1][1])}) lead. `;
    s += `Threats that bite before RSI hold <b>${pct(pre)}</b> of priority. `;
    s += late.length
      ? `${IV.length - late.length} of ${IV.length} interventions can mature in time; <b>${late.map((x) => x.name).join(", ")}</b> would land after RSI.`
      : `All ${IV.length} interventions can mature in time, so long-lead work is worth starting now.`;
    $("#insight").innerHTML = s;
  }

  /* ---------------- highlight & tooltips ---------------- */
  function highlight() {
    const hi = state.hoverI && IV.find((x) => x.id === state.hoverI);
    $$(".row").forEach((r) => {
      const iv = IV.find((x) => x.id === r.dataset.id);
      r.classList.toggle("dim", !!state.hoverT && !(iv.a[state.hoverT] > 0));
      r.classList.toggle("hl", !!state.hoverT && iv.a[state.hoverT] >= 0.5);
    });
    $$(".trow").forEach((r) => r.classList.toggle("dim", !!hi && !(hi.a[r.dataset.id] > 0)));
    paintShift();
  }
  const tip = $("#tip");
  function showTip(e, iv) {
    const addr = Object.entries(iv.a).sort((a, b) => b[1] - a[1]).map(([t, x]) => `${byId(t).name}${x < 0.5 ? " (partly)" : ""}`).join(", ");
    const late = iv.lead > state.W;
    tip.innerHTML = `<b>${iv.name}</b><br>${iv.what}<div class="m">LEAD ${iv.lead} YR · ${late ? "LANDS AFTER RSI" : "IN TIME"} · ADDRESSES: ${addr.toUpperCase()}${robust.has(iv.id) ? " · ★ ROBUST" : ""}</div>`;
    tip.hidden = false;
    moveTip(e);
  }
  function showThreatTip(e, t) {
    tip.innerHTML = `<b>${t.long}</b><br>${t.why}<div class="m">${t.withRSI ? "ARRIVES WITH RSI" : `BITES BEFORE RSI · ACUTE FROM ~${Math.round(NOW + t.onset)}`} · SEVERITY ${t.sev}/5 · PREP ~${t.prep} YRS</div>`;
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

  /* ---------------- controls ---------------- */
  function setW(w) {
    const W = Math.max(W_MIN, Math.min(W_MAX, Math.round(w)));
    if (W === state.W) return;
    state.W = W;
    refresh();
  }
  function wireFlag() {
    const flag = $("#flag");
    const start = (e) => {
      e.preventDefault();
      tl.classList.add("dragging");
      const move = (ev) => {
        const r = axis.getBoundingClientRect();
        setW(((ev.clientX - r.left) / r.width) * (END - NOW));
      };
      move(e);
      const up = () => { tl.classList.remove("dragging"); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    };
    flag.addEventListener("pointerdown", start);
    axis.addEventListener("pointerdown", start);
    axis.style.cursor = "ew-resize";
    flag.addEventListener("keydown", (e) => {
      if (["ArrowRight", "ArrowUp"].includes(e.key)) { e.preventDefault(); setW(state.W + 1); }
      if (["ArrowLeft", "ArrowDown"].includes(e.key)) { e.preventDefault(); setW(state.W - 1); }
      if (e.key === "Home") { e.preventDefault(); setW(W_MIN); }
      if (e.key === "End") { e.preventDefault(); setW(W_MAX); }
    });
  }
  function buildPresets() {
    const host = $("#presets");
    presets.forEach((p) => {
      const b = document.createElement("button");
      b.textContent = p.label;
      b.dataset.w = p.w;
      b.addEventListener("click", () => setW(p.w));
      host.appendChild(b);
    });
  }
  function wireMethod() {
    const m = $("#method");
    const close = () => { m.hidden = true; $("#methodBtn").focus(); };
    $("#methodBtn").addEventListener("click", () => { m.hidden = false; $("#methodClose").focus(); });
    $("#methodClose").addEventListener("click", close);
    m.addEventListener("click", (e) => e.target === m && close());
    document.addEventListener("keydown", (e) => e.key === "Escape" && !m.hidden && close());
  }

  function refresh() {
    const W = state.W;
    $("#winNum").textContent = W;
    $("#winUnit").textContent = W === 1 ? "year" : "years";
    $("#winYear").textContent = Math.floor(NOW + W);
    $$("#presets button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.w === W));
    paintTimeline();
    paintThreats();
    paintShift();
    paintInsight();
    history.replaceState(null, "", "#w=" + W);
  }

  const hw = parseInt(new URLSearchParams(location.hash.slice(1)).get("w"), 10);
  if (hw >= W_MIN && hw <= W_MAX) state.W = hw;
  buildAxis();
  buildRows();
  buildThreats();
  buildPresets();
  wireFlag();
  wireShift();
  wireMethod();
  refresh();
  new ResizeObserver(() => { paintTimeline(); paintShift(); }).observe(tl);
  if (document.fonts) document.fonts.ready.then(refresh);
})();
