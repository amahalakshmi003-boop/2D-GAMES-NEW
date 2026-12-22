// Terrace-Sluice Astrolable - Phase 20: Final Polish, Responsive Design & Smooth Gameplay
// Includes all Phases 1-20 (title screen, level select, 5 complete levels, astrolabe, triangulation, water flow, gravity rotation, collisions, timer, score, audio, win/lose screens, instant restart).

const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;

const ASTROLABE = {
  cx: GAME_WIDTH * 0.72,
  cy: GAME_HEIGHT * 0.25,
  radius: 92,
  alignTolerance: 0.22, // Level 1 easy alignment (~12.5 degrees)
  bearingTolerance: 0.3, // Level 1 easy star bearing lock (~17 degrees)
};

const LEVELS = [
  {
    id: 1,
    name: "Level 1 · Morning Sluice",
    initialAltitudeAngle: -Math.PI / 2 + 0.45,
    targets: [-Math.PI / 2],
    alignTolerance: 0.22,
    bearingTolerance: 0.3,
    springInflowBase: 0.075,
    springInflowLocked: 0.045,
    initialGates: [true, true, false, false],
    objectives: [
      "Align altitude ring (← → or drag)",
      "Lock star triangulation",
      "Open sluice gate 3 (press 3)",
    ],
  },
  {
    id: 2,
    name: "Level 2 · Twin Star Channels",
    initialAltitudeAngle: 0.85,
    targets: [-Math.PI / 2, Math.PI / 4], // dual-target alignment notches
    alignTolerance: 0.12, // moderate difficulty (~7 degrees)
    bearingTolerance: 0.2, // moderate star lock (~11.5 degrees)
    springInflowBase: 0.088,
    springInflowLocked: 0.052,
    initialGates: [true, false, false, false],
    objectives: [
      "Lock Target A (-90°)",
      "Lock Target B (45°)",
      "Open sluice gates 3 & 4",
    ],
  },
  {
    id: 3,
    name: "Level 3 · Monsoon Astrolabe",
    initialAltitudeAngle: 2.35,
    targets: [-Math.PI / 2, Math.PI / 4, (3 * Math.PI) / 4], // 3 challenging targets
    alignTolerance: 0.08, // ~4.5 degrees
    bearingTolerance: 0.14, // ~8 degrees
    springInflowBase: 0.115, // increased monsoon water flow
    springInflowLocked: 0.068,
    initialGates: [false, false, false, false], // all sluices start closed
    objectives: [
      "Lock Target A (-90°)",
      "Lock Target B (45°) & C (135°)",
      "Open all 4 sluice gates",
    ],
  },
  {
    id: 4,
    name: "Level 4 · Celestial Cascade",
    initialAltitudeAngle: -2.4,
    targets: [-Math.PI / 2, 0, Math.PI / 2], // 3 orthogonal gravity-aligned targets
    alignTolerance: 0.07, // ~4 degrees
    bearingTolerance: 0.12, // ~7 degrees
    springInflowBase: 0.135, // fastest cascade water flow
    springInflowLocked: 0.08,
    gravityEvery: 3, // gravity rotates 90° CW every 3 actions
    initialGates: [false, true, false, true], // alternating complex path start
    objectives: [
      "Trigger a 90° gravity shift",
      "Lock star triangulation",
      "Open all 4 sluice gates",
    ],
  },
  {
    id: 5,
    name: "Level 5 · Grand Astrolabe",
    initialAltitudeAngle: 0.15,
    targets: [-(3 * Math.PI) / 4, Math.PI / 4], // dual opposite-diagonal targets
    alignTolerance: 0.055, // ~3 degrees (difficult alignment)
    bearingTolerance: 0.1, // ~5.7 degrees
    springInflowBase: 0.15, // maximum monsoon inflow
    springInflowLocked: 0.085,
    gravityEvery: 2, // maximum gravity challenge: rotates every 2 actions
    initialGates: [false, false, false, false],
    objectives: [
      "Lock Target A (-135°)",
      "Lock Target B (45°)",
      "2 gravity shifts & all gates open",
    ],
  },
];

const LEVEL_1 = LEVELS[0];

const STARS = [
  { name: "Aldebaran", angle: 0.2, radius: 68, size: 7.5, channelIdx: 0 },
  { name: "Polaris", angle: 1.45, radius: 54, size: 6.5, channelIdx: 1 },
  { name: "Vega", angle: 2.55, radius: 68, size: 7, channelIdx: 2 },
  { name: "Altair", angle: 3.7, radius: 46, size: 6, channelIdx: 3 },
  { name: "Rigel", angle: 4.85, radius: 68, size: 8, channelIdx: 1 },
  { name: "Capella", angle: 5.75, radius: 52, size: 6.5, channelIdx: 2 },
];

// Decorative stone markers placed on terrace ledges for water collision detection
const TERRACE_OBJECTS = [
  { x: 160, terraceIdx: 0, w: 28, h: 16 },
  { x: 430, terraceIdx: 1, w: 32, h: 18 },
  { x: 615, terraceIdx: 2, w: 30, h: 16 },
  { x: 245, terraceIdx: 3, w: 34, h: 18 },
];

const state = {
  screen: "title", // "title" | "started"
  time: 0,
  lastTimestamp: 0,
  level: LEVEL_1.id,
  levelComplete: false,
  objectivesDone: [false, false, false],
  score: 0,
  timeLeft: 90,
  timeUp: false,
  levelBonusAwarded: false,
  completedLevels: [false, false, false, false, false],
  altitudeAngle: LEVEL_1.initialAltitudeAngle,
  targetAngle: LEVEL_1.targetAngle, // top cardinal notch
  aligned: false,
  detectedStar: null,
  detectedStarPos: null,
  detectedBearingDeg: 0,
  bearingDeltaDeg: 180,
  triangulated: false,
  terraceLevels: [0.58, 0.52, 0.46, 0.4, 0.34],
  gateOpen: [true, true, false, false],
  gateLift: [1, 1, 0, 0], // smoothly interpolated 0 (closed) -> 1 (open)
  overflowTerraces: [],
  muted: false,
  wasTriangulated: false,
  actionCount: 0,
  gravitySteps: 0,
  gravityAngle: 0,
  gravityFlash: 0,
  paused: false,
  waterParticles: [],
  splashRings: [],
  spawnTimer: 0,
  collisions: { gate: 0, terrace: 0, object: 0 },
  dragging: false,
  dragStartPointerAngle: 0,
  dragBaseAngle: 0,
  keys: {
    left: false,
    right: false,
    shift: false,
  },
};

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const titleOverlay = document.getElementById("titleOverlay");
const hudOverlay = document.getElementById("hudOverlay");
const startButton = document.getElementById("startButton");
const backButton = document.getElementById("backButton");
const restartButton = document.getElementById("restartButton");
const resultOverlay = document.getElementById("resultOverlay");
const resultEyebrow = document.getElementById("resultEyebrow");
const resultTitle = document.getElementById("resultTitle");
const resultStats = document.getElementById("resultStats");
const resultRestartBtn = document.getElementById("resultRestartBtn");
const resultNextBtn = document.getElementById("resultNextBtn");
const levelButtons = document.querySelectorAll(".level-btn");

const TERRACES = [
  { y: 268, h: 46, wall: "#3c5f3d", water: "#5c927d", curve: 10 },
  { y: 312, h: 52, wall: "#365736", water: "#6aa284", curve: -8 },
  { y: 362, h: 58, wall: "#2f4e30", water: "#77b08a", curve: 12 },
  { y: 418, h: 64, wall: "#29452a", water: "#83bc90", curve: -10 },
  { y: 480, h: 66, wall: "#223b23", water: "#689f78", curve: 8 },
];

