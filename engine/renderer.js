export function createRenderer(canvas, episode) {
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const imageCache = new Map();

  function loadImage(src) {
    if (!src) return null;
    if (imageCache.has(src)) return imageCache.get(src);
    const img = new Image();
    img.src = src;
    imageCache.set(src, img);
    return img;
  }

  function lerp(a, b, p) {
    return a + (b - a) * p;
  }

  function easeOutCubic(p) {
    return 1 - Math.pow(1 - p, 3);
  }

  function drawBackground(t) {
    const bg = loadImage(episode.background);
    if (bg && bg.complete && bg.naturalWidth > 0) {
      ctx.drawImage(bg, 0, 0, W, H);
      return;
    }
    // Fallback gradient background if bg_street.png is not uploaded yet
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#1d3557");
    grad.addColorStop(0.65, "#457b9d");
    grad.addColorStop(0.66, "#2b2d42");
    grad.addColorStop(1, "#1a1c29");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Road lines placeholder
    ctx.fillStyle = "#f4a261";
    for (let x = 60; x < W; x += 260) {
      ctx.fillRect(x, H * 0.80, 140, 22);
    }
  }

  function drawLayer(layer, t) {
    const start = layer.floatStart ?? 0;
    const end = layer.floatEnd ?? start + 4;
    let p = 0;
    if (t >= start) {
      p = Math.min((t - start) / Math.max(0.001, end - start), 1);
    }
    const eased = easeOutCubic(p);

    const x = (layer.baseX ?? 0.5) * W;
    const y = (layer.baseY ?? 0.5) * H + lerp(0, (layer.liftY ?? -0.18) * H, eased);
    const rot = lerp(0, layer.tiltDeg ?? 0, eased) * (Math.PI / 180);
    const img = loadImage(layer.image);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    if (img && img.complete && img.naturalWidth > 0) {
      const targetW = W * (layer.scale ?? 0.35);
      const ratio = img.naturalHeight / img.naturalWidth;
      const targetH = targetW * ratio;
      ctx.drawImage(img, -targetW / 2, -targetH / 2, targetW, targetH);
    } else {
      // Placeholder stick-cutout shape until PNG is uploaded
      const r = W * (layer.scale ?? 0.14) * 0.35;
      ctx.fillStyle = layer.color || "#38bdf8";
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(-r, -r, r * 2, r * 2, 24);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 34px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(layer.label || layer.id, 0, 0);
    }

    ctx.restore();
  }

  function drawHeadline() {
    if (!episode.headline) return;
    ctx.save();
    ctx.font = 'bold 54px system-ui, "Noto Sans Thai", sans-serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    const text = episode.headline;
    const metrics = ctx.measureText(text);
    const padX = 24;
    const padY = 14;
    const boxX = 64;
    const boxY = 150;
    ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, metrics.width + padX * 2, 54 + padY * 2, 14);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.fillText(text, boxX + padX, boxY + padY);
    ctx.restore();
  }

  function drawSubtitle(t) {
    const subs = episode.subtitles || [];
    const active = subs.find((s) => t >= s.start && t < s.end);
    if (!active || !active.text) return;

    ctx.save();
    const lines = String(active.text).split("\n").slice(0, 2);
    ctx.font = '900 72px system-ui, "Noto Sans Thai", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";

    const centerX = W / 2;
    const baseY = H * 0.76;
    const lineHeight = 90;

    lines.forEach((line, idx) => {
      const y = baseY + idx * lineHeight;
      ctx.lineWidth = 18;
      ctx.strokeStyle = "#000000";
      ctx.strokeText(line, centerX, y);
      ctx.fillStyle = "#ffd166";
      ctx.fillText(line, centerX, y);
    });
    ctx.restore();
  }

  return {
    render(t, showSubtitles) {
      ctx.clearRect(0, 0, W, H);
      drawBackground(t);
      (episode.layers || []).forEach((layer) => drawLayer(layer, t));
      drawHeadline();
      if (showSubtitles) drawSubtitle(t);
    }
  };
}
