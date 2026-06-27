'use strict';

/* =============================================================
   QUIZ QUESTIONS  — edit freely, order is randomised each game
   ============================================================= */
const QUESTIONS = [
  {
    question: "What is Ava's favorite color?",
    options: ['Pink', 'Blue', 'Black', 'Purple'],
    answer: 'Pink',
  },
  {
    question: "What color Ava doesn't like?",
    options: ['Red', 'Green', 'Yellow', 'White'],
    answer: 'Green',
  },
  {
    question: "What is Ava's favorite fruit?",
    options: ['Mango', 'Apple', 'Strawberry', 'Banana'],
    answer: 'Strawberry',
  },
  {
    question: "What stuff Ava needs when Ava wants to fall asleep?",
    options: ['Bongo', 'Music', 'Tea', 'Book'],
    answer: 'Bongo',
  },
  {
    question: "What does Ava do when Ava gets annoyed?",
    options: ['Rolling her eyes', 'Laughing', 'Walking away', 'Staying quiet'],
    answer: 'Rolling her eyes',
  },
];

/* =============================================================
   ROUND MESSAGES  — one per round, shown before each round starts
   ============================================================= */
const ROUND_MESSAGES = [
  "Round 1: Ava's smile unlocked this challenge 💖",
  "Round 2: Only the right balloons deserve your magic ✨",
  "Round 3: Careful! Ava is watching your skills 😄",
  "Round 4: Almost there, don't break the wrong balloons 🎈",
  "Final Round: This one is fully for Ava 💙",
];

/* =============================================================
   COLOR CONFIG
   ============================================================= */
// Colors that can be chosen as the round target
const TARGET_COLORS = ['Pink', 'Red', 'Blue', 'Purple', 'Yellow', 'Orange'];

// All balloon colors (including Green, which is never a target)
const BALLOON_COLORS = ['Pink', 'Red', 'Blue', 'Purple', 'Yellow', 'Orange', 'Green'];

// Hex values per color name
const COLOR_HEX = {
  Pink:   '#f472b6',
  Red:    '#ef4444',
  Blue:   '#60a5fa',
  Purple: '#c084fc',
  Yellow: '#facc15',
  Orange: '#fb923c',
  Green:  '#22c55e',
};

// Particle burst palettes per balloon color
const BURST = {
  Pink:   ['#f472b6','#fce7f3','#ec4899','#fff','#fda4af'],
  Red:    ['#ef4444','#fca5a5','#f97316','#fff','#fecdd3'],
  Blue:   ['#60a5fa','#bfdbfe','#3b82f6','#fff','#93c5fd'],
  Purple: ['#c084fc','#e9d5ff','#a855f7','#fff','#d8b4fe'],
  Yellow: ['#facc15','#fef08a','#f59e0b','#fff','#fde68a'],
  Orange: ['#fb923c','#fed7aa','#f97316','#fff','#fdba74'],
  Green:  ['#22c55e','#bbf7d0','#16a34a','#fff','#86efac'],
};

// Neutral particles for wrong-balloon hits
const WRONG_BURST = ['#fff','#e2e8f0','#cbd5e1','#94a3b8'];

/* =============================================================
   FLOATING WORDS (decorative canvas text)
   ============================================================= */
const FLOAT_WORDS   = ['Ava', 'Beautiful', 'A-V-A', 'Prettiest', 'Special', 'Cute'];
const FLOAT_COLORS  = [
  'rgba(244,114,182,1)',
  'rgba(192,132,252,1)',
  'rgba(96,165,250,1)',
  'rgba(251,146,60,1)',
  'rgba(250,204,21,1)',
];

/* =============================================================
   DOM REFERENCES
   ============================================================= */
const $ = (id) => document.getElementById(id);

const startScreen    = $('start-screen');
const loadingScreen  = $('loading-screen');
const gameScreen     = $('game-screen');
const endScreen      = $('end-screen');
const quizOverlay    = $('quiz-overlay');

