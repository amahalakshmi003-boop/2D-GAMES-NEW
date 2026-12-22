// Terrace-Sluice Astrolable - Phase 1: Project Initialization
// Sets up the HTML5 canvas, renders the hillside paddy terrace scene,
// and connects the title screen and start button without later gameplay features.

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

function drawDistantHills() {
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

function drawTerraceBand(yTop, height, wallColor, waterColor, curveOffset, t) {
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
  ctx.strokeStyle = "rgba(255, 245, 210, 0.22)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    const shimmerX = ((i * 170 + t * (10 + i * 2)) % (GAME_WIDTH + 120)) - 60;
    const shimmerY = yTop + height * 0.35 + (i % 2) * 8;
    ctx.beginPath();
    ctx.moveTo(shimmerX, shimmerY);
    ctx.lineTo(shimmerX + 44, shimmerY);
    ctx.stroke();
  }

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

function drawPaddyTerraces(t) {
  const terraces = [
    { y: 268, h: 46, wall: "#3c5f3d", water: "#5c927d", curve: 10 },
    { y: 312, h: 52, wall: "#365736", water: "#6aa284", curve: -8 },
    { y: 362, h: 58, wall: "#2f4e30", water: "#77b08a", curve: 12 },
    { y: 418, h: 64, wall: "#29452a", water: "#83bc90", curve: -10 },
    { y: 480, h: 66, wall: "#223b23", water: "#689f78", curve: 8 },
  ];

  for (const band of terraces) {
    drawTerraceBand(band.y, band.h, band.wall, band.water, band.curve, t);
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
  ctx.fillText("Phase 1 canvas ready. Gameplay features come next.", GAME_WIDTH / 2, y + 60);
  ctx.restore();
}

function render(timestamp) {
  state.time = timestamp * 0.001;

  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  drawSkyAndAstrolabe(state.time);
  drawDistantHills();
  drawPaddyTerraces(state.time);

  if (state.screen === "started") {
    drawStartedBanner();
  }

  requestAnimationFrame(render);
}

function init() {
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
