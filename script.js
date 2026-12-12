
// ==========================================
// NINI ADVENTURES - NINI BUBULLES
// ==========================================

// ===== VARIABLES DU JEU =====

let score = 0;
let tempsRestant = 60;
let vies = 3;
let viesAffichees = null;
let maximumViesAffiche = null;
let serie = 0;

let chronometre = null;
let surveillanceBombes = null;
let intervalleCompte = null;
let timeoutDemarrage = null;

let partieEnCours = false;
let compteAReboursEnCours = false;
let animationEnCours = false;

let estBulleTemps = false;
let estBulleVie = false;

let valeurBulleTemps = 10;

let bullesDepuisBonusTemps = 0;
let prochainBonusTemps = 5;

let bullesDepuisBonusVie = 0;
let prochainBonusVie = 15;

let dernierSpawnBombe = 0;
let bombesActives = [];

// ===== ELEMENTS HTML =====

const accueil = document.getElementById("accueil");
const jeu = document.getElementById("jeu");
const bulle = document.getElementById("bulle");
const zoneJeu = document.getElementById("zone-jeu");
const boutonDemarrer = document.getElementById("demarrer");
const finJeu = document.getElementById("fin-jeu");
const compteARebours =
    document.getElementById("compte-a-rebours") ||
    document.getElementById("decompte");

// ==========================================
// VERIFICATION DES ELEMENTS
// ==========================================

if (
    !accueil ||
    !jeu ||
    !bulle ||
    !zoneJeu ||
    !boutonDemarrer ||
    !finJeu ||
    !compteARebours
) {
    console.error(
        "Nini Bubulles : un élément HTML essentiel est introuvable."
    );
}

// ==========================================
// NETTOYAGE DES CHRONOMETRES
// ==========================================

function nettoyerChronometres() {
    clearInterval(chronometre);
    clearInterval(surveillanceBombes);
    clearInterval(intervalleCompte);
    clearTimeout(timeoutDemarrage);

    chronometre = null;
    surveillanceBombes = null;
    intervalleCompte = null;
    timeoutDemarrage = null;
}

// ==========================================
// NAVIGATION
// ==========================================

function ouvrirJeu(nom) {
    if (nom !== "eclate-bulles") return;

    accueil.hidden = true;
    jeu.hidden = false;
}

function retourAccueil() {
    nettoyerChronometres();

    partieEnCours = false;
    compteAReboursEnCours = false;
    animationEnCours = false;

    supprimerToutesLesBombes();
    supprimerTousLesConfettis();

    bulle.hidden = true;
    bulle.classList.remove("bulle-eclate");

    compteARebours.hidden = true;
    compteARebours.classList.remove("go");

    finJeu.hidden = true;
    boutonDemarrer.hidden = false;

    jeu.hidden = true;
    accueil.hidden = false;
}

// ==========================================
// SYSTEME DE COEURS
// ==========================================

function obtenirMaximumVies() {
    return Math.min(10, 3 + Math.floor(score / 100));
}

