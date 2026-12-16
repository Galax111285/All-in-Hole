const questions = [
  // FOOTBALL
  {
    category: "FOOTBALL",
    level: 2,
    q: "Quelle est la couleur traditionnelle du maillot domicile des Pays-Bas ?",
    a: ["Orange", "Rouge", "Bleu", "Jaune"],
    correct: 0
  },
  {
    category: "FOOTBALL",
    level: 3,
    q: "Quel club allemand est surnommé Die Schwarzgelben ?",
    a: ["Bayern Munich", "Borussia Dortmund", "RB Leipzig", "Bayer Leverkusen"],
    correct: 1
  },
  {
    category: "FOOTBALL",
    level: 3,
    q: "Dans quel stade joue le Real Madrid à domicile ?",
    a: ["Camp Nou", "Metropolitano", "Santiago Bernabéu", "Mestalla"],
    correct: 2
  },
  {
    category: "FOOTBALL",
    level: 4,
    q: "Quel pays a remporté la Coupe du monde 2010 ?",
    a: ["Allemagne", "Espagne", "Pays-Bas", "Brésil"],
    correct: 1
  },
  {
    category: "FOOTBALL",
    level: 4,
    q: "Quel joueur a remporté le Ballon d'Or 2006 ?",
    a: ["Fabio Cannavaro", "Ronaldinho", "Zinedine Zidane", "Thierry Henry"],
    correct: 0
  },
  {
    category: "FOOTBALL",
    level: 5,
    q: "Quel club a remporté la Ligue des champions 1996 ?",
    a: ["AC Milan", "Ajax Amsterdam", "Juventus", "Manchester United"],
    correct: 2
  },
  {
    category: "FOOTBALL",
    level: 4,
    q: "Quel joueur est surnommé El Fenómeno ?",
    a: ["Cristiano Ronaldo", "Ronaldo Nazário", "Ronaldinho", "Romário"],
    correct: 1
  },

  // BASKET
  {
    category: "BASKET",
    level: 2,
    q: "Combien de joueurs d'une équipe sont sur le terrain en NBA ?",
    a: ["4", "5", "6", "7"],
    correct: 1
  },
  {
    category: "BASKET",
    level: 3,
    q: "Quelle franchise NBA est associée à Michael Jordan ?",
    a: ["Chicago Bulls", "Boston Celtics", "LA Lakers", "Miami Heat"],
    correct: 0
  },
  {
    category: "BASKET",
    level: 3,
    q: "Quel joueur est surnommé King James ?",
    a: ["Stephen Curry", "Kobe Bryant", "LeBron James", "Kevin Durant"],
    correct: 2
  },
  {
    category: "BASKET",
    level: 4,
    q: "Quel pays a remporté les Jeux olympiques de basket masculin en 2024 ?",
    a: ["France", "Serbie", "États-Unis", "Canada"],
    correct: 2
  },
  {
    category: "BASKET",
    level: 5,
    q: "Quel joueur NBA est surnommé The Greek Freak ?",
    a: ["Nikola Jokić", "Giannis Antetokounmpo", "Luka Dončić", "Joel Embiid"],
    correct: 1
  },

  // TENNIS
  {
    category: "TENNIS",
    level: 2,
    q: "Sur quelle surface se joue Roland-Garros ?",
    a: ["Gazon", "Terre battue", "Dur", "Moquette"],
    correct: 1
  },
  {
    category: "TENNIS",
    level: 3,
    q: "Quel joueur est surnommé Nole ?",
    a: ["Rafael Nadal", "Roger Federer", "Novak Djokovic", "Andy Murray"],
    correct: 2
  },
  {
    category: "TENNIS",
    level: 3,
    q: "Quel tournoi du Grand Chelem se joue sur gazon ?",
    a: ["US Open", "Roland-Garros", "Wimbledon", "Open d'Australie"],
    correct: 2
  },
  {
    category: "TENNIS",
    level: 4,
    q: "Quel joueur espagnol a remporté 14 fois Roland-Garros en simple ?",
    a: ["Carlos Alcaraz", "Rafael Nadal", "David Ferrer", "Juan Carlos Ferrero"],
    correct: 1
  },
  {
    category: "TENNIS",
    level: 5,
    q: "Quel pays représente Jannik Sinner ?",
    a: ["Espagne", "Italie", "Autriche", "Croatie"],
    correct: 1
  },

  // MUSIQUE
  {
    category: "MUSIQUE",
    level: 2,
    q: "Quel groupe a sorti l'album The Dark Side of the Moon ?",
    a: ["Queen", "Pink Floyd", "The Beatles", "The Rolling Stones"],
    correct: 1
  },
  {
    category: "MUSIQUE",
    level: 3,
    q: "Quel artiste est surnommé le King of Pop ?",
    a: ["Prince", "Elvis Presley", "Michael Jackson", "Stevie Wonder"],
    correct: 2
  },
  {
    category: "MUSIQUE",
    level: 3,
    q: "Quel groupe a chanté Bohemian Rhapsody ?",
    a: ["Queen", "ABBA", "Nirvana", "Oasis"],
    correct: 0
  },
  {
    category: "MUSIQUE",
    level: 4,
    q: "Quel compositeur a écrit Les Quatre Saisons ?",
    a: ["Mozart", "Vivaldi", "Beethoven", "Bach"],
    correct: 1
  },
  {
    category: "MUSIQUE",
    level: 4,
    q: "Quel artiste a sorti l'album Thriller en 1982 ?",
    a: ["Prince", "David Bowie", "Michael Jackson", "George Michael"],
    correct: 2
  },
  {
    category: "MUSIQUE",
    level: 5,
    q: "Quel compositeur a écrit Le Sacre du printemps ?",
    a: ["Igor Stravinsky", "Claude Debussy", "Maurice Ravel", "Frédéric Chopin"],
    correct: 0
  },

  // CINÉMA
  {
    category: "CINÉMA",
    level: 2,
    q: "Qui a réalisé Titanic ?",
    a: ["Steven Spielberg", "James Cameron", "Christopher Nolan", "Ridley Scott"],
    correct: 1
  },
  {
    category: "CINÉMA",
    level: 3,
    q: "Dans quelle saga trouve-t-on le personnage de Dark Vador ?",
    a: ["Star Trek", "Star Wars", "Dune", "Matrix"],
    correct: 1
  },
  {
    category: "CINÉMA",
    level: 3,
    q: "Quel acteur joue Jack dans Titanic ?",
    a: ["Brad Pitt", "Tom Cruise", "Leonardo DiCaprio", "Matt Damon"],
    correct: 2
  },
  {
    category: "CINÉMA",
    level: 4,
    q: "Quel film a remporté l'Oscar du meilleur film en 2020 ?",
    a: ["1917", "Joker", "Parasite", "Once Upon a Time in Hollywood"],
    correct: 2
  },
  {
    category: "CINÉMA",
    level: 4,
    q: "Qui a réalisé Pulp Fiction ?",
    a: ["Martin Scorsese", "Quentin Tarantino", "David Fincher", "Guy Ritchie"],
    correct: 1
  },
  {
    category: "CINÉMA",
    level: 5,
    q: "Quel réalisateur a signé le film 2001 : L'Odyssée de l'espace ?",
    a: ["Stanley Kubrick", "Alfred Hitchcock", "Orson Welles", "Francis Ford Coppola"],
    correct: 0
  },

  // ART
  {
    category: "ART",
    level: 2,
    q: "Qui a peint La Joconde ?",
    a: ["Michel-Ange", "Léonard de Vinci", "Raphaël", "Botticelli"],
    correct: 1
  },
  {
    category: "ART",
    level: 3,
    q: "Dans quel musée se trouve La Joconde ?",
    a: ["Musée d'Orsay", "Le Louvre", "Le Prado", "Le British Museum"],
    correct: 1
  },
  {
    category: "ART",
    level: 3,
    q: "Qui a peint La Nuit étoilée ?",
    a: ["Claude Monet", "Vincent van Gogh", "Paul Cézanne", "Salvador Dalí"],
    correct: 1
  },
  {
    category: "ART",
    level: 4,
    q: "Quel artiste a peint Guernica ?",
    a: ["Pablo Picasso", "Joan Miró", "Francis Bacon", "Henri Matisse"],
    correct: 0
  },
  {
    category: "ART",
    level: 4,
    q: "Qui a sculpté Le Penseur ?",
    a: ["Auguste Rodin", "Donatello", "Bernini", "Canova"],
    correct: 0
  },
  {
    category: "ART",
    level: 5,
    q: "Quel peintre est associé au tableau La Persistance de la mémoire ?",
    a: ["René Magritte", "Salvador Dalí", "Max Ernst", "Joan Miró"],
    correct: 1
  },

  // CULTURE GÉNÉRALE
  {
    category: "CULTURE GÉNÉRALE",
    level: 1,
    q: "Quelle est la capitale du Canada ?",
    a: ["Toronto", "Montréal", "Ottawa", "Vancouver"],
    correct: 2
  },
  {
    category: "CULTURE GÉNÉRALE",
    level: 2,
    q: "Combien de côtés possède un dodécagone ?",
    a: ["10", "11", "12", "14"],
    correct: 2
  },
  {
    category: "CULTURE GÉNÉRALE",
    level: 3,
    q: "Quel est le plus grand océan du monde ?",
    a: ["Atlantique", "Indien", "Arctique", "Pacifique"],
    correct: 3
  },
  {
    category: "CULTURE GÉNÉRALE",
    level: 4,
    q: "Quel élément chimique a pour symbole Au ?",
    a: ["Argent", "Or", "Aluminium", "Cuivre"],
    correct: 1
  },
  {
    category: "CULTURE GÉNÉRALE",
    level: 5,
    q: "En quelle année Constantinople est-elle tombée aux mains des Ottomans ?",
    a: ["1204", "1453", "1492", "1517"],
    correct: 1
  }
];

