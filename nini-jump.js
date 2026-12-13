/* =========================================================
   NINI ADVENTURES - NINI JUMP
   PROGRESSION ILLIMITÉE - BOSS TOUS LES 100 NIVEAUX

   - Difficulté progressive du niveau 1 à  l'infini
   - Boss aux niveaux 100, 200, 300...
   - Combats de boss de 30 secondes minimum
   - Projectiles et pièges pendant les combats
   - 5 vies au départ
   - Bonus cÅ“urs pour récupérer des vies
   - Difficulté croissante à  chaque palier
   - Plateformes de plus en plus petites et mobiles
   - Bonus de saut, jetpack et fusée
   - Sauvegarde manuelle
   - Reprise uniquement sur demande
   - Sauvegarde supprimée à la mort
   - Navigation compatible avec navigation-jeux.js
   - Design, couleurs et personnage conservés
========================================================= */


/* =========================================================
   1. CONFIGURATION
========================================================= */

const jumpCanvas = document.getElementById("canvas-jump");
const jumpCtx = jumpCanvas ? jumpCanvas.getContext("2d") : null;
const jumpCommandesTactiles = document.getElementById("jump-commandes-tactiles");
const jumpMediaTactile = window.matchMedia
    ? window.matchMedia("(pointer: coarse), (hover: none)")
    : null;

const JUMP_LARGEUR = 400;
const JUMP_HAUTEUR_BASE = 600;
const JUMP_HAUTEUR_MAX = 800;
let JUMP_HAUTEUR = JUMP_HAUTEUR_BASE;
let jumpDecalageUI = 0;

const JUMP_BOUTONS_PAUSE = {
    reprendre: { x: 80, y: 260, largeur: 240, hauteur: 44 },
    sauvegarder: { x: 80, y: 315, largeur: 240, hauteur: 44 },
    recommencer: { x: 80, y: 370, largeur: 240, hauteur: 44 }
};
const JUMP_BOUTONS_FIN = {
    rejouer: { x: 75, y: 450, largeur: 250, hauteur: 48 },
    quitter: { x: 75, y: 510, largeur: 250, hauteur: 48 }
};

const JUMP_RECORD_CLE = "nini-jump-record";
const JUMP_SAUVEGARDE_CLE = "nini-jump-manual-save-v1";
const JUMP_ANCIENNE_SAUVEGARDE_CLE = "nini-jump-progression-v4";

let JUMP_POSITION_JOUEUR = 300;

const JUMP_LONGUEUR_DEPART = 850;
const JUMP_AUGMENTATION_LONGUEUR = 35;

const JUMP_VIES_MAX = 5;
const JUMP_VIES_DEPART = 5;

const JUMP_PHYSIQUE = {
    gravite: 0.42,
    saut: -11,
    vitesse: 5.2
};

const JUMP_COULEURS = {
    fondHaut: "#292044",
    fondBas: "#171329",
    plateforme: "#7ce6a0",
    mobile: "#64c9ff",
    blanc: "#ffffff",
    rose: "#ff75c8",
    violet: "#a78bfa",
    or: "#ffd166",
    rouge: "#ff647c"
};


/* =========================================================
   2. ÉTAT DU JEU
========================================================= */

let jumpEtat = "menu";
let jumpAnimation = null;
let jumpDerniereFrame = 0;

let jumpJoueur = null;
let jumpPlateformes = [];
let jumpBoss = null;
let jumpBossProjectiles = [];
let jumpProjectilesJoueur = [];
let jumpBossTermines = 0;
let jumpTutorielActif = false;
let jumpTutorielPhase = "plateformes";
let jumpTutorielSauts = 0;
let jumpTutorielMonstreLance = false;
let jumpTutorielAttenteDirection = false;
let jumpTutorielDirectionSuivante = 0;

// SYSTÈME DE MONSTRES
let jumpMonstres = [];
let jumpTempsApparitionMonstre = 0;
let jumpIdentifiantMonstre = 0;
let jumpParticulesMonstre = [];

let jumpCamera = 0;
let jumpCameraFigee = false;
let jumpPositionDepart = 430;
let jumpMeilleurePositionY = 430;

let jumpHauteurMax = 0;
let jumpScore = 0;
let jumpScoreBonus = 0;
let jumpRecord = 0;

let jumpNiveau = 1;
let jumpDifficulte = 1;

let jumpVies = JUMP_VIES_DEPART;
let jumpInvulnerabilite = 0;

let jumpJetpackTemps = 0;
let jumpFuseeTemps = 0;

let jumpEffetMessage = "";
let jumpEffetMessageTemps = 0;
let jumpPauseSauvegardeMessage = "";

let jumpCompteARebours = 0;
let jumpDernierNombre = 0;

let jumpAudio = null;
let jumpAudioPropulsion = null;

// CÉLÉBRATION DES PALIERS
let jumpCelebrationNiveau = 0;
let jumpCelebrationDebut = 0;

let jumpTouches = {
    gauche: false,
    droite: false
};

let jumpPointeurActif = null;
let jumpPointeurMenu = null;
let jumpActivationMenu = null;

function jumpAfficherAideBossTutoriel(afficher) {
    const panneau = document.getElementById("jump-boss-help");
    if (panneau) panneau.hidden = !afficher;
}


/* =========================================================
   3. FIN D'UN BOSS
========================================================= */

function jumpTerminerBoss() {
    if (!jumpBoss || !jumpJoueur) return;

    const niveauVaincu = jumpBoss.niveau;

    // Arrêt du boss et suppression de ses projectiles.
    jumpBoss = null;
    jumpBossProjectiles = [];
    jumpProjectilesJoueur = [];

    // Nettoyage des monstres classiques.
    jumpMonstres = [];
    jumpTempsApparitionMonstre = 0;

    /* -----------------------------------------------------
       1. RÉCOMPENSES DU BOSS
    ----------------------------------------------------- */

    jumpBossTermines++;

    jumpScoreBonus += 1000 + jumpBossTermines * 250;
    jumpActualiserScore();

    jumpVies = Math.min(
        JUMP_VIES_MAX,
        jumpVies + 1
    );

    jumpAfficherEffet("BOSS VAINCU ! +1 VIE");

    jumpSon(880, 0.25, "triangle");
    setTimeout(() => jumpSon(1100, 0.3, "triangle"), 150);
    setTimeout(() => jumpSon(1320, 0.4, "triangle"), 300);

    if (jumpTutorielActif && jumpTutorielPhase === "boss") {
        jumpAfficherAideBossTutoriel(false);
        jumpTutorielPhase = "termine";
        jumpEtat = "tutorialComplete";
        jumpArreterSonPropulsion();
        jumpTutorielAttenteDirection = false;
        jumpTouches.gauche = false;
        jumpTouches.droite = false;
        jumpAfficherEffet("TUTORIEL TERMINÉ !");
        return;
    }

    /* -----------------------------------------------------
       2. PASSAGE AU NIVEAU SUIVANT
    ----------------------------------------------------- */

    jumpNiveau = niveauVaincu + 1;
    jumpDifficulte = jumpNiveau;

    /* -----------------------------------------------------
       3. CRÉATION DE LA PLATEFORME DE DÉPART
    ----------------------------------------------------- */

    jumpPlateformes = [];

    const largeurDepart = 120;

    const xDepart = Math.max(
        0,
        Math.min(
            JUMP_LARGEUR - largeurDepart,
            jumpJoueur.x +
                jumpJoueur.largeur / 2 -
                largeurDepart / 2
        )
    );

    // Plateforme placée sous Nini.
    const depart = {
        x: xDepart,
        y: jumpJoueur.y + jumpJoueur.hauteur,

        largeur: largeurDepart,
        hauteur: 14,

        type: "normale",
        direction: 1,
        vitesse: 0,
        bonus: null
    };

    jumpPlateformes.push(depart);

    /* -----------------------------------------------------
       4. POSITIONNEMENT OBLIGATOIRE DE NINI
    ----------------------------------------------------- */

    // Centrage de Nini sur la plateforme.
    jumpJoueur.x =
        depart.x +
        depart.largeur / 2 -
        jumpJoueur.largeur / 2;

    // Pose exacte sur le dessus de la plateforme.
    jumpJoueur.y =
        depart.y - jumpJoueur.hauteur;

    // Immobilisation verticale pendant le décompte.
    jumpJoueur.vitesseY = 0;

    // Réinitialisation de la caméra.
    jumpCamera =
        jumpJoueur.y - JUMP_POSITION_JOUEUR;
    jumpCameraFigee = false;

    /* -----------------------------------------------------
       5. GÉNÉRATION DES PLATEFORMES SUIVANTES
    ----------------------------------------------------- */

    let precedente = depart;

    for (let i = 0; i < 8; i++) {

        const regles = jumpReglagesDifficulte();

        const ecart =
            regles.ecartMinimum +
            Math.random() * regles.ecartAleatoire;

        const largeur = regles.largeurNormale;

        const x = jumpCalculerXAccessible(
            precedente,
            largeur,
            ecart
        );

        const plateforme = jumpCreerPlateforme(
            precedente.y - ecart,
            {
                x,
                bonus: true,
                mobile: false
            }
        );

        jumpPlateformes.push(plateforme);

        precedente = plateforme;
    }

    /* -----------------------------------------------------
       6. PRÉPARATION DU JETPACK AUTOMATIQUE
    ----------------------------------------------------- */

    // Le jetpack sera disponible dès la reprise du jeu.
    // Son compteur ne diminuera que lorsque le déplacement
    // du joueur sera de nouveau actualisé.
    jumpJetpackTemps = 5000;

    // Nini reste posée sur sa plateforme pendant le décompte.
    jumpJoueur.vitesseY = 0;

    /* -----------------------------------------------------
       7. NOUVEAU DÉCOMPTE
    ----------------------------------------------------- */

    jumpDemarrerDecompte();
}

/* =========================================================
   4. OUTILS
========================================================= */

function jumpNombre(valeur, defaut = 0) {
    const n = Number(valeur);
    return Number.isFinite(n) ? n : defaut;
}

function jumpLimiter(valeur, min, max) {
    return Math.max(min, Math.min(max, valeur));
}

function jumpRectangleArrondi(x, y, largeur, hauteur, rayon) {
    jumpCtx.beginPath();

    if (typeof jumpCtx.roundRect === "function") {
        jumpCtx.roundRect(x, y, largeur, hauteur, rayon);
    } else {
        jumpCtx.moveTo(x + rayon, y);
        jumpCtx.lineTo(x + largeur - rayon, y);
        jumpCtx.quadraticCurveTo(x + largeur, y, x + largeur, y + rayon);
        jumpCtx.lineTo(x + largeur, y + hauteur - rayon);
        jumpCtx.quadraticCurveTo(x + largeur, y + hauteur, x + largeur - rayon, y + hauteur);
        jumpCtx.lineTo(x + rayon, y + hauteur);
        jumpCtx.quadraticCurveTo(x, y + hauteur, x, y + hauteur - rayon);
        jumpCtx.lineTo(x, y + rayon);
        jumpCtx.quadraticCurveTo(x, y, x + rayon, y);
    }

    jumpCtx.closePath();
}

function jumpTexte(texte, x, y, taille = 18, couleur = "#ffffff", gras = false) {
    jumpCtx.save();
    jumpCtx.font = `${gras ? "bold " : ""}${taille}px Arial`;
    jumpCtx.textAlign = "center";
    jumpCtx.textBaseline = "middle";
    jumpCtx.fillStyle = couleur;
    jumpCtx.fillText(String(texte), x, y);
    jumpCtx.restore();
}

function jumpBoutonGraphique(x, y, largeur, hauteur, texte, couleur) {
    jumpCtx.save();

    jumpCtx.fillStyle = couleur;
    jumpRectangleArrondi(x, y, largeur, hauteur, 12);
    jumpCtx.fill();

    jumpCtx.strokeStyle = "rgba(255,255,255,0.65)";
    jumpCtx.lineWidth = 2;
    jumpRectangleArrondi(x, y, largeur, hauteur, 12);
    jumpCtx.stroke();

    jumpTexte(texte, x + largeur / 2, y + hauteur / 2, 16, "#ffffff", true);

    jumpCtx.restore();
}

/* =========================================================
   5. NIVEAUX ET DIFFICULTÉ
========================================================= */

// Mémorise le dernier niveau.
let jumpAncienNiveau = 1;


/* ---------------------------------------------------------
   LONGUEUR DES NIVEAUX
--------------------------------------------------------- */

function jumpLongueurNiveau(niveau) {
    const depart = JUMP_LONGUEUR_DEPART * 0.60;
    const augmentation = JUMP_AUGMENTATION_LONGUEUR * 1.20;

    return depart + (niveau - 1) * augmentation;
}


function jumpHauteurPourNiveau(niveau) {
    const depart = JUMP_LONGUEUR_DEPART * 0.60;
    const augmentation = JUMP_AUGMENTATION_LONGUEUR * 1.20;

    const n = Math.max(0, niveau - 1);

    return (
        n * depart +
        (augmentation * n * (n - 1)) / 2
    );
}


/* ---------------------------------------------------------
   CALCUL DU NIVEAU ACTUEL
--------------------------------------------------------- */

function jumpCalculerNiveau() {
    const prochainBoss = (jumpBossTermines + 1) * 100;

    if (jumpBoss) {
        jumpNiveau = jumpBoss.niveau;
        jumpDifficulte = jumpNiveau;
        return;
    }

    let niveau = 1;

    while (
        niveau < prochainBoss &&
        jumpHauteurMax >= jumpHauteurPourNiveau(niveau + 1)
    ) {
        niveau++;
    }

    jumpNiveau = niveau;
    jumpDifficulte = niveau;

    if (niveau !== jumpAncienNiveau) {
        const ancienNiveau = jumpAncienNiveau;

        jumpAncienNiveau = niveau;

        // Son de changement de niveau.
        jumpSon(
            650 + (niveau % 10) * 45,
            0.16,
            "triangle"
        );

        // Son spécial tous les 10 niveaux.
        if (niveau % 10 === 0) {
            jumpSon(1050, 0.25, "triangle");
        }

        // CÉLÉBRATIONS AUX PALIERS DE 50.
        // Les niveaux boss 100, 200, 300... sont exclus.
        for (
            let palier = Math.floor(ancienNiveau / 50) * 50 + 50;
            palier <= niveau;
            palier += 50
        ) {
            if (palier % 100 !== 0) {
                jumpDeclencherCelebration(palier);
            }
        }

    }
}


/* ---------------------------------------------------------
   PROGRESSION DANS LE NIVEAU
--------------------------------------------------------- */

function jumpProgressionNiveau() {
    if (jumpBoss) return 100;

    const debut = jumpHauteurPourNiveau(jumpNiveau);
    const fin = jumpHauteurPourNiveau(jumpNiveau + 1);

    if (fin <= debut) return 0;

    return Math.max(
        0,
        Math.min(
            100,
            ((jumpHauteurMax - debut) / (fin - debut)) * 100
        )
    );
}


/* ---------------------------------------------------------
   NOM DE LA DIFFICULTÉ
--------------------------------------------------------- */

function jumpNomDifficulte(niveau = jumpNiveau) {
    const niveauCycle = ((niveau - 1) % 100) + 1;

    if (niveauCycle >= 100) return "BOSS";

    if (niveauCycle <= 20) return "FACILE";
    if (niveauCycle <= 40) return "NORMAL";
    if (niveauCycle <= 60) return "DIFFICILE";
    if (niveauCycle <= 80) return "EXTRÊME";

    return "PRO";
}


/* ---------------------------------------------------------
   RÉGLAGES PROGRESSIFS DE DIFFICULTÉ
--------------------------------------------------------- */

function jumpReglagesDifficulte(niveau = jumpNiveau) {
    const niveauCycle = ((niveau - 1) % 100) + 1;
    const niveauEffectif = Math.min(niveauCycle, 99);

    // Progression générale.
    const palier = Math.floor((niveauEffectif - 1) / 10);

    const progressionPalier =
        ((niveauEffectif - 1) % 10) / 9;

    const progression = jumpLimiter(
        (palier + progressionPalier) / 9,
        0,
        1
    );

    /* DISTANCE ENTRE LES PLATEFORMES */

    let ecartMinimum;
    let ecartAleatoire;

    if (niveauEffectif <= 50) {
        const progressionSaut =
            (niveauEffectif - 1) / 49;

        ecartMinimum = 56 + progressionSaut * 2;
        ecartAleatoire = 2;

    } else {
        const progressionSaut =
            (niveauEffectif - 51) / 48;

        ecartMinimum = 62 + progressionSaut * 56;
        ecartAleatoire = 2;
    }

    /* AUTRES PARAMÈTRES */

    const chanceBonus =
        0.32 - progression * 0.23;

    const largeurNormale =
        Math.round(90 - progression * 30);

    const largeurMobile =
        Math.round(82 - progression * 25);

    const chanceMobile =
        0.09 + progression * 0.35;

    const vitesseMobile =
        0.65 + progression * 0.85;

    const vitesseJoueur = 5.2;

    const chancePiege =
        0.01 + progression * 0.06;

    return {
        progression,
        ecartMinimum,
        ecartAleatoire,
        chanceBonus,
        largeurNormale,
        largeurMobile,
        chanceMobile,
        vitesseMobile,
        vitesseJoueur,
        chancePiege
    };
}


/* =========================================================
   6. SAUVEGARDE ET RECORD
========================================================= */

function jumpChargerRecord() {
    try {
        jumpRecord = Math.max(
            0,
            Number(localStorage.getItem(JUMP_RECORD_CLE)) || 0
        );
    } catch (e) {
        jumpRecord = 0;
    }
}

function jumpSauvegarderRecord() {
    if (jumpTutorielActif) return;

    if (jumpScore > jumpRecord) {
        jumpRecord = jumpScore;

        try {
            localStorage.setItem(JUMP_RECORD_CLE, String(jumpRecord));
        } catch (e) {
            console.warn("Impossible de sauvegarder le record.");
        }
    }
}

function jumpConstruireSauvegarde() {
    if (!jumpJoueur || !jumpPlateformes.length) return null;

    return {
        version: 4,

        joueur: { ...jumpJoueur },

        plateformes: jumpPlateformes.map(p => ({
            ...p,
            bonus: p.bonus ? { ...p.bonus } : null
        })),

        camera: jumpCamera,
        cameraFigee: jumpCameraFigee,
        positionDepart: jumpPositionDepart,
        meilleurePositionY: jumpMeilleurePositionY,

        hauteur: jumpHauteurMax,
        score: jumpScore,
        scoreBonus: jumpScoreBonus,

        niveau: jumpNiveau,
        difficulte: jumpDifficulte,

        vies: jumpVies,
        bossTermines: jumpBossTermines,

        boss: jumpBoss ? {
            ...jumpBoss,
            plateforme: { ...jumpBoss.plateforme }
        } : null,

        bossProjectiles: jumpBossProjectiles.map(p => ({ ...p })),

        jetpackTemps: jumpJetpackTemps,
        fuseeTemps: jumpFuseeTemps,

        effetMessage: jumpEffetMessage,
        effetMessageTemps: jumpEffetMessageTemps
    };
}

function jumpSauvegarderProgression() {
    if (
        jumpTutorielActif ||
        jumpEtat !== "paused" ||
        jumpVies <= 0 ||
        !jumpJoueur ||
        !jumpPlateformes.length
    ) {
        return false;
    }

    const sauvegarde = jumpConstruireSauvegarde();
    if (!sauvegarde) return false;

    try {
        localStorage.setItem(
            JUMP_SAUVEGARDE_CLE,
            JSON.stringify(sauvegarde)
        );
        return true;
    } catch (e) {
        console.warn("Impossible de sauvegarder Nini Jump :", e);
        return false;
    }
}

function jumpProgressionManuelleDisponible() {
    try {
        const texte = localStorage.getItem(JUMP_SAUVEGARDE_CLE);
        if (!texte) return false;

        const sauvegarde = JSON.parse(texte);
        return !!sauvegarde &&
            sauvegarde.version === 4 &&
            !!sauvegarde.joueur &&
            Array.isArray(sauvegarde.plateformes) &&
            sauvegarde.plateformes.length > 0;
    } catch (e) {
        console.warn("Sauvegarde Nini Jump illisible :", e);
        return false;
    }
}

function jumpActualiserMenu() {
    const boutonReprendre = document.getElementById(
        "jump-reprendre-sauvegarde"
    );
    const libelleDemarrer = document.getElementById(
        "jump-demarrer-libelle"
    );
    const sauvegardeDisponible = jumpProgressionManuelleDisponible();

    if (boutonReprendre) {
        boutonReprendre.hidden = !sauvegardeDisponible;
    }

    if (libelleDemarrer) {
        libelleDemarrer.textContent = sauvegardeDisponible
            ? "Nouvelle partie"
            : "Commencer l’ascension";
    }
}

function jumpAfficherMenu() {
    jumpEtat = "menu";
    jumpParticulesMonstre = [];
    jumpArreterSonPropulsion();
    jumpTutorielActif = false;
    jumpTutorielPhase = "plateformes";
    jumpTutorielSauts = 0;
    jumpTutorielMonstreLance = false;
    jumpTutorielAttenteDirection = false;
    jumpTutorielDirectionSuivante = 0;

    const message = document.getElementById("jump-message");
    if (message) message.style.display = "";

    jumpActualiserMenu();
    jumpDessiner();
}

function jumpChargerProgression() {
    try {
        const texte = localStorage.getItem(JUMP_SAUVEGARDE_CLE);
        if (!texte) return false;

        const s = JSON.parse(texte);

        if (
            !s ||
            s.version !== 4 ||
            !s.joueur ||
            !Array.isArray(s.plateformes) ||
            !s.plateformes.length
        ) {
            return false;
        }

        jumpJoueur = { ...s.joueur };

        jumpPlateformes = s.plateformes.map(p => ({
            ...p,
            bonus: p.bonus ? { ...p.bonus } : null
        }));

        jumpCamera = jumpNombre(s.camera);
        jumpCameraFigee = s.cameraFigee === true;
        jumpPositionDepart = jumpNombre(s.positionDepart, 430);
        jumpMeilleurePositionY = jumpNombre(
            s.meilleurePositionY,
            jumpPositionDepart
        );

        jumpHauteurMax = Math.max(0, jumpNombre(s.hauteur));
        jumpScore = Math.max(0, jumpNombre(s.score));
        jumpScoreBonus = Math.max(0, jumpNombre(s.scoreBonus));

        jumpVies = jumpLimiter(
            Math.floor(jumpNombre(s.vies, JUMP_VIES_DEPART)),
            0,
            JUMP_VIES_MAX
        );

        jumpBossTermines = Math.max(
            0,
            Math.floor(jumpNombre(s.bossTermines))
        );

        jumpBoss = s.boss ? {
            ...s.boss,
            plateforme: { ...s.boss.plateforme }
        } : null;

        jumpBossProjectiles = Array.isArray(s.bossProjectiles)
            ? s.bossProjectiles.map(p => ({ ...p }))
            : [];

        jumpNiveau = Math.max(1, Math.floor(jumpNombre(s.niveau, 1)));
        jumpDifficulte = jumpNiveau;
        jumpAncienNiveau = jumpNiveau;

        jumpJetpackTemps = Math.max(0, jumpNombre(s.jetpackTemps));
        jumpFuseeTemps = Math.max(0, jumpNombre(s.fuseeTemps));

        jumpEffetMessage = s.effetMessage || "";
        jumpEffetMessageTemps = jumpNombre(s.effetMessageTemps);
        jumpParticulesMonstre = [];

        return true;

    } catch (e) {
        console.warn("Sauvegarde Nini Jump illisible :", e);
        return false;
    }
}

function jumpEffacerProgression() {
    try {
        localStorage.removeItem(JUMP_SAUVEGARDE_CLE);
        localStorage.removeItem(JUMP_ANCIENNE_SAUVEGARDE_CLE);
    } catch (e) {
        console.warn("Impossible d'effacer la sauvegarde.");
    }
}

/* =========================================================
   7. AUDIO
========================================================= */

function jumpInitialiserAudio() {
    if (!jumpAudio) {
        const AudioContextClasse =
            window.AudioContext || window.webkitAudioContext;

        if (AudioContextClasse) {
            jumpAudio = new AudioContextClasse();
        }
    }

    if (jumpAudio && jumpAudio.state === "suspended") {
        jumpAudio.resume().catch(() => {});
    }
}


function jumpSon(frequence, duree, type = "sine", volume = 0.06) {
    if (!jumpAudio) return;

    try {
        const oscillateur = jumpAudio.createOscillator();
        const gain = jumpAudio.createGain();

        oscillateur.type = type;

        oscillateur.frequency.setValueAtTime(
            frequence,
            jumpAudio.currentTime
        );

        gain.gain.setValueAtTime(volume, jumpAudio.currentTime);

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            jumpAudio.currentTime + duree
        );

        oscillateur.connect(gain);
        gain.connect(jumpAudio.destination);

        oscillateur.start();
        oscillateur.stop(jumpAudio.currentTime + duree);

    } catch (e) {}
}


/* ---------------------------------------------------------
   SONS EXISTANTS
--------------------------------------------------------- */

function jumpSonSaut() {
    const frequences = [105, 210, 420, 840, 1680];
    jumpSon(frequences[Math.floor(Math.random() * frequences.length)], 0.12);
}

function jumpSonClaque() {
    if (!jumpAudio ||
        (typeof window.obtenirEtatSonNini === "function" && !window.obtenirEtatSonNini())) return;

    const duree = 0.12;
    const maintenant = jumpAudio.currentTime;
    const buffer = jumpAudio.createBuffer(1, Math.ceil(jumpAudio.sampleRate * duree), jumpAudio.sampleRate);
    const donnees = buffer.getChannelData(0);
    for (let i = 0; i < donnees.length; i++) {
        donnees[i] = Math.random() * 2 - 1;
    }

    const source = jumpAudio.createBufferSource();
    const filtre = jumpAudio.createBiquadFilter();
    const gain = jumpAudio.createGain();
    source.buffer = buffer;
    filtre.type = "bandpass";
    filtre.frequency.setValueAtTime(1200, maintenant);
    filtre.Q.setValueAtTime(0.7, maintenant);
    gain.gain.setValueAtTime(0.18, maintenant);
    gain.gain.exponentialRampToValueAtTime(0.001, maintenant + duree);
    source.connect(filtre);
    filtre.connect(gain);
    gain.connect(jumpAudio.destination);
    source.onended = () => {
        source.disconnect();
        filtre.disconnect();
        gain.disconnect();
    };
    source.start(maintenant);
    source.stop(maintenant + duree);
}