function actualiserAffichageVies() {
    const conteneur = document.getElementById("vies");
    if (!conteneur) return;

    const maximum = obtenirMaximumVies();

    if (
        vies === viesAffichees &&
        maximum === maximumViesAffiche &&
        conteneur.children.length === maximum
    ) {
        return;
    }

    const anciennesVies = viesAffichees;
    const ancienMaximum = maximumViesAffiche;

    conteneur.innerHTML = "";

    for (let i = 0; i < maximum; i++) {
        const coeur = document.createElement("span");

        coeur.classList.add("coeur");

        if (i >= 3) {
            coeur.classList.add("coeur-extra");
        }

        if (i < vies) {
            coeur.textContent = "♥";
            coeur.classList.add("coeur-plein");
        } else {
            coeur.textContent = "♡";
            coeur.classList.add("coeur-vide");
        }

        // Animation de perte
        if (
            anciennesVies !== null &&
            vies < anciennesVies &&
            i >= vies &&
            i < anciennesVies
        ) {
            coeur.classList.remove("coeur-plein");
            coeur.classList.remove("coeur-vide");
            coeur.classList.add("coeur-perdu");
        }

        // Animation de récupération
        if (
            anciennesVies !== null &&
            vies > anciennesVies &&
            i >= anciennesVies &&
            i < vies
        ) {
            coeur.classList.remove("coeur-vide");
            coeur.classList.add("coeur-gagne");

            setTimeout(function() {
                coeur.classList.remove("coeur-gagne");
                coeur.classList.add("coeur-plein");
            }, 650);
        }

        // Animation des cœurs débloqués par les points
        if (
            ancienMaximum !== null &&
            maximum > ancienMaximum &&
            i >= ancienMaximum &&
            i < maximum &&
            i < vies
        ) {
            coeur.classList.remove("coeur-plein");
            coeur.classList.add("coeur-gagne");

            setTimeout(function() {
                coeur.classList.remove("coeur-gagne");
                coeur.classList.add("coeur-plein");
            }, 650);
        }

        // Transformation du cœur perdu en cœur vide
        if (coeur.classList.contains("coeur-perdu")) {
            setTimeout(function() {
                coeur.textContent = "♡";
                coeur.classList.remove("coeur-perdu");
                coeur.classList.add("coeur-vide");
            }, 550);
        }

        conteneur.appendChild(coeur);
    }

    conteneur.setAttribute(
        "aria-label",
        vies + " vies restantes sur " + maximum
    );

    viesAffichees = vies;
    maximumViesAffiche = maximum;
}

// ==========================================
// MULTIPLICATEUR
// ==========================================

function obtenirMultiplicateur() {
    return Math.min(5, Math.floor(serie / 50) + 1);
}

function actualiserMultiplicateur() {
    const multiplicateur = document.getElementById("multiplicateur");
    if (!multiplicateur) return;

    const niveau = serie >= 250 ? 6 : obtenirMultiplicateur();

    multiplicateur.textContent = "x" + obtenirMultiplicateur();
    multiplicateur.className = "multiplicateur-x" + niveau;
}

// ==========================================
// AFFICHAGE DE LA SERIE
// ==========================================

function obtenirAffichageSerie() {
    if (serie >= 250) {
        return "250/250";
    }

    const prochainPalier = (Math.floor(serie / 50) + 1) * 50;

    return serie + "/" + prochainPalier;
}

// ==========================================
// TAILLE DES BULLES
// ==========================================

function actualiserTailleBulle() {
    const tailles = {
        1: 60,
        2: 50,
        3: 40,
        4: 32,
        5: 25,
        6: 20
    };

    const niveau = serie >= 250 ? 6 : obtenirMultiplicateur();

    // Sur mobile, les bulles restent assez grandes
    // pour être facilement touchées avec le doigt.
    const estMobile =
        window.matchMedia &&
        window.matchMedia("(max-width: 600px)").matches;

    let taille = tailles[niveau];

    if (estMobile) {
        taille = Math.max(34, taille);
    }

    bulle.style.width = taille + "px";
    bulle.style.height = taille + "px";
    bulle.style.minWidth = taille + "px";
    bulle.style.minHeight = taille + "px";

    // Texte adapté aux petites bulles
    bulle.style.fontSize = taille <= 36 ? "10px" : "13px";
}

// ==========================================
// BONUS DE TEMPS
// ==========================================

function obtenirBonusTemps() {
    if (score >= 1000) return 3;
    if (score >= 500) return 5;

    return 10;
}

// ==========================================
// ACTUALISATION DES INFORMATIONS
// ==========================================

function actualiserInformations() {
    document.getElementById("score").textContent = score;
    document.getElementById("temps").textContent = tempsRestant;
    document.getElementById("serie").textContent = obtenirAffichageSerie();

    actualiserAffichageVies();
    actualiserMultiplicateur();
    actualiserTailleBulle();
}

// ==========================================
// AJOUT DES POINTS ET DES COEURS
// ==========================================

