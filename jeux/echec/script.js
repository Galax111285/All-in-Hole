
const plateau = document.getElementById("plateau");
const message = document.getElementById("message");
const boutonRecommencer = document.getElementById("recommencer");

// Symboles des pièces
const symboles = {
  K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙",
  k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟"
};

// Position de départ
function nouvellePartie() {
  return {
    board: [
      "rnbqkbnr".split(""),
      "pppppppp".split(""),
      "........".split(""),
      "........".split(""),
      "........".split(""),
      "........".split(""),
      "PPPPPPPP".split(""),
      "RNBQKBNR".split("")
    ],
    turn: "w",
    castle: "KQkq",
    ep: null,
    half: 0
  };
}

let jeu = nouvellePartie();
let selection = null;
let coupsPossibles = [];
let botEnCours = false;
let partieTerminee = false;

// Historique des positions
let historiquePositions = [];

// Détermine la couleur d'une pièce
function couleur(piece) {
  if (!piece || piece === ".") return null;
  return piece === piece.toUpperCase() ? "w" : "b";
}

function dansPlateau(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

// Copie une position
function copier(position) {
  return {
    board: position.board.map(ligne => [...ligne]),
    turn: position.turn,
    castle: position.castle,
    ep: position.ep ? [...position.ep] : null,
    half: position.half
  };
}

// Crée une signature de position
function clePosition(position) {
  const plateauTexte = position.board
    .map(ligne => ligne.join(""))
    .join("/");

  const roque = position.castle || "-";
  const enPassant = position.ep
    ? position.ep.join(",")
    : "-";

  return plateauTexte + " " + position.turn + " " + roque + " " + enPassant;
}

// Enregistre la position actuelle
function enregistrerPosition() {
  historiquePositions.push(clePosition(jeu));
}

// Trouve le roi
function trouverRoi(position, camp) {
  const roi = camp === "w" ? "K" : "k";

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (position.board[r][c] === roi) return [r, c];
    }
  }

  return null;
}

// Vérifie si une case est attaquée
function attaquee(position, r, c, camp) {
  const b = position.board;

  // Pions
  const direction = camp === "w" ? 1 : -1;
  const lignePion = r + direction;
  const pion = camp === "w" ? "P" : "p";

  for (const dc of [-1, 1]) {
    const cc = c + dc;

    if (
      dansPlateau(lignePion, cc) &&
      b[lignePion][cc] === pion
    ) return true;
  }

  // Cavaliers
  const sauts = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1]
  ];

  const cavalier = camp === "w" ? "N" : "n";

  for (const [dr, dc] of sauts) {
    const rr = r + dr;
    const cc = c + dc;

    if (dansPlateau(rr, cc) && b[rr][cc] === cavalier) {
      return true;
    }
  }

  // Roi
  const roi = camp === "w" ? "K" : "k";

  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;

      const rr = r + dr;
      const cc = c + dc;

      if (dansPlateau(rr, cc) && b[rr][cc] === roi) {
        return true;
      }
    }
  }

  // Tours, fous et dames
  const directions = [
    [-1, 0], [1, 0], [0, -1], [0, 1],
    [-1, -1], [-1, 1], [1, -1], [1, 1]
  ];

  for (const [dr, dc] of directions) {
    let rr = r + dr;
    let cc = c + dc;
    let distance = 1;

    while (dansPlateau(rr, cc)) {
      const piece = b[rr][cc];

      if (piece !== ".") {
        if (couleur(piece) === camp) {
          const type = piece.toLowerCase();

          if (
            type === "q" ||
            (type === "r" && (dr === 0 || dc === 0)) ||
            (type === "b" && dr !== 0 && dc !== 0)
          ) return true;

          if (distance === 1 && type === "k") return true;
        }

        break;
      }

      rr += dr;
      cc += dc;
      distance++;
    }
  }

  return false;
}

// Vérifie si un roi est en échec
function enEchec(position, camp) {
  const roi = trouverRoi(position, camp);

  if (!roi) return false;

  return attaquee(
    position,
    roi[0],
    roi[1],
    camp === "w" ? "b" : "w"
  );
}

