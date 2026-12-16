
const $ = (id) => document.getElementById(id);

let score = 0;
let patience = 65;
let round = 1;
let currentScene = 0;
let busy = false;
let bonusUsed = new Set();

const screens = document.querySelectorAll(".screen");

function showScreen(id) {
  screens.forEach(screen => screen.classList.remove("active"));
  $(id).classList.add("active");
}

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

/*
  good = index de la réponse qui plaît le plus à Mr. P.
  gain = points gagnés si la bonne réponse est choisie.
  loss = patience perdue si la mauvaise réponse est choisie.
*/

const scenes = [
  {
    question: "MR. P : « Enfin. Mon nouveau patient. J'espère que vous avez apporté votre cerveau. Le dernier l'a oublié sur le parking. Alors, comment allez-vous aujourd'hui ? »",
    extra: "Il consulte un dossier. Votre nom est écrit de travers. Trois fois.",
    choices: [
      "Je vais très bien, merci de demander.",
      "Je suis un grille-pain émotionnellement instable.",
      "Vous avez l'air d'un vieux croissant."
    ],
    good: 0,
    gain: 10,
    loss: 22,
    reaction: "« Excellent. Une personne polie. Je pensais que cette espèce avait disparu. »",
    wrong: [
      "« Un grille-pain ? Vous croyez être drôle ? C'est MON travail d'être drôle ici. »",
      "« Un croissant ? Je suis médecin. Médecin ! Pas une viennoiserie ! »"
    ]
  },
  {
    question: "MR. P : « Parlons de votre enfance. Aviez-vous un ami imaginaire ? Moi, j'en avais un. Il s'appelait Gérard. Il me devait douze euros. »",
    extra: "Mr. P regarde brièvement le plafond, comme s'il attendait une réponse de Gérard.",
    choices: [
      "Oui, il s'appelait Kevin.",
      "Non, j'avais un abonnement premium à la solitude.",
      "Gérard avait raison de ne pas vous rembourser."
    ],
    good: 0,
    gain: 12,
    loss: 24,
    reaction: "« Kevin. Un prénom solide. Un prénom qui inspire confiance. Contrairement à Gérard. »",
    wrong: [
      "« La solitude premium ? Vous avez payé pour ça ? Vous êtes financièrement inquiétant. »",
      "« Gérard est un homme très respectable ! Enfin, je crois. Je n'ai pas de nouvelles. »"
    ]
  },
  {
    question: "MR. P : « Question très sérieuse. Si vous étiez une soupe, quelle soupe seriez-vous ? Prenez votre temps. Cette réponse déterminera probablement votre avenir. »",
    extra: "Il sort un petit carnet intitulé « SOUPES SUSPECTES ».",
    choices: [
      "Une soupe à la tomate.",
      "Une soupe aux cailloux.",
      "Une soupe qui connaît le mot de passe du Wi-Fi."
    ],
    good: 2,
    gain: 15,
    loss: 25,
    reaction: "« Fascinant. Une soupe connectée. Enfin quelqu'un qui comprend les enjeux modernes. »",
    wrong: [
      "« La tomate ? Prévisible. Terriblement prévisible. Vous êtes une personne ennuyeuse. »",
      "« Des cailloux ? Vous avez besoin d'aide. Et pas seulement pour la soupe. »"
    ]
  },
  {
    question: "MR. P : « Vous avez trois secondes pour me donner une raison de ne pas vous mettre dehors. Un... deux... »",
    extra: "Il regarde sa montre. Elle n'a pas d'aiguilles.",
    choices: [
      "Parce que je suis votre patient préféré.",
      "Parce que je connais le secret du grille-pain.",
      "Parce que je suis techniquement un meuble."
    ],
    good: 0,
    gain: 12,
    loss: 28,
    reaction: "« C'est exact. Vous êtes mon patient préféré. Bon, vous êtes mon seul patient, mais les détails sont secondaires. »",
    wrong: [
      "« Le grille-pain ? Encore lui ? Je vais finir par lui faire payer un loyer. »",
      "« Un meuble ? Vous n'avez même pas l'air confortable. »"
    ]
  },
  {
    question: "MR. P : « Imaginons que vous trouviez une tarte mystérieuse sur votre paillasson. Que faites-vous ? »",
    extra: "Il prononce le mot « tarte » avec beaucoup trop d'émotion.",
    choices: [
      "Je la mange. Évidemment.",
      "Je lui demande sa carte d'identité.",
      "Je la nomme Philippe et je l'adopte."
    ],
    good: 0,
    gain: 15,
    loss: 23,
    reaction: "« Voilà ! Une personne de culture. La tarte est un cadeau. La tarte est une philosophie. »",
    wrong: [
      "« Une carte d'identité ? Pour une tarte ? Vous rendez tout compliqué. »",
      "« Philippe ? Cette tarte mérite mieux que ce prénom. »"
    ]
  },
  {
    question: "MR. P : « Quelle est votre plus grande peur ? Les araignées ? Le noir ? Les factures d'électricité ? »",
    extra: "Il écrit « FACTURES » en majuscules dans son carnet.",
    choices: [
      "Les factures. Elles savent où j'habite.",
      "Les araignées qui paient des impôts.",
      "Les gens qui disent « du coup » toutes les deux secondes."
    ],
    good: 0,
    gain: 12,
    loss: 21,
    reaction: "« Les factures. Je comprends. Elles sont sans pitié. »",
    wrong: [
      "« Les araignées contribuables ? Je ne vois pas le problème. Elles financent les routes. »",
      "« DU COUP, vous critiquez ma manière de parler ? »"
    ]
  },
  {
    question: "MR. P : « Si je vous donnais un million d'euros, que feriez-vous ? Réfléchissez. Il n'y a pas de mauvaise réponse. Enfin, si. Il y en a plein. »",
    extra: "Il sort une calculatrice et appuie sur le bouton OFF.",
    choices: [
      "Je rembourse mes dettes et j'aide ma famille.",
      "J'achète 4000 canards.",
      "Je rachète votre cabinet et je vous licencie."
    ],
    good: 0,
    gain: 15,
    loss: 30,
    reaction: "« Raisonnable. Responsable. C'est presque suspect. »",
    wrong: [
      "« QUATRE MILLE CANARDS ?! Où allez-vous les mettre ? Dans mon bureau ?! »",
      "« Vous voulez me licencier ? Dans MON cabinet ? Je prends ça comme une attaque personnelle. »"
    ]
  },
  {
    question: "MR. P : « J'ai une question philosophique. Si un arbre tombe dans une forêt et que personne ne l'entend, est-ce que l'arbre a quand même fait du bruit ? »",
    extra: "Il attend. Une mouche passe. Il la juge silencieusement.",
    choices: [
      "Oui, les vibrations existent même sans témoin.",
      "Non, l'arbre devait prévenir avant de tomber.",
      "Technoblade Never Dies !"
    ],
    good: 0,
    gain: 14,
    loss: 26,
    reaction: "« Exactement. Une réponse réfléchie. Vous avez donc un cerveau. C'est une découverte. »",
    wrong: [
      "« Il devait prévenir ? Vous voulez aussi un formulaire administratif pour les arbres ? »",
      "« TECHNOBLADE ?! Pourquoi est-ce que vous criez ça dans mon cabinet ?! ... Respect, cependant. »"
    ]
  },
  {
    question: "MR. P : « Quel est le meilleur moyen de commencer une journée ? »",
    extra: "Il a une tasse de café. Elle est vide. Il la boit quand même.",
    choices: [
      "Un bon petit-déjeuner et un peu de calme.",
      "En criant « JE SUIS LE ROI DES PATATES ».",
      "En déclarant la guerre à mon réveil."
    ],
    good: 0,
    gain: 10,
    loss: 22,
    reaction: "« Un petit-déjeuner. Oui. La civilisation repose sur le petit-déjeuner. »",
    wrong: [
      "« Vous n'êtes pas le roi des patates. J'ai vérifié. »",
      "« Votre réveil n'a rien fait. C'est un appareil innocent. »"
    ]
  },
  {
    question: "MR. P : « Une dernière chose. Que pensez-vous de moi en tant que professionnel ? Soyez honnête. Je suis parfaitement calme. »",
    extra: "Son stylo vient de casser. Il prétend que c'est normal.",
    choices: [
      "Vous avez l'air compétent et très investi.",
      "Vous êtes un peu bizarre, mais ça va.",
      "Luc, je suis ton père."
    ],
    good: 0,
    gain: 16,
    loss: 32,
    reaction: "« Merci. Enfin une personne qui reconnaît mon travail. Je vais noter ça dans mon dossier de compliments. »",
    wrong: [
      "« UN PEU BIZARRE ? C'est mon cabinet, pas un zoo ! »",
      "« JE NE SUIS PAS LUC ! Et je ne suis le père de personne ! Enfin, je crois. »"
    ]
  },
  {
    question: "MR. P : « Parlons de vos habitudes alimentaires. Vous préférez le sucré ou le salé ? Attention, c'est une question fondamentale. »",
    extra: "Il a dessiné une tarte sur le coin de son dossier.",
    choices: [
      "Le sucré. Une bonne tarte, c'est la vie.",
      "Le salé. Les chips sont une institution.",
      "Je mange uniquement les aliments de couleur beige."
    ],
    good: 0,
    gain: 10,
    loss: 20,
    reaction: "« Vous avez compris. La tarte est supérieure. Je vais vous accorder quelques points de respect. »",
    wrong: [
      "« Les chips ? Très bien. Je suppose que certaines personnes ont des goûts discutables. »",
      "« Un régime beige ? Vous êtes un vieux canapé ? »"
    ]
  },
  {
    question: "MR. P : « Vous trouvez un pingouin dans votre cuisine. Il porte un chapeau. Quelle est votre réaction ? »",
    extra: "Mr. P semble attendre cette question depuis des années.",
    choices: [
      "Je lui demande s'il veut du thé.",
      "Je lui demande de payer le loyer.",
      "Je lui confie mes secrets les plus profonds."
    ],
    good: 2,
    gain: 14,
    loss: 23,
    reaction: "« Très bien. Les pingouins sont d'excellents confidents. Leur discrétion est légendaire. »",
    wrong: [
      "« Du thé ? Il est déjà dans votre cuisine. Il a probablement soif de réponses. »",
      "« Faire payer un loyer à un pingouin ? Vous êtes sans cœur. »"
    ]
  },
  {
    question: "MR. P : « Vous avez le droit de poser une question. Une seule. Choisissez-la avec sagesse. »",
    extra: "Il pose son stylo. Il vous regarde. C'est probablement important.",
    choices: [
      "Pourquoi avez-vous choisi ce métier ?",
      "Est-ce que les poissons ont soif ?",
      "TG."
    ],
    good: 0,
    gain: 15,
    loss: 35,
    reaction: "« Parce que je voulais aider les gens. Et aussi parce que j'aime les dossiers. Beaucoup. »",
    wrong: [
      "« Les poissons ? Je suis psychiatre, pas biologiste marin ! »",
      "« PARDON ?! Vous venez de dire quoi ?! »"
    ]
  },
  {
    question: "MR. P : « Je vais vous raconter une blague. Pourquoi les squelettes ne se battent-ils jamais entre eux ? »",
    extra: "Il rit déjà. Il n'a pas encore donné la chute.",
    choices: [
      "Parce qu'ils n'ont pas le cran.",
      "Parce qu'ils sont trop occupés à faire leurs impôts.",
      "Parce qu'ils sont morts de rire."
    ],
    good: 0,
    gain: 13,
    loss: 22,
    reaction: "« HA ! Exactement ! Vous avez un sens de l'humour acceptable. C'est rare. »",
    wrong: [
      "« Les impôts ? Même les squelettes ne méritent pas ça. »",
      "« Non. Non. La blague était déjà terminée. Vous l'avez abîmée. »"
    ]
  },
  {
    question: "MR. P : « Si vous deviez choisir un super-pouvoir, lequel prendriez-vous ? »",
    extra: "Il écrit quelque chose, puis cache le papier quand vous essayez de lire.",
    choices: [
      "Voler. Pour éviter les embouteillages.",
      "Lire dans les pensées.",
      "Faire apparaître une tarte à volonté."
    ],
    good: 2,
    gain: 18,
    loss: 24,
    reaction: "« Le pouvoir ultime. Vous avez compris le sens de la vie. La tarte est une réponse à presque tout. »",
    wrong: [
      "« Voler ? Vous allez vous prendre un panneau dans la figure. »",
      "« Lire dans les pensées ? Vous n'avez pas envie de savoir ce que je pense de votre dossier. »"
    ]
  },
  {
    question: "MR. P : « Je viens de remarquer quelque chose. Vous avez l'air fatigué. Est-ce que vous dormez suffisamment ? »",
    extra: "Il bâille, puis prétend que c'était une démonstration médicale.",
    choices: [
      "J'essaie de garder un rythme régulier.",
      "Je dors quand le soleil me donne la permission.",
      "Je suis alimenté par les memes."
    ],
    good: 0,
    gain: 11,
    loss: 21,
    reaction: "« C'est une bonne habitude. Le sommeil est important. Même pour les gens qui ont un dossier aussi étrange que le vôtre. »",
    wrong: [
      "« Le soleil ? Vous avez besoin d'un calendrier, pas d'un médecin. »",
      "« Les memes ne sont pas un groupe alimentaire. J'ai vérifié. »"
    ]
  },
  {
    question: "MR. P : « Imaginez que votre double maléfique entre dans cette pièce. Que lui dites-vous ? »",
    extra: "Il regarde derrière vous. Il n'y a personne. Il regarde encore.",
    choices: [
      "On peut discuter calmement.",
      "Je lui demande s'il a apporté une tarte.",
      "Je lui laisse mon dossier et je pars."
    ],
    good: 0,
    gain: 12,
    loss: 24,
    reaction: "« Voilà. La communication. C'est la base. Je suis fier de vous. Un tout petit peu. »",
    wrong: [
      "« Vous pensez à manger même face à votre double maléfique ? Impressionnant. »",
      "« Vous voulez me laisser avec deux dossiers ? C'est du sabotage administratif. »"
    ]
  },
  {
    question: "MR. P : « Dernière question avant que je vous montre mon nouveau tableau. Quel est le sens de la vie ? »",
    extra: "Il dévoile un tableau blanc. Il est entièrement couvert de dessins de tartes.",
    choices: [
      "Trouver du sens, aider les autres et profiter des petits moments.",
      "42.",
      "Le vrai sens de la vie est de ne jamais faire confiance aux pigeons."
    ],
    good: 0,
    gain: 15,
    loss: 27,
    reaction: "« Une réponse pleine de sagesse. Vous progressez. Je vais peut-être garder votre dossier. »",
    wrong: [
      "« QUARANTE-DEUX ?! Vous avez lu le manuel ?! Qui vous a donné le manuel ?! »",
      "« Les pigeons ? Ils sont innocents. Enfin, certains. »"
    ]
  },
  {
    question: "MR. P : « Vous savez ce qui me rend heureux ? Les dossiers bien rangés. Les stylos qui fonctionnent. Les patients qui ne disent pas TG. »",
    extra: "Il vous fixe pendant un long moment.",
    choices: [
      "Je ferai de mon mieux pour respecter votre travail.",
      "TG.",
      "Votre stylo est à l'envers."
    ],
    good: 0,
    gain: 12,
    loss: 38,
    reaction: "« Merci. Vous voyez ? Ce n'était pas si compliqué. »",
    wrong: [
      "« NON. PAS ENCORE. JE VOUS AI ENTENDU LA PREMIÈRE FOIS. »",
      "« ... Mon stylo. Mon stylo est à l'envers. Cette journée est un désastre. »"
    ]
  },
  {
    question: "MR. P : « J'ai préparé un test de personnalité. Si vous étiez un objet dans une cuisine, que seriez-vous ? »",
    extra: "Il a l'air très fier de ce test. Il a même mis un titre : « CUISINE ET IDENTITÉ ».",
    choices: [
      "Une bouilloire fiable.",
      "Un couteau à beurre qui a vu trop de choses.",
      "Un micro-ondes avec des ambitions politiques."
    ],
    good: 0,
    gain: 12,
    loss: 25,
    reaction: "« Fiable. Très bien. La fiabilité est une qualité sous-estimée. »",
    wrong: [
      "« Un couteau à beurre ? Vous êtes dramatique. »",
      "« Un micro-ondes politique ? Je refuse de vivre dans ce monde. »"
    ]
  },
  {
    question: "MR. P : « Très bien. Une question importante : si vous pouviez parler à un animal, lequel choisiriez-vous ? »",
    extra: "Il a griffonné « LES PIGEONS SONT SUSPECTS » dans la marge.",
    choices: [
      "Un chien. Il serait probablement sympa.",
      "Un pigeon. Je veux connaître leur organisation.",
      "Un chat. Pour négocier la paix mondiale."
    ],
    good: 2,
    gain: 13,
    loss: 25,
    reaction: "« Un chat diplomate. Enfin une idée qui pourrait fonctionner. »",
    wrong: [
      "« Un chien ? C'est adorable. Un peu trop classique pour ce cabinet. »",
      "« Les pigeons ont déjà trop de pouvoir. N'encouragez pas ça. »"
    ]
  }
];

