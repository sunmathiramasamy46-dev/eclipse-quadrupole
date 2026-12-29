// Eclipse Quadrupole - Phase 1: Game Setup

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const phaseEl = document.getElementById("phase");
const energyFillEl = document.getElementById("energyFill");
const energyValueEl = document.getElementById("energyValue");
const focusFillEl = document.getElementById("focusFill");
const focusValueEl = document.getElementById("focusValue");
const stabilityFillEl = document.getElementById("stabilityFill");
const stabilityValueEl = document.getElementById("stabilityValue");
const progressFillEl = document.getElementById("progressFill");
const progressValueEl = document.getElementById("progressValue");
const overlay = document.getElementById("overlay");
const menuPanel = document.getElementById("menuPanel");
const instructionsPanel = document.getElementById("instructionsPanel");
const pausePanel = document.getElementById("pausePanel");
const victoryPanel = document.getElementById("victoryPanel");
const victorySubtitle = document.getElementById("victorySubtitle");
const victoryScore = document.getElementById("victoryScore");
const victoryStability = document.getElementById("victoryStability");
const victoryEnergy = document.getElementById("victoryEnergy");
const nextLevelBtn = document.getElementById("nextLevelBtn");
const replayBtn = document.getElementById("replayBtn");
const victoryMenuBtn = document.getElementById("victoryMenuBtn");
const gameOverPanel = document.getElementById("gameOverPanel");
const gameOverSubtitle = document.getElementById("gameOverSubtitle");
const gameOverLevel = document.getElementById("gameOverLevel");
const gameOverScore = document.getElementById("gameOverScore");
const gameOverTarget = document.getElementById("gameOverTarget");
const retryBtn = document.getElementById("retryBtn");
const gameOverMenuBtn = document.getElementById("gameOverMenuBtn");
const playBtn = document.getElementById("playBtn");
const instructionsBtn = document.getElementById("instructionsBtn");
const backBtn = document.getElementById("backBtn");
const resumeBtn = document.getElementById("resumeBtn");
const menuBtn = document.getElementById("menuBtn");
const levelButtons = document.querySelectorAll(".level-btn");
const umbraSlider = document.getElementById("umbraSlider");
const penumbraSlider = document.getElementById("penumbraSlider");
const umbraValue = document.getElementById("umbraValue");
const penumbraValue = document.getElementById("penumbraValue");
const quadResetBtn = document.getElementById("quadResetBtn");
const instantRestartBtn = document.getElementById("instantRestartBtn");
const tutorialCard = document.getElementById("tutorialCard");
const tutorialCloseBtn = document.getElementById("tutorialCloseBtn");
const tutStepMove = document.getElementById("tutStepMove");
const tutStepUmbra = document.getElementById("tutStepUmbra");
const tutStepPenumbra = document.getElementById("tutStepPenumbra");

const tutorial = {
  dismissed: false,
  moved: false,
  usedUmbra: false,
  usedPenumbra: false,
};

function updateTutorialCard() {
  const show = state.mode === "playing" && state.phase === 1 && !tutorial.dismissed;
  tutorialCard.classList.toggle("hidden", !show);
  tutStepMove.classList.toggle("done", tutorial.moved);
  tutStepUmbra.classList.toggle("done", tutorial.usedUmbra);
  tutStepPenumbra.classList.toggle("done", tutorial.usedPenumbra);
}

// Logical game resolution
const WIDTH = 960;
const HEIGHT = 540;

// Exactly two playable levels
const LEVELS = {
  1: { name: "Orbital Calm", targetScore: 100, ionCount: 6, ionSpeed: 0.09, swayAmp: 0.045, swayFreq: 0.9, tubeSpeed: 0.36, startEnergy: 100, energyRecharge: 10, energyCostMult: 1 },
  2: { name: "Solar Surge", targetScore: 150, ionCount: 12, ionSpeed: 0.19, swayAmp: 0.105, swayFreq: 1.55, tubeSpeed: 0.44, startEnergy: 80, energyRecharge: 6.5, energyCostMult: 1.45 },
};

function getCurrentLevelConfig() {
  return LEVELS[state.phase] || LEVELS[1];
}