function jumpSonRessort() {
    if (!jumpAudio) return;

    const maintenant = jumpAudio.currentTime;
    const oscillateur = jumpAudio.createOscillator();
    const gain = jumpAudio.createGain();

    oscillateur.type = "triangle";
    oscillateur.frequency.setValueAtTime(180, maintenant);
    oscillateur.frequency.exponentialRampToValueAtTime(720, maintenant + 0.08);
    oscillateur.frequency.exponentialRampToValueAtTime(260, maintenant + 0.3);
    gain.gain.setValueAtTime(0.001, maintenant);
    gain.gain.linearRampToValueAtTime(0.06, maintenant + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, maintenant + 0.3);

    oscillateur.connect(gain);
    gain.connect(jumpAudio.destination);
    oscillateur.onended = () => {
        oscillateur.disconnect();
        gain.disconnect();
    };
    oscillateur.start(maintenant);
    oscillateur.stop(maintenant + 0.3);
}

function jumpArreterSonPropulsion() {
    if (!jumpAudioPropulsion) return;

    const { source, gain } = jumpAudioPropulsion;
    const maintenant = jumpAudio.currentTime;
    gain.gain.cancelScheduledValues(maintenant);
    gain.gain.setValueAtTime(gain.gain.value, maintenant);
    gain.gain.linearRampToValueAtTime(0, maintenant + 0.05);
    source.stop(maintenant + 0.05);
    jumpAudioPropulsion = null;
}

function jumpActualiserSonPropulsion() {
    const type = jumpEtat === "playing" && !document.hidden &&
        !(jumpTutorielActif && jumpTutorielAttenteDirection)
        ? (jumpJetpackTemps > 0 ? "jetpack" : jumpFuseeTemps > 0 ? "fusee" : null)
        : null;

    if (jumpAudioPropulsion && jumpAudioPropulsion.type === type) return;
    jumpArreterSonPropulsion();
    if (!type || !jumpAudio) return;

    const buffer = jumpAudio.createBuffer(1, jumpAudio.sampleRate, jumpAudio.sampleRate);
    const donnees = buffer.getChannelData(0);
    for (let i = 0; i < donnees.length; i++) {
        donnees[i] = Math.random() * 2 - 1;
    }

    const source = jumpAudio.createBufferSource();
    const filtre = jumpAudio.createBiquadFilter();
    const gain = jumpAudio.createGain();
    const maintenant = jumpAudio.currentTime;
    source.buffer = buffer;
    source.loop = true;
    filtre.type = "lowpass";
    filtre.frequency.setValueAtTime(type === "jetpack" ? 1300 : 500, maintenant);
    gain.gain.setValueAtTime(0, maintenant);
    gain.gain.linearRampToValueAtTime(type === "jetpack" ? 0.065 : 0.12, maintenant + 0.05);
    source.connect(filtre);
    filtre.connect(gain);
    gain.connect(jumpAudio.destination);
    source.onended = () => {
        source.disconnect();
        filtre.disconnect();
        gain.disconnect();
    };
    source.start(maintenant);
    jumpAudioPropulsion = { type, source, gain };
}

function jumpVisibiliteChangee() {
    if (document.hidden) jumpArreterSonPropulsion();
}


function jumpSonBonus() {
    jumpSon(850, 0.2, "triangle");
    setTimeout(() => jumpSon(1150, 0.18, "triangle"), 90);
}


function jumpSonFin() {
    jumpSon(160, 0.45, "triangle");
}


/* ---------------------------------------------------------
   APPLAUDISSEMENTS DE CÉLÉBRATION
--------------------------------------------------------- */

function jumpSonApplaudissements() {
    if (!jumpAudio) return;

    try {
        const duree = 2;
        const maintenant = jumpAudio.currentTime;

        const nombreEchantillons = Math.floor(
            jumpAudio.sampleRate * duree
        );

        const buffer = jumpAudio.createBuffer(
            1,
            nombreEchantillons,
            jumpAudio.sampleRate
        );

        const donnees = buffer.getChannelData(0);

        // Bruit aléatoire utilisé pour imiter les claquements.
        for (let i = 0; i < nombreEchantillons; i++) {
            donnees[i] = Math.random() * 2 - 1;
        }

        const source = jumpAudio.createBufferSource();
        const filtre = jumpAudio.createBiquadFilter();
        const gain = jumpAudio.createGain();

        source.buffer = buffer;

        filtre.type = "bandpass";
        filtre.frequency.value = 1500;
        filtre.Q.value = 0.8;

        gain.gain.setValueAtTime(0, maintenant);

        // Série de claquements rapprochés.
        for (let i = 0; i < 22; i++) {
            const debut = maintenant + i * 0.085;
            const volume = 0.10 + Math.random() * 0.12;

            gain.gain.setValueAtTime(0, debut);

            gain.gain.linearRampToValueAtTime(
                volume,
                debut + 0.012
            );

            gain.gain.setValueAtTime(
                volume,
                debut + 0.035
            );

            gain.gain.linearRampToValueAtTime(
                0,
                debut + 0.075
            );
        }

        source.connect(filtre);
        filtre.connect(gain);
        gain.connect(jumpAudio.destination);

        source.start(maintenant);
        source.stop(maintenant + duree);

    } catch (e) {}
}


/* ---------------------------------------------------------
   DÉCLENCHEMENT D'UNE CÉLÉBRATION
--------------------------------------------------------- */

function jumpDeclencherCelebration(niveau) {
    jumpCelebrationNiveau = niveau;
    jumpCelebrationDebut = performance.now();

    jumpSonApplaudissements();
}

/* =========================================================
   8. BONUS
========================================================= */

const JUMP_TYPES_BONUS = [
    {
        type: "ressort",
        symbole: "⭐",
        nom: "Super saut",
        couleur: "#ffd166"
    },
    {
        type: "jetpack",
        symbole: "š€",
        nom: "Jetpack",
        couleur: "#64c9ff"
    },
    {
        type: "fusee",
        symbole: "🚀",
        nom: "Fusée",
        couleur: "#ff75c8"
    },
    {
        type: "coeur",
        symbole: "❤️",
        nom: "Vie supplémentaire",
        couleur: "#ff647c"
    }
];


function jumpCreerBonus() {
    const progression = jumpLimiter(
        (jumpNiveau - 1) / 400,
        0,
        1
    );

    // Les cÅ“urs restent plus rares que les autres bonus.
    const chanceCoeur = Math.max(
        0.01,
        0.035 - progression * 0.025
    );

    let modele;

    if (Math.random() < chanceCoeur) {
        modele = JUMP_TYPES_BONUS[3];

    } else {
        const autres = JUMP_TYPES_BONUS.slice(0, 3);

        modele = autres[
            Math.floor(Math.random() * autres.length)
        ];
    }

    return {
        type: modele.type,
        symbole: modele.symbole,
        nom: modele.nom,
        couleur: modele.couleur,
        utilise: false
    };
}


function jumpAfficherEffet(message) {
    jumpEffetMessage = message;
    jumpEffetMessageTemps = 1100;
}


function jumpActiverBonus(plateforme) {
    if (!plateforme || !plateforme.bonus || plateforme.bonus.utilise) {
        return;
    }

    const bonus = plateforme.bonus;

    bonus.utilise = true;
    plateforme.bonus = null;

    if (bonus.type === "coeur") {
        if (jumpVies < JUMP_VIES_MAX) {
            jumpVies++;
            jumpAfficherEffet("+1 VIE !");
            jumpScoreBonus += 100;
        } else {
            jumpAfficherEffet("VIES AU MAXIMUM !");
            jumpScoreBonus += 50;
        }

    } else if (bonus.type === "ressort") {
        jumpJoueur.vitesseY = -19;
        jumpScoreBonus += 100;
        jumpAfficherEffet("SUPER SAUT !");

    } else if (bonus.type === "jetpack") {
        // Jetpack rapide pendant 3 secondes.
        jumpJetpackTemps = 3000;
        jumpJoueur.vitesseY = -20;
        jumpScoreBonus += 150;
        jumpAfficherEffet("JETPACK !");

    } else if (bonus.type === "fusee") {
        // Fusée ULTRA SPEED pendant 3 secondes.
        jumpFuseeTemps = 3000;
        jumpJoueur.vitesseY = -45;
        jumpScoreBonus += 200;
        jumpAfficherEffet("FUSÉE !");
    }

    if (bonus.type === "ressort") {
        jumpSonRessort();
    } else {
        jumpSonBonus();
    }
    jumpActualiserSonPropulsion();
    jumpActualiserScore();
}

/* =========================================================
   9. JOUEUR ET PLATEFORMES
========================================================= */


/* =========================================================
   CRÉATION DU JOUEUR
========================================================= */

function jumpCreerJoueur() {
    return {
        x: 178,
        y: jumpPositionDepart,
        largeur: 44,
        hauteur: 50,
        vitesseX: 0,
        vitesseY: -10,
        direction: 1,
        animation: 0
    };
}


/* =========================================================
   TEMPS AVANT DE RETOMBER SUR UNE PLATEFORME
========================================================= */

function jumpTempsPourMonter(ecart) {
    const discriminant = Math.max(
        0,
        121 - 0.84 * ecart
    );

    return (11 + Math.sqrt(discriminant)) / 0.42;
}


/* =========================================================
   CRÉATION DES PLATEFORMES
========================================================= */

function jumpCreerPlateforme(y, options = {}) {
    const regles = jumpReglagesDifficulte();

    const mobile = options.mobile === true;

    const largeur = mobile
        ? regles.largeurMobile
        : regles.largeurNormale;

    const bonusPossible =
        options.bonus !== false &&
        Math.random() < regles.chanceBonus;

    return {
        x: jumpNombre(
            options.x,
            Math.random() * (JUMP_LARGEUR - largeur)
        ),

        y,
        largeur,
        hauteur: 14,

        type: mobile ? "mobile" : "normale",

        direction: options.direction ||
            (Math.random() > 0.5 ? 1 : -1),

        vitesse: mobile ? regles.vitesseMobile : 0,

        bonus: bonusPossible ? jumpCreerBonus() : null
    };
}


/* =========================================================
   POSITIONNEMENT PROGRESSIF DES PLATEFORMES
========================================================= */

function jumpCalculerXAccessible(ancienne, largeur, ecart) {

    // Centre de la plateforme précédente.
    const ancienCentre =
        ancienne.x + ancienne.largeur / 2;

    // Niveau actuel.
    const niveau = jumpLimiter(
        jumpNiveau || 1,
        1,
        99
    );

    let deplacementMax;

    /*
       NIVEAUX 1 À 50

       Progression douce pour conserver
       la possibilité de sauter une plateforme.
    */

    if (niveau <= 50) {
        const progression = (niveau - 1) / 49;

        deplacementMax = 8 + progression * 24;
    }

    /*
       NIVEAUX 51 À 99

       Les plateformes commencent à  beaucoup
       plus changer de position.
    */

    else {
        const progression = (niveau - 51) / 48;

        deplacementMax = 34 + progression * 76;
    }

    /*
       SÉCURITÉ DE SAUT

       On limite le déplacement horizontal
       en fonction du temps disponible en l'air.
    */

    const regles = jumpReglagesDifficulte();

    const tempsDisponible = jumpTempsPourMonter(ecart);

    const porteeHorizontale =
        tempsDisponible *
        regles.vitesseJoueur *
        0.55;

    deplacementMax = Math.min(
        deplacementMax,
        porteeHorizontale
    );

    /*
       On impose un décalage minimum pour éviter
       que les plateformes restent toujours alignées.
    */

    const deplacementMin = deplacementMax * 0.35;

    /*
       DISTANCE DISPONIBLE À GAUCHE ET À DROITE

       On empêche les plateformes de sortir du terrain.
    */

    const espaceGauche = Math.max(
        0,
        ancienCentre - largeur / 2
    );

    const espaceDroite = Math.max(
        0,
        JUMP_LARGEUR - largeur / 2 - ancienCentre
    );

    /*
       CHOIX DU SENS

       On privilégie le côté qui permet
       un déplacement suffisamment important.
    */

    let direction;

    if (espaceGauche < deplacementMin) {
        direction = 1;
    } else if (espaceDroite < deplacementMin) {
        direction = -1;
    } else {
        direction = Math.random() < 0.5 ? -1 : 1;
    }

    const espaceDisponible = direction < 0
        ? espaceGauche
        : espaceDroite;

    const deplacementPossible = Math.min(
        deplacementMax,
        espaceDisponible
    );

    const deplacementMinimumPossible = Math.min(
        deplacementMin,
        deplacementPossible
    );

    /*
       DÉCALAGE FINAL

       Plus le niveau augmente, plus les plateformes
       peuvent changer de côté.
    */

    const deplacement =
        deplacementMinimumPossible +
        Math.random() *
        (deplacementPossible - deplacementMinimumPossible);

    const centre = ancienCentre + direction * deplacement;

    return jumpLimiter(
        centre - largeur / 2,
        0,
        JUMP_LARGEUR - largeur
    );
}


/* =========================================================
   GÉNÉRATION DES PLATEFORMES DE DÉPART
========================================================= */

function jumpGenererPlateformesInitiales() {
    if (jumpTutorielActif) {
        jumpPlateformes = [
            {
                x: 150, y: 500, largeur: 100, hauteur: 14,
                type: "normale", direction: 1, vitesse: 0, bonus: null
            },
            {
                x: 30, y: 392, largeur: 90, hauteur: 14,
                type: "normale", direction: 1, vitesse: 0, bonus: null,
                tutorielEtape: 1
            },
            {
                x: 240, y: 284, largeur: 90, hauteur: 14,
                type: "normale", direction: 1, vitesse: 0, bonus: null,
                tutorielEtape: 2
            },
            {
                x: 30, y: 176, largeur: 90, hauteur: 14,
                type: "normale", direction: 1, vitesse: 0, bonus: null,
                tutorielEtape: 3
            },
            {
                x: 240, y: 68, largeur: 90, hauteur: 14,
                type: "normale", direction: 1, vitesse: 0, bonus: null,
                tutorielEtape: 4
            }
        ];
        return;
    }

    const depart = [
        {
            x: 150,
            y: 500,
            largeur: 100,
            hauteur: 14,
            type: "normale",
            direction: 1,
            vitesse: 0,
            bonus: null
        },
        {
            x: 155,
            y: 420,
            largeur: 90,
            hauteur: 14,
            type: "normale",
            direction: 1,
            vitesse: 0,
            bonus: null
        }
    ];

    jumpPlateformes = depart;

    let precedente = depart[1];

    // Génération des six premières plateformes.
    for (let i = 0; i < 6; i++) {

        const regles = jumpReglagesDifficulte();

        const ecart =
            regles.ecartMinimum +
            Math.random() * regles.ecartAleatoire;

        const y = precedente.y - ecart;

        const largeur = regles.largeurNormale;

        const x = jumpCalculerXAccessible(
            precedente,
            largeur,
            ecart
        );

        const plateforme = jumpCreerPlateforme(y, {
            x,
            mobile: false,
            bonus: true
        });

        jumpPlateformes.push(plateforme);

        precedente = plateforme;
    }
}

/* =========================================================
   10. NOUVELLE PARTIE / DÉCOMPTE / PAUSE
========================================================= */

function jumpNouvellePartie(options = {}) {
    if (!jumpCanvas || !jumpCtx) return;

    jumpAnnulerAnimation();
    jumpInitialiserAudio();
    jumpAfficherAideBossTutoriel(false);
    jumpTutorielActif = options.tutoriel === true;
    jumpTutorielPhase = "plateformes";
    jumpTutorielSauts = 0;
    jumpTutorielMonstreLance = false;
    jumpTutorielAttenteDirection = false;
    jumpTutorielDirectionSuivante = 0;

    jumpPositionDepart = 430;
    jumpMeilleurePositionY = jumpPositionDepart;

    jumpHauteurMax = 0;
    jumpScore = 0;
    jumpScoreBonus = 0;

    jumpNiveau = 1;
    jumpAncienNiveau = 1;
    jumpDifficulte = 1;

    jumpVies = JUMP_VIES_DEPART;
    jumpInvulnerabilite = 0;

    jumpBoss = null;
    jumpBossProjectiles = [];
    jumpProjectilesJoueur = [];
    jumpBossTermines = 0;

    // RÉINITIALISATION DES MONSTRES
    jumpMonstres = [];
    jumpTempsApparitionMonstre = 0;
    jumpIdentifiantMonstre = 0;
    jumpParticulesMonstre = [];

    jumpJetpackTemps = 0;
    jumpFuseeTemps = 0;

    jumpEffetMessage = "";
    jumpEffetMessageTemps = 0;

    // Réinitialisation de la célébration.
    jumpCelebrationNiveau = 0;
    jumpCelebrationDebut = 0;

    jumpCamera = 0;
    jumpCameraFigee = false;
    jumpPauseSauvegardeMessage = "";

    jumpTouches.gauche = false;
    jumpTouches.droite = false;

    jumpJoueur = jumpCreerJoueur();

    jumpCamera = jumpJoueur.y - JUMP_POSITION_JOUEUR;

    jumpGenererPlateformesInitiales();

    if (!jumpTutorielActif) {
        jumpEffacerProgression();
    }

    jumpDemarrerDecompte();
}


function jumpDemarrerDecompte() {
    jumpAnnulerAnimation();

    jumpPointeurMenu = null;
    jumpActivationMenu = null;
    jumpEtat = "countdown";
    jumpCompteARebours = 3000;
    jumpDernierNombre = 0;
    jumpDerniereFrame = 0;

    jumpTouches.gauche = false;
    jumpTouches.droite = false;

    jumpInitialiserAudio();
    jumpDessiner();

    jumpAnimation = requestAnimationFrame(jumpBoucle);
}


function jumpMettreEnPause() {
    if (
        jumpEtat !== "playing" &&
        jumpEtat !== "countdown"
    ) {
        return;
    }

    jumpEtat = "paused";

    jumpPointeurMenu = null;
    jumpActivationMenu = null;
    jumpPointeurActif = null;
    jumpTouches.gauche = false;
    jumpTouches.droite = false;
    jumpPauseSauvegardeMessage = "";

    jumpAnnulerAnimation();
    jumpDessiner();
}

function jumpSauvegarderDepuisPause() {
    if (jumpEtat !== "paused") return;

    if (jumpTutorielActif) {
        jumpPauseSauvegardeMessage = "LE TUTORIEL NE SE SAUVEGARDE PAS";
        jumpDessiner();
        return;
    }

    if (jumpSauvegarderProgression()) {
        jumpArreter();
        return;
    }

    jumpPauseSauvegardeMessage = "SAUVEGARDE IMPOSSIBLE";
    jumpDessiner();
}


function jumpReprendre() {
    if (jumpEtat !== "paused") return;

    jumpDemarrerDecompte();
}


function reprendreJump() {
    if (!jumpCanvas || !jumpCtx) return;

    jumpAfficherMenu();
}

function jumpReprendreSauvegardeManuelle() {
    if (
        !jumpCanvas ||
        !jumpCtx ||
        !jumpProgressionManuelleDisponible() ||
        !jumpChargerProgression()
    ) {
        jumpAfficherMenu();
        return false;
    }

    jumpTutorielActif = false;
    jumpPauseSauvegardeMessage = "";

    const message = document.getElementById("jump-message");
    if (message) message.style.display = "none";

    jumpEtat = "paused";
    jumpDemarrerDecompte();
    return true;
}


function jumpRepriseNavigation() {
    reprendreJump();
}

/* =========================================================
   11. SCORE ET DÉPLACEMENTS
========================================================= */

function jumpActualiserScore() {
    jumpScore = Math.floor(jumpHauteurMax) + jumpScoreBonus;
    jumpCalculerNiveau();
}


function jumpDeplacerJoueur(delta) {
    if (!jumpJoueur) return;

    const facteur = Math.min(delta / 16.67, 2);
    const regles = jumpReglagesDifficulte();

    if (jumpTutorielActif && jumpTutorielAttenteDirection) {
        const direction = jumpTouches.gauche
            ? -1
            : jumpTouches.droite
                ? 1
                : 0;

        if (direction !== jumpTutorielDirectionSuivante) {
            jumpJoueur.vitesseX = 0;
            jumpArreterSonPropulsion();
            return;
        }

        jumpTutorielAttenteDirection = false;
        jumpJoueur.vitesseY = JUMP_PHYSIQUE.saut;
    }

    jumpJoueur.vitesseX = 0;

    if (jumpTouches.gauche) {
        jumpJoueur.vitesseX = -regles.vitesseJoueur;
        jumpJoueur.direction = -1;
    }

    if (jumpTouches.droite) {
        jumpJoueur.vitesseX = regles.vitesseJoueur;
        jumpJoueur.direction = 1;
    }

    jumpJoueur.x += jumpJoueur.vitesseX * facteur;

    // PRIORITÉ AU JETPACK.
    if (jumpJetpackTemps > 0) {
        jumpJoueur.vitesseY = -13;

        jumpJetpackTemps = Math.max(
            0,
            jumpJetpackTemps - delta
        );

    // FUSÉE : ASCENSION TRÈS RAPIDE.
    } else if (jumpFuseeTemps > 0) {
        jumpJoueur.vitesseY = -32;

        jumpFuseeTemps = Math.max(
            0,
            jumpFuseeTemps - delta
        );

    // GRAVITÉ NORMALE.
    } else {
        jumpJoueur.vitesseY += JUMP_PHYSIQUE.gravite * facteur;
    }

    jumpActualiserSonPropulsion();
    jumpJoueur.y += jumpJoueur.vitesseY * facteur;

    if (jumpJoueur.x + jumpJoueur.largeur < 0) {
        jumpJoueur.x = JUMP_LARGEUR;
    }

    if (jumpJoueur.x > JUMP_LARGEUR) {
        jumpJoueur.x = -jumpJoueur.largeur;
    }

    jumpJoueur.animation += delta * 0.008;

    if (jumpInvulnerabilite > 0) {
        jumpInvulnerabilite = Math.max(
            0,
            jumpInvulnerabilite - delta
        );
    }
}


function jumpDeplacerPlateformes(delta) {
    const facteur = Math.min(delta / 16.67, 2);

    for (const plateforme of jumpPlateformes) {
        if (plateforme.type !== "mobile") continue;

        plateforme.x += plateforme.direction *
            plateforme.vitesse * facteur;

        if (
            plateforme.x <= 0 ||
            plateforme.x + plateforme.largeur >= JUMP_LARGEUR
        ) {
            plateforme.x = jumpLimiter(
                plateforme.x,
                0,
                JUMP_LARGEUR - plateforme.largeur
            );

            plateforme.direction *= -1;
        }
    }
}

/* =========================================================
   12. COLLISIONS ET CAMÉRA
========================================================= */


/* =========================================================
   COLLISIONS AVEC LES PLATEFORMES
========================================================= */

function jumpVerifierPlateformes(anciennePositionY) {
    if (!jumpJoueur || jumpJoueur.vitesseY <= 0) return;

    const ancienPied =
        anciennePositionY + jumpJoueur.hauteur;

    const nouveauPied =
        jumpJoueur.y + jumpJoueur.hauteur;

    let collision = null;
    let plateformeDepassee = false;

    for (const plateforme of jumpPlateformes) {

        // Vérification du chevauchement horizontal.
        const joueurGauche = jumpJoueur.x + 5;
        const joueurDroite =
            jumpJoueur.x + jumpJoueur.largeur - 5;

        const chevauchement = Math.min(
            joueurDroite,
            plateforme.x + plateforme.largeur
        ) - Math.max(
            joueurGauche,
            plateforme.x
        );

        // Il faut au moins 18 pixels de contact.
        const collisionX = chevauchement >= 18;

        // Vérification du contact vertical pendant la descente.
        const collisionY =
            ancienPied <= plateforme.y &&
            nouveauPied >= plateforme.y;

        if (collisionY) plateformeDepassee = true;

        if (
            jumpVies > 0 &&
            collisionX &&
            collisionY &&
            plateforme.y - jumpJoueur.hauteur < jumpCamera + JUMP_HAUTEUR &&
            (!collision || plateforme.y < collision.y)
        ) {
            collision = plateforme;
        }
    }

    if (!collision) {
        if (
            plateformeDepassee ||
            (jumpPlateformes.length > 0 && jumpPlateformes.every(p => p.y < ancienPied))
        ) {
            jumpCameraFigee = true;
        }
        return;
    }

    jumpCameraFigee = false;

    // Positionnement du joueur sur la plateforme.
    jumpJoueur.y =
        collision.y - jumpJoueur.hauteur;

    jumpJoueur.vitesseY = JUMP_PHYSIQUE.saut;

    jumpSonSaut();

    jumpActiverBonus(collision);

    if (
        jumpTutorielActif &&
        jumpTutorielPhase === "plateformes" &&
        collision.tutorielEtape === jumpTutorielSauts + 1
    ) {
        jumpTutorielSauts++;

        if (jumpTutorielSauts >= 4) {
            jumpTutorielConfigurerBonus(collision);
        } else {
            const cibleSuivante = jumpPlateformes.find(
                plateforme => plateforme.tutorielEtape === jumpTutorielSauts + 1
            );
            if (cibleSuivante) {
                jumpTutorielAttendreDirection(cibleSuivante);
            }
        }
    } else if (
        jumpTutorielActif &&
        jumpTutorielPhase === "bonus" &&
        collision.tutorielPhase === "bonus"
    ) {
        jumpTutorielCommencerMonstres(collision);
    }
}

function jumpTutorielAttendreDirection(cible) {
    if (!jumpJoueur || !cible) return;

    const joueurCentre = jumpJoueur.x + jumpJoueur.largeur / 2;
    const cibleCentre = cible.x + cible.largeur / 2;

    jumpTutorielDirectionSuivante = cibleCentre >= joueurCentre ? 1 : -1;
    jumpTutorielAttenteDirection = true;
    jumpJoueur.vitesseY = 0;
    jumpTouches.gauche = false;
    jumpTouches.droite = false;
}