const interludes = [
  "Un bruit vient de la salle d'attente. Mr. P dit que c'est probablement le radiateur. Il n'y a pas de radiateur.",
  "Mr. P vérifie son téléphone. Il n'a aucun réseau. Il accuse immédiatement les pigeons.",
  "Une feuille tombe du dossier. Dessus, il est écrit : « NE PAS FAIRE CONFIANCE À LA TARTE ». Mr. P la ramasse très vite.",
  "Mr. P vous propose un verre d'eau. Il le pose sur la table. Le verre est déjà vide.",
  "Il se lève, fait trois pas, puis se rassoit. « Je voulais vérifier quelque chose. »",
  "Un vieux calendrier indique encore le mois de mars. Personne ne sait de quelle année.",
  "Mr. P vous demande si vous avez vu son stylo. Il est dans sa main.",
  "Il murmure « Gérard... » puis reprend son air professionnel.",
  "La lumière clignote. Mr. P dit : « C'est l'ambiance. J'ai payé cher pour ça. »",
  "Il vous tend une carte de visite. Au dos, il est écrit : « Achetez des tartes. »",
  "Mr. P regarde son dossier et soupire. « Votre cas est... intéressant. Comme un meuble qui parle. »",
  "Il sort une deuxième tasse de café. Elle aussi est vide.",
  "Une horloge fait tic-tac. Mr. P lui demande de se taire.",
  "Il ouvre un tiroir, trouve une chaussette, puis le referme sans commentaire.",
  "Mr. P vous annonce qu'il a suivi une formation en écoute active. Il n'a écouté personne depuis.",
  "Il vous montre une photo floue d'un pigeon. « Celui-là, je ne lui fais pas confiance. »"
];

