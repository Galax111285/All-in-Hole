
// ======================================================
// MAGNETIC MADNESS
// VERSION 4.0 — NEON ARENA
// ======================================================

const canvas = document.getElementById("arena");
const ctx = canvas.getContext("2d");

const menu = document.getElementById("menu");
const game = document.getElementById("game");
const statusText = document.getElementById("status");

// ======================================================
// CONFIGURATION
// ======================================================

const WORLD = 900;
const CENTER = 450;
const RADIUS = 405;
const BASE_RADIUS = 65;

const GAME_DURATION = 150;

const MAX_ENERGY = 100;
const ENERGY_REGEN = 14;

const PULSE_COST = 35;
const PULSE_RANGE = 155;
const PULSE_FORCE = 650;
const PULSE_COOLDOWN = 5;

const BOT_COUNT = 4;
const BLOCK_COUNT = 32;
const SHADOW_DELAY = 2;

const TEAM_COLORS = [
  "#48baff",
  "#ff535b",
  "#5be58a",
  "#b879ff"
];

const TEAM_NAMES = [
  "BLEU",
  "ROUGE",
  "VERT",
  "VIOLET"
];

const TEAM_ANGLES = [
  0,
  Math.PI,
  Math.PI / 2,
  -Math.PI / 2
];

const BLOCK_TYPES = [
  "normal", "normal", "normal",
  "anti", "heavy", "explosive", "unstable"
];

const BLOCK_COLORS = {
  normal: "#eaf5ff",
  anti: "#777f91",
  heavy: "#ffd15c",
  explosive: "#ff5b67",
  unstable: "#c27bff"
};

const BLOCK_POINTS = {
  normal: 10,
  anti: 20,
  heavy: 20,
  explosive: 20,
  unstable: 20
};

const EVENTS = [
  ["BROUILLARD MAGNÉTIQUE", "fog"],
  ["OMBRES INVISIBLES", "invisibleShadows"],
  ["INVERSION DES POLARITÉS", "reverse"],
  ["JOUEURS INVISIBLES", "invisiblePlayers"],
  ["TEMPÊTE MAGNÉTIQUE", "storm"],
  ["GRAVITÉ INSTABLE", "gravity"]
];

// ======================================================
// VARIABLES
// ======================================================

let peer = null;
let host = false;
let myId = null;
let myTeam = 0;

let connections = {};
let players = {};
let blocks = [];
let shadows = {};
let scores = [0, 0, 0, 0];

let keys = {};

let mouse = {
  x: 650,
  y: 450
};

let magnetPolarity = 1;

let pulse = false;
let spacePressed = false;
let pulseCooldown = 0;

let gameRunning = false;
let gameOver = false;

let gameTime = GAME_DURATION;
let elapsed = 0;

let eventName = "Aucun événement";
let eventType = "none";
let eventTimer = 15;

let winner = null;

let lastFrameTime = 0;
let networkTimer = 0;

let shadowHistory = {};

let announcementTimer = null;

let visualTime = 0;
let pulseEffects = [];
let magnetEffects = [];
let particles = [];

// ======================================================
// OUTILS
// ======================================================

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function distance(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

function random(min, max) {
  return min + Math.random() * (max - min);
}

function showStatus(message) {
  if (statusText) {
    statusText.textContent = message;
  }
}

function announce(message) {
  const element = document.getElementById("announcement");

  if (!element) return;

  element.textContent = message;

  clearTimeout(announcementTimer);

  announcementTimer = setTimeout(() => {
    element.textContent = "";
  }, 2500);
}

function getBasePosition(team) {
  const angle = TEAM_ANGLES[team];

  return {
    x: CENTER + Math.cos(angle) * 340,
    y: CENTER + Math.sin(angle) * 340
  };
}

function isSafe(player) {
  const base = getBasePosition(player.team);

  return distance(
    player.x,
    player.y,
    base.x,
    base.y
  ) < BASE_RADIUS;
}

function randomPosition() {
  const angle = Math.random() * Math.PI * 2;
  const radius = Math.sqrt(Math.random()) * 280;

  return {
    x: CENTER + Math.cos(angle) * radius,
    y: CENTER + Math.sin(angle) * radius
  };
}

function randomBlockType() {
  return BLOCK_TYPES[
    Math.floor(Math.random() * BLOCK_TYPES.length)
  ];
}

// ======================================================
// PARTICULES
// ======================================================

function createParticles(x, y, color, amount = 12, force = 100) {
  for (let i = 0; i < amount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = random(force * 0.3, force);

    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: random(0.35, 0.8),
      maxLife: 0.8,
      size: random(2, 5),
      color
    });
  }
}

function updateParticles(dt) {
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    p.vx *= 0.96;
    p.vy *= 0.96;

    p.life -= dt;
  }

  particles = particles.filter(p => p.life > 0);
}