function jumpTutorielConfigurerBonus(plateformeBase) {
    jumpTutorielPhase = "bonus";
    jumpTutorielSauts = 0;

    jumpPlateformes.push({
        x: 150,
        y: plateformeBase.y - 75,
        largeur: 100,
        hauteur: 14,
        type: "normale",
        direction: 1,
        vitesse: 0,
        bonus: {
            type: "coeur",
            symbole: "??",
            nom: "Vie supplémentaire",
            couleur: "#ff647c",
            utilise: false
        },
        tutorielPhase: "bonus"
    });

    jumpTutorielAttendreDirection(jumpPlateformes[jumpPlateformes.length - 1]);
    jumpAfficherEffet("NOUVELLE LEÇON : BONUS");
}

function jumpTutorielCommencerMonstres(plateformeBase) {
    jumpTutorielPhase = "monstres";
    jumpTutorielMonstreLance = false;
    jumpTutorielAttenteDirection = false;
    jumpTutorielDirectionSuivante = 0;
    jumpMonstres = [];
    jumpTempsApparitionMonstre = 0;

    jumpPlateformes.push({
        ...plateformeBase,
        x: 0,
        largeur: JUMP_LARGEUR,
        bonus: null,
        tutorielPhase: "monstres"
    });

    jumpAfficherEffet("LEÇON : ESQUIVER LES MONSTRES");
}

function jumpTutorielDemarrerBoss() {
    if (!jumpTutorielActif || jumpEtat !== "playing") return;

    jumpTutorielPhase = "boss";
    jumpAfficherAideBossTutoriel(true);
    jumpMonstres = [];
    jumpTutorielAttenteDirection = false;
    jumpVies = JUMP_VIES_MAX;
    jumpInvulnerabilite = 2500;
    jumpProjectilesJoueur = [];
    jumpDemarrerBoss(100);
    if (jumpJoueur) { jumpJoueur.vy = 0; jumpJoueur.auSol = true; }
}


/* =========================================================
   ACTUALISATION DE LA CAMÉRA
========================================================= */

function jumpActualiserCamera() {
    if (!jumpJoueur) return;

    if (!jumpCameraFigee) {
        jumpCamera = Math.min(
            jumpCamera,
            jumpJoueur.y - JUMP_POSITION_JOUEUR
        );
    }

    if (jumpJoueur.y < jumpMeilleurePositionY) {
        jumpMeilleurePositionY = jumpJoueur.y;

        jumpHauteurMax = Math.max(
            0,
            jumpPositionDepart - jumpMeilleurePositionY
        );

        jumpActualiserScore();
    }
}


/* =========================================================
   DÉTECTION DE CHUTE MORTELLE
========================================================= */

function jumpVerifierChuteMortelle() {
    if (!jumpJoueur || jumpEtat !== "playing") {
        return false;
    }

    if (jumpJoueur.y - jumpCamera >= JUMP_HAUTEUR) {
        if (jumpTutorielActif) {
            jumpJoueur.x = 178;
            jumpJoueur.y = jumpPositionDepart;
            jumpJoueur.vitesseY = JUMP_PHYSIQUE.saut;
            jumpCamera = jumpJoueur.y - JUMP_POSITION_JOUEUR;
            jumpCameraFigee = false;
            if (jumpVies <= 0) jumpVies = JUMP_VIES_DEPART;
            jumpAfficherEffet("Réessaie : guide Nini vers la plateforme !");
            return false;
        }

        jumpTerminerPartie();
        return true;
    }

    return false;
}

/* =========================================================
   13. GÉNÉRATION DU MONDE
========================================================= */

function jumpGenererMonde() {
    if (!jumpPlateformes.length || jumpBoss || jumpTutorielActif) return;

    let indexPlusHaute = 0;

    for (let i = 1; i < jumpPlateformes.length; i++) {
        if (
            jumpPlateformes[i].y <
            jumpPlateformes[indexPlusHaute].y
        ) {
            indexPlusHaute = i;
        }
    }

    let derniere = jumpPlateformes[indexPlusHaute];
    let plusHaute = derniere.y;

    while (plusHaute > jumpCamera - 750) {

        /*
           On récupère les réglages du niveau actuel
           pour chaque nouvelle plateforme.
        */

        const regles = jumpReglagesDifficulte(jumpNiveau);

        const ecart =
            regles.ecartMinimum +
            Math.random() * regles.ecartAleatoire;

        plusHaute -= ecart;

        const mobile =
            Math.random() < regles.chanceMobile;

        const largeur = mobile
            ? regles.largeurMobile
            : regles.largeurNormale;

        const x = jumpCalculerXAccessible(
            derniere,
            largeur,
            ecart
        );

        const nouvelle = jumpCreerPlateforme(plusHaute, {
            mobile,
            x,
            bonus: true,
            direction: Math.random() > 0.5 ? 1 : -1
        });

        /*
           On applique explicitement les réglages
           de mobilité calculés pour ce niveau.
        */

        if (mobile) {
            nouvelle.vitesse = regles.vitesseMobile;
        }

        jumpPlateformes.push(nouvelle);

        derniere = nouvelle;
    }

    /*
       Nettoyage des plateformes trop éloignées.
    */

    let conservees = null;
    for (let i = 0; i < jumpPlateformes.length; i++) {
        const plateforme = jumpPlateformes[i];
        const y = plateforme.y - jumpCamera;
        if (y > -1000 && y < JUMP_HAUTEUR + 700) {
            if (conservees) conservees.push(plateforme);
        } else if (!conservees) {
            conservees = jumpPlateformes.slice(0, i);
        }
    }
    if (conservees) jumpPlateformes = conservees;
}


/* =========================================================
   14. SYSTÈME DE BOSS : ATTAQUES
========================================================= */

/* CRÉATION D'UN PROJECTILE DU BOSS */

function jumpBossCreerProjectile() {
    if (!jumpBoss || !jumpJoueur) return;

    const boss = jumpBoss;

    // Position du boss, identique à  son dessin.
    const departX = JUMP_LARGEUR / 2;

    const departY =
        175 + Math.sin(boss.animation) * 7 + 40;

    // Position de Nini à  l'instant précis du tir.
    const cibleX =
        jumpJoueur.x + jumpJoueur.largeur / 2;

    const cibleY =
        jumpJoueur.y -
        jumpCamera +
        jumpJoueur.hauteur / 2;

    // Calcul de la direction du projectile.
    const dx = cibleX - departX;
    const dy = cibleY - departY;

    const distance = Math.max(1, Math.hypot(dx, dy));

    const vitesse = Math.min(
        4 + boss.numero * 0.35,
        9
    );

    jumpBossProjectiles.push({
        x: departX,
        y: departY,

        rayon: 11 + Math.min(boss.numero, 5),

        vitesseX: (dx / distance) * vitesse,
        vitesseY: (dy / distance) * vitesse,

        type: Math.random() < 0.7
            ? "projectile"
            : "piege"
    });
}

function jumpBossTirerJoueur() {
    if (
        !jumpBoss ||
        !jumpJoueur ||
        jumpEtat !== "playing" ||
        jumpBoss.tirJoueurCooldown > 0
    ) {
        return;
    }

    const departX = jumpJoueur.x + jumpJoueur.largeur / 2;
    const departY =
        jumpJoueur.y -
        jumpCamera +
        jumpJoueur.hauteur / 2;

    const cibleX = JUMP_LARGEUR / 2;
    const cibleY = 175;
    const dx = cibleX - departX;
    const dy = cibleY - departY;
    const distance = Math.max(1, Math.hypot(dx, dy));
    const vitesse = 10;

    jumpProjectilesJoueur.push({
        x: departX,
        y: departY,
        vitesseX: dx / distance * vitesse,
        vitesseY: dy / distance * vitesse,
        angle: Math.atan2(dy, dx),
        rayon: 9,
        degats: 20,
        animation: 0
    });

    jumpBoss.tirJoueurCooldown = 260;
    jumpSon(680, 0.08, "triangle");
}

function jumpBossActualiserProjectilesJoueur(delta) {
    if (!jumpBoss) return;

    const facteur = Math.min(delta / 16.67, 2);
    const bossX = JUMP_LARGEUR / 2;
    const bossY = 175 + Math.sin(jumpBoss.animation) * 7;

    for (let i = jumpProjectilesJoueur.length - 1; i >= 0; i--) {
        const projectile = jumpProjectilesJoueur[i];

        projectile.x += projectile.vitesseX * facteur;
        projectile.y += projectile.vitesseY * facteur;
        projectile.animation += delta;

        const toucheBoss =
            Math.abs(projectile.x - bossX) <= 52 + projectile.rayon &&
            Math.abs(projectile.y - bossY) <= 42 + projectile.rayon;

        if (toucheBoss) {
            jumpProjectilesJoueur.splice(i, 1);
            jumpBoss.vie = Math.max(
                0,
                jumpBoss.vie - projectile.degats
            );
            jumpAfficherEffet("BOSS TOUCHÉ !");
            jumpSon(320, 0.12, "sawtooth");

            if (jumpBoss.vie <= 0 && jumpVies > 0) {
                jumpTerminerBoss();
                return;
            }

            continue;
        }

        if (
            projectile.x < -30 ||
            projectile.x > JUMP_LARGEUR + 30 ||
            projectile.y < -30 ||
            projectile.y > JUMP_HAUTEUR + 30
        ) {
            jumpProjectilesJoueur.splice(i, 1);
        }
    }
}


/* ACTUALISATION DU COMBAT */

function jumpBossActualiser(delta) {
    if (!jumpBoss || !jumpJoueur) return;

    const facteur = Math.min(delta / 16.67, 2);

    const boss = jumpBoss;
    const plateforme = boss.plateforme;

    if (!Number.isFinite(boss.vieMax)) {
        boss.vieMax = 100;
    }
    if (!Number.isFinite(boss.vie)) {
        boss.vie = boss.vieMax;
    }

    boss.temps += delta;
    boss.animation += delta * 0.005;
    boss.tirJoueurCooldown = Math.max(
        0,
        (boss.tirJoueurCooldown || 0) - delta
    );

    jumpBossActualiserProjectilesJoueur(delta);
    if (!jumpBoss || jumpEtat !== "playing") return;

    /* -----------------------------------------------------
       1. DÉPLACEMENT DE NINI
    ----------------------------------------------------- */

    const anciennePositionY = jumpJoueur.y;

    jumpDeplacerJoueur(delta);

    if (jumpVerifierChuteMortelle()) return;

    /* -----------------------------------------------------
       2. COLLISION AVEC LA PLATEFORME FIXE
    ----------------------------------------------------- */

    if (jumpJoueur.vitesseY > 0) {

        const ancienPied =
            anciennePositionY + jumpJoueur.hauteur;

        const nouveauPied =
            jumpJoueur.y + jumpJoueur.hauteur;

        const collisionX =
            jumpJoueur.x + jumpJoueur.largeur - 5 > plateforme.x &&
            jumpJoueur.x + 5 < plateforme.x + plateforme.largeur;

        const collisionY =
            ancienPied <= plateforme.y &&
            nouveauPied >= plateforme.y;

        if (
            collisionX && collisionY && jumpVies > 0 &&
            plateforme.y - jumpJoueur.hauteur < jumpCamera + JUMP_HAUTEUR
        ) {

            jumpJoueur.y =
                plateforme.y - jumpJoueur.hauteur;

            jumpJoueur.vitesseY =
                JUMP_PHYSIQUE.saut;

            jumpSonSaut();
        }
    }

    /* -----------------------------------------------------
       3. FRÉQUENCE DES TIRS
    ----------------------------------------------------- */

    boss.tirTemps += delta;

    const intervalleTir = Math.max(
        420,
        1150 - boss.numero * 65
    );

    if (boss.tirTemps >= intervalleTir) {

        boss.tirTemps = 0;

        jumpBossCreerProjectile();

        if (
            boss.numero >= 2 &&
            Math.random() < 0.5
        ) {
            jumpBossCreerProjectile();
        }
    }

    /* -----------------------------------------------------
       4. DÉPLACEMENT DES PROJECTILES
    ----------------------------------------------------- */

    for (const projectile of jumpBossProjectiles) {

        // Le projectile conserve sa trajectoire initiale.
        // Il ne suit jamais les déplacements de Nini.
        projectile.x += projectile.vitesseX * facteur;
        projectile.y += projectile.vitesseY * facteur;
    }

    /* -----------------------------------------------------
       5. COLLISION PRÉCISE AVEC NINI
    ----------------------------------------------------- */

    if (jumpInvulnerabilite <= 0) {

        for (
            let i = jumpBossProjectiles.length - 1;
            i >= 0;
            i--
        ) {
            const projectile = jumpBossProjectiles[i];

            // Hitbox légèrement réduite pour Nini.
            const niniGauche =
                jumpJoueur.x + 7;

            const niniDroite =
                jumpJoueur.x + jumpJoueur.largeur - 7;

            const niniHaut =
                jumpJoueur.y - jumpCamera + 7;

            const niniBas =
                jumpJoueur.y -
                jumpCamera +
                jumpJoueur.hauteur - 7;

            // Point du cercle du projectile le plus proche
            // du rectangle de collision de Nini.
            const pointX = Math.max(
                niniGauche,
                Math.min(projectile.x, niniDroite)
            );

            const pointY = Math.max(
                niniHaut,
                Math.min(projectile.y, niniBas)
            );

            const distanceX =
                projectile.x - pointX;

            const distanceY =
                projectile.y - pointY;

            const collision =
                distanceX * distanceX +
                distanceY * distanceY <=
                projectile.rayon * projectile.rayon;

            if (collision) {

                // Suppression immédiate du projectile.
                jumpBossProjectiles.splice(i, 1);

                jumpPerdreVie(
                    projectile.type === "piege"
                        ? "PIÈGE ! -1 VIE"
                        : "TOUCHÉ ! -1 VIE"
                );

                break;
            }
        }
    }

    // Si Nini vient de perdre sa dernière vie.
    if (jumpEtat !== "playing") return;

    /* -----------------------------------------------------
       6. SUPPRESSION DES PROJECTILES HORS ÉCRAN
    ----------------------------------------------------- */

    jumpBossProjectiles = jumpBossProjectiles.filter(p =>
        p.y > -50 &&
        p.y < JUMP_HAUTEUR + 50 &&
        p.x > -50 &&
        p.x < JUMP_LARGEUR + 50
    );

}

/* =========================================================
   14 BIS. SYSTÈME DE MONSTRES
========================================================= */

/* CRÉATION D'UN MONSTRE */
function jumpCreerMonstre() {
    const niveauCycle = ((jumpNiveau - 1) % 100) + 1;
    const progression = Math.max(0, Math.min(1, (niveauCycle - 50) / 49));

    const rayon = 13 + Math.random() * 5;

    // UNIQUEMENT DEUX TYPES DE DÉPLACEMENT.
    const mouvement = Math.random() < 0.5
        ? "horizontal"
        : "vertical";

    const vitesseBase = 0.65 + progression * 1.25;
    const direction = Math.random() < 0.5 ? -1 : 1;

    const couleurs = [
        "#ff5c8a",
        "#a66bff",
        "#46d9ff",
        "#ffad42",
        "#75ed8b"
    ];

    // APPARITION DANS LA PARTIE HAUTE DE L'ÉCRAN.
    const x = mouvement === "horizontal"
        ? (direction > 0 ? -rayon : JUMP_LARGEUR + rayon)
        : rayon + Math.random() * (JUMP_LARGEUR - rayon * 2);

    const y = jumpCamera + 45 + Math.random() * 100;

    return {
        id: ++jumpIdentifiantMonstre,
        x,
        y,
        rayon,

        couleur: couleurs[Math.floor(Math.random() * couleurs.length)],

        mouvement,

        vitesseX: mouvement === "horizontal"
            ? vitesseBase * direction
            : 0,

        vitesseY: mouvement === "vertical"
            ? vitesseBase + 0.5
            : 0,

        // APPARITION PROGRESSIVE.
        apparition: 0,
        apparitionDuree: 1200,
        actif: false
    };
}

function jumpTutorielActualiserMonstre(delta) {
    if (!jumpTutorielMonstreLance) {
        const rayon = 18;

        jumpMonstres = [{
            id: ++jumpIdentifiantMonstre,
            x: -rayon,
            y: jumpJoueur.y + jumpJoueur.hauteur / 2,
            rayon,
            couleur: "#ff9b54",
            mouvement: "horizontal",
            vitesseX: 4.8,
            vitesseY: 0,
            apparition: 1200,
            apparitionDuree: 1200,
            actif: true
        }];

        jumpTutorielMonstreLance = true;
    }

    const monstre = jumpMonstres[0];
    if (!monstre) return;

    const facteur = Math.min(delta / 16.67, 2);

    monstre.y = jumpJoueur.y + jumpJoueur.hauteur / 2;
    monstre.x += monstre.vitesseX * facteur;

    const joueurGauche = jumpJoueur.x + 5;
    const joueurDroite = jumpJoueur.x + jumpJoueur.largeur - 5;
    const joueurHaut = jumpJoueur.y + 5;
    const joueurBas = jumpJoueur.y + jumpJoueur.hauteur - 5;

    const pointX = Math.max(
        joueurGauche,
        Math.min(monstre.x, joueurDroite)
    );
    const pointY = Math.max(
        joueurHaut,
        Math.min(monstre.y, joueurBas)
    );
    const distanceX = monstre.x - pointX;
    const distanceY = monstre.y - pointY;

    if (
        distanceX * distanceX + distanceY * distanceY <
        monstre.rayon * monstre.rayon
    ) {
        jumpAfficherEffet("Éloigne Nini du monstre !");
        monstre.vitesseX *= -1;
        monstre.x += monstre.vitesseX * monstre.rayon * 2;
        return;
    }

    if (
        (monstre.vitesseX > 0 && monstre.x - monstre.rayon > JUMP_LARGEUR) ||
        (monstre.vitesseX < 0 && monstre.x + monstre.rayon < 0)
    ) {
        jumpTutorielDemarrerBoss();
    }
}

/* APPARITION ET DÉPLACEMENT DES MONSTRES */
function jumpActualiserMonstres(delta, anciennePositionY = jumpJoueur && jumpJoueur.y) {
    if (!jumpJoueur) return;

    if (jumpTutorielActif) {
        if (jumpTutorielPhase === "monstres") {
            jumpTutorielActualiserMonstre(delta);
        } else if (jumpTutorielPhase !== "boss") {
            jumpMonstres = [];
        }

        return;
    }

    // PAS DE MONSTRES AVANT LE NIVEAU 50.
    if (jumpNiveau < 50) {
        jumpMonstres = [];
        jumpTempsApparitionMonstre = 0;
        return;
    }

    // AUCUN MONSTRE PENDANT LES BOSS.
    if (jumpBoss || jumpEtat !== "playing") {
        jumpMonstres = [];
        jumpTempsApparitionMonstre = 0;
        return;
    }

    const niveauCycle = ((jumpNiveau - 1) % 100) + 1;
    const progression = Math.max(0, Math.min(1, (niveauCycle - 50) / 49));

    const nombreMaximum = Math.floor(2 + progression * 3);
    const delaiApparition = 6500 - progression * 3500;

    jumpTempsApparitionMonstre += delta;

    if (
        jumpTempsApparitionMonstre >= delaiApparition &&
        jumpMonstres.length < nombreMaximum
    ) {
        jumpMonstres.push(jumpCreerMonstre());
        jumpTempsApparitionMonstre = 0;
    }

    const facteur = Math.min(delta / 16.67, 2);

    const limiteHaut = jumpCamera;
    const limiteBas = jumpCamera + JUMP_HAUTEUR;

    for (let i = jumpMonstres.length - 1; i >= 0; i--) {
        const monstre = jumpMonstres[i];

        // APPARITION PROGRESSIVE.
        if (!monstre.actif) {
            monstre.apparition += delta;

            if (monstre.apparition >= monstre.apparitionDuree) {
                monstre.apparition = monstre.apparitionDuree;
                monstre.actif = true;
            }

            continue;
        }

        const ancienHautMonstre = monstre.y - monstre.rayon;

        // DÉPLACEMENT HORIZONTAL OU VERTICAL.
        if (monstre.mouvement === "horizontal") {
            monstre.x += monstre.vitesseX * facteur;
        } else {
            monstre.y += monstre.vitesseY * facteur;
        }

        // DISPARITION DÈS QUE LE MONSTRE SORT DE L'ÉCRAN.
        if (
            monstre.x + monstre.rayon < 0 ||
            monstre.x - monstre.rayon > JUMP_LARGEUR ||
            monstre.y + monstre.rayon < limiteHaut ||
            monstre.y - monstre.rayon > limiteBas
        ) {
            jumpMonstres.splice(i, 1);
            continue;
        }

        const joueurGauche = jumpJoueur.x + 5;
        const joueurDroite = jumpJoueur.x + jumpJoueur.largeur - 5;
        const joueurBas = jumpJoueur.y + jumpJoueur.hauteur - 5;
        const ancienBas = anciennePositionY + jumpJoueur.hauteur - 5;
        const hautMonstre = monstre.y - monstre.rayon;

        if (
            jumpVies > 0 && jumpJoueur.vitesseY > 0 &&
            ancienBas <= ancienHautMonstre && joueurBas >= hautMonstre &&
            joueurBas - ancienBas > hautMonstre - ancienHautMonstre &&
            joueurDroite > monstre.x - monstre.rayon &&
            joueurGauche < monstre.x + monstre.rayon
        ) {
            jumpMonstres.splice(i, 1);
            jumpJoueur.y = hautMonstre - jumpJoueur.hauteur + 5;
            jumpJoueur.vitesseY = JUMP_PHYSIQUE.saut;
            jumpCameraFigee = false;
            jumpCreerParticulesMonstre(monstre);
            jumpSonClaque();
            continue;
        }

        // COLLISION AVEC NINI.
        if (jumpInvulnerabilite <= 0) {
            const joueurHaut = jumpJoueur.y + 5;

            const pointX = Math.max(
                joueurGauche,
                Math.min(monstre.x, joueurDroite)
            );

            const pointY = Math.max(
                joueurHaut,
                Math.min(monstre.y, joueurBas)
            );

            const distanceX = monstre.x - pointX;
            const distanceY = monstre.y - pointY;

            if (
                distanceX * distanceX + distanceY * distanceY <
                monstre.rayon * monstre.rayon
            ) {
                jumpMonstres.splice(i, 1);
                jumpPerdreVie("MONSTRE ! -1 VIE");
                continue;
            }
        }
    }
}

function jumpCreerParticulesMonstre(monstre) {
    for (let i = 0; i < 12; i++) {
        const angle = Math.PI * 2 * i / 12;
        const vitesse = 1.5 + Math.random() * 2;
        jumpParticulesMonstre.push({
            x: monstre.x,
            y: monstre.y,
            vitesseX: Math.cos(angle) * vitesse,
            vitesseY: Math.sin(angle) * vitesse,
            rayon: 2 + Math.random() * 2,
            couleur: monstre.couleur,
            temps: 500
        });
    }
}

/* PERTE D'UNE VIE */
function jumpPerdreVie(message = "TOUCHÉ ! -1 VIE") {
    if (jumpEtat !== "playing") return;
    if (jumpVies <= 0) return;

    // INVULNÉRABILITÉ PENDANT LE JETPACK ET LA FUSÉE.
    if (jumpJetpackTemps > 0 || jumpFuseeTemps > 0) return;

    if (jumpInvulnerabilite > 0) return;

    jumpVies = Math.max(0, jumpVies - 1);

    jumpInvulnerabilite = 1500;

    jumpAfficherEffet(message);
    jumpSon(220, 0.2, "triangle");

    if (jumpVies <= 0) {
        if (!jumpTutorielActif) jumpEffacerProgression();
        jumpCameraFigee = true;
        jumpJoueur.vitesseY = Math.max(0, jumpJoueur.vitesseY);
    }
}


/* =========================================================
   15. DESSIN DU FOND
========================================================= */


/* ---------------------------------------------------------
   IDENTIFICATION DU MONDE
--------------------------------------------------------- */

function jumpObtenirDecor() {

    // Décor spécial pendant chaque boss.
    if (jumpBoss) {
        return {
            type: "boss",
            numero: jumpBossTermines + 1
        };
    }

    // Nouveau monde exactement aux niveaux 50, 150, 250...
    const niveau = Math.max(1, jumpNiveau);

    const numeroMonde = Math.floor(niveau / 50);

    return {
        type: "monde",
        numero: numeroMonde
    };
}


/* ---------------------------------------------------------
   COULEURS DES DIFFÉRENTS MONDES
--------------------------------------------------------- */

function jumpCouleursDecor() {

    const decor = jumpObtenirDecor();

    // Décors des boss.
    if (decor.type === "boss") {

        const couleursBoss = [
            ["#260d38", "#a52b42"],
            ["#071b3d", "#245d9c"],
            ["#30113f", "#9b397f"],
            ["#102d27", "#38845d"],
            ["#321b0b", "#bd7029"]
        ];

        return couleursBoss[
            (decor.numero - 1) % couleursBoss.length
        ];
    }

    // Décors des mondes normaux.
    const mondes = [
        ["#123d36", "#4b9870"], // Forêt enchantée
        ["#101b43", "#514a91"], // Nuit étoilée
        ["#42151b", "#c64d28"], // Monde volcanique
        ["#102b50", "#83c9e8"], // Royaume glacé
        ["#073d50", "#20a5a0"], // Monde sous-marin
        ["#63351a", "#d99b48"], // Désert mystérieux
        ["#10102f", "#463b91"], // Espace
        ["#301b43", "#985b9d"], // Monde magique
        ["#193b25", "#80a84c"], // Forêt ancienne
        ["#38204c", "#c06d9d"]  // Royaume féerique
    ];

    return mondes[
        decor.numero % mondes.length
    ];
}


/* ---------------------------------------------------------
   DESSIN DES ÉTOILES
--------------------------------------------------------- */

function jumpDessinerEtoiles(
    couleur = "rgba(255,255,255,0.65)"
) {

    for (let i = 0; i < 38; i++) {

        const x = (i * 97) % JUMP_LARGEUR;

        const y = (
            i * 137 + jumpCamera * 0.16
        ) % JUMP_HAUTEUR;

        const py = (y + JUMP_HAUTEUR) % JUMP_HAUTEUR;

        jumpCtx.fillStyle = i % 4 === 0
            ? couleur
            : "rgba(255,255,255,0.22)";

        jumpCtx.beginPath();

        jumpCtx.arc(
            x,
            py,
            i % 4 === 0 ? 1.8 : 1,
            0,
            Math.PI * 2
        );

        jumpCtx.fill();
    }
}