const randomComments = [
  "« Je note ça. Dans une catégorie très spéciale. »",
  "« Fascinant. Je vais devoir consulter mon manuel. »",
  "« Vous êtes une énigme. Une énigme assez bruyante. »",
  "« Je ne sais pas quoi répondre. Et ça m'arrive rarement. »",
  "« Je vais faire semblant que tout cela est normal. »",
  "« Continuez. Je suis presque sûr que ça a un sens. »"
];

const easterEggs = [
  {
    words: ["technoblade"],
    text: "EASTER EGG : TECHNOBLADE NEVER DIES ! Mr. P pose une main sur son cœur. « Une légende. Respect éternel. »",
    points: 25
  },
  {
    words: ["luc, je suis ton père", "je suis ton père"],
    text: "EASTER EGG : « LUCCCC ! » Mr. P regarde autour de lui. « Je ne sais pas qui est Luc, mais il doit être très déçu. »",
    points: 20
  },
  {
    words: ["tg"],
    text: "EASTER EGG : Mr. P vient de perdre 3 années d'espérance de vie administrative. Il vous regarde comme si vous aviez insulté toute sa famille.",
    points: 5
  },
  {
    words: ["42"],
    text: "EASTER EGG : « La réponse à la grande question ! » Mr. P sort un livre énorme intitulé « LE GUIDE DU 42 ». Vous gagnez des points de culture inutile.",
    points: 20
  },
  {
    words: ["grille-pain"],
    text: "EASTER EGG : Le grille-pain est mentionné. Dans le couloir, un petit bruit mécanique se fait entendre. Mr. P ferme les rideaux.",
    points: 12
  },
  {
    words: ["pigeon"],
    text: "EASTER EGG : Un pigeon apparaît derrière la fenêtre. Mr. P murmure : « Pas aujourd'hui, Gérard. »",
    points: 12
  },
  {
    words: ["tarte"],
    text: "EASTER EGG : Mr. P vous tend une carte de fidélité pour sa boulangerie imaginaire. Vous êtes le client numéro 0001.",
    points: 15
  }
];

