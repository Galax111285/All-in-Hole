
// ===== RÉGLAGES =====

let VITESSE = 10;
const GRAVITE = 0.5;
const FORCE_SAUT = 10;

const COULEUR_OBSTACLE = "#ff0000";
const COULEUR_SOL = "#565956";

let doublesaut = 0;

// Images
const JOUEUR = new Image();
JOUEUR.src = "Joueur.png";

const OBSATCLE = new Image();
OBSATCLE.src = "obstacle.png";

// ===== PRÉPARATION =====

const canvas = document.getElementById("jeu");
const ctx = canvas.getContext("2d");

const SOL = 260;

let joueur = {
  x: 80,
  y: SOL - 60,
  largeur: 45,
  hauteur: 60,
  vitesseY: 0,
  auSol: true
};

let obstacles = [];
let pieces = [];

let compteurPieces = 0;
let prochainPiece = 100;

let score = 0;
let enJeu = true;

let compteur = 0;
let prochainObstacle = 90;

// ===== CLAVIER =====

document.addEventListener("keydown", function (e) {

  if (e.code === "Space") {

    e.preventDefault();

    if (!enJeu) {
      recommencer();
      return;
    }

    // Double saut
    if (doublesaut < 2) {

      joueur.vitesseY = -FORCE_SAUT;
      joueur.auSol = false;

      doublesaut = doublesaut + 1;
    }
  }

});

// ===== OBSTACLES =====

function creerObstacle() {

  const hauteur = 30 + Math.random() * 40;

  obstacles.push({
    x: canvas.width,
    y: SOL - hauteur,
    largeur: 25,
    hauteur: hauteur
  });

}

// ===== PIÈCES =====

function creerPiece() {

  const hauteur = 150 + Math.random() * 70;

  pieces.push({
    x: canvas.width,
    y: hauteur,
    largeur: 25,
    hauteur: 25
  });

}

// ===== COLLISIONS =====

function collision(a, b) {

  return a.x < b.x + b.largeur &&
         a.x + a.largeur > b.x &&
         a.y < b.y + b.hauteur &&
         a.y + a.hauteur > b.y;

}

// ===== LOGIQUE DU JEU =====

function mettreAJour() {

  // Gravité
  joueur.vitesseY += GRAVITE;
  joueur.y += joueur.vitesseY;

  // Vérifier si le joueur touche le sol
  if (joueur.y >= SOL - joueur.hauteur) {

    joueur.y = SOL - joueur.hauteur;
    joueur.vitesseY = 0;
    joueur.auSol = true;

    doublesaut = 0;
  }

  // Création des obstacles
  compteur++;

  if (compteur >= prochainObstacle) {

    creerObstacle();

    compteur = 0;
    prochainObstacle = 60 + Math.random() * 60;
  }

  // Création des pièces
  compteurPieces++;

  if (compteurPieces >= prochainPiece) {

    creerPiece();

    compteurPieces = 0;
    prochainPiece = 100 + Math.random() * 100;
  }

  // Déplacement et récupération des pièces
  for (const p of pieces) {

    p.x -= VITESSE;

    if (collision(joueur, p)) {

      score += 500;
      p.x = -100;
    }
  }

  pieces = pieces.filter(p => p.x + p.largeur > 0);

  // Déplacement des obstacles et collisions
  for (const o of obstacles) {

    o.x -= VITESSE;

    if (collision(joueur, o)) {
      enJeu = false;
    }
  }

  obstacles = obstacles.filter(o => o.x + o.largeur > 0);

  // Mise à jour du score
  document.getElementById("score").textContent =
    Math.floor(score / 10);

}

// ===== DESSIN =====

function dessiner() {

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Dessiner le sol
  ctx.fillStyle = COULEUR_SOL;

  ctx.fillRect(
    0,
    SOL,
    canvas.width,
    canvas.height - SOL
  );

  // Dessiner le joueur
  if (JOUEUR.complete && JOUEUR.naturalWidth > 0) {

    ctx.drawImage(
      JOUEUR,
      joueur.x,
      joueur.y,
      joueur.largeur,
      joueur.hauteur
    );

  }

  // Dessiner les pièces
  for (const p of pieces) {

    ctx.beginPath();

    ctx.arc(
      p.x + 12,
      p.y + 12,
      12,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "gold";
    ctx.fill();

    ctx.lineWidth = 3;
    ctx.strokeStyle = "#cc9900";
    ctx.stroke();

    ctx.fillStyle = "#996600";
    ctx.font = "bold 16px Arial";
    ctx.textAlign = "center";

    ctx.fillText("$", p.x + 12, p.y + 19);
  }

  // Dessiner les obstacles
  for (const o of obstacles) {

    if (OBSATCLE.complete && OBSATCLE.naturalWidth > 0) {

      ctx.drawImage(
        OBSATCLE,
        o.x,
        o.y,
        o.largeur,
        o.hauteur
      );

    }
  }

  // Écran de fin
  if (!enJeu) {

    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";

    ctx.fillRect(
      0,
      0,
      canvas.width,
      canvas.height
    );

    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.font = "40px Arial";

    ctx.fillText(
      "Dommage !",
      canvas.width / 2,
      110
    );

    ctx.font = "28px Arial";

    ctx.fillText(
      "Score final : " + Math.floor(score / 10),
      canvas.width / 2,
      160
    );

    ctx.font = "20px Arial";

    ctx.fillText(
      "Appuie sur ESPACE pour rejouer",
      canvas.width / 2,
      205
    );

  }

}

// ===== RECOMMENCER =====

function recommencer() {

  obstacles = [];
  pieces = [];

  score = 0;

  compteur = 0;
  compteurPieces = 0;

  prochainPiece = 100;
  prochainObstacle = 90;

  joueur.y = SOL - joueur.hauteur;
  joueur.vitesseY = 0;
  joueur.auSol = true;

  doublesaut = 0;

  document.getElementById("score").textContent = 0;

  enJeu = true;

}

// ===== BOUCLE PRINCIPALE =====

function boucle() {

  if (enJeu) {
    mettreAJour();
  }

  dessiner();

  requestAnimationFrame(boucle);

}

boucle();