/* ---------------------------------------------------------
   DESSIN DES ÉLÉMENTS DU DÉCOR
--------------------------------------------------------- */

function jumpDessinerElementsDecor() {

    const decor = jumpObtenirDecor();
    const niveau = decor.numero;

    // Particules des boss.
    if (decor.type === "boss") {

        for (let i = 0; i < 24; i++) {

            const x = (i * 73 + 19) % JUMP_LARGEUR;

            const y = (
                i * 109 + jumpCamera * 0.25
            ) % JUMP_HAUTEUR;

            const py = (y + JUMP_HAUTEUR) % JUMP_HAUTEUR;

            jumpCtx.fillStyle = i % 2 === 0
                ? "rgba(255,130,70,0.65)"
                : "rgba(255,220,130,0.45)";

            jumpCtx.beginPath();

            jumpCtx.arc(
                x,
                py,
                i % 3 === 0 ? 3 : 1.5,
                0,
                Math.PI * 2
            );

            jumpCtx.fill();
        }

        return;
    }

    // Forêt enchantée.
    if (niveau === 0) {

        for (let i = 0; i < 9; i++) {

            const x = i * 55 - 15;
            const hauteur = 70 + (i % 3) * 25;

            jumpCtx.fillStyle = "rgba(5,35,29,0.45)";

            jumpCtx.beginPath();

            jumpCtx.moveTo(x, 0);
            jumpCtx.lineTo(x + 25, hauteur);
            jumpCtx.lineTo(x + 50, 0);

            jumpCtx.fill();
        }
    }

    // Nuit étoilée.
    if (niveau === 1) {
        jumpDessinerEtoiles("rgba(210,220,255,0.8)");
    }

    // Monde volcanique : braises.
    if (niveau === 2) {

        for (let i = 0; i < 22; i++) {

            const x = (i * 71 + 13) % JUMP_LARGEUR;

            const y = (
                i * 97 + jumpCamera * 0.28
            ) % JUMP_HAUTEUR;

            const py = (y + JUMP_HAUTEUR) % JUMP_HAUTEUR;

            jumpCtx.fillStyle = i % 2 === 0
                ? "rgba(255,150,55,0.75)"
                : "rgba(255,80,30,0.55)";

            jumpCtx.beginPath();

            jumpCtx.arc(
                x,
                py,
                i % 3 === 0 ? 2.5 : 1.3,
                0,
                Math.PI * 2
            );

            jumpCtx.fill();
        }
    }

    // Royaume glacé : neige.
    if (niveau === 3) {

        for (let i = 0; i < 32; i++) {

            const x = (i * 83 + 17) % JUMP_LARGEUR;

            const y = (
                i * 127 + jumpCamera * 0.22
            ) % JUMP_HAUTEUR;

            const py = (y + JUMP_HAUTEUR) % JUMP_HAUTEUR;

            jumpCtx.fillStyle = "rgba(255,255,255,0.65)";

            jumpCtx.beginPath();

            jumpCtx.arc(
                x,
                py,
                2,
                0,
                Math.PI * 2
            );

            jumpCtx.fill();
        }
    }

    // Monde sous-marin : bulles.
    if (niveau === 4) {

        for (let i = 0; i < 18; i++) {

            const x = (i * 67 + 20) % JUMP_LARGEUR;

            const y = (
                i * 113 + jumpCamera * 0.3
            ) % JUMP_HAUTEUR;

            const py = (y + JUMP_HAUTEUR) % JUMP_HAUTEUR;

            jumpCtx.strokeStyle = "rgba(190,245,255,0.4)";
            jumpCtx.lineWidth = 1.5;

            jumpCtx.beginPath();

            jumpCtx.arc(
                x,
                py,
                3 + (i % 4),
                0,
                Math.PI * 2
            );

            jumpCtx.stroke();
        }
    }

    // Espace : étoiles supplémentaires.
    if (niveau === 6) {

        for (let i = 0; i < 15; i++) {

            const x = (i * 61 + 23) % JUMP_LARGEUR;

            const y = (
                i * 89 + jumpCamera * 0.12
            ) % JUMP_HAUTEUR;

            const py = (y + JUMP_HAUTEUR) % JUMP_HAUTEUR;

            jumpCtx.fillStyle = "rgba(190,190,255,0.85)";

            jumpCtx.beginPath();

            jumpCtx.arc(
                x,
                py,
                i % 3 === 0 ? 2 : 1,
                0,
                Math.PI * 2
            );

            jumpCtx.fill();
        }
    }
}


/* ---------------------------------------------------------
   DESSIN PRINCIPAL DU FOND
--------------------------------------------------------- */

function jumpDessinerFond() {

    const couleurs = jumpCouleursDecor();
    const decor = jumpObtenirDecor();
    const accents = decor.type === "boss"
        ? ["#ffb36b", "#7ed3ff", "#ff8fcf", "#83f0bd", "#ffd27a"]
        : [
            "#a8ffd1",
            "#b8c5ff",
            "#ffac83",
            "#b5efff",
            "#75f5e5",
            "#ffd58a",
            "#c5a5ff",
            "#ffb9e2",
            "#c2ee9c"
        ];
    const accentIndex = decor.type === "boss"
        ? decor.numero - 1
        : decor.numero;
    const accent = accents[accentIndex % accents.length];

    const gradient = jumpCtx.createLinearGradient(
        0,
        0,
        0,
        JUMP_HAUTEUR
    );

    gradient.addColorStop(0, couleurs[0]);
    gradient.addColorStop(1, couleurs[1]);

    jumpCtx.fillStyle = gradient;

    jumpCtx.fillRect(
        0,
        0,
        JUMP_LARGEUR,
        JUMP_HAUTEUR
    );

    const halo = jumpCtx.createRadialGradient(
        200, 210, 8,
        200, 210, 300
    );

    halo.addColorStop(0, accent);
    halo.addColorStop(1, "rgba(255,255,255,0)");

    jumpCtx.save();
    jumpCtx.globalAlpha = 0.2;
    jumpCtx.fillStyle = halo;
    jumpCtx.fillRect(0, 0, JUMP_LARGEUR, JUMP_HAUTEUR);
    jumpCtx.restore();

    jumpDessinerAurores(accent);
    jumpDessinerEtoiles();
    jumpDessinerElementsDecor();
    jumpDessinerReliefFond(accent);
    jumpDessinerVignetteFond();
}

function jumpDessinerAurores(accent) {
    const temps = performance.now() * 0.00015;

    jumpCtx.save();
    jumpCtx.globalAlpha = 0.16;
    jumpCtx.strokeStyle = accent;
    jumpCtx.lineWidth = 12;
    jumpCtx.lineCap = "round";
    jumpCtx.shadowColor = accent;
    jumpCtx.shadowBlur = 24;

    for (let i = 0; i < 3; i++) {
        const y = 150 + i * 58;
        const mouvement = Math.sin(temps + i) * 28;

        jumpCtx.beginPath();
        jumpCtx.moveTo(-50, y + mouvement);
        jumpCtx.bezierCurveTo(
            55, y - 65 - mouvement,
            235, y + 80 + mouvement,
            450, y - 22
        );
        jumpCtx.stroke();
    }

    jumpCtx.restore();
}

function jumpDessinerReliefFond(accent) {
    const decalage = (jumpCamera * 0.08) % JUMP_LARGEUR;

    for (let couche = 0; couche < 2; couche++) {
        const base = 405 + couche * 83;
        const amplitude = 28 + couche * 23;
        const vitesse = couche === 0 ? 0.45 : 0.8;
        const translation = decalage * vitesse;

        const relief = jumpCtx.createLinearGradient(
            0, base - amplitude,
            0, JUMP_HAUTEUR
        );

        relief.addColorStop(
            0,
            couche === 0 ? accent : "rgba(16, 11, 42, 0.35)"
        );
        relief.addColorStop(1, "rgba(10, 8, 30, 0.92)");

        jumpCtx.save();
        jumpCtx.globalAlpha = couche === 0 ? 0.16 : 0.42;
        jumpCtx.fillStyle = relief;
        jumpCtx.beginPath();
        jumpCtx.moveTo(0, JUMP_HAUTEUR);

        for (let x = -20; x <= JUMP_LARGEUR + 20; x += 20) {
            const phase = x + translation;
            const y = base
                - Math.abs(Math.sin(phase * 0.017)) * amplitude
                - Math.abs(Math.cos(phase * 0.009)) * amplitude * 0.45;

            jumpCtx.lineTo(x, y);
        }

        jumpCtx.lineTo(JUMP_LARGEUR, JUMP_HAUTEUR);
        jumpCtx.closePath();
        jumpCtx.fill();
        jumpCtx.restore();
    }
}

function jumpDessinerVignetteFond() {
    const vignette = jumpCtx.createRadialGradient(
        JUMP_LARGEUR / 2,
        JUMP_HAUTEUR / 2,
        JUMP_HAUTEUR * 0.24,
        JUMP_LARGEUR / 2,
        JUMP_HAUTEUR / 2,
        JUMP_HAUTEUR * 0.78
    );

    vignette.addColorStop(0, "rgba(8, 5, 24, 0)");
    vignette.addColorStop(1, "rgba(8, 5, 24, 0.38)");

    jumpCtx.fillStyle = vignette;
    jumpCtx.fillRect(0, 0, JUMP_LARGEUR, JUMP_HAUTEUR);
}


/* =========================================================
   CÉLÉBRATION DES PALIERS
========================================================= */

function jumpDessinerCelebrationNiveau() {

    if (jumpCelebrationNiveau <= 0) return;

    const tempsEcoule =
        performance.now() - jumpCelebrationDebut;

    const duree = 2000;

    // Fin de la célébration.
    if (tempsEcoule >= duree) {
        jumpCelebrationNiveau = 0;
        jumpCelebrationDebut = 0;
        return;
    }

    const progression = tempsEcoule / duree;

    const opacite = Math.min(
        1,
        (1 - progression) * 2.5
    );

    const centreY = JUMP_HAUTEUR * 0.43;

    jumpCtx.save();

    jumpCtx.globalAlpha = opacite;

    // Panneau central.
    jumpCtx.fillStyle = "rgba(15,10,35,0.88)";

    jumpCtx.beginPath();

    jumpCtx.roundRect(
        25,
        centreY - 30,
        JUMP_LARGEUR - 50,
        60,
        14
    );

    jumpCtx.fill();

    // Bordure lumineuse.
    jumpCtx.strokeStyle = "rgba(255,215,120,0.9)";
    jumpCtx.lineWidth = 2;

    jumpCtx.stroke();

    // Texte du palier atteint.
    jumpCtx.textAlign = "center";
    jumpCtx.textBaseline = "middle";

    jumpCtx.font = "bold 21px Arial";
    jumpCtx.lineWidth = 4;
    jumpCtx.strokeStyle = "rgba(30,15,45,0.9)";

    const texte =
        "NIVEAU " + jumpCelebrationNiveau + " ATTEINT !";

    jumpCtx.strokeText(
        texte,
        JUMP_LARGEUR / 2,
        centreY
    );

    jumpCtx.fillStyle = "#ffe39b";

    jumpCtx.fillText(
        texte,
        JUMP_LARGEUR / 2,
        centreY
    );

    // Confettis qui explosent des deux côtés.
    const couleursConfettis = [
        "#ffd166",
        "#ff70a6",
        "#8ee3c1",
        "#b9a0ff",
        "#ffffff",
        "#ff9f43"
    ];

    const nombreConfettis = 32;

    const temps = tempsEcoule / 1000;

    for (let cote = 0; cote < 2; cote++) {

        const origineX = cote === 0 ? 18 : JUMP_LARGEUR - 18;

        for (let i = 0; i < nombreConfettis; i++) {

            const angleBase =
                cote === 0 ? Math.PI : 0;

            const variation =
                (i / (nombreConfettis - 1) - 0.5) * 1.5;

            const angle = angleBase + variation;

            const vitesse = 65 + (i % 7) * 13;

            const distance = vitesse * temps;

            const x =
                origineX + Math.cos(angle) * distance;

            const y =
                centreY +
                Math.sin(angle) * distance +
                45 * temps * temps;

            const taille = 3 + (i % 4);

            if (
                x < -10 ||
                x > JUMP_LARGEUR + 10 ||
                y < -10 ||
                y > JUMP_HAUTEUR + 10
            ) {
                continue;
            }

            jumpCtx.save();

            jumpCtx.translate(x, y);

            jumpCtx.rotate(
                temps * (i % 2 === 0 ? 5 : -5) + i
            );

            jumpCtx.fillStyle =
                couleursConfettis[i % couleursConfettis.length];

            jumpCtx.fillRect(
                -taille / 2,
                -taille / 2,
                taille,
                taille * 1.6
            );

            jumpCtx.restore();
        }
    }

    jumpCtx.restore();
}


/* =========================================================
   16. DESSIN DES PLATEFORMES, BONUS ET MONSTRES
========================================================= */

function jumpDessinerBonusPlateforme(plateforme, y) {
    const bonus = plateforme.bonus;

    if (!bonus || bonus.utilise) return;

    const cx = plateforme.x + plateforme.largeur / 2;
    const cy = y - 20;

    const pulsation = Math.sin(performance.now() / 220) * 2;

    jumpCtx.save();

    jumpCtx.shadowColor = bonus.couleur;
    jumpCtx.shadowBlur = 13;

    jumpCtx.fillStyle = bonus.couleur;

    jumpCtx.beginPath();

    jumpCtx.arc(
        cx,
        cy,
        14 + pulsation * 0.3,
        0,
        Math.PI * 2
    );

    jumpCtx.fill();

    jumpCtx.shadowBlur = 0;

    jumpCtx.font = '21px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    jumpCtx.textAlign = "center";
    jumpCtx.textBaseline = "middle";

    jumpCtx.fillText(bonus.symbole, cx, cy);

    jumpCtx.restore();
}


function jumpDessinerPlateformes() {
    for (const plateforme of jumpPlateformes) {
        const y = plateforme.y - jumpCamera;

        if (y < -40 || y > JUMP_HAUTEUR + 40) continue;

        const couleur = plateforme.type === "mobile"
            ? JUMP_COULEURS.mobile
            : JUMP_COULEURS.plateforme;

        jumpCtx.save();

        jumpCtx.shadowColor = "rgba(0,0,0,0.25)";
        jumpCtx.shadowBlur = 8;
        jumpCtx.shadowOffsetY = 3;

        jumpCtx.fillStyle = couleur;

        jumpRectangleArrondi(
            plateforme.x,
            y,
            plateforme.largeur,
            plateforme.hauteur,
            7
        );

        jumpCtx.fill();

        jumpCtx.shadowBlur = 0;
        jumpCtx.shadowOffsetY = 0;

        jumpCtx.fillStyle = "rgba(255,255,255,0.45)";

        jumpRectangleArrondi(
            plateforme.x + 5,
            y + 2,
            Math.max(8, plateforme.largeur - 10),
            3,
            2
        );

        jumpCtx.fill();

        if (plateforme.type === "mobile") {
            jumpTexte(
                "↔",
                plateforme.x + plateforme.largeur / 2,
                y + 9,
                11,
                "#ffffff",
                true
            );
        }

        jumpCtx.restore();

        if (plateforme.bonus) {
            jumpDessinerBonusPlateforme(plateforme, y);
        }
    }
}


/* =========================================================
   DESSIN DES MONSTRES
========================================================= */

function jumpDessinerMonstres() {
    if (jumpBoss || !jumpMonstres.length) return;

    const maintenant = performance.now();

    for (const monstre of jumpMonstres) {
        const x = monstre.x;
        const y = monstre.y - jumpCamera;
        const rayon = monstre.rayon;

        if (
            y < -rayon * 3 ||
            y > JUMP_HAUTEUR + rayon * 3
        ) continue;

        jumpCtx.save();

        jumpCtx.translate(x, y);

        /* APPARITION PROGRESSIVE */

        if (!monstre.actif) {
            const progression = Math.max(
                0,
                Math.min(
                    1,
                    monstre.apparition / monstre.apparitionDuree
                )
            );

            // Transition douce.
            const douceur =
                progression * progression * (3 - 2 * progression);

            const taille = 0.15 + douceur * 0.85;

            const pulsation =
                1 + Math.sin(maintenant / 90) * 0.08;

            const opacite = 0.2 + douceur * 0.8;

            // Halo d'avertissement.
            jumpCtx.globalAlpha = 1 - progression * 0.35;

            jumpCtx.shadowColor = monstre.couleur;
            jumpCtx.shadowBlur = 12 + douceur * 22;

            jumpCtx.strokeStyle = monstre.couleur;
            jumpCtx.lineWidth = 2 + douceur * 2;

            jumpCtx.beginPath();

            jumpCtx.arc(
                0,
                0,
                rayon * (0.8 + progression * 1.1) * pulsation,
                0,
                Math.PI * 2
            );

            jumpCtx.stroke();

            // Petite lueur au centre.
            jumpCtx.globalAlpha = opacite;
            jumpCtx.fillStyle = monstre.couleur;

            jumpCtx.beginPath();

            jumpCtx.arc(
                0,
                0,
                rayon * 0.3 * taille,
                0,
                Math.PI * 2
            );

            jumpCtx.fill();

            // Corps qui grandit progressivement.
            jumpCtx.globalAlpha = douceur;
            jumpCtx.shadowBlur = 16;

            jumpCtx.scale(taille, taille);

            jumpCtx.fillStyle = monstre.couleur;

            jumpCtx.beginPath();
            jumpCtx.arc(0, 0, rayon, 0, Math.PI * 2);
            jumpCtx.fill();

            // Les yeux et la bouche apparaissent progressivement.
            jumpCtx.globalAlpha = douceur;

            jumpCtx.shadowBlur = 0;

            jumpCtx.fillStyle = "#ffffff";

            jumpCtx.beginPath();

            jumpCtx.arc(
                -rayon * 0.35,
                -rayon * 0.12,
                rayon * 0.22,
                0,
                Math.PI * 2
            );

            jumpCtx.arc(
                rayon * 0.35,
                -rayon * 0.12,
                rayon * 0.22,
                0,
                Math.PI * 2
            );

            jumpCtx.fill();

            jumpCtx.fillStyle = "#24152f";

            jumpCtx.beginPath();

            jumpCtx.arc(
                -rayon * 0.35,
                -rayon * 0.08,
                rayon * 0.10,
                0,
                Math.PI * 2
            );

            jumpCtx.arc(
                rayon * 0.35,
                -rayon * 0.08,
                rayon * 0.10,
                0,
                Math.PI * 2
            );

            jumpCtx.fill();

            jumpCtx.restore();
            continue;
        }

        /* MONSTRE ENTIÈREMENT APPARU */

        jumpCtx.shadowColor = monstre.couleur;
        jumpCtx.shadowBlur = 16;

        jumpCtx.fillStyle = monstre.couleur;

        jumpCtx.beginPath();
        jumpCtx.arc(0, 0, rayon, 0, Math.PI * 2);
        jumpCtx.fill();

        jumpCtx.shadowBlur = 0;

        // Yeux.
        jumpCtx.fillStyle = "#ffffff";

        jumpCtx.beginPath();

        jumpCtx.arc(
            -rayon * 0.35,
            -rayon * 0.12,
            rayon * 0.22,
            0,
            Math.PI * 2
        );

        jumpCtx.arc(
            rayon * 0.35,
            -rayon * 0.12,
            rayon * 0.22,
            0,
            Math.PI * 2
        );

        jumpCtx.fill();

        // Pupilles.
        jumpCtx.fillStyle = "#24152f";

        jumpCtx.beginPath();

        jumpCtx.arc(
            -rayon * 0.35,
            -rayon * 0.08,
            rayon * 0.10,
            0,
            Math.PI * 2
        );

        jumpCtx.arc(
            rayon * 0.35,
            -rayon * 0.08,
            rayon * 0.10,
            0,
            Math.PI * 2
        );

        jumpCtx.fill();

        // Bouche.
        jumpCtx.strokeStyle = "#24152f";
        jumpCtx.lineWidth = 2;
        jumpCtx.lineCap = "round";

        jumpCtx.beginPath();

        jumpCtx.arc(
            0,
            rayon * 0.20,
            rayon * 0.28,
            0.15,
            Math.PI - 0.15
        );

        jumpCtx.stroke();

        jumpCtx.restore();
    }
}

/* =========================================================
   17. DESSIN DE NINI - CHIBI LOUVE
   Nini Adventures - Version complète
   Canvas JavaScript 100% procédural
   Bleu nuit / Violet / Orange
========================================================= */

