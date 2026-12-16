
"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const timerEl = document.getElementById("timer");
const scoreEl = document.getElementById("score");
const ordersEl = document.getElementById("orders");
const orderListEl = document.getElementById("orderList");
const p1StatusEl = document.getElementById("p1Status");
const p2StatusEl = document.getElementById("p2Status");
const toastEl = document.getElementById("toast");
const endScreen = document.getElementById("endScreen");
const endTitle = document.getElementById("endTitle");
const endMessage = document.getElementById("endMessage");

const W = canvas.width;
const H = canvas.height;

const keys = {};
let players = [];
let stations = [];
let orders = [];
let droppedItems = [];
let particles = [];
let score = 0;
let completedOrders = 0;
let timeLeft = 180;
let gameRunning = true;
let lastTime = 0;
let toastTimer = 0;
let orderId = 0;

const recipes = [
  {
    name: "Salade fraîche",
    icon: "🥗",
    ingredients: ["lettuce_chopped", "tomato_chopped"],
    display: "🥬 Salade + 🍅 Tomate",
    reward: 100
  },
  {
    name: "Burger maison",
    icon: "🍔",
    ingredients: ["bread", "meat_cooked", "lettuce_chopped"],
    display: "🍞 Pain + 🍖 Viande cuite + 🥬 Salade",
    reward: 160
  },
  {
    name: "Salade tomate",
    icon: "🥗",
    ingredients: ["tomato_chopped", "tomato_chopped", "lettuce_chopped"],
    display: "🍅 Tomate x2 + 🥬 Salade",
    reward: 140
  }
];

const ingredientInfo = {
  lettuce: { name: "Salade", icon: "🥬" },
  lettuce_chopped: { name: "Salade coupée", icon: "🥬" },
  tomato: { name: "Tomate", icon: "🍅" },
  tomato_chopped: { name: "Tomate coupée", icon: "🍅" },
  meat: { name: "Viande crue", icon: "🥩" },
  meat_cooked: { name: "Viande cuite", icon: "🍖" },
  bread: { name: "Pain", icon: "🍞" }
};

function showToast(message) {
  toastEl.textContent = message;
  toastEl.style.opacity = "1";
  toastTimer = 2.2;
}

function makeStation(type, x, y, label, icon, color) {
  return { type, x, y, label, icon, color };
}

function createIngredient(type) {
  const info = ingredientInfo[type];
  return { type, name: info.name, icon: info.icon };
}

function resetGame() {
  score = 0;
  completedOrders = 0;
  timeLeft = 180;
  gameRunning = true;
  orderId = 0;
  particles = [];
  droppedItems = [];

  players = [
    {
      id: 1, x: 420, y: 515, color: "#52bdff",
      name: "Joueur 1", held: null, speed: 220,
      dx: 0, dy: -1
    },
    {
      id: 2, x: 580, y: 515, color: "#ff985e",
      name: "Joueur 2", held: null, speed: 220,
      dx: 0, dy: -1
    }
  ];

  stations = [
    makeStation("lettuce", 125, 145, "Salade", "🥬", "#4b9d65"),
    makeStation("tomato", 280, 145, "Tomates", "🍅", "#c84f4f"),
    makeStation("meat", 435, 145, "Viande", "🥩", "#a94e57"),
    makeStation("bread", 590, 145, "Pain", "🍞", "#c68a42"),
    makeStation("board", 280, 335, "Planche", "🔪", "#bd985d"),
    makeStation("stove", 435, 335, "Cuisson", "🔥", "#d56a43"),
    makeStation("assembly", 590, 335, "Assemblage", "🍽️", "#6e91b8"),
    makeStation("plates", 760, 145, "Assiettes", "🍽️", "#7799bc"),
    makeStation("delivery", 850, 475, "Envoi", "📦", "#d5a548")
  ];

  orders = [];
  addOrder();
  addOrder();

  updateHUD();
  endScreen.classList.add("hidden");
  showToast("Préparez vos commandes ensemble !");
  lastTime = performance.now();
  requestAnimationFrame(loop);
}

