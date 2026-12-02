// Bewegende weereffecten (canvas) bovenop de foto.
(function () {
  const cv = document.getElementById("fx");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let W = 0, H = 0, dpr = 1, kind = null, night = false, parts = [], clouds = [], nextBolt = 0, raf = 0, last = 0;

  function kindOf(code) {
    if (code >= 95) return "storm";
    if ([71, 73, 75, 77, 85, 86].includes(code)) return "snow";
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "rain";
    if ([51, 53, 55, 56, 57].includes(code)) return "drizzle";
    if (code === 45 || code === 48) return "fog";
    if (code === 3) return "cloud";
    if (code === 2) return "partly";
    return "clear";
  }

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
  }

  const rnd = (a, b) => a + Math.random() * (b - a);

  function build() {
    parts = []; clouds = [];
    const area = W * H / 1000;
    if (kind === "rain" || kind === "storm") for (let i = 0; i < area * (kind === "storm" ? 0.22 : 0.16); i++) parts.push({ x: rnd(0, W), y: rnd(0, H), l: rnd(10, 22), v: rnd(700, 1100), a: rnd(.25, .6) });
    if (kind === "drizzle") for (let i = 0; i < area * 0.1; i++) parts.push({ x: rnd(0, W), y: rnd(0, H), l: rnd(5, 10), v: rnd(350, 500), a: rnd(.2, .45) });
    if (kind === "snow") for (let i = 0; i < area * 0.07; i++) parts.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(1.2, 3.8), v: rnd(30, 90), p: rnd(0, 6.28), s: rnd(.5, 1.5), a: rnd(.5, .95) });
    if (kind === "clear" && night) for (let i = 0; i < area * 0.05; i++) parts.push({ x: rnd(0, W), y: rnd(0, H * .6), r: rnd(.5, 1.6), p: rnd(0, 6.28), s: rnd(.8, 2.2) });
    if (kind === "clear" && !night) for (let i = 0; i < 14; i++) parts.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(2, 5), v: rnd(6, 16), p: rnd(0, 6.28), a: rnd(.15, .4) });
    const nc = { cloud: 7, partly: 4, rain: 6, drizzle: 5, storm: 8, snow: 5, fog: 0 }[kind] || 0;
    const dark = kind === "storm" ? 0.55 : kind === "rain" ? 0.4 : kind === "cloud" ? 0.28 : 0.22;
    for (let i = 0; i < nc; i++) clouds.push({ x: rnd(-200, W), y: rnd(H * .02, H * .5), w: rnd(180, 340), v: rnd(6, 20), a: rnd(.5, 1) * dark + .1 });
    if (kind === "fog") for (let i = 0; i < 6; i++) clouds.push({ x: rnd(-300, W), y: rnd(H * .3, H * .95), w: rnd(380, 640), v: rnd(5, 14), a: rnd(.12, .22), fog: true });
  }

  function blob(x, y, w, color, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, w / 2);
    g.addColorStop(0, `rgba(${color},${a})`); g.addColorStop(1, `rgba(${color},0)`);
    ctx.save(); ctx.translate(x, y); ctx.scale(1, .45); ctx.translate(-x, -y);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, w / 2, 0, 6.2832); ctx.fill(); ctx.restore();
  }

  function bolt() {
    let x = rnd(W * .2, W * .8), y = 0;
    ctx.save(); ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.lineWidth = 2; ctx.shadowColor = "#bcd4ff"; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.moveTo(x, y);
    while (y < H * .45) { x += rnd(-26, 26); y += rnd(14, 34); ctx.lineTo(x, y); }
    ctx.stroke(); ctx.restore();
  }

  let boltAt = 0, boltDraw = false;

  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((t - last) / 1000, .05); last = t;
    ctx.clearRect(0, 0, W, H);
    const cloudRGB = kind === "storm" ? "40,48,70" : kind === "rain" || kind === "drizzle" ? "70,80,100" : kind === "snow" ? "220,226,238" : night ? "60,70,100" : "255,255,255";

    for (const c of clouds) {
      c.x += c.v * dt; if (c.x - c.w / 2 > W) c.x = -c.w / 2;
      if (c.fog) blob(c.x, c.y, c.w, "235,240,245", c.a); else blob(c.x, c.y, c.w, cloudRGB, c.a);
    }

    if (kind === "clear" && !night) {
      const g = ctx.createRadialGradient(W * .85, 0, 0, W * .85, 0, W * 1.1);
      g.addColorStop(0, "rgba(255,236,170,.45)"); g.addColorStop(.4, "rgba(255,226,140,.12)"); g.addColorStop(1, "rgba(255,226,140,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.translate(W * .85, 0); ctx.rotate(Math.sin(t / 6000) * .06);
      for (let i = 0; i < 5; i++) {
        const a = 1.7 + i * .28;
        ctx.fillStyle = `rgba(255,240,190,${.07 + .03 * Math.sin(t / 1500 + i)})`;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * W * 1.6, Math.sin(a) * W * 1.6); ctx.lineTo(Math.cos(a + .1) * W * 1.6, Math.sin(a + .1) * W * 1.6); ctx.fill();
      }
      ctx.restore();
      for (const p of parts) {
        p.y -= p.v * dt; p.x += Math.sin(t / 2000 + p.p) * 6 * dt; if (p.y < -10) { p.y = H + 10; p.x = rnd(0, W); }
        ctx.fillStyle = `rgba(255,245,200,${p.a})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
      }
    } else if (kind === "clear" && night) {
      for (const p of parts) { ctx.fillStyle = `rgba(255,255,255,${.35 + .45 * Math.sin(t / 1000 * p.s + p.p)})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill(); }
    } else if (kind === "rain" || kind === "storm" || kind === "drizzle") {
      ctx.lineWidth = kind === "drizzle" ? 1 : 1.3; ctx.lineCap = "round";
      const slant = .18;
      for (const p of parts) {
        p.y += p.v * dt; p.x -= p.v * slant * dt;
        if (p.y > H) { p.y = -p.l; p.x = rnd(0, W + 60); } if (p.x < -20) p.x += W + 40;
        ctx.strokeStyle = `rgba(200,220,255,${p.a})`; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.l * slant, p.y - p.l); ctx.stroke();
      }
    } else if (kind === "snow") {
      for (const p of parts) {
        p.y += p.v * dt; p.x += Math.sin(t / 1000 * p.s + p.p) * 18 * dt;
        if (p.y > H + 6) { p.y = -6; p.x = rnd(0, W); }
        ctx.fillStyle = `rgba(255,255,255,${p.a})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
      }
    }

    if (kind === "storm") {
      if (t > nextBolt) { nextBolt = t + rnd(2500, 6500); boltAt = t; boltDraw = true; }
      const e = t - boltAt;
      if (e < 450) {
        const f = e < 80 ? 1 : e < 160 ? .15 : e < 240 ? .7 : 0;
        if (f) { ctx.fillStyle = `rgba(200,215,255,${.45 * f})`; ctx.fillRect(0, 0, W, H); }
        if (e < 240 && boltDraw) bolt();
      }
    }
  }

  window.setWeatherFx = function (code, isNight) {
    kind = kindOf(code); night = !!isNight;
    cancelAnimationFrame(raf);
    if (reduce) { ctx.clearRect(0, 0, W, H); return; }
    resize(); last = performance.now(); raf = requestAnimationFrame(frame);
  };

  addEventListener("resize", () => { if (kind) resize(); });
  document.addEventListener("visibilitychange", () => {
    cancelAnimationFrame(raf);
    if (!document.hidden && kind && !reduce) { last = performance.now(); raf = requestAnimationFrame(frame); }
  });
})();