const playerNameInput = $('player-name');
const startBtn        = $('start-btn');
const progressFill    = $('progress-fill');
const loadingText     = $('loading-text');

const webcam   = $('webcam');
const canvas   = $('game-canvas');
const ctx      = canvas.getContext('2d');

const levelDisplay       = $('level-display');
const scoreDisplay       = $('score-display');
const playerHudName      = $('player-hud-name');
const targetAnnounce     = $('target-announce');
const targetColorText    = $('target-color-text');
const targetsLeftDisplay = $('targets-left-display');
const wrongDisplay       = $('wrong-display');
const instructionBanner  = $('instruction-banner');
const instructionText    = $('instruction-text');
const noHandWarning      = $('no-hand-warning');
const flashOverlay       = $('flash-overlay');
const wrongWarning       = $('wrong-warning');

const quizNum      = $('quiz-num');
const quizQuestion = $('quiz-question');
const quizOptions  = $('quiz-options');
const quizFeedback = $('quiz-feedback');

const endPlayerName    = $('end-player-name');
const endPercentage    = $('end-percentage');
const endCorrectBlasts = $('end-correct-blasts');
const endWrongBlasts   = $('end-wrong-blasts');
const endScore         = $('end-score');
const endCorrect       = $('end-correct');
const finalMessage     = $('final-message');
const historySection   = $('history-section');
const historyList      = $('history-list');
const playAgainBtn     = $('play-again-btn');

/* =============================================================
   GAME STATE
   ============================================================= */
const state = {
  playerName:    '',
  currentRound:  0,
  roundConfig:   null,
  correctBlasts: 0,   // cumulative correct blasts all rounds
  wrongBlasts:   0,   // cumulative wrong-color blasts
  quizScore:     0,
  correctAnswers: 0,
  gameActive:    false,
  handsDetected: false,
  fingertip:     { x: -200, y: -200 },
  balloons:      [],
  floatingWords: [],
  particles:     [],
  rafId:         null,
  noHandTimer:   0,
  wrongCooldown: 0,   // frame countdown between wrong-hit penalties
  warningTimer:  null,
  nextWordTimer: 0,
  questionOrder: [],  // shuffled QUESTIONS indices
};

/* =============================================================
   MEDIAPIPE HANDS
   ============================================================= */
let handsModel   = null;
let sendingFrame = false;

async function initMediaPipe() {
  return new Promise((resolve, reject) => {
    try {
      const hands = new Hands({
        locateFile: (f) =>
          `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1646424915/${f}`,
      });
      hands.setOptions({
        maxNumHands:            1,
        modelComplexity:        0,
        minDetectionConfidence: 0.6,
        minTrackingConfidence:  0.5,
      });
      hands.onResults(onHandsResults);
      handsModel = hands;

      (typeof hands.initialize === 'function'
        ? hands.initialize()
        : Promise.resolve()
      ).then(resolve).catch(resolve);
    } catch (e) { reject(e); }
  });
}

function onHandsResults(results) {
  if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
    state.handsDetected = true;
    const tip = results.multiHandLandmarks[0][8]; // index fingertip
    const { x, y } = mapLandmarkToCanvas(tip.x, tip.y);
    state.fingertip.x = x;
    state.fingertip.y = y;
    state.noHandTimer = 0;
  } else {
    state.handsDetected = false;
    state.noHandTimer++;
  }
}

function mapLandmarkToCanvas(nx, ny) {
  const vw = webcam.videoWidth  || canvas.width;
  const vh = webcam.videoHeight || canvas.height;
  const cw = canvas.width;
  const ch = canvas.height;

  // object-fit: cover scale
  const scale = Math.max(cw / vw, ch / vh);
  const offX  = (vw * scale - cw) / 2;
  const offY  = (vh * scale - ch) / 2;

  // Mirror x because video is CSS-flipped
  return {
    x: (1 - nx) * vw * scale - offX,
    y:       ny  * vh * scale - offY,
  };
}