function addOrder() {
  const recipe = recipes[Math.floor(Math.random() * recipes.length)];

  orders.push({
    id: ++orderId,
    recipe,
    time: 85,
    maxTime: 85
  });

  renderOrders();
}

function renderOrders() {
  orderListEl.innerHTML = "";

  orders.forEach(order => {
    const card = document.createElement("div");
    card.className = "order-card";

    card.innerHTML = `
      <strong>${order.recipe.icon} ${order.recipe.name}</strong>
      <small>${order.recipe.display}</small>
      <span class="reward">+${order.recipe.reward} points</span>
      <small>⏳ ${Math.ceil(order.time)} sec</small>
    `;

    orderListEl.appendChild(card);
  });
}

function heldText(player) {
  if (!player.held) return "mains vides";

  if (player.held.type === "plate") {
    return `🍽️ Assiette (${player.held.ingredients.length} ingrédients)`;
  }

  return `${player.held.icon} ${player.held.name}`;
}

function updateHUD() {
  const minutes = Math.floor(timeLeft / 60);
  const seconds = Math.floor(timeLeft % 60);

  timerEl.textContent =
    `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  scoreEl.textContent = score;
  ordersEl.textContent = completedOrders;

  p1StatusEl.innerHTML =
    `<b class="p1">Joueur 1 :</b> ${heldText(players[0])}`;

  p2StatusEl.innerHTML =
    `<b class="p2">Joueur 2 :</b> ${heldText(players[1])}`;
}

function nearestStation(player) {
  let nearest = null;
  let bestDistance = 78;

  for (const station of stations) {
    const distance = Math.hypot(
      player.x - station.x,
      player.y - station.y
    );

    if (distance < bestDistance) {
      nearest = station;
      bestDistance = distance;
    }
  }

  return nearest;
}

function nearestDroppedItem(player) {
  let nearest = null;
  let bestDistance = 42;

  for (const item of droppedItems) {
    const distance = Math.hypot(
      player.x - item.x,
      player.y - item.y
    );

    if (distance < bestDistance) {
      nearest = item;
      bestDistance = distance;
    }
  }

  return nearest;
}

function interact(player) {
  if (!gameRunning) return;

  // Priorité aux objets posés au sol.
  const dropped = nearestDroppedItem(player);

  if (dropped && !player.held) {
    player.held = dropped.item;
    droppedItems.splice(droppedItems.indexOf(dropped), 1);
    showToast(`${player.name} récupère ${player.held.name} !`);
    updateHUD();
    return;
  }

  const station = nearestStation(player);

  if (!station) {
    showToast("Approchez-vous d'une station ou d'un objet !");
    return;
  }

  switch (station.type) {
    case "lettuce":
    case "tomato":
    case "meat":
    case "bread":
      takeIngredient(player, station.type);
      break;

    case "plates":
      takePlate(player);
      break;

    case "board":
      chopIngredient(player);
      break;

    case "stove":
      cookMeat(player);
      break;

    case "assembly":
      assembleIngredient(player);
      break;

    case "delivery":
      deliverPlate(player);
      break;
  }

  updateHUD();
}

function takeIngredient(player, type) {
  if (player.held) {
    showToast("Tu as déjà quelque chose dans les mains !");
    return;
  }

  player.held = createIngredient(type);
  showToast(`${player.name} prend ${player.held.name}.`);
}

function takePlate(player) {
  if (player.held) {
    showToast("Tu as déjà quelque chose dans les mains !");
    return;
  }

  player.held = {
    type: "plate",
    name: "Assiette",
    icon: "🍽️",
    ingredients: []
  };

  showToast("Assiette récupérée !");
}

function chopIngredient(player) {
  if (!player.held) {
    showToast("Prends une salade ou une tomate !");
    return;
  }

  const transformations = {
    lettuce: "lettuce_chopped",
    tomato: "tomato_chopped"
  };

  const result = transformations[player.held.type];

  if (!result) {
    showToast("Cet ingrédient ne se coupe pas !");
    return;
  }

  player.held = createIngredient(result);
  showToast("Ingrédient coupé !");
  burst(player.x, player.y, "#b8e986");
}

function cookMeat(player) {
  if (!player.held || player.held.type !== "meat") {
    showToast("Il faut tenir de la viande crue !");
    return;
  }

  player.held = createIngredient("meat_cooked");
  showToast("Viande cuite !");
  burst(player.x, player.y, "#ff9c53");
}

function assembleIngredient(player) {
  if (!player.held) {
    showToast("Prends un ingrédient à assembler !");
    return;
  }

  if (player.held.type === "plate") {
    showToast("Apporte un ingrédient à l'assiette !");
    return;
  }

  const valid = [
    "lettuce_chopped",
    "tomato_chopped",
    "meat_cooked",
    "bread"
  ];

  if (!valid.includes(player.held.type)) {
    showToast("Prépare d'abord cet ingrédient !");
    return;
  }

  // On cherche une assiette portée par un joueur.
  const plateOwner = players.find(p =>
    p !== player && p.held && p.held.type === "plate"
  );

  if (plateOwner) {
    plateOwner.held.ingredients.push(player.held.type);
    showToast(`${player.held.name} ajouté à l'assiette !`);
    player.held = null;
    burst(590, 335, "#ffe18a");
    return;
  }

  // On cherche une assiette déjà posée sur une table.
  const droppedPlate = droppedItems.find(item =>
    item.item.type === "plate"
  );

  if (droppedPlate) {
    droppedPlate.item.ingredients.push(player.held.type);
    showToast(`${player.held.name} ajouté à l'assiette posée !`);
    player.held = null;
    burst(droppedPlate.x, droppedPlate.y, "#ffe18a");
    return;
  }

  showToast("Il faut une assiette ! Récupérez-en une à la station assiettes.");
}