function ajouterPoints(points) {
    const ancienMaximum = obtenirMaximumVies();

    score += points;

    const nouveauMaximum = obtenirMaximumVies();
    const coeursGagnes = nouveauMaximum - ancienMaximum;

    if (coeursGagnes > 0) {
        vies = Math.min(nouveauMaximum, vies + coeursGagnes);
        jouerSonCoeurPalier();
    }
}

// ==========================================
// APPARENCE COMMUNE DE TOUTES LES BULLES
// ==========================================

function appliquerApparenceBulle(couleur) {
    bulle.style.background = `
        radial-gradient(
            circle at 30% 25%,
            #ffffff 0%,
            ${couleur} 40%,
            ${couleur} 100%
        )
    `;

    bulle.style.boxShadow = `
        inset -5px -7px 12px rgba(0, 0, 0, 0.18),
        inset 5px 5px 12px rgba(255, 255, 255, 0.75),
        0 0 12px ${couleur},
        0 0 25px ${couleur}
    `;

    bulle.style.border = "2px solid rgba(255, 255, 255, 0.85)";
    bulle.style.borderRadius = "50%";

    bulle.style.color = "#000000";
    bulle.style.fontWeight = "bold";
    bulle.style.textShadow = "none";
}

// ==========================================
// DEPLACEMENT ALEATOIRE DES BULLES
// ==========================================

function deplacerBulle() {
    if (!partieEnCours) return;

    actualiserTailleBulle();

    const largeur = Math.max(0, zoneJeu.clientWidth - bulle.offsetWidth);
    const hauteur = Math.max(0, zoneJeu.clientHeight - bulle.offsetHeight);

    bulle.style.left = Math.random() * largeur + "px";
    bulle.style.top = Math.random() * hauteur + "px";

    estBulleTemps = false;
    estBulleVie = false;

    bulle.classList.remove("bulle-temps", "bulle-vie");

    const couleurs = [
        "#ff65cb",
        "#55d6ff",
        "#ffe066",
        "#7dff91",
        "#b46aff"
    ];

    const couleur = couleurs[
        Math.floor(Math.random() * couleurs.length)
    ];

    appliquerApparenceBulle(couleur);

    // Bonus de temps
    if (bullesDepuisBonusTemps >= prochainBonusTemps) {
        estBulleTemps = true;

        valeurBulleTemps = obtenirBonusTemps();

        bulle.classList.add("bulle-temps");
        bulle.textContent = "+" + valeurBulleTemps + "s";

        bulle.setAttribute(
            "aria-label",
            "Bonus : ajouter " + valeurBulleTemps + " secondes"
        );

        return;
    }

    // Bonus de vie
    if (bullesDepuisBonusVie >= prochainBonusVie) {
        estBulleVie = true;

        bulle.classList.add("bulle-vie");
        bulle.textContent = "+1 ❤️";

        bulle.setAttribute(
            "aria-label",
            "Bonus : récupérer une vie"
        );

        return;
    }

    // Bulle normale
    bulle.textContent = "";

    bulle.setAttribute(
        "aria-label",
        "Éclater la bulle"
    );
}

// ==========================================
// CONFETTIS D'ECLATEMENT
// ==========================================

function creerParticulesEclatement() {
    const couleurs = [
        "#ff65cb",
        "#963fff",
        "#55ffbd",
        "#ffff55",
        "#ff5577",
        "#55c7ff",
        "#ffb52e",
        "#ffffff"
    ];

    const centreX = bulle.offsetLeft + bulle.offsetWidth / 2;
    const centreY = bulle.offsetTop + bulle.offsetHeight / 2;

    const nombreParticules = 16;

    for (let i = 0; i < nombreParticules; i++) {
        const particule = document.createElement("span");

        particule.className = "particule-eclatement";

        const angle = (Math.PI * 2 * i) / nombreParticules;

        const distanceX = Math.random() * 65 - 32;
        const departY = Math.random() * 35 - 20;

        particule.style.left = centreX + "px";
        particule.style.top = centreY + "px";

        particule.style.backgroundColor =
            couleurs[Math.floor(Math.random() * couleurs.length)];

        particule.style.setProperty(
            "--dx",
            (Math.cos(angle) * 35 + distanceX) + "px"
        );

        particule.style.setProperty(
            "--dy",
            (Math.sin(angle) * 25 + departY) + "px"
        );

        particule.style.width = (5 + Math.random() * 5) + "px";
        particule.style.height = (7 + Math.random() * 8) + "px";

        zoneJeu.appendChild(particule);

        setTimeout(function() {
            particule.remove();
        }, 550);
    }
}