// Vertical water channels connecting successive terraces
const CHANNELS = [
  { xTop: 255, xBottom: 225, width: 22, fromIdx: 0, toIdx: 1 },
  { xTop: 520, xBottom: 548, width: 26, fromIdx: 1, toIdx: 2 },
  { xTop: 340, xBottom: 312, width: 28, fromIdx: 2, toIdx: 3 },
  { xTop: 690, xBottom: 722, width: 30, fromIdx: 3, toIdx: 4 },
];

function setupCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = GAME_WIDTH * dpr;
  canvas.height = GAME_HEIGHT * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function setScreen(nextScreen) {
  state.screen = nextScreen;
  const isTitle = nextScreen === "title";

  titleOverlay.classList.toggle("hidden", !isTitle);
  hudOverlay.classList.toggle("hidden", isTitle);
  if (isTitle) {
    resultOverlay.classList.add("hidden");
  }
}

let lastResultMode = "hidden";

function updateResultOverlay() {
  let mode = "hidden";
  if (state.screen === "started") {
    if (state.levelComplete) mode = `win-${state.level}`;
    else if (state.timeUp) mode = `lose-${state.level}`;
  }

  if (mode === lastResultMode) return;
  lastResultMode = mode;

  if (mode === "hidden") {
    resultOverlay.classList.add("hidden");
    return;
  }

  resultOverlay.classList.remove("hidden");
  if (state.levelComplete) {
    resultEyebrow.textContent = getCurrentLevel().name;
    resultTitle.textContent = state.level === LEVELS.length ? "All Levels Cleared!" : "Victory!";
    resultStats.textContent = `Score: ${Math.floor(state.score)}  ·  Time Left: ${Math.ceil(state.timeLeft)}s`;
    resultNextBtn.textContent = state.level < LEVELS.length ? "Next Level" : "Play Again";
    resultNextBtn.style.display = "inline-block";
  } else {
    resultEyebrow.textContent = getCurrentLevel().name;
    resultTitle.textContent = "Time's Up!";
    resultStats.textContent = `Score: ${Math.floor(state.score)}  ·  Try balancing the sluices faster.`;
    resultNextBtn.style.display = "none";
  }
}