function drawParticles() {
  for (const p of particles) {
    ctx.save();

    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);

    ctx.shadowBlur = 12;
    ctx.shadowColor = p.color;

    ctx.fillStyle = p.color;

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

// ======================================================
// JOUEURS ET BLOCS
// ======================================================

function createPlayer(id, name, team) {
  const base = getBasePosition(team);

  return {
    id,
    name,
    team,

    x: base.x,
    y: base.y,

    vx: 0,
    vy: 0,

    radius: 12,

    alive: true,
    respawn: 0,

    energy: MAX_ENERGY,
    points: 0,

    input: {},

    pulseWasDown: false,

    isBot: false,
    botThinkTimer: 0
  };
}

function createBlock(type) {
  const pos = randomPosition();

  return {
    id: crypto.randomUUID(),
    type,

    x: pos.x,
    y: pos.y,

    vx: 0,
    vy: 0,

    radius: type === "heavy" ? 17 : 12,

    polarity: 1,

    changeTimer: random(3, 6),

    glow: Math.random() * Math.PI * 2,
    rotation: Math.random() * Math.PI * 2
  };
}

function createBlocks() {
  blocks = [];

  for (let i = 0; i < BLOCK_COUNT; i++) {
    blocks.push(createBlock(randomBlockType()));
  }
}

function createBots() {
  if (!host) return;

  for (let i = 0; i < BOT_COUNT; i++) {
    const bot = createPlayer(
      "bot_" + i,
      "BOT " + (i + 1),
      i
    );

    bot.isBot = true;

    players[bot.id] = bot;
  }
}

// ======================================================
// MULTIJOUEUR
// ======================================================

function createRoom() {
  if (peer) return;

  const room = Math.random()
    .toString(36)
    .substring(2, 7)
    .toUpperCase();

  host = true;

  peer = new Peer("magnet-" + room.toLowerCase());

  showStatus("Création de la partie...");

  peer.on("open", id => {
    myId = id;
    myTeam = 0;

    players[myId] = createPlayer(
      myId,
      document.getElementById("playerName").value || "Joueur",
      myTeam
    );

    createBlocks();
    createBots();

    document.getElementById("roomDisplay").textContent = room;

    document.getElementById("playerTeam").textContent =
      "Équipe " + TEAM_NAMES[myTeam];

    startGame();
  });

  peer.on("connection", conn => {
    connections[conn.peer] = conn;

    conn.on("open", () => {
      if (gameOver) {
        conn.send({
          type: "finished",
          scores,
          winner
        });

        return;
      }

      const usedTeams = Object.values(players)
        .filter(p => !p.isBot)
        .map(p => p.team);

      let team = 0;
      let minCount = Infinity;

      for (let t = 0; t < 4; t++) {
        const count = usedTeams.filter(x => x === t).length;

        if (count < minCount) {
          minCount = count;
          team = t;
        }
      }

      players[conn.peer] = createPlayer(
        conn.peer,
        "Joueur",
        team
      );

      conn.send({
        type: "welcome",
        id: conn.peer,
        team,
        room
      });

      broadcast();
    });

    conn.on("data", data => {
      const p = players[conn.peer];

      if (!p) return;

      if (data.type === "input") {
        p.input = data.input || {};
      }

      if (data.type === "name") {
        p.name = String(data.name || "Joueur").slice(0, 12);
      }
    });

    conn.on("close", () => {
      delete players[conn.peer];
      delete connections[conn.peer];

      broadcast();
    });

    conn.on("error", () => {
      delete players[conn.peer];
      delete connections[conn.peer];
    });
  });

  peer.on("error", err => {
    showStatus("Erreur : " + err.type);
    peer = null;
  });
}

function joinRoom() {
  if (peer) return;

  const room = document.getElementById("roomCode")
    .value.trim().toLowerCase();

  if (!room) {
    showStatus("Entre un code de salle !");
    return;
  }

  host = false;

  peer = new Peer();

  showStatus("Connexion à la salle...");

  peer.on("open", () => {
    const conn = peer.connect("magnet-" + room);

    connections.host = conn;

    conn.on("open", () => {
      conn.send({
        type: "name",
        name: document.getElementById("playerName").value || "Joueur"
      });
    });

    conn.on("data", data => {
      if (data.type === "welcome") {
        myId = data.id;
        myTeam = data.team;

        document.getElementById("roomDisplay").textContent =
          room.toUpperCase();

        document.getElementById("playerTeam").textContent =
          "Équipe " + TEAM_NAMES[myTeam];

        startGame();
      }

      if (data.type === "state") {
        players = data.players;
        blocks = data.blocks;
        shadows = data.shadows;
        scores = data.scores;

        eventName = data.eventName;
        eventType = data.eventType;

        gameTime = data.gameTime;
        pulseCooldown = data.pulseCooldown;

        if (data.gameOver) {
          gameOver = true;
          gameRunning = false;
          winner = data.winner;

          showEndScreen();
        }
      }

      if (data.type === "finished") {
        scores = data.scores;
        winner = data.winner;

        gameOver = true;
        gameRunning = false;

        showEndScreen();
      }
    });

    conn.on("error", () => {
      showStatus("Impossible de rejoindre cette partie.");
    });

    conn.on("close", () => {
      if (!gameOver) {
        showStatus("Connexion avec l'hôte perdue.");
        gameRunning = false;
      }
    });
  });

  peer.on("error", err => {
    showStatus("Erreur : " + err.type);
    peer = null;
  });
}

document.getElementById("createBtn").onclick = createRoom;
document.getElementById("joinBtn").onclick = joinRoom;

// ======================================================
// COMMANDES
// ======================================================

window.addEventListener("keydown", e => {
  const key = e.key.toLowerCase();

  keys[key] = true;

  if (
    ["arrowup", "arrowdown", "arrowleft", "arrowright", " "]
      .includes(key) ||
    e.code === "Space"
  ) {
    e.preventDefault();
  }

  if (key === "e" && !e.repeat) {
    magnetPolarity *= -1;

    announce(
      magnetPolarity === 1
        ? "POLARITÉ : ATTRACTION"
        : "POLARITÉ : RÉPULSION"
    );

    createParticles(
      mouse.x,
      mouse.y,
      magnetPolarity === 1 ? "#48baff" : "#ff535b",
      10,
      70
    );
  }

  if (e.code === "Space" && !spacePressed) {
    pulse = true;
    spacePressed = true;
  }
});

window.addEventListener("keyup", e => {
  keys[e.key.toLowerCase()] = false;

  if (e.code === "Space") {
    spacePressed = false;
    pulse = false;
  }
});

window.addEventListener("blur", () => {
  keys = {};
  pulse = false;
  spacePressed = false;
});

canvas.addEventListener("contextmenu", e => e.preventDefault());

canvas.addEventListener("mousemove", e => {
  const rect = canvas.getBoundingClientRect();

  mouse.x = (e.clientX - rect.left) / rect.width * WORLD;
  mouse.y = (e.clientY - rect.top) / rect.height * WORLD;
});

function getInput() {
  return {
    up: !!(keys.z || keys.w || keys.arrowup),
    down: !!(keys.s || keys.arrowdown),
    left: !!(keys.q || keys.a || keys.arrowleft),
    right: !!(keys.d || keys.arrowright),

    magnetActive: true,
    magnetPolarity,

    aimX: mouse.x,
    aimY: mouse.y,

    pulse
  };
}

function getPlayerInput(p) {
  if (p.isBot) return p.input || {};

  if (p.id === myId) return getInput();

  return p.input || {};
}

// ======================================================
// DÉPLACEMENT
// ======================================================

function updatePlayer(p, dt) {
  if (!p.alive) {
    p.respawn -= dt;

    if (p.respawn <= 0) {
      const fresh = createPlayer(p.id, p.name, p.team);

      Object.assign(p, fresh);
    }

    return;
  }

  const input = getPlayerInput(p);

  let ax = 0;
  let ay = 0;

  if (input.up) ay--;
  if (input.down) ay++;
  if (input.left) ax--;
  if (input.right) ax++;

  const length = Math.hypot(ax, ay) || 1;

  const gravity = eventType === "gravity" ? 1.4 : 1;

  p.vx += ax / length * 600 * dt;
  p.vy += ay / length * 600 * dt;

  p.vx *= Math.pow(0.88, dt * 60);
  p.vy *= Math.pow(0.88, dt * 60);

  const speed = Math.hypot(p.vx, p.vy);
  const maxSpeed = 300 * gravity;

  if (speed > maxSpeed) {
    p.vx *= maxSpeed / speed;
    p.vy *= maxSpeed / speed;
  }

  p.x += p.vx * dt;
  p.y += p.vy * dt;

  const d = distance(p.x, p.y, CENTER, CENTER);
  const limit = RADIUS - p.radius;

  if (d > limit && d > 0) {
    const angle = Math.atan2(p.y - CENTER, p.x - CENTER);

    p.x = CENTER + Math.cos(angle) * limit;
    p.y = CENTER + Math.sin(angle) * limit;

    p.vx *= -0.5;
    p.vy *= -0.5;
  }
}

// ======================================================
// ÉNERGIE
// ======================================================

function updateEnergy(dt) {
  for (const p of Object.values(players)) {
    if (!p.alive) continue;

    p.energy = clamp(
      p.energy + ENERGY_REGEN * dt,
      0,
      MAX_ENERGY
    );
  }
}

// ======================================================
// IMPULSION
// ======================================================

function activatePulse(p) {
  if (!p.alive || isSafe(p)) return;
  if (p.energy < PULSE_COST) return;

  p.energy -= PULSE_COST;

  pulseEffects.push({
    x: p.x,
    y: p.y,
    radius: 0,
    maxRadius: PULSE_RANGE,
    life: 0.45,
    maxLife: 0.45,
    color: TEAM_COLORS[p.team]
  });

  createParticles(
    p.x,
    p.y,
    TEAM_COLORS[p.team],
    28,
    220
  );

  for (const other of Object.values(players)) {
    if (other.id === p.id || !other.alive || isSafe(other)) continue;

    const dx = other.x - p.x;
    const dy = other.y - p.y;

    const d = Math.hypot(dx, dy);

    if (d < PULSE_RANGE && d > 0) {
      other.vx += dx / d * PULSE_FORCE;
      other.vy += dy / d * PULSE_FORCE;
    }
  }

  for (const b of blocks) {
    const dx = b.x - p.x;
    const dy = b.y - p.y;

    const d = Math.hypot(dx, dy);

    if (d < PULSE_RANGE && d > 0) {
      b.vx += dx / d * 550;
      b.vy += dy / d * 550;
    }
  }

  pulseCooldown = PULSE_COOLDOWN;

  if (p.id === myId) {
    announce("IMPULSION MAGNÉTIQUE !");
  }
}

function updatePulseEffects(dt) {
  for (const effect of pulseEffects) {
    effect.life -= dt;

    const progress = 1 - effect.life / effect.maxLife;

    effect.radius = effect.maxRadius * progress;
  }

  pulseEffects = pulseEffects.filter(e => e.life > 0);
}

function drawPulseEffects() {
  for (const effect of pulseEffects) {
    ctx.save();

    ctx.globalAlpha = clamp(
      effect.life / effect.maxLife,
      0,
      1
    );

    ctx.shadowBlur = 25;
    ctx.shadowColor = effect.color;

    ctx.strokeStyle = effect.color;
    ctx.lineWidth = 5;

    ctx.beginPath();
    ctx.arc(
      effect.x,
      effect.y,
      effect.radius,
      0,
      Math.PI * 2
    );

    ctx.stroke();

    ctx.globalAlpha *= 0.4;
    ctx.lineWidth = 15;

    ctx.beginPath();
    ctx.arc(
      effect.x,
      effect.y,
      effect.radius,
      0,
      Math.PI * 2
    );

    ctx.stroke();

    ctx.restore();
  }
}

// ======================================================
// DIRECTION DU MAGNÉTISME
// ======================================================

function isInMagnetDirection(p, targetX, targetY, input) {
  const ax = input.aimX - p.x;
  const ay = input.aimY - p.y;

  const al = Math.hypot(ax, ay);

  if (al < 1) return false;

  const tx = targetX - p.x;
  const ty = targetY - p.y;

  const tl = Math.hypot(tx, ty);

  if (tl === 0) return false;

  const dot = (ax * tx + ay * ty) / (al * tl);

  return dot >= Math.cos(Math.PI / 3);
}

// ======================================================
// AIMANTATION
// ======================================================

function updateMagnets(dt) {
  for (const p of Object.values(players)) {
    if (!p.alive) continue;

    const input = getPlayerInput(p);

    const pulseDown = !!input.pulse;

    if (
      pulseDown &&
      !p.pulseWasDown &&
      pulseCooldown <= 0
    ) {
      activatePulse(p);
    }

    p.pulseWasDown = pulseDown;

    if (isSafe(p)) continue;
    if (!input.magnetActive) continue;

    let polarity = input.magnetPolarity || 1;

    if (eventType === "reverse") {
      polarity *= -1;
    }

    // AIMANTATION DES BLOCS

    for (const b of blocks) {
      if (b.type === "anti") continue;

      const dx = p.x - b.x;
      const dy = p.y - b.y;

      const d = Math.hypot(dx, dy);

      if (d > 270 || d === 0) continue;

      if (!isInMagnetDirection(p, b.x, b.y, input)) continue;

      let blockPolarity =
        b.type === "unstable" ? b.polarity : 1;

      let power = b.type === "heavy" ? 0.45 : 1;

      if (eventType === "storm") {
        power *= 2;
      }

      const force =
        polarity * blockPolarity * power * 4500 / (d + 30);

      b.vx += dx / d * force * dt;
      b.vy += dy / d * force * dt;

      if (b.type === "heavy" && d < 85) {
        p.vx -= dx / d * 180 * dt;
        p.vy -= dy / d * 180 * dt;
      }
    }

    // AIMANTATION DES JOUEURS

    for (const other of Object.values(players)) {
      if (
        other.id === p.id ||
        !other.alive ||
        isSafe(other)
      ) continue;

      const dx = p.x - other.x;
      const dy = p.y - other.y;

      const d = Math.hypot(dx, dy);

      if (d > 180 || d === 0) continue;

      if (!isInMagnetDirection(p, other.x, other.y, input)) continue;

      const force = polarity * 650 / (d + 30);

      other.vx += dx / d * force * dt;
      other.vy += dy / d * force * dt;
    }
  }
}

// ======================================================
// PHYSIQUE DES BLOCS
// ======================================================

function updateBlockPhysics(dt) {
  for (const b of blocks) {
    if (b.type === "unstable") {
      b.changeTimer -= dt;

      if (b.changeTimer <= 0) {
        b.polarity *= -1;
        b.changeTimer = random(3, 6);
      }
    }

    b.glow += dt * 3;
    b.rotation += dt * 0.7;

    b.vx *= Math.pow(0.985, dt * 60);
    b.vy *= Math.pow(0.985, dt * 60);

    b.x += b.vx * dt;
    b.y += b.vy * dt;

    const dx = b.x - CENTER;
    const dy = b.y - CENTER;

    const d = Math.hypot(dx, dy);
    const limit = RADIUS - b.radius;

    if (d > limit && d > 0) {
      b.x = CENTER + dx / d * limit;
      b.y = CENTER + dy / d * limit;

      b.vx *= -0.55;
      b.vy *= -0.55;
    }

    // Collision entre blocs.

    for (const other of blocks) {
      if (other.id <= b.id) continue;

      const ox = b.x - other.x;
      const oy = b.y - other.y;

      const od = Math.hypot(ox, oy);
      const minDist = b.radius + other.radius;

      if (od > 0 && od < minDist) {
        const push = (minDist - od) * 0.5;

        b.x += ox / od * push;
        b.y += oy / od * push;

        other.x -= ox / od * push;
        other.y -= oy / od * push;
      }
    }
  }
}

// ======================================================
// OBJECTIFS ET SCORES
// ======================================================

function updateBlockObjectives() {
  for (const b of [...blocks]) {
    for (let team = 0; team < 4; team++) {
      const base = getBasePosition(team);

      const d = distance(
        b.x,
        b.y,
        base.x,
        base.y
      );

      if (d < BASE_RADIUS - 8) {
        const value = BLOCK_POINTS[b.type] || 10;

        scores[team] += value;

        createParticles(
          base.x,
          base.y,
          TEAM_COLORS[team],
          20,
          130
        );

        blocks = blocks.filter(block => block.id !== b.id);

        blocks.push(createBlock(randomBlockType()));

        announce(
          "+" + value + " POINTS POUR " + TEAM_NAMES[team] + " !"
        );

        break;
      }
    }
  }
}

// ======================================================
// BOTS
// ======================================================

function updateBots(dt) {
  if (!host) return;

  for (const bot of Object.values(players)) {
    if (!bot.isBot || !bot.alive) continue;

    bot.botThinkTimer -= dt;

    if (bot.botThinkTimer > 0) continue;

    bot.botThinkTimer = random(0.25, 0.45);

    let target = null;
    let best = Infinity;

    for (const b of blocks) {
      if (b.type === "anti") continue;

      const d = distance(
        bot.x,
        bot.y,
        b.x,
        b.y
      );

      if (d < best) {
        best = d;
        target = b;
      }
    }

    if (!target) {
      bot.input = {};
      continue;
    }

    const dx = target.x - bot.x;
    const dy = target.y - bot.y;

    bot.input = {
      up: dy < -12,
      down: dy > 12,
      left: dx < -12,
      right: dx > 12,

      magnetActive: best < 260,
      magnetPolarity: 1,

      aimX: target.x,
      aimY: target.y,

      pulse: false
    };

    const enemy = Object.values(players).find(p =>
      !p.isBot &&
      p.alive &&
      p.team !== bot.team &&
      distance(bot.x, bot.y, p.x, p.y) < 115
    );

    if (
      enemy &&
      bot.energy >= PULSE_COST &&
      pulseCooldown <= 0
    ) {
      bot.input.pulse = true;
    }
  }
}

// ======================================================
// OMBRES
// ======================================================

function recordPlayerHistory() {
  for (const p of Object.values(players)) {
    if (!shadowHistory[p.id]) {
      shadowHistory[p.id] = [];
    }

    const history = shadowHistory[p.id];

    history.push({
      time: elapsed,
      x: p.x,
      y: p.y,
      team: p.team,
      name: p.name,
      alive: p.alive
    });

    while (
      history.length &&
      history[0].time < elapsed - SHADOW_DELAY - 1
    ) {
      history.shift();
    }
  }
}

function getDelayedPosition(id) {
  const history = shadowHistory[id];

  if (!history || history.length < 2) return null;

  const targetTime = elapsed - SHADOW_DELAY;

  let before = null;
  let after = null;

  for (const point of history) {
    if (point.time <= targetTime) {
      before = point;
    }

    if (point.time >= targetTime) {
      after = point;
      break;
    }
  }

  if (!before || !before.alive) return null;

  if (!after || !after.alive) {
    return {
      x: before.x,
      y: before.y,
      team: before.team,
      name: before.name
    };
  }

  const duration = after.time - before.time;

  const alpha = duration > 0
    ? (targetTime - before.time) / duration
    : 0;

  return {
    x: before.x + (after.x - before.x) * alpha,
    y: before.y + (after.y - before.y) * alpha,
    team: before.team,
    name: before.name
  };
}

function killPlayer(p) {
  if (!p.alive) return;

  p.alive = false;
  p.respawn = 3;

  p.vx = 0;
  p.vy = 0;

  createParticles(
    p.x,
    p.y,
    TEAM_COLORS[p.team],
    25,
    180
  );

  if (p.id === myId) {
    announce("UNE OMBRE T'A ÉLIMINÉ !");
  }
}

function updateShadows() {
  if (!host) return;

  shadows = {};

  for (const p of Object.values(players)) {
    const pos = getDelayedPosition(p.id);

    if (!pos) continue;

    const shadow = {
      id: "shadow_" + p.id,
      sourceId: p.id,

      name: pos.name,
      team: pos.team,

      x: pos.x,
      y: pos.y,

      radius: 17
    };

    shadows[shadow.id] = shadow;

    for (const target of Object.values(players)) {
      if (!target.alive || isSafe(target)) continue;

      if (target.id === p.id) continue;

      const d = distance(
        shadow.x,
        shadow.y,
        target.x,
        target.y
      );

      if (d < shadow.radius + target.radius) {
        killPlayer(target);
      }
    }
  }
}

// ======================================================
// ÉVÉNEMENTS
// ======================================================

function updateEvents(dt) {
  if (!host) return;

  eventTimer -= dt;

  if (eventTimer > 0) return;

  const choice = EVENTS[
    Math.floor(Math.random() * EVENTS.length)
  ];

  eventName = choice[0];
  eventType = choice[1];

  eventTimer = random(18, 25);

  announce("ÉVÉNEMENT : " + eventName);
}

// ======================================================
// TEMPS
// ======================================================

function updateGameClock(dt) {
  gameTime = Math.max(0, gameTime - dt);

  elapsed += dt;

  pulseCooldown = Math.max(0, pulseCooldown - dt);

  if (gameTime <= 0) {
    endGame();
  }
}

function endGame() {
  if (gameOver) return;

  gameOver = true;
  gameRunning = false;

  const highest = Math.max(...scores);

  const winners = scores
    .map((score, team) => ({ score, team }))
    .filter(item => item.score === highest)
    .map(item => item.team);

  winner = winners.length === 1
    ? winners[0]
    : winners;

  showEndScreen();

  broadcast();
}

// ======================================================
// RÉSEAU
// ======================================================

function broadcast() {
  if (!host) return;

  const state = {
    type: "state",

    players,
    blocks,
    shadows,
    scores,

    eventName,
    eventType,

    gameTime,
    pulseCooldown,

    gameOver,
    winner
  };

  for (const conn of Object.values(connections)) {
    if (conn && conn.open) {
      conn.send(state);
    }
  }
}

function sendMyInput() {
  if (host) return;

  if (!connections.host || !connections.host.open) return;

  connections.host.send({
    type: "input",
    input: getInput()
  });
}

// ======================================================
// MISE À JOUR DU JEU
// ======================================================

function updateGame(dt) {
  if (!gameRunning || gameOver) return;

  if (!host) {
    sendMyInput();
    return;
  }

  updateGameClock(dt);

  if (gameOver) return;

  updateEvents(dt);
  updateBots(dt);

  for (const p of Object.values(players)) {
    updatePlayer(p, dt);
  }

  updateEnergy(dt);
  updateMagnets(dt);

  updateBlockPhysics(dt);
  updateBlockObjectives();

  recordPlayerHistory();
  updateShadows();

  networkTimer += dt;

  if (networkTimer >= 0.05) {
    networkTimer = 0;
    broadcast();
  }
}

// ======================================================
// OUTILS GRAPHIQUES
// ======================================================

function drawGlowCircle(x, y, radius, color, blur = 20) {
  ctx.save();

  ctx.shadowBlur = blur;
  ctx.shadowColor = color;

  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);

  ctx.strokeStyle = color;
  ctx.lineWidth = 2;

  ctx.stroke();

  ctx.restore();
}