function jumpDessinerJoueur() {

    if (!jumpJoueur || !jumpCtx) return;

    /* =====================================================
       1. POSITIONNEMENT ET ÉCHELLE
    ===================================================== */

    const x = jumpJoueur.x;
    const y = jumpJoueur.y - jumpCamera;

    const largeur = jumpJoueur.largeur;
    const hauteur = jumpJoueur.hauteur;

    if (
        !Number.isFinite(x) ||
        !Number.isFinite(y) ||
        !Number.isFinite(largeur) ||
        !Number.isFinite(hauteur) ||
        largeur <= 0 ||
        hauteur <= 0
    ) return;

    const cx = x + largeur / 2;

    // Ancrage au bas de la hitbox
    const cy = y + hauteur;

    // Le dessin complet inclut les oreilles et la queue.
    // On adapte sa taille à  la hitbox sans déformation.
    const echelle = Math.min(
        largeur / 145,
        hauteur / 160
    );

    const animation = Number.isFinite(jumpJoueur.animation)
        ? jumpJoueur.animation
        : 0;

    const mouvement = Math.sin(animation * 2.5);
    const balancement = mouvement * 2.5;
    const queueMouvement = Math.sin(animation * 3) * 5;

    const glissade =
        typeof jumpGlissadeTemps !== "undefined" &&
        jumpGlissadeTemps > 0;

    const jetpack =
        typeof jumpJetpackTemps !== "undefined" &&
        jumpJetpackTemps > 0;

    const fusee =
        typeof jumpFuseeTemps !== "undefined" &&
        jumpFuseeTemps > 0;

    const propulsion = jetpack || fusee;

    const bouclier =
        typeof jumpBouclierTemps !== "undefined" &&
        jumpBouclierTemps > 0;

    /* =====================================================
       2. COULEURS ET DÉGRADÉS
    ===================================================== */

    const cheveux = jumpCtx.createLinearGradient(
        0, -145, 0, -45
    );

    cheveux.addColorStop(0, "#102653");
    cheveux.addColorStop(0.27, "#2358a0");
    cheveux.addColorStop(0.48, "#6650aa");
    cheveux.addColorStop(0.72, "#bd719e");
    cheveux.addColorStop(1, "#ff9b48");

    const oreilles = jumpCtx.createLinearGradient(
        0, -155, 0, -105
    );

    oreilles.addColorStop(0, "#102957");
    oreilles.addColorStop(1, "#527dcc");

    const kimono = jumpCtx.createLinearGradient(
        -35, -75, 35, 0
    );

    kimono.addColorStop(0, "#244c91");
    kimono.addColorStop(0.5, "#3d63b4");
    kimono.addColorStop(1, "#69419e");

    /* =====================================================
       3. DESSIN PRINCIPAL
    ===================================================== */

    jumpCtx.save();

    jumpCtx.globalAlpha = 1;
    jumpCtx.globalCompositeOperation = "source-over";
    jumpCtx.shadowColor = "transparent";
    jumpCtx.shadowBlur = 0;

    jumpCtx.translate(cx, cy);
    jumpCtx.scale(echelle, echelle);

    if (glissade) {
        jumpCtx.rotate(-0.15);
    }

    jumpCtx.lineJoin = "round";
    jumpCtx.lineCap = "round";

    /* -----------------------------------------------------
       OMBRE
    ----------------------------------------------------- */

    jumpCtx.fillStyle = "rgba(0,0,0,0.22)";

    jumpCtx.beginPath();
    jumpCtx.ellipse(0, 3, 29, 5, 0, 0, Math.PI * 2);
    jumpCtx.fill();

    /* -----------------------------------------------------
       QUEUE DE LOUVE
    ----------------------------------------------------- */

    jumpCtx.save();

    jumpCtx.translate(19, -35);
    jumpCtx.rotate(-0.3 + queueMouvement * 0.012);

    const queue = jumpCtx.createLinearGradient(
        -5, -15, 52, 35
    );

    queue.addColorStop(0, "#183a77");
    queue.addColorStop(0.4, "#5262ad");
    queue.addColorStop(0.72, "#9d83d0");
    queue.addColorStop(1, "#f5eaff");

    jumpCtx.fillStyle = queue;

    jumpCtx.beginPath();
    jumpCtx.moveTo(-5, 0);
    jumpCtx.bezierCurveTo(8, -23, 35, -31, 51, -12);
    jumpCtx.bezierCurveTo(72, 10, 52, 34, 30, 28);
    jumpCtx.bezierCurveTo(10, 26, -1, 15, -5, 0);
    jumpCtx.closePath();
    jumpCtx.fill();

    // Pointe blanche
    jumpCtx.fillStyle = "#f8efff";

    jumpCtx.beginPath();
    jumpCtx.moveTo(48, 8);
    jumpCtx.quadraticCurveTo(67, 1, 56, -13);
    jumpCtx.quadraticCurveTo(78, 13, 49, 32);
    jumpCtx.quadraticCurveTo(43, 22, 48, 8);
    jumpCtx.closePath();
    jumpCtx.fill();

    // Reflets
    jumpCtx.strokeStyle = "rgba(255,255,255,0.55)";
    jumpCtx.lineWidth = 2.5;

    jumpCtx.beginPath();
    jumpCtx.moveTo(5, -3);
    jumpCtx.quadraticCurveTo(27, -22, 43, -15);
    jumpCtx.stroke();

    jumpCtx.restore();

    /* -----------------------------------------------------
       CHEVEUX ARRIÈRE
    ----------------------------------------------------- */

    jumpCtx.fillStyle = cheveux;

    jumpCtx.beginPath();
    jumpCtx.moveTo(-27, -111);
    jumpCtx.quadraticCurveTo(-42, -90, -35, -58);
    jumpCtx.lineTo(-25, -42);
    jumpCtx.lineTo(-14, -69);
    jumpCtx.lineTo(0, -48);
    jumpCtx.lineTo(15, -69);
    jumpCtx.lineTo(27, -42);
    jumpCtx.quadraticCurveTo(42, -75, 34, -105);
    jumpCtx.quadraticCurveTo(23, -130, 0, -128);
    jumpCtx.quadraticCurveTo(-24, -132, -27, -111);
    jumpCtx.closePath();
    jumpCtx.fill();

    /* -----------------------------------------------------
       JAMBES ET CHAUSSURES
    ----------------------------------------------------- */

    jumpCtx.strokeStyle = "#283b72";
    jumpCtx.lineWidth = 9;

    jumpCtx.beginPath();

    jumpCtx.moveTo(-9, -15);
    jumpCtx.lineTo(-11 + balancement, -1);

    jumpCtx.moveTo(9, -15);
    jumpCtx.lineTo(11 - balancement, -1);

    jumpCtx.stroke();

    // Chaussures
    jumpCtx.fillStyle = "#e9dcff";

    jumpCtx.beginPath();
    jumpCtx.ellipse(
        -13 + balancement, 0, 10, 5,
        -0.15, 0, Math.PI * 2
    );

    jumpCtx.ellipse(
        13 - balancement, 0, 10, 5,
        0.15, 0, Math.PI * 2
    );

    jumpCtx.fill();

    jumpCtx.strokeStyle = "#9d79d5";
    jumpCtx.lineWidth = 1.5;

    jumpCtx.beginPath();
    jumpCtx.moveTo(-18 + balancement, 1);
    jumpCtx.lineTo(-9 + balancement, 1);
    jumpCtx.moveTo(8 - balancement, 1);
    jumpCtx.lineTo(18 - balancement, 1);
    jumpCtx.stroke();

    /* -----------------------------------------------------
       CORPS ET KIMONO
    ----------------------------------------------------- */

    jumpCtx.fillStyle = kimono;

    jumpCtx.beginPath();
    jumpCtx.moveTo(-15, -66);
    jumpCtx.quadraticCurveTo(-26, -62, -25, -43);
    jumpCtx.lineTo(-19, -16);
    jumpCtx.quadraticCurveTo(0, -8, 19, -16);
    jumpCtx.lineTo(25, -43);
    jumpCtx.quadraticCurveTo(26, -62, 15, -66);
    jumpCtx.closePath();
    jumpCtx.fill();

    // Manches larges
    jumpCtx.fillStyle = "#51419b";

    jumpCtx.beginPath();
    jumpCtx.moveTo(-14, -61);
    jumpCtx.quadraticCurveTo(-34, -68, -38, -43);
    jumpCtx.lineTo(-23, -25);
    jumpCtx.lineTo(-13, -38);
    jumpCtx.closePath();
    jumpCtx.fill();

    jumpCtx.beginPath();
    jumpCtx.moveTo(14, -61);
    jumpCtx.quadraticCurveTo(34, -68, 38, -43);
    jumpCtx.lineTo(23, -25);
    jumpCtx.lineTo(13, -38);
    jumpCtx.closePath();
    jumpCtx.fill();

    // Liserés des manches
    jumpCtx.strokeStyle = "#b69af0";
    jumpCtx.lineWidth = 2;

    jumpCtx.beginPath();
    jumpCtx.moveTo(-34, -43);
    jumpCtx.lineTo(-23, -30);
    jumpCtx.moveTo(34, -43);
    jumpCtx.lineTo(23, -30);
    jumpCtx.stroke();

    // Col du kimono
    jumpCtx.fillStyle = "#f5eaff";

    jumpCtx.beginPath();
    jumpCtx.moveTo(-9, -65);
    jumpCtx.lineTo(0, -38);
    jumpCtx.lineTo(9, -65);
    jumpCtx.lineTo(15, -60);
    jumpCtx.lineTo(0, -30);
    jumpCtx.lineTo(-15, -60);
    jumpCtx.closePath();
    jumpCtx.fill();

    jumpCtx.strokeStyle = "#a37bdc";
    jumpCtx.lineWidth = 2;

    jumpCtx.beginPath();
    jumpCtx.moveTo(-9, -65);
    jumpCtx.lineTo(0, -38);
    jumpCtx.lineTo(9, -65);
    jumpCtx.stroke();

    // Ceinture
    jumpCtx.fillStyle = "#a36ce0";
    jumpCtx.fillRect(-21, -32, 42, 8);

    // NÅ“ud
    jumpCtx.fillStyle = "#d7a8ff";

    jumpCtx.beginPath();
    jumpCtx.ellipse(-5, -28, 6, 4, -0.5, 0, Math.PI * 2);
    jumpCtx.ellipse(5, -28, 6, 4, 0.5, 0, Math.PI * 2);
    jumpCtx.fill();

    jumpCtx.fillStyle = "#ffb65c";

    jumpCtx.beginPath();
    jumpCtx.arc(0, -28, 3, 0, Math.PI * 2);
    jumpCtx.fill();

    /* -----------------------------------------------------
       OREILLES DE LOUVE
    ----------------------------------------------------- */

    function dessinerOreille(xOreille, sens) {

        jumpCtx.save();

        jumpCtx.translate(xOreille, -110);
        jumpCtx.scale(sens, 1);

        jumpCtx.fillStyle = oreilles;

        jumpCtx.beginPath();
        jumpCtx.moveTo(-13, 12);
        jumpCtx.quadraticCurveTo(-23, -20, -7, -39);
        jumpCtx.quadraticCurveTo(5, -46, 15, 12);
        jumpCtx.closePath();
        jumpCtx.fill();

        jumpCtx.strokeStyle = "#203d77";
        jumpCtx.lineWidth = 2;
        jumpCtx.stroke();

        // Intérieur violet
        jumpCtx.fillStyle = "#d4a0e9";

        jumpCtx.beginPath();
        jumpCtx.moveTo(-6, 2);
        jumpCtx.quadraticCurveTo(-14, -22, -7, -31);
        jumpCtx.quadraticCurveTo(3, -20, 8, 3);
        jumpCtx.closePath();
        jumpCtx.fill();

        jumpCtx.restore();
    }

    dessinerOreille(-21, 1);
    dessinerOreille(21, -1);

    /* -----------------------------------------------------
       TÊTE
    ----------------------------------------------------- */

    jumpCtx.fillStyle = "#ffe1d8";

    jumpCtx.beginPath();
    jumpCtx.ellipse(0, -91, 29, 31, 0, 0, Math.PI * 2);
    jumpCtx.fill();

    // Ombre du visage
    jumpCtx.fillStyle = "#f4c8c6";

    jumpCtx.beginPath();
    jumpCtx.ellipse(0, -69, 13, 5, 0, 0, Math.PI);
    jumpCtx.fill();

    /* -----------------------------------------------------
       CHEVEUX AVANT
    ----------------------------------------------------- */

    jumpCtx.fillStyle = cheveux;

    jumpCtx.beginPath();
    jumpCtx.ellipse(0, -111, 30, 18, 0, Math.PI, Math.PI * 2);
    jumpCtx.fill();

    // Frange
    jumpCtx.beginPath();
    jumpCtx.moveTo(-28, -104);
    jumpCtx.quadraticCurveTo(-18, -124, -5, -112);
    jumpCtx.quadraticCurveTo(7, -130, 19, -109);
    jumpCtx.quadraticCurveTo(31, -103, 26, -91);
    jumpCtx.quadraticCurveTo(12, -101, 5, -94);
    jumpCtx.quadraticCurveTo(-10, -104, -20, -90);
    jumpCtx.closePath();
    jumpCtx.fill();

    // Mèche gauche
    jumpCtx.beginPath();
    jumpCtx.moveTo(-26, -103);
    jumpCtx.quadraticCurveTo(-34, -78, -23, -57);
    jumpCtx.lineTo(-14, -79);
    jumpCtx.closePath();
    jumpCtx.fill();

    // Mèche droite
    jumpCtx.beginPath();
    jumpCtx.moveTo(26, -103);
    jumpCtx.quadraticCurveTo(34, -78, 23, -57);
    jumpCtx.lineTo(14, -79);
    jumpCtx.closePath();
    jumpCtx.fill();

    // Reflets bleus
    jumpCtx.strokeStyle = "rgba(153,205,255,0.85)";
    jumpCtx.lineWidth = 3;

    jumpCtx.beginPath();
    jumpCtx.moveTo(-17, -115);
    jumpCtx.quadraticCurveTo(-5, -124, 9, -114);
    jumpCtx.stroke();

    /* -----------------------------------------------------
       YEUX VIOLETS
    ----------------------------------------------------- */

    const yeux = jumpCtx.createRadialGradient(
        0, -94, 1,
        0, -94, 10
    );

    yeux.addColorStop(0, "#eac4ff");
    yeux.addColorStop(0.4, "#a45bd8");
    yeux.addColorStop(1, "#49317f");

    jumpCtx.fillStyle = yeux;

    jumpCtx.beginPath();
    jumpCtx.ellipse(-11, -93, 5, 7, 0, 0, Math.PI * 2);
    jumpCtx.ellipse(11, -93, 5, 7, 0, 0, Math.PI * 2);
    jumpCtx.fill();

    // Reflets
    jumpCtx.fillStyle = "#ffffff";

    jumpCtx.beginPath();
    jumpCtx.arc(-12, -96, 2, 0, Math.PI * 2);
    jumpCtx.arc(10, -96, 2, 0, Math.PI * 2);
    jumpCtx.fill();

    // Sourcils
    jumpCtx.strokeStyle = "#493c78";
    jumpCtx.lineWidth = 1.5;

    jumpCtx.beginPath();
    jumpCtx.moveTo(-16, -103);
    jumpCtx.quadraticCurveTo(-11, -106, -7, -102);
    jumpCtx.moveTo(7, -102);
    jumpCtx.quadraticCurveTo(11, -106, 16, -103);
    jumpCtx.stroke();

    /* -----------------------------------------------------
       VISAGE
    ----------------------------------------------------- */

    // Joues roses
    jumpCtx.fillStyle = "rgba(255,120,155,0.4)";

    jumpCtx.beginPath();
    jumpCtx.ellipse(-21, -80, 5, 3, 0, 0, Math.PI * 2);
    jumpCtx.ellipse(21, -80, 5, 3, 0, 0, Math.PI * 2);
    jumpCtx.fill();

    // Petit nez
    jumpCtx.fillStyle = "#c47c91";

    jumpCtx.beginPath();
    jumpCtx.arc(0, -79, 2, 0, Math.PI * 2);
    jumpCtx.fill();

    // Sourire
    jumpCtx.strokeStyle = "#b76583";
    jumpCtx.lineWidth = 1.8;

    jumpCtx.beginPath();
    jumpCtx.arc(0, -76, 5, 0.15, Math.PI - 0.15);
    jumpCtx.stroke();

    /* -----------------------------------------------------
       FLEUR VIOLETTE ET ORANGE
    ----------------------------------------------------- */

    jumpCtx.save();

    jumpCtx.translate(-23, -120);
    jumpCtx.rotate(-0.2);

    jumpCtx.fillStyle = "#a875e9";

    for (let i = 0; i < 5; i++) {

        const angle = i * Math.PI * 2 / 5;

        jumpCtx.beginPath();
        jumpCtx.ellipse(
            Math.cos(angle) * 5,
            Math.sin(angle) * 5,
            4,
            6,
            angle,
            0,
            Math.PI * 2
        );
        jumpCtx.fill();
    }

    jumpCtx.fillStyle = "#ffad55";

    jumpCtx.beginPath();
    jumpCtx.arc(0, 0, 3, 0, Math.PI * 2);
    jumpCtx.fill();

    jumpCtx.restore();

    /* -----------------------------------------------------
       MOTIFS DU KIMONO
    ----------------------------------------------------- */

    jumpCtx.fillStyle = "#f5d6ff";

    jumpCtx.beginPath();
    jumpCtx.arc(-12, -48, 2, 0, Math.PI * 2);
    jumpCtx.arc(12, -48, 2, 0, Math.PI * 2);
    jumpCtx.fill();

    // Étoile
    jumpCtx.strokeStyle = "#ffd38a";
    jumpCtx.lineWidth = 1.5;

    jumpCtx.beginPath();
    jumpCtx.moveTo(0, -57);
    jumpCtx.lineTo(0, -49);
    jumpCtx.moveTo(-4, -53);
    jumpCtx.lineTo(4, -53);
    jumpCtx.stroke();

    /* -----------------------------------------------------
       BOUCLIER
    ----------------------------------------------------- */

    if (bouclier) {

        jumpCtx.strokeStyle = "rgba(145,135,255,0.85)";
        jumpCtx.lineWidth = 4;

        jumpCtx.beginPath();
        jumpCtx.ellipse(0, -65, 48, 72, 0, 0, Math.PI * 2);
        jumpCtx.stroke();

        jumpCtx.strokeStyle = "rgba(225,215,255,0.5)";
        jumpCtx.lineWidth = 2;

        jumpCtx.beginPath();
        jumpCtx.ellipse(0, -65, 43, 67, 0, 0, Math.PI * 2);
        jumpCtx.stroke();
    }

    /* =====================================================
       4. FIN DU DESSIN DU PERSONNAGE
    ===================================================== */

    jumpCtx.restore();

    /* =====================================================
       5. FLAMMES DU JETPACK ET DE LA FUSÉE
       Dessinées en coordonnées écran
    ===================================================== */

    if (propulsion) {

        jumpCtx.save();

        jumpCtx.globalAlpha = 1;
        jumpCtx.globalCompositeOperation = "source-over";
        jumpCtx.shadowColor = "transparent";
        jumpCtx.shadowBlur = 0;

        const temps = performance.now() / 65;

        const flammeGauche = Math.sin(temps) * 2;
        const flammeDroite = Math.cos(temps * 1.2) * 2;

        function dessinerFlamme(fx, fy, variation) {

            jumpCtx.save();

            jumpCtx.translate(fx, fy);
            jumpCtx.scale(echelle, echelle);

            // Contour extérieur
            jumpCtx.fillStyle = "#d94b00";

            jumpCtx.beginPath();
            jumpCtx.moveTo(-7, -2);
            jumpCtx.quadraticCurveTo(
                -10, 8 + variation,
                0, 17 + variation
            );
            jumpCtx.quadraticCurveTo(
                10, 8 + variation,
                7, -2
            );
            jumpCtx.closePath();
            jumpCtx.fill();

            // Flamme orange
            jumpCtx.fillStyle = "#ff7900";

            jumpCtx.beginPath();
            jumpCtx.moveTo(-5, 0);
            jumpCtx.quadraticCurveTo(
                -7, 8 + variation,
                0, 14 + variation
            );
            jumpCtx.quadraticCurveTo(
                7, 8 + variation,
                5, 0
            );
            jumpCtx.closePath();
            jumpCtx.fill();

            // CÅ“ur jaune
            jumpCtx.fillStyle = "#ffe64a";

            jumpCtx.beginPath();
            jumpCtx.moveTo(-3, 5);
            jumpCtx.quadraticCurveTo(
                -3, 10 + variation,
                0, 12 + variation
            );
            jumpCtx.quadraticCurveTo(
                3, 10 + variation,
                3, 5
            );
            jumpCtx.closePath();
            jumpCtx.fill();

            // Centre clair
            jumpCtx.fillStyle = "#fff8c7";

            jumpCtx.beginPath();
            jumpCtx.ellipse(
                0,
                9 + variation,
                1.7,
                3,
                0,
                0,
                Math.PI * 2
            );
            jumpCtx.fill();

            jumpCtx.restore();
        }

        // Position des flammes sous le personnage
        dessinerFlamme(
            cx - 12 * echelle,
            cy - 3 * echelle,
            flammeGauche
        );

        dessinerFlamme(
            cx + 12 * echelle,
            cy - 3 * echelle,
            flammeDroite
        );

        jumpCtx.restore();
    }
}

/* =========================================================
   18. DESSIN DES VIES
========================================================= */

function jumpDessinerVies() {
    jumpCtx.save();

    jumpCtx.fillStyle = "rgba(15,12,30,0.82)";
    jumpRectangleArrondi(12, 96, 142, 35, 9);
    jumpCtx.fill();

    jumpTexte("VIES", 42, 113, 11, "#ffffff", true);

    for (let i = 0; i < JUMP_VIES_MAX; i++) {
        const x = 70 + i * 15;

        jumpCtx.font = '15px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
        jumpCtx.textAlign = "center";
        jumpCtx.textBaseline = "middle";

        jumpCtx.fillText(
            i < jumpVies ? "❤️" : "",
            x,
            113
        );
    }

    jumpCtx.restore();
}

/* =========================================================
   19. INTERFACE : SCORE, NIVEAU ET PROGRESSION
========================================================= */

function jumpDessinerInterface() {
    jumpCtx.save();

    jumpCtx.fillStyle = "rgba(15,12,30,0.82)";

    jumpRectangleArrondi(10, 10, 380, 76, 12);
    jumpCtx.fill();

    jumpTexte("HAUTEUR", 58, 25, 10, "#cfc5ff", true);
    jumpTexte(
        Math.floor(jumpHauteurMax) + " m",
        58,
        52,
        16,
        "#ffffff",
        true
    );

    jumpTexte("SCORE", 155, 25, 10, "#cfc5ff", true);
    jumpTexte(jumpScore, 155, 52, 16, "#ffffff", true);

    jumpTexte("RECORD", 245, 25, 10, "#cfc5ff", true);
    jumpTexte(jumpRecord, 245, 52, 16, "#ffffff", true);


    /* =====================================================
       COULEUR DU NIVEAU
    ===================================================== */

    const difficulte = jumpNomDifficulte(jumpNiveau);

    const niveauCouleur = difficulte === "BOSS"
        ? "#dc2626"
        : jumpNiveau >= 80
            ? "#d946ef"
            : jumpNiveau >= 60
                ? "#7c3aed"
                : "#8b5cf6";

    jumpCtx.fillStyle = niveauCouleur;

    jumpRectangleArrondi(305, 17, 76, 48, 10);
    jumpCtx.fill();

    jumpTexte("NIVEAU", 343, 29, 9, "#eee7ff", true);

    jumpTexte(
        jumpNiveau,
        343,
        48,
        17,
        "#ffffff",
        true
    );


    /* =====================================================
       BARRE DE PROGRESSION
    ===================================================== */

    jumpCtx.fillStyle = "rgba(255,255,255,0.18)";

    jumpRectangleArrondi(305, 70, 76, 5, 3);

    jumpCtx.fillStyle = "#ffd166";

    jumpRectangleArrondi(
        305,
        70,
        76 * (jumpProgressionNiveau() / 100),
        5,
        3
    );

    jumpCtx.fill();


    /* =====================================================
       DIFFICULTÉ ACTUELLE
    ===================================================== */

    const couleursDifficulte = {
        "FACILE": "#86efac",
        "NORMAL": "#93c5fd",
        "DIFFICILE": "#ffb4e1",
        "EXTRÊME": "#c4b5fd",
        "PRO": "#ffd166",
        "BOSS": "#ff5555"
    };

    const tailleDifficulte =
        difficulte === "DIFFICILE" ? 9 :
        difficulte === "EXTRÊME" ? 10 :
        difficulte === "BOSS" ? 12 : 11;

    jumpTexte(
        difficulte,
        343,
        98,
        tailleDifficulte,
        couleursDifficulte[difficulte] || "#ffffff",
        true
    );


    /* =====================================================
       BOUTON PAUSE
    ===================================================== */

    jumpCtx.fillStyle = "#a78bfa";

    jumpRectangleArrondi(342, 112, 48, 38, 10);



    /* =====================================================
       COMMANDES TACTILES
    ===================================================== */

    jumpCtx.fillStyle = "rgba(15,12,30,0.45)";

    jumpRectangleArrondi(15, 530, 105, 55, 14);
    jumpRectangleArrondi(280, 530, 105, 55, 14);


    jumpCtx.restore();

    jumpDessinerVies();
}


/* =========================================================
   20. DESSIN DU BOSS
========================================================= */

function jumpDessinerBoss() {
    if (!jumpBoss) return;

    const boss = jumpBoss;
    const temps = boss.animation;

    const x = JUMP_LARGEUR / 2;
    const y = 175 + Math.sin(temps) * 7;

    jumpCtx.save();

    // AURA DU BOSS.
    jumpCtx.shadowColor = "#ff75c8";
    jumpCtx.shadowBlur = 25;

    jumpCtx.fillStyle = "#7544a5";

    jumpCtx.beginPath();
    jumpCtx.arc(x, y, 52, 0, Math.PI * 2);
    jumpCtx.fill();

    jumpCtx.shadowBlur = 0;

    // CORPS.
    jumpCtx.fillStyle = "#4c2b76";
    jumpRectangleArrondi(x - 43, y - 30, 86, 70, 22);
    jumpCtx.fill();

    // YEUX.
    jumpCtx.fillStyle = "#ff75c8";

    jumpCtx.beginPath();
    jumpCtx.arc(x - 17, y - 5, 7, 0, Math.PI * 2);
    jumpCtx.arc(x + 17, y - 5, 7, 0, Math.PI * 2);
    jumpCtx.fill();

    // SOURCILS.
    jumpCtx.strokeStyle = "#ffd166";
    jumpCtx.lineWidth = 5;

    jumpCtx.beginPath();
    jumpCtx.moveTo(x - 28, y - 21);
    jumpCtx.lineTo(x - 8, y - 16);
    jumpCtx.moveTo(x + 28, y - 21);
    jumpCtx.lineTo(x + 8, y - 16);
    jumpCtx.stroke();

    // BOUCHE.
    jumpCtx.strokeStyle = "#ffffff";
    jumpCtx.lineWidth = 3;

    jumpCtx.beginPath();
    jumpCtx.moveTo(x - 13, y + 19);
    jumpCtx.lineTo(x + 13, y + 19);
    jumpCtx.stroke();

    jumpCtx.restore();

    // NOM ET PALIER.
    jumpTexte(
        boss.nom,
        x,
        95,
        19,
        "#ffd166",
        true
    );

    jumpTexte(
        "BOSS DU NIVEAU " + boss.niveau,
        x,
        120,
        12,
        "#ffffff",
        true
    );

    // BARRE DE VIE.
    const vieMax = Number.isFinite(boss.vieMax) ? boss.vieMax : 100;
    const vie = Number.isFinite(boss.vie) ? boss.vie : vieMax;
    const progression = jumpLimiter(
        vie / Math.max(1, vieMax),
        0,
        1
    );

    const largeurBarre = Math.min(
        260,
        JUMP_LARGEUR - 40
    );

    const barreX = (JUMP_LARGEUR - largeurBarre) / 2;

    jumpCtx.fillStyle = "rgba(0,0,0,0.55)";

    jumpRectangleArrondi(
        barreX,
        245,
        largeurBarre,
        15,
        7
    );

    jumpCtx.fill();

    jumpCtx.fillStyle = "#62d8ff";

    jumpRectangleArrondi(
        barreX,
        245,
        largeurBarre * progression,
        15,
        7
    );

    jumpCtx.fill();

    jumpTexte(
        "VIE DU BOSS : " + Math.ceil(vie) + " / " + vieMax,
        x,
        270,
        14,
        "#ffffff",
        true
    );

    /* -----------------------------------------------------
       PLATEFORME FIXE
    ----------------------------------------------------- */

    const p = boss.plateforme;

    jumpCtx.save();

    jumpCtx.shadowColor = "#64c9ff";
    jumpCtx.shadowBlur = 12;

    jumpCtx.fillStyle = "#64c9ff";

    jumpRectangleArrondi(
        p.x,
        p.y - jumpCamera,
        p.largeur,
        p.hauteur,
        8
    );

    jumpCtx.fill();

    jumpCtx.restore();

    /* -----------------------------------------------------
       PROJECTILES
    ----------------------------------------------------- */

    for (const projectile of jumpBossProjectiles) {

        jumpCtx.save();

        jumpCtx.shadowColor =
            projectile.type === "piege"
                ? "#ffd166"
                : "#ff75c8";

        jumpCtx.shadowBlur = 12;

        jumpCtx.fillStyle =
            projectile.type === "piege"
                ? "#ffd166"
                : "#ff75c8";

        jumpCtx.beginPath();

        jumpCtx.arc(
            projectile.x,
            projectile.y,
            projectile.rayon,
            0,
            Math.PI * 2
        );

        jumpCtx.fill();

        jumpCtx.restore();
    }
}

/* =========================================================
   21. EFFETS VISUELS ET MESSAGES
========================================================= */

function jumpActualiserEffets(delta) {
    if (jumpEffetMessageTemps > 0 && delta > 0) {
        jumpEffetMessageTemps = Math.max(0, jumpEffetMessageTemps - delta);
    }

    if (delta > 0 && jumpParticulesMonstre.length) {
        const facteur = delta / 16.67;
        for (const particule of jumpParticulesMonstre) {
            particule.x += particule.vitesseX * facteur;
            particule.y += particule.vitesseY * facteur;
            particule.temps -= delta;
        }
        jumpParticulesMonstre = jumpParticulesMonstre.filter(p => p.temps > 0);
    }
}

function jumpDessinerParticulesMonstre() {
    if (jumpParticulesMonstre.length) {
        jumpCtx.save();
        for (const particule of jumpParticulesMonstre) {
            jumpCtx.globalAlpha = Math.min(1, particule.temps / 500);
            jumpCtx.fillStyle = particule.couleur;
            jumpCtx.beginPath();
            jumpCtx.arc(particule.x, particule.y - jumpCamera, particule.rayon, 0, Math.PI * 2);
            jumpCtx.fill();
        }
        jumpCtx.restore();
    }
}

function jumpDessinerEffets() {
    if (jumpEffetMessageTemps > 0) {
        const alpha = Math.min(
            1,
            jumpEffetMessageTemps / 250
        );

        jumpCtx.save();

        jumpCtx.globalAlpha = alpha;
        jumpCtx.fillStyle = "rgba(25,18,45,0.82)";

        jumpRectangleArrondi(45, 205, 310, 65, 16);
        jumpCtx.fill();

        jumpTexte(
            jumpEffetMessage,
            JUMP_LARGEUR / 2,
            237,
            22,
            "#ffd166",
            true
        );

        jumpCtx.restore();
    }

    if (jumpJetpackTemps > 0 || jumpFuseeTemps > 0) {
        const temps = jumpJetpackTemps > 0
            ? jumpJetpackTemps
            : jumpFuseeTemps;

        // Arrondi inférieur pour ne jamais afficher 4 au démarrage.
        const secondes = Math.ceil(temps / 1000 - 0.001);

        jumpCtx.save();

        jumpCtx.fillStyle = "rgba(15,12,30,0.75)";

        jumpRectangleArrondi(12, 140, 125, 35, 9);
        jumpCtx.fill();

        jumpTexte(
            "BOOST : " + secondes + "s",
            74,
            157,
            13,
            "#ffd166",
            true
        );

        jumpCtx.restore();
    }
}