function updateHUD() {
  $("score").textContent = score;
  $("round").textContent = round;
  $("patience-number").textContent = patience + "%";
  $("patience-fill").style.width = patience + "%";

  if (patience <= 25) {
    $("patience-fill").style.background = "#c52e25";
    $("doctor").classList.add("angry");
  } else {
    $("patience-fill").style.background = "#9c4536";
    $("doctor").classList.remove("angry");
  }
}

function setChoicesEnabled(enabled) {
  document.querySelectorAll(".choice").forEach(button => {
    button.disabled = !enabled;
  });
}

function startGame() {
  score = 0;
  patience = 65;
  round = 1;
  currentScene = 0;
  busy = false;
  bonusUsed.clear();

  updateHUD();
  showScreen("game-screen");
  displayScene();
}

function displayScene() {
  busy = false;
  setChoicesEnabled(true);

  const scene = scenes[currentScene % scenes.length];

  $("speaker").textContent = "MR. P";
  $("dialogue").textContent = scene.question;
  $("dialogue-extra").textContent = scene.extra || "";
  $("event-message").textContent = "";

  document.querySelectorAll(".choice").forEach((button, index) => {
    button.textContent = scene.choices[index];
    button.dataset.choice = index;
  });

  // Tous les quelques tours, une petite interruption vient perturber la séance.
  if (round > 1 && round % 3 === 0) {
    $("event-message").textContent = randomItem(interludes);
  }

  updateHUD();
}