function drawBackground() {
  const background = ctx.createLinearGradient(
    0,
    0,
    WORLD,
    WORLD
  );

  background.addColorStop(0, "#0b1024");
  background.addColorStop(0.5, "#080d1c");
  background.addColorStop(1, "#080a17");

  ctx.fillStyle = background;
  ctx.fillRect(0, 0, WORLD, WORLD);

  // Grille.

  ctx.save();

  ctx.strokeStyle = "rgba(80, 135, 220, 0.075)";
  ctx.lineWidth = 1;

  for (let x = 0; x <= WORLD; x += 30) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, WORLD);
    ctx.stroke();
  }

  for (let y = 0; y <= WORLD; y += 30) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WORLD, y);
    ctx.stroke();
  }

  ctx.restore();

  // Points lumineux décoratifs.

  ctx.save();

  for (let i = 0; i < 75; i++) {
    const x = (i * 137) % WORLD;
    const y = (i * 223) % WORLD;

    const alpha = 0.15 + Math.sin(visualTime * 2 + i) * 0.1;

    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#83bfff";

    ctx.beginPath();
    ctx.arc(x, y, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawArenaFloor() {
  ctx.save();

  // Ombre extérieure.

  ctx.shadowBlur = 35;
  ctx.shadowColor = "#398cff";

  ctx.beginPath();
  ctx.arc(CENTER, CENTER, RADIUS, 0, Math.PI * 2);

  ctx.fillStyle = "#101a32";
  ctx.fill();

  ctx.lineWidth = 5;
  ctx.strokeStyle = "#65baff";
  ctx.stroke();

  ctx.restore();

  // Anneaux intérieurs.

  ctx.save();

  ctx.setLineDash([5, 12]);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(110, 155, 255, .17)";

  for (const r of [100, 200, 300]) {
    ctx.beginPath();
    ctx.arc(CENTER, CENTER, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();

  // Centre.

  ctx.save();

  ctx.beginPath();
  ctx.arc(CENTER, CENTER, 46, 0, Math.PI * 2);

  ctx.strokeStyle = "rgba(95, 160, 255, .35)";
  ctx.lineWidth = 2;

  ctx.stroke();

  ctx.beginPath();
  ctx.arc(CENTER, CENTER, 30, 0, Math.PI * 2);

  ctx.strokeStyle = "rgba(95, 160, 255, .2)";
  ctx.stroke();

  ctx.restore();
}

// ======================================================
// BASES
// ======================================================

function drawBases() {
  for (let team = 0; team < 4; team++) {
    const base = getBasePosition(team);
    const color = TEAM_COLORS[team];

    const pulseSize = Math.sin(visualTime * 3 + team) * 3;

    ctx.save();

    // Halo.

    const glow = ctx.createRadialGradient(
      base.x,
      base.y,
      5,
      base.x,
      base.y,
      85
    );

    glow.addColorStop(0, color + "40");
    glow.addColorStop(1, color + "00");

    ctx.fillStyle = glow;

    ctx.beginPath();
    ctx.arc(base.x, base.y, 85, 0, Math.PI * 2);
    ctx.fill();

    // Sol de la base.

    ctx.beginPath();
    ctx.arc(base.x, base.y, 48, 0, Math.PI * 2);

    ctx.fillStyle = color + "16";
    ctx.fill();

    // Anneau extérieur.

    ctx.shadowBlur = 25;
    ctx.shadowColor = color;

    ctx.beginPath();
    ctx.arc(
      base.x,
      base.y,
      BASE_RADIUS + pulseSize,
      0,
      Math.PI * 2
    );

    ctx.strokeStyle = color;
    ctx.lineWidth = 3;

    ctx.setLineDash([9, 7]);
    ctx.stroke();

    ctx.setLineDash([]);

    // Anneau intérieur.

    ctx.shadowBlur = 0;

    ctx.beginPath();
    ctx.arc(base.x, base.y, 39, 0, Math.PI * 2);

    ctx.strokeStyle = color + "99";
    ctx.lineWidth = 2;

    ctx.stroke();

    // Petit noyau.

    ctx.beginPath();
    ctx.arc(base.x, base.y, 5, 0, Math.PI * 2);

    ctx.fillStyle = color;
    ctx.shadowBlur = 15;
    ctx.shadowColor = color;

    ctx.fill();

    // Nom de l'équipe.

    ctx.shadowBlur = 0;

    ctx.fillStyle = "#ffffff";
    ctx.font = "1000 15px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
      TEAM_NAMES[team],
      base.x,
      base.y + 22
    );

    ctx.restore();
  }
}

// ======================================================
// BLOCS
// ======================================================

function drawBlockShape(b, color) {
  ctx.save();

  ctx.translate(b.x, b.y);
  ctx.rotate(b.rotation);

  ctx.shadowBlur = b.type === "explosive" ? 25 : 17;
  ctx.shadowColor = color;

  if (b.type === "heavy") {
    // Bloc lourd : hexagone.

    ctx.beginPath();

    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3;

      const x = Math.cos(angle) * b.radius;
      const y = Math.sin(angle) * b.radius;

      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }

    ctx.closePath();

  } else if (b.type === "explosive") {
    // Bloc explosif : étoile.

    ctx.beginPath();

    for (let i = 0; i < 10; i++) {
      const angle = i * Math.PI / 5;
      const radius = i % 2 === 0
        ? b.radius
        : b.radius * 0.65;

      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;

      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }

    ctx.closePath();

  } else if (b.type === "unstable") {
    // Bloc instable : losange.

    ctx.beginPath();
    ctx.moveTo(0, -b.radius);
    ctx.lineTo(b.radius, 0);
    ctx.lineTo(0, b.radius);
    ctx.lineTo(-b.radius, 0);
    ctx.closePath();

  } else {
    // Bloc normal ou anti : cercle.

    ctx.beginPath();
    ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
  }

  ctx.fillStyle = color;
  ctx.fill();

  ctx.lineWidth = 2;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();

  ctx.shadowBlur = 0;

  ctx.fillStyle = "#101522";
  ctx.font = "1000 12px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (b.type === "unstable") {
    ctx.fillText(b.polarity > 0 ? "+" : "−", 0, 1);
  } else if (b.type === "anti") {
    ctx.fillText("×", 0, 1);
  } else if (b.type === "heavy") {
    ctx.fillText("H", 0, 1);
  } else if (b.type === "explosive") {
    ctx.fillText("!", 0, 1);
  } else {
    ctx.fillStyle = "#8abfff";

    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawBlocks() {
  for (const b of blocks) {
    const color = BLOCK_COLORS[b.type] || "#ffffff";

    ctx.save();

    // Halo.

    const glow = 15 + Math.sin(b.glow) * 5;

    ctx.shadowBlur = glow;
    ctx.shadowColor = color;

    ctx.globalAlpha = 0.2;

    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius + 9, 0, Math.PI * 2);

    ctx.fillStyle = color;
    ctx.fill();

    ctx.restore();

    drawBlockShape(b, color);
  }
}

// ======================================================
// OMBRES
// ======================================================

function drawShadows() {
  for (const s of Object.values(shadows || {})) {
    if (eventType === "invisibleShadows") continue;

    const color = TEAM_COLORS[s.team];

    ctx.save();

    ctx.globalAlpha = 0.48;

    // Halo.

    ctx.shadowBlur = 30;
    ctx.shadowColor = color;

    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius + 7, 0, Math.PI * 2);

    ctx.fillStyle = color + "35";
    ctx.fill();

    // Corps.

    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);

    ctx.fillStyle = "#090b16";
    ctx.fill();

    ctx.lineWidth = 3;
    ctx.strokeStyle = color;

    ctx.stroke();

    // Croix centrale.

    ctx.shadowBlur = 0;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(s.x - 6, s.y - 6);
    ctx.lineTo(s.x + 6, s.y + 6);

    ctx.moveTo(s.x + 6, s.y - 6);
    ctx.lineTo(s.x - 6, s.y + 6);

    ctx.stroke();

    // Nom.

    ctx.fillStyle = "#ffffff";
    ctx.font = "1000 10px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
      "OMBRE",
      s.x,
      s.y - 27
    );

    ctx.restore();
  }
}

