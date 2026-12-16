const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d", { alpha: false });

const menuScreen = document.getElementById("menu-screen");
const pauseScreen = document.getElementById("pause-screen");
const endScreen = document.getElementById("end-screen");
const hud = document.getElementById("hud");

const lightFill = document.getElementById("light-fill");
const lightValue = document.getElementById("light-value");
const lightStatus = document.getElementById("light-status");
const sectorLabel = document.getElementById("sector");
const interactionHint = document.getElementById("interaction-hint");

const menuMusic = document.getElementById("menu-music");
const gameMusic = document.getElementById("game-music");
const clickSound = document.getElementById("click-sound");

const startButton = document.getElementById("start-button");
const soundButton = document.getElementById("sound-button");
const resumeButton = document.getElementById("resume-button");
const menuButton = document.getElementById("menu-button");
const restartButton = document.getElementById("restart-button");
const endMenuButton = document.getElementById("end-menu-button");

const W = 480;
const H = 270;
const FOV = Math.PI / 3;
const MAX_LIGHT = 10;
const MAP_SIZE = 29;

canvas.width = W;
canvas.height = H;

let map = [];
let lamps = [];
let decorations = [];
let monster = { x: 25.5, y: 25.5, speed: 1.22, path: [], repathTimer: 0, anim: 0 };

let running = false;
let paused = false;
let ended = false;
let soundEnabled = true;

let light = MAX_LIGHT;
let lastTime = 0;
let keys = Object.create(null);

const player = {
  x: 1.5,
  y: 1.5,
  angle: 0,
  pitch: 0,
  height: 0,
  jumpVelocity: 0,
  moveSpeed: 2.8,
  radius: 0.18
};

const zBuffer = new Float32Array(W);

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

