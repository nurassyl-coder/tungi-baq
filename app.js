/**
 * Interactive Flow & Storytelling Controller
 */
(function () {
  const cfg = window.GARDEN_CONFIG || {};
  const scene = document.getElementById("scene");
  const canvas = document.getElementById("garden-canvas");
  const introOverlay = document.getElementById("intro-overlay");
  const introEyebrow = document.getElementById("intro-eyebrow");
  const introTitle = document.getElementById("intro-title");
  const introSubtitle = document.getElementById("intro-subtitle");
  const introCta = document.getElementById("intro-cta");
  const topBar = document.getElementById("top-bar");
  const bloomCountEl = document.getElementById("bloom-count");
  const dockHint = document.getElementById("dock-hint");
  const revealBtn = document.getElementById("reveal-btn");
  const whispersLayer = document.getElementById("whispers-layer");

  const btnBouquet = document.getElementById("btn-bouquet");
  const btnStars = document.getElementById("btn-stars");
  const btnReset = document.getElementById("btn-reset");

  const letterBackdrop = document.getElementById("letter-backdrop");
  const letterClose = document.getElementById("letter-close");
  const letterGreeting = document.getElementById("letter-greeting");
  const letterBody = document.getElementById("letter-body");
  const letterSignature = document.getElementById("letter-signature");
  const btnWish = document.getElementById("btn-wish");
  const btnBackGarden = document.getElementById("btn-back-garden");

  const garden = new window.NightGarden(canvas);

  let started = false;
  let bloomCount = 0;
  let whisperIndex = 0;
  let letterOpen = false;
  let messageUnlocked = false;
  let lastWhisperTime = 0;

  // Populate text from config.js
  function hydrateContent() {
    if (cfg.recipientName && cfg.recipientName.trim()) {
      document.title = `Түнгі бақ — ${cfg.recipientName.trim()} үшін`;
    }

    if (cfg.introEyebrow) introEyebrow.textContent = cfg.introEyebrow;
    if (cfg.introTitleLine1 || cfg.introTitleLine2) {
      introTitle.innerHTML = `${cfg.introTitleLine1 || ""}<br /><em>${cfg.introTitleLine2 || ""}</em>`;
    }
    if (cfg.introSubtitle) introSubtitle.textContent = cfg.introSubtitle;
    if (cfg.introButton) {
      const label = introCta.querySelector(".intro-cta__label");
      if (label) label.textContent = cfg.introButton;
    }

    const letterCfg = cfg.letter || {};
    const trimmedName = (cfg.recipientName || "").trim();
    letterGreeting.textContent = trimmedName
      ? `${letterCfg.greetingPrefix || "Сәлем"}, ${trimmedName}`
      : letterCfg.greetingFallback || "Сәлем, ерекше жан";

    letterBody.innerHTML = "";
    const paragraphs = Array.isArray(letterCfg.paragraphs) ? letterCfg.paragraphs : [];
    paragraphs.forEach((text, i) => {
      const p = document.createElement("p");
      p.textContent = text;
      p.style.transitionDelay = `${0.16 + i * 0.14}s`;
      letterBody.appendChild(p);
    });

    letterSignature.textContent = letterCfg.signature || "";
  }

  function showWhisper(x, y) {
    const whispers = Array.isArray(cfg.whispers) ? cfg.whispers : [];
    if (!whispers.length) return;

    const now = performance.now();
    if (now - lastWhisperTime < 1450) return;
    lastWhisperTime = now;

    const text = whispers[whisperIndex % whispers.length];
    whisperIndex++;

    const el = document.createElement("div");
    el.className = "whisper";
    el.textContent = text;

    // Keep whisper comfortably inside viewport margins
    const safeX = Math.max(130, Math.min(window.innerWidth - 130, x));
    const safeY = Math.max(96, Math.min(window.innerHeight - 150, y - 48));
    el.style.left = `${safeX}px`;
    el.style.top = `${safeY}px`;

    whispersLayer.appendChild(el);
    setTimeout(() => el.remove(), 4300);
  }

  function updateProgressUI() {
    bloomCountEl.textContent = String(bloomCount);
    const threshold = cfg.bloomsToRevealMessage || 5;

    if (bloomCount >= threshold || messageUnlocked) {
      messageUnlocked = true;
      revealBtn.classList.add("is-visible");
      revealBtn.setAttribute("aria-hidden", "false");
      dockHint.classList.remove("is-visible");
    } else if (started) {
      const remaining = threshold - bloomCount;
      dockHint.textContent =
        remaining === 1
          ? "Тағы бір рет бассаң — саған арналған хат ашылады"
          : "Бақ одан әрі гүлдеуі үшін экранды тағы бір-екі рет бас";
      dockHint.classList.add("is-visible");
    }
  }

  function beginExperience(clickX, clickY) {
    if (started) return;
    started = true;

    introOverlay.classList.add("is-hidden");
    topBar.classList.add("is-visible");
    topBar.setAttribute("aria-hidden", "false");

    const startX = clickX ?? window.innerWidth * 0.5;
    const startY = clickY ?? window.innerHeight * 0.48;

    garden.bloomOpeningBouquet(startX, startY);
    bloomCount += 3;
    updateProgressUI();

    setTimeout(() => {
      showWhisper(startX, Math.min(startY, window.innerHeight * 0.44));
    }, 520);

    // Guarantee the message button appears smoothly even if she just watches the blooms
    setTimeout(() => {
      if (!messageUnlocked) {
        messageUnlocked = true;
        updateProgressUI();
      }
    }, 6500);
  }

  function openLetter() {
    letterOpen = true;
    scene.classList.add("is-letter-open");
    letterBackdrop.classList.add("is-open");
    letterBackdrop.setAttribute("aria-hidden", "false");
  }

  function closeLetter() {
    letterOpen = false;
    scene.classList.remove("is-letter-open");
    letterBackdrop.classList.remove("is-open");
    letterBackdrop.setAttribute("aria-hidden", "true");
  }

  // Opening click anywhere on intro screen or CTA button
  introOverlay.addEventListener("click", (e) => {
    const isButton = e.target.closest("#intro-cta");
    const x = isButton ? window.innerWidth * 0.5 : e.clientX;
    const y = isButton ? window.innerHeight * 0.48 : e.clientY;
    beginExperience(x, y);
  });

  // Main garden canvas interactions
  canvas.addEventListener("pointerdown", (e) => {
    if (!started || letterOpen) return;
    garden.setPointer(e.clientX, e.clientY, false);
    garden.plantFlower(e.clientX, e.clientY);
    bloomCount += 1;
    updateProgressUI();
    showWhisper(e.clientX, e.clientY);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (letterOpen) return;
    garden.setPointer(e.clientX, e.clientY, true);
  });

  canvas.addEventListener("pointerleave", () => {
    garden.clearPointer();
  });

  // Top bar & bottom dock buttons
  revealBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    openLetter();
  });

  btnBouquet.addEventListener("click", (e) => {
    e.stopPropagation();
    garden.bloomLushBouquet();
    bloomCount += 5;
    updateProgressUI();
    showWhisper(window.innerWidth * 0.5, window.innerHeight * 0.34);
  });

  btnStars.addEventListener("click", (e) => {
    e.stopPropagation();
    garden.triggerMeteorShower();
  });

  btnReset.addEventListener("click", (e) => {
    e.stopPropagation();
    garden.resetGarden();
    bloomCount = 0;
    bloomCountEl.textContent = "0";
    dockHint.textContent = "Жаңа гүл шоғын өсіру үшін экранның кез келген жерін бас";
    dockHint.classList.add("is-visible");
  });

  // Letter modal controls
  letterClose.addEventListener("click", closeLetter);
  btnBackGarden.addEventListener("click", closeLetter);

  btnWish.addEventListener("click", () => {
    closeLetter();
    setTimeout(() => {
      garden.triggerMeteorShower();
      garden.bloomLushBouquet();
      bloomCount += 5;
      updateProgressUI();
    }, 260);
  });

  letterBackdrop.addEventListener("click", (e) => {
    if (e.target === letterBackdrop) {
      closeLetter();
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && letterOpen) {
      closeLetter();
    }
  });

  hydrateContent();
})();