// Récupération des éléments HTML
const menu = document.getElementById("menu");
const game = document.getElementById("game");
const end = document.getElementById("end");

const timerDisplay = document.getElementById("timer");
const scoreDisplay = document.getElementById("score");
const roundDisplay = document.getElementById("round");
const categoryDisplay = document.getElementById("category");
const questionDisplay = document.getElementById("question");
const answersDisplay = document.getElementById("answers");
const feedbackDisplay = document.getElementById("feedback");
const finalScoreDisplay = document.getElementById("finalScore");

let score = 0;
let round = 0;
let remainingTime = 10;
let deadline = 0;
let timerInterval = null;
let transitionTimeout = null;
let usedQuestions = new Set();
let acceptingAnswer = false;
let gameOver = false;

// Démarrer ou recommencer une partie
function startGame() {
  clearInterval(timerInterval);
  clearTimeout(transitionTimeout);

  score = 0;
  round = 0;
  remainingTime = 10;
  deadline = Date.now() + 10000;
  usedQuestions = new Set();
  acceptingAnswer = false;
  gameOver = false;

  scoreDisplay.textContent = "0";
  roundDisplay.textContent = "1";
  timerDisplay.textContent = "10";
  feedbackDisplay.textContent = "";

  menu.classList.add("hidden");
  end.classList.add("hidden");
  game.classList.remove("hidden");

  showNextQuestion();
  startTimer();
}

