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

// Background starfield
const stars = Array.from({ length: 90 }, () => ({
  x: Math.random() * WIDTH,
  y: Math.random() * HEIGHT,
  r: 0.6 + Math.random() * 1.6,
  twinkleOffset: Math.random() * Math.PI * 2,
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
  ctx.fillStyle = "#03050a";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Subtle radial eclipse glow
  const glow = ctx.createRadialGradient(
    WIDTH / 2,
    HEIGHT / 2,
    10,
    WIDTH / 2,
    HEIGHT / 2,
    300
  );
  glow.addColorStop(0, "rgba(245, 196, 81, 0.14)");
  glow.addColorStop(0.5, "rgba(56, 189, 248, 0.05)");
  glow.addColorStop(1, "rgba(3, 5, 10, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Stars
  for (const s of stars) {
    const alpha = 0.35 + 0.45 * Math.sin(state.time * 2 + s.twinkleOffset);
    ctx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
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