function supprimerTousLesConfettis() {
    zoneJeu.querySelectorAll(".particule-eclatement").forEach(function(particule) {
        particule.remove();
    });
}

// ==========================================
// SYSTEME DE BOMBES
// ==========================================

function obtenirNiveauBombes() {
    if (score < 500) return 0;

    return Math.min(20, Math.floor(score / 500));
}

function obtenirFrequenceBombes() {
    const niveau = obtenirNiveauBombes();

    if (niveau === 0) return null;

    return 2200 / niveau;
}

function obtenirVitesseBombes() {
    if (score >= 1000) return 2100;

    return 4200;
}

function obtenirTailleBombes() {
    const niveau = obtenirNiveauBombes();

    return Math.min(100, 44 + Math.max(0, niveau - 1) * 3);
}

function surveillerApparitionBombes() {
    if (!partieEnCours) return;

    const frequence = obtenirFrequenceBombes();

    if (frequence === null) return;

    const maintenant = Date.now();

    if (maintenant - dernierSpawnBombe >= frequence) {
        dernierSpawnBombe = maintenant;
        creerBombe();
    }
}

// ==========================================
// CREATION DES BOMBES
// ==========================================

function creerBombe() {
    if (!partieEnCours) return;

    const largeur = zoneJeu.clientWidth;
    const hauteur = zoneJeu.clientHeight;
    const taille = obtenirTailleBombes();

    if (largeur < 50 || hauteur < 50) return;

    const bombe = document.createElement("div");

    bombe.className = "bombe-jeu";
    bombe.textContent = "💣";
    bombe.setAttribute("aria-label", "Bombe dangereuse");

    bombe.style.width = taille + "px";
    bombe.style.height = taille + "px";
    bombe.style.fontSize = taille * 0.8 + "px";

    const directions = [
        "gauche-droite",
        "droite-gauche",
        "haut-bas",
        "bas-haut",
        "diagonale-1",
        "diagonale-2",
        "diagonale-3",
        "diagonale-4"
    ];

    const direction =
        directions[Math.floor(Math.random() * directions.length)];

    let departX = 0;
    let departY = 0;
    let arriveeX = 0;
    let arriveeY = 0;

    switch (direction) {
        case "gauche-droite":
            departX = -taille;
            departY = Math.random() * hauteur;
            arriveeX = largeur;
            arriveeY = departY;
            break;

        case "droite-gauche":
            departX = largeur;
            departY = Math.random() * hauteur;
            arriveeX = -taille;
            arriveeY = departY;
            break;

        case "haut-bas":
            departX = Math.random() * largeur;
            departY = -taille;
            arriveeX = departX;
            arriveeY = hauteur;
            break;

        case "bas-haut":
            departX = Math.random() * largeur;
            departY = hauteur;
            arriveeX = departX;
            arriveeY = -taille;
            break;

        case "diagonale-1":
            departX = -taille;
            departY = -taille;
            arriveeX = largeur;
            arriveeY = hauteur;
            break;

        case "diagonale-2":
            departX = largeur;
            departY = -taille;
            arriveeX = -taille;
            arriveeY = hauteur;
            break;

        case "diagonale-3":
            departX = -taille;
            departY = hauteur;
            arriveeX = largeur;
            arriveeY = -taille;
            break;

        case "diagonale-4":
            departX = largeur;
            departY = hauteur;
            arriveeX = -taille;
            arriveeY = -taille;
            break;
    }

    bombe.style.left = departX + "px";
    bombe.style.top = departY + "px";

    zoneJeu.appendChild(bombe);

    const distanceX = arriveeX - departX;
    const distanceY = arriveeY - departY;

    const distance = Math.sqrt(
        distanceX * distanceX + distanceY * distanceY
    );

    const vitesseBase = obtenirVitesseBombes();

    const distanceReference = Math.sqrt(
        largeur * largeur + hauteur * hauteur
    );

    const duree = vitesseBase * (distance / distanceReference);

    const animation = bombe.animate(
        [
            { left: departX + "px", top: departY + "px" },
            { left: arriveeX + "px", top: arriveeY + "px" }
        ],
        {
            duration: Math.max(500, duree),
            easing: "linear",
            fill: "forwards"
        }
    );

    bombe.animationDeplacement = animation;
    bombesActives.push(bombe);

    bombe.addEventListener("click", function(event) {
        event.stopPropagation();

        if (!partieEnCours || bombe.dataset.explosee === "true") return;

        bombe.dataset.explosee = "true";

        animation.cancel();

        jouerSonExplosion();
        perdreVie();

        supprimerBombe(bombe);
    });

    animation.onfinish = function() {
        supprimerBombe(bombe);
    };
}