/* =========================================================
   22. ÉCRAN DE DÉCOMPTE
========================================================= */

function jumpDessinerDecompte() {
    if (jumpEtat !== "countdown") return;

    const nombre = Math.ceil(jumpCompteARebours / 1000);

    jumpCtx.save();

    jumpCtx.fillStyle = "rgba(12,9,25,0.55)";
    jumpCtx.fillRect(0, 0, JUMP_LARGEUR, JUMP_HAUTEUR);

    const texte = nombre > 0 ? nombre : "GO !";
    const taille = nombre > 0 ? 90 : 68;

    jumpCtx.shadowColor = "#a78bfa";
    jumpCtx.shadowBlur = 25;

    jumpTexte(
        texte,
        JUMP_LARGEUR / 2,
        JUMP_HAUTEUR / 2,
        taille,
        "#ffffff",
        true
    );

    jumpCtx.restore();
}


/* =========================================================
   23. ÉCRAN MENU
========================================================= */

function jumpDessinerMenu() {
    jumpDessinerFond();

    jumpCtx.save();

    jumpCtx.fillStyle = "rgba(16,12,32,0.78)";

    jumpRectangleArrondi(25, 115, 350, 370, 22);
    jumpCtx.fill();

    jumpTexte("NINI JUMP", 200, 165, 34, "#ffd166", true);
    jumpTexte("Aventure verticale", 200, 200, 16, "#ffffff");

    jumpCtx.font = '70px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
    jumpCtx.textAlign = "center";
    jumpCtx.textBaseline = "middle";

    jumpCtx.fillText("º", 200, 275);

    jumpTexte(
        "Des niveaux à  l'infini !",
        200,
        340,
        18,
        "#ffffff",
        true
    );

    jumpTexte(
        "Un boss tous les 100 niveaux.",
        200,
        370,
        13,
        "#d8d0f0"
    );

    jumpBoutonGraphique(
        80,
        405,
        240,
        52,
        "JOUER",
        "#8b5cf6"
    );

    jumpTexte(
        "Record : " + jumpRecord,
        200,
        475,
        15,
        "#ffd166",
        true
    );

    jumpCtx.restore();
}


/* =========================================================
   24. ÉCRAN PAUSE
========================================================= */

function jumpDessinerPause() {
    jumpCtx.save();

    jumpCtx.fillStyle = "rgba(12,9,25,0.76)";
    jumpCtx.fillRect(0, 0, JUMP_LARGEUR, JUMP_HAUTEUR);

    jumpCtx.fillStyle = "rgba(31,24,55,0.96)";

    jumpRectangleArrondi(35, 120, 330, 360, 22);
    jumpCtx.fill();

    jumpTexte("PAUSE", 200, 165, 35, "#ffd166", true);

    jumpTexte(
        "Niveau " + jumpNiveau,
        200,
        210,
        18,
        "#ffffff",
        true
    );

    jumpTexte(
        "Hauteur : " + Math.floor(jumpHauteurMax) + " m",
        200,
        235,
        15,
        "#d8d0f0"
    );

    const reprendre = JUMP_BOUTONS_PAUSE.reprendre;
    jumpBoutonGraphique(
        reprendre.x, reprendre.y, reprendre.largeur, reprendre.hauteur,
        "REPRENDRE",
        "#8b5cf6"
    );

    const sauvegarder = JUMP_BOUTONS_PAUSE.sauvegarder;
    jumpBoutonGraphique(
        sauvegarder.x, sauvegarder.y, sauvegarder.largeur, sauvegarder.hauteur,
        "SAUVEGARDER",
        "#4c9fba"
    );

    const recommencer = JUMP_BOUTONS_PAUSE.recommencer;
    jumpBoutonGraphique(
        recommencer.x, recommencer.y, recommencer.largeur, recommencer.hauteur,
        "RECOMMENCER",
        "#d65b91"
    );

    if (jumpPauseSauvegardeMessage) {
        jumpTexte(
            jumpPauseSauvegardeMessage,
            200,
            438,
            11,
            jumpPauseSauvegardeMessage === "PARTIE SAUVEGARDÉE"
                ? "#a9f6c8"
                : "#ffd0a8",
            true
        );
    }

    jumpCtx.restore();
}


/* =========================================================
   25. ÉCRAN GAME OVER
========================================================= */

function jumpDessinerGameOver() {
    jumpCtx.save();

    jumpCtx.fillStyle = "rgba(12,9,25,0.82)";
    jumpCtx.fillRect(0, 0, JUMP_LARGEUR, JUMP_HAUTEUR);

    jumpCtx.fillStyle = "rgba(31,24,55,0.97)";

    jumpRectangleArrondi(30, 125, 340, 350, 22);
    jumpCtx.fill();

    jumpTexte(
        "PARTIE TERMINÉE",
        200,
        180,
        25,
        "#ff8ba7",
        true
    );

    jumpTexte(
        "Niveau atteint : " + jumpNiveau,
        200,
        240,
        18,
        "#ffffff",
        true
    );

    jumpTexte(
        "Hauteur : " + Math.floor(jumpHauteurMax) + " m",
        200,
        275,
        16,
        "#d8d0f0"
    );

    jumpTexte(
        "Score : " + jumpScore,
        200,
        310,
        20,
        "#ffd166",
        true
    );

    jumpTexte(
        "Record : " + jumpRecord,
        200,
        345,
        16,
        "#ffffff"
    );

    jumpBoutonGraphique(
        75,
        385,
        250,
        48,
        "REJOUER",
        "#8b5cf6"
    );

    jumpCtx.restore();
}


/* =========================================================
   26. FIN DE PARTIE
========================================================= */

function jumpTerminerPartie() {
    if (jumpEtat === "gameover") return;

    if (!jumpTutorielActif) jumpEffacerProgression();
    jumpAfficherAideBossTutoriel(false);
    jumpEtat = "gameover";

    jumpTouches.gauche = false;
    jumpTouches.droite = false;

    jumpSauvegarderRecord();

    jumpSonFin();

    jumpAnnulerAnimation();
    jumpDessiner();
}

/* =========================================================
   27. DESSIN GLOBAL
========================================================= */

function jumpAvecDecalageUI(dessiner) {
    jumpCtx.save();
    jumpCtx.translate(0, jumpDecalageUI);
    dessiner();
    jumpCtx.restore();
}

function jumpDessiner() {
    if (!jumpCanvas || !jumpCtx) return;

    const zone = jumpCanvas.parentElement;
    const masquerAide = jumpEtat !== "playing";
    if (zone && zone.classList.contains("jump-masquer-aide") !== masquerAide) {
        zone.classList.toggle("jump-masquer-aide", masquerAide);
    }

    if (jumpCommandesTactiles) {
        const masquer = jumpEtat !== "playing" && jumpEtat !== "countdown";
        if (jumpCommandesTactiles.hidden !== masquer) {
            jumpCommandesTactiles.hidden = masquer;
            if (!masquer) jumpAjusterTailleCommandes();
        }
        const decompte = jumpEtat === "countdown";
        if (jumpCommandesTactiles.classList.contains("jump-decompte") !== decompte) {
            jumpCommandesTactiles.classList.toggle("jump-decompte", decompte);
        }
    }

    jumpCtx.setTransform(jumpEchelle, 0, 0, jumpEchelle, 0, 0);
    jumpCtx.imageSmoothingEnabled = true;
    jumpCtx.imageSmoothingQuality = "high";

    jumpCtx.clearRect(0, 0, JUMP_LARGEUR, JUMP_HAUTEUR);

    if (jumpEtat === "menu") {
        jumpAvecDecalageUI(jumpDessinerMenu);
        return;
    }

    jumpDessinerFond();

    if (jumpBoss) {
        jumpDessinerBoss();
    } else {
        jumpDessinerPlateformes();

        // MONSTRES : derrière Nini.
        jumpDessinerMonstres();
    }

    jumpDessinerJoueur();

    if (jumpBoss) {
        jumpDessinerProjectilesJoueur();
    }

    jumpDessinerInterface();

    if (jumpEtat === "countdown") {
        jumpAvecDecalageUI(jumpDessinerDecompte);
    }

    if (jumpEtat === "paused") {
        jumpAvecDecalageUI(jumpDessinerPause);
    }

    if (jumpEtat === "gameover") {
        jumpAvecDecalageUI(jumpDessinerGameOver);
    }

    jumpDessinerParticulesMonstre();
    jumpDessinerEffets();

    // Célébration au premier plan.
    jumpDessinerCelebrationNiveau();

    if (jumpEtat === "tutorialComplete") {
        jumpAvecDecalageUI(jumpDessinerTutorielTermine);
    } else if (jumpTutorielActif && jumpEtat === "playing") {
        jumpDessinerTutoriel();
    }
}

/* =========================================================
   28. BOUCLE PRINCIPALE
========================================================= */

function jumpAnnulerAnimation() {
    jumpArreterSonPropulsion();
    if (jumpAnimation !== null) {
        cancelAnimationFrame(jumpAnimation);
        jumpAnimation = null;
    }
}

/* =========================================================
   DÉMARRAGE D'UN BOSS
========================================================= */

function jumpDemarrerBoss(niveau) {
    if (jumpBoss || jumpEtat !== "playing" || jumpVies <= 0) return;
    if (!jumpJoueur) return;

    const numero = Math.floor(niveau / 100);

    jumpBossProjectiles = [];
    jumpProjectilesJoueur = [];
    jumpMonstres = [];
    jumpTempsApparitionMonstre = 0;

    // Position de la plateforme à  82 % de l'écran.
    const plateformeEcranY =
        JUMP_HAUTEUR * 0.82;

    // Position de la plateforme dans le monde.
    const plateformeY =
        jumpCamera + plateformeEcranY;

    const vieMax = jumpTutorielActif
        ? 60
        : 100 + Math.max(0, numero - 1) * 25;

    jumpBoss = {
        numero: numero,
        nom: "BOSS " + numero,
        niveau: niveau,
        temps: 0,
        animation: 0,
        tirTemps: 0,
        vie: vieMax,
        vieMax,
        tirJoueurCooldown: 0,

        plateforme: {
            x: 0,
            y: plateformeY,
            largeur: JUMP_LARGEUR,
            hauteur: 14
        }
    };

    // Place Nini juste au-dessus de la plateforme.
    jumpJoueur.y =
        plateformeY - jumpJoueur.hauteur;

    // Nini commence par un saut.
    jumpJoueur.vitesseY =
        JUMP_PHYSIQUE.saut;
    jumpCameraFigee = false;

    jumpSon(300, 0.3, "sawtooth");
    jumpAfficherEffet("UN BOSS APPROCHE !");
}

/* =========================================================
   VÉRIFICATION DES PALIERS DE BOSS
========================================================= */

function jumpVerifierPalierBoss() {
    if (jumpBoss || jumpEtat !== "playing" || jumpVies <= 0) return;

    const prochainBoss = (jumpBossTermines + 1) * 100;
    const hauteurBoss = jumpHauteurPourNiveau(prochainBoss);

    if (jumpHauteurMax >= hauteurBoss) {
        jumpNiveau = prochainBoss;
        jumpDifficulte = prochainBoss;

        jumpMonstres = [];
        jumpTempsApparitionMonstre = 0;

        jumpDemarrerBoss(prochainBoss);
    }
}


/* =========================================================
   BOUCLE PRINCIPALE
========================================================= */

function jumpBoucle(timestamp) {
    if (!jumpCanvas || !jumpCtx) return;

    if (!jumpDerniereFrame) {
        jumpDerniereFrame = timestamp;
    }

    const delta = Math.min(
        timestamp - jumpDerniereFrame,
        40
    );

    jumpDerniereFrame = timestamp;


    // DÉCOMPTE AVANT LE DÉBUT DE LA PARTIE.
    if (jumpEtat === "countdown") {
        jumpCompteARebours -= delta;

        const nombre = Math.ceil(
            Math.max(0, jumpCompteARebours) / 1000
        );

        if (nombre !== jumpDernierNombre) {
            jumpDernierNombre = nombre;

            if (nombre > 0) {
                jumpSon(
                    400 + nombre * 100,
                    0.12,
                    "triangle"
                );
            }
        }

        if (jumpCompteARebours <= 0) {
            jumpEtat = "playing";
            jumpDerniereFrame = timestamp;

            jumpSon(850, 0.2, "triangle");
        }

        jumpDessiner();

        jumpAnimation = requestAnimationFrame(jumpBoucle);
        return;
    }


    // MENU, PAUSE, GAME OVER OU AUTRE ÉTAT INACTIF.
    if (jumpEtat !== "playing") {
        jumpDessiner();
        return;
    }


    // COMBAT CONTRE UN BOSS.
    if (jumpBoss) {
        jumpBossActualiser(delta);

        if (jumpEtat !== "playing") {
            jumpDessiner();
            return;
        }

        if (jumpVerifierChuteMortelle()) {
            return;
        }

    } else {

        // NIVEAUX NORMAUX.
        const anciennePositionY = jumpJoueur.y;

        jumpDeplacerJoueur(delta);
        jumpDeplacerPlateformes(delta);

        jumpVerifierPlateformes(anciennePositionY);

        jumpActualiserCamera();
        jumpGenererMonde();

        // ACTUALISATION DES MONSTRES.
        jumpActualiserMonstres(delta, anciennePositionY);

        jumpVerifierPalierBoss();

        if (jumpEtat !== "playing") {
            jumpDessiner();
            return;
        }

        if (jumpVerifierChuteMortelle()) {
            return;
        }
    }


    if (!jumpTutorielActif) {
        jumpSauvegarderRecord();
    }


    // AFFICHAGE.
    jumpActualiserEffets(delta);
    jumpDessiner();

    jumpAnimation = requestAnimationFrame(jumpBoucle);
}


/* =========================================================
   29. COMMANDES CLAVIER
========================================================= */

function jumpToucheEnfoncee(event) {
    const touche = event.key.toLowerCase();

    if ([
        "arrowleft",
        "arrowright",
        " ",
        "a",
        "d",
        "q"
    ].includes(touche)) {
        event.preventDefault();
    }

    if (
        touche === " " &&
        jumpBoss &&
        jumpEtat === "playing" &&
        !event.repeat
    ) {
        jumpBossTirerJoueur();
    }

    if (
        touche === "arrowleft" ||
        touche === "q" ||
        touche === "a"
    ) {
        jumpTouches.gauche = true;
    }

    if (
        touche === "arrowright" ||
        touche === "d"
    ) {
        jumpTouches.droite = true;
    }

    if (touche === "escape" || touche === "p") {
        if (
            jumpEtat === "playing" ||
            jumpEtat === "countdown"
        ) {
            jumpMettreEnPause();

        } else if (jumpEtat === "paused") {
            jumpReprendre();
        }
    }

    if (touche === " " && jumpEtat === "paused") {
        jumpReprendre();
    }
}

function jumpToucheRelachee(event) {
    const touche = event.key.toLowerCase();

    if (
        touche === "arrowleft" ||
        touche === "q" ||
        touche === "a"
    ) {
        jumpTouches.gauche = false;
    }

    if (
        touche === "arrowright" ||
        touche === "d"
    ) {
        jumpTouches.droite = false;
    }
}


/* =========================================================
   30. COMMANDES TACTILES ET SOURIS
========================================================= */

function jumpDemarrerTutoriel() {
    jumpNouvellePartie({ tutoriel: true });
}

function jumpPositionPointeur(event) {
    const rect = jumpCanvas.getBoundingClientRect();
    const style = getComputedStyle(jumpCanvas);
    const gauche = parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
    const droite = parseFloat(style.borderRightWidth) + parseFloat(style.paddingRight);
    const haut = parseFloat(style.borderTopWidth) + parseFloat(style.paddingTop);
    const bas = parseFloat(style.borderBottomWidth) + parseFloat(style.paddingBottom);
    const largeur = parseFloat(style.width);
    const hauteur = parseFloat(style.height);
    const boiteLargeur = largeur + (style.boxSizing === "border-box" ? 0 : gauche + droite);
    const boiteHauteur = hauteur + (style.boxSizing === "border-box" ? 0 : haut + bas);
    const contenuLargeur = boiteLargeur - gauche - droite;
    const contenuHauteur = boiteHauteur - haut - bas;

    if (![rect.width, rect.height, boiteLargeur, boiteHauteur, contenuLargeur,
        contenuHauteur, jumpCanvas.width, jumpCanvas.height, jumpEchelle]
        .every(valeur => Number.isFinite(valeur) && valeur > 0)) {
        console.warn("Nini Jump : dimensions du canvas invalides pour le pointeur.");
        return null;
    }

    const echelleX = rect.width / boiteLargeur;
    const echelleY = rect.height / boiteHauteur;
    return {
        x: (event.clientX - rect.left - gauche * echelleX) /
            (contenuLargeur * echelleX) * jumpCanvas.width / jumpEchelle,
        y: (event.clientY - rect.top - haut * echelleY) /
            (contenuHauteur * echelleY) * jumpCanvas.height / jumpEchelle
    };
}

function jumpPointeurDansBouton(pos, bouton) {
    return pos.x >= bouton.x && pos.x <= bouton.x + bouton.largeur &&
        pos.y >= bouton.y && pos.y <= bouton.y + bouton.hauteur;
}

function jumpPointerEnfonce(event) {
    if (!jumpCanvas) return;

    event.preventDefault();
    jumpActivationMenu = null;

    jumpInitialiserAudio();

    const pos = jumpPositionPointeur(event);
    if (!pos) return;

    if (jumpEtat !== "playing" && jumpEtat !== "countdown") {
        pos.y -= jumpDecalageUI;
    }

    if (jumpEtat === "menu") {
        if (pos.y >= 390 && pos.y <= 470) {
            jumpNouvellePartie();
        }

        return;
    }

    if (jumpEtat === "paused" || jumpEtat === "gameover") {
        if (jumpPointeurMenu || event.isPrimary === false || event.button !== 0) return;
        const boutons = jumpEtat === "paused" ? JUMP_BOUTONS_PAUSE : JUMP_BOUTONS_FIN;
        for (const nom of Object.keys(boutons)) {
            if (jumpPointeurDansBouton(pos, boutons[nom])) {
                jumpPointeurMenu = { id: event.pointerId, bouton: nom, etat: jumpEtat };
                if (jumpCanvas.setPointerCapture) {
                    try {
                        jumpCanvas.setPointerCapture(event.pointerId);
                    } catch (erreur) {
                        console.warn("Nini Jump : capture du pointeur impossible.", erreur);
                    }
                }
                break;
            }
        }
        return;
    }

    if (jumpEtat === "tutorialComplete") {
        if (pos.y >= 325 && pos.y <= 385) {
            jumpNouvellePartie();
        } else if (pos.y >= 390 && pos.y <= 450) {
            jumpDemarrerTutoriel();
        }

        return;
    }

    if (
        jumpEtat !== "playing" &&
        jumpEtat !== "countdown"
    ) {
        return;
    }

    // Bouton pause.
    if (
        pos.x >= 335 &&
        pos.y >= 105 &&
        pos.y <= 160
    ) {
        jumpMettreEnPause();
        return;
    }

    if (jumpBoss) {
        jumpBossTirerJoueur();
    }

    jumpPointeurActif = event.pointerId;

    if (pos.x < JUMP_LARGEUR / 2) {
        jumpTouches.gauche = true;
        jumpTouches.droite = false;

    } else {
        jumpTouches.droite = true;
        jumpTouches.gauche = false;
    }

    if (jumpCanvas.setPointerCapture) {
        try {
            jumpCanvas.setPointerCapture(event.pointerId);
        } catch (e) {}
    }
}

function jumpPointerBouge(event) {
    if (jumpPointeurActif !== event.pointerId) return;

    const pos = jumpPositionPointeur(event);
    if (!pos) return;

    jumpTouches.gauche = pos.x < JUMP_LARGEUR / 2;
    jumpTouches.droite = pos.x >= JUMP_LARGEUR / 2;
}

function jumpPointerRelache(event) {
    if (jumpPointeurMenu && jumpPointeurMenu.id === event.pointerId) {
        const { bouton, etat } = jumpPointeurMenu;
        jumpPointeurMenu = null;
        if (event.type !== "pointerup" || jumpEtat !== etat) return;
        const pos = jumpPositionPointeur(event);
        if (!pos) return;
        pos.y -= jumpDecalageUI;
        const boutons = etat === "paused" ? JUMP_BOUTONS_PAUSE : JUMP_BOUTONS_FIN;
        if (!jumpPointeurDansBouton(pos, boutons[bouton])) return;
        // Attendre le clic évite qu'il atteigne un écran nouvellement affiché.
        jumpActivationMenu = { id: event.pointerId, bouton, etat };
        return;
    }
    if (jumpPointeurActif !== event.pointerId) return;

    jumpPointeurActif = null;

    jumpTouches.gauche = false;
    jumpTouches.droite = false;
}

function jumpPointerMenuRelacheGlobal(event) {
    if (jumpPointeurMenu) jumpPointerRelache(event);
}

function jumpPointerMenuClique(event) {
    const activation = jumpActivationMenu;
    jumpActivationMenu = null;
    if (!activation || jumpEtat !== activation.etat) return;
    if (typeof event.pointerId === "number" && event.pointerId >= 0 &&
        event.pointerId !== activation.id) return;

    event.preventDefault();
    event.stopPropagation();
    if (activation.bouton === "reprendre") jumpReprendre();
    else if (activation.bouton === "sauvegarder") jumpSauvegarderDepuisPause();
    else if (activation.bouton === "recommencer" || activation.bouton === "rejouer") jumpNouvellePartie();
    else if (activation.bouton === "quitter") jumpQuitterPartie();
}

function jumpQuitterPartie() {
    if (jumpEtat !== "gameover") return;
    if (typeof window.retourAccueil !== "function") {
        console.error("Nini Jump : retour à l'accueil indisponible.");
        return;
    }
    window.retourAccueil();
}

function jumpPointerTactileEnfonce(event) {
    if (jumpEtat !== "playing" && jumpEtat !== "countdown") return;

    event.preventDefault();
    jumpInitialiserAudio();
    if (jumpBoss) jumpBossTirerJoueur();

    jumpPointeurActif = event.pointerId;
    jumpTouches.gauche = event.currentTarget.id === "jump-tactile-gauche";
    jumpTouches.droite = !jumpTouches.gauche;
    if (event.currentTarget.setPointerCapture) {
        event.currentTarget.setPointerCapture(event.pointerId);
    }
}

function jumpPointerTactileBouge(event) {
    if (jumpPointeurActif !== event.pointerId) return;
    jumpTouches.gauche = event.clientX < window.innerWidth / 2;
    jumpTouches.droite = !jumpTouches.gauche;
}


/* =========================================================
   31. COMPATIBILITÉ NAVIGATION-JEUX.JS
========================================================= */

function jumpArreter() {
    jumpAnnulerAnimation();

    jumpTouches.gauche = false;
    jumpTouches.droite = false;
    jumpPointeurActif = null;
    jumpPointeurMenu = null;
    jumpActivationMenu = null;

    jumpPauseSauvegardeMessage = "";
    jumpAfficherMenu();
}

function jumpDetruire() {
    jumpAfficherAideBossTutoriel(false);
    jumpArreter();

    if (jumpCanvas) {
        jumpCanvas.removeEventListener(
            "pointerdown",
            jumpPointerEnfonce
        );

        jumpCanvas.removeEventListener(
            "pointermove",
            jumpPointerBouge
        );

        jumpCanvas.removeEventListener(
            "pointerup",
            jumpPointerRelache
        );

        jumpCanvas.removeEventListener(
            "pointercancel",
            jumpPointerRelache
        );
        jumpCanvas.removeEventListener(
            "lostpointercapture",
            jumpPointerMenuRelacheGlobal
        );
        jumpCanvas.removeEventListener("click", jumpPointerMenuClique);
    }

    if (jumpCommandesTactiles) {
        for (const bouton of jumpCommandesTactiles.querySelectorAll("button")) {
            bouton.removeEventListener("pointerdown", jumpPointerTactileEnfonce);
            bouton.removeEventListener("pointermove", jumpPointerTactileBouge);
            bouton.removeEventListener("pointerup", jumpPointerRelache);
            bouton.removeEventListener("pointercancel", jumpPointerRelache);
        }
    }

    window.removeEventListener(
        "keydown",
        jumpToucheEnfoncee
    );

    window.removeEventListener(
        "keyup",
        jumpToucheRelachee
    );

    window.removeEventListener("pointerup", jumpPointerMenuRelacheGlobal);
    window.removeEventListener("pointercancel", jumpPointerMenuRelacheGlobal);
    document.removeEventListener("visibilitychange", jumpVisibiliteChangee);
}


/* =========================================================
   32. INITIALISATION
========================================================= */

/* Résolution interne adaptée à la taille affichée et à l'écran pour éviter tout flou ou pixel visible. */
let jumpEchelle = 1;

function jumpAjusterTailleCommandes() {
    if (!jumpCommandesTactiles || !jumpCanvas.clientWidth) return;
    const echelle = jumpCanvas.clientWidth / JUMP_LARGEUR;
    jumpCommandesTactiles.style.setProperty("--jump-largeur-commandes", 105 * echelle + "px");
    jumpCommandesTactiles.style.setProperty("--jump-hauteur-commandes", 55 * echelle + "px");
    if (jumpCanvas.parentElement) {
        jumpCanvas.parentElement.style.setProperty("--jump-hauteur-commandes", 55 * echelle + "px");
    }
}

function jumpAppliquerResolution() {
    const rect = jumpCanvas.getBoundingClientRect();
    const largeurAffichee = rect.width || jumpCanvas.clientWidth || JUMP_LARGEUR;
    const dpr = window.devicePixelRatio || 1;
    const echelle = Math.min(12, Math.max(1, largeurAffichee * dpr / JUMP_LARGEUR));
    const largeur = Math.round(JUMP_LARGEUR * echelle);
    const hauteur = Math.round(JUMP_HAUTEUR * echelle);

    jumpEchelle = echelle;

    if (jumpCanvas.width !== largeur) jumpCanvas.width = largeur;
    if (jumpCanvas.height !== hauteur) jumpCanvas.height = hauteur;
    jumpAjusterTailleCommandes();
}