function losePatience(amount) {
  patience = Math.max(0, patience - amount);
  updateHUD();

  if (patience <= 0) {
    endGame();
    return true;
  }

  return false;
}

function gainPoints(amount) {
  score += amount;
  updateHUD();
}

function checkEasterEgg(answer) {
  const normalized = answer.toLowerCase();

  for (const egg of easterEggs) {
    const found = egg.words.some(word => normalized.includes(word));

    if (found && !bonusUsed.has(egg.words[0])) {
      bonusUsed.add(egg.words[0]);
      score += egg.points;
      $("event-message").textContent = egg.text;
      updateHUD();
      return true;
    }
  }

  return false;
}

function answerChoice(index) {
  if (busy) return;

  busy = true;
  setChoicesEnabled(false);

  const scene = scenes[currentScene % scenes.length];
  const answer = scene.choices[index];

  const isGood = index === scene.good;

  if (isGood) {
    gainPoints(scene.gain);
    $("speaker").textContent = "MR. P — APPROBATION RARE";
    $("dialogue").textContent = scene.reaction;
    $("dialogue-extra").textContent = randomItem([
      "Il coche une petite case dans votre dossier.",
      "Il semble sincèrement satisfait. Cela ne durera probablement pas.",
      "Il hoche la tête avec un sérieux exagéré.",
      "Il écrit « PAS COMPLÈTEMENT PERDU » dans la marge."
    ]);
  } else {
    const wrongIndex = index === 0 ? 0 : index === 1 ? 1 : 0;
    const reaction = scene.wrong[wrongIndex] || randomItem(scene.wrong);

    $("speaker").textContent = "MR. P — PATIENCE EN BAISSE";
    $("dialogue").textContent = reaction;
    $("dialogue-extra").textContent = randomItem([
      "Il serre son stylo un peu trop fort.",
      "Il ferme lentement son carnet.",
      "Il prend une grande inspiration.",
      "Il regarde le plafond comme s'il demandait de l'aide.",
      "Il écrit quelque chose en lettres capitales."
    ]);

    const extraLoss = round > 10 ? 5 : 0;
    const lost = scene.loss + extraLoss;

    if (losePatience(lost)) return;
  }

  checkEasterEgg(answer);

  if (patience <= 25) {
    $("event-message").textContent = "ATTENTION : Mr. P est à deux doigts de fermer le dossier.";
  }

  setTimeout(() => {
    if (patience <= 0) return;

    round++;
    currentScene++;

    // Après toutes les questions, le jeu repart au début avec des dialogues
    // et des commentaires supplémentaires pour donner une impression infinie.
    if (currentScene % scenes.length === 0) {
      score += 5;
      $("event-message").textContent = randomItem([
        "DOSSIER MIS À JOUR : Mr. P a ajouté une nouvelle page. Elle est entièrement remplie de tartes.",
        "NOUVELLE SÉANCE : Mr. P prétend que vous venez juste d'arriver.",
        "Mr. P a oublié votre première séance. Il affirme que c'est une technique médicale.",
        "Un nouveau dossier apparaît. Votre nom est écrit correctement cette fois. Presque.",
        "Mr. P annonce : « Très bien. Reprenons depuis le début. J'ai préparé du café. »"
      ]);
    }

    displayScene();

    if (round % 4 === 0) {
      $("dialogue-extra").textContent += " " + randomItem(randomComments);
    }
  }, 1700);
}

