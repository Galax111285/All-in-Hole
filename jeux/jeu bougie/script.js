
const canvas = document.getElementById("jeu");
const ctx = canvas.getContext("2d");

let flamme1 = 100;
let flamme2 = 100;

let commence = false;
let termine = false;
let compte = 3;

// Réinitialiser le jeu
function recommencer() {
  flamme1 = 100;
  flamme2 = 100;
  commence = false;
  termine = false;
  compte = 3;

  document.getElementById("vie1").textContent = "Flamme : 100%";
  document.getElementById("vie2").textContent = "Flamme : 100%";
  document.getElementById("message").textContent = "Préparez-vous !";

  dessiner();
  lancerCompteARebours();
}

// Compte à rebours 3, 2, 1, GO !
function lancerCompteARebours() {
  document.getElementById("message").textContent = "3";

  const intervalle = setInterval(function() {
    compte--;

    if (compte > 0) {
      document.getElementById("message").textContent = compte;
    } else if (compte === 0) {
      document.getElementById("message").textContent = "GO !";
      commence = true;
    } else {
      clearInterval(intervalle);
      document.getElementById("message").textContent =
        "SOUFFLEZ !";
    }
  }, 1000);
}

// Détecter les touches
document.addEventListener("keydown", function(e) {
  if (e.repeat || termine || !commence) return;

  const touche = e.key.toLowerCase();

  if (touche === "a") {
    flamme2 -= 4;
  } else if (touche === "l") {
    flamme1 -= 4;
  } else {
    return;
  }

  flamme1 = Math.max(0, flamme1);
  flamme2 = Math.max(0, flamme2);

  document.getElementById("vie1").textContent =
    "Flamme : " + flamme1 + "%";

  document.getElementById("vie2").textContent =
    "Flamme : " + flamme2 + "%";

  if (flamme1 <= 0) {
    termine = true;
    document.getElementById("message").textContent =
      "🏆 JOUEUR 2 A GAGNÉ !";
  }

  if (flamme2 <= 0) {
    termine = true;
    document.getElementById("message").textContent =
      "🏆 JOUEUR 1 A GAGNÉ !";
  }

  dessiner();
});

// Dessiner une bougie
function dessinerBougie(x, couleur, flamme, decalage) {
  ctx.fillStyle = couleur;
  ctx.fillRect(x, 170, 80, 140);

  ctx.fillStyle = "#fff1bd";
  ctx.beginPath();
  ctx.ellipse(x + 40, 170, 40, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = couleur;
  ctx.beginPath();
  ctx.arc(x + 20, 185, 8, 0, Math.PI);
  ctx.fill();

  if (flamme > 0) {
    ctx.strokeStyle = "#333333";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 40, 165);
    ctx.lineTo(x + 40, 145);
    ctx.stroke();

    const hauteur = 25 + flamme * 0.25 +
      Math.sin(Date.now() / 100 + decalage) * 4;

    ctx.fillStyle = flamme > 40 ? "#ff9d22" : "#ffcc33";

    ctx.beginPath();
    ctx.moveTo(x + 40, 145);
    ctx.bezierCurveTo(
      x + 5, 145 - hauteur * 0.5,
      x + 30, 145 - hauteur,
      x + 40, 145 - hauteur
    );
    ctx.bezierCurveTo(
      x + 65, 145 - hauteur,
      x + 75, 145 - hauteur * 0.4,
      x + 40, 145
    );
    ctx.fill();

    ctx.fillStyle = "#fff5a6";
    ctx.beginPath();
    ctx.ellipse(x + 40, 140 - hauteur * 0.35,
      7, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Dessiner le jeu
function dessiner() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#d6e8f5";
  ctx.fillRect(0, 310, 800, 90);

  ctx.fillStyle = "#87552f";
  ctx.fillRect(70, 310, 660, 18);

  dessinerBougie(170, "#3478db", flamme1, 0);
  dessinerBougie(550, "#d94355", flamme2, 2);

  ctx.fillStyle = "#26354a";
  ctx.font = "bold 22px Arial";
  ctx.textAlign = "center";

  ctx.fillText("JOUEUR 1", 210, 370);
  ctx.fillText("JOUEUR 2", 590, 370);

  ctx.font = "18px Arial";
  ctx.fillText("A", 210, 395);
  ctx.fillText("L", 590, 395);
}

// Animation
function animation() {
  dessiner();
  requestAnimationFrame(animation);
}

// Bouton recommencer
document.getElementById("rejouer").addEventListener(
  "click",
  recommencer
);

// Lancement
recommencer();
animation();
