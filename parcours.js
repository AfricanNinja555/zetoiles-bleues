"use strict";
(() => {
  const root = document.documentElement;
  const film = document.getElementById("main-film");
  const frame = document.getElementById("publicite");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  // Chaque visite démarre à une phase différente de la dérive du ciel.
  root.style.setProperty("--galaxy-duration", (30 + Math.random() * 18).toFixed(1) + "s");
  root.style.setProperty("--galaxy-delay", (-Math.random() * 28).toFixed(1) + "s");
  let revealed = reduced.matches, inView = false, eligible = false;
  function syncFilm() {
    const next = revealed && inView && !document.hidden;
    frame.inert = !revealed && !reduced.matches;
    if (next === eligible) return;
    eligible = next;
    if (next && !reduced.matches) {
      if (film.ended) film.currentTime = 0;
      film.play().catch(() => {});
    } else if (!next) film.pause();
  }
  document.addEventListener("zetoiles-sequence", event => {
    revealed = event.detail.film >= .94 || reduced.matches;
    if (event.detail.view < 1.3 && !reduced.matches && film.currentTime > 0) {
      film.currentTime = 0;
    }
    syncFilm();
  });
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        inView = entry.isIntersecting && entry.intersectionRatio >= .84;
        syncFilm();
      }
    }, { threshold: [0, .5, .84, 1] });
    observer.observe(frame);
  } else {
    inView = true;
  }
  syncFilm();
  document.addEventListener("visibilitychange", syncFilm);
  reduced.addEventListener("change", syncFilm);

  const dialog = document.getElementById("pilot-dialog");
  document.getElementById("pilot-open").addEventListener("click", () => dialog.showModal());
  document.getElementById("pilot-close").addEventListener("click", () => dialog.close());
  document.getElementById("pilot-save").addEventListener("click", () => {
    const choice = document.querySelector('input[name="pilot-choice"]:checked');
    document.getElementById("pilot-result").textContent = "À inscrire au compte rendu · " + choice.value + ".";
  });
})();