function startFrameLoop() {
  (function loop() {
    if (handsModel && !sendingFrame && webcam.readyState >= 2) {
      sendingFrame = true;
      handsModel.send({ image: webcam })
        .catch(() => {})
        .finally(() => { sendingFrame = false; });
    }
    setTimeout(loop, 34); // ~29 fps hand detection
  })();
}

/* =============================================================
   CAMERA
   ============================================================= */
async function setupCamera() {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
    audio: false,
  });
  webcam.srcObject = stream;
  return new Promise((resolve) => {
    webcam.onloadedmetadata = () => { webcam.play(); resolve(); };
  });
}

/* =============================================================
   CANVAS SIZING
   ============================================================= */
function resizeCanvas() {
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
}

window.addEventListener('resize', () => {
  if (gameScreen.classList.contains('active')) resizeCanvas();
});

/* =============================================================
   ROUND CONFIG
   ============================================================= */
function generateRoundConfig(roundIndex) {
  // 5–15 total balloons as per spec
  const totalBalloons  = 5 + Math.floor(Math.random() * 11);
  const targetColorName = TARGET_COLORS[Math.floor(Math.random() * TARGET_COLORS.length)];
  // 25–38 % target balloons, minimum 2
  const targetCount = Math.min(
    Math.max(2, Math.round(totalBalloons * (0.25 + Math.random() * 0.13))),
    totalBalloons - 1 // keep at least 1 decoy
  );

  return {
    roundIndex,
    totalBalloons,
    targetColorName,
    targetCount,
    message:    ROUND_MESSAGES[roundIndex],
    quizPoints: 10 + roundIndex * 5,     // 10 / 15 / 20 / 25 / 30
    penalty:    3  + roundIndex * 2,     //  3 /  5 /  7 /  9 / 11
  };
}

function getRandomNonTargetColor(targetColorName) {
  const pool = BALLOON_COLORS.filter((c) => c !== targetColorName);
  return pool[Math.floor(Math.random() * pool.length)];
}

/* =============================================================
   BALLOON POOL
   ============================================================= */
function spawnRoundBalloons(config) {
  state.balloons = [];

  // Decide which slots are target-colored
  const slots = new Array(config.totalBalloons).fill(false);
  const idx   = shuffleArray([...Array(config.totalBalloons).keys()]);
  for (let i = 0; i < config.targetCount; i++) slots[idx[i]] = true;

  for (let i = 0; i < config.totalBalloons; i++) {
    const isTarget  = slots[i];
    const colorName = isTarget
      ? config.targetColorName
      : getRandomNonTargetColor(config.targetColorName);

    const radius = 28 + Math.random() * 26; // 28–54 px
    const margin = radius * 2 + 24;
    const b = {
      x:       0,
      y:       canvas.height + radius + 40 + i * (canvas.height * 0.10),
      baseX:   margin + Math.random() * (canvas.width - margin * 2),
      vy:      -(1.0 + Math.random() * 2.2),
      time:    Math.random() * Math.PI * 2,
      radius,
      colorName,
      isTarget,
      alive:   true,
      hitLock: 0,
    };
    b.x = b.baseX;
    state.balloons.push(b);
  }
}

function respawnBalloon(b) {
  const margin = b.radius * 2 + 20;
  b.baseX  = margin + Math.random() * (canvas.width - margin * 2);
  b.x      = b.baseX;
  b.y      = canvas.height + b.radius + 30 + Math.random() * 90;
  b.vy     = -(1.0 + Math.random() * 2.2);
  b.time   = Math.random() * Math.PI * 2;
  b.hitLock = 55; // brief post-respawn immunity
}

function updateBalloons(dt) {
  const speed = dt / 16.67;

  for (const b of state.balloons) {
    if (!b.alive) continue;
    if (b.hitLock > 0) b.hitLock = Math.max(0, b.hitLock - speed);

    b.time += 0.018 * speed;
    b.y    += b.vy  * speed;
    // Double-sine for organic wobble
    b.x = b.baseX
      + Math.sin(b.time * 1.4)       * 26
      + Math.sin(b.time * 2.7 + 1.3) *  7;

    if (b.y < -b.radius * 3) respawnBalloon(b);
  }

  if (state.wrongCooldown > 0)
    state.wrongCooldown = Math.max(0, state.wrongCooldown - speed);
}