// ==========================================
// SUPPRESSION DES BOMBES
// ==========================================

function supprimerBombe(bombe) {
    if (!bombe) return;

    if (bombe.animationDeplacement) {
        bombe.animationDeplacement.onfinish = null;
    }

    bombe.remove();

    bombesActives = bombesActives.filter(function(element) {
        return element !== bombe;
    });
}

function supprimerToutesLesBombes() {
    bombesActives.forEach(function(bombe) {
        if (bombe.animationDeplacement) {
            bombe.animationDeplacement.cancel();
        }

        bombe.remove();
    });

    bombesActives = [];

    zoneJeu.querySelectorAll(".bombe-jeu").forEach(function(bombe) {
        bombe.remove();
    });
}

// ==========================================
// DEMARRER UNE PARTIE
// ==========================================

function demarrerJeu() {
    if (!compteARebours) {
        console.error("L'élément du décompte est introuvable.");
        return;
    }

    // Nettoyage des anciens chronomètres et décomptes
    nettoyerChronometres();

    supprimerToutesLesBombes();
    supprimerTousLesConfettis();

    // Réinitialisation des statistiques
    score = 0;
    tempsRestant = 60;
    vies = 3;

    viesAffichees = null;
    maximumViesAffiche = null;

    serie = 0;

    estBulleTemps = false;
    estBulleVie = false;
    valeurBulleTemps = 10;

    bullesDepuisBonusTemps = 0;
    prochainBonusTemps = Math.floor(Math.random() * 6) + 5;

    bullesDepuisBonusVie = 0;
    prochainBonusVie = Math.floor(Math.random() * 11) + 15;

    dernierSpawnBombe = 0;

    // La partie ne commence pas encore
    partieEnCours = false;
    compteAReboursEnCours = true;
    animationEnCours = false;

    // Active le système audio après le clic
    obtenirAudio();

    bulle.classList.remove("bulle-eclate");
    bulle.hidden = true;

    finJeu.hidden = true;
    boutonDemarrer.hidden = true;

    actualiserInformations();

    // Affiche le premier chiffre
    let secondes = 3;

    compteARebours.hidden = false;
    compteARebours.classList.remove("go");
    compteARebours.textContent = secondes;

    // Relance l'animation du chiffre
    compteARebours.style.animation = "none";
    void compteARebours.offsetWidth;
    compteARebours.style.animation = "";

    // Décompte : 3, 2, 1
    intervalleCompte = setInterval(function() {
        secondes--;

        if (secondes > 0) {
            compteARebours.textContent = secondes;

            compteARebours.style.animation = "none";
            void compteARebours.offsetWidth;
            compteARebours.style.animation = "";

            return;
        }

        clearInterval(intervalleCompte);
        intervalleCompte = null;

        lancerPartieApresCompte();

    }, 1000);
}