/* La hauteur logique s'adapte à l'écran : l'espace en plus montre davantage de ciel au-dessus de Nini. */
function jumpAjusterHauteur() {
    const zone = jumpCanvas && jumpCanvas.parentElement;
    const conteneur = zone && zone.parentElement;

    if (!conteneur || !conteneur.clientWidth || !conteneur.clientHeight) return;

    const hauteurDisponible = conteneur.clientHeight - 42;
    const hauteur = Math.max(
        JUMP_HAUTEUR_BASE,
        Math.min(
            JUMP_HAUTEUR_MAX,
            Math.round(JUMP_LARGEUR * hauteurDisponible / conteneur.clientWidth)
        )
    );

    zone.style.setProperty("--jump-h", hauteur);

    if (hauteur === JUMP_HAUTEUR) {
        jumpAppliquerResolution();
        return;
    }

    JUMP_HAUTEUR = hauteur;
    JUMP_POSITION_JOUEUR = 300 + (hauteur - JUMP_HAUTEUR_BASE);
    jumpDecalageUI = (hauteur - JUMP_HAUTEUR_BASE) / 2;
    jumpAppliquerResolution();

    if (jumpJoueur && !jumpCameraFigee) {
        jumpCamera = Math.min(
            jumpCamera,
            jumpJoueur.y - JUMP_POSITION_JOUEUR
        );
    }

    jumpDessiner();
}

function jumpInitialiser() {
    if (!jumpCanvas || !jumpCtx) {
        console.error(
            "Nini Jump : canvas #canvas-jump introuvable."
        );

        return;
    }

    jumpAppliquerResolution();

    if (window.ResizeObserver && jumpCanvas.parentElement) {
        new ResizeObserver(jumpAjusterHauteur).observe(jumpCanvas.parentElement.parentElement);
    }

    window.addEventListener("resize", jumpAjusterHauteur);

    jumpCanvas.style.touchAction = "none";

    jumpChargerRecord();

    if (jumpCommandesTactiles) {
        for (const bouton of jumpCommandesTactiles.querySelectorAll("button")) {
            bouton.addEventListener("pointerdown", jumpPointerTactileEnfonce);
            bouton.addEventListener("pointermove", jumpPointerTactileBouge);
            bouton.addEventListener("pointerup", jumpPointerRelache);
            bouton.addEventListener("pointercancel", jumpPointerRelache);
        }
    }

    jumpCanvas.addEventListener(
        "pointerdown",
        jumpPointerEnfonce
    );

    jumpCanvas.addEventListener(
        "pointermove",
        jumpPointerBouge
    );

    jumpCanvas.addEventListener(
        "pointerup",
        jumpPointerRelache
    );

    jumpCanvas.addEventListener(
        "pointercancel",
        jumpPointerRelache
    );
    jumpCanvas.addEventListener(
        "lostpointercapture",
        jumpPointerMenuRelacheGlobal
    );
    jumpCanvas.addEventListener("click", jumpPointerMenuClique);

    window.addEventListener(
        "keydown",
        jumpToucheEnfoncee
    );

    window.addEventListener(
        "keyup",
        jumpToucheRelachee
    );

    window.addEventListener("pointerup", jumpPointerMenuRelacheGlobal);
    window.addEventListener("pointercancel", jumpPointerMenuRelacheGlobal);
    document.addEventListener("visibilitychange", jumpVisibiliteChangee);

    jumpEtat = "menu";

    jumpDessiner();
}


/* =========================================================
   33. FONCTIONS ACCESSIBLES DEPUIS LE HTML
========================================================= */

window.demarrerJump = function () {
    const message = document.getElementById("jump-message");

    if (message) {
        message.style.display = "none";
    }

    jumpNouvellePartie();
};

window.demarrerJumpTutoriel = function () {
    const message = document.getElementById("jump-message");

    if (message) {
        message.style.display = "none";
    }

    jumpDemarrerTutoriel();
};

window.reprendreSauvegardeJump = jumpReprendreSauvegardeManuelle;

window.demarrerNiniJump = jumpNouvellePartie;
window.pauseNiniJump = jumpMettreEnPause;
window.reprendreNiniJump = jumpReprendre;
window.arreterNiniJump = jumpArreter;

window.niniJump = {
    demarrer: jumpNouvellePartie,
    tutoriel: jumpDemarrerTutoriel,
    reprendreSauvegarde: jumpReprendreSauvegardeManuelle,
    pause: jumpMettreEnPause,
    reprendre: jumpReprendre,
    arreter: jumpArreter,
    detruire: jumpDetruire,
    sauvegarder: jumpSauvegarderProgression,
    charger: jumpChargerProgression
};


/* =========================================================
   34. NAVIGATION COMMUNE
========================================================= */

function jumpRepriseNavigation() {
    jumpAfficherMenu();
}

if (typeof window.enregistrerArretJeu === "function") {
    window.enregistrerArretJeu(
        "nini-jump",
        jumpArreter
    );
}

if (typeof window.enregistrerRepriseJeu === "function") {
    window.enregistrerRepriseJeu(
        "nini-jump",
        jumpRepriseNavigation
    );
}

// Format attendu par la navigation commune.
if (typeof window.enregistrerPauseJeu === "function") {
    window.enregistrerPauseJeu(
        "nini-jump",
        {
            pause: jumpMettreEnPause,
            reprise: jumpReprendre,
            recommencer: jumpNouvellePartie,
            commandes: jumpDessiner
        }
    );
}


/* =========================================================
   35. LANCEMENT
========================================================= */

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        jumpInitialiser,
        { once: true }
    );

} else {
    jumpInitialiser();
}

/* =========================================================
   NINI ADVENTURES - NINI JUMP
   REFONTE GRAPHIQUE VIOLET / LAVANDE / ROSE / OR
   RENDU UNIQUEMENT - GAMEPLAY INCHANGÉ
========================================================= */

const NINI_JUMP_STYLE = {
    nuit: "#17102d",
    violet: "#7046a8",
    violetClair: "#a77be8",
    lavande: "#d9c4ff",
    rose: "#ef91c5",
    roseClair: "#ffd1e8",
    or: "#ffd58a",
    blanc: "#fff8ff",
    texte: "#eee5ff"
};

/* ---------------------------------------------------------
   OUTILS GRAPHIQUES
--------------------------------------------------------- */

function jumpNiniPanneau(x, y, largeur, hauteur, rayon = 14) {
    const fond = jumpCtx.createLinearGradient(x, y, x, y + hauteur);
    fond.addColorStop(0, "rgba(65,42,105,0.96)");
    fond.addColorStop(1, "rgba(27,18,53,0.97)");

    jumpCtx.save();

    jumpCtx.shadowColor = "rgba(190,130,255,0.28)";
    jumpCtx.shadowBlur = 18;

    jumpCtx.fillStyle = fond;
    jumpRectangleArrondi(x, y, largeur, hauteur, rayon);
    jumpCtx.fill();

    jumpCtx.shadowBlur = 0;

    jumpCtx.strokeStyle = "rgba(218,190,255,0.75)";
    jumpCtx.lineWidth = 1.5;
    jumpRectangleArrondi(x, y, largeur, hauteur, rayon);
    jumpCtx.stroke();

    jumpCtx.strokeStyle = "rgba(255,255,255,0.12)";
    jumpCtx.lineWidth = 1;
    jumpRectangleArrondi(
        x + 4, y + 4,
        largeur - 8, hauteur - 8,
        Math.max(2, rayon - 4)
    );
    jumpCtx.stroke();

    jumpCtx.restore();
}

function jumpNiniBouton(x, y, largeur, hauteur, texte, couleur = "violet") {
    const couleurs = {
        violet: ["#a77be8", "#7046a8"],
        rose: ["#f5a6d0", "#bd579b"],
        or: ["#ffe1a3", "#d99b48"]
    };

    const palette = couleurs[couleur] || couleurs.violet;

    const gradient = jumpCtx.createLinearGradient(x, y, x, y + hauteur);
    gradient.addColorStop(0, palette[0]);
    gradient.addColorStop(1, palette[1]);

    jumpCtx.save();

    jumpCtx.shadowColor = palette[0];
    jumpCtx.shadowBlur = 13;

    jumpCtx.fillStyle = gradient;
    jumpRectangleArrondi(x, y, largeur, hauteur, 13);
    jumpCtx.fill();

    jumpCtx.shadowBlur = 0;

    jumpCtx.strokeStyle = "rgba(255,255,255,0.75)";
    jumpCtx.lineWidth = 1.5;
    jumpRectangleArrondi(x, y, largeur, hauteur, 13);
    jumpCtx.stroke();

    jumpCtx.fillStyle = "#ffffff";
    jumpCtx.font = "bold 15px Arial";
    jumpCtx.textAlign = "center";
    jumpCtx.textBaseline = "middle";
    jumpCtx.fillText(texte, x + largeur / 2, y + hauteur / 2);

    jumpCtx.restore();
}

function jumpNiniEtoile(x, y, taille, rotation = 0) {
    jumpCtx.save();
    jumpCtx.translate(x, y);
    jumpCtx.rotate(rotation);

    jumpCtx.fillStyle = NINI_JUMP_STYLE.or;
    jumpCtx.shadowColor = NINI_JUMP_STYLE.or;
    jumpCtx.shadowBlur = 8;

    jumpCtx.beginPath();

    for (let i = 0; i < 10; i++) {
        const angle = -Math.PI / 2 + i * Math.PI / 5;
        const rayon = i % 2 === 0 ? taille : taille * 0.42;

        const px = Math.cos(angle) * rayon;
        const py = Math.sin(angle) * rayon;

        if (i === 0) jumpCtx.moveTo(px, py);
        else jumpCtx.lineTo(px, py);
    }

    jumpCtx.closePath();
    jumpCtx.fill();
    jumpCtx.restore();
}

/* ---------------------------------------------------------
   BONUS
--------------------------------------------------------- */

jumpDessinerBonusPlateforme = function (plateforme, y) {
    const bonus = plateforme.bonus;
    if (!bonus || bonus.utilise) return;

    const cx = plateforme.x + plateforme.largeur / 2;
    const cy = y - 22;
    const pulsation = Math.sin(performance.now() / 220) * 0.04;
    const couleur = bonus.couleur || NINI_JUMP_STYLE.rose;

    jumpCtx.save();
    jumpCtx.translate(cx, cy);
    jumpCtx.scale(1 + pulsation, 1 + pulsation);
    jumpCtx.shadowColor = couleur;
    jumpCtx.shadowBlur = 14;

    const fond = jumpCtx.createRadialGradient(-5, -6, 1, 0, 0, 19);
    fond.addColorStop(0, "#fffaff");
    fond.addColorStop(0.22, "#d7c7f5");
    fond.addColorStop(0.62, "#65528d");
    fond.addColorStop(1, "#211a37");

    jumpCtx.fillStyle = fond;
    jumpCtx.beginPath();
    jumpCtx.arc(0, 0, 15, 0, Math.PI * 2);
    jumpCtx.fill();

    jumpCtx.shadowBlur = 0;
    jumpCtx.strokeStyle = "rgba(255,255,255,0.82)";
    jumpCtx.lineWidth = 1.25;
    jumpCtx.stroke();

    jumpCtx.beginPath();
    jumpCtx.arc(0, 0, 11.5, -Math.PI * 0.82, -Math.PI * 0.2);
    jumpCtx.strokeStyle = "rgba(255,255,255,0.48)";
    jumpCtx.lineWidth = 1;
    jumpCtx.stroke();

    jumpCtx.lineCap = "round";
    jumpCtx.lineJoin = "round";

    if (bonus.type === "coeur") {
        const coeur = jumpCtx.createLinearGradient(-5, -8, 5, 8);
        coeur.addColorStop(0, "#fff0f3");
        coeur.addColorStop(0.34, "#ff8ba6");
        coeur.addColorStop(1, "#e33d70");
        jumpCtx.fillStyle = coeur;
        jumpCtx.strokeStyle = "rgba(255,235,242,0.92)";
        jumpCtx.lineWidth = 0.8;
        jumpCtx.beginPath();
        jumpCtx.moveTo(0, 8);
        jumpCtx.bezierCurveTo(-2, 6, -9, 1, -9, -3);
        jumpCtx.bezierCurveTo(-9, -8, -3, -9, 0, -5);
        jumpCtx.bezierCurveTo(3, -9, 9, -8, 9, -3);
        jumpCtx.bezierCurveTo(9, 1, 2, 6, 0, 8);
        jumpCtx.closePath();
        jumpCtx.fill();
        jumpCtx.stroke();

    } else if (bonus.type === "ressort") {
        jumpCtx.strokeStyle = "#fff0b3";
        jumpCtx.lineWidth = 2;
        jumpCtx.beginPath();
        jumpCtx.moveTo(-7, 6);
        jumpCtx.lineTo(3, 6);
        jumpCtx.moveTo(-4, 4);
        jumpCtx.lineTo(3, 2);
        jumpCtx.lineTo(-4, 0);
        jumpCtx.lineTo(3, -2);
        jumpCtx.lineTo(-4, -4);
        jumpCtx.lineTo(3, -6);
        jumpCtx.stroke();
        jumpCtx.beginPath();
        jumpCtx.moveTo(7, 4);
        jumpCtx.lineTo(7, -8);
        jumpCtx.lineTo(4, -5);
        jumpCtx.moveTo(7, -8);
        jumpCtx.lineTo(10, -5);
        jumpCtx.stroke();

    } else if (bonus.type === "jetpack") {
        jumpCtx.fillStyle = "#82edff";
        for (const x of [-4, 4]) {
            jumpCtx.beginPath();
            jumpCtx.moveTo(x - 1.6, 3);
            jumpCtx.quadraticCurveTo(x - 2, 7, x, 10);
            jumpCtx.quadraticCurveTo(x + 2, 7, x + 1.6, 3);
            jumpCtx.closePath();
            jumpCtx.fill();
        }

        const jetpack = jumpCtx.createLinearGradient(-7, -5, 7, 4);
        jetpack.addColorStop(0, "#d9fbff");
        jetpack.addColorStop(0.42, "#75dfff");
        jetpack.addColorStop(1, "#398bc4");
        jumpCtx.fillStyle = jetpack;
        jumpCtx.strokeStyle = "rgba(234,253,255,0.9)";
        jumpCtx.lineWidth = 0.8;
        jumpCtx.beginPath();
        jumpCtx.moveTo(-5, -5);
        jumpCtx.quadraticCurveTo(-7, -5, -7, -3);
        jumpCtx.lineTo(-7, 3);
        jumpCtx.quadraticCurveTo(-7, 5, -5, 5);
        jumpCtx.lineTo(5, 5);
        jumpCtx.quadraticCurveTo(7, 5, 7, 3);
        jumpCtx.lineTo(7, -3);
        jumpCtx.quadraticCurveTo(7, -5, 5, -5);
        jumpCtx.closePath();
        jumpCtx.fill();
        jumpCtx.stroke();
        jumpCtx.strokeStyle = "rgba(255,255,255,0.72)";
        jumpCtx.beginPath();
        jumpCtx.moveTo(0, -3);
        jumpCtx.lineTo(0, 3);
        jumpCtx.stroke();

    } else if (bonus.type === "fusee") {
        jumpCtx.fillStyle = "#8ff1ff";
        jumpCtx.beginPath();
        jumpCtx.moveTo(-2, 4);
        jumpCtx.lineTo(-3, 9);
        jumpCtx.lineTo(0, 7);
        jumpCtx.lineTo(3, 9);
        jumpCtx.lineTo(2, 4);
        jumpCtx.closePath();
        jumpCtx.fill();

        jumpCtx.fillStyle = "#ff91c9";
        jumpCtx.beginPath();
        jumpCtx.moveTo(-3, 0);
        jumpCtx.lineTo(-8, 5);
        jumpCtx.lineTo(-3, 5);
        jumpCtx.closePath();
        jumpCtx.moveTo(3, 0);
        jumpCtx.lineTo(8, 5);
        jumpCtx.lineTo(3, 5);
        jumpCtx.closePath();
        jumpCtx.fill();

        const fusee = jumpCtx.createLinearGradient(-4, -8, 4, 5);
        fusee.addColorStop(0, "#fff4fb");
        fusee.addColorStop(0.46, "#ff9bd0");
        fusee.addColorStop(1, "#da4c9e");
        jumpCtx.fillStyle = fusee;
        jumpCtx.strokeStyle = "rgba(255,244,251,0.92)";
        jumpCtx.lineWidth = 0.8;
        jumpCtx.beginPath();
        jumpCtx.moveTo(0, -10);
        jumpCtx.quadraticCurveTo(-2, -7, -4, -1);
        jumpCtx.lineTo(-3, 4);
        jumpCtx.lineTo(3, 4);
        jumpCtx.lineTo(4, -1);
        jumpCtx.quadraticCurveTo(2, -7, 0, -10);
        jumpCtx.closePath();
        jumpCtx.fill();
        jumpCtx.stroke();

        jumpCtx.fillStyle = "#6bdcff";
        jumpCtx.beginPath();
        jumpCtx.arc(0, -2, 1.8, 0, Math.PI * 2);
        jumpCtx.fill();

    } else {
        jumpCtx.fillStyle = couleur;
        jumpCtx.beginPath();
        jumpCtx.moveTo(0, -8);
        jumpCtx.lineTo(2, -2);
        jumpCtx.lineTo(8, 0);
        jumpCtx.lineTo(2, 2);
        jumpCtx.lineTo(0, 8);
        jumpCtx.lineTo(-2, 2);
        jumpCtx.lineTo(-8, 0);
        jumpCtx.lineTo(-2, -2);
        jumpCtx.closePath();
        jumpCtx.fill();
    }

    jumpCtx.restore();
};

/* ---------------------------------------------------------
   PLATEFORMES
--------------------------------------------------------- */

jumpDessinerPlateformes = function () {
    for (const plateforme of jumpPlateformes) {
        const y = plateforme.y - jumpCamera;

        if (y < -40 || y > JUMP_HAUTEUR + 40) continue;

        const mobile = plateforme.type === "mobile";
        const hauteur = plateforme.hauteur;

        const gradient = jumpCtx.createLinearGradient(
            0, y, 0, y + hauteur
        );

        if (mobile) {
            gradient.addColorStop(0, "#c8a7ff");
            gradient.addColorStop(0.45, "#9466d8");
            gradient.addColorStop(1, "#59388e");
        } else {
            gradient.addColorStop(0, "#ffd5ed");
            gradient.addColorStop(0.35, "#d995d4");
            gradient.addColorStop(1, "#8050b4");
        }

        jumpCtx.save();

        jumpCtx.shadowColor = mobile
            ? "rgba(167,123,255,0.85)"
            : "rgba(239,145,197,0.75)";

        jumpCtx.shadowBlur = 14;
        jumpCtx.shadowOffsetY = 3;

        jumpCtx.fillStyle = gradient;

        jumpRectangleArrondi(
            plateforme.x,
            y,
            plateforme.largeur,
            hauteur,
            8
        );

        jumpCtx.fill();

        jumpCtx.shadowBlur = 0;
        jumpCtx.shadowOffsetY = 0;

        jumpCtx.strokeStyle = "rgba(255,255,255,0.85)";
        jumpCtx.lineWidth = 1.3;

        jumpRectangleArrondi(
            plateforme.x,
            y,
            plateforme.largeur,
            hauteur,
            8
        );

        jumpCtx.stroke();

        jumpCtx.fillStyle = "rgba(255,255,255,0.65)";
        jumpRectangleArrondi(
            plateforme.x + 6,
            y + 2,
            Math.max(5, plateforme.largeur - 12),
            2,
            2
        );
        jumpCtx.fill();

        if (mobile) {
            jumpTexte(
                "↔",
                plateforme.x + plateforme.largeur / 2,
                y + hauteur / 2,
                12,
                "#ffffff",
                true
            );
        }

        jumpCtx.restore();

        if (plateforme.bonus) {
            jumpDessinerBonusPlateforme(plateforme, y);
        }
    }
};

/* ---------------------------------------------------------
   MONSTRES
--------------------------------------------------------- */

jumpDessinerMonstres = function () {
    if (jumpBoss || !jumpMonstres.length) return;

    const maintenant = performance.now();

    for (const monstre of jumpMonstres) {
        const x = monstre.x;
        const y = monstre.y - jumpCamera;
        const rayon = monstre.rayon;

        if (y < -rayon * 3 || y > JUMP_HAUTEUR + rayon * 3) continue;

        const couleur = monstre.couleur || "#c17be9";

        jumpCtx.save();
        jumpCtx.translate(x, y);

        let apparition = 1;

        if (!monstre.actif) {
            apparition = Math.max(
                0,
                Math.min(1, monstre.apparition / monstre.apparitionDuree)
            );
        }

        const douceur = apparition * apparition * (3 - 2 * apparition);
        const pulsation = 1 + Math.sin(maintenant / 120) * 0.06;

        jumpCtx.globalAlpha = 0.65 + douceur * 0.35;
        jumpCtx.strokeStyle = couleur;
        jumpCtx.lineWidth = 2.5;
        jumpCtx.shadowColor = couleur;
        jumpCtx.shadowBlur = 18;
        jumpCtx.beginPath();
        jumpCtx.arc(0, 0, rayon * 1.4 * pulsation, 0, Math.PI * 2);
        jumpCtx.stroke();

        jumpCtx.globalAlpha *= douceur;

        const taille = rayon * pulsation;
        const gradient = jumpCtx.createLinearGradient(0, -taille, 0, taille);
        gradient.addColorStop(0, "#ffd49b");
        gradient.addColorStop(0.38, couleur);
        gradient.addColorStop(1, "#49305e");

        jumpCtx.fillStyle = "#49305e";
        jumpCtx.beginPath();
        jumpCtx.moveTo(-taille * 0.45, -taille * 0.55);
        jumpCtx.lineTo(-taille * 0.95, -taille * 1.3);
        jumpCtx.lineTo(-taille * 0.08, -taille * 0.85);
        jumpCtx.closePath();
        jumpCtx.moveTo(taille * 0.45, -taille * 0.55);
        jumpCtx.lineTo(taille * 0.95, -taille * 1.3);
        jumpCtx.lineTo(taille * 0.08, -taille * 0.85);
        jumpCtx.closePath();
        jumpCtx.fill();

        jumpCtx.strokeStyle = "#5b3b74";
        jumpCtx.lineWidth = taille * 0.38;
        jumpCtx.beginPath();
        jumpCtx.moveTo(-taille * 0.62, 0);
        jumpCtx.lineTo(-taille * 1.15, taille * 0.28);
        jumpCtx.moveTo(taille * 0.62, 0);
        jumpCtx.lineTo(taille * 1.15, taille * 0.28);
        jumpCtx.stroke();

        jumpCtx.fillStyle = gradient;
        jumpCtx.shadowColor = couleur;
        jumpCtx.shadowBlur = 12;
        jumpCtx.beginPath();
        jumpCtx.ellipse(0, 0, taille * 0.78, taille, 0, 0, Math.PI * 2);
        jumpCtx.fill();

        jumpCtx.shadowBlur = 0;
        jumpCtx.fillStyle = "rgba(255,255,255,0.28)";
        jumpCtx.beginPath();
        jumpCtx.ellipse(0, taille * 0.38, taille * 0.38, taille * 0.2, 0, 0, Math.PI * 2);
        jumpCtx.fill();

        jumpCtx.fillStyle = "#fff2cf";
        jumpCtx.beginPath();
        jumpCtx.ellipse(-taille * 0.32, -taille * 0.08, taille * 0.2, taille * 0.25, -0.2, 0, Math.PI * 2);
        jumpCtx.ellipse(taille * 0.32, -taille * 0.08, taille * 0.2, taille * 0.25, 0.2, 0, Math.PI * 2);
        jumpCtx.fill();

        jumpCtx.fillStyle = "#25172f";
        jumpCtx.beginPath();
        jumpCtx.arc(-taille * 0.32, -taille * 0.08, taille * 0.09, 0, Math.PI * 2);
        jumpCtx.arc(taille * 0.32, -taille * 0.08, taille * 0.09, 0, Math.PI * 2);
        jumpCtx.fill();

        jumpCtx.fillStyle = "#fff8e9";
        jumpCtx.beginPath();
        jumpCtx.moveTo(-taille * 0.2, taille * 0.36);
        jumpCtx.lineTo(-taille * 0.04, taille * 0.42);
        jumpCtx.lineTo(-taille * 0.1, taille * 0.68);
        jumpCtx.closePath();
        jumpCtx.moveTo(taille * 0.2, taille * 0.36);
        jumpCtx.lineTo(taille * 0.04, taille * 0.42);
        jumpCtx.lineTo(taille * 0.1, taille * 0.68);
        jumpCtx.closePath();
        jumpCtx.fill();

        jumpCtx.restore();
    }
};

/* ---------------------------------------------------------
   AURA AUTOUR DE NINI
   Le dessin original du personnage est conservé.
--------------------------------------------------------- */

const jumpDessinerJoueurOriginal = jumpDessinerJoueur;

jumpDessinerJoueur = function () {
    if (!jumpJoueur || !jumpCtx) return;

    const echelle = Math.min(
        jumpJoueur.largeur / 145,
        jumpJoueur.hauteur / 160
    );

    const cx = jumpJoueur.x + jumpJoueur.largeur / 2;
    const positionJoueur = jumpJoueur.y - jumpCamera;
    const cy = positionJoueur + jumpJoueur.hauteur - 78 * echelle;

    jumpCtx.save();

    const pulsation = Math.sin(performance.now() / 300) * 3;

    const aura = jumpCtx.createRadialGradient(
        cx, cy, 8,
        cx, cy, 65 * echelle + pulsation
    );

    aura.addColorStop(0, "rgba(255,220,255,0.18)");
    aura.addColorStop(0.55, "rgba(167,123,232,0.15)");
    aura.addColorStop(1, "rgba(167,123,232,0)");

    jumpCtx.fillStyle = aura;
    jumpCtx.beginPath();
    jumpCtx.ellipse(
        cx, cy,
        62 * echelle + pulsation,
        78 * echelle + pulsation,
        0, 0, Math.PI * 2
    );
    jumpCtx.fill();

    jumpCtx.restore();

    jumpDessinerJoueurOriginal();
};

/* ---------------------------------------------------------
   VIES
--------------------------------------------------------- */