function deliverPlate(player) {
  if (!player.held || player.held.type !== "plate") {
    showToast("Apporte une assiette remplie !");
    return;
  }

  const ingredients = [...player.held.ingredients].sort();

  const index = orders.findIndex(order => {
    const wanted = [...order.recipe.ingredients].sort();

    return wanted.length === ingredients.length &&
      wanted.every((item, i) => item === ingredients[i]);
  });

  if (index === -1) {
    showToast("Cette assiette ne correspond pas à une commande !");
    return;
  }

  const order = orders[index];
  const bonus = Math.max(0, Math.floor(order.time * 2));
  const earned = order.recipe.reward + bonus;

  score += earned;
  completedOrders++;
  orders.splice(index, 1);
  player.held = null;

  showToast(`Commande envoyée ! +${earned} points !`);
  burst(850, 475, "#ffdb76");

  addOrder();
  updateHUD();
}

function dropItem(player) {
  if (!player.held) {
    showToast("Tu n'as rien à poser !");
    return;
  }

  const item = player.held;

  droppedItems.push({
    x: player.x + player.dx * 30,
    y: player.y + player.dy * 30,
    item
  });

  player.held = null;

  showToast(`${item.name} posé au sol !`);
  updateHUD();
}

function throwItem(player) {
  if (!player.held) {
    showToast("Tu n'as rien à jeter !");
    return;
  }

  const item = player.held;
  player.held = null;

  burst(player.x, player.y, "#ff806c");
  showToast(`${item.name} jeté à la poubelle !`);
  updateHUD();
}

function burst(x, y, color) {
  for (let i = 0; i < 12; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 150;

    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.8,
      maxLife: 0.8,
      color
    });
  }
}