// ==========================================
// LANCEMENT EFFECTIF DE LA PARTIE
// ==========================================

function lancerPartieApresCompte() {
    if (!compteAReboursEnCours) return;

    compteAReboursEnCours = false;

    // Affiche GO !
    compteARebours.textContent = "GO !";
    compteARebours.classList.add("go");

    compteARebours.style.animation = "none";
    void compteARebours.offsetWidth;
    compteARebours.style.animation = "";

    // La partie commence maintenant
    partieEnCours = true;
    animationEnCours = false;

    // La première bulle apparaît
    bulle.hidden = false;
    deplacerBulle();

    // Le chronomètre de 60 secondes commence
    chronometre = setInterval(function() {
        if (!partieEnCours) return;

        tempsRestant--;
        actualiserInformations();

        if (tempsRestant <= 0) {
            terminerJeu();
        }
    }, 1000);

    // La surveillance des bombes commence également
    dernierSpawnBombe = Date.now();

    surveillanceBombes = setInterval(function() {
        surveillerApparitionBombes();
    }, 100);

    // Cache GO ! après un court instant
    timeoutDemarrage = setTimeout(function() {
        compteARebours.hidden = true;
        compteARebours.classList.remove("go");
        timeoutDemarrage = null;
    }, 450);
}

// ==========================================
// ECLATER UNE BULLE
// ==========================================

function eclaterBulle(event) {
    if (event) event.stopPropagation();

    if (!partieEnCours || animationEnCours) return;

    animationEnCours = true;

    jouerSonBulle();

    serie++;

    if (serie % 50 === 0 && serie <= 200) {
        jouerSonMultiplicateur(
            Math.min(5, serie / 50 + 1)
        );
    }

    ajouterPoints(obtenirMultiplicateur());

    // Bonus de temps
    if (estBulleTemps) {
        jouerSonTemps();

        tempsRestant += valeurBulleTemps;

        bullesDepuisBonusTemps = 0;
        prochainBonusTemps = Math.floor(Math.random() * 6) + 5;
    }

    // Bonus de vie
    else if (estBulleVie) {
        const maximum = obtenirMaximumVies();

        if (vies < maximum) {
            vies++;
            jouerSonVie();
        }

        bullesDepuisBonusVie = 0;
        prochainBonusVie = Math.floor(Math.random() * 11) + 15;
    }

    // Bulle normale
    else {
        bullesDepuisBonusTemps++;
        bullesDepuisBonusVie++;
    }

    actualiserInformations();

    creerParticulesEclatement();

    bulle.classList.remove("bulle-eclate");

    void bulle.offsetWidth;

    bulle.classList.add("bulle-eclate");

    setTimeout(function() {
        if (!partieEnCours) return;

        bulle.classList.remove("bulle-eclate");

        deplacerBulle();

        animationEnCours = false;

        actualiserInformations();
    }, 180);
}

// ==========================================
// PERTE DE VIE
// ==========================================

function perdreVie() {
    if (!partieEnCours) return;

    const ancienMultiplicateur = obtenirMultiplicateur();

    vies--;
    serie = 0;

    if (ancienMultiplicateur > 1) {
        jouerSonPerteMultiplicateur(ancienMultiplicateur);
    }

    actualiserInformations();

    if (vies <= 0) {
        terminerJeu();
    }
}

// ==========================================
// RATER UNE BULLE
// ==========================================

function raterBulle() {
    if (!partieEnCours || animationEnCours) return;

    jouerSonErreur();
    perdreVie();
}

// ==========================================
// CLIC OU APPUI DANS LA ZONE DE JEU
// ==========================================

zoneJeu.addEventListener("click", function(event) {
    if (!partieEnCours) return;

    if (
        event.target !== bulle &&
        !bulle.contains(event.target) &&
        !event.target.closest(".bombe-jeu")
    ) {
        raterBulle();
    }
});