// Génère les déplacements possibles
function coupsBruts(position) {
  const b = position.board;
  const camp = position.turn;
  const coups = [];

  function ajouter(r, c, rr, cc, options = {}) {
    if (!dansPlateau(rr, cc)) return;

    const cible = b[rr][cc];

    if (cible !== "." && couleur(cible) === camp) return;

    coups.push({
      fromR: r,
      fromC: c,
      toR: rr,
      toC: cc,
      ...options
    });
  }

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = b[r][c];

      if (piece === "." || couleur(piece) !== camp) continue;

      const type = piece.toLowerCase();

      // Pions
      if (type === "p") {
        const dir = camp === "w" ? -1 : 1;
        const depart = camp === "w" ? 6 : 1;
        const promotion = camp === "w" ? 0 : 7;

        if (dansPlateau(r + dir, c) && b[r + dir][c] === ".") {
          ajouter(r, c, r + dir, c, {
            promotion: r + dir === promotion
          });

          if (r === depart && b[r + 2 * dir][c] === ".") {
            ajouter(r, c, r + 2 * dir, c);
          }
        }

        for (const dc of [-1, 1]) {
          const rr = r + dir;
          const cc = c + dc;

          if (!dansPlateau(rr, cc)) continue;

          if (b[rr][cc] !== "." && couleur(b[rr][cc]) !== camp) {
            ajouter(r, c, rr, cc, {
              promotion: rr === promotion
            });
          }

          if (position.ep && position.ep[0] === rr && position.ep[1] === cc) {
            ajouter(r, c, rr, cc, { ep: true });
          }
        }
      }

      // Cavaliers
      else if (type === "n") {
        const sauts = [
          [-2, -1], [-2, 1], [-1, -2], [-1, 2],
          [1, -2], [1, 2], [2, -1], [2, 1]
        ];

        for (const [dr, dc] of sauts) {
          ajouter(r, c, r + dr, c + dc);
        }
      }

      // Roi
      else if (type === "k") {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr !== 0 || dc !== 0) {
              ajouter(r, c, r + dr, c + dc);
            }
          }
        }

        // Roque
        if (!enEchec(position, camp)) {
          const ligne = camp === "w" ? 7 : 0;
          const grandRoque = camp === "w" ? "Q" : "q";
          const petitRoque = camp === "w" ? "K" : "k";

          if (
            position.castle.includes(petitRoque) &&
            b[ligne][5] === "." &&
            b[ligne][6] === "." &&
            b[ligne][7] === (camp === "w" ? "R" : "r") &&
            !attaquee(position, ligne, 5, camp === "w" ? "b" : "w") &&
            !attaquee(position, ligne, 6, camp === "w" ? "b" : "w")
          ) {
            ajouter(r, c, ligne, 6, { castle: "petit" });
          }

          if (
            position.castle.includes(grandRoque) &&
            b[ligne][1] === "." &&
            b[ligne][2] === "." &&
            b[ligne][3] === "." &&
            b[ligne][0] === (camp === "w" ? "R" : "r") &&
            !attaquee(position, ligne, 2, camp === "w" ? "b" : "w") &&
            !attaquee(position, ligne, 3, camp === "w" ? "b" : "w")
          ) {
            ajouter(r, c, ligne, 2, { castle: "grand" });
          }
        }
      }

      // Tours, fous et dames
      else {
        const directions = [];

        if (type === "r" || type === "q") {
          directions.push(
            [-1, 0], [1, 0], [0, -1], [0, 1]
          );
        }

        if (type === "b" || type === "q") {
          directions.push(
            [-1, -1], [-1, 1], [1, -1], [1, 1]
          );
        }

        for (const [dr, dc] of directions) {
          let rr = r + dr;
          let cc = c + dc;

          while (dansPlateau(rr, cc)) {
            if (b[rr][cc] === ".") {
              ajouter(r, c, rr, cc);
            } else {
              if (couleur(b[rr][cc]) !== camp) {
                ajouter(r, c, rr, cc);
              }

              break;
            }

            rr += dr;
            cc += dc;
          }
        }
      }
    }
  }

  return coups;
}

