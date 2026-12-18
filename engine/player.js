import { createRenderer } from "./renderer.js";

export function createEngine(episode) {
  const canvas = document.getElementById("stageCanvas");
  const audio = document.getElementById("voiceAudio");
  const playBtn = document.getElementById("playBtn");
  const restartBtn = document.getElementById("restartBtn");
  const subBtn = document.getElementById("subBtn");
  const seekBar = document.getElementById("seekBar");
  const timeLabel = document.getElementById("timeLabel");

  const renderer = createRenderer(canvas, episode);
  let showSubtitles = true;
  let duration = episode.duration || 8;
  let virtualTime = 0;
  let lastTick = performance.now();
  let isPlaying = false;
  let rafId = null;

  if (episode.audio) {
    audio.src = episode.audio;
    audio.addEventListener("loadedmetadata", () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        duration = audio.duration;
        seekBar.max = String(duration);
      }
    });
  }
  seekBar.max = String(duration);

  function getCurrentTime() {
    if (episode.audio && !audio.error && audio.readyState >= 1 && !audio.paused) {
      return audio.currentTime;
    }
    return virtualTime;
  }

  function renderFrame(t) {
    renderer.render(t, showSubtitles);
    seekBar.value = String(Math.min(t, duration));
    timeLabel.textContent = `${t.toFixed(1)}s`;
  }

  function loop(now) {
    const dt = (now - lastTick) / 1000;
    lastTick = now;

    if (isPlaying) {
      const usingAudio = episode.audio && !audio.error && !audio.paused;
      if (!usingAudio) {
        virtualTime = Math.min(virtualTime + dt, duration);
        if (virtualTime >= duration) {
          isPlaying = false;
          playBtn.textContent = "Play";
        }
      } else {
        virtualTime = audio.currentTime;
      }
    }

    renderFrame(getCurrentTime());
    rafId = requestAnimationFrame(loop);
  }

  playBtn.addEventListener("click", async () => {
    isPlaying = !isPlaying;
    playBtn.textContent = isPlaying ? "Pause" : "Play";
    lastTick = performance.now();

    if (isPlaying) {
      if (virtualTime >= duration) {
        virtualTime = 0;
        if (episode.audio && audio.readyState >= 1) audio.currentTime = 0;
      }
      if (episode.audio) {
        try { await audio.play(); } catch (_) {}
      }
    } else if (episode.audio) {
      audio.pause();
    }
  });

  restartBtn.addEventListener("click", () => {
    virtualTime = 0;
    if (episode.audio && audio.readyState >= 1) audio.currentTime = 0;
    renderFrame(0);
  });

  subBtn.addEventListener("click", () => {
    showSubtitles = !showSubtitles;
    subBtn.textContent = showSubtitles ? "Sub: ON" : "Sub: OFF";
    renderFrame(getCurrentTime());
  });

  seekBar.addEventListener("input", () => {
    const val = Number(seekBar.value);
    virtualTime = val;
    if (episode.audio && audio.readyState >= 1) audio.currentTime = val;
    renderFrame(val);
  });

  renderFrame(0);
  rafId = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(rafId);
}