function drawStarIndicator(x, y, size, glowAlpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = `rgba(255, 238, 178, ${glowAlpha})`;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? size : size * 0.36;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function normalizeAngle(angle) {
  let a = angle % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function angleDistance(a, b) {
  return Math.abs(normalizeAngle(a - b));
}

function checkAlignment() {
  state.aligned = angleDistance(state.altitudeAngle, state.targetAngle) <= ASTROLABE.alignTolerance;
}

const audio = {
  ctx: null,
  bgmTimer: null,
  step: 0,
  notes: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25], // C major pentatonic
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  },
  tone(freq, duration, type = "sine", volume = 0.06, delay = 0) {
    if (state.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  },
  playGate(isOpen) {
    this.ensure();
    this.tone(isOpen ? 392 : 246.94, 0.14, "triangle", 0.07);
    this.tone(isOpen ? 523.25 : 196, 0.18, "sine", 0.04, 0.04);
  },
  playLock() {
    this.ensure();
    this.tone(523.25, 0.35, "sine", 0.06);
    this.tone(659.25, 0.4, "sine", 0.05, 0.06);
  },
  playGravity() {
    this.ensure();
    this.tone(146.83, 0.45, "triangle", 0.08);
    this.tone(220, 0.5, "sine", 0.05, 0.08);
  },
  playLevelComplete() {
    this.ensure();
    this.tone(523.25, 0.3, "sine", 0.07, 0);
    this.tone(659.25, 0.3, "sine", 0.07, 0.12);
    this.tone(783.99, 0.5, "sine", 0.08, 0.24);
  },
  startMusic() {
    this.ensure();
    if (this.bgmTimer) return;
    this.bgmTimer = setInterval(() => {
      if (state.muted || state.screen !== "started" || state.paused) return;
      const pattern = [0, 2, 3, 4, 3, 1, 2, 5];
      const freq = this.notes[pattern[this.step % pattern.length]];
      this.tone(freq * 0.5, 1.1, "sine", 0.025);
      if (this.step % 2 === 0) {
        this.tone(freq, 0.65, "triangle", 0.018, 0.18);
      }
      this.step += 1;
    }, 680);
  },
};

function recordAction() {
  if (state.screen !== "started") return;
  const lvl = getCurrentLevel();
  const gravityEvery = lvl.gravityEvery || 5;
  state.actionCount += 1;
  if (state.actionCount % gravityEvery === 0) {
    state.gravitySteps += 1;
    state.gravityFlash = 1.0;
    audio.playGravity();
  }
}

function updateGravityRotation(dt) {
  const targetAngle = state.gravitySteps * (Math.PI / 2);
  const diff = targetAngle - state.gravityAngle;
  state.gravityAngle += diff * Math.min(1, dt * 5.5);
  if (state.gravityFlash > 0) {
    state.gravityFlash = Math.max(0, state.gravityFlash - dt * 1.4);
  }
}

function cycleTargetAngle() {
  const step = Math.PI / 4; // 45-degree steps
  state.targetAngle = normalizeAngle(state.targetAngle + step);
  checkAlignment();
  recordAction();
}

function getCanvasPointer(event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = GAME_WIDTH / rect.width;
  const scaleY = GAME_HEIGHT / rect.height;
  const rawX = (event.clientX - rect.left) * scaleX;
  const rawY = (event.clientY - rect.top) * scaleY;

  if (state.screen !== "started" || state.gravityAngle === 0) {
    return { x: rawX, y: rawY };
  }

  // Inverse-rotate pointer into world space so clicks/drags match the rotated scene
  const dx = rawX - GAME_WIDTH / 2;
  const dy = rawY - GAME_HEIGHT / 2;
  const cos = Math.cos(-state.gravityAngle);
  const sin = Math.sin(-state.gravityAngle);
  return {
    x: GAME_WIDTH / 2 + dx * cos - dy * sin,
    y: GAME_HEIGHT / 2 + dx * sin + dy * cos,
  };
}

function isNearAstrolabe(x, y) {
  const dx = x - ASTROLABE.cx;
  const dy = y - ASTROLABE.cy;
  return Math.hypot(dx, dy) <= ASTROLABE.radius + 16;
}

function updateControls(dt) {
  if (state.screen !== "started") return;

  const speed = state.keys.shift ? 0.55 : 1.55;
  if (state.keys.left) {
    state.altitudeAngle = normalizeAngle(state.altitudeAngle - speed * dt);
  }
  if (state.keys.right) {
    state.altitudeAngle = normalizeAngle(state.altitudeAngle + speed * dt);
  }
  checkAlignment();
}

function updateStarTriangulation(t) {
  const reteRotation = -t * 0.14;
  let closestStar = null;
  let closestDelta = Infinity;
  let closestPos = null;
  let closestAngle = 0;

  for (const star of STARS) {
    const worldAngle = normalizeAngle(star.angle + reteRotation);
    const delta = angleDistance(worldAngle, state.altitudeAngle);
    if (delta < closestDelta) {
      closestDelta = delta;
      closestStar = star;
      closestAngle = worldAngle;
      closestPos = {
        x: ASTROLABE.cx + Math.cos(worldAngle) * star.radius,
        y: ASTROLABE.cy + Math.sin(worldAngle) * star.radius,
      };
    }
  }

  state.detectedStar = closestStar;
  state.detectedStarPos = closestPos;
  state.detectedBearingDeg = Math.round(closestAngle * (180 / Math.PI));
  state.bearingDeltaDeg = Math.round(closestDelta * (180 / Math.PI));

  // Triangulate when both the altitude ring is aligned to target AND a star bearing is acquired
  const starInLock = closestDelta <= ASTROLABE.bearingTolerance;
  state.triangulated = state.screen === "started" && state.aligned && starInLock;
}

function drawTriangulationOverlay(t) {
  if (state.screen !== "started" || !state.detectedStar || !state.detectedStarPos) return;

  const ch = CHANNELS[state.detectedStar.channelIdx];
  const fromBand = TERRACES[ch.fromIdx];
  const gateX = ch.xTop;
  const gateY = fromBand.y + fromBand.h - 24;
  const starPos = state.detectedStarPos;

  const isLocked = state.triangulated;
  const strokeColor = isLocked
    ? `rgba(150, 240, 178, ${0.65 + Math.sin(t * 5) * 0.2})`
    : "rgba(255, 226, 158, 0.34)";

  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = isLocked ? 2 : 1.25;
  ctx.setLineDash(isLocked ? [] : [6, 6]);

  // Sighting triangle: Astrolabe Center -> Star -> Target Sluice Gate -> Center
  ctx.beginPath();
  ctx.moveTo(ASTROLABE.cx, ASTROLABE.cy);
  ctx.lineTo(starPos.x, starPos.y);
  ctx.lineTo(gateX, gateY);
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);

  // Pulsing reticle around the detected star
  const reticleR = isLocked ? 14 + Math.sin(t * 6) * 2.5 : 11;
  ctx.strokeStyle = isLocked ? "#96f0b2" : "#ffe29e";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(starPos.x, starPos.y, reticleR, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle marker ring on the linked sluice gate
  ctx.beginPath();
  ctx.arc(gateX, gateY, isLocked ? 10 : 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawAstrolabe(cx, cy, t) {
  ctx.save();
  ctx.translate(cx, cy);

  // Outer brass bezel ring with degree ticks
  ctx.strokeStyle = state.aligned
    ? "rgba(150, 240, 178, 0.92)"
    : "rgba(240, 201, 117, 0.72)";
  ctx.lineWidth = state.aligned ? 3.2 : 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, ASTROLABE.radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(255, 232, 168, 0.5)";
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18;
    const isMajor = i % 9 === 0;
    const innerR = isMajor ? 80 : 86;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
    ctx.lineTo(Math.cos(a) * ASTROLABE.radius, Math.sin(a) * ASTROLABE.radius);
    ctx.stroke();
  }

  // Target alignment notches on the outer bezel (supports dual-target levels)
  if (state.screen === "started") {
    const lvl = getCurrentLevel();
    lvl.targets.forEach((target, idx) => {
      const tx = Math.cos(target) * (ASTROLABE.radius + 6);
      const ty = Math.sin(target) * (ASTROLABE.radius + 6);
      const done = state.level === 2 ? state.objectivesDone[idx] : state.aligned;
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(target);
      ctx.fillStyle = done ? "#96f0b2" : "#ffe29e";
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(4, -6);
      ctx.lineTo(4, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
  }

  // Interactive concentric altitude rings (almucantar-inspired arcs)
  ctx.save();
  ctx.rotate(state.screen === "started" ? state.altitudeAngle : t * 0.08);
  const altitudeRadii = [76, 60, 44];
  altitudeRadii.forEach((r, idx) => {
    ctx.strokeStyle = state.aligned
      ? `rgba(170, 245, 195, ${0.46 + idx * 0.1})`
      : `rgba(255, 236, 182, ${0.34 + idx * 0.08})`;
    ctx.lineWidth = 1.25;
    if (idx === 1) ctx.setLineDash([7, 5]);
    else ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // Tilted elliptical altitude projection ring
  ctx.strokeStyle = state.aligned
    ? "rgba(150, 240, 178, 0.72)"
    : "rgba(240, 201, 117, 0.45)";
  ctx.beginPath();
  ctx.ellipse(0, -10, 62, 34, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Altitude ring alignment pointer (points at +X in ring-local coordinates)
  if (state.screen === "started") {
    ctx.fillStyle = state.aligned ? "#96f0b2" : "#ffcb6b";
    ctx.beginPath();
    ctx.moveTo(80, 0);
    ctx.lineTo(66, -6);
    ctx.lineTo(66, 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Rotating rete ring with star indicators
  ctx.save();
  ctx.rotate(-t * 0.14);
  ctx.strokeStyle = "rgba(255, 226, 158, 0.55)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, 68, 0, Math.PI * 2);
  ctx.stroke();

  STARS.forEach((star, idx) => {
    const sx = Math.cos(star.angle) * star.radius;
    const sy = Math.sin(star.angle) * star.radius;
    const isDetected = state.screen === "started" && state.detectedStar === star;
    const twinkle = isDetected ? 1 : 0.72 + Math.sin(t * 2.4 + idx * 1.4) * 0.28;

    // Brass pointer arm from inner ring to star
    ctx.strokeStyle = isDetected && state.triangulated
      ? "rgba(150, 240, 178, 0.85)"
      : "rgba(240, 201, 117, 0.42)";
    ctx.lineWidth = isDetected ? 1.6 : 1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(star.angle) * 20, Math.sin(star.angle) * 20);
    ctx.lineTo(sx, sy);
    ctx.stroke();

    drawStarIndicator(sx, sy, isDetected ? star.size + 1.5 : star.size, twinkle);
  });
  ctx.restore();

  // Slowly rotating alidade (sight rule)
  ctx.save();
  ctx.rotate(t * 0.22);
  ctx.strokeStyle = "rgba(255, 232, 168, 0.78)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-78, 0);
  ctx.lineTo(78, 0);
  ctx.stroke();

  // Diamond pointer tips on alidade
  ctx.fillStyle = "#ffe29e";
  ctx.beginPath();
  ctx.moveTo(82, 0);
  ctx.lineTo(72, -4);
  ctx.lineTo(72, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Central pivot pin
  ctx.fillStyle = "#f0c975";
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#3f2818";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.restore();
}

function drawSkyAndAstrolabe(t) {
  const sky = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT * 0.62);
  sky.addColorStop(0, "#1c3f4c");
  sky.addColorStop(0.52, "#4f8378");
  sky.addColorStop(1, "#e8d29c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // Drifting high clouds
  ctx.fillStyle = "rgba(255, 245, 220, 0.14)";
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 290 + t * (8 + i * 2)) % (GAME_WIDTH + 220)) - 110;
    const cy = 70 + (i % 2) * 38;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 78, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 36, cy - 8, 48, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm sun behind the astrolabe mechanism
  const cx = GAME_WIDTH * 0.72;
  const cy = GAME_HEIGHT * 0.25;

  const sunGlow = ctx.createRadialGradient(cx, cy, 12, cx, cy, 130);
  sunGlow.addColorStop(0, "rgba(255, 240, 190, 0.95)");
  sunGlow.addColorStop(0.45, "rgba(240, 201, 117, 0.35)");
  sunGlow.addColorStop(1, "rgba(240, 201, 117, 0)");
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(cx, cy, 130, 0, Math.PI * 2);
  ctx.fill();

  drawAstrolabe(cx, cy, t);
}

function drawDistantHills(t) {
  // Back ridge
  ctx.fillStyle = "#2d5548";
  ctx.beginPath();
  ctx.moveTo(0, 260);
  ctx.quadraticCurveTo(180, 165, 390, 235);
  ctx.quadraticCurveTo(640, 150, 960, 225);
  ctx.lineTo(960, GAME_HEIGHT);
  ctx.lineTo(0, GAME_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Soft valley mist band
  const mistOffset = Math.sin(t * 0.35) * 14;
  ctx.fillStyle = "rgba(232, 226, 198, 0.12)";
  ctx.beginPath();
  ctx.ellipse(GAME_WIDTH * 0.32 + mistOffset, 248, 260, 22, 0, 0, Math.PI * 2);
  ctx.ellipse(GAME_WIDTH * 0.74 - mistOffset, 236, 240, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mid ridge
  ctx.fillStyle = "#36654f";
  ctx.beginPath();
  ctx.moveTo(0, 285);
  ctx.quadraticCurveTo(220, 215, 480, 275);
  ctx.quadraticCurveTo(730, 200, 960, 268);
  ctx.lineTo(960, GAME_HEIGHT);
  ctx.lineTo(0, GAME_HEIGHT);
  ctx.closePath();
  ctx.fill();
}

function drawRiceTufts(yTop, height, index, t) {
  ctx.strokeStyle = "rgba(182, 224, 126, 0.65)";
  ctx.lineWidth = 1.4;

  const count = 14 + index * 2;
  const spacing = GAME_WIDTH / (count + 1);
  const rowY = yTop + height * 0.62;

  for (let i = 1; i <= count; i++) {
    const x = i * spacing + ((i * 19 + index * 31) % 16) - 8;
    const sway = Math.sin(t * 1.6 + i * 0.7 + index) * 3;
    const h = 7 + (index * 1.2);

    ctx.beginPath();
    ctx.moveTo(x, rowY);
    ctx.lineTo(x + sway - 2.5, rowY - h);
    ctx.moveTo(x, rowY);
    ctx.lineTo(x + sway + 2.5, rowY - h + 1);
    ctx.stroke();
  }
}

function drawTerraceBand(band, index, t) {
  const { y: yTop, h: height, wall: wallColor, water: waterColor, curve: curveOffset } = band;

  // Terraced paddy water surface
  ctx.fillStyle = waterColor;
  ctx.beginPath();
  ctx.moveTo(0, yTop + curveOffset);
  ctx.bezierCurveTo(
    GAME_WIDTH * 0.3,
    yTop - curveOffset,
    GAME_WIDTH * 0.68,
    yTop + curveOffset * 1.4,
    GAME_WIDTH,
    yTop - curveOffset * 0.4
  );
  ctx.lineTo(GAME_WIDTH, yTop + height);
  ctx.lineTo(0, yTop + height);
  ctx.closePath();
  ctx.fill();

  // Subtle water shimmer lines
  ctx.strokeStyle = "rgba(255, 245, 210, 0.24)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    const shimmerX = ((i * 170 + t * (10 + i * 2)) % (GAME_WIDTH + 120)) - 60;
    const shimmerY = yTop + height * 0.34 + (i % 2) * 8;
    ctx.beginPath();
    ctx.moveTo(shimmerX, shimmerY);
    ctx.lineTo(shimmerX + 44, shimmerY);
    ctx.stroke();
  }

  // Swaying rice tufts
  drawRiceTufts(yTop, height, index, t);

  // Earthen bund / terrace lip
  ctx.fillStyle = wallColor;
  ctx.beginPath();
  ctx.moveTo(0, yTop + height - 10);
  ctx.bezierCurveTo(
    GAME_WIDTH * 0.32,
    yTop + height - 18,
    GAME_WIDTH * 0.7,
    yTop + height - 4,
    GAME_WIDTH,
    yTop + height - 12
  );
  ctx.lineTo(GAME_WIDTH, yTop + height + 18);
  ctx.lineTo(0, yTop + height + 18);
  ctx.closePath();
  ctx.fill();

  // Fresh paddy grass highlight along the rim
  ctx.strokeStyle = "#8abf68";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, yTop + height - 10);
  ctx.bezierCurveTo(
    GAME_WIDTH * 0.32,
    yTop + height - 18,
    GAME_WIDTH * 0.7,
    yTop + height - 4,
    GAME_WIDTH,
    yTop + height - 12
  );
  ctx.stroke();
}

function drawTerracePlatform(band, index) {
  const { y: yTop, h: height } = band;
  const platY = yTop + height - 10;
  const platH = 16;

  // Stone retaining wall face with subtle vertical block seams
  ctx.fillStyle = "#485947";
  ctx.fillRect(0, platY + 3, GAME_WIDTH, platH);

  ctx.strokeStyle = "rgba(25, 36, 26, 0.35)";
  ctx.lineWidth = 1;
  const blockW = 48 + index * 4;
  for (let x = (index % 2) * 24; x < GAME_WIDTH; x += blockW) {
    ctx.beginPath();
    ctx.moveTo(x, platY + 3);
    ctx.lineTo(x, platY + platH + 3);
    ctx.stroke();
  }

  // Highlighted top stone ledge / platform lip
  ctx.fillStyle = "#6c7f67";
  ctx.fillRect(0, platY, GAME_WIDTH, 4);

  // Mossy grass overhang along the platform edge
  ctx.fillStyle = "#7db55c";
  for (let x = 18; x < GAME_WIDTH; x += 68) {
    ctx.beginPath();
    ctx.ellipse(x, platY + 2, 16 + (x % 5), 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function updateWaterFlow(dt) {
  if (state.screen !== "started") return;

  // Constant spring inflow to top terrace (scaled by level and calmed when triangulated)
  const lvl = getCurrentLevel();
  const springInflow = state.triangulated ? lvl.springInflowLocked : lvl.springInflowBase;
  state.terraceLevels[0] += springInflow * dt;

  // Transfer water through open sluice gates
  const gateFlowRate = 0.095;
  for (let i = 0; i < CHANNELS.length; i++) {
    if (!state.gateOpen[i]) continue;
    const ch = CHANNELS[i];
    const available = Math.max(0, state.terraceLevels[ch.fromIdx] - 0.08);
    const transfer = Math.min(available, gateFlowRate * dt);
    state.terraceLevels[ch.fromIdx] -= transfer;
    state.terraceLevels[ch.toIdx] += transfer;
  }

  // Natural valley drainage from the bottom terrace
  state.terraceLevels[TERRACES.length - 1] = Math.max(
    0.05,
    state.terraceLevels[TERRACES.length - 1] - 0.055 * dt
  );

  // Clamp levels and track overflowing terraces
  const overflows = [];
  for (let i = 0; i < state.terraceLevels.length; i++) {
    state.terraceLevels[i] = Math.max(0, Math.min(1, state.terraceLevels[i]));
    if (state.terraceLevels[i] >= 0.94) {
      overflows.push(i);
    }
  }
  state.overflowTerraces = overflows;
}

function getClickedChannelIndex(x, y) {
  for (let i = 0; i < CHANNELS.length; i++) {
    const ch = CHANNELS[i];
    const fromBand = TERRACES[ch.fromIdx];
    const gateY = fromBand.y + fromBand.h - 14;
    if (
      Math.abs(x - ch.xTop) <= ch.width * 0.95 &&
      y >= gateY - 40 &&
      y <= gateY + 20
    ) {
      return i;
    }
  }
  return -1;
}

function toggleGate(index) {
  if (index < 0 || index >= CHANNELS.length) return;
  state.gateOpen[index] = !state.gateOpen[index];
  audio.playGate(state.gateOpen[index]);
  recordAction();
}

function drawTerraceGauge(band, index, t) {
  if (state.screen !== "started") return;
  const level = state.terraceLevels[index];
  const isOverflow = level >= 0.94;
  const isWarn = level >= 0.8 && !isOverflow;

  const gx = 18;
  const gh = band.h - 14;
  const gy = band.y + 6;
  const gw = 10;

  ctx.save();
  ctx.fillStyle = "rgba(18, 30, 22, 0.72)";
  ctx.fillRect(gx, gy, gw, gh);

  const fillH = gh * level;
  ctx.fillStyle = isOverflow
    ? `rgba(235, 92, 82, ${0.75 + Math.sin(t * 8) * 0.25})`
    : isWarn
      ? "#f0b955"
      : "#6ad1c2";
  ctx.fillRect(gx + 1, gy + gh - fillH, gw - 2, fillH);

  ctx.strokeStyle = isOverflow ? "#ff9b93" : "rgba(240, 201, 117, 0.6)";
  ctx.lineWidth = 1;
  ctx.strokeRect(gx, gy, gw, gh);
  ctx.restore();
}

function drawSluiceGate(ch, chIdx, t) {
  const fromBand = TERRACES[ch.fromIdx];
  const gateX = ch.xTop;
  const gateY = fromBand.y + fromBand.h - 14;
  const halfW = ch.width / 2;
  const postW = 6;
  const frameH = 34;

  const isOpen = state.screen === "started" ? state.gateOpen[chIdx] : true;
  const liftAmt = state.screen === "started" ? state.gateLift[chIdx] : 1;
  const lift = 1 + liftAmt * 13;

  // Gate shadow on water
  ctx.fillStyle = "rgba(18, 30, 22, 0.28)";
  ctx.fillRect(gateX - halfW - 4, gateY + 2, ch.width + 8, 6);

  // Sliding wooden sluice door
  const doorH = 18;
  const doorY = gateY - doorH + 4 - lift;
  ctx.fillStyle = "#6d482b";
  ctx.fillRect(gateX - halfW + 1, doorY, ch.width - 2, doorH);
  ctx.strokeStyle = "#472c18";
  ctx.lineWidth = 1.2;
  ctx.strokeRect(gateX - halfW + 1, doorY, ch.width - 2, doorH);

  // Horizontal iron/brass slats on door
  ctx.fillStyle = isOpen ? "#96f0b2" : "#c9a252";
  ctx.fillRect(gateX - halfW + 1, doorY + 5, ch.width - 2, 2);
  ctx.fillRect(gateX - halfW + 1, doorY + 12, ch.width - 2, 2);

  // Left & right timber posts
  ctx.fillStyle = "#523520";
  ctx.fillRect(gateX - halfW - postW, gateY - frameH + 6, postW, frameH);
  ctx.fillRect(gateX + halfW, gateY - frameH + 6, postW, frameH);

  // Top crossbeam
  ctx.fillStyle = "#3f2818";
  ctx.fillRect(gateX - halfW - postW - 3, gateY - frameH + 2, ch.width + postW * 2 + 6, 7);

  // Gate number badge (visible when started)
  if (state.screen === "started") {
    ctx.fillStyle = isOpen ? "#96f0b2" : "#f0c975";
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(chIdx + 1), gateX, gateY - frameH - 3);
  }

  // Small astrolabe brass crest on crossbeam
  const crestY = gateY - frameH + 5;
  ctx.save();
  ctx.translate(gateX, crestY);
  ctx.rotate(t * (isOpen ? 0.8 : 0.1) + ch.fromIdx);
  ctx.strokeStyle = isOpen ? "#96f0b2" : "#f0c975";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.lineTo(4, 0);
  ctx.moveTo(0, -4);
  ctx.lineTo(0, 4);
  ctx.stroke();
  ctx.restore();
}

function drawWaterChannel(ch, chIdx, t) {
  const fromBand = TERRACES[ch.fromIdx];
  const toBand = TERRACES[ch.toIdx];
  const y1 = fromBand.y + fromBand.h - 14;
  const y2 = toBand.y + toBand.h * 0.38;
  const halfW = ch.width / 2;
  const isOpen = state.screen === "started" ? state.gateOpen[chIdx] : true;

  // Stone banks flanking the channel
  ctx.fillStyle = "#5c6458";
  ctx.beginPath();
  ctx.moveTo(ch.xTop - halfW - 6, y1);
  ctx.lineTo(ch.xTop + halfW + 6, y1);
  ctx.lineTo(ch.xBottom + halfW + 8, y2);
  ctx.lineTo(ch.xBottom - halfW - 8, y2);
  ctx.closePath();
  ctx.fill();

  // Flowing water body (dimmed when gate is closed)
  const waterGrad = ctx.createLinearGradient(ch.xTop, y1, ch.xBottom, y2);
  if (isOpen) {
    waterGrad.addColorStop(0, "#8ad1cc");
    waterGrad.addColorStop(0.5, "#a7e0da");
    waterGrad.addColorStop(1, "#6ea89c");
  } else {
    waterGrad.addColorStop(0, "#3b5852");
    waterGrad.addColorStop(1, "#2f4742");
  }

  ctx.fillStyle = waterGrad;
  ctx.beginPath();
  ctx.moveTo(ch.xTop - halfW, y1);
  ctx.lineTo(ch.xTop + halfW, y1);
  ctx.lineTo(ch.xBottom + halfW + 2, y2);
  ctx.lineTo(ch.xBottom - halfW - 2, y2);
  ctx.closePath();
  ctx.fill();

  if (isOpen) {
    // Foam crest right under the sluice gate lip
    ctx.fillStyle = "rgba(255, 252, 240, 0.55)";
    ctx.beginPath();
    ctx.ellipse(ch.xTop, y1 + 3, halfW + 1, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Animated flowing streaks down the channel
    ctx.strokeStyle = "rgba(255, 250, 232, 0.62)";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      const progress = (t * 1.25 + i * 0.25) % 1;
      const laneOffset = ((i % 3) - 1) * (ch.width * 0.24);
      const sx = ch.xTop + (ch.xBottom - ch.xTop) * progress + laneOffset;
      const sy = y1 + (y2 - y1) * progress;
      const ex = sx + (ch.xBottom - ch.xTop) * 0.16;
      const ey = sy + (y2 - y1) * 0.16;

      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }

    // Animated water droplets / bubbles traveling down the flow
    ctx.fillStyle = "rgba(255, 255, 245, 0.72)";
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.95 + i * 0.37 + ch.fromIdx * 0.2) % 1;
      const dx = ch.xTop + (ch.xBottom - ch.xTop) * p + Math.sin(t * 4 + i * 2) * (halfW * 0.45);
      const dy = y1 + (y2 - y1) * p;
      ctx.beginPath();
      ctx.arc(dx, dy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dual concentric animated splash ripples at the bottom of the channel
    for (let r = 0; r < 2; r++) {
      const ripple = (t * 0.85 + r * 0.5) % 1;
      ctx.strokeStyle = `rgba(255, 250, 232, ${(1 - ripple) * 0.55})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(ch.xBottom, y2 + 2, 10 + ripple * 28, 3 + ripple * 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Sluice gate rendered on top of the channel head
  drawSluiceGate(ch, chIdx, t);
}

function getGateBounds(chIdx) {
  const ch = CHANNELS[chIdx];
  const fromBand = TERRACES[ch.fromIdx];
  const gateY = fromBand.y + fromBand.h - 14;
  const halfW = ch.width / 2;
  return {
    x: ch.xTop - halfW,
    y: gateY - 18,
    w: ch.width,
    h: 22,
  };
}

function getTerraceObjectBounds(obj) {
  const band = TERRACES[obj.terraceIdx];
  const platY = band.y + band.h - 10;
  return {
    x: obj.x - obj.w / 2,
    y: platY - obj.h,
    w: obj.w,
    h: obj.h,
  };
}

function spawnSplash(x, y, color) {
  if (state.splashRings.length >= 24) {
    state.splashRings.shift();
  }
  state.splashRings.push({ x, y, r: 2, maxR: 16, life: 0.45, maxLife: 0.45, color });
}

function updateWaterCollisions(dt) {
  if (state.screen !== "started") return;

  // Spawn water droplets above channels and terrace objects
  state.spawnTimer += dt;
  if (state.spawnTimer >= 0.22 && state.waterParticles.length < 48) {
    state.spawnTimer = 0;
    const chIdx = Math.floor(Math.random() * CHANNELS.length);
    const ch = CHANNELS[chIdx];
    const fromBand = TERRACES[ch.fromIdx];
    const startY = fromBand.y + 8;

    state.waterParticles.push({
      x: ch.xTop + (Math.random() - 0.5) * (ch.width * 0.7),
      y: startY,
      vx: (Math.random() - 0.5) * 14,
      vy: 42 + Math.random() * 20,
      r: 3,
      chIdx,
      life: 3.4,
      hitTerrace: false,
      hitObj: false,
    });
  }

  for (let i = state.waterParticles.length - 1; i >= 0; i--) {
    const p = state.waterParticles[i];
    p.life -= dt;
    p.vy += 120 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // 1. Water <-> Closed Sluice Gate collision
    if (!state.gateOpen[p.chIdx]) {
      const g = getGateBounds(p.chIdx);
      if (
        p.x + p.r > g.x &&
        p.x - p.r < g.x + g.w &&
        p.y + p.r > g.y &&
        p.y - p.r < g.y + g.h &&
        p.vy > 0
      ) {
        p.y = g.y - p.r;
        p.vy = -Math.abs(p.vy) * 0.35;
        p.vx = (Math.random() - 0.5) * 55;
        state.collisions.gate += 1;
        spawnSplash(p.x, g.y, "#f0c975");
      }
    }

    // 2. Water <-> Terrace Object (stone marker) collision
    if (!p.hitObj) {
      for (const obj of TERRACE_OBJECTS) {
        const b = getTerraceObjectBounds(obj);
        if (
          p.x + p.r > b.x &&
          p.x - p.r < b.x + b.w &&
          p.y + p.r > b.y &&
          p.y - p.r < b.y + b.h
        ) {
          p.y = b.y - p.r;
          p.vy = -Math.abs(p.vy) * 0.3;
          p.vx = p.x < obj.x ? -35 : 35;
          p.hitObj = true;
          state.collisions.object += 1;
          spawnSplash(p.x, b.y, "#9fd8d2");
          break;
        }
      }
    }

    // 3. Water <-> Terrace Platform collision
    const ch = CHANNELS[p.chIdx];
    const toBand = TERRACES[ch.toIdx];
    const platY = toBand.y + toBand.h - 10;
    if (!p.hitTerrace && p.y + p.r >= platY && p.vy > 0) {
      p.y = platY - p.r;
      p.vy = -Math.abs(p.vy) * 0.25;
      p.vx *= 0.6;
      p.hitTerrace = true;
      state.collisions.terrace += 1;
      spawnSplash(p.x, platY, "#96f0b2");
    }

    if (p.life <= 0 || p.y > GAME_HEIGHT + 20) {
      state.waterParticles.splice(i, 1);
    }
  }

  // Update splash rings
  for (let i = state.splashRings.length - 1; i >= 0; i--) {
    const s = state.splashRings[i];
    s.life -= dt;
    const progress = 1 - s.life / s.maxLife;
    s.r = 2 + progress * s.maxR;
    if (s.life <= 0) state.splashRings.splice(i, 1);
  }
}

function drawTerraceObjects() {
  for (const obj of TERRACE_OBJECTS) {
    const b = getTerraceObjectBounds(obj);
    ctx.save();
    ctx.fillStyle = "#5f6e62";
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 5);
    ctx.fill();

    ctx.strokeStyle = "#8aa38f";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Subtle moss cap
    ctx.fillStyle = "#7db55c";
    ctx.fillRect(b.x + 3, b.y + 1, b.w - 6, 3);
    ctx.restore();
  }
}

function drawWaterCollisions() {
  if (state.screen !== "started") return;

  // Draw active water droplets
  ctx.fillStyle = "rgba(182, 240, 236, 0.92)";
  for (const p of state.waterParticles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Draw collision splash rings
  for (const s of state.splashRings) {
    const alpha = Math.max(0, s.life / s.maxLife);
    ctx.save();
    ctx.strokeStyle = s.color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.r, s.r * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawPaddyTerraces(t) {
  for (let i = 0; i < TERRACES.length; i++) {
    drawTerraceBand(TERRACES[i], i, t);
    drawTerracePlatform(TERRACES[i], i);
    drawTerraceGauge(TERRACES[i], i, t);
  }

  drawTerraceObjects();

  for (let i = 0; i < CHANNELS.length; i++) {
    drawWaterChannel(CHANNELS[i], i, t);
  }

  drawWaterCollisions();
}

function drawStartedBanner() {
  const hasOverflow = state.overflowTerraces.length > 0;
  ctx.save();
  ctx.fillStyle = "rgba(18, 34, 25, 0.74)";
  ctx.strokeStyle = hasOverflow
    ? "rgba(235, 92, 82, 0.9)"
    : state.triangulated
      ? "rgba(150, 240, 178, 0.85)"
      : "rgba(240, 201, 117, 0.5)";
  ctx.lineWidth = 1.5;

  const boxWidth = 424;
  const boxHeight = 174;
  const x = 24;
  const y = 60;

  ctx.beginPath();
  ctx.roundRect(x, y, boxWidth, boxHeight, 12);
  ctx.fill();
  ctx.stroke();

  const deg = Math.round(normalizeAngle(state.altitudeAngle) * (180 / Math.PI));
  const targetDeg = Math.round(normalizeAngle(state.targetAngle) * (180 / Math.PI));
  const gravityDeg = (state.gravitySteps * 90) % 360;
  const gravityEvery = getCurrentLevel().gravityEvery || 5;
  const actionsToShift = gravityEvery - (state.actionCount % gravityEvery);
  const starName = state.detectedStar ? state.detectedStar.name : "—";
  const statusText = state.paused
    ? "Paused (Press Space to Resume)"
    : state.gravityFlash > 0.25
      ? "Gravity Shifted 90° Clockwise!"
      : hasOverflow
        ? `Overflow Risk! Terrace ${state.overflowTerraces.map((i) => i + 1).join(", ")}`
        : state.triangulated
          ? "Triangulation Locked"
          : state.aligned
            ? "Aligned · Scanning Star Bearing"
            : "Align Altitude Ring & Manage Sluices";

  ctx.fillStyle = state.paused || state.gravityFlash > 0.25
    ? "#ffe29e"
    : hasOverflow
      ? "#ff9b93"
      : state.triangulated
        ? "#96f0b2"
        : "#f8f1df";
  ctx.font = "bold 17px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText(statusText, x + 18, y + 28);

  ctx.fillStyle = "#e8d29c";
  ctx.font = "13px system-ui, sans-serif";
  ctx.fillText(`Angle: ${deg}°  ·  Target: ${targetDeg}°`, x + 18, y + 52);
  ctx.fillText(
    `Star: ${starName}  ·  Bearing: ${state.detectedBearingDeg}°  (Δ ${state.bearingDeltaDeg}°)`,
    x + 18,
    y + 74
  );
  ctx.fillStyle = "#a7e0da";
  ctx.fillText(
    `Actions: ${state.actionCount}  ·  Gravity: ${gravityDeg}°  (Next shift in ${actionsToShift})`,
    x + 18,
    y + 96
  );
  ctx.fillStyle = "rgba(248, 241, 223, 0.82)";
  ctx.fillText("Ring: Drag / Wheel / ← → (Shift: fine, R: next)", x + 18, y + 118);
  ctx.fillText("Sluices: Click gate / 1–4  ·  O: Open all  ·  C: Close all  ·  Space: Pause", x + 18, y + 138);
  ctx.fillStyle = "#b6f0ec";
  ctx.fillText(
    `Collisions · Gate: ${state.collisions.gate}  Terrace: ${state.collisions.terrace}  Stone: ${state.collisions.object}`,
    x + 18,
    y + 158
  );
  ctx.restore();
}

function getCurrentLevel() {
  return LEVELS[state.level - 1] || LEVELS[0];
}

function getLevelDuration(levelId) {
  return Math.max(60, 95 - levelId * 5); // L1: 90s, L2: 85s, L3: 80s, L4: 75s, L5: 70s
}

function loadLevel(levelId) {
  const lvl = LEVELS.find((l) => l.id === levelId) || LEVELS[0];
  state.level = lvl.id;
  state.levelComplete = false;
  state.objectivesDone = [false, false, false];
  state.timeLeft = getLevelDuration(lvl.id);
  state.timeUp = false;
  state.levelBonusAwarded = false;
  state.altitudeAngle = lvl.initialAltitudeAngle;
  state.targetAngle = lvl.targets[0];
  state.aligned = false;
  state.triangulated = false;
  state.terraceLevels = [0.58, 0.52, 0.46, 0.4, 0.34];
  state.gateOpen = lvl.initialGates.slice();
  state.gateLift = lvl.initialGates.map((open) => (open ? 1 : 0));
  state.wasTriangulated = false;
  state.overflowTerraces = [];
  state.actionCount = 0;
  state.gravitySteps = 0;
  state.gravityAngle = 0;
  state.gravityFlash = 0;
  state.waterParticles = [];
  state.splashRings = [];
  state.paused = false;
  ASTROLABE.alignTolerance = lvl.alignTolerance;
  ASTROLABE.bearingTolerance = lvl.bearingTolerance;
  checkAlignment();
}

function updateTimerAndScore(dt) {
  if (state.screen !== "started" || state.paused || state.levelComplete || state.timeUp) return;

  state.timeLeft = Math.max(0, state.timeLeft - dt);
  if (state.timeLeft <= 0) {
    state.timeUp = true;
    return;
  }

  // Gentle passive score for keeping triangulation locked without overflow
  if (state.triangulated && state.overflowTerraces.length === 0) {
    state.score += 5 * dt;
  }
}

function updateLevelProgress() {
  if (state.screen !== "started") return;
  const prevDone = state.objectivesDone.slice();

  if (state.level === 1) {
    if (state.aligned) state.objectivesDone[0] = true;
    if (state.triangulated) state.objectivesDone[1] = true;
    if (state.gateOpen[2]) state.objectivesDone[2] = true;
  } else if (state.level === 2) {
    const lvl = getCurrentLevel();
    if (state.triangulated && angleDistance(state.altitudeAngle, lvl.targets[0]) <= lvl.alignTolerance) {
      state.objectivesDone[0] = true;
    }
    if (state.triangulated && angleDistance(state.altitudeAngle, lvl.targets[1]) <= lvl.alignTolerance) {
      state.objectivesDone[1] = true;
    }
    if (state.gateOpen[2] && state.gateOpen[3]) {
      state.objectivesDone[2] = true;
    }
  } else if (state.level === 3) {
    const lvl = getCurrentLevel();
    if (state.triangulated && angleDistance(state.altitudeAngle, lvl.targets[0]) <= lvl.alignTolerance) {
      state.objectivesDone[0] = true;
    }
    const lockedB = state.triangulated && angleDistance(state.altitudeAngle, lvl.targets[1]) <= lvl.alignTolerance;
    const lockedC = state.triangulated && angleDistance(state.altitudeAngle, lvl.targets[2]) <= lvl.alignTolerance;
    if (lockedB || lockedC) {
      state.objectivesDone[1] = true;
    }
    if (state.gateOpen.every(Boolean)) {
      state.objectivesDone[2] = true;
    }
  } else if (state.level === 4) {
    if (state.gravitySteps >= 1) state.objectivesDone[0] = true;
    if (state.triangulated) state.objectivesDone[1] = true;
    if (state.gateOpen.every(Boolean)) state.objectivesDone[2] = true;
  } else {
    const lvl = getCurrentLevel();
    if (state.triangulated && angleDistance(state.altitudeAngle, lvl.targets[0]) <= lvl.alignTolerance) {
      state.objectivesDone[0] = true;
    }
    if (state.triangulated && angleDistance(state.altitudeAngle, lvl.targets[1]) <= lvl.alignTolerance) {
      state.objectivesDone[1] = true;
    }
    if (state.gravitySteps >= 2 && state.gateOpen.every(Boolean)) {
      state.objectivesDone[2] = true;
    }
  }
  // Award points for newly completed objectives
  for (let i = 0; i < 3; i++) {
    if (!prevDone[i] && state.objectivesDone[i]) {
      state.score += 100;
    }
  }

  state.levelComplete = state.objectivesDone.every(Boolean);
  if (state.levelComplete && !state.levelBonusAwarded) {
    state.levelBonusAwarded = true;
    state.completedLevels[state.level - 1] = true;
    state.score += 250 + Math.round(state.timeLeft * 5);
  }
}

function drawLevelGuide() {
  if (state.screen !== "started") return;

  const lvl = getCurrentLevel();
  const boxW = 308;
  const boxH = state.levelComplete || state.timeUp ? 174 : 150;
  const x = GAME_WIDTH - boxW - 24;
  const y = 60;

  ctx.save();
  ctx.fillStyle = "rgba(18, 34, 25, 0.78)";
  ctx.strokeStyle = state.timeUp
    ? "rgba(235, 92, 82, 0.9)"
    : state.levelComplete
      ? "rgba(150, 240, 178, 0.9)"
      : "rgba(240, 201, 117, 0.55)";
  ctx.lineWidth = 1.5;

  ctx.beginPath();
  ctx.roundRect(x, y, boxW, boxH, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = state.timeUp
    ? "#ff9b93"
    : state.levelComplete
      ? "#96f0b2"
      : "#ffe29e";
  ctx.font = "bold 14px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText(lvl.name, x + 14, y + 24);

  // Timer, Score, and Progress row
  const secs = Math.ceil(state.timeLeft);
  const doneCount = state.completedLevels.filter(Boolean).length;
  const dots = state.completedLevels.map((d) => (d ? "●" : "○")).join(" ");

  ctx.font = "bold 12px system-ui, sans-serif";
  ctx.fillStyle = secs <= 10 ? "#ff9b93" : secs <= 20 ? "#f0b955" : "#a7e0da";
  ctx.fillText(`Time: ${secs}s`, x + 14, y + 44);
  ctx.fillStyle = "#ffe29e";
  ctx.fillText(`Score: ${Math.floor(state.score)}`, x + 98, y + 44);
  ctx.fillStyle = "#96f0b2";
  ctx.fillText(`${dots} (${doneCount}/5)`, x + 204, y + 44);

  ctx.font = "12px system-ui, sans-serif";
  lvl.objectives.forEach((label, idx) => {
    const done = state.objectivesDone[idx];
    ctx.fillStyle = done ? "#96f0b2" : "rgba(248, 241, 223, 0.85)";
    ctx.fillText(`${done ? "☑" : "☐"}  ${label}`, x + 14, y + 70 + idx * 21);
  });

  if (state.timeUp) {
    ctx.fillStyle = "#ff9b93";
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.fillText("Time's Up! Press N to retry/next", x + 14, y + 156);
  } else if (state.levelComplete) {
    ctx.fillStyle = "#96f0b2";
    ctx.font = "bold 12px system-ui, sans-serif";
    const footer =
      state.level < LEVELS.length
        ? `Level Complete! Press N for Level ${state.level + 1}`
        : "All 5 Levels Complete! Press N for Level 1";
    ctx.fillText(footer, x + 14, y + 156);
  }
  ctx.restore();
}

function drawVignette() {
  const grad = ctx.createRadialGradient(
    GAME_WIDTH / 2,
    GAME_HEIGHT / 2,
    GAME_WIDTH * 0.34,
    GAME_WIDTH / 2,
    GAME_HEIGHT / 2,
    GAME_WIDTH * 0.64
  );
  grad.addColorStop(0, "rgba(0, 0, 0, 0)");
  grad.addColorStop(1, "rgba(10, 20, 15, 0.34)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
}

function render(timestamp) {
  const dt = state.lastTimestamp ? Math.min((timestamp - state.lastTimestamp) * 0.001, 0.05) : 0;
  state.lastTimestamp = timestamp;
  state.time = timestamp * 0.001;

  const simDt = state.paused || state.timeUp ? 0 : dt;
  // Smoothly animate sluice gate doors between closed (0) and open (1)
  for (let i = 0; i < CHANNELS.length; i++) {
    const targetLift = state.gateOpen[i] ? 1 : 0;
    state.gateLift[i] += (targetLift - state.gateLift[i]) * Math.min(1, dt * 10);
  }

  updateControls(simDt);
  updateStarTriangulation(state.time);
  if (state.triangulated && !state.wasTriangulated) {
    audio.playLock();
  }
  state.wasTriangulated = state.triangulated;
  updateWaterFlow(simDt);
  updateWaterCollisions(simDt);
  updateGravityRotation(dt);
  updateTimerAndScore(simDt);
  const wasComplete = state.levelComplete;
  updateLevelProgress();
  if (state.levelComplete && !wasComplete) {
    audio.playLevelComplete();
  }
  updateResultOverlay();

  ctx.fillStyle = "#182b21";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.save();
  ctx.translate(GAME_WIDTH / 2, GAME_HEIGHT / 2);
  ctx.rotate(state.screen === "started" ? state.gravityAngle : 0);
  ctx.translate(-GAME_WIDTH / 2, -GAME_HEIGHT / 2);

  drawSkyAndAstrolabe(state.time);
  drawDistantHills(state.time);
  drawPaddyTerraces(state.time);
  drawTriangulationOverlay(state.time);
  ctx.restore();

  drawVignette();

  if (state.screen === "started") {
    drawStartedBanner();
    drawLevelGuide();
  }

  requestAnimationFrame(render);
}

function bindControls() {
  canvas.addEventListener("pointerdown", (e) => {
    if (state.screen !== "started") return;
    const pt = getCanvasPointer(e);

    const clickedGate = getClickedChannelIndex(pt.x, pt.y);
    if (clickedGate !== -1) {
      toggleGate(clickedGate);
      return;
    }

    if (!isNearAstrolabe(pt.x, pt.y)) return;

    state.dragging = true;
    state.dragStartPointerAngle = Math.atan2(pt.y - ASTROLABE.cy, pt.x - ASTROLABE.cx);
    state.dragBaseAngle = state.altitudeAngle;
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = "grabbing";
  });

  canvas.addEventListener("pointermove", (e) => {
    if (state.screen !== "started") {
      canvas.style.cursor = "default";
      return;
    }

    const pt = getCanvasPointer(e);
    if (state.dragging) {
      const current = Math.atan2(pt.y - ASTROLABE.cy, pt.x - ASTROLABE.cx);
      state.altitudeAngle = normalizeAngle(state.dragBaseAngle + (current - state.dragStartPointerAngle));
      checkAlignment();
      return;
    }

    const hoverGate = getClickedChannelIndex(pt.x, pt.y) !== -1;
    canvas.style.cursor = hoverGate ? "pointer" : isNearAstrolabe(pt.x, pt.y) ? "grab" : "default";
  });

  const endDrag = () => {
    state.dragging = false;
    canvas.style.cursor = "default";
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  canvas.addEventListener(
    "wheel",
    (e) => {
      if (state.screen !== "started") return;
      e.preventDefault();
      state.altitudeAngle = normalizeAngle(state.altitudeAngle + Math.sign(e.deltaY) * 0.06);
      checkAlignment();
    },
    { passive: false }
  );

  window.addEventListener("keydown", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") state.keys.left = true;
    if (e.code === "ArrowRight" || e.code === "KeyD") state.keys.right = true;
    if (e.key === "Shift") state.keys.shift = true;

    if (state.screen === "title" && (e.code === "Enter" || e.code === "Space")) {
      e.preventDefault();
      setScreen("started");
      return;
    }

    if (state.screen !== "started") return;

    if (e.code === "Escape") {
      state.paused = false;
      setScreen("title");
    } else if (e.code === "Space") {
      e.preventDefault();
      state.paused = !state.paused;
    } else if (e.code === "KeyR") {
      cycleTargetAngle();
    } else if (e.code === "KeyN") {
      loadLevel(state.level < LEVELS.length ? state.level + 1 : 1);
    } else if (e.code === "KeyM") {
      state.muted = !state.muted;
    } else if (e.code === "KeyO") {
      state.gateOpen = state.gateOpen.map(() => true);
      recordAction();
    } else if (e.code === "KeyC") {
      state.gateOpen = state.gateOpen.map(() => false);
      recordAction();
    } else if (e.code === "Digit1") {
      toggleGate(0);
    } else if (e.code === "Digit2") {
      toggleGate(1);
    } else if (e.code === "Digit3") {
      toggleGate(2);
    } else if (e.code === "Digit4") {
      toggleGate(3);
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") state.keys.left = false;
    if (e.code === "ArrowRight" || e.code === "KeyD") state.keys.right = false;
    if (e.key === "Shift") state.keys.shift = false;
  });

  window.addEventListener("blur", () => {
    state.keys.left = false;
    state.keys.right = false;
    state.keys.shift = false;
    state.dragging = false;
  });
}

function init() {
  setupCanvas();
  window.addEventListener("resize", setupCanvas);
  bindControls();

  startButton.addEventListener("click", () => {
    setScreen("started");
    audio.startMusic();
  });

  levelButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const levelId = Number(btn.dataset.level) || 1;
      loadLevel(levelId);
      setScreen("started");
      audio.startMusic();
    });
  });

  const restartCurrent = () => {
    loadLevel(state.level);
    resultOverlay.classList.add("hidden");
  };

  restartButton.addEventListener("click", restartCurrent);
  resultRestartBtn.addEventListener("click", restartCurrent);
  resultNextBtn.addEventListener("click", () => {
    loadLevel(state.level < LEVELS.length ? state.level + 1 : 1);
    resultOverlay.classList.add("hidden");
  });

  backButton.addEventListener("click", () => {
    setScreen("title");
  });

  checkAlignment();
  setScreen("title");
  requestAnimationFrame(render);
}

init();