// Effectue un déplacement
function jouerCoup(position, coup) {
  const p = copier(position);
  const b = p.board;

  const piece = b[coup.fromR][coup.fromC];
  const cible = b[coup.toR][coup.toC];

  b[coup.fromR][coup.fromC] = ".";
  b[coup.toR][coup.toC] = piece;

  // Prise en passant
  if (coup.ep) {
    b[coup.toR + (position.turn === "w" ? 1 : -1)][coup.toC] = ".";
  }

  // Promotion automatique en dame
  if (coup.promotion) {
    b[coup.toR][coup.toC] = position.turn === "w" ? "Q" : "q";
  }

  // Roque
  if (coup.castle) {
    const ligne = coup.fromR;

    if (coup.castle === "petit") {
      b[ligne][5] = b[ligne][7];
      b[ligne][7] = ".";
    } else {
      b[ligne][3] = b[ligne][0];
      b[ligne][0] = ".";
    }
  }

  // Mise à jour des droits de roque
  if (piece === "K") p.castle = p.castle.replace(/[KQ]/g, "");
  if (piece === "k") p.castle = p.castle.replace(/[kq]/g, "");

  if (coup.fromR === 7 && coup.fromC === 0) p.castle = p.castle.replace("Q", "");
  if (coup.fromR === 7 && coup.fromC === 7) p.castle = p.castle.replace("K", "");
  if (coup.fromR === 0 && coup.fromC === 0) p.castle = p.castle.replace("q", "");
  if (coup.fromR === 0 && coup.fromC === 7) p.castle = p.castle.replace("k", "");

  if (coup.toR === 7 && coup.toC === 0) p.castle = p.castle.replace("Q", "");
  if (coup.toR === 7 && coup.toC === 7) p.castle = p.castle.replace("K", "");
  if (coup.toR === 0 && coup.toC === 0) p.castle = p.castle.replace("q", "");
  if (coup.toR === 0 && coup.toC === 7) p.castle = p.castle.replace("k", "");

  // Prise en passant possible au prochain coup
  p.ep = null;

  if (piece.toLowerCase() === "p" && Math.abs(coup.toR - coup.fromR) === 2) {
    p.ep = [(coup.toR + coup.fromR) / 2, coup.fromC];
  }

  // Compteur des 50 coups
  p.half = piece.toLowerCase() === "p" || cible !== "."
    ? 0
    : p.half + 1;

  p.turn = position.turn === "w" ? "b" : "w";

  return p;
}

// Ne conserve que les coups légaux
function coupsLegaux(position) {
  const camp = position.turn;

  return coupsBruts(position).filter(coup => {
    const suivant = jouerCoup(position, coup);
    return !enEchec(suivant, camp);
  });
}

// Évaluation de la position pour le bot
const valeurs = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000
};

function evaluer(position) {
  let score = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = position.board[r][c];

      if (piece === ".") continue;

      const camp = couleur(piece);
      const type = piece.toLowerCase();

      let valeur = valeurs[type];

      // Bonus pour les pièces proches du centre
      const centre = 3.5 - (
        Math.abs(3.5 - r) + Math.abs(3.5 - c)
      ) / 2;

      valeur += centre * 5;

      // Bonus pour les pions avancés
      if (type === "p") {
        valeur += (camp === "w" ? 6 - r : r - 1) * 8;
      }

      score += camp === "w" ? valeur : -valeur;
    }
  }

  return score;
}

// Recherche minimax avec alpha-bêta
function minimax(position, profondeur, alpha, beta) {
  const coups = coupsLegaux(position);

  if (coups.length === 0) {
    if (enEchec(position, position.turn)) {
      return position.turn === "w" ? -100000 : 100000;
    }

    return 0;
  }

  if (profondeur === 0) {
    return evaluer(position);
  }

  if (position.turn === "w") {
    let meilleur = -Infinity;

    for (const coup of coups) {
      const score = minimax(
        jouerCoup(position, coup),
        profondeur - 1,
        alpha,
        beta
      );

      meilleur = Math.max(meilleur, score);
      alpha = Math.max(alpha, meilleur);

      if (beta <= alpha) break;
    }

    return meilleur;
  } else {
    let meilleur = Infinity;

    for (const coup of coups) {
      const score = minimax(
        jouerCoup(position, coup),
        profondeur - 1,
        alpha,
        beta
      );

      meilleur = Math.min(meilleur, score);
      beta = Math.min(beta, meilleur);

      if (beta <= alpha) break;
    }

    return meilleur;
  }
}

// Choisit le meilleur coup du bot
function meilleurCoup(position) {
  const coups = coupsLegaux(position);
  let meilleur = null;
  let meilleurScore = Infinity;

  coups.sort(() => Math.random() - 0.5);

  for (const coup of coups) {
    const suivant = jouerCoup(position, coup);
    const score = minimax(suivant, 2, -Infinity, Infinity);

    if (score < meilleurScore) {
      meilleurScore = score;
      meilleur = coup;
    }
  }

  return meilleur;
}

