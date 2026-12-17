"use strict";
(() => {
  const root = document.documentElement;
  const film = document.getElementById("main-film");
  const frame = document.getElementById("publicite");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  // Chaque visite démarre à une phase différente de la dérive du ciel.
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
    if (event.detail.view > .85 || reduced.matches) prepareFilm();
    revealed = (event.detail.view >= 1.94 && opacity > .05) || reduced.matches;
    if (event.detail.view < 1.3 && !reduced.matches && film.currentTime > 0) {
      film.currentTime = 0;
    }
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
  } else {
    inView = true;
  }
  if (reduced.matches) prepareFilm();
  syncFilm();
  document.addEventListener("visibilitychange", syncFilm);
  reduced.addEventListener("change", syncFilm);

  if ("IntersectionObserver" in window && !reduced.matches) {
    const panels = [...document.querySelectorAll(".comic-panel")].filter(
      panel => panel.getBoundingClientRect().top > window.innerHeight
    );
    const revealPanels = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealPanels.unobserve(entry.target);
      }
    }, { threshold: .12 });
    for (const panel of panels) {
      panel.classList.add("will-reveal");
      revealPanels.observe(panel);
    }
  }

  const dialog = document.getElementById("pilot-dialog");
  document.getElementById("pilot-open").addEventListener("click", () => dialog.showModal());
  document.getElementById("pilot-close").addEventListener("click", () => dialog.close());
  document.getElementById("pilot-save").addEventListener("click", () => {
    const choice = document.querySelector('input[name="pilot-choice"]:checked');
    document.getElementById("pilot-result").textContent = "À inscrire au compte rendu · " + choice.value + ".";
  });
})();

