(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // --- Customize this section (trend-style) ---
  const CONFIG = {
    // Put direct GIF/image links here (ending in .gif/.png/.jpg works best)
    // Keep the original GIFs (only replace the 2 problematic steps)
    defaultGifUrl: "https://media.giphy.com/media/3oriO0OEd9QIDdllqo/giphy.gif",
    yesGifUrl: "https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif",
    // Fallback (only used if a GIF URL errors)
    fallbackGifUrl: "https://cataas.com/cat/gif",
    fallbackYesGifUrl: "https://cataas.com/cat/gif/says/YAY!%20%F0%9F%92%96",

    // The main question text changes each time they try to press "No"
    questionPhrases: [
      "Will you be my Valentine?",
      "Are you sure?? 🥺",
      "Pretty pleaseeee 💗",
      "I’ll be extra nice 😌",
      "I’ll bring snacks 🍫",
      "Okay okay… last chance 😳",
      "Say yes and I’ll do a happy dance 💃",
      "Final final… will you be my Valentine? 💘",
    ],

    // Optional: change the GIF as the "No" attempts increase (same index as questionPhrases)
    // If you leave this empty, it will just use defaultGifUrl always.
    stepGifUrls: [
      "https://media.giphy.com/media/3oriO0OEd9QIDdllqo/giphy.gif",
      "https://media.giphy.com/media/MDJ9IbxxvDUQM/giphy.gif",
      "https://media.giphy.com/media/VbnUQpnihPSIgIXuZv/giphy.gif",
      "./assets/step-3.gif",
      "https://media.giphy.com/media/L2z7dnOduqEow/giphy.gif",
      "./assets/step-5.gif",
      "https://media.giphy.com/media/MDJ9IbxxvDUQM/giphy.gif",
      "https://media.giphy.com/media/VbnUQpnihPSIgIXuZv/giphy.gif",
    ],

    // The NO button text changes too (like the trend)
    noButtonPhrases: [
      "No",
      "Are you sure?",
      "Really??",
      "Wait…",
      "Please?",
      "Don’t do this 😭",
      "I’m gonna cry",
      "Okay fine… yes 😌",
    ],

    // Optional subtitle under the question
    subtitleTemplate: ({ theirName, yourName }) => {
      const who = theirName ? theirName : "cutie";
      const from = yourName ? `— from ${yourName}` : "";
      return `Hey ${who}… I have a tiny question for you ${from}`.trim();
    },

    yesTitle: "YAYYYYY! 💘",
    yesSubtitleTemplate: ({ theirName }) => {
      const who = theirName ? theirName : "my favorite person";
      return `Okay ${who}… it’s official. You’re my Valentine 🥹💖`;
    },
  };

  const screens = $$(".screen");
  const soundBtn = $("#soundBtn");
  const startBtn = $("#startBtn");
  const theirNameEl = $("#theirName");
  const yourNameEl = $("#yourName");

  const bigQuestion = $("#bigQuestion");
  const askGif = $("#askGif");
  const yesGif = $("#yesGif");
  const stage = $("#buttonStage");
  const yesBtn = $("#yesBtn");
  const noBtn = $("#noBtn");

  const yesTitleEl = $('.screen[data-screen="yes"] .title');
  const summary = $("#summary");
  const certificate = $("#certificate");
  const copyBtn = $("#copyBtn");
  const resetBtn = $("#resetBtn");
  const toast = $("#toast");

  const confettiCanvas = $("#confetti");
  const ctx = confettiCanvas.getContext("2d");

  const state = {
    screen: "intro",
    names: { their: "", yours: "" },
    soundOn: false,
    noCount: 0,
    yesBoost: 0,
    step: 0,
  };

  // --- Sound (tiny + optional) ---
  let audioCtx = null;
  function beep(type = "sine", freq = 660, durMs = 90) {
    if (!state.soundOn) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.value = 0.04;
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start();
      setTimeout(() => {
        o.stop();
        o.disconnect();
        g.disconnect();
      }, durMs);
    } catch (_) {
      // ignore
    }
  }

  function showScreen(name) {
    state.screen = name;
    screens.forEach((el) => {
      const is = el.dataset.screen === name;
      el.hidden = !is;
    });
    toast.textContent = "";
  }

  function readNames() {
    const clean = (s) => (s || "").trim().replace(/\s+/g, " ");
    state.names.their = clean(theirNameEl?.value);
    state.names.yours = clean(yourNameEl?.value);
  }

  function theirNameOr(defaultStr) {
    return state.names.their ? state.names.their : defaultStr;
  }

  function safeSetGif(imgEl, url, fallbackUrl) {
    if (!imgEl) return;
    imgEl.hidden = !url;
    if (!url) return;
    imgEl.onerror = () => {
      if (fallbackUrl && imgEl.src !== fallbackUrl) imgEl.src = fallbackUrl;
    };
    imgEl.src = url;
  }

  function resetNoButtonPosition() {
    noBtn.style.position = "";
    noBtn.style.left = "";
    noBtn.style.top = "";
  }

  function renderAsk() {
    readNames();
    resetNoButtonPosition();
    const i = Math.min(state.step, CONFIG.questionPhrases.length - 1);
    const q = CONFIG.questionPhrases[i];
    bigQuestion.textContent = q;
    const gif = CONFIG.stepGifUrls?.[i] || CONFIG.defaultGifUrl;
    safeSetGif(askGif, gif, CONFIG.fallbackGifUrl);
    noBtn.textContent = CONFIG.noButtonPhrases[Math.min(state.noCount, CONFIG.noButtonPhrases.length - 1)];
    // Show YES only on the initial screen (trend requested)
    if (yesBtn) yesBtn.hidden = state.step !== 0;
  }

  function renderNoStep() {
    resetNoButtonPosition();
    const i = Math.min(state.step, CONFIG.questionPhrases.length - 1);
    const j = Math.min(state.noCount, CONFIG.noButtonPhrases.length - 1);
    bigQuestion.textContent = CONFIG.questionPhrases[i];
    noBtn.textContent = CONFIG.noButtonPhrases[j];
    const gif = CONFIG.stepGifUrls?.[i] || CONFIG.defaultGifUrl;
    safeSetGif(askGif, gif, CONFIG.fallbackGifUrl);
  }

  function setSound(on) {
    state.soundOn = !!on;
    soundBtn.setAttribute("aria-pressed", String(state.soundOn));
    soundBtn.textContent = `Sound: ${state.soundOn ? "On" : "Off"}`;
    if (state.soundOn) beep("triangle", 740, 70);
  }

  // --- No button antics ---
  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function placeNoButtonRandom() {
    // If already absolute, keep it. Otherwise convert on first move.
    if (getComputedStyle(noBtn).position !== "absolute") {
      noBtn.style.position = "absolute";
    }

    // Keep the button fully inside the stage so it never gets cut off.
    const cs = getComputedStyle(stage);
    const pl = parseFloat(cs.paddingLeft) || 0;
    const pr = parseFloat(cs.paddingRight) || 0;
    const pt = parseFloat(cs.paddingTop) || 0;
    const pb = parseFloat(cs.paddingBottom) || 0;
    const safe = 10;

    const w = stage.clientWidth;
    const h = stage.clientHeight;
    const bw = noBtn.offsetWidth;
    const bh = noBtn.offsetHeight;

    let minX = pl + safe;
    let maxX = w - pr - bw - safe;
    let minY = pt + safe;
    let maxY = h - pb - bh - safe;

    if (maxX < minX) maxX = minX;
    if (maxY < minY) maxY = minY;

    const x = minX + Math.random() * (maxX - minX);
    const y = minY + Math.random() * (maxY - minY);

    noBtn.style.left = `${x}px`;
    noBtn.style.top = `${y}px`;
  }

  function updateNoText() {
    state.noCount += 1;
    renderNoStep();
  }

  function boostYes() {
    state.yesBoost = Math.min(state.yesBoost + 1, 8);
    // Keep YES text stable (trend requested). If you want the "growing YES" effect,
    // you can re-enable scaling here.
    // no-op
  }

  // --- Confetti hearts ---
  let confettiOn = false;
  let confettiParts = [];
  let rafId = null;

  function resizeCanvas() {
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    confettiCanvas.width = Math.floor(confettiCanvas.clientWidth * dpr);
    confettiCanvas.height = Math.floor(confettiCanvas.clientHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function heartPath(c, x, y, s) {
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(x - s, y - s, x - 2 * s, y + s * 0.4, x, y + 2 * s);
    c.bezierCurveTo(x + 2 * s, y + s * 0.4, x + s, y - s, x, y);
    c.closePath();
  }

  function burstConfetti() {
    resizeCanvas();
    const w = confettiCanvas.clientWidth;
    const h = confettiCanvas.clientHeight;
    const colors = ["#ff4d7d", "#ff7aa8", "#ffd6ea", "#ffffff", "#ffb3c9"];
    const count = 140;
    confettiParts = Array.from({ length: count }).map(() => ({
      x: w * 0.5,
      y: h * 0.35,
      vx: (Math.random() - 0.5) * 9,
      vy: -Math.random() * 10 - 3,
      g: 0.22 + Math.random() * 0.12,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.25,
      s: 4 + Math.random() * 7,
      a: 1,
      color: colors[(Math.random() * colors.length) | 0],
    }));
    confettiOn = true;
    if (rafId) cancelAnimationFrame(rafId);
    tick();
  }

  function tick() {
    if (!confettiOn) return;
    const w = confettiCanvas.clientWidth;
    const h = confettiCanvas.clientHeight;
    ctx.clearRect(0, 0, w, h);

    confettiParts.forEach((p) => {
      p.vy += p.g;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      p.a *= 0.992;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.a));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      heartPath(ctx, 0, 0, p.s);
      ctx.fill();
      ctx.restore();
    });

    confettiParts = confettiParts.filter((p) => p.a > 0.05 && p.y < h + 40);
    if (confettiParts.length === 0) {
      confettiOn = false;
      ctx.clearRect(0, 0, w, h);
      return;
    }
    rafId = requestAnimationFrame(tick);
  }

  function fillYesScreen() {
    readNames();
    if (yesTitleEl) yesTitleEl.textContent = CONFIG.yesTitle;
    summary.textContent = CONFIG.yesSubtitleTemplate({ theirName: state.names.their });
    const signed = state.names.yours ? state.names.yours : "Me";
    certificate.textContent = `This certifies that ${theirNameOr("you")} are officially my Valentine. Signed: ${signed} (with very serious heart eyes).`;
    safeSetGif(yesGif, CONFIG.yesGifUrl, CONFIG.fallbackYesGifUrl);
  }

  async function copyCuteMessage() {
    readNames();
    const to = state.names.their ? `, ${state.names.their}` : "";
    const from = state.names.yours ? `— ${state.names.yours}` : "";
    const msg =
      `I just said YES to being your Valentine${to} 💖\n` +
      "Now you owe me: one cute date + one extra-long hug.\n" +
      `(And yes, I’m smiling while texting this.)\n${from}`.trim();
    try {
      await navigator.clipboard.writeText(msg);
      toast.textContent = "Copied! Send it to them right now 😌💘";
      beep("square", 880, 70);
      setTimeout(() => (toast.textContent = ""), 2400);
    } catch (_) {
      toast.textContent = "Copy didn’t work here—try selecting and copying manually.";
    }
  }

  function resetAll() {
    state.names = { their: "", yours: "" };
    if (theirNameEl) theirNameEl.value = "";
    if (yourNameEl) yourNameEl.value = "";
    state.noCount = 0;
    state.yesBoost = 0;
    state.step = 0;
    if (yesBtn) yesBtn.hidden = false;
    noBtn.style.position = "";
    noBtn.style.left = "";
    noBtn.style.top = "";
    noBtn.textContent = CONFIG.noButtonPhrases[0] || "No";
    confettiOn = false;
    confettiParts = [];
    if (rafId) cancelAnimationFrame(rafId);
    ctx.clearRect(0, 0, confettiCanvas.clientWidth, confettiCanvas.clientHeight);
    showScreen("ask");
    renderAsk();
  }

  // --- Wiring ---
  soundBtn.addEventListener("click", () => setSound(!state.soundOn));

  startBtn.addEventListener("click", () => {
    beep("triangle", 740, 80);
    showScreen("ask");
    renderAsk();
    (yesBtn || noBtn).focus();
  });

  function noAttempt() {
    state.step = Math.min(state.step + 1, CONFIG.questionPhrases.length - 1);
    updateNoText();
    beep("sine", 380 + state.noCount * 10, 60);
    if (yesBtn) yesBtn.hidden = true;
  }

  // Trend requested: only change on click (not on hover)
  noBtn.addEventListener("click", (e) => {
    e.preventDefault();
    const finalIdx = CONFIG.noButtonPhrases.length - 1;
    const isFinal = state.noCount >= finalIdx;
    if (isFinal) {
      beep("triangle", 988, 80);
      beep("triangle", 1175, 80);
      fillYesScreen();
      showScreen("yes");
      burstConfetti();
      return;
    }
    noAttempt();
  });

  if (yesBtn) {
    yesBtn.addEventListener("click", () => {
      beep("triangle", 988, 80);
      beep("triangle", 1175, 80);
      fillYesScreen();
      showScreen("yes");
      burstConfetti();
    });
  }

  copyBtn.addEventListener("click", copyCuteMessage);
  resetBtn.addEventListener("click", resetAll);

  window.addEventListener("resize", () => {
    if (state.screen === "yes") resizeCanvas();
  });

  // Init
  setSound(false);
  safeSetGif(askGif, CONFIG.defaultGifUrl, CONFIG.fallbackGifUrl);
  safeSetGif(yesGif, CONFIG.yesGifUrl, CONFIG.fallbackYesGifUrl);
  showScreen("ask");
  renderAsk();
})();

