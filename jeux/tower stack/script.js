
const canvas = document.getElementById("jeu");
const ctx = canvas.getContext("2d");

// Réglages
const LARGEUR_BLOC = 120;
const HAUTEUR_BLOC = 25;
const SOL = 470;

let blocs = [];
let score = 0;
let vitesse = 3;
let enJeu = true;

// Recommencer le jeu
function recommencer() {
  blocs = [];
  score = 0;
  vitesse = 3;
  enJeu = true;

  document.getElementById("score").textContent = 0;

  // Bloc bleu de départ
  blocs.push({
    x: 340,
    y: SOL - HAUTEUR_BLOC,
    largeur: LARGEUR_BLOC,
    hauteur: HAUTEUR_BLOC,
    couleur: "#3478db"
  });

  // Premier bloc mobile
  creerBloc();
}

// Créer un nouveau bloc
function creerBloc() {
  const precedent = blocs[blocs.length - 1];

  blocs.push({
    x: 0,
    y: precedent.y - HAUTEUR_BLOC,
    largeur: precedent.largeur,
    hauteur: precedent.hauteur,
    couleur: `hsl(${Math.random() * 360}, 70%, 55%)`,
    direction: 1
  });
}

// Déposer le bloc
function deposerBloc() {

  if (!enJeu) {
    recommencer();
    return;
  }

  const bloc = blocs[blocs.length - 1];
  const precedent = blocs[blocs.length - 2];

  // Calcul du chevauchement
  const gauche = Math.max(bloc.x, precedent.x);
  const droite = Math.min(
    bloc.x + bloc.largeur,
    precedent.x + precedent.largeur
  );

  const nouvelleLargeur = droite - gauche;

  // Si le bloc rate complètement
  if (nouvelleLargeur <= 0) {
    enJeu = false;
    return;
  }

  // Couper la partie qui dépasse
  bloc.x = gauche;
  bloc.largeur = nouvelleLargeur;

  // Ajouter des points
  score += 10;
  document.getElementById("score").textContent = score;

  // Augmenter progressivement la vitesse
  vitesse = Math.min(vitesse + 0.2, 8);

  // Créer le prochain bloc
  creerBloc();
}

// Bouton pour déposer
document.getElementById("deposer").addEventListener("click", deposerBloc);

// Touche ESPACE
document.addEventListener("keydown", function(e) {
  if (e.code === "Space") {
    e.preventDefault();

    if (!e.repeat) {
      deposerBloc();
    }
  }
});

// Déplacer le bloc du haut
function mettreAJour() {
  if (!enJeu) return;

  const bloc = blocs[blocs.length - 1];

  bloc.x += vitesse * bloc.direction;

  // Rebond à droite
  if (bloc.x + bloc.largeur >= canvas.width) {
    bloc.x = canvas.width - bloc.largeur;
    bloc.direction = -1;
  }

  // Rebond à gauche
  if (bloc.x <= 0) {
    bloc.x = 0;
    bloc.direction = 1;
  }
}

// Dessiner le jeu
function dessiner() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Dessiner les blocs
  for (const bloc of blocs) {
    ctx.fillStyle = bloc.couleur;
    ctx.fillRect(
      bloc.x,
      bloc.y,
      bloc.largeur,
      bloc.hauteur
    );

    ctx.strokeStyle = "#26354a";
    ctx.lineWidth = 2;
    ctx.strokeRect(
      bloc.x,
      bloc.y,
      bloc.largeur,
      bloc.hauteur
    );
  }

  // Écran de défaite
  if (!enJeu) {
    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.font = "40px Arial";
    ctx.fillText("PARTIE TERMINÉE !", 400, 210);

    ctx.font = "25px Arial";
    ctx.fillText("Score : " + score, 400, 260);

    ctx.font = "20px Arial";
    ctx.fillText(
      "Appuie sur ESPACE pour recommencer",
      400,
      310
    );
  }
}

// Boucle optimisée
let derniereImage = 0;

function boucle(tempsActuel) {

  // Environ 60 images par seconde
  if (tempsActuel - derniereImage >= 16) {
    mettreAJour();
    dessiner();

    derniereImage = tempsActuel;
  }

  requestAnimationFrame(boucle);
}

// Lancement du jeu
recommencer();
requestAnimationFrame(boucle);