// Game state
const state = {
  mode: "menu", // "menu" | "instructions" | "playing" | "paused"
  score: 0,
  phase: 1,
  selectedLevel: 1,
  energy: 100, // Limited energy for quadrupole adjustment (0..100)
  maxEnergy: 100,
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

// Player entity moving along the winding ion tube
const player = {
  tubeT: 0.5,
  tubeSpeed: 0.38,
  boundaryFlash: 0,
  x: WIDTH / 2,
  y: HEIGHT / 2,
  radius: 13,
  speed: 280,
};

// Quadrupole mechanism state (Umbra = focus, Penumbra = direction bias)
const quadrupole = {
  umbra: 0.5,    // 0 (diffuse) .. 1 (tightly focused)
  penumbra: 0.0, // -1 (reverse) .. +1 (forward)
};

function syncQuadrupoleUI() {
  const uPct = Math.round(quadrupole.umbra * 100);
  const pPct = Math.round(quadrupole.penumbra * 100);
  umbraSlider.value = String(uPct);
  penumbraSlider.value = String(pPct);
  umbraValue.textContent = `${uPct}%`;
  penumbraValue.textContent = `${pPct > 0 ? "+" : ""}${pPct}%`;
}

// Quadrupole field nodes
const poles = [
  { x: WIDTH * 0.28, y: HEIGHT * 0.3, polarity: 1, color: "#38bdf8" },
  { x: WIDTH * 0.72, y: HEIGHT * 0.3, polarity: -1, color: "#a78bfa" },
  { x: WIDTH * 0.28, y: HEIGHT * 0.7, polarity: -1, color: "#a78bfa" },
  { x: WIDTH * 0.72, y: HEIGHT * 0.7, polarity: 1, color: "#38bdf8" },
];

// Crystal payload resting on a tilting balance beam
const crystalPayload = {
  pivotX: WIDTH / 2,
  pivotY: 112,
  halfLength: 125,
  angle: 0,      // radians
  angularVel: 0, // dynamic tilt velocity
  offset: 0,     // -1 (left tip) .. +1 (right tip)
  vel: 0,
  integrity: 100,
  flashTimer: 0,
  status: "STABLE", // "STABLE" | "WARNING" | "SHATTERED"
};

function resetCrystalPayload() {
  crystalPayload.angle = 0;
  crystalPayload.angularVel = 0;
  crystalPayload.offset = 0;
  crystalPayload.vel = 0;
  crystalPayload.integrity = 100;
  crystalPayload.flashTimer = 0;
  crystalPayload.status = "STABLE";
}

function updateCrystalPayload(dt) {
  if (crystalPayload.flashTimer > 0) {
    crystalPayload.flashTimer = Math.max(0, crystalPayload.flashTimer - dt);
  }

  // Dynamic beam tilt: responds to player position + Penumbra fine trim + solar penumbra sweep
  const cfg = getCurrentLevelConfig();
  const playerTilt = (player.tubeT - 0.5) * 0.65;
  const trimTilt = quadrupole.penumbra * 0.28;
  const penumbraEffect = getPenumbraIntensityAt(crystalPayload.pivotX);
  const sway = Math.sin(state.time * cfg.swayFreq) * (cfg.swayAmp + penumbraEffect * 0.14);
  const targetAngle = Math.max(-0.48, Math.min(0.48, playerTilt + trimTilt + sway));

  // Spring-damped rotational physics for responsive beam feel
  const springK = 18;
  const damping = 5.5;
  crystalPayload.angularVel += (targetAngle - crystalPayload.angle) * springK * dt;
  crystalPayload.angularVel *= Math.exp(-damping * dt);
  crystalPayload.angle += crystalPayload.angularVel * dt;

  // Gravity slides the crystal; Umbra (focus) stabilizes it toward the center
  const gravity = state.phase === 2 ? 1.32 : 1.15;
  const penumbraDisturb = state.phase === 2 && quadrupole.umbra < 0.4 ? penumbraEffect * 0.45 : 0;
  const stabilize = quadrupole.umbra * 0.65;
  crystalPayload.vel += (Math.sin(crystalPayload.angle) * (gravity + penumbraDisturb) - crystalPayload.offset * stabilize) * dt;
  crystalPayload.vel *= Math.pow(0.28, dt); // gentle magnetic damping
  crystalPayload.offset += crystalPayload.vel * dt;

  const absOffset = Math.abs(crystalPayload.offset);
  if (absOffset >= 1.02) {
    // Crystal slipped off the beam -> Game Over
    crystalPayload.status = "SHATTERED";
    crystalPayload.integrity = 0;
    triggerGameOver("The crystal slipped off the tilting beam!");
  } else if (absOffset > 0.68) {
    crystalPayload.status = "WARNING";
    crystalPayload.integrity = Math.max(0, crystalPayload.integrity - dt * 28);
    if (crystalPayload.integrity <= 0) {
      crystalPayload.status = "SHATTERED";
      triggerGameOver("Crystal stability dropped to 0%!");
    }
  } else {
    crystalPayload.status = "STABLE";
    crystalPayload.integrity = Math.min(100, crystalPayload.integrity + dt * 10);
  }
}

function drawCrystalPayload() {
  const { pivotX, pivotY, halfLength, angle, offset, integrity, status, flashTimer } = crystalPayload;

  ctx.save();
  ctx.translate(pivotX, pivotY);

  // Fulcrum pedestal arc
  ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.stroke();

  // Tilting beam
  ctx.save();
  ctx.rotate(angle);

  // Beam body
  ctx.strokeStyle = status === "WARNING" ? "#f97316" : "#38bdf8";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-halfLength, 0);
  ctx.lineTo(halfLength, 0);
  ctx.stroke();

  // Center safe-zone highlight ticks
  ctx.strokeStyle = "rgba(245, 196, 81, 0.85)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-halfLength * 0.25, -6);
  ctx.lineTo(-halfLength * 0.25, 6);
  ctx.moveTo(halfLength * 0.25, -6);
  ctx.lineTo(halfLength * 0.25, 6);
  ctx.stroke();

  // Fragile glowing crystal riding on the beam with gentle levitation & shimmer
  const cx = offset * halfLength;
  const bob = Math.sin(state.time * 4.2) * 2.2;
  const cy = -18 + bob;
  const crystalColor = flashTimer > 0 || status === "WARNING" ? "#fb7185" : "#67e8f9";
  const crystalCore = flashTimer > 0 || status === "WARNING" ? "#ffe4e6" : "#ecfeff";

  // Soft solar shadow cast onto the beam beneath the crystal
  ctx.fillStyle = "rgba(2, 6, 23, 0.45)";
  ctx.beginPath();
  ctx.ellipse(cx, 0, 11 + Math.abs(bob) * 0.6, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowColor = crystalColor;
  ctx.shadowBlur = 18 + Math.sin(state.time * 5) * 4;
  ctx.fillStyle = crystalColor;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 16);
  ctx.lineTo(cx + 10, cy);
  ctx.lineTo(cx, cy + 16);
  ctx.lineTo(cx - 10, cy);
  ctx.closePath();
  ctx.fill();

  // Inner facet highlight
  ctx.shadowBlur = 0;
  ctx.fillStyle = crystalCore;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 8);
  ctx.lineTo(cx + 4, cy);
  ctx.lineTo(cx, cy + 8);
  ctx.lineTo(cx - 4, cy);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  // Minimal integrity bar under the fulcrum
  const barW = 76;
  const barH = 4;
  ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
  ctx.fillRect(-barW / 2, 16, barW, barH);
  ctx.fillStyle = status === "WARNING" ? "#fb7185" : "#f5c451";
  ctx.fillRect(-barW / 2, 16, barW * (integrity / 100), barH);

  // Live tilt angle readout (degrees)
  const deg = (angle * (180 / Math.PI)).toFixed(1);
  ctx.fillStyle = "rgba(186, 230, 253, 0.78)";
  ctx.font = "600 10px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${deg > 0 ? "+" : ""}${deg}°`, 0, 32);

  ctx.restore();
}