jumpDessinerVies = function () {
    jumpCtx.save();

    jumpNiniPanneau(12, 96, 142, 35, 10);

    jumpTexte("VIES", 42, 113, 11, "#ffffff", true);

    for (let i = 0; i < JUMP_VIES_MAX; i++) {
        const x = 70 + i * 15;

        jumpCtx.font = '15px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
        jumpCtx.textAlign = "center";
        jumpCtx.textBaseline = "middle";

        jumpCtx.fillText(
            i < jumpVies ? "❤️" : "",
            x,
            113
        );
    }

    jumpCtx.restore();
};

/* ---------------------------------------------------------
   INTERFACE
--------------------------------------------------------- */

jumpDessinerInterface = function () {
    jumpCtx.save();

    jumpNiniPanneau(10, 10, 380, 76, 13);

    jumpTexte("HAUTEUR", 58, 25, 10, "#d9c4ff", true);
    jumpTexte(Math.floor(jumpHauteurMax) + " m", 58, 52, 16, "#ffffff", true);

    jumpTexte("SCORE", 155, 25, 10, "#d9c4ff", true);
    jumpTexte(jumpScore, 155, 52, 16, "#ffffff", true);

    jumpTexte("RECORD", 245, 25, 10, "#d9c4ff", true);
    jumpTexte(jumpRecord, 245, 52, 16, "#ffffff", true);

    const difficulte = jumpNomDifficulte(jumpNiveau);

    const niveauCouleur = difficulte === "BOSS"
        ? "#c94e8b"
        : "#8e62ce";

    jumpCtx.save();
    jumpCtx.shadowColor = niveauCouleur;
    jumpCtx.shadowBlur = 12;
    jumpCtx.fillStyle = niveauCouleur;
    jumpRectangleArrondi(305, 17, 76, 48, 10);
    jumpCtx.fill();
    jumpCtx.restore();

    jumpTexte("NIVEAU", 343, 29, 9, "#fff0ff", true);
    jumpTexte(jumpNiveau, 343, 48, 17, "#ffffff", true);

    jumpCtx.fillStyle = "rgba(255,255,255,0.2)";
    jumpRectangleArrondi(305, 70, 76, 5, 3);
    jumpCtx.fill();

    const progression = jumpLimiter(
        jumpProgressionNiveau() / 100,
        0,
        1
    );

    const barre = jumpCtx.createLinearGradient(305, 0, 381, 0);
    barre.addColorStop(0, "#c69aff");
    barre.addColorStop(1, "#ffd58a");

    jumpCtx.fillStyle = barre;
    jumpRectangleArrondi(305, 70, 76 * progression, 5, 3);
    jumpCtx.fill();

    const couleurs = {
        "FACILE": "#a7edc1",
        "NORMAL": "#a8d7ff",
        "DIFFICILE": "#ffb5df",
        "EXTRÊME": "#d2baff",
        "PRO": "#ffd58a",
        "BOSS": "#ff8ba7"
    };

    jumpTexte(
        difficulte,
        343,
        98,
        11,
        couleurs[difficulte] || "#ffffff",
        true
    );

    jumpNiniBouton(342, 112, 48, 38, "Ⅱ", "violet");
    if ((!jumpMediaTactile || !jumpMediaTactile.matches) &&
        jumpEtat !== "playing" && jumpEtat !== "countdown") {
        jumpCtx.font = "bold 40px sans-serif";
        jumpCtx.fillStyle = "#ffffff";
        jumpCtx.fillText("<", 55, JUMP_HAUTEUR - 25);
        jumpCtx.fillText(">", 320, JUMP_HAUTEUR - 25);

        jumpCtx.fillStyle = "rgba(35,23,60,0.65)";
        jumpRectangleArrondi(15, JUMP_HAUTEUR - 70, 105, 55, 14);
        jumpRectangleArrondi(280, JUMP_HAUTEUR - 70, 105, 55, 14);

        jumpCtx.strokeStyle = "rgba(218,190,255,0.65)";
        jumpCtx.lineWidth = 1.3;
        jumpRectangleArrondi(15, JUMP_HAUTEUR - 70, 105, 55, 14);
        jumpCtx.stroke();
        jumpRectangleArrondi(280, JUMP_HAUTEUR - 70, 105, 55, 14);
        jumpCtx.stroke();
    }


    jumpCtx.restore();

    jumpDessinerVies();
};

/* ---------------------------------------------------------
   BOSS
--------------------------------------------------------- */

function jumpDessinerProjectilesJoueur() {
    for (const projectile of jumpProjectilesJoueur) {
        jumpCtx.save();
        jumpCtx.translate(projectile.x, projectile.y);
        jumpCtx.rotate(projectile.angle);

        const flamme = jumpCtx.createLinearGradient(-15, 0, 15, 0);
        flamme.addColorStop(0, "#ff8c43");
        flamme.addColorStop(0.48, "#ffcf70");
        flamme.addColorStop(1, "#55d9ff");

        jumpCtx.shadowColor = "#62d8ff";
        jumpCtx.shadowBlur = 16;
        jumpCtx.fillStyle = flamme;
        jumpCtx.beginPath();
        jumpCtx.moveTo(16, 0);
        jumpCtx.quadraticCurveTo(3, -9, -15, -5);
        jumpCtx.quadraticCurveTo(-10, 0, -15, 5);
        jumpCtx.quadraticCurveTo(3, 9, 16, 0);
        jumpCtx.fill();

        jumpCtx.shadowBlur = 0;
        jumpCtx.fillStyle = "rgba(255,255,255,0.9)";
        jumpCtx.beginPath();
        jumpCtx.ellipse(1, 0, 7, 2.2, 0, 0, Math.PI * 2);
        jumpCtx.fill();

        jumpCtx.restore();
    }
}

jumpDessinerBoss = function () {
    if (!jumpBoss) return;

    const boss = jumpBoss;
    const temps = boss.animation;
    const x = 200;
    const y = 175 + Math.sin(temps) * 7;

    jumpCtx.save();

    const aura = jumpCtx.createRadialGradient(x, y, 10, x, y, 82);
    aura.addColorStop(0, "rgba(255,178,78,0.75)");
    aura.addColorStop(0.42, "rgba(98,199,255,0.48)");
    aura.addColorStop(1, "rgba(77,44,126,0)");
    jumpCtx.fillStyle = aura;
    jumpCtx.beginPath();
    jumpCtx.arc(x, y, 82, 0, Math.PI * 2);
    jumpCtx.fill();

    jumpCtx.fillStyle = "#38234f";
    jumpCtx.beginPath();
    jumpCtx.moveTo(x - 30, y - 15);
    jumpCtx.lineTo(x - 78, y - 48);
    jumpCtx.lineTo(x - 67, y + 4);
    jumpCtx.lineTo(x - 38, y + 27);
    jumpCtx.closePath();
    jumpCtx.moveTo(x + 30, y - 15);
    jumpCtx.lineTo(x + 78, y - 48);
    jumpCtx.lineTo(x + 67, y + 4);
    jumpCtx.lineTo(x + 38, y + 27);
    jumpCtx.closePath();
    jumpCtx.fill();

    jumpCtx.strokeStyle = "#7de0ff";
    jumpCtx.lineWidth = 3;
    jumpCtx.beginPath();
    jumpCtx.moveTo(x - 63, y - 32);
    jumpCtx.lineTo(x - 49, y + 1);
    jumpCtx.moveTo(x + 63, y - 32);
    jumpCtx.lineTo(x + 49, y + 1);
    jumpCtx.stroke();

    const corps = jumpCtx.createLinearGradient(x - 45, y - 40, x + 45, y + 48);
    corps.addColorStop(0, "#b18bd8");
    corps.addColorStop(0.4, "#6b438f");
    corps.addColorStop(1, "#291b3e");
    jumpCtx.shadowColor = "#57cfff";
    jumpCtx.shadowBlur = 22;
    jumpCtx.fillStyle = corps;
    jumpCtx.beginPath();
    jumpCtx.moveTo(x, y - 43);
    jumpCtx.quadraticCurveTo(x + 49, y - 35, x + 42, y + 17);
    jumpCtx.lineTo(x + 24, y + 39);
    jumpCtx.lineTo(x, y + 28);
    jumpCtx.lineTo(x - 24, y + 39);
    jumpCtx.lineTo(x - 42, y + 17);
    jumpCtx.quadraticCurveTo(x - 49, y - 35, x, y - 43);
    jumpCtx.fill();
    jumpCtx.shadowBlur = 0;

    jumpCtx.strokeStyle = "#ead8ff";
    jumpCtx.lineWidth = 2;
    jumpCtx.stroke();

    jumpCtx.fillStyle = "#ffb451";
    jumpCtx.beginPath();
    jumpCtx.moveTo(x - 28, y - 31);
    jumpCtx.lineTo(x - 39, y - 64);
    jumpCtx.lineTo(x - 8, y - 40);
    jumpCtx.closePath();
    jumpCtx.moveTo(x + 28, y - 31);
    jumpCtx.lineTo(x + 39, y - 64);
    jumpCtx.lineTo(x + 8, y - 40);
    jumpCtx.closePath();
    jumpCtx.fill();

    jumpCtx.fillStyle = "#ffb451";
    jumpCtx.shadowColor = "#ff8c43";
    jumpCtx.shadowBlur = 14;
    jumpCtx.beginPath();
    jumpCtx.ellipse(x - 16, y - 7, 9, 6, -0.15, 0, Math.PI * 2);
    jumpCtx.ellipse(x + 16, y - 7, 9, 6, 0.15, 0, Math.PI * 2);
    jumpCtx.fill();
    jumpCtx.shadowBlur = 0;

    jumpCtx.fillStyle = "#221730";
    jumpCtx.beginPath();
    jumpCtx.arc(x - 16, y - 7, 3, 0, Math.PI * 2);
    jumpCtx.arc(x + 16, y - 7, 3, 0, Math.PI * 2);
    jumpCtx.fill();

    jumpCtx.fillStyle = "#eafaff";
    jumpCtx.beginPath();
    jumpCtx.moveTo(x - 13, y + 12);
    jumpCtx.lineTo(x - 6, y + 16);
    jumpCtx.lineTo(x - 8, y + 25);
    jumpCtx.closePath();
    jumpCtx.moveTo(x + 13, y + 12);
    jumpCtx.lineTo(x + 6, y + 16);
    jumpCtx.lineTo(x + 8, y + 25);
    jumpCtx.closePath();
    jumpCtx.fill();

    jumpCtx.restore();

    jumpTexte(boss.nom, 200, 95, 20, "#ffd58a", true);
    jumpTexte("BOSS DU NIVEAU " + boss.niveau, 200, 120, 12, "#ffffff", true);

    // Barre de vie.
    const vieMax = Number.isFinite(boss.vieMax) ? boss.vieMax : 100;
    const vie = Number.isFinite(boss.vie) ? boss.vie : vieMax;
    const progression = jumpLimiter(vie / Math.max(1, vieMax), 0, 1);

    jumpNiniPanneau(65, 238, 270, 25, 9);

    const barre = jumpCtx.createLinearGradient(70, 0, 330, 0);
    barre.addColorStop(0, "#55cfff");
    barre.addColorStop(0.55, "#a785f5");
    barre.addColorStop(1, "#ff9d55");

    jumpCtx.fillStyle = barre;
    jumpRectangleArrondi(70, 243, 260 * progression, 15, 7);
    jumpCtx.fill();

    jumpTexte(
        "VIE DU BOSS : " + Math.ceil(vie) + " / " + vieMax,
        200, 280, 14, "#ffffff", true
    );

    if (jumpTutorielPhase !== "boss") {
        jumpTexte(
            "TAPE OU CLIQUE POUR TIRER · PC : ESPACE",
            200, 301, 9, "#d5c9e8", true
        );
    }

    // Plateforme de l'arène.
    const p = boss.plateforme;

    const plateforme = jumpCtx.createLinearGradient(
        0, p.y - jumpCamera,
        0, p.y - jumpCamera + p.hauteur
    );

    plateforme.addColorStop(0, "#f5d6ff");
    plateforme.addColorStop(1, "#9867d0");

    jumpCtx.save();
    jumpCtx.shadowColor = "#d9b4ff";
    jumpCtx.shadowBlur = 16;
    jumpCtx.fillStyle = plateforme;

    jumpRectangleArrondi(
        p.x,
        p.y - jumpCamera,
        p.largeur,
        p.hauteur,
        8
    );

    jumpCtx.fill();
    jumpCtx.restore();

    // Projectiles.
    for (const projectile of jumpBossProjectiles) {
        jumpCtx.save();
        const grad = jumpCtx.createRadialGradient(projectile.x, projectile.y, 0, projectile.x, projectile.y, projectile.rayon * 1.6);
        grad.addColorStop(0, "#fff3b0");
        grad.addColorStop(0.4, "#ff8c43");
        grad.addColorStop(1, "#b30000");
        jumpCtx.shadowColor = "#ff4500";
        jumpCtx.shadowBlur = 20;
        jumpCtx.fillStyle = grad;
        jumpCtx.beginPath();
        jumpCtx.arc(projectile.x, projectile.y, projectile.rayon * 1.4, 0, Math.PI * 2);
        jumpCtx.fill();
        jumpCtx.restore();
    }
};

/* ---------------------------------------------------------
   MENU
--------------------------------------------------------- */

jumpDessinerMenu = function () {
    jumpDessinerFond();

    const temps = performance.now() / 1000;

    jumpCtx.save();

    const lune = jumpCtx.createRadialGradient(
        315, 130, 4,
        315, 130, 75
    );

    lune.addColorStop(0, "rgba(255,244,220,0.9)");
    lune.addColorStop(0.18, "rgba(218,190,255,0.75)");
    lune.addColorStop(1, "rgba(190,145,255,0)");

    jumpCtx.fillStyle = lune;
    jumpCtx.beginPath();
    jumpCtx.arc(315, 130, 75, 0, Math.PI * 2);
    jumpCtx.fill();

    jumpCtx.globalAlpha = 0.65;
    jumpCtx.strokeStyle = "rgba(241,220,255,0.6)";
    jumpCtx.lineWidth = 1.5;
    jumpCtx.beginPath();
    jumpCtx.ellipse(315, 130, 58, 18, -0.35, 0, Math.PI * 2);
    jumpCtx.stroke();
    jumpCtx.globalAlpha = 1;

    const plateformes = [
        { x: 18, y: 475, largeur: 102, phase: 0 },
        { x: 275, y: 407, largeur: 88, phase: 1.8 },
        { x: 12, y: 325, largeur: 76, phase: 3.1 },
        { x: 272, y: 245, largeur: 90, phase: 4.5 }
    ];

    for (const plateforme of plateformes) {
        const y = plateforme.y + Math.sin(temps + plateforme.phase) * 5;
        const surface = jumpCtx.createLinearGradient(
            plateforme.x,
            y,
            plateforme.x + plateforme.largeur,
            y + 12
        );

        surface.addColorStop(0, "#e5d5ff");
        surface.addColorStop(0.48, "#ae8bf2");
        surface.addColorStop(1, "#7b72d8");

        jumpCtx.save();
        jumpCtx.shadowColor = "rgba(178,140,255,0.8)";
        jumpCtx.shadowBlur = 16;
        jumpCtx.fillStyle = surface;
        jumpRectangleArrondi(
            plateforme.x,
            y,
            plateforme.largeur,
            11,
            6
        );
        jumpCtx.fill();
        jumpCtx.shadowBlur = 0;
        jumpCtx.strokeStyle = "rgba(255,255,255,0.72)";
        jumpCtx.lineWidth = 1;
        jumpCtx.stroke();
        jumpCtx.restore();
    }

    jumpNiniEtoile(64, 190 + Math.sin(temps * 1.4) * 5, 5);
    jumpNiniEtoile(352, 310 + Math.cos(temps) * 7, 6);
    jumpNiniEtoile(80, 390 + Math.sin(temps * 0.8) * 4, 4);

    jumpCtx.restore();
};

function jumpDessinerTutoriel() {
    if (jumpTutorielPhase === "boss") return;

    const instructionsPlateformes = [
        "Vise la plateforme à  gauche.",
        "Maintenant, dirige-toi à  droite.",
        "Troisième saut : repars à  gauche.",
        "Dernière plateforme : va à  droite."
    ];
    let titre = "";
    let lignes = [];
    let cible = null;
    let progressionPlateformes = false;

    if (jumpTutorielPhase === "plateformes") {
        const etape = Math.min(jumpTutorielSauts, 3);
        titre = "PLATEFORMES  " + (etape + 1) + " / 4";
        lignes = [
            instructionsPlateformes[etape],
            "Nini saute toute seule.",
            "Mobile : flèches · PC : ←/→ ou Q/D."
        ];
        cible = jumpPlateformes.find(
            plateforme => plateforme.tutorielEtape === etape + 1
        );
        progressionPlateformes = true;
    } else if (jumpTutorielPhase === "bonus") {
        titre = "BONUS";
        lignes = [
            "Atterris sur le jetpack.",
            "Il s'active dès que tu l'attrapes.",
            "Un bonus donne un vrai coup de pouce."
        ];
        cible = jumpPlateformes.find(
            plateforme => plateforme.tutorielPhase === "bonus"
        );
    } else if (jumpTutorielPhase === "monstres") {
        titre = "ESQUIVER LES MONSTRES";
        lignes = [
            "Éloigne Nini du monstre qui traverse l'écran.",
            "Déplace-toi sur le côté pour éviter le contact.",
            "Mobile : flèches · PC : ←/→ ou Q/D."
        ];
    }

    if (jumpTutorielAttenteDirection) {
        lignes[1] = "Appuie dans la direction indiquée.";
    }

    const panneauY = 158;
    let panneauX = 18;
    let panneauLargeur = 364;

    if (cible && jumpTutorielPhase !== "boss") {
        panneauX = cible.x + cible.largeur / 2 >= JUMP_LARGEUR / 2
            ? 12
            : 198;
        panneauLargeur = 190;
    }

    const centrePanneau = panneauX + panneauLargeur / 2;

    jumpCtx.save();

    if (cible) {
        const cibleY = cible.y - jumpCamera;

        if (cibleY >= 264 && cibleY <= JUMP_HAUTEUR - 20) {
            jumpCtx.shadowColor = "#ffe39b";
            jumpCtx.shadowBlur = 18;
            jumpCtx.strokeStyle = "rgba(255,227,155,0.9)";
            jumpCtx.lineWidth = 2;
            jumpRectangleArrondi(
                cible.x - 5,
                cibleY - 7,
                cible.largeur + 10,
                cible.hauteur + 14,
                10
            );
            jumpCtx.stroke();
        }
    }

    jumpNiniPanneau(panneauX, panneauY, panneauLargeur, 116, 16);
    jumpTexte(
        titre,
        centrePanneau, panneauY + 20, 10, "#ffe3a9", true
    );
    jumpTexte(
        lignes[0],
        centrePanneau, panneauY + 44, 11, "#ffffff", true
    );
    jumpTexte(
        lignes[1],
        centrePanneau, panneauY + 69, 9, "#eee5ff"
    );
    jumpTexte(
        lignes[2],
        centrePanneau, panneauY + 90, 8, "#cdbce3"
    );

    if (progressionPlateformes) {
        for (let i = 0; i < 4; i++) {
            jumpCtx.fillStyle = i <= jumpTutorielSauts
                ? "#ffe3a9"
                : "rgba(255,255,255,0.25)";
            jumpCtx.beginPath();
            jumpCtx.arc(
                centrePanneau - 21 + i * 14,
                panneauY + 107,
                3,
                0,
                Math.PI * 2
            );
            jumpCtx.fill();
        }
    }

    jumpCtx.restore();
}

function jumpDessinerTutorielTermine() {
    jumpCtx.save();

    jumpCtx.fillStyle = "rgba(10,7,24,0.68)";
    jumpCtx.fillRect(0, 0, JUMP_LARGEUR, JUMP_HAUTEUR);

    jumpNiniPanneau(28, 155, 344, 292, 22);
    jumpNiniEtoile(74, 194, 7);
    jumpNiniEtoile(326, 202, 6);

    jumpTexte("TUTORIEL TERMINÉ !", 200, 205, 24, "#ffe3a9", true);
    jumpTexte("Tu maîtrises les sauts et les bonus.", 200, 250, 14, "#ffffff", true);
    jumpTexte("Tu sais esquiver les monstres", 200, 278, 13, "#e4d9f4");
    jumpTexte("et vaincre un boss avec tes flammes !", 200, 300, 13, "#e4d9f4");

    jumpNiniBouton(
        58, 335, 284, 50,
        "COMMENCER À JOUER",
        "violet"
    );
    jumpNiniBouton(
        58, 397, 284, 42,
        "REFAIRE LE TUTORIEL",
        "rose"
    );

    jumpCtx.restore();
}

/* ---------------------------------------------------------
   PAUSE
--------------------------------------------------------- */

jumpDessinerPause = function () {
    jumpCtx.save();

    jumpCtx.fillStyle = "rgba(12,7,28,0.78)";
    jumpCtx.fillRect(0, 0, JUMP_LARGEUR, JUMP_HAUTEUR);

    jumpNiniPanneau(35, 120, 330, 360, 22);

    jumpTexte("PAUSE", 200, 165, 36, "#ffd58a", true);
    jumpTexte("Niveau " + jumpNiveau, 200, 210, 18, "#ffffff", true);
    jumpTexte("Hauteur : " + Math.floor(jumpHauteurMax) + " m", 200, 235, 15, "#e1d1ff");

    const reprendre = JUMP_BOUTONS_PAUSE.reprendre;
    const sauvegarder = JUMP_BOUTONS_PAUSE.sauvegarder;
    const recommencer = JUMP_BOUTONS_PAUSE.recommencer;
    jumpNiniBouton(reprendre.x, reprendre.y, reprendre.largeur, reprendre.hauteur, "REPRENDRE", "violet");
    jumpNiniBouton(sauvegarder.x, sauvegarder.y, sauvegarder.largeur, sauvegarder.hauteur, "SAUVEGARDER", "or");
    jumpNiniBouton(recommencer.x, recommencer.y, recommencer.largeur, recommencer.hauteur, "RECOMMENCER", "rose");

    if (jumpPauseSauvegardeMessage) {
        jumpTexte(
            jumpPauseSauvegardeMessage,
            200,
            438,
            11,
            jumpPauseSauvegardeMessage === "PARTIE SAUVEGARDÉE"
                ? "#a9f6c8"
                : "#ffd0a8",
            true
        );
    }

    jumpCtx.restore();
};

/* ---------------------------------------------------------
   GAME OVER
--------------------------------------------------------- */

const jumpNiniPleureImage = new Image();
jumpNiniPleureImage.src = "assets/nini-tetris-emotions.png";

jumpDessinerGameOver = function () {
    jumpCtx.save();

    jumpCtx.fillStyle = "rgba(12,7,28,0.82)";
    jumpCtx.fillRect(0, 0, JUMP_LARGEUR, JUMP_HAUTEUR);

    jumpNiniPanneau(30, 20, 340, 560, 22);

    if (jumpNiniPleureImage.complete && jumpNiniPleureImage.naturalWidth) {
        const image = Math.floor(performance.now() / 450) % 4;
        jumpCtx.drawImage(
            jumpNiniPleureImage,
            image * 300, 900, 300, 300,
            100, 32, 200, 200
        );
    }

    jumpTexte("PARTIE TERMINÉE", 200, 262, 25, "#ffacd4", true);
    jumpTexte("Niveau atteint : " + jumpNiveau, 200, 312, 18, "#ffffff", true);
    jumpTexte("Hauteur : " + Math.floor(jumpHauteurMax) + " m", 200, 345, 16, "#e1d1ff");
    jumpTexte("Score : " + jumpScore, 200, 380, 20, "#ffd58a", true);
    jumpTexte("Record : " + jumpRecord, 200, 412, 16, "#ffffff");

    const rejouer = JUMP_BOUTONS_FIN.rejouer;
    const quitter = JUMP_BOUTONS_FIN.quitter;
    jumpNiniBouton(rejouer.x, rejouer.y, rejouer.largeur, rejouer.hauteur, "REJOUER", "violet");
    jumpNiniBouton(quitter.x, quitter.y, quitter.largeur, quitter.hauteur, "QUITTER", "rose");

    jumpCtx.restore();
};

/* ---------------------------------------------------------
   DÉCOMPTE
--------------------------------------------------------- */

jumpDessinerDecompte = function () {
    if (jumpEtat !== "countdown") return;

    const nombre = Math.ceil(jumpCompteARebours / 1000);
    const texte = nombre > 0 ? nombre : "GO !";

    jumpCtx.save();

    jumpCtx.fillStyle = "rgba(12,7,28,0.62)";
    jumpCtx.fillRect(0, 0, JUMP_LARGEUR, JUMP_HAUTEUR);

    jumpNiniPanneau(90, 225, 220, 150, 24);

    jumpCtx.shadowColor = "#c69aff";
    jumpCtx.shadowBlur = 28;

    jumpTexte(
        texte,
        200,
        300,
        nombre > 0 ? 90 : 68,
        "#ffffff",
        true
    );

    jumpCtx.restore();
};

/* ---------------------------------------------------------
   MESSAGES ET EFFETS
--------------------------------------------------------- */

jumpDessinerEffets = function () {
    if (jumpEffetMessageTemps > 0) {
        const alpha = Math.min(1, jumpEffetMessageTemps / 250);

        jumpCtx.save();
        jumpCtx.globalAlpha = alpha;

        jumpNiniPanneau(45, 205, 310, 65, 16);

        jumpTexte(
            jumpEffetMessage,
            JUMP_LARGEUR / 2,
            237,
            22,
            "#ffd58a",
            true
        );

        jumpCtx.restore();
    }

    if (jumpJetpackTemps > 0 || jumpFuseeTemps > 0) {
        const temps = jumpJetpackTemps > 0
            ? jumpJetpackTemps
            : jumpFuseeTemps;

        const secondes = Math.ceil(temps / 1000 - 0.001);

        jumpCtx.save();

        jumpNiniPanneau(12, 140, 125, 35, 9);

        jumpTexte(
            "BOOST : " + secondes + "s",
            74,
            157,
            13,
            "#ffd58a",
            true
        );

        jumpCtx.restore();
    }
};

/* =========================================================
   FIN DE LA REFONTE GRAPHIQUE
   Aucune mécanique de jeu n'est modifiée.
========================================================= */