// Affichage du plateau
function afficherPlateau() {
  plateau.innerHTML = "";

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const caseElement = document.createElement("div");
      const piece = jeu.board[r][c];

      caseElement.classList.add("case");
      caseElement.classList.add(
        (r + c) % 2 === 0 ? "claire" : "foncee"
      );

      // Couleur des pièces
      if (piece !== ".") {
        caseElement.textContent = symboles[piece];

        if (piece === piece.toUpperCase()) {
          caseElement.classList.add("piece-blanche");
        } else {
          caseElement.classList.add("piece-noire");
        }
      }

      // Case sélectionnée
      if (selection && selection[0] === r && selection[1] === c) {
        caseElement.classList.add("selection");
      }

      // Cases possibles
      if (coupsPossibles.some(coup => coup.toR === r && coup.toC === c)) {
        caseElement.classList.add("possible");
      }

      caseElement.addEventListener("click", () => cliquerCase(r, c));

      plateau.appendChild(caseElement);
    }
  }
}

// Clic sur une case
function cliquerCase(r, c) {
  if (botEnCours || partieTerminee || jeu.turn !== "w") return;

  const piece = jeu.board[r][c];

  if (selection) {
    const coup = coupsPossibles.find(
      coup => coup.toR === r && coup.toC === c
    );

    if (coup) {
      jeu = jouerCoup(jeu, coup);
      enregistrerPosition();

      selection = null;
      coupsPossibles = [];

      afficherPlateau();
      verifierFinPartie();

      if (!partieTerminee) {
        botEnCours = true;
        message.textContent = "Le bot réfléchit...";
        setTimeout(jouerBot, 300);
      }

      return;
    }
  }

  if (piece !== "." && couleur(piece) === "w") {
    selection = [r, c];

    coupsPossibles = coupsLegaux(jeu).filter(
      coup => coup.fromR === r && coup.fromC === c
    );

    afficherPlateau();
  } else {
    selection = null;
    coupsPossibles = [];
    afficherPlateau();
  }
}

// Tour du bot
function jouerBot() {
  if (partieTerminee) {
    botEnCours = false;
    return;
  }

  const coup = meilleurCoup(jeu);

  if (coup) {
    jeu = jouerCoup(jeu, coup);
    enregistrerPosition();
  }

  botEnCours = false;
  afficherPlateau();
  verifierFinPartie();
}

// Vérifie la fin de partie
function verifierFinPartie() {
  const coups = coupsLegaux(jeu);

  // Échec et mat ou pat
  if (coups.length === 0) {
    partieTerminee = true;

    if (enEchec(jeu, jeu.turn)) {
      message.textContent = jeu.turn === "w"
        ? "ÉCHEC ET MAT ! Le bot a gagné !"
        : "ÉCHEC ET MAT ! Tu as gagné !";
    } else {
      message.textContent = "PAT ! Match nul !";
    }

    return;
  }

  // Répétition trois fois
  const positionActuelle = clePosition(jeu);

  const repetitions = historiquePositions.filter(
    position => position === positionActuelle
  ).length;

  if (repetitions >= 3) {
    partieTerminee = true;
    message.textContent =
      "MATCH NUL ! La même position est apparue 3 fois !";
    return;
  }

  // Règle des 50 coups
  if (jeu.half >= 100) {
    partieTerminee = true;
    message.textContent = "MATCH NUL : règle des 50 coups !";
    return;
  }

  // Message d'échec ou de tour
  if (enEchec(jeu, jeu.turn)) {
    message.textContent = jeu.turn === "w"
      ? "Attention : tu es en échec !"
      : "Le bot est en échec !";
  } else {
    message.textContent = jeu.turn === "w"
      ? "À toi de jouer !"
      : "Le bot joue...";
  }
}

// Bouton recommencer
boutonRecommencer.addEventListener("click", () => {
  jeu = nouvellePartie();

  selection = null;
  coupsPossibles = [];
  botEnCours = false;
  partieTerminee = false;

  historiquePositions = [];
  enregistrerPosition();

  afficherPlateau();
  message.textContent = "À toi de jouer !";
});

// Lancement du jeu
enregistrerPosition();
afficherPlateau();
message.textContent = "À toi de jouer !";
