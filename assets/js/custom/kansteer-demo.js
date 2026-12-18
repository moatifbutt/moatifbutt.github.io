// KANSteer demo: sweep the steering strength and compare a fixed direction
// with the learned trajectory on the same seed.
(function () {
  "use strict";

  const root = document.querySelector('[data-demo="kansteer"]');
  if (!root || !window.SiteDemo) return;
  const { payload, el, img, preload } = window.SiteDemo;

  const data = payload(root);
  const base = root.dataset.base;
  const src = (concept, method, k) => `${base}${concept.id}_${method}_${k}.jpg`;

  let concept = data.concepts[0];
  let timer = null;

  // ---- layout
  const linearImg = img("", "");
  const kanImg = img("", "");
  const stage = el("div", { class: "ks__stage" }, [
    el("figure", { class: "ks__linear" }, [linearImg, el("figcaption", { text: "Linear steering" })]),
    el("figure", { class: "ks__kan" }, [kanImg, el("figcaption", { text: "KANSteer" })]),
  ]);

  const slider = el("input", { class: "ks__slider", type: "range", min: "0", step: "1", value: "0", "aria-label": "Steering strength" });
  const play = el("button", { class: "ks__play", type: "button", "aria-label": "Play", text: "▶" });
  const from = el("span");
  const to = el("span");

  const buttons = data.concepts.map((c) =>
    el("button", { type: "button", "aria-pressed": "false", onclick: () => setConcept(c) }, [
      img(src(c, "kan", c.steps - 1), "", ""),
      el("span", { text: c.label }),
    ]),
  );

  root.append(
    stage,
    el("div", { class: "ks__controls" }, [play, slider]),
    el("div", { class: "ks__ends" }, [from, el("span", { text: "steering strength →" }), to]),
    el("div", { class: "ks__concepts" }, buttons),
  );

  // ---- behavior
  function render() {
    const k = Number(slider.value);
    linearImg.src = src(concept, "linear", k);
    kanImg.src = src(concept, "kan", k);
    linearImg.alt = `${concept.label}, linear steering, strength step ${k}`;
    kanImg.alt = `${concept.label}, KANSteer, strength step ${k}`;
  }

  function setConcept(c) {
    concept = c;
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(data.concepts[i] === c)));
    slider.max = String(c.steps - 1);
    slider.value = "0";
    from.textContent = c.from;
    to.textContent = c.to;
    preload(["linear", "kan"].flatMap((m) => Array.from({ length: c.steps }, (_, k) => src(c, m, k))));
    render();
  }

  function stop() {
    clearInterval(timer);
    timer = null;
    play.textContent = "▶";
    play.setAttribute("aria-label", "Play");
  }

  play.addEventListener("click", () => {
    if (timer) return stop();
    play.textContent = "❚❚";
    play.setAttribute("aria-label", "Pause");
    timer = setInterval(() => {
      slider.value = String((Number(slider.value) + 1) % concept.steps);
      render();
    }, 650);
  });

  slider.addEventListener("input", () => {
    stop();
    render();
  });

  setConcept(concept);
})();
