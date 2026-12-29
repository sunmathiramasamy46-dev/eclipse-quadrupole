// Eclipse Quadrupole - Phase 1: Game Setup

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const phaseEl = document.getElementById("phase");
const overlay = document.getElementById("overlay");
const menuPanel = document.getElementById("menuPanel");
const instructionsPanel = document.getElementById("instructionsPanel");
const pausePanel = document.getElementById("pausePanel");
const playBtn = document.getElementById("playBtn");
const instructionsBtn = document.getElementById("instructionsBtn");
const backBtn = document.getElementById("backBtn");
const resumeBtn = document.getElementById("resumeBtn");
const menuBtn = document.getElementById("menuBtn");
const levelButtons = document.querySelectorAll(".level-btn");

// Logical game resolution
const WIDTH = 960;
const HEIGHT = 540;

// Game state
const state = {
  mode: "menu", // "menu" | "instructions" | "playing" | "paused"
  score: 0,
  phase: 1,
  selectedLevel: 1,
  time: 0,
  lastFrameTime: 0,
};

// Input state
const keys = new Set();
const pointer = {
  active: false,
  x: WIDTH / 2,
  y: HEIGHT / 2,
};

// Background starfield with color variation
const starColors = ["#e2e8f0", "#bae6fd", "#fef08a", "#ddd6fe"];
const stars = Array.from({ length: 130 }, () => ({
  x: Math.random() * WIDTH,
  y: Math.random() * HEIGHT,
  r: 0.5 + Math.random() * 1.8,
  twinkleOffset: Math.random() * Math.PI * 2,
  twinkleSpeed: 1.2 + Math.random() * 2.2,
  color: starColors[Math.floor(Math.random() * starColors.length)],
}));

// Player entity
const player = {
  x: WIDTH / 2,
  y: HEIGHT / 2,
  radius: 14,
  speed: 280,
};

// Quadrupole field nodes (placeholder anchors for future phases)
const poles = [
  { x: WIDTH * 0.28, y: HEIGHT * 0.3, polarity: 1, color: "#38bdf8" },
  { x: WIDTH * 0.72, y: HEIGHT * 0.3, polarity: -1, color: "#a78bfa" },
  { x: WIDTH * 0.28, y: HEIGHT * 0.7, polarity: -1, color: "#a78bfa" },
  { x: WIDTH * 0.72, y: HEIGHT * 0.7, polarity: 1, color: "#38bdf8" },
];

// Starter energy orb to verify movement & collision
const orb = {
  x: WIDTH * 0.5,
  y: HEIGHT * 0.24,
  radius: 9,
};

function setupCanvas() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = WIDTH * dpr;
  canvas.height = HEIGHT * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function respawnOrb() {
  const margin = 60;
  orb.x = margin + Math.random() * (WIDTH - margin * 2);
  orb.y = margin + Math.random() * (HEIGHT - margin * 2);
}

function showPanel(panel) {
  menuPanel.classList.add("hidden");
  instructionsPanel.classList.add("hidden");
  pausePanel.classList.add("hidden");
  if (panel) {
    panel.classList.remove("hidden");
    overlay.classList.add("visible");
  } else {
    overlay.classList.remove("visible");
  }
}

function showMainMenu() {
  state.mode = "menu";
  state.phase = state.selectedLevel;
  updateHUD();
  showPanel(menuPanel);
}

function startGame() {
  state.mode = "playing";
  state.score = 0;
  state.phase = state.selectedLevel;
  player.speed = 260 + state.selectedLevel * 25;
  player.x = WIDTH / 2;
  player.y = HEIGHT / 2;
  respawnOrb();
  updateHUD();
  showPanel(null);
}

function togglePause() {
  if (state.mode === "playing") {
    state.mode = "paused";
    showPanel(pausePanel);
  } else if (state.mode === "paused") {
    state.mode = "playing";
    showPanel(null);
  }
}

function updateHUD() {
  scoreEl.textContent = String(state.score);
  phaseEl.textContent = String(state.phase);
}

function update(dt) {
  state.time += dt;
  if (state.mode !== "playing") return;

  // Keyboard movement
  let dx = 0;
  let dy = 0;
  if (keys.has("ArrowLeft") || keys.has("KeyA")) dx -= 1;
  if (keys.has("ArrowRight") || keys.has("KeyD")) dx += 1;
  if (keys.has("ArrowUp") || keys.has("KeyW")) dy -= 1;
  if (keys.has("ArrowDown") || keys.has("KeyS")) dy += 1;

  if (dx !== 0 || dy !== 0) {
    const len = Math.hypot(dx, dy);
    player.x += (dx / len) * player.speed * dt;
    player.y += (dy / len) * player.speed * dt;
  } else if (pointer.active) {
    const toX = pointer.x - player.x;
    const toY = pointer.y - player.y;
    const dist = Math.hypot(toX, toY);
    if (dist > 4) {
      const step = Math.min(dist, player.speed * dt);
      player.x += (toX / dist) * step;
      player.y += (toY / dist) * step;
    }
  }

  // Clamp player inside bounds
  player.x = Math.max(player.radius, Math.min(WIDTH - player.radius, player.x));
  player.y = Math.max(player.radius, Math.min(HEIGHT - player.radius, player.y));

  // Collision with starter orb
  const distToOrb = Math.hypot(player.x - orb.x, player.y - orb.y);
  if (distToOrb < player.radius + orb.radius) {
    state.score += 10;
    updateHUD();
    respawnOrb();
  }
}

