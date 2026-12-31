/**
 * Midnight Bioluminescent Flower Garden Engine (Canvas 2D)
 * Procedural luminous botanical flowers, starry sky, crescent moon,
 * shooting stars, fireflies, and interactive stardust ripples.
 */
(function () {
  const PALETTES = [
    {
      name: "rose",
      deep: "#b93d72",
      mid: "#f497b8",
      tip: "#ffe8f2",
      glow: "rgba(246, 152, 192, 0.34)",
      core: "#ffe6a3",
      stamen: "#ffd480"
    },
    {
      name: "lilac",
      deep: "#6e4ec2",
      mid: "#bda4ff",
      tip: "#f1ebff",
      glow: "rgba(186, 160, 255, 0.32)",
      core: "#ffefc0",
      stamen: "#ffe19e"
    },
    {
      name: "ivory",
      deep: "#a87990",
      mid: "#f4dfcf",
      tip: "#fffcf7",
      glow: "rgba(255, 226, 200, 0.30)",
      core: "#ffd98c",
      stamen: "#ffca6e"
    },
    {
      name: "dew",
      deep: "#3d6bb5",
      mid: "#8fd0ff",
      tip: "#ebf8ff",
      glow: "rgba(140, 210, 255, 0.30)",
      core: "#ffebb8",
      stamen: "#ffe099"
    },
    {
      name: "coral",
      deep: "#bd4b64",
      mid: "#ff9f9b",
      tip: "#ffece8",
      glow: "rgba(255, 162, 156, 0.32)",
      core: "#ffe29a",
      stamen: "#ffd078"
    }
  ];

  const SPECIES = ["lotus", "peony", "sakura", "starflower"];

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  }

  function easeOutBack(t) {
    const x = clamp(t, 0, 1);
    const c1 = 1.35;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function quadPoint(p0, p1, p2, t) {
    const inv = 1 - t;
    return {
      x: inv * inv * p0.x + 2 * inv * t * p1.x + t * t * p2.x,
      y: inv * inv * p0.y + 2 * inv * t * p1.y + t * t * p2.y
    };
  }

  function quadTangent(p0, p1, p2, t) {
    const dx = 2 * (1 - t) * (p1.x - p0.x) + 2 * t * (p2.x - p1.x);
    const dy = 2 * (1 - t) * (p1.y - p0.y) + 2 * t * (p2.y - p1.y);
    return Math.atan2(dy, dx);
  }

  class NightGarden {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.stars = [];
      this.fireflies = [];
      this.flowers = [];
      this.particles = [];
      this.ripples = [];
      this.meteors = [];

      this.pointer = { x: -999, y: -999, active: false };
      this.lastTrailTime = 0;
      this.time = 0;
      this.lastFrame = performance.now();
      this.nextAutoMeteor = rand(3.5, 7.5);
      this.pulseWave = 0;
      this.paletteIndex = 0;
      this.speciesIndex = 0;
      this.maxFlowers = 48;

      this.resize();
      this.initSky();
      this.initFireflies();

      this.boundResize = () => this.resize();
      window.addEventListener("resize", this.boundResize);

      this.loop = this.loop.bind(this);
      requestAnimationFrame(this.loop);
    }

    resize() {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.canvas.style.width = this.width + "px";
      this.canvas.style.height = this.height + "px";
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      // Keep stars scaled nicely on resize
      if (this.stars.length > 0) {
        this.initSky();
      }
    }

    initSky() {
      const area = this.width * this.height;
      const count = clamp(Math.floor(area / 5200), 110, 250);
      this.stars = [];
      const tints = ["#ffffff", "#e5eeff", "#ffe9f2", "#fff3d6", "#d8ccff"];
      for (let i = 0; i < count; i++) {
        const bright = Math.random() < 0.12;
        this.stars.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height * 0.88,
          r: bright ? rand(1.3, 2.2) : rand(0.45, 1.25),
          baseAlpha: bright ? rand(0.65, 0.96) : rand(0.18, 0.72),
          twinkleSpeed: rand(0.7, 2.4),
          phase: rand(0, Math.PI * 2),
          color: tints[Math.floor(Math.random() * tints.length)],
          sparkle: bright && Math.random() < 0.55
        });
      }
    }

    initFireflies() {
      const count = clamp(Math.floor(this.width / 34), 22, 46);
      this.fireflies = [];
      const colors = [
        "255, 228, 168",
        "246, 178, 204",
        "174, 218, 255",
        "218, 198, 255"
      ];
      for (let i = 0; i < count; i++) {
        this.fireflies.push({
          x: rand(0, this.width),
          y: rand(this.height * 0.14, this.height * 0.96),
          vx: rand(-10, 10),
          vy: rand(-12, -3),
          r: rand(1.1, 2.6),
          phase: rand(0, Math.PI * 2),
          speed: rand(1.2, 2.8),
          rgb: colors[Math.floor(Math.random() * colors.length)]
        });
      }
    }

    setPointer(x, y, isMoving = false) {
      this.pointer.x = x;
      this.pointer.y = y;
      this.pointer.active = true;

      if (isMoving && this.time - this.lastTrailTime > 0.045) {
        this.lastTrailTime = this.time;
        this.spawnSparkle(x + rand(-4, 4), y + rand(-4, 4), {
          vx: rand(-14, 14),
          vy: rand(-26, -6),
          life: rand(0.55, 1.05),
          r: rand(1.0, 2.1),
          rgb: Math.random() < 0.5 ? "248, 196, 218" : "255, 232, 182"
        });
      }
    }

    clearPointer() {
      this.pointer.active = false;
    }

    spawnSparkle(x, y, opts = {}) {
      this.particles.push({
        x,
        y,
        vx: opts.vx ?? rand(-28, 28),
        vy: opts.vy ?? rand(-45, -10),
        r: opts.r ?? rand(1.2, 2.6),
        life: opts.life ?? rand(0.9, 1.9),
        maxLife: opts.life ?? rand(0.9, 1.9),
        rgb: opts.rgb ?? "255, 224, 190",
        twinkle: rand(0, Math.PI * 2)
      });
    }

    spawnRipple(x, y, color = "246, 186, 210") {
      this.ripples.push({
        x,
        y,
        radius: 6,
        maxRadius: rand(56, 84),
        life: 0,
        duration: 0.95,
        rgb: color
      });
    }

    spawnMeteor(custom = {}) {
      const startX = custom.x ?? rand(this.width * 0.18, this.width * 0.95);
      const startY = custom.y ?? rand(this.height * 0.04, this.height * 0.34);
      const angle = custom.angle ?? rand(Math.PI * 0.68, Math.PI * 0.82);
      const speed = custom.speed ?? rand(520, 820);
      this.meteors.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: rand(95, 175),
        life: 0,
        duration: rand(0.65, 1.15),
        rgb: Math.random() < 0.35 ? "248, 206, 224" : "232, 240, 255"
      });
    }

    triggerMeteorShower() {
      this.pulseWave = 1.0;
      for (let i = 0; i < 9; i++) {
        setTimeout(() => {
          this.spawnMeteor({
            x: rand(this.width * 0.16, this.width * 0.98),
            y: rand(this.height * 0.03, this.height * 0.32),
            speed: rand(560, 880)
          });
        }, i * 165 + rand(0, 70));
      }

      // Emit celebratory golden/rose stardust from every bloomed flower
      for (const f of this.flowers) {
        if (f.fadingOut) continue;
        const head = this.getFlowerHeadPos(f);
        for (let k = 0; k < 6; k++) {
          this.spawnSparkle(head.x + rand(-14, 14), head.y + rand(-14, 14), {
            vx: rand(-34, 34),
            vy: rand(-68, -20),
            life: rand(1.1, 2.2),
            r: rand(1.3, 2.8),
            rgb: k % 2 === 0 ? "255, 230, 174" : "248, 186, 212"
          });
        }
      }
    }

    plantFlower(rawX, rawY, opts = {}) {
      const marginX = clamp(this.width * 0.06, 28, 64);
      const x = clamp(rawX, marginX, this.width - marginX);
      const minY = this.height * 0.17;
      const maxY = this.height * 0.78;
      const y = clamp(rawY, minY, maxY);

      const palette =
        opts.palette ||
        PALETTES[(this.paletteIndex++ + Math.floor(Math.random() * 2)) % PALETTES.length];
      const species =
        opts.species || SPECIES[this.speciesIndex++ % SPECIES.length];

      // Root gently anchored near the bottom meadow, angled naturally toward target
      const horizontalDrift = clamp((this.width * 0.5 - x) * 0.18 + rand(-46, 46), -95, 95);
      const baseX = clamp(x + horizontalDrift, marginX * 0.5, this.width - marginX * 0.5);
      const baseY = this.height + rand(6, 24);

      const heightSpan = baseY - y;
      const curveBend = rand(-heightSpan * 0.16, heightSpan * 0.16);
      const ctrlX = (baseX + x) * 0.5 + curveBend;
      const ctrlY = baseY - heightSpan * rand(0.46, 0.62);

      const isMobile = this.width < 600;
      const baseScale = isMobile ? rand(0.76, 1.05) : rand(0.88, 1.24);
      const scale = (opts.scale ?? 1) * baseScale;

      // Leaves along the stem
      const leafCount = Math.random() < 0.45 ? 3 : 2;
      const leaves = [];
      for (let i = 0; i < leafCount; i++) {
        leaves.push({
          t: clamp(0.28 + i * 0.22 + rand(-0.05, 0.05), 0.22, 0.78),
          side: i % 2 === 0 ? 1 : -1,
          length: rand(26, 44) * scale,
          width: rand(9, 15) * scale,
          angleOffset: rand(0.42, 0.78)
        });
      }

      const flower = {
        id: Math.random().toString(36).slice(2),
        baseX,
        baseY,
        ctrlX,
        ctrlY,
        targetX: x,
        targetY: y,
        palette,
        species,
        scale,
        rotation: rand(-0.28, 0.28),
        swayPhase: rand(0, Math.PI * 2),
        swaySpeed: rand(0.95, 1.55),
        swayAmp: rand(5, 13) * (heightSpan / Math.max(this.height * 0.5, 280)),
        age: 0,
        stemDuration: rand(0.68, 0.92),
        bloomDelay: 0.46,
        bloomDuration: rand(0.95, 1.35),
        leaves,
        pollenTimer: rand(0.5, 2.2),
        fadingOut: false,
        alpha: 1,
        hoverGlow: 0
      };

      this.flowers.push(flower);

      // Soft cap so canvas stays 60fps even if she plants dozens of flowers
      const activeFlowers = this.flowers.filter((f) => !f.fadingOut);
      if (activeFlowers.length > this.maxFlowers) {
        activeFlowers[0].fadingOut = true;
      }

      // Click ripple + opening burst of stardust
      if (!opts.silentRipple) {
        this.spawnRipple(x, y);
      }
      for (let i = 0; i < 12; i++) {
        const ang = (Math.PI * 2 * i) / 12 + rand(-0.2, 0.2);
        const spd = rand(18, 62);
        this.spawnSparkle(x, y, {
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 14,
          life: rand(0.75, 1.55),
          r: rand(1.1, 2.4),
          rgb: i % 2 === 0 ? "255, 232, 186" : "248, 186, 214"
        });
      }

      return flower;
    }

    bloomOpeningBouquet(originX, originY) {
      const cx = originX ?? this.width * 0.5;
      const cy = clamp(originY ?? this.height * 0.46, this.height * 0.3, this.height * 0.62);
      const spread = clamp(this.width * 0.13, 52, 128);

      // Center hero flower
      this.plantFlower(cx, cy - 16, {
        scale: 1.18,
        species: "lotus",
        palette: PALETTES[0]
      });

      // Flanking harmonious blooms
      setTimeout(() => {
        this.plantFlower(cx - spread, cy + rand(18, 44), {
          scale: 0.96,
          species: "peony",
          palette: PALETTES[1],
          silentRipple: true
        });
      }, 210);

      setTimeout(() => {
        this.plantFlower(cx + spread, cy + rand(14, 40), {
          scale: 0.98,
          species: "starflower",
          palette: PALETTES[2],
          silentRipple: true
        });
      }, 410);
    }

    bloomLushBouquet() {
      const cx = this.width * 0.5;
      const baseSpread = clamp(this.width * 0.32, 110, 290);
      const slots = [
        { dx: -baseSpread, y: rand(0.42, 0.58), scale: 0.94 },
        { dx: -baseSpread * 0.5, y: rand(0.32, 0.48), scale: 1.08 },
        { dx: 0, y: rand(0.28, 0.44), scale: 1.18 },
        { dx: baseSpread * 0.5, y: rand(0.34, 0.5), scale: 1.06 },
        { dx: baseSpread, y: rand(0.44, 0.6), scale: 0.92 }
      ];
      slots.forEach((slot, idx) => {
        setTimeout(() => {
          this.plantFlower(cx + slot.dx + rand(-18, 18), this.height * slot.y, {
            scale: slot.scale,
            silentRipple: idx % 2 === 1
          });
        }, idx * 170);
      });
    }

    resetGarden() {
      for (const f of this.flowers) {
        f.fadingOut = true;
      }
      this.spawnMeteor();
    }

    getFlowerHeadPos(f) {
      const sway = Math.sin(this.time * f.swaySpeed + f.swayPhase) * f.swayAmp;
      const t = easeOutCubic(f.age / f.stemDuration);
      const p0 = { x: f.baseX, y: f.baseY };
      const p1 = { x: f.ctrlX + sway * 0.45, y: f.ctrlY };
      const p2 = { x: f.targetX + sway, y: f.targetY };
      return quadPoint(p0, p1, p2, t);
    }

    /* =========================================================
       Drawing Layers
       ========================================================= */
    drawSky() {
      const { ctx, width: w, height: h, time } = this;

      // Deep velvet midnight sky
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
      skyGrad.addColorStop(0, "#040611");
      skyGrad.addColorStop(0.52, "#0a1026");
      skyGrad.addColorStop(0.84, "#121736");
      skyGrad.addColorStop(1, "#0b1124");
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle drifting cosmic nebula glow
      const neb1X = w * 0.28 + Math.sin(time * 0.08) * 30;
      const neb1Y = h * 0.32 + Math.cos(time * 0.07) * 20;
      const neb1 = ctx.createRadialGradient(neb1X, neb1Y, 0, neb1X, neb1Y, Math.max(w, h) * 0.48);
      neb1.addColorStop(0, "rgba(130, 88, 196, 0.11)");
      neb1.addColorStop(0.5, "rgba(74, 62, 146, 0.05)");
      neb1.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = neb1;
      ctx.fillRect(0, 0, w, h);

      const neb2X = w * 0.74 + Math.cos(time * 0.06) * 26;
      const neb2Y = h * 0.64 + Math.sin(time * 0.08) * 18;
      const neb2 = ctx.createRadialGradient(neb2X, neb2Y, 0, neb2X, neb2Y, Math.max(w, h) * 0.44);
      neb2.addColorStop(0, "rgba(220, 126, 174, 0.09)");
      neb2.addColorStop(0.55, "rgba(116, 86, 160, 0.035)");
      neb2.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = neb2;
      ctx.fillRect(0, 0, w, h);
    }

    drawMoon() {
      const { ctx, width: w, height: h, time } = this;
      const mx = w * (w < 600 ? 0.8 : 0.83);
      const my = h * (w < 600 ? 0.15 : 0.17);
      const radius = clamp(Math.min(w, h) * 0.042, 22, 36);
      const breathe = 1 + Math.sin(time * 0.5) * 0.04;

      // Wide atmospheric moonlight halo
      const halo = ctx.createRadialGradient(mx, my, radius * 0.3, mx, my, radius * 6.2 * breathe);
      halo.addColorStop(0, "rgba(244, 236, 255, 0.22)");
      halo.addColorStop(0.28, "rgba(196, 210, 255, 0.09)");
      halo.addColorStop(0.65, "rgba(146, 164, 235, 0.025)");
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(mx, my, radius * 6.2 * breathe, 0, Math.PI * 2);
      ctx.fill();

      // Delicate crescent rendered with transparent cutout via offscreen canvas
      const size = Math.ceil(radius * 4);
      const half = size / 2;
      if (!this.moonCanvas || this.moonRadius !== radius) {
        this.moonRadius = radius;
        this.moonCanvas = document.createElement("canvas");
        this.moonCanvas.width = size * this.dpr;
        this.moonCanvas.height = size * this.dpr;
        const mctx = this.moonCanvas.getContext("2d");
        mctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        mctx.translate(half, half);
        mctx.rotate(-0.34);

        const moonGrad = mctx.createRadialGradient(-radius * 0.25, -radius * 0.2, 2, 0, 0, radius);
        moonGrad.addColorStop(0, "#fffdf6");
        moonGrad.addColorStop(0.68, "#f5ecd9");
        moonGrad.addColorStop(1, "#d9d4ec");

        mctx.beginPath();
        mctx.arc(0, 0, radius, 0, Math.PI * 2);
        mctx.fillStyle = moonGrad;
        mctx.fill();

        mctx.globalCompositeOperation = "destination-out";
        mctx.beginPath();
        mctx.arc(radius * 0.44, -radius * 0.14, radius * 0.9, 0, Math.PI * 2);
        mctx.fill();
      }

      ctx.save();
      ctx.shadowColor = "rgba(255, 244, 224, 0.52)";
      ctx.shadowBlur = 20;
      ctx.drawImage(this.moonCanvas, mx - half, my - half, size, size);
      ctx.restore();
    }

    drawStars() {
      const { ctx, stars, time } = this;
      for (const s of stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(time * s.twinkleSpeed + s.phase);
        const alpha = s.baseAlpha * twinkle;

        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();

        if (s.sparkle && twinkle > 0.72) {
          const len = s.r * (3.2 + twinkle * 2.5);
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 0.65;
          ctx.globalAlpha = alpha * 0.65;
          ctx.beginPath();
          ctx.moveTo(s.x - len, s.y);
          ctx.lineTo(s.x + len, s.y);
          ctx.moveTo(s.x, s.y - len);
          ctx.lineTo(s.x, s.y + len);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    drawMeteors(dt) {
      const { ctx } = this;
      for (let i = this.meteors.length - 1; i >= 0; i--) {
        const m = this.meteors[i];
        m.life += dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;

        if (m.life >= m.duration) {
          this.meteors.splice(i, 1);
          continue;
        }

        const progress = m.life / m.duration;
        const alpha = progress < 0.2 ? progress / 0.2 : 1 - (progress - 0.2) / 0.8;
        const speed = Math.hypot(m.vx, m.vy);
        const tailX = m.x - (m.vx / speed) * m.length;
        const tailY = m.y - (m.vy / speed) * m.length;

        const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
        grad.addColorStop(0, `rgba(${m.rgb}, ${alpha * 0.95})`);
        grad.addColorStop(0.35, `rgba(${m.rgb}, ${alpha * 0.42})`);
        grad.addColorStop(1, `rgba(${m.rgb}, 0)`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        // Bright meteor head
        ctx.fillStyle = `rgba(255, 252, 245, ${alpha})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawMeadowMist() {
      const { ctx, width: w, height: h } = this;
      // Soft glowing ground haze
      const mist = ctx.createLinearGradient(0, h * 0.78, 0, h);
      mist.addColorStop(0, "rgba(18, 28, 56, 0)");
      mist.addColorStop(0.55, "rgba(18, 36, 56, 0.22)");
      mist.addColorStop(1, "rgba(8, 16, 30, 0.78)");
      ctx.fillStyle = mist;
      ctx.fillRect(0, h * 0.78, w, h * 0.22);

      // Gentle silhouette hills at very bottom
      ctx.fillStyle = "rgba(6, 10, 22, 0.76)";
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h - 24);
      ctx.quadraticCurveTo(w * 0.25, h - 54, w * 0.52, h - 26);
      ctx.quadraticCurveTo(w * 0.78, h - 4, w, h - 38);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }

    drawLeaf(x, y, angle, length, width, progress, alpha) {
      if (progress <= 0.01) return;
      const { ctx } = this;
      const len = length * progress;
      const wid = width * progress;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.globalAlpha = alpha * 0.82;

      const grad = ctx.createLinearGradient(0, 0, len, 0);
      grad.addColorStop(0, "#1c4a4e");
      grad.addColorStop(0.6, "#3c8c8a");
      grad.addColorStop(1, "#8ee2d2");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.45, -wid, len, 0);
      ctx.quadraticCurveTo(len * 0.45, wid, 0, 0);
      ctx.fill();

      // Luminous center vein
      ctx.strokeStyle = "rgba(180, 250, 236, 0.42)";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.lineTo(len * 0.82, 0);
      ctx.stroke();

      ctx.restore();
    }

    drawPetalShape(ctx, len, wid, style) {
      ctx.beginPath();
      if (style === "lotus") {
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-wid * 0.85, -len * 0.34, -wid * 0.78, -len * 0.78, 0, -len);
        ctx.bezierCurveTo(wid * 0.78, -len * 0.78, wid * 0.85, -len * 0.34, 0, 0);
      } else if (style === "peony") {
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-wid * 1.15, -len * 0.28, -wid * 1.05, -len * 0.96, 0, -len);
        ctx.bezierCurveTo(wid * 1.05, -len * 0.96, wid * 1.15, -len * 0.28, 0, 0);
      } else if (style === "sakura") {
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-wid * 0.95, -len * 0.32, -wid * 0.88, -len * 0.92, -wid * 0.16, -len * 0.96);
        ctx.lineTo(0, -len * 0.84);
        ctx.lineTo(wid * 0.16, -len * 0.96);
        ctx.bezierCurveTo(wid * 0.88, -len * 0.92, wid * 0.95, -len * 0.32, 0, 0);
      } else {
        // starflower: graceful slender lily petal
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-wid * 0.68, -len * 0.26, -wid * 0.48, -len * 0.78, 0, -len * 1.08);
        ctx.bezierCurveTo(wid * 0.48, -len * 0.78, wid * 0.68, -len * 0.26, 0, 0);
      }
      ctx.closePath();
    }

    drawFlowerHead(f, x, y, stemAngle, bloomRaw) {
      const { ctx, time } = this;
      const p = f.palette;
      const bloom = easeOutBack(bloomRaw);
      const scale = f.scale * clamp(bloom, 0.02, 1.15);
      const breathe = 1 + Math.sin(time * 1.8 + f.swayPhase) * 0.025;
      const boost = 1 + f.hoverGlow * 0.22 + this.pulseWave * 0.28;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(f.rotation + (stemAngle + Math.PI / 2) * 0.22);
      ctx.globalAlpha = f.alpha;

      // Soft bioluminescent aura behind flower
      const auraR = 64 * f.scale * clamp(bloomRaw * 1.15, 0.15, 1.1) * boost;
      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, auraR);
      aura.addColorStop(0, p.glow);
      aura.addColorStop(0.55, p.glow.replace(/[\d.]+\)$/, "0.10)"));
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Configure petal rings by botanical species
      let rings;
      if (f.species === "peony") {
        rings = [
          { count: 9, len: 36, wid: 20, offset: 0, alpha: 0.74, delay: 0.0 },
          { count: 7, len: 28, wid: 16, offset: 0.45, alpha: 0.86, delay: 0.14 },
          { count: 5, len: 19, wid: 12, offset: 0.9, alpha: 0.94, delay: 0.28 }
        ];
      } else if (f.species === "sakura") {
        rings = [
          { count: 5, len: 38, wid: 19, offset: -Math.PI / 2, alpha: 0.88, delay: 0.0 },
          { count: 5, len: 22, wid: 11, offset: -Math.PI / 2 + Math.PI / 5, alpha: 0.64, delay: 0.18 }
        ];
      } else if (f.species === "starflower") {
        rings = [
          { count: 6, len: 42, wid: 15, offset: 0, alpha: 0.82, delay: 0.0 },
          { count: 6, len: 30, wid: 11, offset: Math.PI / 6, alpha: 0.92, delay: 0.15 }
        ];
      } else {
        // lotus
        rings = [
          { count: 8, len: 39, wid: 16, offset: 0, alpha: 0.78, delay: 0.0 },
          { count: 7, len: 30, wid: 13, offset: 0.38, alpha: 0.88, delay: 0.12 },
          { count: 5, len: 20, wid: 10, offset: 0.75, alpha: 0.95, delay: 0.24 }
        ];
      }

      // Draw translucent layered petals with luminous gradient tips
      ctx.save();
      ctx.scale(breathe, breathe);

      for (const ring of rings) {
        const ringProgress = easeOutCubic((bloomRaw - ring.delay) / (1 - ring.delay));
        if (ringProgress <= 0.01) continue;

        const len = ring.len * scale * ringProgress;
        const wid = ring.wid * scale * (0.45 + 0.55 * ringProgress);

        for (let i = 0; i < ring.count; i++) {
          const ang = (Math.PI * 2 * i) / ring.count + ring.offset;
          ctx.save();
          ctx.rotate(ang);

          const pGrad = ctx.createLinearGradient(0, 0, 0, -len);
          pGrad.addColorStop(0, p.deep);
          pGrad.addColorStop(0.58, p.mid);
          pGrad.addColorStop(1, p.tip);

          ctx.globalAlpha = f.alpha * ring.alpha * clamp(ringProgress * 1.2, 0, 1);
          ctx.fillStyle = pGrad;
          this.drawPetalShape(ctx, len, wid, f.species);
          ctx.fill();

          // Delicate translucent petal rim highlight
          ctx.strokeStyle = "rgba(255, 250, 255, 0.34)";
          ctx.lineWidth = 0.75;
          ctx.stroke();

          // Soft central luminous vein
          ctx.strokeStyle = "rgba(255, 248, 252, 0.24)";
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.moveTo(0, -len * 0.1);
          ctx.lineTo(0, -len * 0.72);
          ctx.stroke();

          ctx.restore();
        }
      }

      // Glowing flower heart & delicate stamens
      const coreProgress = easeOutCubic((bloomRaw - 0.18) / 0.82);
      if (coreProgress > 0.02) {
        const stamenCount = f.species === "sakura" ? 9 : 7;
        const stamenLen = (f.species === "starflower" ? 15 : 11) * scale * coreProgress;
        for (let i = 0; i < stamenCount; i++) {
          const a = (Math.PI * 2 * i) / stamenCount + f.swayPhase;
          const sx = Math.cos(a) * stamenLen;
          const sy = Math.sin(a) * stamenLen;
          ctx.strokeStyle = "rgba(255, 236, 188, 0.55)";
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(sx, sy);
          ctx.stroke();

          ctx.fillStyle = p.stamen;
          ctx.beginPath();
          ctx.arc(sx, sy, 1.55 * scale, 0, Math.PI * 2);
          ctx.fill();
        }

        // Luminous warm center orb
        const coreR = 7.5 * scale * coreProgress * boost;
        const coreGrad = ctx.createRadialGradient(0, 0, 0.5, 0, 0, coreR * 2.1);
        coreGrad.addColorStop(0, "#ffffff");
        coreGrad.addColorStop(0.32, p.core);
        coreGrad.addColorStop(1, "rgba(255, 230, 170, 0)");
        ctx.fillStyle = coreGrad;
        ctx.globalAlpha = f.alpha;
        ctx.beginPath();
        ctx.arc(0, 0, coreR * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      ctx.restore();
    }

    drawFlowers(dt) {
      const { ctx, time } = this;

      for (let i = this.flowers.length - 1; i >= 0; i--) {
        const f = this.flowers[i];
        f.age += dt;

        if (f.fadingOut) {
          f.alpha -= dt * 0.9;
          if (f.alpha <= 0.01) {
            this.flowers.splice(i, 1);
            continue;
          }
        }

        const sway = Math.sin(time * f.swaySpeed + f.swayPhase) * f.swayAmp;
        const p0 = { x: f.baseX, y: f.baseY };
        const p1 = { x: f.ctrlX + sway * 0.45, y: f.ctrlY };
        const p2 = { x: f.targetX + sway, y: f.targetY };

        const stemT = easeOutCubic(f.age / f.stemDuration);
        const tip = quadPoint(p0, p1, p2, stemT);
        const tipAngle = quadTangent(p0, p1, p2, stemT);

        // Pointer proximity glow interaction
        if (this.pointer.active) {
          const dist = Math.hypot(this.pointer.x - tip.x, this.pointer.y - tip.y);
          const targetGlow = dist < 130 ? 1 - dist / 130 : 0;
          f.hoverGlow += (targetGlow - f.hoverGlow) * Math.min(1, dt * 6);
        } else {
          f.hoverGlow *= Math.max(0, 1 - dt * 4);
        }

        // Draw curved organic stem progressively
        ctx.save();
        ctx.globalAlpha = f.alpha * 0.88;
        const stemGrad = ctx.createLinearGradient(p0.x, p0.y, tip.x, tip.y);
        stemGrad.addColorStop(0, "rgba(20, 56, 62, 0.35)");
        stemGrad.addColorStop(0.55, "#2f7878");
        stemGrad.addColorStop(1, "#79d8ca");

        ctx.strokeStyle = stemGrad;
        ctx.lineWidth = 2.1 * f.scale;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        const steps = 20;
        for (let s = 1; s <= steps; s++) {
          const u = (s / steps) * stemT;
          const pt = quadPoint(p0, p1, p2, u);
          ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
        ctx.restore();

        // Draw leaves as stem passes their anchor point
        for (const leaf of f.leaves) {
          if (stemT > leaf.t) {
            const leafProgress = easeOutCubic((stemT - leaf.t) / 0.34);
            const pt = quadPoint(p0, p1, p2, leaf.t);
            const tan = quadTangent(p0, p1, p2, leaf.t);
            const leafAngle = tan + leaf.side * leaf.angleOffset;
            this.drawLeaf(pt.x, pt.y, leafAngle, leaf.length, leaf.width, leafProgress, f.alpha);
          }
        }

        // Draw glowing bud before full bloom, then unfurling petals
        const bloomRaw = clamp((f.age - f.bloomDelay) / f.bloomDuration, 0, 1);
        if (bloomRaw <= 0.04) {
          ctx.save();
          ctx.globalAlpha = f.alpha;
          const budR = 5 * f.scale;
          const budGrad = ctx.createRadialGradient(tip.x, tip.y, 0.5, tip.x, tip.y, budR * 2.6);
          budGrad.addColorStop(0, "#fff8f2");
          budGrad.addColorStop(0.4, f.palette.mid);
          budGrad.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = budGrad;
          ctx.beginPath();
          ctx.arc(tip.x, tip.y, budR * 2.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          this.drawFlowerHead(f, tip.x, tip.y, tipAngle, bloomRaw);
        }

        // Occasional floating luminous pollen rising gently from mature flowers
        if (bloomRaw >= 0.95 && !f.fadingOut) {
          f.pollenTimer -= dt;
          if (f.pollenTimer <= 0) {
            f.pollenTimer = rand(1.6, 3.8);
            this.spawnSparkle(tip.x + rand(-12, 12), tip.y + rand(-10, 10), {
              vx: rand(-10, 10),
              vy: rand(-26, -12),
              life: rand(1.4, 2.5),
              r: rand(0.9, 1.8),
              rgb: Math.random() < 0.55 ? "255, 234, 184" : "248, 198, 222"
            });
          }
        }
      }
    }

    drawFireflies(dt) {
      const { ctx, width: w, height: h, time } = this;
      for (const ff of this.fireflies) {
        ff.x += (ff.vx + Math.sin(time * 0.7 + ff.phase) * 9) * dt;
        ff.y += (ff.vy + Math.cos(time * 0.6 + ff.phase) * 6) * dt;

        // Subtle attraction toward pointer
        if (this.pointer.active) {
          const dx = this.pointer.x - ff.x;
          const dy = this.pointer.y - ff.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 24 && dist < 210) {
            ff.x += (dx / dist) * 18 * dt;
            ff.y += (dy / dist) * 18 * dt;
          }
        }

        if (ff.y < -15) {
          ff.y = h + 10;
          ff.x = rand(0, w);
        }
        if (ff.x < -15) ff.x = w + 10;
        if (ff.x > w + 15) ff.x = -10;

        const glow = 0.32 + 0.68 * (0.5 + 0.5 * Math.sin(time * ff.speed + ff.phase));
        const rad = ff.r * 5.2;
        const grad = ctx.createRadialGradient(ff.x, ff.y, 0.2, ff.x, ff.y, rad);
        grad.addColorStop(0, `rgba(${ff.rgb}, ${glow * 0.92})`);
        grad.addColorStop(0.35, `rgba(${ff.rgb}, ${glow * 0.3})`);
        grad.addColorStop(1, `rgba(${ff.rgb}, 0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(ff.x, ff.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawRipples(dt) {
      const { ctx } = this;
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.life += dt;
        if (r.life >= r.duration) {
          this.ripples.splice(i, 1);
          continue;
        }
        const t = easeOutCubic(r.life / r.duration);
        const rad = r.radius + (r.maxRadius - r.radius) * t;
        const alpha = (1 - t) * 0.45;

        ctx.strokeStyle = `rgba(${r.rgb}, ${alpha})`;
        ctx.lineWidth = 1.2 * (1 - t * 0.5);
        ctx.beginPath();
        ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    drawParticles(dt) {
      const { ctx, time } = this;
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.98;
        p.vy *= 0.985;

        const ratio = p.life / p.maxLife;
        const flicker = 0.65 + 0.35 * Math.sin(time * 9 + p.twinkle);
        const alpha = Math.sin(ratio * Math.PI) * flicker;

        const grad = ctx.createRadialGradient(p.x, p.y, 0.2, p.x, p.y, p.r * 3.4);
        grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
        grad.addColorStop(0.35, `rgba(${p.rgb}, ${alpha * 0.72})`);
        grad.addColorStop(1, `rgba(${p.rgb}, 0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    loop(now) {
      const dt = Math.min((now - this.lastFrame) / 1000, 0.05);
      this.lastFrame = now;
      this.time += dt;

      if (this.pulseWave > 0) {
        this.pulseWave = Math.max(0, this.pulseWave - dt * 0.75);
      }

      // Occasional serene shooting star in the night sky
      this.nextAutoMeteor -= dt;
      if (this.nextAutoMeteor <= 0) {
        this.spawnMeteor();
        this.nextAutoMeteor = rand(5.5, 11.5);
      }

      this.drawSky();
      this.drawMoon();
      this.drawStars();
      this.drawMeteors(dt);
      this.drawMeadowMist();
      this.drawFlowers(dt);
      this.drawFireflies(dt);
      this.drawRipples(dt);
      this.drawParticles(dt);

      requestAnimationFrame(this.loop);
    }
  }

  window.NightGarden = NightGarden;
})();
