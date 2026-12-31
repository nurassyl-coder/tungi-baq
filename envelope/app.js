(() => {
  "use strict";

  const cfg = window.CONFESSION_CONFIG || {};

  // ============================================================
  // 1. GENTLE WEB AUDIO SYNTHESIZER (Zero external assets)
  // ============================================================
  class SoftSound {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    tone(freq, duration = 0.22, type = "sine", volume = 0.08, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    }

    playOpenEnvelope() {
      this.tone(440, 0.28, "triangle", 0.06, 0);
      this.tone(554.37, 0.3, "triangle", 0.06, 0.09);
      this.tone(659.25, 0.42, "sine", 0.07, 0.18);
    }

    playPop() {
      this.tone(587.33, 0.16, "sine", 0.06, 0);
      this.tone(880, 0.22, "sine", 0.055, 0.06);
    }

    playOverflow() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => this.tone(n, 0.26, "triangle", 0.06, idx * 0.07));
    }

    playDodge() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(590, now + 0.11);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.06, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    }

    playCelebrate() {
      const chord = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
      chord.forEach((n, idx) => {
        this.tone(n, 0.55, "triangle", 0.065, idx * 0.075);
      });
    }

    playSelect() {
      this.tone(659.25, 0.15, "sine", 0.05, 0);
      this.tone(783.99, 0.2, "sine", 0.05, 0.06);
    }
  }

  const sound = new SoftSound();

  // ============================================================
  // 2. AMBIENT FLOATING HEARTS / PETALS CANVAS + FX CONFETTI
  // ============================================================
  const bgCanvas = document.getElementById("bg-canvas");
  const bgCtx = bgCanvas.getContext("2d");
  const fxCanvas = document.getElementById("fx-canvas");
  const fxCtx = fxCanvas.getContext("2d");

  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resizeCanvases() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    [bgCanvas, fxCanvas].forEach((c) => {
      c.width = Math.floor(viewW * dpr);
      c.height = Math.floor(viewH * dpr);
    });
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvases();
  window.addEventListener("resize", resizeCanvases);

  // Soft background floating petals & tiny hearts
  const ambientParticles = Array.from({ length: 24 }, () => ({
    x: Math.random() * viewW,
    y: Math.random() * viewH,
    size: 5 + Math.random() * 8,
    vy: 0.25 + Math.random() * 0.45,
    vx: (Math.random() - 0.5) * 0.35,
    wobble: Math.random() * Math.PI * 2,
    wobbleSpeed: 0.01 + Math.random() * 0.015,
    rot: Math.random() * Math.PI * 2,
    vRot: (Math.random() - 0.5) * 0.015,
    isHeart: Math.random() > 0.45,
    alpha: 0.16 + Math.random() * 0.22,
    color: ["#F39EB4", "#F9C6D2", "#F4C998", "#E97A98"][Math.floor(Math.random() * 4)]
  }));

  function drawMiniHeart(ctx, x, y, size, rot, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    const s = size * 0.55;
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(-s, -s * 0.45, -s * 1.15, s * 0.75, 0, s * 1.45);
    ctx.bezierCurveTo(s * 1.15, s * 0.75, s, -s * 0.45, 0, s * 0.35);
    ctx.fill();
    ctx.restore();
  }

  // Confetti / Heart Burst Engine
  const fxParticles = [];
  const confettiPalette = ["#DF486B", "#F586A2", "#F6C270", "#FF9EB5", "#FFFFFF", "#D4375C", "#FDE0A6"];

  function spawnBurst(originX, originY, count = 48, power = 1) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = (2.8 + Math.random() * 7.2) * power;
      fxParticles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.2 * power,
        gravity: 0.14 + Math.random() * 0.07,
        drag: 0.985,
        size: 6 + Math.random() * 7,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.2,
        shape: Math.random() > 0.42 ? "heart" : "ribbon",
        color: confettiPalette[Math.floor(Math.random() * confettiPalette.length)],
        life: 1,
        decay: 0.008 + Math.random() * 0.007
      });
    }
  }

  function launchCelebrationFireworks() {
    spawnBurst(viewW * 0.5, viewH * 0.42, 75, 1.25);
    setTimeout(() => spawnBurst(viewW * 0.22, viewH * 0.35, 46, 1.05), 220);
    setTimeout(() => spawnBurst(viewW * 0.78, viewH * 0.35, 46, 1.05), 420);
    setTimeout(() => spawnBurst(viewW * 0.5, viewH * 0.28, 55, 1.15), 720);
  }

  function animateCanvases() {
    // 1. Background floating elements
    bgCtx.clearRect(0, 0, viewW, viewH);
    for (const p of ambientParticles) {
      p.wobble += p.wobbleSpeed;
      p.y -= p.vy;
      p.x += p.vx + Math.sin(p.wobble) * 0.35;
      p.rot += p.vRot;

      if (p.y < -25) {
        p.y = viewH + 20;
        p.x = Math.random() * viewW;
      }
      if (p.x < -25) p.x = viewW + 20;
      if (p.x > viewW + 25) p.x = -20;

      if (p.isHeart) {
        drawMiniHeart(bgCtx, p.x, p.y, p.size, p.rot, p.color, p.alpha);
      } else {
        bgCtx.save();
        bgCtx.translate(p.x, p.y);
        bgCtx.rotate(p.rot);
        bgCtx.globalAlpha = p.alpha;
        bgCtx.fillStyle = p.color;
        bgCtx.beginPath();
        bgCtx.ellipse(0, 0, p.size * 0.6, p.size * 0.32, 0, 0, Math.PI * 2);
        bgCtx.fill();
        bgCtx.restore();
      }
    }

    // 2. Foreground confetti & hearts
    if (fxParticles.length > 0) {
      fxCtx.clearRect(0, 0, viewW, viewH);
      for (let i = fxParticles.length - 1; i >= 0; i--) {
        const p = fxParticles[i];
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        p.life -= p.decay;

        if (p.life <= 0 || p.y > viewH + 40) {
          fxParticles.splice(i, 1);
          continue;
        }

        const alpha = Math.min(1, p.life * 1.4);
        if (p.shape === "heart") {
          drawMiniHeart(fxCtx, p.x, p.y, p.size, p.rot, p.color, alpha);
        } else {
          fxCtx.save();
          fxCtx.translate(p.x, p.y);
          fxCtx.rotate(p.rot);
          fxCtx.globalAlpha = alpha;
          fxCtx.fillStyle = p.color;
          fxCtx.fillRect(-p.size * 0.5, -p.size * 0.25, p.size, p.size * 0.5);
          fxCtx.restore();
        }
      }
    } else {
      fxCtx.clearRect(0, 0, viewW, viewH);
    }

    requestAnimationFrame(animateCanvases);
  }
  requestAnimationFrame(animateCanvases);

  // ============================================================
  // 3. HYDRATE CONTENT FROM CONFIG.JS
  // ============================================================
  const herName = (cfg.herName || "").trim();
  const myName = (cfg.myName || "").trim();

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el && value !== undefined && value !== null) {
      el.textContent = value;
    }
  }

  function hydrateConfig() {
    if (herName) {
      document.title = `Для тебя, ${herName}`;
    }

    // Act 1
    setText("env-eyebrow", cfg.envelope?.eyebrow);
    setText("env-note", cfg.envelope?.note);
    const titlePrefix = cfg.envelope?.titlePrefix || "Для тебя";
    setText("env-letter-title", herName ? `${titlePrefix}, ${herName}` : titlePrefix);
    setText("env-hint", cfg.envelope?.hint);

    // Act 2
    setText("surprises-heading", cfg.surprises?.heading);
    setText("surprises-subheading", cfg.surprises?.subheading);

    setText("card1-badge", cfg.surprises?.card1?.badge);
    setText("card1-front-title", cfg.surprises?.card1?.frontTitle);
    setText("card1-front-hint", cfg.surprises?.card1?.frontHint);
    setText("card1-reveal-title", cfg.surprises?.card1?.revealTitle);
    setText("card1-reveal-text", cfg.surprises?.card1?.revealText);

    setText("card2-badge", cfg.surprises?.card2?.badge);
    setText("card2-instruction", cfg.surprises?.card2?.instruction);
    setText("card2-hidden-title", cfg.surprises?.card2?.hiddenTitle);
    setText("card2-hidden-text", cfg.surprises?.card2?.hiddenText);

    setText("card3-badge", cfg.surprises?.card3?.badge);
    setText("card3-question", cfg.surprises?.card3?.question);
    setText("card3-hint", cfg.surprises?.card3?.hint);
    setText("card3-overflow", cfg.surprises?.card3?.overflowText);

    setText("btn-to-confession-text", cfg.surprises?.continueButton);

    // Act 3
    setText("confession-badge", cfg.confession?.badge);
    const leadText = herName
      ? `${herName}, ${(cfg.confession?.lead || "").charAt(0).toLowerCase()}${(cfg.confession?.lead || "").slice(1)}`
      : cfg.confession?.lead;
    setText("confession-lead", leadText);
    setText("confession-statement", cfg.confession?.statement);
    setText("confession-question", cfg.confession?.question);
    setText("btn-yes-text", cfg.confession?.yesButton);
    setText("btn-no-text", cfg.confession?.noButton);

    // Act 4
    setText("celebration-badge", cfg.celebration?.badge);
    setText("celebration-title", herName ? `${herName}, ты сделала меня самым счастливым!` : cfg.celebration?.title);

    const letterEl = document.getElementById("celebration-letter");
    if (letterEl && Array.isArray(cfg.celebration?.letter)) {
      letterEl.innerHTML = "";
      cfg.celebration.letter.forEach((p) => {
        const para = document.createElement("p");
        para.textContent = p;
        letterEl.appendChild(para);
      });
    }

    setText("date-section-title", cfg.celebration?.dateSectionTitle);
    setText("date-section-hint", cfg.celebration?.dateSectionHint);
    setText("ticket-header", cfg.celebration?.ticketHeader);
    setText("ticket-footer", cfg.celebration?.ticketFooter);
    setText("btn-copy-text", cfg.celebration?.copyButton);
    setText("btn-confetti-text", cfg.celebration?.replayConfettiButton);

    const ticketNamesEl = document.getElementById("ticket-names");
    if (ticketNamesEl) {
      if (herName && myName) {
        ticketNamesEl.textContent = `${herName} + ${myName} · Самое тёплое свидание`;
      } else if (herName) {
        ticketNamesEl.textContent = `Персонально для тебя, ${herName}`;
      } else {
        ticketNamesEl.textContent = "Приглашение на самое тёплое свидание";
      }
    }
  }
  hydrateConfig();

  // ============================================================
  // 4. STAGE NAVIGATION & TOPBAR CONTROLS
  // ============================================================
  const stages = [
    document.getElementById("stage-envelope"),
    document.getElementById("stage-surprises"),
    document.getElementById("stage-confession"),
    document.getElementById("stage-celebration")
  ];
  const stepDots = Array.from(document.querySelectorAll(".step-dot"));
  let currentStageIndex = 0;

  function updateStepDots(index) {
    stepDots.forEach((dot, i) => {
      dot.classList.toggle("is-active", i === index);
      dot.classList.toggle("is-done", i < index);
    });
  }

  function goToStage(nextIndex) {
    if (nextIndex === currentStageIndex || !stages[nextIndex]) return;
    const prevStage = stages[currentStageIndex];
    const nextStage = stages[nextIndex];

    prevStage.classList.add("is-leaving");
    setTimeout(() => {
      prevStage.classList.remove("is-active", "is-leaving");
      nextStage.classList.add("is-active");
      currentStageIndex = nextIndex;
      updateStepDots(nextIndex);
      window.scrollTo({ top: 0, behavior: "smooth" });

      if (nextIndex === 1) {
        // Initialize scratch card once Act 2 is laid out and visible
        requestAnimationFrame(() => initScratchCard());
      }
      if (nextIndex === 3) {
        launchCelebrationFireworks();
      }
    }, 320);
  }

  // Sound toggle button
  const soundToggle = document.getElementById("sound-toggle");
  soundToggle.addEventListener("click", () => {
    sound.muted = !sound.muted;
    soundToggle.classList.toggle("is-muted", sound.muted);
    if (!sound.muted) {
      sound.playSelect();
    }
  });

  // ============================================================
  // 5. ACT 1: ENVELOPE OPENING
  // ============================================================
  const envelopeTrigger = document.getElementById("envelope-trigger");
  const envelopeEl = document.getElementById("envelope");
  let envelopeOpened = false;

  function openEnvelope() {
    if (envelopeOpened) return;
    envelopeOpened = true;
    envelopeEl.classList.add("is-opening");
    sound.playOpenEnvelope();

    const rect = envelopeEl.getBoundingClientRect();
    spawnBurst(rect.left + rect.width / 2, rect.top + rect.height * 0.48, 30, 0.85);

    setTimeout(() => {
      goToStage(1);
    }, 950);
  }

  envelopeTrigger.addEventListener("click", openEnvelope);
  envelopeTrigger.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openEnvelope();
    }
  });

  // ============================================================
  // 6. ACT 2: 3 MINI-SURPRISES
  // ============================================================
  const unlockedSurprises = new Set();
  const progressChip = document.getElementById("surprise-progress");
  const progressText = document.getElementById("surprise-count-text");
  const btnToConfession = document.getElementById("btn-to-confession");

  function markSurpriseUnlocked(num, sourceEl) {
    if (unlockedSurprises.has(num)) return;
    unlockedSurprises.add(num);

    if (sourceEl) {
      sourceEl.classList.add("is-unlocked");
      const r = sourceEl.getBoundingClientRect();
      spawnBurst(r.left + r.width / 2, r.top + r.height / 2, 22, 0.72);
    }

    const count = unlockedSurprises.size;
    progressText.textContent = count === 3 ? "Все 3 секрета открыты ✓" : `${count} из 3 открыто`;

    if (count === 3) {
      progressChip.classList.add("is-complete");
      btnToConfession.disabled = false;
      setTimeout(() => {
        btnToConfession.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 280);
    }
  }

  // --- Surprise 1: Flip Card ---
  const card1 = document.getElementById("card-1");
  function flipCard1() {
    const flipped = card1.classList.toggle("is-flipped");
    card1.setAttribute("aria-pressed", String(flipped));
    sound.playPop();
    if (flipped) {
      markSurpriseUnlocked(1, card1);
    }
  }
  card1.addEventListener("click", flipCard1);
  card1.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      flipCard1();
    }
  });

  // --- Surprise 2: Real Canvas Scratch-Off Card ---
  const card2 = document.getElementById("card-2");
  const scratchCanvas = document.getElementById("scratch-canvas");
  const scratchSkipBtn = document.getElementById("scratch-skip-btn");
  const scratchCtx = scratchCanvas.getContext("2d", { willReadFrequently: true });
  let scratchInitialized = false;
  let scratchCleared = false;
  let isScratching = false;
  let lastScratchPoint = null;
  let scratchCheckCounter = 0;

  function drawScratchFoil() {
    const box = document.getElementById("scratch-box");
    const rect = box.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    scratchCanvas.width = Math.floor(rect.width);
    scratchCanvas.height = Math.floor(rect.height);

    const w = scratchCanvas.width;
    const h = scratchCanvas.height;

    scratchCtx.globalCompositeOperation = "source-over";
    const grad = scratchCtx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#E7C5CE");
    grad.addColorStop(0.45, "#F3D7C4");
    grad.addColorStop(0.75, "#E4BAC7");
    grad.addColorStop(1, "#D8A4B5");
    scratchCtx.fillStyle = grad;
    scratchCtx.fillRect(0, 0, w, h);

    // Diagonal metallic shimmer stripes
    scratchCtx.strokeStyle = "rgba(255, 255, 255, 0.25)";
    scratchCtx.lineWidth = 14;
    for (let x = -h; x < w + h; x += 38) {
      scratchCtx.beginPath();
      scratchCtx.moveTo(x, 0);
      scratchCtx.lineTo(x + h, h);
      scratchCtx.stroke();
    }

    // Subtle sparkle dots
    scratchCtx.fillStyle = "rgba(255, 255, 255, 0.55)";
    for (let i = 0; i < 22; i++) {
      const sx = ((i * 73) % w);
      const sy = ((i * 41) % h);
      scratchCtx.beginPath();
      scratchCtx.arc(sx, sy, 1.8, 0, Math.PI * 2);
      scratchCtx.fill();
    }

    // Friendly prompt inside the foil
    scratchCtx.fillStyle = "#6F4352";
    scratchCtx.font = "700 15px Manrope, sans-serif";
    scratchCtx.textAlign = "center";
    scratchCtx.textBaseline = "middle";
    scratchCtx.fillText("✨ Сотри меня ✨", w / 2, h / 2);
  }

  function initScratchCard() {
    if (scratchCleared) return;
    drawScratchFoil();
    scratchInitialized = true;
  }

  window.addEventListener("resize", () => {
    if (currentStageIndex === 1 && !scratchCleared && scratchInitialized) {
      drawScratchFoil();
    }
  });

  function getScratchPos(e) {
    const rect = scratchCanvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * scratchCanvas.width,
      y: ((clientY - rect.top) / rect.height) * scratchCanvas.height
    };
  }

  function scratchAt(pt) {
    if (scratchCleared) return;
    scratchCtx.globalCompositeOperation = "destination-out";
    scratchCtx.lineCap = "round";
    scratchCtx.lineJoin = "round";
    scratchCtx.lineWidth = 36;

    scratchCtx.beginPath();
    if (lastScratchPoint) {
      scratchCtx.moveTo(lastScratchPoint.x, lastScratchPoint.y);
      scratchCtx.lineTo(pt.x, pt.y);
      scratchCtx.stroke();
    } else {
      scratchCtx.arc(pt.x, pt.y, 18, 0, Math.PI * 2);
      scratchCtx.fill();
    }
    lastScratchPoint = pt;

    scratchCheckCounter++;
    if (scratchCheckCounter % 6 === 0) {
      checkScratchProgress();
    }
  }

  function checkScratchProgress() {
    if (scratchCleared || scratchCanvas.width === 0) return;
    const data = scratchCtx.getImageData(0, 0, scratchCanvas.width, scratchCanvas.height).data;
    let cleared = 0;
    let total = 0;
    // Sample every 6th pixel for fast performance
    for (let i = 3; i < data.length; i += 24) {
      total++;
      if (data[i] < 128) cleared++;
    }
    if (total > 0 && cleared / total >= 0.38) {
      completeScratch();
    }
  }

  function completeScratch() {
    if (scratchCleared) return;
    scratchCleared = true;
    scratchCanvas.classList.add("is-cleared");
    scratchSkipBtn.style.display = "none";
    const card2Badge = document.getElementById("card2-badge");
    if (card2Badge) {
      card2Badge.textContent = "Открыто ✓";
      card2Badge.classList.add("card-badge--done");
    }
    const card2Instruction = document.getElementById("card2-instruction");
    if (card2Instruction) {
      card2Instruction.style.display = "none";
    }
    sound.playPop();
    markSurpriseUnlocked(2, card2);
  }

  scratchCanvas.addEventListener("pointerdown", (e) => {
    if (scratchCleared) return;
    isScratching = true;
    lastScratchPoint = null;
    scratchCanvas.setPointerCapture?.(e.pointerId);
    scratchAt(getScratchPos(e));
  });

  scratchCanvas.addEventListener("pointermove", (e) => {
    if (!isScratching || scratchCleared) return;
    scratchAt(getScratchPos(e));
  });

  const endScratch = () => {
    if (isScratching) {
      isScratching = false;
      lastScratchPoint = null;
      checkScratchProgress();
    }
  };
  scratchCanvas.addEventListener("pointerup", endScratch);
  scratchCanvas.addEventListener("pointercancel", endScratch);
  scratchSkipBtn.addEventListener("click", completeScratch);

  // --- Surprise 3: Broken Heart-O-Meter Slider ---
  const card3 = document.getElementById("card-3");
  const loveSlider = document.getElementById("love-slider");
  const meterValue = document.getElementById("meter-value");
  const meterMaxLabel = document.getElementById("meter-max-label");
  const meterOverflowMsg = document.getElementById("card3-overflow");
  let meterBroken = false;

  function triggerMeterOverflow() {
    if (meterBroken) return;
    meterBroken = true;
    loveSlider.value = "100";
    loveSlider.disabled = true;

    card3.classList.add("is-shaking");
    sound.playOverflow();

    const frames = ["100%", "280%", "999%", "∞ ♥"];
    frames.forEach((label, idx) => {
      setTimeout(() => {
        meterValue.textContent = label;
        if (idx === frames.length - 1) {
          meterValue.classList.add("is-overflow");
          meterMaxLabel.textContent = "∞ ♥";
          meterOverflowMsg.classList.add("is-visible");
          const card3Badge = document.getElementById("card3-badge");
          if (card3Badge) {
            card3Badge.textContent = "Открыто ✓";
            card3Badge.classList.add("card-badge--done");
          }
          markSurpriseUnlocked(3, card3);
        }
      }, idx * 140);
    });
  }

  loveSlider.addEventListener("input", () => {
    if (meterBroken) return;
    const val = Number(loveSlider.value);
    meterValue.textContent = `${val}%`;
    if (val >= 88) {
      triggerMeterOverflow();
    }
  });

  btnToConfession.addEventListener("click", () => {
    sound.playPop();
    goToStage(2);
  });

  // ============================================================
  // 7. ACT 3: CONFESSION + RUNAWAY "NO" BUTTON + REACTIVE MASCOT
  // ============================================================
  const mascot = document.getElementById("mascot");
  const mascotBubble = document.getElementById("mascot-bubble");
  const mascotBubbleText = document.getElementById("mascot-bubble-text");
  const choiceArena = document.getElementById("choice-arena");
  const btnYes = document.getElementById("btn-yes");
  const btnNo = document.getElementById("btn-no");
  const btnNoText = document.getElementById("btn-no-text");

  const dodgeMessages = Array.isArray(cfg.confession?.dodgeMessages) && cfg.confession.dodgeMessages.length
    ? cfg.confession.dodgeMessages
    : [
        "Ой, кажется, палец соскользнул? 🥺",
        "Кнопка сама убегает! 😌",
        "Попробуй нажать «Да» ✨"
      ];

  const moods = ["mood-surprised", "mood-pout", "mood-pleading", "mood-surprised", "mood-pleading", "mood-pout", "mood-pleading"];
  let dodgeCount = 0;
  let lastDodgeTime = 0;
  let noSurrendered = false;

  function setMascotMood(moodClass) {
    mascot.classList.remove("mood-hopeful", "mood-surprised", "mood-pout", "mood-pleading", "mood-ecstatic");
    mascot.classList.add(moodClass);
  }

  function updateSpeech(text) {
    mascotBubbleText.textContent = text;
    mascotBubble.classList.remove("is-popping");
    void mascotBubble.offsetWidth; // restart animation
    mascotBubble.classList.add("is-popping");
  }

  function rectsOverlap(a, b, margin = 24) {
    return !(
      a.right + margin < b.left ||
      a.left - margin > b.right ||
      a.bottom + margin < b.top ||
      a.top - margin > b.bottom
    );
  }

  function dodgeNoButton(e) {
    if (noSurrendered) return;
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    const now = Date.now();
    if (now - lastDodgeTime < 160) return;
    lastDodgeTime = now;

    // After exhausting all playful messages, the button hilariously surrenders!
    if (dodgeCount >= dodgeMessages.length) {
      noSurrendered = true;
      btnYes.style.transform = "";
      btnNo.classList.remove("is-floating");
      btnNo.style.left = "";
      btnNo.style.top = "";
      if (btnNo.parentElement !== choiceArena) {
        choiceArena.appendChild(btnNo);
      }
      btnNo.classList.add("is-surrendered");
      btnNoText.textContent = cfg.confession?.surrenderLabel || "Ладно, я согласна 😉";
      setMascotMood("mood-ecstatic");
      updateSpeech("Вот это правильное решение! Жми скорее 🤍");
      sound.playPop();
      return;
    }

    const msg = dodgeMessages[dodgeCount];
    const mood = moods[dodgeCount % moods.length];
    dodgeCount++;

    sound.playDodge();
    setMascotMood(mood);
    updateSpeech(msg);

    // Gently grow the "Yes" button to make it extra inviting (capped cleanly)
    const yesScale = 1 + Math.min(dodgeCount, 6) * 0.055;
    btnYes.style.transform = `scale(${yesScale.toFixed(3)})`;

    // Detach "No" button into document.body so position:fixed is strictly viewport-relative
    const currentRect = btnNo.getBoundingClientRect();
    const btnW = Math.ceil(currentRect.width || 110);
    const btnH = Math.ceil(currentRect.height || 50);

    if (!btnNo.classList.contains("is-floating")) {
      document.body.appendChild(btnNo);
      btnNo.style.left = `${Math.round(currentRect.left)}px`;
      btnNo.style.top = `${Math.round(currentRect.top)}px`;
      btnNo.classList.add("is-floating");
      void btnNo.offsetWidth;
    }

    const pad = 24;
    const topSafe = 80;
    const maxX = Math.max(pad, window.innerWidth - btnW - pad);
    const maxY = Math.max(topSafe, window.innerHeight - btnH - pad);
    const yesRect = btnYes.getBoundingClientRect();

    let bestX = Math.min(Math.max(pad, currentRect.left), maxX);
    let bestY = Math.min(Math.max(topSafe, currentRect.top), maxY);
    let bestScore = -Infinity;

    for (let i = 0; i < 36; i++) {
      const candX = pad + Math.random() * (maxX - pad);
      const candY = topSafe + Math.random() * (maxY - topSafe);
      const candRect = { left: candX, top: candY, right: candX + btnW, bottom: candY + btnH };

      if (rectsOverlap(candRect, yesRect, 30)) continue;

      const distFromPrev = Math.hypot(candX - currentRect.left, candY - currentRect.top);
      const score = Math.min(distFromPrev, 320) + Math.random() * 45;
      if (score > bestScore) {
        bestScore = score;
        bestX = candX;
        bestY = candY;
      }
    }

    bestX = Math.min(Math.max(pad, bestX), maxX);
    bestY = Math.min(Math.max(topSafe, bestY), maxY);
    btnNo.style.left = `${Math.round(bestX)}px`;
    btnNo.style.top = `${Math.round(bestY)}px`;
  }

  // Desktop hover + click & Mobile touch support
  btnNo.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "mouse") {
      dodgeNoButton(e);
    }
  });
  btnNo.addEventListener("pointerdown", (e) => {
    if (!noSurrendered) {
      dodgeNoButton(e);
    }
  });
  btnNo.addEventListener("click", (e) => {
    if (noSurrendered) {
      acceptConfession();
    } else {
      dodgeNoButton(e);
    }
  });

  // Keep floating "No" button inside viewport if screen resizes
  window.addEventListener("resize", () => {
    if (btnNo.classList.contains("is-floating") && currentStageIndex === 2) {
      const r = btnNo.getBoundingClientRect();
      const clampedX = Math.min(Math.max(16, r.left), Math.max(16, window.innerWidth - r.width - 16));
      const clampedY = Math.min(Math.max(74, r.top), Math.max(74, window.innerHeight - r.height - 16));
      btnNo.style.left = `${clampedX}px`;
      btnNo.style.top = `${clampedY}px`;
    }
  });

  // Accept Confession ("YES!")
  let accepted = false;
  function acceptConfession() {
    if (accepted) return;
    accepted = true;

    // Clean up floating No button before transitioning
    btnNo.classList.remove("is-floating");
    btnNo.style.left = "";
    btnNo.style.top = "";
    if (btnNo.parentElement !== choiceArena) {
      choiceArena.appendChild(btnNo);
    }

    setMascotMood("mood-ecstatic");
    updateSpeech("Ураааа! Я самый счастливый человек прямо сейчас!! 🤍✨");
    sound.playCelebrate();

    const r = btnYes.getBoundingClientRect();
    spawnBurst(r.left + r.width / 2, r.top + r.height / 2, 65, 1.15);

    setTimeout(() => {
      goToStage(3);
    }, 680);
  }

  btnYes.addEventListener("click", acceptConfession);

  // ============================================================
  // 8. ACT 4: DATE PICKER, GOLDEN TICKET & CLIPBOARD REPLY
  // ============================================================
  const dateGrid = document.getElementById("date-grid");
  const goldenTicket = document.getElementById("golden-ticket");
  const ticketIcon = document.getElementById("ticket-icon");
  const ticketChoice = document.getElementById("ticket-choice");
  const btnCopyReply = document.getElementById("btn-copy-reply");
  const btnMoreConfetti = document.getElementById("btn-more-confetti");
  const toastEl = document.getElementById("toast");

  const dateOptions = Array.isArray(cfg.celebration?.dateOptions) ? cfg.celebration.dateOptions : [];
  let selectedDate = dateOptions[0] || { icon: "☕", title: "Кофе и прогулка" };

  function updateTicket(option, animate = true) {
    selectedDate = option;
    ticketIcon.textContent = option.icon;
    ticketChoice.textContent = option.title;

    if (animate) {
      goldenTicket.classList.remove("is-updated");
      void goldenTicket.offsetWidth;
      goldenTicket.classList.add("is-updated");
    }
  }

  function renderDateOptions() {
    dateGrid.innerHTML = "";
    dateOptions.forEach((opt, idx) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = `date-card${idx === 0 ? " is-selected" : ""}`;
      card.innerHTML = `
        <span class="date-card__check" aria-hidden="true">✓</span>
        <span class="date-card__icon" aria-hidden="true">${opt.icon}</span>
        <span class="date-card__title">${opt.title}</span>
        <span class="date-card__desc">${opt.desc}</span>
      `;
      card.addEventListener("click", () => {
        dateGrid.querySelectorAll(".date-card").forEach((c) => c.classList.remove("is-selected"));
        card.classList.add("is-selected");
        sound.playSelect();
        updateTicket(opt, true);
        const r = card.getBoundingClientRect();
        spawnBurst(r.left + r.width / 2, r.top + r.height / 2, 18, 0.7);
      });
      dateGrid.appendChild(card);
    });

    if (dateOptions[0]) {
      updateTicket(dateOptions[0], false);
    }
  }
  renderDateOptions();

  // Toast helper
  let toastTimer = null;
  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 3200);
  }

  btnCopyReply.addEventListener("click", async () => {
    const replyText = `Я сказала ДА! 🤍 Выбираю наш вариант свидания: ${selectedDate.icon} ${selectedDate.title}. Жду приглашения ✨`;
    let copied = false;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(replyText);
        copied = true;
      }
    } catch (_) {
      copied = false;
    }

    if (!copied) {
      const area = document.createElement("textarea");
      area.value = replyText;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.focus();
      area.select();
      try {
        copied = document.execCommand("copy");
      } catch (_) {
        copied = false;
      }
      document.body.removeChild(area);
    }

    sound.playPop();
    const r = btnCopyReply.getBoundingClientRect();
    spawnBurst(r.left + r.width / 2, r.top, 28, 0.85);
    showToast(copied ? (cfg.celebration?.copiedFeedback || "Скопировано! Отправь мне это сообщение 💌") : replyText);
  });

  btnMoreConfetti.addEventListener("click", () => {
    sound.playCelebrate();
    launchCelebrationFireworks();
  });
})();