// ==========================================
// FIN DE PARTIE
// ==========================================

function terminerJeu() {
    // Empêche de terminer la partie plusieurs fois
    if (!partieEnCours) return;

    jouerSonDefaite();

    nettoyerChronometres();

    partieEnCours = false;
    compteAReboursEnCours = false;
    animationEnCours = false;

    supprimerToutesLesBombes();

    bulle.hidden = true;
    bulle.classList.remove("bulle-eclate");

    compteARebours.hidden = true;
    compteARebours.classList.remove("go");

    document.getElementById("score-final").textContent = score;

    finJeu.hidden = false;
    boutonDemarrer.hidden = false;
}

// ==========================================
// SYSTEME AUDIO
// ==========================================

let contexteAudio = null;

function obtenirAudio() {
    const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return null;

    if (!contexteAudio) {
        contexteAudio = new AudioContextClass();
    }

    if (contexteAudio.state === "suspended") {
        contexteAudio.resume();
    }

    return contexteAudio;
}

// ==========================================
// JOUER UNE NOTE
// ==========================================

function jouerNote(frequence, debut, duree, volume = 0.07) {
    const audio = obtenirAudio();
    if (!audio) return;

    const oscillateur = audio.createOscillator();
    const gain = audio.createGain();

    oscillateur.type = "sine";
    oscillateur.frequency.setValueAtTime(frequence, debut);

    gain.gain.setValueAtTime(0.0001, debut);
    gain.gain.exponentialRampToValueAtTime(volume, debut + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, debut + duree);

    oscillateur.connect(gain);
    gain.connect(audio.destination);

    oscillateur.start(debut);
    oscillateur.stop(debut + duree);
}

// ==========================================
// SON D'UNE BULLE ECLATEE
// ==========================================

