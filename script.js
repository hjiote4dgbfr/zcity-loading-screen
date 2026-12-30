(function () {
  "use strict";

  var SLIDES = [
    { label: "01 / 02" },
    { label: "02 / 02" }
  ];
  var SLIDE_INTERVAL_MS = 30000;
  var MUSIC_VOLUME = 0.5;

  var bgA = document.getElementById("backgroundA");
  var bgB = document.getElementById("backgroundB");
  var dotOne = document.getElementById("dotOne");
  var dotTwo = document.getElementById("dotTwo");
  var slideTimer = document.getElementById("slideTimer");
  var audio = document.getElementById("backgroundMusic");
  var musicPanel = document.querySelector(".music-panel");
  var musicState = document.querySelector(".music-state");
  var statusElement = document.getElementById("loadingStatus");
  var progressTrack = document.getElementById("progressTrack");
  var progressFill = document.getElementById("progressFill");
  var progressLabel = document.getElementById("progressLabel");
  var progressPercent = document.getElementById("progressPercent");
  var serverNameElement = document.getElementById("serverName");
  var mapNameElement = document.getElementById("mapName");

  var currentSlide = 0;
  var showingA = true;
  var totalFiles = null;
  var neededFiles = null;
  var retryTimer = null;

  function setSlide(index) {
    currentSlide = index % SLIDES.length;
    var incoming = showingA ? bgB : bgA;
    var outgoing = showingA ? bgA : bgB;
    incoming.classList.add("is-visible");
    outgoing.classList.remove("is-visible");
    showingA = !showingA;

    dotOne.classList.toggle("is-active", currentSlide === 0);
    dotTwo.classList.toggle("is-active", currentSlide === 1);
    slideTimer.textContent = SLIDES[currentSlide].label;
  }

  window.setInterval(function () {
    setSlide(currentSlide + 1);
  }, SLIDE_INTERVAL_MS);

  function setFixedVolume() {
    if (!audio) return;
    if (audio.volume !== MUSIC_VOLUME) audio.volume = MUSIC_VOLUME;
    if (audio.muted) audio.muted = false;
  }

  function updateMusicState(isPlaying) {
    if (musicPanel) musicPanel.classList.toggle("is-playing", isPlaying);
    if (musicState) {
      musicState.innerHTML = isPlaying
        ? '<span class="music-state-dot"></span> PLAYING · LOOP'
        : '<span class="music-state-dot"></span> AUTO LOOP';
    }
  }

  function stopRetrying() {
    if (retryTimer !== null) {
      window.clearInterval(retryTimer);
      retryTimer = null;
    }
  }

  function scheduleRetry() {
    if (retryTimer !== null) return;
    retryTimer = window.setInterval(function () {
      if (!audio.paused && !audio.ended) {
        stopRetrying();
        return;
      }
      startMusic();
    }, 3000);
  }

  function startMusic() {
    if (!audio) return;
    setFixedVolume();
    audio.loop = true;

    if (!audio.paused && !audio.ended) {
      updateMusicState(true);
      stopRetrying();
      return;
    }

    try {
      var result = audio.play();
      if (result && typeof result.then === "function") {
        result.then(function () {
          setFixedVolume();
          updateMusicState(true);
          stopRetrying();
        }).catch(function () {
          updateMusicState(false);
          scheduleRetry();
        });
      }
    } catch (error) {
      updateMusicState(false);
      scheduleRetry();
    }
  }

  if (audio) {
    audio.loop = true;
    audio.volume = MUSIC_VOLUME;
    audio.muted = false;
    audio.addEventListener("play", function () {
      setFixedVolume();
      updateMusicState(true);
      stopRetrying();
    });
    audio.addEventListener("playing", function () {
      setFixedVolume();
      updateMusicState(true);
      stopRetrying();
    });
    audio.addEventListener("pause", function () {
      updateMusicState(false);
      scheduleRetry();
    });
    audio.addEventListener("volumechange", setFixedVolume);
    audio.addEventListener("canplay", startMusic);
    audio.addEventListener("loadeddata", startMusic);
    audio.addEventListener("ended", function () {
      try { audio.currentTime = 0; } catch (error) {}
      startMusic();
    });
    audio.addEventListener("error", function () {
      updateMusicState(false);
      scheduleRetry();
    });

    startMusic();
    scheduleRetry();
    window.addEventListener("load", startMusic);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) startMusic();
    });
  }

  function setStatus(status) {
    if (typeof status === "string" && status.trim()) {
      statusElement.textContent = status.trim();
    }
  }

  function updateProgress() {
    if (typeof totalFiles !== "number" || totalFiles <= 0 || typeof neededFiles !== "number") {
      progressTrack.classList.add("is-indeterminate");
      progressLabel.textContent = "Подготовка";
      progressPercent.textContent = "•••";
      return;
    }

    var completed = Math.max(0, Math.min(totalFiles, totalFiles - neededFiles));
    var percent = Math.round((completed / totalFiles) * 100);
    progressTrack.classList.remove("is-indeterminate");
    progressFill.style.width = percent + "%";
    progressLabel.textContent = completed + " из " + totalFiles + " файлов";
    progressPercent.textContent = percent + "%";
  }

  // Standard Garry's Mod loading-screen callbacks.
  window.GameDetails = function (servername, serverurl, mapname) {
    if (typeof servername === "string" && servername.trim()) {
      serverNameElement.textContent = servername.trim();
    }
    if (typeof mapname === "string" && mapname.trim()) {
      mapNameElement.textContent = mapname.trim();
    }
    // Do not use GameDetails' volume argument: this screen fixes audio at 50%.
    startMusic();
  };

  window.SetFilesTotal = function (total) {
    var value = Number(total);
    totalFiles = isFinite(value) && value >= 0 ? value : null;
    updateProgress();
  };

  window.SetFilesNeeded = function (needed) {
    var value = Number(needed);
    neededFiles = isFinite(value) && value >= 0 ? value : null;
    updateProgress();
  };

  window.SetStatusChanged = function (status) {
    setStatus(status);
  };

  window.DownloadingFile = function (fileName) {
    if (typeof fileName === "string" && fileName.trim()) {
      var parts = fileName.split(/[\\/]/);
      var cleanName = parts[parts.length - 1] || fileName;
      setStatus("Загрузка: " + cleanName);
    }
  };
})();