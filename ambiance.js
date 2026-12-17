"use strict";
(() => {
  const sound = document.getElementById("sound-toggle");
  const fullscreen = document.getElementById("fullscreen-toggle");
  const audio = document.getElementById("theme-audio");
  const status = document.getElementById("immersion-status");
  let statusTimer, fadeFrame, wanted = true, playRequest = 0;
  try { wanted = localStorage.getItem("zetoiles-music") !== "off"; } catch (_) {}

  function notice(message) {
    status.textContent = message;
    status.hidden = false;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { status.hidden = true; }, 4500);
  }
  function updateSound() {
    const playing = !audio.paused && !audio.ended;
    sound.setAttribute("aria-pressed", String(playing));
    sound.title = playing ? "Couper la musique" : "Activer la musique";
  }
  function fadeIn() {
    cancelAnimationFrame(fadeFrame);
    const start = performance.now();
    function tick(now) {
      if (audio.paused || !wanted) return;
      audio.volume = .48 * Math.min(1, (now - start) / 1800);
      if (now - start < 1800) fadeFrame = requestAnimationFrame(tick);
    }
    fadeFrame = requestAnimationFrame(tick);
  }
  function playTheme() {
    if (!wanted || document.hidden) return;
    const request = ++playRequest;
    audio.volume = .48;
    const promise = audio.play();
    if (promise) promise.then(() => {
      if (request !== playRequest || !wanted) { audio.pause(); return; }
      fadeIn();
      updateSound();
    }).catch(() => { if (request === playRequest) updateSound(); });
  }
  function stopTheme() {
    ++playRequest;
    cancelAnimationFrame(fadeFrame);
    audio.pause();
    updateSound();
  }
  sound.addEventListener("click", () => {
    wanted = audio.paused;
    try { localStorage.setItem("zetoiles-music", wanted ? "on" : "off"); } catch (_) {}
    if (wanted) playTheme(); else stopTheme();
  });
  audio.addEventListener("play", updateSound);
  audio.addEventListener("pause", updateSound);
  audio.addEventListener("error", () => { updateSound(); sound.title = "Musique indisponible"; });
  // Les navigateurs peuvent bloquer le son initial. Le premier clic ou
  // appui sur une touche permet alors de lancer la musique.
  function unlock(event) {
    if (event.target instanceof Element && event.target.closest("#sound-toggle")) return;
    if (wanted && audio.paused && !document.hidden) playTheme();
  }
  document.addEventListener("click", unlock, true);
  document.addEventListener("keydown", unlock, true);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopTheme();
    else if (wanted) playTheme();
  });
  if (wanted) playTheme();

  const currentFullscreen = () => document.fullscreenElement || document.webkitFullscreenElement;
  function syncFullscreen() {
    const active = Boolean(currentFullscreen());
    fullscreen.dataset.fullscreen = String(active);
    const label = active ? "Quitter le plein écran" : "Immersion complète";
    fullscreen.setAttribute("aria-label", label);
    fullscreen.title = label;
    fullscreen.querySelector(".fullscreen-label").textContent = label;
  }
  fullscreen.addEventListener("click", async () => {
    try {
      if (currentFullscreen()) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) await exit.call(document);
      } else {
        const root = document.documentElement;
        const enter = root.requestFullscreen || root.webkitRequestFullscreen;
        if (!enter) { notice("Le plein écran n’est pas disponible sur ce navigateur."); return; }
        await enter.call(root);
      }
      syncFullscreen();
    } catch (_) {
      notice("Le navigateur n’a pas autorisé le plein écran.");
      syncFullscreen();
    }
  });
  document.addEventListener("fullscreenchange", syncFullscreen);
  document.addEventListener("webkitfullscreenchange", syncFullscreen);
  syncFullscreen();
})();