// ======================================================
// JOUEURS
// ======================================================

function drawPlayer(p) {
  if (!p.alive) return;

  if (
    eventType === "invisiblePlayers" &&
    p.id !== myId
  ) return;

  const color = TEAM_COLORS[p.team];
  const isMe = p.id === myId;

  const angle = Math.atan2(p.vy, p.vx);

  ctx.save();

  // Ombre au sol.

  ctx.globalAlpha = 0.25;

  ctx.beginPath();
  ctx.ellipse(
    p.x,
    p.y + 5,
    p.radius + 6,
    p.radius * 0.65,
    0,
    0,
    Math.PI * 2
  );

  ctx.fillStyle = "#000000";
  ctx.fill();

  ctx.globalAlpha = 1;

  // Halo.

  const halo = ctx.createRadialGradient(
    p.x,
    p.y,
    2,
    p.x,
    p.y,
    35
  );

  halo.addColorStop(0, color + "90");
  halo.addColorStop(1, color + "00");

  ctx.fillStyle = halo;

  ctx.beginPath();
  ctx.arc(p.x, p.y, 35, 0, Math.PI * 2);
  ctx.fill();

  // Anneau joueur.

  ctx.shadowBlur = 25;
  ctx.shadowColor = color;

  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius + 3, 0, Math.PI * 2);

  ctx.fillStyle = color + "55";
  ctx.fill();

  // Corps.

  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);

  const bodyGradient = ctx.createRadialGradient(
    p.x - 4,
    p.y - 5,
    1,
    p.x,
    p.y,
    p.radius + 3
  );

  bodyGradient.addColorStop(0, "#ffffff");
  bodyGradient.addColorStop(0.25, color);
  bodyGradient.addColorStop(1, color);

  ctx.fillStyle = bodyGradient;
  ctx.fill();

  ctx.lineWidth = isMe ? 3.5 : 2;
  ctx.strokeStyle = isMe ? "#ffffff" : "#1a2540";

  ctx.stroke();

  // Direction du joueur.

  ctx.shadowBlur = 0;

  ctx.translate(p.x, p.y);
  ctx.rotate(angle);

  ctx.beginPath();
  ctx.moveTo(5, 0);
  ctx.lineTo(12, -4);
  ctx.lineTo(12, 4);
  ctx.closePath();

  ctx.fillStyle = "#ffffff";
  ctx.globalAlpha = 0.9;
  ctx.fill();

  ctx.restore();

  // Pseudo.

  ctx.save();

  ctx.font = "bold 12px Arial";
  ctx.textAlign = "center";

  ctx.shadowBlur = 7;
  ctx.shadowColor = "#000000";

  ctx.fillStyle = "#ffffff";

  ctx.fillText(
    p.name,
    p.x,
    p.y - 25
  );

  ctx.restore();

  // Indicateur du joueur local.

  if (isMe) {
    ctx.save();

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;

    ctx.globalAlpha = 0.65 + Math.sin(visualTime * 5) * 0.25;

    ctx.beginPath();
    ctx.arc(
      p.x,
      p.y,
      23 + Math.sin(visualTime * 4) * 2,
      0,
      Math.PI * 2
    );

    ctx.stroke();

    ctx.restore();
  }
}