function resizeCanvas() {
  const scale = Math.min(
    window.innerWidth / W,
    window.innerHeight / H
  );

  canvas.style.width = `${W * scale}px`;
  canvas.style.height = `${H * scale}px`;
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

/* =====================================================
   MUSIQUES
===================================================== */

function playTrack(track) {
  if (!soundEnabled) return;

  const target = track === "menu" ? menuMusic : gameMusic;
  const other = track === "menu" ? gameMusic : menuMusic;

  other.pause();
  other.currentTime = 0;

  target.volume = track === "menu" ? 0.42 : 0.35;

  target.play().catch(error => {
    console.warn(
      `Impossible de lancer la musique ${track}. Vérifie le fichier audio.`,
      error
    );
  });
}

function stopMusic() {
  menuMusic.pause();
  gameMusic.pause();

  menuMusic.currentTime = 0;
  gameMusic.currentTime = 0;
}

menuMusic.addEventListener("error", () => {
  console.error("menu.mp3 introuvable ou impossible à lire.");
});

gameMusic.addEventListener("error", () => {
  console.error("game.mp3 introuvable ou impossible à lire.");
});

soundButton.addEventListener("click", () => {
  soundEnabled = !soundEnabled;

  soundButton.querySelector(".button-label").textContent =
    soundEnabled ? "SON : ACTIVÉ" : "SON : COUPÉ";

  if (!soundEnabled) {
    stopMusic();
  } else {
    playTrack(running ? "game" : "menu");
  }
});

/* =====================================================
   GÉNÉRATION DU LABYRINTHE
===================================================== */

function createZone() {
  map = Array.from({ length: MAP_SIZE }, () =>
    Array(MAP_SIZE).fill(1)
  );

  const stack = [[1, 1]];
  map[1][1] = 0;

  const directions = [
    [0, -2],
    [0, 2],
    [-2, 0],
    [2, 0]
  ];

  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const options = [];

    for (const [dx, dy] of directions) {
      const nx = x + dx;
      const ny = y + dy;

      if (
        nx > 0 && nx < MAP_SIZE - 1 &&
        ny > 0 && ny < MAP_SIZE - 1 &&
        map[ny][nx] === 1
      ) {
        options.push([nx, ny, dx, dy]);
      }
    }

    if (!options.length) {
      stack.pop();
      continue;
    }

    const [nx, ny, dx, dy] =
      options[Math.floor(Math.random() * options.length)];

    map[y + dy / 2][x + dx / 2] = 0;
    map[ny][nx] = 0;

    stack.push([nx, ny]);
  }

  // Quelques passages supplémentaires.
  for (let i = 0; i < 24; i++) {
    const x = 1 + Math.floor(Math.random() * (MAP_SIZE - 2));
    const y = 1 + Math.floor(Math.random() * (MAP_SIZE - 2));

    if (map[y][x] === 1) {
      const horizontal =
        map[y][x - 1] === 0 && map[y][x + 1] === 0;

      const vertical =
        map[y - 1][x] === 0 && map[y + 1][x] === 0;

      if (horizontal || vertical) map[y][x] = 0;
    }
  }

  // Sortie.
  map[27][27] = 0;
  map[26][27] = 0;
  map[27][26] = 0;

  lamps = [];
  decorations = [];

  // Lampe de départ garantie.
  lamps.push({
    x: 1.5,
    y: 1.5,
    radius: 2.8
  });

  // Lampes beaucoup plus rares.
  for (let y = 1; y < MAP_SIZE - 1; y++) {
    for (let x = 1; x < MAP_SIZE - 1; x++) {
      if (map[y][x] !== 0) continue;

      if (
        Math.random() < 0.025 &&
        !(x === 1 && y === 1)
      ) {
        lamps.push({
          x: x + 0.5,
          y: y + 0.5,
          radius: 2.8
        });
      }

      if (Math.random() < 0.055) {
        decorations.push({
          x: x + 0.5,
          y: y + 0.5,
          type: Math.floor(Math.random() * 4),
          size: 0.2 + Math.random() * 0.25
        });
      }
    }
  }

  // Une lampe près de la sortie.
  lamps.push({
    x: 26.5,
    y: 26.5,
    radius: 2.8
  });
  // Le monstre apparaît loin du joueur, dans une zone accessible.
  const distances = Array.from({ length: MAP_SIZE }, () => Array(MAP_SIZE).fill(-1));
  const queue = [[1, 1]];
  distances[1][1] = 0;
  let farthest = [1, 1];
  for (let qi = 0; qi < queue.length; qi++) {
    const [cx, cy] = queue[qi];
    if (distances[cy][cx] > distances[farthest[1]][farthest[0]]) farthest = [cx, cy];
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx > 0 && ny > 0 && nx < MAP_SIZE - 1 && ny < MAP_SIZE - 1 &&
          map[ny][nx] === 0 && distances[ny][nx] === -1) {
        distances[ny][nx] = distances[cy][cx] + 1;
        queue.push([nx, ny]);
      }
    }
  }
  monster = { x: farthest[0] + 0.5, y: farthest[1] + 0.5,
    speed: 1.22, path: [], repathTimer: 0, anim: 0 };
}

function isWall(x, y) {
  const mx = Math.floor(x);
  const my = Math.floor(y);

  if (
    mx < 0 || my < 0 ||
    mx >= MAP_SIZE || my >= MAP_SIZE
  ) {
    return true;
  }

  return map[my][mx] === 1;
}

/* =====================================================
   DÉPLACEMENT
===================================================== */

function movePlayer(dx, dy) {
  const r = player.radius;

  const nextX = player.x + dx;
  const nextY = player.y + dy;

  if (
    !isWall(nextX + Math.sign(dx) * r, player.y) &&
    !isWall(nextX + Math.sign(dx) * r, player.y + r * 0.6) &&
    !isWall(nextX + Math.sign(dx) * r, player.y - r * 0.6)
  ) {
    player.x = nextX;
  }

  if (
    !isWall(player.x, nextY + Math.sign(dy) * r) &&
    !isWall(player.x + r * 0.6, nextY + Math.sign(dy) * r) &&
    !isWall(player.x - r * 0.6, nextY + Math.sign(dy) * r)
  ) {
    player.y = nextY;
  }
}

