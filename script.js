(() => {
  "use strict";

  const SLIDES = [
    { src: "assets/background-aero.webp", label: "01 / 02" },
    { src: "assets/background-cats.webp", label: "02 / 02" }
  ];
  const SLIDE_INTERVAL_MS = 30_000;

  const bgA = document.getElementById("backgroundA");
  const bgB = document.getElementById("backgroundB");
  const dotOne = document.getElementById("dotOne");
  const dotTwo = document.getElementById("dotTwo");
  const slideTimer = document.getElementById("slideTimer");
  const audio = document.getElementById("backgroundMusic");
  const musicPanel = document.querySelector(".music-panel");
  const musicButton = document.getElementById("musicButton");
  const musicHint = document.getElementById("musicHint");
  const volumeSlider = document.getElementById("volumeSlider");
  const volumeValue = document.getElementById("volumeValue");
  const statusElement = document.getElementById("loadingStatus");
  const progressTrack = document.getElementById("progressTrack");
  const progressFill = document.getElementById("progressFill");
  const progressLabel = document.getElementById("progressLabel");
  const progressPercent = document.getElementById("progressPercent");
  const serverNameElement = document.getElementById("serverName");
  const mapNameElement = document.getElementById("mapName");

  let currentSlide = 0;
  let showingA = true;
  let totalFiles = null;
  let neededFiles = null;
  let userPausedMusic = false;

  // Preload both supplied backgrounds so the 30-second switch is smooth.
  SLIDES.forEach((slide) => {
    const image = new Image();
    image.src = slide.src;
  });

  function setSlide(index) {
    currentSlide = index % SLIDES.length;
    const incoming = showingA ? bgB : bgA;
    const outgoing = showingA ? bgA : bgB;
    incoming.style.backgroundImage = `url("${SLIDES[currentSlide].src}")`;
    incoming.classList.add("is-visible");
    outgoing.classList.remove("is-visible");
    showingA = !showingA;

    dotOne.classList.toggle("is-active", currentSlide === 0);
    dotTwo.classList.toggle("is-active", currentSlide === 1);
    slideTimer.textContent = SLIDES[currentSlide].label;
  }

  window.setInterval(() => setSlide(currentSlide + 1), SLIDE_INTERVAL_MS);

  function updateMusicUI(isPlaying) {
    musicPanel.classList.toggle("is-playing", isPlaying);
    musicButton.setAttribute("aria-label", isPlaying ? "Поставить музыку на паузу" : "Включить музыку");
    musicButton.title = isPlaying ? "Пауза" : "Включить музыку";
  }

  async function playMusic() {
    try {
      await audio.play();
      userPausedMusic = false;
      updateMusicUI(true);
      musicHint.textContent = "Музыка повторяется автоматически";
    } catch (error) {
      updateMusicUI(false);
      musicHint.textContent = "Нажми ▶, чтобы включить музыку";
    }
  }

  musicButton.addEventListener("click", async () => {
    if (audio.paused) {
      await playMusic();
    } else {
      userPausedMusic = true;
      audio.pause();
      updateMusicUI(false);
      musicHint.textContent = "Музыка на паузе";
    }
  });

  audio.addEventListener("play", () => updateMusicUI(true));
  audio.addEventListener("pause", () => updateMusicUI(false));
  audio.addEventListener("ended", () => {
    // The loop attribute normally handles this. This is an extra fallback.
    audio.currentTime = 0;
    if (!userPausedMusic) playMusic();
  });
  audio.addEventListener("error", () => {
    musicHint.textContent = "Не удалось загрузить аудиофайл";
    updateMusicUI(false);
  });

  function setVolume(value) {
    const normalized = Math.max(0, Math.min(100, Number(value) || 0));
    audio.volume = normalized / 100;
    audio.muted = normalized === 0;
    volumeSlider.value = String(normalized);
    volumeValue.textContent = `${Math.round(normalized)}%`;
  }
  volumeSlider.addEventListener("input", (event) => setVolume(event.target.value));

  // Try autoplay. If the browser blocks it, the visible play button remains available.
  setVolume(volumeSlider.value);
  playMusic();

  function setStatus(status) {
    if (typeof status === "string" && status.trim()) {
      statusElement.textContent = status.trim();
    }
  }

  function updateProgress() {
    if (!Number.isFinite(totalFiles) || totalFiles <= 0 || !Number.isFinite(neededFiles)) {
      progressTrack.classList.add("is-indeterminate");
      progressLabel.textContent = "Подготовка";
      progressPercent.textContent = "•••";
      return;
    }
    const completed = Math.max(0, Math.min(totalFiles, totalFiles - neededFiles));
    const percent = Math.round((completed / totalFiles) * 100);
    progressTrack.classList.remove("is-indeterminate");
    progressFill.style.width = `${percent}%`;
    progressLabel.textContent = `${completed} из ${totalFiles} файлов`;
    progressPercent.textContent = `${percent}%`;
  }

  // Garry's Mod calls these functions while the player is joining the server.
  window.GameDetails = function (servername, serverurl, mapname, maxplayers, steamid, gamemode, volume, language) {
    if (typeof servername === "string" && servername.trim()) {
      serverNameElement.textContent = servername.trim();
    }
    if (typeof mapname === "string" && mapname.trim()) {
      mapNameElement.textContent = mapname.trim();
    }
    // Respect the player's in-game music-volume setting when GMod supplies it.
    if (Number.isFinite(Number(volume))) {
      setVolume(Math.round(Math.max(0, Math.min(1, Number(volume))) * 100));
    }
  };

  window.SetFilesTotal = function (total) {
    const value = Number(total);
    totalFiles = Number.isFinite(value) && value >= 0 ? value : null;
    updateProgress();
  };

  window.SetFilesNeeded = function (needed) {
    const value = Number(needed);
    neededFiles = Number.isFinite(value) && value >= 0 ? value : null;
    updateProgress();
  };

  window.SetStatusChanged = function (status) {
    setStatus(status);
  };

  window.DownloadingFile = function (fileName) {
    if (typeof fileName === "string" && fileName.trim()) {
      const cleanName = fileName.split(/[\\/]/).filter(Boolean).pop() || fileName;
      setStatus(`Загрузка: ${cleanName}`);
    }
  };
})();