function updatePlayer(player, dt) {
  let dx = 0;
  let dy = 0;

  if (player.id === 1) {
    if (keys["z"]) dy--;
    if (keys["s"]) dy++;
    if (keys["q"]) dx--;
    if (keys["d"]) dx++;
  } else {
    if (keys["arrowup"]) dy--;
    if (keys["arrowdown"]) dy++;
    if (keys["arrowleft"]) dx--;
    if (keys["arrowright"]) dx++;
  }

  if (dx || dy) {
    const length = Math.hypot(dx, dy);
    dx /= length;
    dy /= length;

    player.dx = dx;
    player.dy = dy;

    player.x += dx * player.speed * dt;
    player.y += dy * player.speed * dt;
  }

  player.x = Math.max(35, Math.min(W - 35, player.x));
  player.y = Math.max(65, Math.min(H - 35, player.y));
}

function update(dt) {
  if (!gameRunning) return;

  timeLeft -= dt;

  if (timeLeft <= 0) {
    timeLeft = 0;
    finishGame();
    return;
  }

  for (const order of orders) {
    order.time -= dt;
  }

  const expired = orders.filter(order => order.time <= 0);

  if (expired.length) {
    orders = orders.filter(order => order.time > 0);
    score = Math.max(0, score - expired.length * 25);

    showToast("Commande expirée ! -25 points.");

    while (orders.length < 2) addOrder();
    renderOrders();
  }

  players.forEach(player => updatePlayer(player, dt));

  particles.forEach(p => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  });

  particles = particles.filter(p => p.life > 0);

  if (toastTimer > 0) {
    toastTimer -= dt;

    if (toastTimer <= 0) {
      toastEl.style.opacity = "0";
    }
  }

  updateHUD();
  renderOrders();
}

function finishGame() {
  gameRunning = false;

  endTitle.textContent =
    score >= 1000 ? "Service incroyable !" :
    score >= 500 ? "Bon travail, chefs !" :
    "Service terminé !";

  endMessage.textContent =
    `Vous avez réalisé ${completedOrders} commande(s) et obtenu ${score} points ensemble.`;

  endScreen.classList.remove("hidden");
}

function drawFloor() {
  ctx.fillStyle = "#304b45";
  ctx.fillRect(0, 0, W, H);

  for (let y = 0; y < H; y += 50) {
    for (let x = 0; x < W; x += 50) {
      ctx.fillStyle =
        ((x / 50 + y / 50) % 2 === 0) ? "#36544c" : "#304b45";

      ctx.fillRect(x, y, 50, 50);
    }
  }

  ctx.strokeStyle = "#d5c39a";
  ctx.lineWidth = 12;
  ctx.strokeRect(7, 7, W - 14, H - 14);

  ctx.fillStyle = "#273a39";
  roundRect(80, 235, 840, 250, 22, true, false);
  ctx.strokeStyle = "#668178";
  ctx.lineWidth = 3;
  roundRect(80, 235, 840, 250, 22, false, true);
}

function roundRect(x, y, width, height, radius, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);

  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}

function drawStation(station) {
  ctx.save();

  ctx.shadowColor = station.color;
  ctx.shadowBlur = 16;

  ctx.fillStyle = "#1c2930";
  roundRect(station.x - 53, station.y - 43, 106, 86, 13, true, false);

  ctx.shadowBlur = 0;
  ctx.strokeStyle = station.color;
  ctx.lineWidth = 3;
  roundRect(station.x - 53, station.y - 43, 106, 86, 13, false, true);

  ctx.fillStyle = "#fff";
  ctx.font = "30px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(station.icon, station.x, station.y - 5);

  ctx.fillStyle = "#e5edf5";
  ctx.font = "bold 12px Arial";
  ctx.fillText(station.label, station.x, station.y + 29);

  ctx.restore();
}