// Choisir une question sans répétition avant d'avoir tout utilisé
function getNextQuestion() {
  let available = questions.filter(q => !usedQuestions.has(q));

  if (available.length === 0) {
    usedQuestions.clear();
    available = [...questions];
  }

  const maxLevel = Math.min(5, 1 + Math.floor(round / 5));

  let pool = available.filter(q => q.level <= maxLevel);

  if (pool.length === 0) {
    pool = available;
  }

  const question = pool[Math.floor(Math.random() * pool.length)];
  usedQuestions.add(question);

  return question;
}

// Afficher une nouvelle question sans modifier le chrono
function showNextQuestion() {
  if (gameOver) return;

  if (Date.now() >= deadline) {
    endGame();
    return;
  }

  round++;
  roundDisplay.textContent = round;

  const currentQuestion = getNextQuestion();

  categoryDisplay.textContent = currentQuestion.category;
  questionDisplay.textContent = currentQuestion.q;
  feedbackDisplay.textContent = "";

  answersDisplay.innerHTML = "";
  acceptingAnswer = true;

  currentQuestion.a.forEach((answer, index) => {
    const button = document.createElement("button");

    button.className = "answer";
    button.textContent = answer;

    button.addEventListener("click", () => {
      checkAnswer(index, currentQuestion.correct, button);
    });

    answersDisplay.appendChild(button);
  });
}

// Vérifier la réponse
function checkAnswer(selected, correct, selectedButton) {
  if (!acceptingAnswer || gameOver) return;

  remainingTime = Math.max(0, (deadline - Date.now()) / 1000);

  if (remainingTime <= 0) {
    endGame();
    return;
  }

  acceptingAnswer = false;

  const buttons = answersDisplay.querySelectorAll(".answer");

  buttons.forEach(button => {
    button.disabled = true;
  });

  if (selected === correct) {
    score++;
    scoreDisplay.textContent = score;

    selectedButton.classList.add("correct");
    feedbackDisplay.textContent = "BIEN JOUÉ ! +1 POINT";
    feedbackDisplay.style.color = "#37db91";

    // Bonne réponse : retour à 10 secondes
    remainingTime = 10;
    deadline = Date.now() + 10000;
    timerDisplay.textContent = "10";

  } else {
    selectedButton.classList.add("wrong");
    buttons[correct].classList.add("correct");

    feedbackDisplay.textContent = "RATÉ ! QUESTION SUIVANTE...";
    feedbackDisplay.style.color = "#ff5555";

    // Mauvaise réponse : le temps restant est conservé.
  }

  clearTimeout(transitionTimeout);

  transitionTimeout = setTimeout(() => {
    if (!gameOver) {
      if (Date.now() < deadline) {
        showNextQuestion();
      } else {
        endGame();
      }
    }
  }, 350);
}

// Chronomètre
function startTimer() {
  clearInterval(timerInterval);

  timerInterval = setInterval(() => {
    if (gameOver) return;

    remainingTime = Math.max(0, (deadline - Date.now()) / 1000);
    timerDisplay.textContent = Math.ceil(remainingTime);

    if (remainingTime <= 0) {
      endGame();
    }
  }, 50);
}

// Fin de partie
function endGame() {
  if (gameOver) return;

  gameOver = true;
  acceptingAnswer = false;

  clearInterval(timerInterval);
  clearTimeout(transitionTimeout);

  timerDisplay.textContent = "0";

  game.classList.add("hidden");
  end.classList.remove("hidden");

  finalScoreDisplay.textContent = score;
}

// Boutons
document.getElementById("startBtn").addEventListener("click", startGame);
document.getElementById("restartBtn").addEventListener("click", startGame);

// Affichage initial du chrono
timerDisplay.textContent = "10";