function drawBackground() {
  // Deep space sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, "#02040a");
  sky.addColorStop(0.6, "#060b1b");
  sky.addColorStop(1, "#0b132b");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Distant nebula clouds
  const neb1 = ctx.createRadialGradient(WIDTH * 0.2, HEIGHT * 0.25, 20, WIDTH * 0.2, HEIGHT * 0.25, 280);
  neb1.addColorStop(0, "rgba(56, 189, 248, 0.14)");
  neb1.addColorStop(0.55, "rgba(167, 139, 250, 0.06)");
  neb1.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = neb1;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const neb2 = ctx.createRadialGradient(WIDTH * 0.8, HEIGHT * 0.22, 10, WIDTH * 0.8, HEIGHT * 0.22, 240);
  neb2.addColorStop(0, "rgba(245, 196, 81, 0.13)");
  neb2.addColorStop(0.6, "rgba(249, 115, 22, 0.05)");
  neb2.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Twinkling stars
  for (const s of stars) {
    const alpha = 0.3 + 0.55 * Math.sin(state.time * s.twinkleSpeed + s.twinkleOffset);
    ctx.save();
    ctx.globalAlpha = Math.max(0.15, alpha);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawPlanets();
  drawObservatory();
}

function drawPlanets() {
  // Glowing ringed gas giant (upper-left)
  const gx = 155;
  const gy = 115;
  const gr = 42;

  ctx.save();
  const halo = ctx.createRadialGradient(gx, gy, gr * 0.7, gx, gy, gr * 2.1);
  halo.addColorStop(0, "rgba(56, 189, 248, 0.35)");
  halo.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(gx, gy, gr * 2.1, 0, Math.PI * 2);
  ctx.fill();

  // Back ring half
  ctx.translate(gx, gy);
  ctx.rotate(-0.28);
  ctx.strokeStyle = "rgba(186, 230, 253, 0.45)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, 0, gr * 1.95, gr * 0.48, 0, Math.PI, Math.PI * 2);
  ctx.stroke();

  // Planet body
  const body = ctx.createRadialGradient(-12, -12, 6, 0, 0, gr);
  body.addColorStop(0, "#7dd3fc");
  body.addColorStop(0.55, "#0284c7");
  body.addColorStop(1, "#0f172a");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, gr, 0, Math.PI * 2);
  ctx.fill();

  // Front ring half
  ctx.strokeStyle = "rgba(224, 242, 254, 0.65)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, 0, gr * 1.95, gr * 0.48, 0, 0, Math.PI);
  ctx.stroke();
  ctx.restore();

  // Glowing golden eclipse planet (upper-right)
  const ex = 815;
  const ey = 128;
  const er = 30;
  ctx.save();
  const corona = ctx.createRadialGradient(ex, ey, er * 0.85, ex, ey, er * 2.3);
  corona.addColorStop(0, "rgba(245, 196, 81, 0.55)");
  corona.addColorStop(0.45, "rgba(249, 115, 22, 0.18)");
  corona.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(ex, ey, er * 2.3, 0, Math.PI * 2);
  ctx.fill();

  const eBody = ctx.createRadialGradient(ex - 8, ey - 8, 4, ex, ey, er);
  eBody.addColorStop(0, "#fde68a");
  eBody.addColorStop(0.5, "#d97706");
  eBody.addColorStop(1, "#1e1b4b");
  ctx.fillStyle = eBody;
  ctx.beginPath();
  ctx.arc(ex, ey, er, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawObservatory() {
  ctx.save();

  // Curved glass observatory dome ribs
  ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(WIDTH / 2, HEIGHT + 180, 620, Math.PI * 1.18, Math.PI * 1.82);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(WIDTH / 2, HEIGHT + 250, 560, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  // Vertical dome struts
  ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
  ctx.lineWidth = 3;
  for (let i = 1; i <= 5; i++) {
    const x = (WIDTH / 6) * i;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(WIDTH / 2, HEIGHT * 0.45, x, HEIGHT);
    ctx.stroke();
  }

  // Scientific telescope array (bottom-left silhouette)
  ctx.fillStyle = "#080e1f";
  ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
  ctx.lineWidth = 1.5;

  // Dome base
  ctx.beginPath();
  ctx.arc(92, HEIGHT - 34, 46, Math.PI, 0);
  ctx.lineTo(138, HEIGHT);
  ctx.lineTo(46, HEIGHT);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Telescope tube & dish
  ctx.save();
  ctx.translate(92, HEIGHT - 58);
  ctx.rotate(-0.55 + Math.sin(state.time * 0.5) * 0.06);
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(-6, -42, 12, 42);
  ctx.strokeStyle = "rgba(245, 196, 81, 0.65)";
  ctx.strokeRect(-6, -42, 12, 42);

  // Subtle scanning beam
  const beam = ctx.createLinearGradient(0, -42, 0, -180);
  beam.addColorStop(0, "rgba(56, 189, 248, 0.25)");
  beam.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(-4, -42);
  ctx.lineTo(4, -42);
  ctx.lineTo(26, -180);
  ctx.lineTo(-26, -180);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Bottom scientific console deck
  ctx.fillStyle = "rgba(6, 11, 27, 0.86)";
  ctx.beginPath();
  ctx.moveTo(0, HEIGHT - 28);
  ctx.lineTo(WIDTH, HEIGHT - 28);
  ctx.lineTo(WIDTH, HEIGHT);
  ctx.lineTo(0, HEIGHT);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, HEIGHT - 28);
  ctx.lineTo(WIDTH, HEIGHT - 28);
  ctx.stroke();

  // Holographic telemetry waveform bars
  for (let i = 0; i < 16; i++) {
    const barH = 4 + 8 * Math.abs(Math.sin(state.time * 2.5 + i * 0.6));
    const bx = 660 + i * 11;
    ctx.fillStyle = i % 3 === 0 ? "rgba(245, 196, 81, 0.7)" : "rgba(56, 189, 248, 0.65)";
    ctx.fillRect(bx, HEIGHT - 8 - barH, 6, barH);
  }

  // Mini radar dial (bottom-right)
  const rx = 890;
  const ry = HEIGHT - 14;
  ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
  ctx.beginPath();
  ctx.arc(rx, ry, 10, 0, Math.PI * 2);
  ctx.stroke();
  const sweep = state.time * 2.2;
  ctx.beginPath();
  ctx.moveTo(rx, ry);
  ctx.lineTo(rx + Math.cos(sweep) * 10, ry + Math.sin(sweep) * 10);
  ctx.strokeStyle = "#f5c451";
  ctx.stroke();

  ctx.restore();
}

function drawQuadrupoleField() {
  ctx.save();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(poles[0].x, poles[0].y);
  ctx.lineTo(poles[1].x, poles[1].y);
  ctx.lineTo(poles[3].x, poles[3].y);
  ctx.lineTo(poles[2].x, poles[2].y);
  ctx.closePath();
  ctx.stroke();

  for (const p of poles) {
    const pulse = 1 + 0.15 * Math.sin(state.time * 3 + p.x);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 18 * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = p.color;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  }
  ctx.restore();
}

function drawOrb() {
  const pulse = 1 + 0.18 * Math.sin(state.time * 5);
  ctx.save();
  ctx.shadowColor = "#f5c451";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "#f5c451";
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, orb.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlayer() {
  ctx.save();
  ctx.shadowColor = "#38bdf8";
  ctx.shadowBlur = 20;

  // Outer ring
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.stroke();

  // Eclipse core
  ctx.fillStyle = "#0b1120";
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius - 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function render() {
  drawBackground();
  drawQuadrupoleField();
  drawOrb();
  drawPlayer();
}

function loop(timestamp) {
  if (!state.lastFrameTime) state.lastFrameTime = timestamp;
  const dt = Math.min((timestamp - state.lastFrameTime) / 1000, 0.05);
  state.lastFrameTime = timestamp;

  update(dt);
  render();
  requestAnimationFrame(loop);
}

// Event listeners
window.addEventListener("keydown", (e) => {
  keys.add(e.code);
  if (e.code === "KeyP" && (state.mode === "playing" || state.mode === "paused")) {
    togglePause();
  }
});

window.addEventListener("keyup", (e) => {
  keys.delete(e.code);
});

canvas.addEventListener("pointermove", (e) => {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * WIDTH;
  pointer.y = ((e.clientY - rect.top) / rect.height) * HEIGHT;
  pointer.active = true;
});

canvas.addEventListener("pointerleave", () => {
  pointer.active = false;
});

levelButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    state.selectedLevel = Number(btn.dataset.level);
    levelButtons.forEach((b) => b.classList.toggle("active", b === btn));
    state.phase = state.selectedLevel;
    updateHUD();
  });
});

playBtn.addEventListener("click", startGame);

instructionsBtn.addEventListener("click", () => {
  state.mode = "instructions";
  showPanel(instructionsPanel);
});

backBtn.addEventListener("click", showMainMenu);
resumeBtn.addEventListener("click", togglePause);
menuBtn.addEventListener("click", showMainMenu);

// Initialize
setupCanvas();
window.addEventListener("resize", setupCanvas);
requestAnimationFrame(loop);
