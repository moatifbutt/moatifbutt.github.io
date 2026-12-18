// KANSteer project page (_projects/0_kansteer.html).
(function () {
  "use strict";

  const base = document.currentScript.dataset.base;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fill = (input) => input.style.setProperty("--fill", `${(100 * (input.value - input.min)) / (input.max - input.min)}%`);
  const press = (buttons, on) => buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === on)));

  // Plays a range input back and forth until the visitor takes over.
  function autoplay(root, input, period, draw) {
    let touched = still;
    let visible = false;
    let phase = 0;
    let last = 0;
    const stop = () => (touched = true);
    ["pointerdown", "keydown"].forEach((e) => input.addEventListener(e, stop));
    input.addEventListener("input", () => {
      stop();
      draw();
    });
    new IntersectionObserver((entries) => (visible = entries[0].isIntersecting), { threshold: 0.25 }).observe(root);
    requestAnimationFrame(function tick(now) {
      if (touched) return;
      if (visible) {
        phase = (phase + Math.min(now - last, 100) / period) % 2;
        const t = phase < 1 ? phase : 2 - phase;
        // Rest a little at both ends.
        input.value = Number(input.min) + Math.min(1, Math.max(0, t * 1.3 - 0.15)) * (input.max - input.min);
        draw();
      }
      last = now;
      requestAnimationFrame(tick);
    });
    draw();
  }

  // ---- wall: every strip holds 16 frames, one slider moves all of them
  const FRAMES = 16;
  const wall = $("#wall");
  const tiles = $$(".tile", wall);
  const wallInput = $("input", wall);
  autoplay(wall, wallInput, 4500, () => {
    fill(wallInput);
    const k = Math.round(wallInput.value * (FRAMES - 1));
    tiles.forEach((t) => (t.style.backgroundPosition = `${(100 * k) / (FRAMES - 1)}% 0`));
  });

  // ---- line and curve; points are the cluster centers in the PCA plots (720 px images)
  const CONCEPTS = {
    age: { steps: 5, from: "preteen", to: "elderly", points: [[201, 265], [206, 339], [269, 372], [441, 460], [573, 258]] },
    hair: { steps: 8, from: "straight", to: "coily", points: [[213, 265], [293, 435], [355, 447], [562, 439], [598, 268]] },
  };
  const idea = $("#idea");
  const ideaInput = $("input", idea);
  const line = $(".p-line", idea);
  const curve = $(".p-curve", idea);
  let concept = "age";

  // Smooth path through the points (Catmull-Rom as cubic Beziers).
  function smooth(p) {
    const at = (i) => p[Math.min(p.length - 1, Math.max(0, i))];
    let d = `M${p[0]}`;
    for (let i = 0; i < p.length - 1; i++) {
      const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      d += `C${b[0] + (c[0] - a[0]) / 6} ${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6} ${c[1] - (e[1] - b[1]) / 6} ${c}`;
    }
    return d;
  }

  function drawIdea() {
    fill(ideaInput);
    const t = ideaInput.value / ideaInput.max;
    [[line, ".d-line"], [curve, ".d-curve"]].forEach(([path, dot]) => {
      const p = path.getPointAtLength(t * path.getTotalLength());
      $(dot, idea).setAttribute("cx", p.x);
      $(dot, idea).setAttribute("cy", p.y);
    });
    $$("[data-method]", idea).forEach((im) => {
      const src = `${base}${concept}_${im.dataset.method}_${Math.round(ideaInput.value)}.jpg`;
      if (im.getAttribute("src") !== src) im.src = src;
    });
  }

  function setConcept(name) {
    concept = name;
    const c = CONCEPTS[name];
    line.setAttribute("d", `M${c.points[0]}L${c.points[c.points.length - 1]}`);
    curve.setAttribute("d", smooth(c.points));
    $(".plot img", idea).src = `${base}pca_${name}.png`;
    $('[data-end="from"]', idea).textContent = c.from;
    $('[data-end="to"]', idea).textContent = c.to;
    const t = ideaInput.value / ideaInput.max;
    ideaInput.step = "any";
    ideaInput.max = c.steps - 1;
    ideaInput.value = t * (c.steps - 1);
    for (const m of ["linear", "kan"]) for (let k = 0; k < c.steps; k++) new Image().src = `${base}${name}_${m}_${k}.jpg`;
    drawIdea();
  }
  const ideaTabs = $$("[data-concept]", idea);
  ideaTabs.forEach((b) =>
    b.addEventListener("click", () => {
      press(ideaTabs, b);
      setConcept(b.dataset.concept);
    }),
  );
  setConcept("age");
  autoplay(idea, ideaInput, 6000, drawIdea);

  // ---- rows of results
  const stripTabs = $$("[data-strip]");
  stripTabs.forEach((b) =>
    b.addEventListener("click", () => {
      press(stripTabs, b);
      $$("#strips [data-src]").forEach((im) => (im.src = `${base}${b.dataset.strip}_${im.dataset.src}.jpg`));
    }),
  );

  // ---- results (Table 1 of the paper): dir-CLIP, CLIP-I, CLIP-T2I, LPIPS, FID, FVU
  const METRICS = ["dir-CLIP ↑", "CLIP-I ↑", "CLIP-T2I ↑", "LPIPS ↓", "FID ↓", "FVU ↓"];
  const RESULTS = {
    "FLUX.1": {
      CAA: ["0.036", "0.824", "0.532", "0.172", "39.78", "0.781"],
      "Concept Sliders": ["0.054", "0.833", "0.519", "0.169", "56.34", "0.730"],
      LinEAS: ["0.088", "0.829", "0.527", "0.320", "28.66", "0.694"],
      Linear: ["0.102", "0.833", "0.524", "0.457", "51.86", "0.647"],
      "Centroid spline": ["0.107", "0.849", "0.539", "0.389", "44.83", "0.841"],
      MLP: ["0.109", "0.837", "0.545", "0.413", "39.51", "0.583"],
      "Polynomial curve": ["0.123", "0.852", "0.546", "0.392", "34.14", "0.572"],
      KANSteer: ["0.137", "0.853", "0.561", "0.397", "27.15", "0.491"],
    },
    SANA: {
      CASteer: ["0.100", "0.817", "0.516", "0.368", "31.24", "0.751"],
      Linear: ["0.091", "0.849", "0.539", "0.313", "32.82", "0.745"],
      "Centroid spline": ["0.099", "0.876", "0.560", "0.366", "35.38", "0.859"],
      MLP: ["0.103", "0.857", "0.561", "0.440", "31.06", "0.593"],
      "Polynomial curve": ["0.114", "0.890", "0.577", "0.355", "32.13", "0.536"],
      KANSteer: ["0.115", "0.898", "0.575", "0.357", "29.10", "0.513"],
    },
  };
  const AXES = {
    "FLUX.1": { x: [0.02, 0.16], y: [25, 60], xt: [0.04, 0.08, 0.12, 0.16], yt: [30, 40, 50, 60], left: [] },
    SANA: { x: [0.085, 0.125], y: [28, 36], xt: [0.09, 0.1, 0.11, 0.12], yt: [28, 30, 32, 34, 36], left: ["CASteer"] },
  };
  const W = 500, H = 400, L = 40, R = 490, T = 44, B = 344;

  for (const [model, rows] of Object.entries(RESULTS)) {
    const a = AXES[model];
    const px = (v) => L + ((v - a.x[0]) / (a.x[1] - a.x[0])) * (R - L);
    const py = (v) => T + ((v - a.y[0]) / (a.y[1] - a.y[0])) * (B - T); // low FID on top
    let s = `<text x="0" y="16" style="font-size:20px;font-weight:700;fill:var(--ink)">${model}</text>`;
    a.yt.forEach((v) => (s += `<line class="grid" x1="${L}" x2="${R}" y1="${py(v)}" y2="${py(v)}"/><text x="${L - 10}" y="${py(v) + 5}" text-anchor="end">${v}</text>`));
    a.xt.forEach((v) => (s += `<text x="${px(v)}" y="${B + 24}" text-anchor="middle">${v.toFixed(2)}</text>`));
    s += `<text x="${(L + R) / 2}" y="${H - 8}" text-anchor="middle">Alignment with the target (directional CLIP) →</text>`;
    s += `<text x="${R}" y="16" text-anchor="end">↑ Fidelity (FID, lower is better)</text>`;
    for (const [name, v] of Object.entries(rows)) {
      const cls = name === "KANSteer" ? "kan" : name === "Linear" ? "linear" : "";
      const r = cls === "kan" ? 11 : 7;
      const x = px(+v[0]), y = py(+v[4]), left = a.left.includes(name);
      s += `<circle class="pt ${cls}" cx="${x}" cy="${y}" r="${r}"/><text class="name ${cls === "kan" ? "ours" : ""}" x="${cls === "kan" ? x : x + (left ? -r - 6 : r + 6)}" y="${cls === "kan" ? y - 18 : y + 5}" text-anchor="${cls === "kan" ? "middle" : left ? "end" : "start"}">${name}</text><circle class="hit" tabindex="0" role="img" aria-label="${name}: directional CLIP ${v[0]}, FID ${v[4]}" data-name="${name}" cx="${x}" cy="${y}" r="18"/>`;
    }
    const card = document.createElement("div");
    card.className = "chart";
    card.innerHTML = `<svg viewBox="0 0 ${W} ${H}">${s}</svg><div class="tip" hidden></div>`;
    const tip = $(".tip", card);
    $$(".hit", card).forEach((h) => {
      const show = () => {
        const v = rows[h.dataset.name];
        tip.innerHTML = `<b>${h.dataset.name}</b><br>directional CLIP ${v[0]}<br>FID ${v[4]}`;
        tip.hidden = false;
        const c = card.getBoundingClientRect(), p = h.getBoundingClientRect();
        tip.style.left = `${Math.min(c.width - 90, Math.max(90, p.x + p.width / 2 - c.x))}px`;
        tip.style.top = `${p.y + p.height / 2 - c.y}px`;
      };
      const hide = () => (tip.hidden = true);
      h.addEventListener("pointerenter", show);
      h.addEventListener("focus", show);
      h.addEventListener("pointerleave", hide);
      h.addEventListener("blur", hide);
    });
    $("#charts").append(card);
  }

  let html = `<thead><tr><th>Method</th>${METRICS.map((m) => `<th>${m}</th>`).join("")}</tr></thead>`;
  for (const [model, rows] of Object.entries(RESULTS)) {
    const best = METRICS.map((m, i) => Math[m.endsWith("↑") ? "max" : "min"](...Object.values(rows).map((v) => +v[i])));
    html += `<tbody><tr><th colspan="7">${model}</th></tr>`;
    for (const [name, v] of Object.entries(rows))
      html += `<tr class="${name === "KANSteer" ? "ours" : ""}"><td>${name}</td>${v.map((x, i) => `<td>${+x === best[i] ? `<b>${x}</b>` : x}</td>`).join("")}</tr>`;
    html += "</tbody>";
  }
  $("#table").innerHTML = html;

  // ---- bibtex
  $("#copy").addEventListener("click", async (e) => {
    await navigator.clipboard.writeText($(".bib pre").textContent);
    e.target.textContent = "Copied";
    setTimeout(() => (e.target.textContent = "Copy"), 1500);
  });
})();