function drawPlayer(player) {
  ctx.save();

  ctx.fillStyle = "#10182088";
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 17, 21, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowColor = player.color;
  ctx.shadowBlur = 18;
  ctx.fillStyle = player.color;
  ctx.beginPath();
  ctx.arc(player.x, player.y, 19, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#20202a";
  ctx.beginPath();
  ctx.arc(player.x - 6, player.y - 2, 2.5, 0, Math.PI * 2);
  ctx.arc(player.x + 6, player.y - 2, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fff";
  roundRect(player.x - 13, player.y - 23, 26, 9, 5, true, false);

  ctx.beginPath();
  ctx.arc(player.x - 7, player.y - 23, 6, 0, Math.PI * 2);
  ctx.arc(player.x, player.y - 26, 7, 0, Math.PI * 2);
  ctx.arc(player.x + 7, player.y - 23, 6, 0, Math.PI * 2);
  ctx.fill();

  if (player.held) {
    ctx.font = "25px Arial";
    ctx.textAlign = "center";
    ctx.fillText(player.held.icon, player.x, player.y - 36);
  }

  ctx.fillStyle = "#fff";
  ctx.font = "bold 11px Arial";
  ctx.textAlign = "center";
  ctx.fillText(player.id === 1 ? "CHEF 1" : "CHEF 2", player.x, player.y + 35);

  ctx.restore();
}

function drawDroppedItems() {
  for (const dropped of droppedItems) {
    ctx.save();

    ctx.fillStyle = "#18232e";
    ctx.beginPath();
    ctx.arc(dropped.x, dropped.y, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.stroke();

    if (dropped.item.type === "plate") {
      ctx.font = "25px Arial";
      ctx.textAlign = "center";
      ctx.fillText("🍽️", dropped.x, dropped.y + 8);

      ctx.fillStyle = "#fff";
      ctx.font = "10px Arial";
      ctx.fillText(
        `${dropped.item.ingredients.length} ingr.`,
        dropped.x,
        dropped.y + 33
      );
    } else {
      ctx.font = "25px Arial";
      ctx.textAlign = "center";
      ctx.fillText(dropped.item.icon, dropped.x, dropped.y + 8);
    }

    ctx.restore();
  }
}

function drawParticles() {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;

    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = 1;
}

function drawKitchenDetails() {
  ctx.fillStyle = "#e7d6b3";
  ctx.font = "bold 14px Arial";
  ctx.textAlign = "center";
  ctx.fillText("ZONE DE PRÉPARATION", 500, 255);

  ctx.fillStyle = "#b8c9bd";
  ctx.font = "12px Arial";
  ctx.fillText("Coupez • Cuisez • Assemblez • Servez", 500, 276);

  ctx.fillStyle = "#8fc6d6";
  roundRect(790, 30, 150, 45, 9, true, false);

  ctx.strokeStyle = "#d8e6d9";
  ctx.lineWidth = 4;
  roundRect(790, 30, 150, 45, 9, false, true);

  ctx.beginPath();
  ctx.moveTo(865, 31);
  ctx.lineTo(865, 74);
  ctx.moveTo(792, 52);
  ctx.lineTo(938, 52);
  ctx.stroke();
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  drawFloor();
  drawKitchenDetails();
  stations.forEach(drawStation);
  drawDroppedItems();

  ctx.save();
  ctx.strokeStyle = "#ffcf69";
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.arc(850, 475, 65, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  players.forEach(drawPlayer);
  drawParticles();
}

function loop(timestamp) {
  if (!gameRunning) return;

  const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
  lastTime = timestamp;

  update(dt);
  draw();

  if (gameRunning) requestAnimationFrame(loop);
}

// =============================================
// COMMANDES CLAVIER
// =============================================

window.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();

  if ([
    "arrowup", "arrowdown", "arrowleft", "arrowright",
    " ", "enter", "backspace"
  ].includes(key)) {
    event.preventDefault();
  }

  keys[key] = true;

  if (event.repeat || !gameRunning) return;

  if (key === "e") interact(players[0]);
  if (key === "enter") interact(players[1]);

  if (key === "f") dropItem(players[0]);
  if (key === "shift") dropItem(players[1]);

  if (key === "r") throwItem(players[0]);
  if (key === "backspace") throwItem(players[1]);
});

window.addEventListener("keyup", event => {
  keys[event.key.toLowerCase()] = false;
});

window.addEventListener("blur", () => {
  for (const key in keys) keys[key] = false;
});

document.getElementById("restartBtn").addEventListener("click", resetGame);

resetGame();
