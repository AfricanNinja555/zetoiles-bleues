"use strict";
(() => {
  const film = document.getElementById("main-film");
  const frame = document.getElementById("publicite");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  root.style.setProperty("--galaxy-duration", (13 + Math.random() * 7).toFixed(1) + "s");
  root.style.setProperty("--galaxy-delay", (-Math.random() * 20).toFixed(1) + "s");
  let revealed = reduced.matches, opacity = reduced.matches ? 1 : 0, inView = false, eligible = false;
  function prepareFilm() {
    if (film.hasAttribute("src")) return;
    film.preload = "auto";
    film.src = film.dataset.src;
    film.load();
  }
  function syncFilm() {
    const next = revealed && inView && !document.hidden;
    frame.hidden = !reduced.matches && opacity <= 0.001;
    frame.inert = opacity < .94 && !reduced.matches;
    if (next === eligible) return;
    eligible = next;
    if (next && !reduced.matches) {
      if (film.ended) film.currentTime = 0;
      film.play().catch(() => {});
    } else if (!next) film.pause();
  }
  document.addEventListener("zetoiles-sequence", event => {
    opacity = event.detail.film;
    if (event.detail.view > 1.65 || reduced.matches) prepareFilm();
    revealed = (event.detail.view >= 2.28 && opacity >= .98) || reduced.matches;
    if (event.detail.view < 1.95 && !reduced.matches && film.currentTime > 0) film.currentTime = 0;
    syncFilm();
  });
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        inView = entry.isIntersecting && entry.intersectionRatio >= .12;
        syncFilm();
      }
    }, { threshold: [0, .12, .5, 1] });
    observer.observe(frame);
  } else inView = true;
  if (reduced.matches) prepareFilm();
  syncFilm();
  document.addEventListener("visibilitychange", syncFilm);

  // L’opacité de chaque scène atteint zéro avant celle de la suivante.
  const scenes = [...document.querySelectorAll(".comic-scene")];
  const main = document.querySelector("main");
  let pending = false;
  function updateScenes() {
    pending = false;
    const h = Math.max(1, root.classList.contains("presentation-mode") ? main.clientHeight : window.innerHeight);
    for (const scene of scenes) {
      const r = scene.getBoundingClientRect();
      const distance = Math.abs(r.top + r.height / 2 - h / 2) / h;
      const t = Math.max(0, Math.min(1, (distance - .28) / .22));
      const alpha = reduced.matches || r.height > h * 1.12 ? 1 : 1 - t * t * (3 - 2 * t);
      scene.style.setProperty("--scene-opacity", String(alpha));
    }
  }
  function scheduleScenes() {
    if (!pending) { pending = true; requestAnimationFrame(updateScenes); }
  }
  window.addEventListener("scroll", scheduleScenes, { passive: true });
  main.addEventListener("scroll", scheduleScenes, { passive: true });
  window.addEventListener("resize", scheduleScenes);
  window.addEventListener("pageshow", scheduleScenes);
  reduced.addEventListener("change", () => { syncFilm(); scheduleScenes(); });
  if (document.fonts) document.fonts.ready.then(scheduleScenes);
  updateScenes();

  const dialog = document.getElementById("pilot-dialog");
  document.getElementById("pilot-open").addEventListener("click", () => dialog.showModal());
  document.getElementById("pilot-close").addEventListener("click", () => dialog.close());
  document.getElementById("pilot-save").addEventListener("click", () => {
    const choice = document.querySelector('input[name="pilot-choice"]:checked');
    document.getElementById("pilot-result").textContent = "À inscrire au compte rendu · " + choice.value + ".";
  });
})();