function drawPlayers() {
  for (const p of Object.values(players)) {
    drawPlayer(p);
  }
}

// ======================================================
// EFFETS MAGNÉTIQUES
// ======================================================

function drawMagnetEffects() {
  const me = players[myId];

  if (!me || !me.alive) return;
  if (isSafe(me)) return;

  const color = magnetPolarity === 1
    ? "#48baff"
    : "#ff535b";

  const angle = Math.atan2(
    mouse.y - me.y,
    mouse.x - me.x
  );

  // Cône magnétique.

  ctx.save();

  ctx.translate(me.x, me.y);
  ctx.rotate(angle);

  const cone = ctx.createRadialGradient(
    0,
    0,
    10,
    0,
    0,
    270
  );

  cone.addColorStop(0, color + "18");
  cone.addColorStop(1, color + "00");

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(
    0,
    0,
    270,
    -Math.PI / 3,
    Math.PI / 3
  );

  ctx.closePath();

  ctx.fillStyle = cone;
  ctx.fill();

  ctx.restore();

  // Ligne vers la souris.

  ctx.save();

  ctx.beginPath();
  ctx.moveTo(me.x, me.y);
  ctx.lineTo(mouse.x, mouse.y);

  ctx.strokeStyle = color + "55";
  ctx.lineWidth = 2;

  ctx.setLineDash([6, 9]);
  ctx.stroke();

  ctx.setLineDash([]);

  // Viseur.

  ctx.shadowBlur = 15;
  ctx.shadowColor = color;

  ctx.beginPath();
  ctx.arc(mouse.x, mouse.y, 9, 0, Math.PI * 2);

  ctx.strokeStyle = color;
  ctx.lineWidth = 2;

  ctx.stroke();

  ctx.beginPath();
  ctx.arc(mouse.x, mouse.y, 3, 0, Math.PI * 2);

  ctx.fillStyle = color;
  ctx.fill();

  ctx.restore();
}