function updateTargetsLeft() {
  const rem = state.balloons.filter((b) => b.isTarget && b.alive).length;
  targetsLeftDisplay.textContent = rem;
  return rem;
}

/* =============================================================
   FLOATING WORDS (decorative canvas text)
   ============================================================= */
function spawnFloatingWord() {
  const maxLife = 280 + Math.random() * 160;
  state.floatingWords.push({
    text:     FLOAT_WORDS[Math.floor(Math.random() * FLOAT_WORDS.length)],
    x:        55 + Math.random() * (canvas.width - 110),
    y:        canvas.height + 10,
    vy:       0.45 + Math.random() * 0.55,
    vx:       (Math.random() - 0.5) * 0.28,
    alpha:    0,
    life:     maxLife,
    maxLife,
    fontSize: 16 + Math.random() * 20,
    color:    FLOAT_COLORS[Math.floor(Math.random() * FLOAT_COLORS.length)],
  });
}

function updateFloatingWords(dt) {
  const speed = dt / 16.67;

  state.nextWordTimer -= speed;
  if (state.nextWordTimer <= 0 && state.floatingWords.length < 7) {
    spawnFloatingWord();
    state.nextWordTimer = 175 + Math.random() * 110;
  }

  for (const w of state.floatingWords) {
    w.y    -= w.vy * speed;
    w.x    += w.vx * speed;
    w.life -= speed;
    // Fade-in over first 40 frames, fade-out over last 55 frames
    const fadeIn  = Math.min(1, (w.maxLife - w.life) / 40);
    const fadeOut = Math.min(1, w.life / 55);
    w.alpha = Math.min(fadeIn, fadeOut);
  }

  state.floatingWords = state.floatingWords.filter((w) => w.life > 0);
}

function drawFloatingWords() {
  for (const w of state.floatingWords) {
    if (w.alpha <= 0.02) continue;
    ctx.save();
    ctx.globalAlpha   = w.alpha * 0.58; // keep them clearly decorative
    ctx.font          = `bold ${Math.round(w.fontSize)}px sans-serif`;
    ctx.textAlign     = 'center';
    ctx.textBaseline  = 'middle';
    ctx.fillStyle     = w.color;
    ctx.shadowColor   = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur    = 7;
    ctx.fillText(w.text, w.x, w.y);
    ctx.restore();
  }
}

/* =============================================================
   PARTICLE SYSTEM
   ============================================================= */
class Particle {
  constructor(x, y, colors) {
    this.x     = x;
    this.y     = y;
    this.vx    = (Math.random() - 0.5) * 8;
    this.vy    = -(Math.random() * 6 + 2);
    this.alpha = 1;
    this.size  = Math.random() * 14 + 7;
    this.color = colors[Math.floor(Math.random() * colors.length)];
    this.rot   = Math.random() * Math.PI * 2;
    this.rotV  = (Math.random() - 0.5) * 0.14;
    this.grav  = 0.10;
  }

  update(speed) {
    this.x     += this.vx   * speed;
    this.y     += this.vy   * speed;
    this.vy    += this.grav * speed;
    this.vx    *= 0.98;
    this.alpha -= 0.022 * speed;
    this.rot   += this.rotV * speed;
  }

  draw() {
    if (this.alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.alpha);
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    drawHeartShape(0, 0, this.size * 0.5, this.color);
    ctx.restore();
  }

  dead() { return this.alpha <= 0; }
}

function spawnParticles(x, y, count, colors) {
  for (let i = 0; i < count; i++)
    state.particles.push(new Particle(x, y, colors));
}

/* =============================================================
   DRAWING HELPERS
   ============================================================= */