function endGame() {
  busy = true;
  setChoicesEnabled(false);

  $("ending-text").textContent =
    "Mr. P referme son carnet. « C'est terminé pour aujourd'hui. Je vais avoir besoin d'une très longue pause. Et d'une tarte. » Il vous raccompagne jusqu'à la porte et met fin à la séance.";

  $("final-score").textContent = score;

  let comment;

  if (score >= 150) {
    comment = "« Un patient exceptionnel. Je ne comprends pas comment vous avez fait. »";
  } else if (score >= 90) {
    comment = "« Vous avez du potentiel. Un potentiel étrange, mais du potentiel. »";
  } else if (score >= 40) {
    comment = "« C'était... une séance. Je vais dire que c'était une séance. »";
  } else {
    comment = "« Je vais faire comme si cette journée n'avait jamais existé. »";
  }

  $("final-comment").textContent = comment;
  showScreen("ending-screen");
}

function quitGame() {
  $("ending-text").textContent =
    "Vous avez quitté le cabinet avant la fin. Mr. P a écrit « ABANDON DE POSTE » dans votre dossier. Il n'a pas l'air impressionné.";

  $("final-score").textContent = score;
  $("final-comment").textContent = "« La porte est juste derrière vous. Et refermez-la, s'il vous plaît. »";

  showScreen("ending-screen");
}

document.querySelectorAll("[data-action]").forEach(button => {
  button.addEventListener("click", () => {
    const action = button.dataset.action;

    if (action === "start" || action === "restart") startGame();
    if (action === "how") showScreen("how-screen");
    if (action === "credits") showScreen("credits-screen");
    if (action === "menu") showScreen("menu-screen");
  });
});

document.querySelectorAll(".choice").forEach(button => {
  button.addEventListener("click", () => {
    answerChoice(Number(button.dataset.choice));
  });
});

$("leave-button").addEventListener("click", quitGame);

// Petite phrase aléatoire sur le menu.
const menuNotes = [
  "* Mr. P a un diplôme. Il affirme.",
  "* La tarte ne fait pas partie du traitement officiel.",
  "* Gérard n'a toujours pas remboursé les douze euros.",
  "* Les pigeons sont sous surveillance.",
  "* Votre dossier est déjà beaucoup trop épais."
];

const note = document.querySelector(".handwritten");
if (note) note.textContent = randomItem(menuNotes);