// ======================================================
// SAFE ZONES
// ======================================================

function drawSafeZones() {
  for (let team = 0; team < 4; team++) {
    const base = getBasePosition(team);

    ctx.save();

    ctx.globalAlpha = 0.1;

    ctx.beginPath();
    ctx.arc(
      base.x,
      base.y,
      BASE_RADIUS,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = TEAM_COLORS[team];
    ctx.fill();

    ctx.restore();
  }
}

// ======================================================
// RENDU COMPLET DE L'ARÈNE
// ======================================================

function drawArena() {
  const scale = canvas.width / WORLD;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();

  ctx.scale(scale, scale);

  drawBackground();
  drawArenaFloor();

  drawSafeZones();
  drawBases();

  drawMagnetEffects();

  drawBlocks();
  drawShadows();
  drawPlayers();

  drawParticles();
  drawPulseEffects();

  ctx.restore();
}

// ======================================================
// HUD
// ======================================================

function formatTime(seconds) {
  const safe = Math.max(0, Math.ceil(seconds));

  const minutes = Math.floor(safe / 60);
  const remaining = safe % 60;

  return minutes + ":" + String(remaining).padStart(2, "0");
}

function updateHUD() {
  const timer = document.getElementById("timer");

  const scoreBoard = document.getElementById("scoreBoard");

  const energyBar = document.getElementById("energyBar");
  const energyText = document.getElementById("energyText");

  const cooldownText = document.getElementById("cooldownText");

  const eventLabel = document.getElementById("eventName");

  const progress = document.getElementById("progressBar");

  if (timer) {
    timer.textContent = formatTime(gameTime);
  }

  if (scoreBoard) {
    scoreBoard.innerHTML = TEAM_NAMES.map((name, i) =>
      `<span style="color:${TEAM_COLORS[i]}">${name} : ${scores[i]}</span>`
    ).join("");
  }

  const me = players[myId];

  if (me) {
    const percent = clamp(
      me.energy / MAX_ENERGY * 100,
      0,
      100
    );

    if (energyBar) {
      energyBar.style.width = percent + "%";
    }

    if (energyText) {
      energyText.textContent =
        Math.ceil(me.energy) + " / " + MAX_ENERGY;
    }
  }

  if (cooldownText) {
    cooldownText.textContent = pulseCooldown > 0
      ? "Impulsion : " + pulseCooldown.toFixed(1) + " s"
      : "Impulsion prête";
  }

  if (eventLabel) {
    eventLabel.textContent = eventName;
  }

  if (progress) {
    progress.style.width =
      (100 - gameTime / GAME_DURATION * 100) + "%";
  }

  const polarityHUD = document.getElementById("polarityHUD");

  if (polarityHUD) {
    polarityHUD.textContent = magnetPolarity === 1
      ? "● ATTRACTION [E]"
      : "● RÉPULSION [E]";

    polarityHUD.style.background = magnetPolarity === 1
      ? "#087ed1"
      : "#c52d3a";

    polarityHUD.style.borderColor = magnetPolarity === 1
      ? "#65bdff"
      : "#ff747b";

    polarityHUD.style.boxShadow = magnetPolarity === 1
      ? "0 0 20px #1689e888"
      : "0 0 20px #ff536888";
  }
}

function render() {
  drawArena();
  updateHUD();
}

// ======================================================
// FIN DE PARTIE
// ======================================================

function showEndScreen() {
  const endScreen = document.getElementById("endScreen");

  const winnerText = document.getElementById("winnerText");
  const finalScores = document.getElementById("finalScores");

  let message = "Égalité !";

  if (typeof winner === "number") {
    message = "Équipe " + TEAM_NAMES[winner] + " gagnante !";
  } else if (Array.isArray(winner) && winner.length) {
    message = "Égalité entre " +
      winner.map(t => TEAM_NAMES[t]).join(" et ");
  }

  if (winnerText) {
    winnerText.textContent = message;
  }

  if (finalScores) {
    finalScores.textContent = TEAM_NAMES
      .map((name, i) => name + " : " + scores[i])
      .join(" | ");
  }

  if (endScreen) {
    endScreen.style.display = "flex";
  }

  if (game) {
    game.style.display = "block";
  }

  if (menu) {
    menu.style.display = "none";
  }

  const polarityHUD = document.getElementById("polarityHUD");

  if (polarityHUD) {
    polarityHUD.style.display = "none";
  }
}

// ======================================================
// HUD DE POLARITÉ
// ======================================================

function createPolarityHUD() {
  if (document.getElementById("polarityHUD")) return;

  const hud = document.createElement("div");

  hud.id = "polarityHUD";

  Object.assign(hud.style, {
    position: "fixed",

    top: "20px",
    right: "20px",

    zIndex: "10",

    padding: "12px 18px",

    borderRadius: "12px",

    fontWeight: "900",
    fontSize: "13px",

    color: "white",

    background: "#087ed1",

    border: "2px solid #65bdff",

    boxShadow: "0 0 20px #1689e888",

    display: "none"
  });

  document.body.appendChild(hud);
}

createPolarityHUD();

// ======================================================
// REDIMENSIONNEMENT
// ======================================================

function resize() {
  const container = document.getElementById("arenaContainer");

  if (!container) return;

  const size = Math.max(
    100,
    Math.min(
      container.clientWidth,
      container.clientHeight
    )
  );

  canvas.width = size;
  canvas.height = size;
}

window.addEventListener("resize", resize);

// ======================================================
// LANCEMENT
// ======================================================

function startGame() {
  if (gameRunning) return;

  gameOver = false;
  gameRunning = true;

  gameTime = GAME_DURATION;
  elapsed = 0;

  eventTimer = 15;

  pulseCooldown = 0;

  shadowHistory = {};
  shadows = {};

  particles = [];
  pulseEffects = [];

  if (menu) {
    menu.style.display = "none";
  }

  if (game) {
    game.style.display = "block";
  }

  const polarityHUD = document.getElementById("polarityHUD");

  if (polarityHUD) {
    polarityHUD.style.display = "block";
  }

  const endScreen = document.getElementById("endScreen");

  if (endScreen) {
    endScreen.style.display = "none";
  }

  resize();

  lastFrameTime = performance.now();

  requestAnimationFrame(gameLoop);
}

// ======================================================
// BOUCLE PRINCIPALE
// ======================================================

function gameLoop(timestamp) {
  if (!gameRunning) return;

  const dt = Math.min(
    (timestamp - lastFrameTime) / 1000,
    0.05
  );

  lastFrameTime = timestamp;

  visualTime += dt;

  updateGame(dt);

  updateParticles(dt);
  updatePulseEffects(dt);

  render();

  requestAnimationFrame(gameLoop);
}

// ======================================================
// INITIALISATION
// ======================================================

resize();

showStatus("Crée une partie ou rejoins une salle.");
