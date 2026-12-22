// Terrace-Sluice Astrolable - Phase 2: Canvas Setup, Terraces, Water Channels & Basic Animations
// Preserves Phase 1 title screen, HUD, and screen switching.

const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;

const state = {
  screen: "title", // "title" | "started"
  time: 0,
};

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const titleOverlay = document.getElementById("titleOverlay");
const hudOverlay = document.getElementById("hudOverlay");
const startButton = document.getElementById("startButton");
const backButton = document.getElementById("backButton");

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

  // Warm sun and decorative astrolabe rings in the sky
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

  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = "rgba(255, 232, 168, 0.42)";
  ctx.lineWidth = 1.5;

  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();

  ctx.rotate(t * 0.08);
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.rotate(-t * 0.14);
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * 48, Math.sin(angle) * 48);
    ctx.lineTo(Math.cos(angle) * 66, Math.sin(angle) * 66);
    ctx.stroke();
  }
  ctx.restore();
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

function drawWaterChannel(ch, t) {
  const fromBand = TERRACES[ch.fromIdx];
  const toBand = TERRACES[ch.toIdx];
  const y1 = fromBand.y + fromBand.h - 14;
  const y2 = toBand.y + toBand.h * 0.38;
  const halfW = ch.width / 2;

  // Stone banks flanking the channel
  ctx.fillStyle = "#5c6458";
  ctx.beginPath();
  ctx.moveTo(ch.xTop - halfW - 6, y1);
  ctx.lineTo(ch.xTop + halfW + 6, y1);
  ctx.lineTo(ch.xBottom + halfW + 8, y2);
  ctx.lineTo(ch.xBottom - halfW - 8, y2);
  ctx.closePath();
  ctx.fill();

  // Flowing water body
  const waterGrad = ctx.createLinearGradient(ch.xTop, y1, ch.xBottom, y2);
  waterGrad.addColorStop(0, "#7ec4c0");
  waterGrad.addColorStop(0.5, "#9fd8d2");
  waterGrad.addColorStop(1, "#6ea89c");

  ctx.fillStyle = waterGrad;
  ctx.beginPath();
  ctx.moveTo(ch.xTop - halfW, y1);
  ctx.lineTo(ch.xTop + halfW, y1);
  ctx.lineTo(ch.xBottom + halfW + 2, y2);
  ctx.lineTo(ch.xBottom - halfW - 2, y2);
  ctx.closePath();
  ctx.fill();

  // Animated flowing streaks down the channel
  ctx.strokeStyle = "rgba(255, 250, 232, 0.55)";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const progress = (t * 1.15 + i * 0.33) % 1;
    const laneOffset = (i - 1) * (ch.width * 0.24);
    const sx = ch.xTop + (ch.xBottom - ch.xTop) * progress + laneOffset;
    const sy = y1 + (y2 - y1) * progress;
    const ex = sx + (ch.xBottom - ch.xTop) * 0.16;
    const ey = sy + (y2 - y1) * 0.16;

    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }

  // Animated splash ripple at the bottom of the channel
  const ripple = (t * 0.9) % 1;
  ctx.strokeStyle = `rgba(255, 250, 232, ${(1 - ripple) * 0.5})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(ch.xBottom, y2 + 2, 10 + ripple * 24, 3 + ripple * 6, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawPaddyTerraces(t) {
  for (let i = 0; i < TERRACES.length; i++) {
    drawTerraceBand(TERRACES[i], i, t);
  }

  for (const ch of CHANNELS) {
    drawWaterChannel(ch, t);
  }
}

function drawStartedBanner() {
  ctx.save();
  ctx.fillStyle = "rgba(18, 34, 25, 0.65)";
  ctx.strokeStyle = "rgba(240, 201, 117, 0.5)";
  ctx.lineWidth = 1.5;

  const boxWidth = 380;
  const boxHeight = 84;
  const x = (GAME_WIDTH - boxWidth) / 2;
  const y = 78;

  ctx.beginPath();
  ctx.roundRect(x, y, boxWidth, boxHeight, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#f8f1df";
  ctx.font = "bold 20px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("Game Initialized", GAME_WIDTH / 2, y + 36);

  ctx.fillStyle = "#e8d29c";
  ctx.font = "14px system-ui, sans-serif";
  ctx.fillText("Phase 2 canvas & water channels ready.", GAME_WIDTH / 2, y + 60);
  ctx.restore();
}

function render(timestamp) {
  state.time = timestamp * 0.001;

  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  drawSkyAndAstrolabe(state.time);
  drawDistantHills(state.time);
  drawPaddyTerraces(state.time);

  if (state.screen === "started") {
    drawStartedBanner();
  }

  requestAnimationFrame(render);
}

function init() {
  setupCanvas();
  window.addEventListener("resize", setupCanvas);

  startButton.addEventListener("click", () => {
    setScreen("started");
  });

  backButton.addEventListener("click", () => {
    setScreen("title");
  });

  setScreen("title");
  requestAnimationFrame(render);
}

init();