function updateMovement(dt) {
  let forward = 0;
  let strafe = 0;

  // Commandes fixes : AZERTY.
  if (keys["KeyZ"] || keys["ArrowUp"]) forward += 1;
  if (keys["KeyS"] || keys["ArrowDown"]) forward -= 1;
  if (keys["KeyQ"] || keys["ArrowLeft"]) strafe -= 1;
  if (keys["KeyD"] || keys["ArrowRight"]) strafe += 1;

  const length = Math.hypot(forward, strafe);

  if (length > 0) {
    forward /= length;
    strafe /= length;

    const speed = player.moveSpeed * dt;

    const dx =
      Math.cos(player.angle) * forward * speed +
      Math.cos(player.angle + Math.PI / 2) * strafe * speed;

    const dy =
      Math.sin(player.angle) * forward * speed +
      Math.sin(player.angle + Math.PI / 2) * strafe * speed;

    movePlayer(dx, dy);
  }

  // Saut avec Espace.
  if (keys["Space"] && player.height <= 0.001) {
    player.jumpVelocity = 4.2;
    keys["Space"] = false;
  }

  if (player.height > 0 || player.jumpVelocity > 0) {
    player.height += player.jumpVelocity * dt;
    player.jumpVelocity -= 10.5 * dt;

    if (player.height < 0) {
      player.height = 0;
      player.jumpVelocity = 0;
    }
  }
}

/* =====================================================
   MONSTRE : POURSUITE ET PATHFINDING
===================================================== */
function findMonsterPath() {
  const sx=Math.floor(monster.x), sy=Math.floor(monster.y);
  const tx=Math.floor(player.x), ty=Math.floor(player.y);
  if (sx===tx && sy===ty) { monster.path=[]; return; }
  const seen=Array.from({length:MAP_SIZE},()=>Array(MAP_SIZE).fill(false));
  const routes=Array.from({length:MAP_SIZE},()=>Array(MAP_SIZE).fill(null));
  const queue=[[sx,sy]]; seen[sy][sx]=true;
  for(let qi=0;qi<queue.length;qi++){
    const [cx,cy]=queue[qi];
    if(cx===tx && cy===ty){monster.path=routes[cy][cx]||[];return;}
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=cx+dx,ny=cy+dy;
      if(nx<=0||ny<=0||nx>=MAP_SIZE-1||ny>=MAP_SIZE-1||map[ny][nx]!==0||seen[ny][nx])continue;
      seen[ny][nx]=true;
      routes[ny][nx]=(routes[cy][cx]||[]).concat([[nx,ny]]);
      queue.push([nx,ny]);
    }
  }
  monster.path=[];
}

function updateMonster(dt) {
  if(!running||paused||ended)return;
  monster.anim+=dt;
  monster.repathTimer-=dt;
  if(monster.repathTimer<=0){findMonsterPath();monster.repathTimer=.38;}
  if(monster.path.length){
    const [gx,gy]=monster.path[0], tx=gx+.5, ty=gy+.5;
    const dx=tx-monster.x,dy=ty-monster.y,dist=Math.hypot(dx,dy);
    if(dist<.12)monster.path.shift();
    else{
      const step=Math.min(dist,monster.speed*dt);
      const nx=monster.x+dx/dist*step,ny=monster.y+dy/dist*step;
      if(!isWall(nx,ny)){monster.x=nx;monster.y=ny;}
      else monster.repathTimer=0;
    }
  }
  if(Math.hypot(monster.x-player.x,monster.y-player.y)<.72)finishGame(false,true);
}