function drawHeartShape(cx, cy, hs, color) {
  const s = hs;
  ctx.save();
  ctx.translate(cx, cy - s * 0.06);
  ctx.beginPath();
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo( s*.05,  s*.1,  -s*.5, -s*.6,  -s, -s*.35);
  ctx.bezierCurveTo(-s*1.35,-s*.1, -s*1.35, s*.55,  -s,  s*.8);
  ctx.bezierCurveTo(-s*.65,  s*1.1,  0,      s*1.35,  0,  s*1.35);
  ctx.bezierCurveTo( 0,      s*1.35,  s*.65,  s*1.1,   s,  s*.8);
  ctx.bezierCurveTo( s*1.35, s*.55,   s*1.35,-s*.1,   s, -s*.35);
  ctx.bezierCurveTo( s*.5,  -s*.6,    s*.05,  s*.1,   0,  s*.35);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shadeColor(hex, amt) {
  const [r, g, b] = hexToRgb(hex);
  return `rgb(${cl(r+amt)},${cl(g+amt)},${cl(b+amt)})`;
}

function cl(v) { return Math.max(0, Math.min(255, v)); }

function drawBalloon(x, y, r, colorHex) {
  ctx.save();
  ctx.shadowColor   = 'rgba(0,0,0,0.22)';
  ctx.shadowBlur    = 14;
  ctx.shadowOffsetX = 3;
  ctx.shadowOffsetY = 7;

  const grd = ctx.createRadialGradient(
    x - r*.30, y - r*.35, r*.05,
    x + r*.08, y + r*.08, r*1.1
  );
  grd.addColorStop(0,    'rgba(255,255,255,0.88)');
  grd.addColorStop(0.28,  shadeColor(colorHex,  45));
  grd.addColorStop(0.65,  colorHex);
  grd.addColorStop(1,     shadeColor(colorHex, -50));

  ctx.beginPath();
  ctx.ellipse(x, y - r*.04, r*.80, r, 0, 0, Math.PI * 2);
  ctx.fillStyle = grd;
  ctx.fill();

  ctx.shadowColor = 'transparent';

  // Shine
  ctx.beginPath();
  ctx.ellipse(x - r*.22, y - r*.30, r*.17, r*.11, -0.45, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.52)';
  ctx.fill();

  // Knot triangle
  ctx.beginPath();
  ctx.moveTo(x - r*.10, y + r*.88);
  ctx.lineTo(x + r*.10, y + r*.88);
  ctx.lineTo(x,          y + r*1.04);
  ctx.closePath();
  ctx.fillStyle = shadeColor(colorHex, -65);
  ctx.fill();

  // String
  ctx.beginPath();
  ctx.moveTo(x, y + r*1.04);
  ctx.bezierCurveTo(x+r*.38, y+r*1.55, x-r*.38, y+r*2.15, x+r*.12, y+r*2.95);
  ctx.strokeStyle = 'rgba(160,160,160,0.65)';
  ctx.lineWidth   = 1.5;
  ctx.stroke();

  ctx.restore();
}

function drawFingertip(x, y, detected) {
  if (!detected || x < -50) return;
  ctx.save();

  ctx.beginPath();
  ctx.arc(x, y, 24, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(x, y, 14, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();

  ctx.restore();
}

/* =============================================================
   COLLISION DETECTION
   ============================================================= */
function checkCollisions() {
  if (!state.handsDetected) return;

  for (const b of state.balloons) {
    if (!b.alive || b.hitLock > 0) continue;

    const dx   = state.fingertip.x - b.x;
    const dy   = state.fingertip.y - b.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < b.radius + 16) {
      if (b.isTarget) hitTargetBalloon(b);
      else            hitWrongBalloon(b);
    }
  }
}

function hitTargetBalloon(b) {
  b.alive = false;
  state.correctBlasts++;
  spawnParticles(b.x, b.y, 24, BURST[b.colorName]);

  const remaining = updateTargetsLeft();
  if (remaining === 0) triggerRoundComplete();
}

function hitWrongBalloon(b) {
  if (state.wrongCooldown > 0) return; // rate-limit penalty

  state.wrongBlasts++;
  const penalty = state.roundConfig.penalty;
  state.quizScore = Math.max(0, state.quizScore - penalty);

  scoreDisplay.textContent = state.quizScore;
  wrongDisplay.textContent = state.wrongBlasts;

  spawnParticles(b.x, b.y, 12, WRONG_BURST);
  respawnBalloon(b);

  triggerFlash();
  showWrongWarning(penalty);
  state.wrongCooldown = 85; // ~1.4 s at 60 fps
}

/* =============================================================
   VISUAL FEEDBACK
   ============================================================= */
function triggerFlash() {
  flashOverlay.classList.remove('active');
  void flashOverlay.offsetWidth; // restart animation
  flashOverlay.classList.add('active');
}

function showWrongWarning(penalty) {
  wrongWarning.textContent = `❌ Wrong color! −${penalty} pts`;
  wrongWarning.classList.remove('hidden');
  clearTimeout(state.warningTimer);
  state.warningTimer = setTimeout(() => wrongWarning.classList.add('hidden'), 1500);
}

/* =============================================================
   ROUND FLOW
   ============================================================= */
function startRound(roundIndex) {
  state.roundConfig  = generateRoundConfig(roundIndex);
  const cfg          = state.roundConfig;

  state.wrongCooldown = 0;

  // Update HUD
  levelDisplay.textContent = `${roundIndex + 1}/5`;
  updateTargetAnnounce(cfg.targetColorName);
  targetAnnounce.classList.remove('hidden');
  targetsLeftDisplay.textContent = cfg.targetCount;
  wrongDisplay.textContent       = state.wrongBlasts;

  // Round message → color announcement → GO
  showInstruction(cfg.message, () => {
    showInstruction(
      `💥 Blast all ${cfg.targetColorName.toUpperCase()} balloons! (${cfg.targetCount} targets)`,
      () => {
        spawnRoundBalloons(cfg);
        updateTargetsLeft();
        state.gameActive = true;
      },
      1900
    );
  }, 2100);
}

function updateTargetAnnounce(colorName) {
  const hex = COLOR_HEX[colorName];
  targetColorText.textContent  = colorName;
  targetColorText.style.color  = hex;
  targetAnnounce.style.borderColor = hex + 'aa';
}

function triggerRoundComplete() {
  state.gameActive = false;
  noHandWarning.classList.add('hidden');
  wrongWarning.classList.add('hidden');

  showInstruction('🎉 Round Complete!', showQuiz, 1100);
}

/* =============================================================
   INSTRUCTION BANNER HELPER
   ============================================================= */
function showInstruction(text, onDone, duration = 1800) {
  instructionText.textContent = text;
  instructionBanner.classList.remove('fade-out');
  instructionBanner.style.display = '';

  setTimeout(() => {
    instructionBanner.classList.add('fade-out');
    setTimeout(() => {
      instructionBanner.style.display = 'none';
      instructionBanner.classList.remove('fade-out');
      if (onDone) onDone();
    }, 500);
  }, duration);
}

/* =============================================================
   QUIZ
   ============================================================= */
function showQuiz() {
  const qIdx = state.questionOrder[state.currentRound];
  const q    = QUESTIONS[qIdx];
  if (!q) { endGame(); return; }

  quizNum.textContent      = state.currentRound + 1;
  quizQuestion.textContent = q.question;
  quizOptions.innerHTML    = '';
  quizFeedback.className   = 'quiz-feedback hidden';

  // Shuffle answer options each time
  const shuffled = [...q.options].sort(() => Math.random() - 0.5);
  shuffled.forEach((opt) => {
    const btn = document.createElement('button');
    btn.className   = 'option-btn';
    btn.textContent = opt;
    btn.addEventListener('click', () => handleAnswer(btn, opt, q.answer));
    quizOptions.appendChild(btn);
  });

  quizOverlay.classList.remove('hidden');
}

function handleAnswer(btn, selected, correct) {
  quizOptions.querySelectorAll('.option-btn').forEach((b) => (b.disabled = true));

  if (selected === correct) {
    btn.classList.add('correct');
    state.correctAnswers++;
    state.quizScore += state.roundConfig.quizPoints;
    quizFeedback.textContent = '✅ Correct! You know Ava well 💙';
    quizFeedback.className   = 'quiz-feedback correct';
  } else {
    btn.classList.add('wrong');
    quizFeedback.textContent = `❌ The answer was: ${correct}`;
    quizFeedback.className   = 'quiz-feedback wrong';
    quizOptions.querySelectorAll('.option-btn').forEach((b) => {
      if (b.textContent === correct) b.classList.add('correct');
    });
  }

  quizFeedback.classList.remove('hidden');
  scoreDisplay.textContent = state.quizScore;

  setTimeout(advanceRound, 1950);
}

function advanceRound() {
  quizOverlay.classList.add('hidden');
  state.currentRound++;

  if (state.currentRound >= QUESTIONS.length) {
    endGame();
    return;
  }

  startRound(state.currentRound);
}

/* =============================================================
   GAME LOOP
   ============================================================= */
let lastTs = 0;

function gameLoop(ts) {
  const dt = ts - lastTs || 16.67;
  lastTs = ts;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Floating words — always draw (decorative ambiance)
  updateFloatingWords(dt);
  drawFloatingWords();

  // Balloons — update physics always (keep floating during transitions)
  if (state.balloons.length > 0) {
    updateBalloons(dt);

    for (const b of state.balloons) {
      if (!b.alive) continue;
      drawBalloon(b.x, b.y, b.radius, COLOR_HEX[b.colorName]);
    }

    if (state.gameActive) checkCollisions();
  }

  // Particles
  const speed = dt / 16.67;
  state.particles = state.particles.filter((p) => {
    p.update(speed);
    p.draw();
    return !p.dead();
  });

  // Fingertip
  drawFingertip(state.fingertip.x, state.fingertip.y, state.handsDetected);

  // No-hand warning after ~1 s of no detection
  if (state.gameActive) {
    if (state.noHandTimer > 60) noHandWarning.classList.remove('hidden');
    else                        noHandWarning.classList.add('hidden');
  }

  state.rafId = requestAnimationFrame(gameLoop);
}

/* =============================================================
   END GAME
   ============================================================= */
function endGame() {
  state.gameActive = false;
  targetAnnounce.classList.add('hidden');
  noHandWarning.classList.add('hidden');
  wrongWarning.classList.add('hidden');

  if (state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = null; }

  if (webcam.srcObject) {
    webcam.srcObject.getTracks().forEach((t) => t.stop());
    webcam.srcObject = null;
  }

  saveScore();
  showEndScreen();
}

/* =============================================================
   SCORE STORAGE (localStorage)
   ============================================================= */
const LS_KEY = 'avaBalloonHistory';

function saveScore() {
  const pct    = calcPercentage();
  const record = {
    name:           state.playerName,
    correctBlasts:  state.correctBlasts,
    wrongBlasts:    state.wrongBlasts,
    quizScore:      state.quizScore,
    correctAnswers: state.correctAnswers,
    totalQuestions: QUESTIONS.length,
    percentage:     pct,
    datetime:       new Date().toLocaleString(),
  };

  const history = loadHistory();
  history.unshift(record);
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(history.slice(0, 10)));
  } catch (_) {}
}