function jouerSonBulle() {
    const audio = obtenirAudio();
    if (!audio) return;

    const duree = 0.08;

    const buffer = audio.createBuffer(
        1,
        Math.floor(audio.sampleRate * duree),
        audio.sampleRate
    );

    const donnees = buffer.getChannelData(0);

    for (let i = 0; i < donnees.length; i++) {
        donnees[i] = Math.random() * 2 - 1;
    }

    const source = audio.createBufferSource();
    const filtre = audio.createBiquadFilter();
    const gain = audio.createGain();

    source.buffer = buffer;
    filtre.type = "lowpass";
    filtre.frequency.value = 1400;

    gain.gain.setValueAtTime(0.12, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(
        0.001,
        audio.currentTime + duree
    );

    source.connect(filtre);
    filtre.connect(gain);
    gain.connect(audio.destination);

    source.start();
}

// ==========================================
// SON DE RECUPERATION D'UNE VIE
// ==========================================

function jouerSonVie() {
    const audio = obtenirAudio();
    if (!audio) return;

    const maintenant = audio.currentTime;

    jouerNote(523, maintenant, 0.18);
    jouerNote(659, maintenant + 0.13, 0.18);
    jouerNote(784, maintenant + 0.26, 0.25);
    jouerNote(1046, maintenant + 0.42, 0.35);
}

// ==========================================
// SON DU BONUS DE TEMPS
// ==========================================

function jouerSonTemps() {
    const audio = obtenirAudio();
    if (!audio) return;

    const maintenant = audio.currentTime;

    jouerNote(1000, maintenant, 0.07, 0.06);
    jouerNote(700, maintenant + 0.16, 0.07, 0.06);
    jouerNote(1000, maintenant + 0.32, 0.07, 0.06);
}

// ==========================================
// SON LORSQU'ON RATE UN CLIC
// ==========================================

function jouerSonErreur() {
    const audio = obtenirAudio();
    if (!audio) return;

    const maintenant = audio.currentTime;

    jouerNote(300, maintenant, 0.16, 0.09);
    jouerNote(180, maintenant + 0.13, 0.22, 0.09);
}

// ==========================================
// SON SPECIAL DE PROGRESSION DU MULTIPLICATEUR
// ==========================================

function jouerSonMultiplicateur(niveau) {
    const audio = obtenirAudio();
    if (!audio) return;

    const maintenant = audio.currentTime;

    const notes = {
        2: [523, 659],
        3: [659, 784, 988],
        4: [784, 988, 1175],
        5: [880, 1109, 1318, 1568]
    };

    const progression = notes[niveau];
    if (!progression) return;

    progression.forEach(function(frequence, index) {
        jouerNote(
            frequence,
            maintenant + index * 0.12,
            0.2,
            0.09
        );
    });
}

// ==========================================
// SON DE PERTE DU MULTIPLICATEUR
// ==========================================

function jouerSonPerteMultiplicateur(niveau) {
    const audio = obtenirAudio();
    if (!audio) return;

    const maintenant = audio.currentTime;

    const notes = [880, 660, 440, 330, 220];
    const nombreNotes = Math.min(5, niveau);

    for (let i = 0; i < nombreNotes; i++) {
        jouerNote(
            notes[i],
            maintenant + i * 0.11,
            0.16,
            0.1
        );
    }
}

// ==========================================
// SON SPECIAL DE DEBLOCAGE D'UN COEUR
// ==========================================

function jouerSonCoeurPalier() {
    const audio = obtenirAudio();
    if (!audio) return;

    const maintenant = audio.currentTime;

    jouerNote(659, maintenant, 0.16, 0.08);
    jouerNote(784, maintenant + 0.12, 0.16, 0.08);
    jouerNote(988, maintenant + 0.24, 0.2, 0.09);
    jouerNote(1318, maintenant + 0.38, 0.3, 0.1);
}

// ==========================================
// SON D'EXPLOSION D'UNE BOMBE
// ==========================================

function jouerSonExplosion() {
    const audio = obtenirAudio();
    if (!audio) return;

    const maintenant = audio.currentTime;
    const duree = 0.45;

    const buffer = audio.createBuffer(
        1,
        Math.floor(audio.sampleRate * duree),
        audio.sampleRate
    );

    const donnees = buffer.getChannelData(0);

    for (let i = 0; i < donnees.length; i++) {
        const progression = i / donnees.length;
        donnees[i] = (Math.random() * 2 - 1) * (1 - progression);
    }

    const source = audio.createBufferSource();
    const filtre = audio.createBiquadFilter();
    const gain = audio.createGain();

    source.buffer = buffer;

    filtre.type = "lowpass";
    filtre.frequency.setValueAtTime(1100, maintenant);
    filtre.frequency.exponentialRampToValueAtTime(90, maintenant + duree);

    gain.gain.setValueAtTime(0.35, maintenant);
    gain.gain.exponentialRampToValueAtTime(0.001, maintenant + duree);

    source.connect(filtre);
    filtre.connect(gain);
    gain.connect(audio.destination);

    source.start(maintenant);

    const oscillateur = audio.createOscillator();
    const volume = audio.createGain();

    oscillateur.type = "sine";
    oscillateur.frequency.setValueAtTime(120, maintenant);
    oscillateur.frequency.exponentialRampToValueAtTime(35, maintenant + 0.3);

    volume.gain.setValueAtTime(0.35, maintenant);
    volume.gain.exponentialRampToValueAtTime(0.001, maintenant + 0.3);

    oscillateur.connect(volume);
    volume.connect(audio.destination);

    oscillateur.start(maintenant);
    oscillateur.stop(maintenant + 0.3);
}

// ==========================================
// SON DE DEFAITE
// ==========================================

function jouerSonDefaite() {
    const audio = obtenirAudio();
    if (!audio) return;

    const maintenant = audio.currentTime;

    jouerNote(392, maintenant, 0.35, 0.12);
    jouerNote(330, maintenant + 0.25, 0.4, 0.12);
    jouerNote(262, maintenant + 0.55, 0.5, 0.13);
    jouerNote(196, maintenant + 0.95, 0.85, 0.14);
}