/* =====================================================
   CRÉATURE 3D : SILHOUETTE, RELIEF ET YEUX
===================================================== */
function drawMonster(dirX,dirY,planeX,planeY,horizon) {
  const sx=monster.x-player.x,sy=monster.y-player.y;
  const invDet=1/(planeX*dirY-dirX*planeY);
  const transformX=invDet*(dirY*sx-dirX*sy);
  const transformY=invDet*(-planeY*sx+planeX*sy);
  if(transformY<=.18)return;
  const screenX=Math.floor((W/2)*(1+transformX/transformY));
  if(screenX<0||screenX>=W||transformY>zBuffer[screenX])return;
  const scale=Math.min(3.2,H/transformY),h=scale*.92,w=h*.43;
  const bob=Math.sin(monster.anim*8)*h*.025,foot=horizon+h*.48+bob,top=foot-h,left=screenX-w*.5;
  ctx.save();ctx.globalAlpha=clamp(1.05-transformY*.055,.28,.9);
  ctx.fillStyle="rgba(0,0,0,.6)";ctx.beginPath();ctx.ellipse(screenX,foot+2,w*.72,h*.07,0,0,Math.PI*2);ctx.fill();
  const stride=Math.sin(monster.anim*8)*h*.045;
  function limb(x1,y1,x2,y2,width,color="#101514"){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap="round";
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  }
  limb(screenX-w*.16,foot-h*.27,screenX-w*.24+stride,foot,w*.19);
  limb(screenX+w*.16,foot-h*.27,screenX+w*.24-stride,foot,w*.19);
  limb(left+w*.12,top+h*.42,left-w*.18-stride,foot-h*.12,w*.16);
  limb(left+w*.88,top+h*.42,left+w*1.18+stride,foot-h*.12,w*.16);
  const skin=ctx.createRadialGradient(screenX-w*.18,top+h*.48,1,screenX,top+h*.52,w*.8);
  skin.addColorStop(0,"#59635c");skin.addColorStop(.38,"#252d29");skin.addColorStop(1,"#070a09");
  ctx.fillStyle=skin;ctx.beginPath();ctx.moveTo(screenX-w*.27,top+h*.35);
  ctx.quadraticCurveTo(screenX-w*.46,top+h*.5,screenX-w*.27,foot-h*.18);
  ctx.quadraticCurveTo(screenX,foot-h*.08,screenX+w*.29,foot-h*.18);
  ctx.quadraticCurveTo(screenX+w*.43,top+h*.48,screenX+w*.23,top+h*.34);
  ctx.closePath();ctx.fill();
  const headY=top+h*.18,headW=w*.56,headH=h*.27;
  ctx.fillStyle="#151b19";ctx.beginPath();ctx.ellipse(screenX+w*.025,headY,headW,headH,-.12,0,Math.PI*2);ctx.fill();
  const eyeY=headY+headH*.08,eyeOffset=headW*.43;
  for(const side of [-1,1]){
    const ex=screenX+side*eyeOffset;
    const glow=ctx.createRadialGradient(ex,eyeY,1,ex,eyeY,Math.max(4,w*.32));
    glow.addColorStop(0,"rgba(255,235,190,.98)");glow.addColorStop(.2,"rgba(205,55,42,.92)");glow.addColorStop(1,"rgba(205,55,42,0)");
    ctx.fillStyle=glow;ctx.beginPath();ctx.arc(ex,eyeY,Math.max(4,w*.32),0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#ffe0ad";ctx.beginPath();ctx.ellipse(ex,eyeY,Math.max(1.4,w*.045),Math.max(2,h*.012),0,0,Math.PI*2);ctx.fill();
  }
  ctx.strokeStyle="#020404";ctx.lineWidth=Math.max(1,w*.075);ctx.beginPath();
  ctx.moveTo(screenX-headW*.34,headY+headH*.48);
  ctx.quadraticCurveTo(screenX,headY+headH*.7,screenX+headW*.36,headY+headH*.43);ctx.stroke();
  ctx.strokeStyle="rgba(157,171,153,.22)";ctx.lineWidth=Math.max(1,w*.035);
  ctx.beginPath();ctx.moveTo(screenX-w*.25,top+h*.38);
  ctx.quadraticCurveTo(screenX-w*.08,top+h*.31,screenX+w*.03,top+h*.39);ctx.stroke();
  ctx.restore();
}

/* =====================================================
   JAUGE DE LUMIÈRE
===================================================== */

function updateLight(dt) {
  let underLamp = false;

  for (const lamp of lamps) {
    const distance = Math.hypot(
      player.x - lamp.x,
      player.y - lamp.y
    );

    if (distance <= lamp.radius) {
      underLamp = true;
      break;
    }
  }

  if (underLamp) {
    light += dt * 12;

    lightStatus.textContent = "VOUS ÊTES SOUS UNE LAMPE";
    lightStatus.style.color = "#e9dda9";
  } else {
    light -= dt;

    lightStatus.textContent = "TROUVEZ UNE SOURCE DE LUMIÈRE";
    lightStatus.style.color = "#d27a70";
  }

  light = clamp(light, 0, MAX_LIGHT);

  lightFill.style.width =
    `${(light / MAX_LIGHT) * 100}%`;

  lightValue.textContent = `${light.toFixed(1)} s`;

  lightFill.style.background =
    light < 3 ? "#b52b2b" : underLamp ? "#f0dfa4" : "#c8b77e";

  if (light <= 0) {
    finishGame(false);
  }
}

/* =====================================================
   RENDU 3D
===================================================== */

function drawWorld() {
  const horizon = H / 2 + player.pitch + player.height * 13;

  const ceiling = ctx.createLinearGradient(0, 0, 0, horizon);
  ceiling.addColorStop(0, "#090c0c");
  ceiling.addColorStop(1, "#202323");

  ctx.fillStyle = ceiling;
  ctx.fillRect(0, 0, W, horizon);

  const floor = ctx.createLinearGradient(0, horizon, 0, H);
  floor.addColorStop(0, "#292b29");
  floor.addColorStop(1, "#080a09");

  ctx.fillStyle = floor;
  ctx.fillRect(0, horizon, W, H - horizon);

  ctx.strokeStyle = "rgba(160,170,155,0.07)";
  ctx.lineWidth = 1;

  for (let i = 1; i <= 8; i++) {
    const y = horizon + (H - horizon) * (i / 9);

    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  const dirX = Math.cos(player.angle);
  const dirY = Math.sin(player.angle);

  const planeX = -dirY * Math.tan(FOV / 2);
  const planeY = dirX * Math.tan(FOV / 2);

  for (let x = 0; x < W; x++) {
    const cameraX = 2 * x / W - 1;

    const rayDirX = dirX + planeX * cameraX;
    const rayDirY = dirY + planeY * cameraX;

    let mapX = Math.floor(player.x);
    let mapY = Math.floor(player.y);

    const deltaDistX = Math.abs(1 / (rayDirX || 0.00001));
    const deltaDistY = Math.abs(1 / (rayDirY || 0.00001));

    let stepX, stepY, sideDistX, sideDistY;

    if (rayDirX < 0) {
      stepX = -1;
      sideDistX = (player.x - mapX) * deltaDistX;
    } else {
      stepX = 1;
      sideDistX = (mapX + 1 - player.x) * deltaDistX;
    }

    if (rayDirY < 0) {
      stepY = -1;
      sideDistY = (player.y - mapY) * deltaDistY;
    } else {
      stepY = 1;
      sideDistY = (mapY + 1 - player.y) * deltaDistY;
    }

    let hit = false;
    let side = 0;
    let safety = 0;

    while (!hit && safety++ < 80) {
      if (sideDistX < sideDistY) {
        sideDistX += deltaDistX;
        mapX += stepX;
        side = 0;
      } else {
        sideDistY += deltaDistY;
        mapY += stepY;
        side = 1;
      }

      if (
        mapX < 0 || mapY < 0 ||
        mapX >= MAP_SIZE || mapY >= MAP_SIZE ||
        map[mapY][mapX] === 1
      ) {
        hit = true;
      }
    }

    let distance;

    if (side === 0) {
      distance =
        (mapX - player.x + (1 - stepX) / 2) /
        (rayDirX || 0.00001);
    } else {
      distance =
        (mapY - player.y + (1 - stepY) / 2) /
        (rayDirY || 0.00001);
    }

    distance = Math.max(0.05, distance);
    zBuffer[x] = distance;

    const wallHeight = Math.min(H * 3, H / distance);
    const top = horizon - wallHeight / 2;
    const bottom = horizon + wallHeight / 2;

    let wallX;

    if (side === 0) {
      wallX = player.y + distance * rayDirY;
    } else {
      wallX = player.x + distance * rayDirX;
    }

    wallX -= Math.floor(wallX);

    const brickLine = Math.floor((wallX * 8) % 2);
    const mortar = Math.sin(wallX * 50) > 0.94;

    let shade = 1 / (1 + distance * 0.19);

    if (side === 1) shade *= 0.72;
    if (brickLine) shade *= 0.91;
    if (mortar) shade *= 0.62;

    const red = Math.floor(72 * shade);
    const green = Math.floor(77 * shade);
    const blue = Math.floor(73 * shade);

    ctx.fillStyle = `rgb(${red},${green},${blue})`;
    ctx.fillRect(x, top, 1, wallHeight);

    if (x % 17 < 2) {
      ctx.fillStyle = `rgba(10,25,23,${0.13 * shade})`;
      ctx.fillRect(x, top, 1, wallHeight);
    }

    ctx.fillStyle = `rgba(0,0,0,${0.12 + distance * 0.018})`;
    ctx.fillRect(x, bottom - 4, 1, 4);
  }

  drawDecorations(dirX, dirY, planeX, planeY, horizon);
  drawLamps(dirX, dirY, planeX, planeY, horizon);
  drawMonster(dirX, dirY, planeX, planeY, horizon);

  let nearestLamp = Infinity;

  for (const lamp of lamps) {
    const d = Math.hypot(
      player.x - lamp.x,
      player.y - lamp.y
    );

    nearestLamp = Math.min(nearestLamp, d);
  }

  const darkness = clamp((nearestLamp - 1.8) / 8, 0, 0.5);

  ctx.fillStyle = `rgba(0,0,0,${darkness})`;
  ctx.fillRect(0, 0, W, H);
}

function drawBillboard(
  x, y,
  dirX, dirY,
  planeX, planeY,
  horizon,
  type,
  size
) {
  const spriteX = x - player.x;
  const spriteY = y - player.y;

  const invDet = 1 / (planeX * dirY - dirX * planeY);

  const transformX =
    invDet * (dirY * spriteX - dirX * spriteY);

  const transformY =
    invDet * (-planeY * spriteX + planeX * spriteY);

  if (transformY <= 0.1) return;

  const screenX =
    Math.floor((W / 2) * (1 + transformX / transformY));

  const spriteHeight =
    Math.abs(Math.floor(H / transformY * size));

  const spriteWidth = Math.max(2, Math.floor(spriteHeight * 0.8));

  const drawStartY = Math.floor(horizon - spriteHeight / 2);
  const drawStartX = Math.floor(screenX - spriteWidth / 2);

  const colors = ["#55564f", "#41413d", "#625c50", "#343a38"];

  for (let stripe = 0; stripe < spriteWidth; stripe++) {
    const sx = drawStartX + stripe;

    if (sx < 0 || sx >= W || transformY >= zBuffer[sx]) continue;

    const shade = clamp(1 - transformY * 0.09, 0.2, 1);

    ctx.fillStyle = colors[type % colors.length];
    ctx.globalAlpha = shade;
    ctx.fillRect(sx, drawStartY, 1, spriteHeight);
    ctx.globalAlpha = 1;
  }
}

function drawDecorations(dirX, dirY, planeX, planeY, horizon) {
  for (const item of decorations) {
    const distance = Math.hypot(
      item.x - player.x,
      item.y - player.y
    );

    if (distance < 0.5 || distance > 9) continue;

    drawBillboard(
      item.x, item.y,
      dirX, dirY,
      planeX, planeY,
      horizon,
      item.type,
      item.size
    );
  }
}

function drawLamps(dirX, dirY, planeX, planeY, horizon) {
  for (const lamp of lamps) {
    const distance = Math.hypot(
      lamp.x - player.x,
      lamp.y - player.y
    );

    if (distance > 10) continue;

    const spriteX = lamp.x - player.x;
    const spriteY = lamp.y - player.y;

    const invDet = 1 / (planeX * dirY - dirX * planeY);

    const transformX =
      invDet * (dirY * spriteX - dirX * spriteY);

    const transformY =
      invDet * (-planeY * spriteX + planeX * spriteY);

    if (transformY <= 0.1) continue;

    const screenX =
      Math.floor((W / 2) * (1 + transformX / transformY));

    const size = Math.max(2, Math.floor(H / transformY * 0.09));
    const top = horizon - Math.floor(H / transformY * 0.44);

    if (screenX < 0 || screenX >= W) continue;
    if (transformY > zBuffer[screenX]) continue;

    const glow = ctx.createRadialGradient(
      screenX, top + size, 1,
      screenX, top + size, size * 7
    );

    glow.addColorStop(0, "rgba(255,226,155,0.42)");
    glow.addColorStop(1, "rgba(255,205,120,0)");

    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(screenX, top + size, size * 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e6d6a4";
    ctx.fillRect(screenX - size, top, size * 2, size * 1.3);

    ctx.fillStyle = "rgba(255,236,190,.7)";
    ctx.fillRect(screenX - size, top, size * 2, 1);
  }
}

/* =====================================================
   MISE À JOUR
===================================================== */

function update(dt) {
  if (!running || paused || ended) return;

  updateMovement(dt);
  updateMonster(dt);
  updateLight(dt);

  if (player.x > 26.2 && player.y > 26.2) {
    finishGame(true);
  }
}

function render() {
  drawWorld();
}

function gameLoop(timestamp) {
  const dt = Math.min((timestamp - lastTime) / 1000 || 0, 0.04);
  lastTime = timestamp;

  if (running && !paused && !ended) {
    update(dt);
  }

  render();
  requestAnimationFrame(gameLoop);
}

/* =====================================================
   CAMÉRA ET SOURIS
===================================================== */

canvas.addEventListener("click", () => {
  if (running && !paused && !ended &&
      document.pointerLockElement !== canvas) {
    canvas.requestPointerLock();
  }
});

document.addEventListener("mousemove", event => {
  if (!running || paused || ended) return;
  if (document.pointerLockElement !== canvas) return;

  player.angle += event.movementX * 0.0025;

  player.pitch -= event.movementY * 0.45;
  player.pitch = clamp(player.pitch, -85, 85);
});

document.addEventListener("keydown", event => {
  keys[event.code] = true;

  if (
    ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]
      .includes(event.code)
  ) {
    event.preventDefault();
  }

  if (event.code === "Escape" && running && !ended) {
    pauseGame();
  }
});

document.addEventListener("keyup", event => {
  keys[event.code] = false;
});

document.addEventListener("pointerlockchange", () => {
  if (
    running &&
    !paused &&
    !ended &&
    document.pointerLockElement !== canvas
  ) {
    pauseGame();
  }

  if (document.pointerLockElement === canvas) {
    interactionHint.classList.add("hidden");
  } else if (running && !paused) {
    interactionHint.classList.remove("hidden");
  }
});

/* =====================================================
   MENU ET ÉTATS DU JEU
===================================================== */

function resetPlayer() {
  player.x = 1.5;
  player.y = 1.5;
  player.angle = 0;
  player.pitch = 0;
  player.height = 0;
  player.jumpVelocity = 0;

  light = MAX_LIGHT;

  lightFill.style.width = "100%";
  lightValue.textContent = `${MAX_LIGHT.toFixed(1)} s`;
  lightStatus.textContent = "RESTEZ SOUS LES LAMPES";
  lightFill.style.background = "#e6d7a4";
}

function startGame() {
  createZone();
  resetPlayer();

  running = true;
  paused = false;
  ended = false;
  keys = Object.create(null);

  menuScreen.classList.add("hidden");
  pauseScreen.classList.add("hidden");
  endScreen.classList.add("hidden");
  hud.classList.remove("hidden");
  interactionHint.classList.remove("hidden");

  playTrack("game");

  canvas.requestPointerLock?.();
}

function pauseGame() {
  if (!running || ended) return;

  paused = true;
  pauseScreen.classList.remove("hidden");
  interactionHint.classList.add("hidden");

  if (document.pointerLockElement) {
    document.exitPointerLock();
  }

  gameMusic.pause();
}

function resumeGame() {
  if (!running || ended) return;

  paused = false;
  pauseScreen.classList.add("hidden");
  interactionHint.classList.remove("hidden");

  playTrack("game");
  canvas.requestPointerLock?.();
}

function finishGame(won, caughtByMonster = false) {
  if (ended) return;

  ended = true;
  running = false;
  paused = false;

  hud.classList.add("hidden");
  pauseScreen.classList.add("hidden");
  endScreen.classList.remove("hidden");

  document.getElementById("end-title").textContent =
    won
      ? "VOUS AVEZ TROUVÉ LA SORTIE."
      : caughtByMonster ? "IL VOUS A RATTRAPÉ." : "LA LUMIÈRE S'EST ÉTEINTE.";

  document.getElementById("end-message").textContent =
    won
      ? "Vous avez réussi à sortir des égouts."
      : caughtByMonster ? "La créature vous a retrouvé dans les couloirs." : "Vous êtes resté trop longtemps dans l'obscurité.";

  if (document.pointerLockElement) {
    document.exitPointerLock();
  }

  playTrack("menu");
}

function returnToMenu() {
  running = false;
  paused = false;
  ended = false;

  keys = Object.create(null);

  if (document.pointerLockElement) {
    document.exitPointerLock();
  }

  hud.classList.add("hidden");
  pauseScreen.classList.add("hidden");
  endScreen.classList.add("hidden");
  menuScreen.classList.remove("hidden");

  playTrack("menu");
}

/* =====================================================
   BOUTONS
===================================================== */

startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", startGame);
resumeButton.addEventListener("click", resumeGame);
menuButton.addEventListener("click", returnToMenu);
endMenuButton.addEventListener("click", returnToMenu);

document.querySelectorAll(".paint-button").forEach(button => {
  button.addEventListener("mouseenter", () => {
    const group = button.parentElement;

    group.querySelectorAll(".paint-button").forEach(other => {
      other.classList.remove("selected");
    });

    button.classList.add("selected");
  });

  button.addEventListener("focus", () => {
    const group = button.parentElement;

    group.querySelectorAll(".paint-button").forEach(other => {
      other.classList.remove("selected");
    });

    button.classList.add("selected");
  });
});

/* =====================================================
   DÉMARRAGE
===================================================== */

createZone();
render();

requestAnimationFrame(timestamp => {
  lastTime = timestamp;
  gameLoop(timestamp);
});

// La musique du menu sera lancée au premier clic si le navigateur
// bloque la lecture automatique.
document.addEventListener("pointerdown", function firstInteraction() {
  if (!running && !paused && !ended && soundEnabled && menuMusic.paused) {
    playTrack("menu");
  }
}, { once: true });