function loadHistory() {
  try { return JSON.parse(localStorage.getItem(LS_KEY)) || []; }
  catch (_) { return []; }
}

function calcPercentage() {
  return Math.round((state.correctAnswers / QUESTIONS.length) * 100);
}

/* =============================================================
   SCREENS
   ============================================================= */
function showScreen(el) {
  [startScreen, loadingScreen, gameScreen, endScreen].forEach((s) =>
    s.classList.remove('active')
  );
  el.classList.add('active');
}

function setProgress(pct, label) {
  progressFill.style.width = `${pct}%`;
  loadingText.textContent  = label;
}

function showEndScreen() {
  const pct = calcPercentage();

  endPlayerName.textContent    = `🎉 ${state.playerName}`;
  endPercentage.textContent    = `${pct}%`;
  endCorrectBlasts.textContent = state.correctBlasts;
  endWrongBlasts.textContent   = state.wrongBlasts;
  endScore.textContent         = state.quizScore;
  endCorrect.textContent       = `${state.correctAnswers}/${QUESTIONS.length}`;
  finalMessage.textContent     =
    `No matter what, Ava is the prettiest girl in the world. ` +
    `Thank you for participating. You know Ava ${pct}%.`;

  const history = loadHistory();
  const older   = history.slice(1, 6);

  if (older.length > 0) {
    historyList.innerHTML = '';
    older.forEach((r) => {
      const item = document.createElement('div');
      item.className = 'history-item';
      item.innerHTML =
        `<span class="history-name">${esc(r.name)}</span>` +
        `<span class="history-score">${r.percentage}%</span>` +
        `<span class="history-date">${esc(r.datetime)}</span>`;
      historyList.appendChild(item);
    });
    historySection.classList.remove('hidden');
  } else {
    historySection.classList.add('hidden');
  }

  showScreen(endScreen);
}

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* =============================================================
   RESET
   ============================================================= */
