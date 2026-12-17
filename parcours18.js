"use strict";
(() => {
  const root = document.documentElement;
  const main = document.querySelector("main");
  const film = document.getElementById("main-film");
  const frame = document.getElementById("publicite");
  const skip = document.getElementById("film-skip");
  const sound = document.getElementById("film-sound");
  const status = document.getElementById("film-status");
  const theme = document.getElementById("theme-audio");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  root.style.setProperty("--galaxy-duration", (13 + Math.random() * 7).toFixed(1) + "s");
  root.style.setProperty("--galaxy-delay", (-Math.random() * 20).toFixed(1) + "s");
  let complete = location.hash === "#histoire" || location.hash.startsWith("#page-");
  let opacity = reduced.matches ? 1 : 0;
  let view = 0, eligible = false, restoreTheme = false;
  function prepareFilm() {
    if (film.hasAttribute("src")) return;
    film.preload = "auto";
    film.src = film.dataset.src;
    film.load();
  }
  function restoreMusic() {
    if (restoreTheme) {
      restoreTheme = false;
      if (!document.hidden) theme.play().catch(() => {});
    }
  }
  function duckMusic() {
    if (!theme.paused) { restoreTheme = true; theme.pause(); }
  }
  function syncSound() {
    const on = !film.muted && film.volume > 0;
    sound.textContent = on ? "Couper le son" : "Activer le son";
    sound.setAttribute("aria-pressed", String(on));
    if (on && !film.paused) duckMusic(); else restoreMusic();
  }
  function syncFilm() {
    frame.hidden = !reduced.matches && opacity <= .001;
    frame.inert = !reduced.matches && opacity < .94;
    const next = (reduced.matches || (view >= 3.32 && opacity >= .98)) && !document.hidden;
    if (next === eligible) return;
    eligible = next;
    if (next && !complete && !reduced.matches) {
      prepareFilm();
      film.play().catch(() => { status.textContent = "Utilisez les commandes du film pour démarrer la lecture."; });
    } else if (!next) film.pause();
  }
  function holdAtFilm() {
    if (complete || reduced.matches || view <= 4.38) return;
    const height = Math.max(1, document.getElementById("map-layer").clientHeight);
    const top = 4.34 * height;
    if (root.classList.contains("presentation-mode")) main.scrollTo({top, behavior:"instant"});
    else window.scrollTo({top, behavior:"instant"});
    status.textContent = "Le film est en cours. Vous pouvez aussi le passer.";
  }
  document.addEventListener("zetoiles-sequence", event => {
    opacity = event.detail.film;
    view = event.detail.view;
    if (view > 1.8 || reduced.matches) prepareFilm();
    syncFilm();
    holdAtFilm();
  });
  film.addEventListener("play", syncSound);
  film.addEventListener("pause", restoreMusic);
  film.addEventListener("volumechange", syncSound);
  film.addEventListener("ended", () => {
    complete = true;
    skip.textContent = "Continuer ↓";
    status.textContent = "Film terminé. Faites défiler pour découvrir les planches.";
    restoreMusic();
  });
  film.addEventListener("error", () => {
    complete = true;
    skip.textContent = "Continuer ↓";
    status.textContent = "Le film est indisponible. Vous pouvez poursuivre la présentation.";
    restoreMusic();
  });
  sound.addEventListener("click", () => {
    prepareFilm();
    film.muted = !film.muted;
    if (!film.muted && film.paused && !film.ended) film.play().catch(() => {});
    syncSound();
  });
  skip.addEventListener("click", () => {
    complete = true;
    film.pause();
    document.getElementById("histoire").scrollIntoView({behavior:reduced.matches ? "instant" : "smooth"});
  });
  document.querySelectorAll('a[href="#histoire"]').forEach(link => link.addEventListener("click", () => {
    complete = true;
    film.pause();
  }));
  document.querySelectorAll("[data-replay-film]").forEach(link => link.addEventListener("click", event => {
    event.preventDefault();
    complete = false;
    skip.textContent = "Passer la vidéo →";
    prepareFilm();
    if (film.readyState > 0) film.currentTime = 0;
    document.getElementById("film-repere").scrollIntoView({behavior:"instant"});
  }));
  document.addEventListener("visibilitychange", syncFilm);
  reduced.addEventListener("change", () => {
    if (reduced.matches) { prepareFilm(); film.pause(); }
    syncFilm();
  });
  if (reduced.matches) prepareFilm();
  syncFilm();
  syncSound();

  const dialog = document.getElementById("pilot-dialog");
  document.getElementById("pilot-open").addEventListener("click", () => dialog.showModal());
  document.getElementById("pilot-close").addEventListener("click", () => dialog.close());
  document.getElementById("pilot-save").addEventListener("click", () => {
    const choice = document.querySelector('input[name="pilot-choice"]:checked');
    document.getElementById("pilot-result").textContent = "À inscrire au compte rendu · " + choice.value + ".";
  });
  document.querySelectorAll("[data-world]").forEach(button => button.addEventListener("click", () => {
    const index = worlds.findIndex(world => world.id === button.dataset.world);
    if (index >= 0 && typeof openWorld === "function") openWorld(index, button);
  }));

  const rentals = document.getElementById("rental-range");
  const basket = document.getElementById("basket-range");
  const buttons = [...document.querySelectorAll("[data-rentals]")];
  const format = new Intl.NumberFormat("fr-FR");
  const animations = new Map(), values = new Map();
  function countTo(id, target, suffix = "") {
    const element = document.getElementById(id);
    if (animations.has(id)) cancelAnimationFrame(animations.get(id));
    const from = values.has(id) ? values.get(id) : target;
    const render = value => {
      values.set(id, value);
      element.textContent = format.format(Math.round(value)) + suffix;
    };
    if (reduced.matches || from === target) { render(target); return; }
    const start = performance.now();
    function step(now) {
      const t = Math.min(1, (now - start) / 420);
      render(from + (target - from) * (1 - Math.pow(1-t, 3)));
      if (t < 1) animations.set(id, requestAnimationFrame(step));
      else animations.delete(id);
    }
    animations.set(id, requestAnimationFrame(step));
  }
  function updateModel() {
    const perMonth = Number(rentals.value), rate = Number(basket.value);
    const total = 5 * 4 * perMonth, sales = total / 10;
    const commission = total * 5 + sales * 5.8;
    const contribution = total * 10 + sales * 7.2 - 18500;
    document.getElementById("rental-value").textContent = format.format(perMonth);
    document.getElementById("basket-rate").textContent = rate + " %";
    countTo("sim-rentals", total);
    countTo("sim-partner", commission, " €");
    countTo("sim-margin", contribution, " €");
    countTo("basket-total", total * 2 * rate / 100 * 18, " €");
    buttons.forEach(button => button.setAttribute("aria-pressed", String(Number(button.dataset.rentals) === perMonth)));
  }
  rentals.addEventListener("input", updateModel);
  basket.addEventListener("input", updateModel);
  buttons.forEach(button => button.addEventListener("click", () => {
    rentals.value = button.dataset.rentals;
    updateModel();
  }));
  updateModel();
  const chart = document.querySelector(".chart-area");
  if (chart && "IntersectionObserver" in window && !reduced.matches) {
    chart.classList.add("chart-await");
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        chart.classList.remove("chart-await");
        observer.disconnect();
      }
    }, {threshold:.12});
    observer.observe(chart);
  }
  if ("IntersectionObserver" in window && !reduced.matches) {
    const chapters = [...document.querySelectorAll(".pitch-chapter")];
    const reveal = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("chapter-visible");
          reveal.unobserve(entry.target);
        }
      });
    }, {threshold:.05});
    chapters.forEach(chapter => { chapter.classList.add("chapter-await"); reveal.observe(chapter); });
  }
})();