// Starter energy orb to verify movement & collision
const orb = {
  x: WIDTH * 0.5,
  y: HEIGHT * 0.24,
  radius: 9,
};

// Glowing particle effects
let particles = [];

function spawnParticles(x, y, color, count = 10, speed = 75) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: 0.45 + Math.random() * 0.35,
      maxLife: 0.8,
      r: 1.5 + Math.random() * 2.5,
      color,
    });
  }
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.pow(0.25, dt);
    p.vy *= Math.pow(0.25, dt);
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }
}

function drawParticles() {
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// Moving solar penumbras that sweep across the observatory environment
let solarPenumbras = [];

function spawnSolarPenumbrasForLevel(level) {
  const count = level === 2 ? 2 : 1;
  solarPenumbras = Array.from({ length: count }, (_, i) => ({
    x: i === 0 ? -120 : WIDTH + 120,
    y: level === 2 ? 200 + i * 110 : 255,
    radius: level === 2 ? 115 : 95,
    speed: (level === 2 ? 95 : 52) * (i % 2 === 0 ? 1 : -1),
  }));
}

function updateSolarPenumbras(dt) {
  for (const sp of solarPenumbras) {
    sp.x += sp.speed * dt;
    if (sp.speed > 0 && sp.x - sp.radius > WIDTH + 40) {
      sp.x = -sp.radius - 40;
    } else if (sp.speed < 0 && sp.x + sp.radius < -40) {
      sp.x = WIDTH + sp.radius + 40;
    }
  }
}

function getPenumbraIntensityAt(x) {
  let intensity = 0;
  for (const sp of solarPenumbras) {
    const d = Math.abs(x - sp.x);
    if (d < sp.radius) {
      intensity = Math.max(intensity, 1 - d / sp.radius);
    }
  }
  return intensity;
}

function drawSolarPenumbras() {
  for (const sp of solarPenumbras) {
    ctx.save();
    const grad = ctx.createRadialGradient(sp.x, sp.y, sp.radius * 0.15, sp.x, sp.y, sp.radius);
    grad.addColorStop(0, "rgba(2, 6, 23, 0.52)");
    grad.addColorStop(0.55, "rgba(15, 23, 42, 0.28)");
    grad.addColorStop(0.82, "rgba(249, 115, 22, 0.2)");
    grad.addColorStop(1, "rgba(249, 115, 22, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, sp.radius, 0, Math.PI * 2);
    ctx.fill();

    // Subtle penumbra outer eclipse ring
    ctx.strokeStyle = "rgba(245, 196, 81, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, sp.radius * 0.82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

// Drifting ions moving through the winding tube
let ions = [];

function spawnIonsForLevel(level) {
  const cfg = LEVELS[level] || LEVELS[1];
  const count = cfg.ionCount;
  ions = Array.from({ length: count }, (_, i) => {
    const polarity = i % 2 === 0 ? 1 : -1;
    const baseSpeed = cfg.ionSpeed + Math.random() * 0.04;
    return {
      t: i / count,
      speed: polarity === 1 ? baseSpeed : -baseSpeed * 0.85,
      polarity,
      radius: 7 + (i % 3),
      wobble: (Math.random() - 0.5) * 6,
      phase: Math.random() * Math.PI * 2,
      focused: false,
      focusCooldown: 0,
    };
  });
}

function updateIons(dt) {
  // Penumbra shifts ion direction/speed; Umbra dampens drift into a focused beam
  const directionBias = quadrupole.penumbra * 0.22;
  const focusScale = 1 - quadrupole.umbra * 0.45;
  for (const ion of ions) {
    const ptBefore = getIonTubePoint(ion.t);
    const penumbraBoost = 1 + getPenumbraIntensityAt(ptBefore.x) * 0.45;
    const velocity = (ion.speed * focusScale + directionBias) * penumbraBoost;
    ion.t += velocity * dt;
    if (ion.t > 1) ion.t -= 1;
    if (ion.t < 0) ion.t += 1;

    if (ion.focusCooldown > 0) {
      ion.focusCooldown = Math.max(0, ion.focusCooldown - dt);
    }

    // Check if the player is actively focusing this ion through the winding tube
    const distT = Math.min(Math.abs(ion.t - player.tubeT), 1 - Math.abs(ion.t - player.tubeT));
    const isFocused = state.mode === "playing" && distT < 0.085 && quadrupole.umbra >= 0.55;
    ion.focused = isFocused;
    if (isFocused && ion.focusCooldown <= 0) {
      const inPenumbra = getPenumbraIntensityAt(ptBefore.x) > 0.2;
      const bonus = state.phase === 2 && inPenumbra ? 10 : 5;
      state.score += bonus;
      spawnParticles(ptBefore.x, ptBefore.y, inPenumbra ? "#fb923c" : "#f5c451", 8, 65);
      // Level 2 synergy: focusing ions restores a small amount of crystal stability & energy
      if (state.phase === 2) {
        crystalPayload.integrity = Math.min(100, crystalPayload.integrity + 6);
        state.energy = Math.min(state.maxEnergy, state.energy + 5);
      }
      ion.focusCooldown = 1.4;
      updateHUD();
    }
  }

  // Ion-to-ion collision detection & elastic deflection along the winding tube
  for (let i = 0; i < ions.length; i++) {
    for (let j = i + 1; j < ions.length; j++) {
      const a = ions[i];
      const b = ions[j];
      const dtPos = Math.abs(a.t - b.t);
      const minGap = 0.024;
      if (dtPos < minGap && dtPos > 0.0001) {
        const tempSpeed = a.speed;
        a.speed = b.speed;
        b.speed = tempSpeed;
        const push = (minGap - dtPos) * 0.5;
        if (a.t < b.t) {
          a.t -= push;
          b.t += push;
        } else {
          a.t += push;
          b.t -= push;
        }
      }
    }
  }
}

function drawIons() {
  // Higher Umbra tightens ion wobble toward the center of the winding tube
  const spread = 1 - quadrupole.umbra * 0.85;
  for (const ion of ions) {
    const pt = getIonTubePoint(ion.t);
    const sway = (Math.sin(state.time * 3.5 + ion.phase) * 5 + ion.wobble * 0.8) * spread;
    const x = pt.x;
    const y = pt.y + sway;
    const color = ion.polarity === 1 ? "#38bdf8" : "#c084fc";
    const core = ion.polarity === 1 ? "#e0f2fe" : "#f3e8ff";

    // Ion plasma trail along the winding tube
    const trailDir = ion.speed >= 0 ? -1 : 1;
    const trailT = (ion.t + trailDir * 0.022 + 1) % 1;
    const trailPt = getIonTubePoint(trailT);
    ctx.save();
    const trailGrad = ctx.createLinearGradient(x, y, trailPt.x, trailPt.y);
    trailGrad.addColorStop(0, ion.polarity === 1 ? "rgba(56, 189, 248, 0.55)" : "rgba(192, 132, 252, 0.55)");
    trailGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.strokeStyle = trailGrad;
    ctx.lineWidth = ion.radius * 0.9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(trailPt.x, trailPt.y);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    // Focus lock-on ring and tether beam when player focuses the ion
    if (ion.focused) {
      ctx.strokeStyle = "rgba(245, 196, 81, 0.7)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(player.x, player.y);
      ctx.lineTo(x, y);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x, y, ion.radius + 5, 0, Math.PI * 2);
      ctx.strokeStyle = "#f5c451";
      ctx.stroke();
    }

    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, ion.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(x, y, ion.radius * 0.48, 0, Math.PI * 2);
    ctx.fill();

    // Polarity sign
    ctx.fillStyle = "#090d16";
    ctx.font = "bold 9px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(ion.polarity === 1 ? "+" : "−", x, y + 0.5);
    ctx.restore();
  }
}

function setupCanvas() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = WIDTH * dpr;
  canvas.height = HEIGHT * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function respawnOrb() {
  let nextT = Math.random() * 0.9 + 0.05;
  if (Math.abs(nextT - player.tubeT) < 0.15) {
    nextT = (nextT + 0.35) % 0.9 + 0.05;
  }
  const pt = getIonTubePoint(nextT);
  orb.t = nextT;
  orb.x = pt.x;
  orb.y = pt.y;
}

function showPanel(panel) {
  menuPanel.classList.add("hidden");
  instructionsPanel.classList.add("hidden");
  pausePanel.classList.add("hidden");
  victoryPanel.classList.add("hidden");
  gameOverPanel.classList.add("hidden");
  if (panel) {
    panel.classList.remove("hidden");
    overlay.classList.add("visible");
  } else {
    overlay.classList.remove("visible");
  }
}

function triggerGameOver(reason) {
  state.mode = "gameover";
  const cfg = getCurrentLevelConfig();
  gameOverSubtitle.textContent = `${reason} (Level ${state.phase}: ${cfg.name})`;
  gameOverLevel.textContent = String(state.phase);
  gameOverScore.textContent = String(state.score);
  gameOverTarget.textContent = String(cfg.targetScore);
  showPanel(gameOverPanel);
  updateTutorialCard();
}

function triggerVictory() {
  state.mode = "victory";
  const cfg = getCurrentLevelConfig();
  victorySubtitle.textContent = `Level ${state.phase} (${cfg.name}) — Ions focused and crystal stabilized.`;
  victoryScore.textContent = String(state.score);
  victoryStability.textContent = `${Math.round(crystalPayload.integrity)}%`;
  victoryEnergy.textContent = `${Math.round(state.energy)}%`;
  nextLevelBtn.style.display = state.phase < 2 ? "inline-block" : "none";
  showPanel(victoryPanel);
  updateTutorialCard();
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
  const cfg = getCurrentLevelConfig();
  state.energy = cfg.startEnergy;
  player.tubeT = 0.5;
  player.tubeSpeed = cfg.tubeSpeed;
  const startPt = getIonTubePoint(player.tubeT);
  player.x = startPt.x;
  player.y = startPt.y;
  spawnIonsForLevel(state.selectedLevel);
  spawnSolarPenumbrasForLevel(state.selectedLevel);
  particles = [];
  quadrupole.umbra = 0.5;
  quadrupole.penumbra = 0;
  syncQuadrupoleUI();
  resetCrystalPayload();
  tutorial.dismissed = false;
  tutorial.moved = false;
  tutorial.usedUmbra = false;
  tutorial.usedPenumbra = false;
  respawnOrb();
  updateHUD();
  showPanel(null);
  updateTutorialCard();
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

  // Energy
  const pct = Math.max(0, Math.min(100, Math.round(state.energy)));
  energyFillEl.style.width = `${pct}%`;
  energyFillEl.classList.toggle("low", pct <= 25);
  energyValueEl.textContent = `${pct}%`;

  // Ion Focus (from Umbra control)
  const focusPct = Math.round(quadrupole.umbra * 100);
  focusFillEl.style.width = `${focusPct}%`;
  focusValueEl.textContent = `${focusPct}%`;

  // Crystal Stability
  const stabPct = Math.max(0, Math.min(100, Math.round(crystalPayload.integrity)));
  stabilityFillEl.style.width = `${stabPct}%`;
  stabilityFillEl.classList.toggle("low", stabPct <= 35);
  stabilityValueEl.textContent = `${stabPct}%`;

  // Level Progress (based on current level config targetScore)
  const targetScore = getCurrentLevelConfig().targetScore;
  const progPct = Math.min(100, Math.round((state.score / targetScore) * 100));
  progressFillEl.style.width = `${progPct}%`;
  progressValueEl.textContent = `${progPct}%`;
}

function consumeEnergy(amount) {
  if (state.energy <= 0) return false;
  state.energy = Math.max(0, state.energy - amount);
  updateHUD();
  return true;
}

function update(dt) {
  state.time += dt;
  if (state.mode === "paused") return;
  updateSolarPenumbras(dt);
  updateIons(dt);
  updateParticles(dt);
  if (state.mode !== "playing") return;
  updateCrystalPayload(dt);
  updateHUD();

  // Check level completion: target score reached + crystal stabilized
  const targetScore = getCurrentLevelConfig().targetScore;
  if (state.score >= targetScore && crystalPayload.status === "STABLE") {
    triggerVictory();
    return;
  }

  // Keyboard movement along the winding ion tube
  let moveDir = 0;
  if (keys.has("ArrowLeft") || keys.has("KeyA") || keys.has("ArrowDown") || keys.has("KeyS")) {
    moveDir -= 1;
  }
  if (keys.has("ArrowRight") || keys.has("KeyD") || keys.has("ArrowUp") || keys.has("KeyW")) {
    moveDir += 1;
  }

  // Tube boundary collision detection
  if (player.boundaryFlash > 0) {
    player.boundaryFlash = Math.max(0, player.boundaryFlash - dt * 3);
  }
  const boost = keys.has("ShiftLeft") || keys.has("ShiftRight") ? 1.5 : 1;
  if (moveDir !== 0) {
    const nextT = player.tubeT + moveDir * player.tubeSpeed * boost * dt;
    if (nextT <= 0.01 || nextT >= 0.99) {
      player.tubeT = Math.max(0.01, Math.min(0.99, nextT));
      player.boundaryFlash = 1;
    } else {
      player.tubeT = nextT;
    }
    if (!tutorial.moved) {
      tutorial.moved = true;
      updateTutorialCard();
    }
  }

  // Keyboard shortcuts for Umbra (Z/X) and Penumbra (Q/E) — consume energy scaled by level
  const cfg = getCurrentLevelConfig();
  const keyCost = dt * 26 * cfg.energyCostMult;
  let usedEnergy = false;
  if (keys.has("KeyZ") && consumeEnergy(keyCost)) {
    quadrupole.umbra = Math.max(0, quadrupole.umbra - dt * 0.6);
    syncQuadrupoleUI();
    tutorial.usedUmbra = true;
    updateTutorialCard();
    usedEnergy = true;
  }
  if (keys.has("KeyX") && consumeEnergy(keyCost)) {
    quadrupole.umbra = Math.min(1, quadrupole.umbra + dt * 0.6);
    syncQuadrupoleUI();
    tutorial.usedUmbra = true;
    updateTutorialCard();
    usedEnergy = true;
  }
  if (keys.has("KeyQ") && consumeEnergy(keyCost)) {
    quadrupole.penumbra = Math.max(-1, quadrupole.penumbra - dt * 0.8);
    syncQuadrupoleUI();
    tutorial.usedPenumbra = true;
    updateTutorialCard();
    usedEnergy = true;
  }
  if (keys.has("KeyE") && consumeEnergy(keyCost)) {
    quadrupole.penumbra = Math.min(1, quadrupole.penumbra + dt * 0.8);
    syncQuadrupoleUI();
    tutorial.usedPenumbra = true;
    updateTutorialCard();
    usedEnergy = true;
  }

  // Recharge quadrupole energy slowly when not actively adjusting
  if (!usedEnergy && state.energy < state.maxEnergy) {
    state.energy = Math.min(state.maxEnergy, state.energy + dt * cfg.energyRecharge);
    updateHUD();
  }

  // Snap player position onto the winding ion tube curve
  const pt = getIonTubePoint(player.tubeT);
  player.x = pt.x;
  player.y = pt.y;

  // Collision with starter orb along the tube
  const distToOrb = Math.hypot(player.x - orb.x, player.y - orb.y);
  if (distToOrb < player.radius + orb.radius) {
    state.score += 10;
    state.energy = Math.min(state.maxEnergy, state.energy + 20);
    spawnParticles(orb.x, orb.y, "#f5c451", 14, 95);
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
  // Field frame lines between the 4 poles
  ctx.strokeStyle = `rgba(148, 163, 184, ${(0.1 + quadrupole.umbra * 0.2).toFixed(2)})`;
  ctx.lineWidth = 1 + quadrupole.umbra * 0.8;
  ctx.beginPath();
  ctx.moveTo(poles[0].x, poles[0].y);
  ctx.lineTo(poles[1].x, poles[1].y);
  ctx.lineTo(poles[3].x, poles[3].y);
  ctx.lineTo(poles[2].x, poles[2].y);
  ctx.closePath();
  ctx.stroke();

  // Central Umbra-Penumbra eclipse aperture
  const cx = WIDTH / 2;
  const cy = HEIGHT / 2;
  const apertureRadius = 90 - quadrupole.umbra * 42;
  ctx.beginPath();
  ctx.arc(cx, cy, apertureRadius, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(245, 196, 81, ${(0.22 + quadrupole.umbra * 0.45).toFixed(2)})`;
  ctx.lineWidth = 1.5 + quadrupole.umbra * 1.5;
  ctx.stroke();

  // Penumbra directional shift indicator arc
  const shiftAngle = quadrupole.penumbra * Math.PI * 0.6;
  ctx.beginPath();
  ctx.arc(cx, cy, apertureRadius + 14, -0.4 + shiftAngle, 0.4 + shiftAngle);
  ctx.strokeStyle = quadrupole.penumbra >= 0 ? "#38bdf8" : "#c084fc";
  ctx.lineWidth = 3;
  ctx.stroke();

  for (const p of poles) {
    const pulse = 1 + (0.12 + quadrupole.umbra * 0.12) * Math.sin(state.time * 3 + p.x);
    ctx.beginPath();
    ctx.arc(p.x, p.y, (16 + quadrupole.umbra * 8) * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = p.color;
    ctx.globalAlpha = 0.25 + quadrupole.umbra * 0.35;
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
  const ringColor = player.boundaryFlash > 0.1 ? "#f97316" : "#38bdf8";
  ctx.shadowColor = ringColor;
  ctx.shadowBlur = player.boundaryFlash > 0.1 ? 26 : 20;

  // Outer ring
  ctx.strokeStyle = ringColor;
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

function drawObservatoryBalconies() {
  ctx.save();

  const balconies = [
    { side: "left", x: 0, w: 190, y: 315 },
    { side: "right", x: WIDTH - 190, w: 190, y: 315 },
  ];

  for (const b of balconies) {
    // Support struts angled to the floor
    ctx.strokeStyle = "rgba(100, 116, 139, 0.45)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    if (b.side === "left") {
      ctx.moveTo(b.x + 30, b.y + 16);
      ctx.lineTo(b.x + 12, HEIGHT - 28);
      ctx.moveTo(b.x + 135, b.y + 16);
      ctx.lineTo(b.x + 80, HEIGHT - 28);
    } else {
      ctx.moveTo(b.x + b.w - 30, b.y + 16);
      ctx.lineTo(b.x + b.w - 12, HEIGHT - 28);
      ctx.moveTo(b.x + b.w - 135, b.y + 16);
      ctx.lineTo(b.x + b.w - 80, HEIGHT - 28);
    }
    ctx.stroke();

    // Balcony deck slab
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = "rgba(56, 189, 248, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (b.side === "left") {
      ctx.moveTo(0, b.y);
      ctx.lineTo(b.w, b.y);
      ctx.lineTo(b.w - 18, b.y + 16);
      ctx.lineTo(0, b.y + 16);
    } else {
      ctx.moveTo(WIDTH, b.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(b.x + 18, b.y + 16);
      ctx.lineTo(WIDTH, b.y + 16);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing trim line under deck
    ctx.strokeStyle = "rgba(245, 196, 81, 0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (b.side === "left") {
      ctx.moveTo(0, b.y + 12);
      ctx.lineTo(b.w - 14, b.y + 12);
    } else {
      ctx.moveTo(WIDTH, b.y + 12);
      ctx.lineTo(b.x + 14, b.y + 12);
    }
    ctx.stroke();

    // Safety railing posts & top bar
    const railTop = b.y - 22;
    ctx.strokeStyle = "rgba(186, 230, 253, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(b.x, railTop);
    ctx.lineTo(b.x + b.w, railTop);
    for (let px = b.x + 14; px < b.x + b.w; px += 34) {
      ctx.moveTo(px, railTop);
      ctx.lineTo(px, b.y);
    }
    ctx.stroke();

    // Tiny status console beacon on each balcony
    const cx = b.side === "left" ? 42 : WIDTH - 58;
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(cx, b.y - 16, 16, 16);
    ctx.fillStyle = Math.sin(state.time * 4 + cx) > 0 ? "#38bdf8" : "#f5c451";
    ctx.fillRect(cx + 3, b.y - 12, 10, 4);
  }

  ctx.restore();
}

function getIonTubePoint(t) {
  // Smooth winding S-curve across the single-screen observatory
  const p0 = { x: 40, y: 265 };
  const p1 = { x: 260, y: 120 };
  const p2 = { x: 420, y: 425 };
  const p3 = { x: 640, y: 255 };
  const p4 = { x: 780, y: 140 };
  const p5 = { x: 920, y: 265 };

  if (t <= 0.5) {
    const u = t * 2;
    const inv = 1 - u;
    return {
      x: inv ** 3 * p0.x + 3 * inv ** 2 * u * p1.x + 3 * inv * u ** 2 * p2.x + u ** 3 * p3.x,
      y: inv ** 3 * p0.y + 3 * inv ** 2 * u * p1.y + 3 * inv * u ** 2 * p2.y + u ** 3 * p3.y,
    };
  }
  const u = (t - 0.5) * 2;
  const inv = 1 - u;
  return {
    x: inv ** 2 * p3.x + 2 * inv * u * p4.x + u ** 2 * p5.x,
    y: inv ** 2 * p3.y + 2 * inv * u * p4.y + u ** 2 * p5.y,
  };
}

function traceIonTubePath() {
  ctx.beginPath();
  const steps = 60;
  for (let i = 0; i <= steps; i++) {
    const pt = getIonTubePoint(i / steps);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
}

function drawWindingIonTube() {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Outer ambient glow
  traceIonTubePath();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
  ctx.lineWidth = 42;
  ctx.stroke();

  // Glass casing border
  traceIonTubePath();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
  ctx.lineWidth = 26;
  ctx.stroke();

  // Dark inner glass cavity
  traceIonTubePath();
  ctx.strokeStyle = "rgba(8, 15, 32, 0.85)";
  ctx.lineWidth = 20;
  ctx.stroke();

  // Inner plasma stream
  traceIonTubePath();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
  ctx.lineWidth = 7;
  ctx.stroke();

  // Metallic collar flanges along the tube
  for (let i = 1; i < 8; i++) {
    const t = i / 8;
    const pt = getIonTubePoint(t);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 15, 0, Math.PI * 2);
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // Animated ion pulses traveling through the winding tube
  for (let i = 0; i < 6; i++) {
    const t = (state.time * 0.18 + i / 6) % 1;
    const pt = getIonTubePoint(t);
    ctx.save();
    ctx.shadowColor = i % 2 === 0 ? "#38bdf8" : "#f5c451";
    ctx.shadowBlur = 16;
    ctx.fillStyle = i % 2 === 0 ? "#e0f2fe" : "#fde68a";
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawLevel1Room() {
  if (state.phase !== 1) return;

  ctx.save();

  // Subtle calibration grid for a controlled tutorial observation room
  ctx.strokeStyle = "rgba(56, 189, 248, 0.06)";
  ctx.lineWidth = 1;
  for (let x = 80; x < WIDTH; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, HEIGHT);
    ctx.stroke();
  }
  for (let y = 60; y < HEIGHT - 28; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
    ctx.stroke();
  }

  // Corner glass framing brackets
  ctx.strokeStyle = "rgba(56, 189, 248, 0.4)";
  ctx.lineWidth = 2;
  const bLen = 24;
  const pad = 16;
  // Top-left
  ctx.beginPath();
  ctx.moveTo(pad, pad + bLen);
  ctx.lineTo(pad, pad);
  ctx.lineTo(pad + bLen, pad);
  // Top-right
  ctx.moveTo(WIDTH - pad - bLen, pad);
  ctx.lineTo(WIDTH - pad, pad);
  ctx.lineTo(WIDTH - pad, pad + bLen);
  ctx.stroke();

  // Minimal room label
  ctx.fillStyle = "rgba(186, 230, 253, 0.72)";
  ctx.font = "600 10px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("SECTOR 01 · TUTORIAL OBSERVATION ROOM", pad + 10, pad + 14);

  // Subtle in-world tutorial hints during gameplay
  if (state.mode === "playing") {
    ctx.textAlign = "center";
    ctx.font = "600 11px sans-serif";
    ctx.fillStyle = "rgba(245, 196, 81, 0.72)";
    ctx.fillText("KEEP CRYSTAL CENTERED", WIDTH / 2, 62);

    ctx.fillStyle = "rgba(125, 211, 252, 0.72)";
    ctx.fillText("A / D  MOVE ALONG TUBE   ·   Z / X  FOCUS   ·   Q / E  TRIM", WIDTH / 2, HEIGHT - 44);
  }

  ctx.restore();
}

function drawLevel2Room() {
  if (state.phase !== 2) return;

  ctx.save();

  // Subtle solar-surge atmospheric rim glow
  const surge = ctx.createRadialGradient(
    WIDTH / 2,
    HEIGHT / 2,
    180,
    WIDTH / 2,
    HEIGHT / 2,
    540
  );
  const pulse = 0.08 + 0.04 * Math.sin(state.time * 2.8);
  surge.addColorStop(0, "rgba(0, 0, 0, 0)");
  surge.addColorStop(1, `rgba(249, 115, 22, ${pulse.toFixed(3)})`);
  ctx.fillStyle = surge;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Diagonal magnetic interference lines
  ctx.strokeStyle = "rgba(251, 146, 60, 0.08)";
  ctx.lineWidth = 1;
  for (let x = -HEIGHT; x < WIDTH; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + HEIGHT * 0.6, HEIGHT - 28);
    ctx.stroke();
  }

  // Balcony warning beacons
  const beaconAlpha = 0.35 + 0.45 * Math.abs(Math.sin(state.time * 4.2));
  const beacons = [
    { x: 175, y: 294 },
    { x: WIDTH - 175, y: 294 },
  ];
  for (const b of beacons) {
    const g = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, 26);
    g.addColorStop(0, `rgba(251, 113, 133, ${beaconAlpha.toFixed(2)})`);
    g.addColorStop(1, "rgba(251, 113, 133, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  // Corner framing brackets
  ctx.strokeStyle = "rgba(249, 115, 22, 0.55)";
  ctx.lineWidth = 2;
  const bLen = 24;
  const pad = 16;
  ctx.beginPath();
  ctx.moveTo(pad, pad + bLen);
  ctx.lineTo(pad, pad);
  ctx.lineTo(pad + bLen, pad);
  ctx.moveTo(WIDTH - pad - bLen, pad);
  ctx.lineTo(WIDTH - pad, pad);
  ctx.lineTo(WIDTH - pad, pad + bLen);
  ctx.stroke();

  // Sector label
  ctx.fillStyle = "rgba(253, 186, 116, 0.85)";
  ctx.font = "600 10px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("SECTOR 02 · SOLAR SURGE CHAMBER", pad + 10, pad + 14);

  ctx.restore();
}

function render() {
  drawBackground();
  drawLevel1Room();
  drawLevel2Room();
  drawSolarPenumbras();
  drawWindingIonTube();
  drawIons();
  drawObservatoryBalconies();
  drawQuadrupoleField();
  drawCrystalPayload();
  drawOrb();
  drawPlayer();
  drawParticles();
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
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
    e.preventDefault();
  }
  keys.add(e.code);
  if (e.code === "KeyP" && (state.mode === "playing" || state.mode === "paused")) {
    togglePause();
  }
  if (e.code === "KeyR" && (state.mode === "playing" || state.mode === "paused" || state.mode === "gameover" || state.mode === "victory")) {
    startGame();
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

nextLevelBtn.addEventListener("click", () => {
  state.selectedLevel = 2;
  levelButtons.forEach((b) => b.classList.toggle("active", Number(b.dataset.level) === 2));
  startGame();
});

replayBtn.addEventListener("click", startGame);
victoryMenuBtn.addEventListener("click", showMainMenu);
retryBtn.addEventListener("click", startGame);
gameOverMenuBtn.addEventListener("click", showMainMenu);

umbraSlider.addEventListener("input", () => {
  const next = Number(umbraSlider.value) / 100;
  const cost = Math.abs(next - quadrupole.umbra) * 30;
  if (state.mode === "playing" && !consumeEnergy(cost)) {
    syncQuadrupoleUI();
    return;
  }
  quadrupole.umbra = next;
  umbraValue.textContent = `${umbraSlider.value}%`;
  if (state.mode === "playing") {
    tutorial.usedUmbra = true;
    updateTutorialCard();
  }
});

penumbraSlider.addEventListener("input", () => {
  const val = Number(penumbraSlider.value);
  const next = val / 100;
  const cost = Math.abs(next - quadrupole.penumbra) * 18;
  if (state.mode === "playing" && !consumeEnergy(cost)) {
    syncQuadrupoleUI();
    return;
  }
  quadrupole.penumbra = next;
  penumbraValue.textContent = `${val > 0 ? "+" : ""}${val}%`;
  if (state.mode === "playing") {
    tutorial.usedPenumbra = true;
    updateTutorialCard();
  }
});

tutorialCloseBtn.addEventListener("click", () => {
  tutorial.dismissed = true;
  updateTutorialCard();
});

quadResetBtn.addEventListener("click", () => {
  quadrupole.umbra = 0.5;
  quadrupole.penumbra = 0;
  syncQuadrupoleUI();
});

instantRestartBtn.addEventListener("click", () => {
  startGame();
});

// Initialize
setupCanvas();
syncQuadrupoleUI();
spawnIonsForLevel(state.selectedLevel);
spawnSolarPenumbrasForLevel(state.selectedLevel);
window.addEventListener("resize", setupCanvas);
requestAnimationFrame(loop);