function resetState() {
  state.currentRound    = 0;
  state.roundConfig     = null;
  state.correctBlasts   = 0;
  state.wrongBlasts     = 0;
  state.quizScore       = 0;
  state.correctAnswers  = 0;
  state.gameActive      = false;
  state.handsDetected   = false;
  state.fingertip       = { x: -200, y: -200 };
  state.balloons        = [];
  state.floatingWords   = [];
  state.particles       = [];
  state.noHandTimer     = 0;
  state.wrongCooldown   = 0;
  state.nextWordTimer   = 120;
  state.questionOrder   = [];
  clearTimeout(state.warningTimer);

  levelDisplay.textContent       = '1/5';
  scoreDisplay.textContent       = '0';
  targetsLeftDisplay.textContent = '0';
  wrongDisplay.textContent       = '0';
}

/* =============================================================
   UTILITIES
   ============================================================= */
function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

/* =============================================================
   START GAME FLOW
   ============================================================= */
async function startGame() {
  const name = playerNameInput.value.trim();
  if (!name) {
    playerNameInput.classList.add('error');
    playerNameInput.focus();
    setTimeout(() => playerNameInput.classList.remove('error'), 600);
    return;
  }

  state.playerName = name;
  playerHudName.textContent = name;
  handsModel = null;

  // Randomise question order once per game
  state.questionOrder = shuffleArray([0, 1, 2, 3, 4]);
  state.nextWordTimer = 120;

  showScreen(loadingScreen);
  setProgress(5, 'Requesting camera access…');

  try {
    await setupCamera();
    setProgress(35, 'Camera ready! Loading hand-tracking AI…');

    await initMediaPipe();
    setProgress(75, 'Warming up hand detection…');

    startFrameLoop();

    await sleep(1000);
    setProgress(100, 'All set! Starting game…');
    await sleep(400);

    resizeCanvas();
    showScreen(gameScreen);
    requestAnimationFrame(gameLoop);

    // Initial camera warm-up instruction, then round 1
    showInstruction('Show your hand to the camera!', () => {
      startRound(0);
    }, 2200);

  } catch (err) {
    console.error('Game start error:', err);
    setProgress(0,
      err.name === 'NotAllowedError'
        ? 'Camera permission denied. Please allow access and refresh.'
        : `Error: ${err.message}. Please refresh and try again.`
    );
  }
}

/* =============================================================
   EVENT LISTENERS
   ============================================================= */
startBtn.addEventListener('click', startGame);

playerNameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') startGame();
});

playAgainBtn.addEventListener('click', () => {
  resetState();
  handsModel = null;
  showScreen(startScreen);
});

canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
canvas.addEventListener('touchmove',  (e) => e.preventDefault(), { passive: false });
