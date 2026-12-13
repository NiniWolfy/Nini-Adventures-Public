
/* =====================================================
   NINI ADVENTURES - NINI TETRIS
   Version indépendante et corrigée

   Compatible avec navigation-jeux.js

   Fonctionnalités :
   - Plateau 10 x 20
   - 7 pièces classiques
   - Rotation avec corrections aux murs
   - Aperçu de la prochaine pièce
   - Déplacements clavier et tactiles
   - Descente rapide et chute instantanée
   - Score, lignes et niveaux
   - Difficulté progressive
   - Sauvegarde du record
   - Musique en boucle et son de pose des pièces
   - Combos, compagnon animé et décor évolutif
   - Bouton Jouer sécurisé
===================================================== */


/* =====================================================
   1. CONFIGURATION
===================================================== */

const tetrisCanvas = document.getElementById("canvas-tetris");
const tetrisCtx = tetrisCanvas
    ? tetrisCanvas.getContext("2d")
    : null;

const tetrisCanvasSuivant = document.getElementById("canvas-tetris-suivant");
const tetrisCtxSuivant = tetrisCanvasSuivant
    ? tetrisCanvasSuivant.getContext("2d")
    : null;

const TETRIS_COLONNES = 10;
const TETRIS_LIGNES = 20;
const TETRIS_CASE = 30;
const TETRIS_LARGEUR = TETRIS_COLONNES * TETRIS_CASE;
const TETRIS_HAUTEUR = TETRIS_LIGNES * TETRIS_CASE;
const TETRIS_SUIVANT_LARGEUR = tetrisCanvasSuivant ? tetrisCanvasSuivant.width : 0;
const TETRIS_SUIVANT_HAUTEUR = tetrisCanvasSuivant ? tetrisCanvasSuivant.height : 0;

/* Résolution interne adaptée à l'écran : pas de flou ni de pixels visibles, tout le code dessine en coordonnées logiques. */
function tetrisPreparerCanvas(canvas, ctx, largeurLogique, hauteurLogique) {
    const dpr = window.devicePixelRatio || 1;
    const rect = typeof canvas.getBoundingClientRect === "function"
        ? canvas.getBoundingClientRect()
        : null;
    const affichee = rect && rect.width || canvas.clientWidth || largeurLogique;
    const echelle = Math.min(12, Math.max(1, affichee * dpr / largeurLogique));
    const largeur = Math.round(largeurLogique * echelle);
    const hauteur = Math.round(hauteurLogique * echelle);

    if (canvas.width !== largeur) canvas.width = largeur;
    if (canvas.height !== hauteur) canvas.height = hauteur;

    ctx.setTransform(echelle, 0, 0, echelle, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
}

const TETRIS_CLE_RECORD = "nini-tetris-record";
const TETRIS_VOLUME_MUSIQUE = 0.2;
const TETRIS_VOLUME_MUSIQUE_PAUSE = 0.05;
const TETRIS_DUREE_TRANSITION_PAUSE = 1500;
const TETRIS_CLE_PARTIE = "nini-tetris-partie";
const TETRIS_DUREE_COMBO = 15000;
const TETRIS_DUREE_EFFET_LIGNE = 620;
const TETRIS_DELAI_REPETITION = 280;
const TETRIS_INTERVALLE_REPETITION = 90;
const TETRIS_SONS_COMBO = [
    "assets/combo/combo1.mp3",
    "assets/combo/combo2.mp3",
    "assets/combo/combo3.mp3",
    "assets/combo/combo4.mp3"
];


/* =====================================================
   2. ÉTAT DU JEU
===================================================== */

let grilleTetris = [];

let pieceTetris = null;
let prochainePieceTetris = null;

let scoreTetris = 0;
let lignesTetris = 0;
let niveauTetris = 1;
let recordTetris = 0;

let vitesseTetris = 700;

let tetrisEnCours = false;
let tetrisEnPause = false;
let tetrisTutoriel = false;
let tetrisTutorielEtape = 0;
let tetrisTutorielPrepare = false;
let tetrisTimeoutTutoriel = null;
let tetrisTransitionLente = false;
let tetrisComboRestant = 0;
let tetrisAnimation = null;

let dernierDropTetris = 0;
let accumulationTetris = 0;
let tetrisMusique = null;
let tetrisContexteAudio = null;
let tetrisFondu = null;
let tetrisTransitionVolume = null;
let tetrisVolumeCible = null;
let tetrisCombo = 0;
let tetrisDerniereLigne = 0;
let tetrisLignesEnAttenteCombo = 0;
let tetrisTimeoutCombo = null;
let tetrisValeurAfficheeComboTemps = null;
let tetrisMorceauxDestruction = [];
let tetrisFlashDestruction = [];
let tetrisDebutImpact = null;
let tetrisTimeoutAnnonceCombo = null;
let tetrisTimeoutReaction = null;
let tetrisIntervalleCompagnon = null;
let tetrisTimeoutInvitation = null;
let tetrisPiecesPosees = 0;
let tetrisParole = null;
let tetrisDernierSonCombo = -1;
let tetrisGenerationEffets = 0;
let tetrisMinuteriePose = null;
let tetrisApplaudissement = null;
let tetrisChargementApplaudissements = null;
let tetrisSonActif = typeof window.obtenirEtatSonNini === "function"
    ? window.obtenirEtatSonNini()
    : true;


function tetrisInitialiserAudio() {
    if (!tetrisSonActif) return;

    const AudioContextClasse = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClasse) return;

    if (!tetrisContexteAudio) {
        try {
            tetrisContexteAudio = new AudioContextClasse();
        } catch (erreur) {
            console.warn("Nini Tetris : audio indisponible.", erreur);
            return;
        }
    }

    if (tetrisContexteAudio.state === "suspended") {
        tetrisContexteAudio.resume().catch(erreur => {
            console.warn("Nini Tetris : impossible d'activer les sons.", erreur);
        });
    }

    tetrisChargerApplaudissements();
}

function tetrisChargerApplaudissements() {
    if (!tetrisContexteAudio) return Promise.resolve(null);
    if (!tetrisChargementApplaudissements) {
        tetrisChargementApplaudissements = fetch("assets/applaudissements.mp3")
            .then(reponse => {
                if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
                return reponse.arrayBuffer();
            })
            .then(donnees => tetrisContexteAudio.decodeAudioData(donnees))
            .catch(erreur => {
                tetrisChargementApplaudissements = null;
                console.warn("Nini Tetris : applaudissements indisponibles.", erreur);
                return null;
            });
    }
    return tetrisChargementApplaudissements;
}

function tetrisActualiserVolumeMusique() {
    if (!tetrisMusique || (!tetrisEnCours && !tetrisEnPause) || !tetrisSonActif || tetrisFondu !== null) return;
    const cible = tetrisEnPause
        ? TETRIS_VOLUME_MUSIQUE_PAUSE
        : TETRIS_VOLUME_MUSIQUE;
    if (tetrisTransitionVolume !== null && tetrisVolumeCible === cible) return;

    tetrisArreterTransitionVolume();
    const volumeInitial = tetrisMusique.volume;
    if (volumeInitial === cible) {
        tetrisTransitionLente = false;
        return;
    }

    const debut = performance.now();
    const lente = tetrisTransitionLente;
    const duree = lente ? TETRIS_DUREE_TRANSITION_PAUSE : cible < volumeInitial ? 200 : 500;
    tetrisVolumeCible = cible;
    tetrisTransitionVolume = setInterval(() => {
        const progression = Math.min(1, (performance.now() - debut) / duree);
        const lissage = progression * progression * (3 - 2 * progression);
        tetrisMusique.volume = progression >= 1
            ? cible
            : volumeInitial + (cible - volumeInitial) * lissage;
        if (progression >= 1) {
            tetrisArreterTransitionVolume();
            tetrisTransitionLente = false;
        }
    }, 16);
}

function tetrisArreterTransitionVolume() {
    if (tetrisTransitionVolume !== null) {
        clearInterval(tetrisTransitionVolume);
        tetrisTransitionVolume = null;
    }
    tetrisVolumeCible = null;
}

function tetrisJouerMusique() {
    if ((!tetrisEnCours && !tetrisEnPause) || !tetrisSonActif) return;

    if (!tetrisMusique) {
        tetrisMusique = new Audio("music/Tetrisou.mp3");
        tetrisMusique.loop = true;
        tetrisMusique.volume = TETRIS_VOLUME_MUSIQUE;
    }

    tetrisActualiserVolumeMusique();
    tetrisMusique.play().catch(erreur => {
        if (erreur.name !== "AbortError") {
            console.warn("Nini Tetris : impossible de lire la musique.", erreur);
        }
    });
}

function tetrisArreterFondu() {
    if (tetrisFondu !== null) {
        clearInterval(tetrisFondu);
        tetrisFondu = null;
    }
}

function tetrisFondreMusique() {
    tetrisArreterFondu();
    tetrisArreterTransitionVolume();
    if (!tetrisMusique || tetrisMusique.paused) return;

    const debut = performance.now();
    const volume = tetrisMusique.volume;
    tetrisFondu = setInterval(() => {
        const progression = Math.min(1, (performance.now() - debut) / 1800);
        tetrisMusique.volume = volume * (1 - progression);
        if (progression >= 1) {
            tetrisMusique.pause();
            tetrisArreterFondu();
        }
    }, 40);
}

function tetrisJouerDefaite() {
    if (!tetrisSonActif || !tetrisContexteAudio) return;
    const audio = tetrisContexteAudio;
    [392, 330, 262, 196].forEach((frequence, index) => {
        const debut = audio.currentTime + index * 0.15;
        const oscillateur = audio.createOscillator();
        const gain = audio.createGain();
        oscillateur.type = "triangle";
        oscillateur.frequency.setValueAtTime(frequence, debut);
        gain.gain.setValueAtTime(0.07, debut);
        gain.gain.exponentialRampToValueAtTime(0.001, debut + 0.3);
        oscillateur.connect(gain);
        gain.connect(audio.destination);
        oscillateur.start(debut);
        oscillateur.stop(debut + 0.3);
    });
}

function tetrisAnnoncerCombo() {
    if (!tetrisSonActif) return;

    if (tetrisParole) tetrisParole.pause();
    if (tetrisApplaudissement) {
        tetrisApplaudissement.stop();
        tetrisApplaudissement = null;
    }
    const generation = ++tetrisGenerationEffets;
    let choix = Math.floor(Math.random() * (TETRIS_SONS_COMBO.length - (tetrisDernierSonCombo < 0 ? 0 : 1)));
    if (tetrisDernierSonCombo >= 0 && choix >= tetrisDernierSonCombo) choix++;
    tetrisDernierSonCombo = choix;
    const parole = new Audio(TETRIS_SONS_COMBO[choix]);
    parole.volume = 1;
    tetrisParole = parole;
    tetrisActualiserVolumeMusique();

    const terminerParole = () => {
        if (tetrisParole !== parole) return;
        tetrisParole = null;
        tetrisActualiserVolumeMusique();
    };
    parole.addEventListener("ended", terminerParole);
    parole.addEventListener("error", terminerParole);
    parole.play().catch(erreur => {
        terminerParole();
        if (erreur.name !== "AbortError") {
            console.warn("Nini Tetris : annonce du combo impossible.", erreur);
        }
    });

    tetrisChargerApplaudissements().then(tampon => {
        if (!tampon || generation !== tetrisGenerationEffets || !tetrisEnCours || !tetrisSonActif) return;
        const audio = tetrisContexteAudio;
        const source = audio.createBufferSource();
        const gain = audio.createGain();
        const debut = audio.currentTime;
        const duree = Math.min(0.5, tampon.duration);
        source.buffer = tampon;
        gain.gain.setValueAtTime(0.5, debut);
        gain.gain.setValueAtTime(0.5, debut + Math.max(0, duree - 0.12));
        gain.gain.exponentialRampToValueAtTime(0.001, debut + duree);
        source.connect(gain);
        gain.connect(audio.destination);
        tetrisApplaudissement = source;
        tetrisActualiserVolumeMusique();
        source.onended = () => {
            if (tetrisApplaudissement !== source) return;
            tetrisApplaudissement = null;
            tetrisActualiserVolumeMusique();
        };
        source.start(debut, 0, duree);
    });
}

function tetrisArreterEffets() {
    tetrisGenerationEffets++;
    if (tetrisParole) {
        tetrisParole.pause();
        tetrisParole = null;
    }
    if (tetrisApplaudissement) {
        tetrisApplaudissement.stop();
        tetrisApplaudissement = null;
    }
    if (tetrisMinuteriePose !== null) {
        clearTimeout(tetrisMinuteriePose);
        tetrisMinuteriePose = null;
    }
    tetrisActualiserVolumeMusique();
}


function tetrisJouerSonPose() {
    if (!tetrisSonActif || !tetrisContexteAudio) return;

    if (tetrisMinuteriePose !== null) clearTimeout(tetrisMinuteriePose);
    tetrisMinuteriePose = setTimeout(() => {
        tetrisMinuteriePose = null;
        tetrisActualiserVolumeMusique();
    }, 120);
    tetrisActualiserVolumeMusique();

    const audio = tetrisContexteAudio;
    const maintenant = audio.currentTime;
    const oscillateur = audio.createOscillator();
    const gain = audio.createGain();

    oscillateur.type = "square";
    oscillateur.frequency.setValueAtTime(190, maintenant);
    oscillateur.frequency.exponentialRampToValueAtTime(75, maintenant + 0.09);
    gain.gain.setValueAtTime(0.15, maintenant);
    gain.gain.exponentialRampToValueAtTime(0.001, maintenant + 0.1);
    oscillateur.connect(gain);
    gain.connect(audio.destination);
    oscillateur.start(maintenant);
    oscillateur.stop(maintenant + 0.1);
}


window.addEventListener("nini:son-change", evenement => {
    tetrisSonActif = evenement.detail.actif;

    if (!tetrisSonActif) {
        tetrisArreterFondu();
        tetrisArreterEffets();
        tetrisArreterTransitionVolume();
        if (tetrisMusique) {
            tetrisMusique.pause();
            tetrisMusique.volume = TETRIS_VOLUME_MUSIQUE;
        }
    } else if (tetrisEnCours || tetrisEnPause) {
        tetrisInitialiserAudio();
        tetrisJouerMusique();
    }
});


/* =====================================================
   3. ÉLÉMENTS HTML
===================================================== */

const tetrisElementScore = document.getElementById("tetris-score");
const tetrisElementLignes = document.getElementById("tetris-lignes");
const tetrisElementNiveau = document.getElementById("tetris-niveau");
const tetrisElementCombo = document.getElementById("tetris-combo");
const tetrisElementComboTemps = document.getElementById("tetris-combo-temps");
const tetrisAnnonceCombo = document.getElementById("tetris-combo-annonce");
const tetrisChibi = document.getElementById("tetris-chibi");
const tetrisMessageNini = document.getElementById("tetris-message-nini");
const tetrisSection = document.getElementById("jeu-tetris");

const tetrisElementFin = document.getElementById("tetris-fin");

const tetrisElementScoreFinal = document.getElementById("tetris-score-final");
const tetrisElementLignesFinales = document.getElementById("tetris-lignes-finales");

const tetrisBoutonGauche = document.getElementById("tetris-gauche");
const tetrisBoutonDroite = document.getElementById("tetris-droite");
const tetrisBoutonRotation = document.getElementById("tetris-rotation");
const tetrisBoutonDescendre = document.getElementById("tetris-descendre");
const tetrisBoutonChute = document.getElementById("tetris-chute");

function tetrisActiviteHeure() {
    const heure = new Date().getHours();
    if (heure < 9) return [0, "Nini se réveille", "Encore un peu sommeil…"];
    if (heure < 12) return [1, "Nini boit du thé", "Une petite pause thé !"];
    if (heure < 14) return [2, "Nini mange un steak-frites", "Bon appétit !"];
    if (heure < 16) return [3, "Nini se balade", "Quelle belle balade !"];
    if (heure < 19) return [4, "Nini est assise sur un banc", "On prend l'air !"];
    if (heure < 21) return [5, "Nini mange une soupe", "Une bonne soupe !"];
    return [6, "Nini est au lit avec son téléphone", "Bonne soirée !"];
}

function tetrisAfficherNini(pose, description, message, joie = 0) {
    if (!tetrisChibi) return;
    const animations = [
        ["matin", 0], ["matin", 1], ["matin", 2], ["matin", 3],
        ["jour", 0], ["jour", 1], ["jour", 2],
        ["emotions", 0], ["emotions", 1], ["emotions", 2],
        ["emotions", 3], ["jour", 3]
    ];
    const [planche, ligne] = animations[pose];
    tetrisChibi.style.backgroundImage = `url("assets/nini-tetris-${planche}.png")`;
    tetrisChibi.style.backgroundPositionY = `${ligne * 100 / 3}%`;
    tetrisChibi.dataset.joie = String(Math.min(10, joie));
    tetrisChibi.setAttribute("aria-label", description);
    if (tetrisMessageNini) tetrisMessageNini.textContent = message;
}

function tetrisSituationDifficile() {
    return grilleTetris.slice(0, 8).some(ligne => ligne.some(Boolean));
}

function tetrisActualiserNini() {
    if (!tetrisEnCours) return;
    if (tetrisSituationDifficile()) {
        tetrisAfficherNini(9, "Nini a peur et transpire", "Attention, ça monte !");
    } else {
        tetrisAfficherNini(...tetrisActiviteHeure());
    }
}

function tetrisReagir(pose, description, message, joie = 0) {
    clearTimeout(tetrisTimeoutReaction);
    tetrisAfficherNini(pose, description, message, joie);
    tetrisTimeoutReaction = setTimeout(() => {
        tetrisTimeoutReaction = null;
        tetrisActualiserNini();
    }, 2500);
}

function tetrisActualiserDecor() {
    if (!tetrisSection) return;
    const heure = new Date().getHours();
    const periode = heure < 9 ? 0 : heure < 12 ? 1 : heure < 16 ? 2 :
        heure < 19 ? 3 : heure < 21 ? 4 : 5;
    const teintes = [245, 205, 325, 160, 30, 265];
    tetrisSection.dataset.tetrisStyle = String(Math.floor(scoreTetris / 500) % 4);
    tetrisSection.style.setProperty(
        "--tetris-teinte",
        String((teintes[periode] + Math.floor(scoreTetris / 500) * 37) % 360)
    );
}

function tetrisDemarrerCompagnon() {
    clearInterval(tetrisIntervalleCompagnon);
    clearTimeout(tetrisTimeoutReaction);
    clearTimeout(tetrisTimeoutInvitation);
    tetrisTimeoutReaction = null;
    tetrisTimeoutInvitation = null;
    tetrisActualiserNini();
    tetrisActualiserDecor();
    tetrisIntervalleCompagnon = setInterval(() => {
        tetrisActualiserDecor();
        if (!tetrisEnCours || tetrisTimeoutReaction || tetrisPiecesPosees < 3) return;
        if (tetrisSituationDifficile()) {
            tetrisActualiserNini();
        } else if (Math.random() < 0.5) {
            const messages = ["Tu peux le faire !", "Je t'encourage !", "On joue ensemble !", "C'est parti !"];
            const joyeuse = Math.random() < 0.5;
            tetrisReagir(joyeuse ? 7 : 11,
                joyeuse ? "Nini saute de joie" : "Nini t'encourage",
                messages[Math.floor(Math.random() * messages.length)],
                joyeuse ? 1 : 0);
        } else {
            tetrisActualiserNini();
        }
    }, 12000);
}

function tetrisArreterCompagnon() {
    clearInterval(tetrisIntervalleCompagnon);
    clearTimeout(tetrisTimeoutReaction);
    clearTimeout(tetrisTimeoutInvitation);
    tetrisIntervalleCompagnon = null;
    tetrisTimeoutReaction = null;
    tetrisTimeoutInvitation = null;
}

function tetrisReinitialiserCombo() {
    clearTimeout(tetrisTimeoutCombo);
    tetrisTimeoutCombo = null;
    tetrisCombo = 0;
    tetrisDerniereLigne = 0;
    tetrisLignesEnAttenteCombo = 0;
    tetrisComboRestant = 0;
    if (tetrisElementCombo) tetrisElementCombo.textContent = "—";
    if (tetrisElementComboTemps) tetrisElementComboTemps.textContent = "";
    tetrisValeurAfficheeComboTemps = null;
    clearTimeout(tetrisTimeoutAnnonceCombo);
    tetrisTimeoutAnnonceCombo = null;
    if (tetrisAnnonceCombo) tetrisAnnonceCombo.classList.remove("actif");
}

function tetrisActualiserCompteCombo() {
    if (tetrisCombo <= 0) {
        tetrisComboRestant = 0;
        if (tetrisElementComboTemps) tetrisElementComboTemps.textContent = "";
        tetrisValeurAfficheeComboTemps = null;
        return;
    }

    tetrisComboRestant = Math.max(
        0,
        TETRIS_DUREE_COMBO - (performance.now() - tetrisDerniereLigne)
    );
    const secondes = Math.ceil(tetrisComboRestant / 1000);
    if (secondes !== tetrisValeurAfficheeComboTemps) {
        tetrisValeurAfficheeComboTemps = secondes;
        if (tetrisElementComboTemps) {
            tetrisElementComboTemps.textContent = `${secondes} s`;
        }
    }
}

function tetrisAjouterCombo(lignesSupprimees) {
    const maintenant = performance.now();
    const chaineActive = tetrisCombo > 0 &&
        maintenant - tetrisDerniereLigne <= TETRIS_DUREE_COMBO;
    const premiereSuppressionRecente = tetrisLignesEnAttenteCombo > 0 &&
        maintenant - tetrisDerniereLigne <= TETRIS_DUREE_COMBO;
    const lignesPrecedentes = chaineActive
        ? tetrisCombo
        : premiereSuppressionRecente ? tetrisLignesEnAttenteCombo : 0;
    const totalLignes = lignesPrecedentes + lignesSupprimees;

    tetrisDerniereLigne = maintenant;
    clearTimeout(tetrisTimeoutCombo);
    tetrisCombo = totalLignes >= 2 ? totalLignes : 0;
    tetrisLignesEnAttenteCombo = tetrisCombo > 0 ? 0 : totalLignes;

    if (tetrisCombo > 0) {
        const bonus = (tetrisCombo - 1) * 100;
        scoreTetris += bonus;
        if (tetrisElementCombo) tetrisElementCombo.textContent = `×${tetrisCombo} (+${bonus})`;
        if (tetrisAnnonceCombo) {
            tetrisAnnonceCombo.textContent = `COMBO x${tetrisCombo}`;
            clearTimeout(tetrisTimeoutAnnonceCombo);
            tetrisAnnonceCombo.classList.remove("actif");
            void tetrisAnnonceCombo.offsetWidth;
            tetrisAnnonceCombo.classList.add("actif");
            tetrisTimeoutAnnonceCombo = setTimeout(() => {
                tetrisTimeoutAnnonceCombo = null;
                tetrisAnnonceCombo.classList.remove("actif");
            }, 1400);
        }
        tetrisTimeoutCombo = setTimeout(
            tetrisReinitialiserCombo,
            TETRIS_DUREE_COMBO
        );
        tetrisActualiserCompteCombo();
        tetrisAnnoncerCombo();
        const message = tetrisCombo >= 5
            ? `Combo x${tetrisCombo} ! Incroyable !`
            : `Combo x${tetrisCombo} !`;
        tetrisReagir(
            tetrisCombo >= 4 ? 8 : 7,
            "Nini saute de joie",
            message,
            tetrisCombo
        );
    } else {
        if (tetrisElementCombo) tetrisElementCombo.textContent = "—";
        tetrisActualiserCompteCombo();
        tetrisReagir(7, "Nini saute de joie", "Bravo, une ligne !", 1);
    }
}


/* =====================================================
   4. COULEURS
===================================================== */

const TETRIS_COULEURS = {
    I: "#55d9ff",
    O: "#ffe066",
    T: "#bd83ff",
    S: "#75e69a",
    Z: "#ff7189",
    J: "#729bff",
    L: "#ffad62"
};


/* =====================================================
   5. FORMES DES PIÈCES
===================================================== */

const TETRIS_FORMES = {
    I: [
        [1, 1, 1, 1]
    ],

    O: [
        [1, 1],
        [1, 1]
    ],

    T: [
        [0, 1, 0],
        [1, 1, 1]
    ],

    S: [
        [0, 1, 1],
        [1, 1, 0]
    ],

    Z: [
        [1, 1, 0],
        [0, 1, 1]
    ],

    J: [
        [1, 0, 0],
        [1, 1, 1]
    ],

    L: [
        [0, 0, 1],
        [1, 1, 1]
    ]
};


/* =====================================================
   6. OUTILS DES PIÈCES
===================================================== */

function tetrisCopierForme(forme) {
    return forme.map(ligne => [...ligne]);
}


function tetrisCreerPiece() {
    const types = Object.keys(TETRIS_FORMES);

    const type = tetrisTutoriel && tetrisTutorielEtape >= 4
        ? "O"
        : types[Math.floor(Math.random() * types.length)];

    const forme = tetrisCopierForme(TETRIS_FORMES[type]);

    return {
        type,
        forme,
        couleur: TETRIS_COULEURS[type],

        x: Math.floor(
            (TETRIS_COLONNES - forme[0].length) / 2
        ),

        y: 0
    };
}


/* =====================================================
   7. CRÉATION DU PLATEAU
===================================================== */

function tetrisCreerGrille() {
    grilleTetris = [];

    for (let y = 0; y < TETRIS_LIGNES; y++) {
        grilleTetris.push(
            Array(TETRIS_COLONNES).fill(null)
        );
    }
}


/* =====================================================
   8. COLLISIONS
===================================================== */

function tetrisCollision(
    piece,
    decalageX = 0,
    decalageY = 0,
    forme = null,
    grille = grilleTetris
) {
    if (!piece) return true;

    const formeTest = forme || piece.forme;

    for (let y = 0; y < formeTest.length; y++) {
        for (let x = 0; x < formeTest[y].length; x++) {

            if (!formeTest[y][x]) continue;

            const positionX = piece.x + x + decalageX;
            const positionY = piece.y + y + decalageY;

            if (
                positionX < 0 ||
                positionX >= TETRIS_COLONNES
            ) {
                return true;
            }

            if (positionY >= TETRIS_LIGNES) {
                return true;
            }

            if (
                positionY >= 0 &&
                grille[positionY][positionX] !== null
            ) {
                return true;
            }
        }
    }

    return false;
}


/* =====================================================
   9. DÉPLACEMENT HORIZONTAL
===================================================== */

function tetrisDeplacer(direction) {
    if (!tetrisEnCours || !pieceTetris) return;

    if (!tetrisCollision(pieceTetris, direction, 0)) {
        pieceTetris.x += direction;
        tetrisTutorielAction(0);
        tetrisDessiner();
    }
}


/* =====================================================
   10. DESCENTE
===================================================== */

function tetrisDescendre(ajouterPoints = false, dessiner = true) {
    if (!tetrisEnCours || !pieceTetris) return;

    if (!tetrisCollision(pieceTetris, 0, 1)) {
        pieceTetris.y++;

        if (ajouterPoints) {
            scoreTetris += 1;
            tetrisActualiserInformations();
            tetrisTutorielAction(2);
        }

        if (dessiner) tetrisDessiner();

    } else {
        tetrisBloquerPiece(dessiner);
    }
}


/* =====================================================
   11. CHUTE INSTANTANÉE
===================================================== */

function tetrisChuteRapide() {
    if (!tetrisEnCours || !pieceTetris) return;

    let distance = 0;

    while (!tetrisCollision(pieceTetris, 0, 1)) {
        pieceTetris.y++;
        distance++;
    }

    scoreTetris += distance * 2;

    tetrisTutorielAction(3);
    tetrisActualiserInformations();
    tetrisBloquerPiece();
}


/* =====================================================
   12. ROTATION
===================================================== */

function tetrisTournerForme(forme) {
    const hauteur = forme.length;
    const largeur = forme[0].length;

    const nouvelleForme = [];

    for (let x = 0; x < largeur; x++) {
        const nouvelleLigne = [];

        for (let y = hauteur - 1; y >= 0; y--) {
            nouvelleLigne.push(forme[y][x]);
        }

        nouvelleForme.push(nouvelleLigne);
    }

    return nouvelleForme;
}


function tetrisRotation() {
    if (!tetrisEnCours || !pieceTetris) return;

    const nouvelleForme = tetrisTournerForme(
        pieceTetris.forme
    );

    const corrections = [0, -1, 1, -2, 2];

    for (const decalage of corrections) {
        if (
            !tetrisCollision(
                pieceTetris,
                decalage,
                0,
                nouvelleForme
            )
        ) {
            pieceTetris.forme = nouvelleForme;
            pieceTetris.x += decalage;

            tetrisTutorielAction(1);
            tetrisDessiner();
            return;
        }
    }
}


/* =====================================================
   13. BLOQUER UNE PIÈCE
===================================================== */

function tetrisBloquerPiece(dessiner = true) {
    if (!pieceTetris || !tetrisEnCours) return;

    for (let y = 0; y < pieceTetris.forme.length; y++) {
        for (let x = 0; x < pieceTetris.forme[y].length; x++) {

            if (!pieceTetris.forme[y][x]) continue;

            const positionX = pieceTetris.x + x;
            const positionY = pieceTetris.y + y;

            if (positionY < 0) {
                tetrisTerminer();
                return;
            }

            if (
                positionX < 0 ||
                positionX >= TETRIS_COLONNES ||
                positionY >= TETRIS_LIGNES
            ) {
                tetrisTerminer();
                return;
            }

            grilleTetris[positionY][positionX] =
                pieceTetris.couleur;
        }
    }

    tetrisJouerSonPose();
    tetrisSupprimerLignes();
    tetrisPiecesPosees++;
    if (tetrisPiecesPosees === 3) {
        const inviter = () => {
            tetrisTimeoutInvitation = null;
            if (tetrisEnCours) {
                tetrisReagir(11, "Nini t'invite à jouer", "On joue ensemble ?");
            }
        };
        if (tetrisTimeoutReaction) {
            tetrisTimeoutInvitation = setTimeout(inviter, 2500);
        } else {
            inviter();
        }
    }
    if (!tetrisTimeoutReaction) tetrisActualiserNini();

    if (!tetrisEnCours) return;

    tetrisTutorielApresPose();
    tetrisSauvegarderRecord();
    tetrisCreerProchainePiece();
    if (dessiner || !tetrisEnCours) tetrisDessiner();
}


/* =====================================================
   14. SUPPRESSION DES LIGNES
===================================================== */

function tetrisJouerSonCasse(nombreLignes) {
    if (!tetrisSonActif || !tetrisContexteAudio) return;

    const audio = tetrisContexteAudio;
    const frequence = 22050;
    const duree = 0.18;
    const longueur = Math.floor(frequence * duree);
    const tampon = audio.createBuffer(1, longueur, frequence);
    const donnees = tampon.getChannelData(0);
    let graine = (Math.floor(performance.now() * 1000) + nombreLignes * 7919) >>> 0;

    for (let i = 0; i < longueur; i++) {
        graine = (graine * 1664525 + 1013904223) >>> 0;
        const bruit = graine / 0x80000000 - 1;
        const enveloppe = Math.pow(1 - i / longueur, 2);
        donnees[i] = bruit * enveloppe;
    }

    const source = audio.createBufferSource();
    const filtre = audio.createBiquadFilter();
    const volume = audio.createGain();
    const maintenant = audio.currentTime;
    source.buffer = tampon;
    filtre.type = "lowpass";
    filtre.frequency.setValueAtTime(5200, maintenant);
    filtre.frequency.exponentialRampToValueAtTime(480, maintenant + duree);
    volume.gain.setValueAtTime(0.001, maintenant);
    volume.gain.exponentialRampToValueAtTime(
        Math.min(0.36, 0.2 + nombreLignes * 0.035),
        maintenant + 0.012
    );
    volume.gain.exponentialRampToValueAtTime(0.001, maintenant + duree);
    source.connect(filtre);
    filtre.connect(volume);
    volume.connect(audio.destination);
    source.start(maintenant);
    source.stop(maintenant + duree);
}

function tetrisAjouterEffetDestruction(lignes) {
    const debut = performance.now();
    tetrisDebutImpact = debut;

    for (let indexLigne = 0; indexLigne < lignes.length; indexLigne++) {
        const ligne = lignes[indexLigne];
        tetrisFlashDestruction.push({ y: ligne.y * TETRIS_CASE, debut });

        for (let x = 0; x < ligne.cellules.length; x++) {
            const couleur = ligne.cellules[x];
            if (!couleur) continue;

            const graine = (x + 1) * 37 + (ligne.y + 1) * 71 + indexLigne * 113;
            const direction = Math.sin(graine * 12.9898);
            const dispersion = (Math.sin(graine * 78.233) + 1) / 2;
            tetrisMorceauxDestruction.push({
                x: x * TETRIS_CASE,
                y: ligne.y * TETRIS_CASE,
                couleur,
                debut,
                vitesseX: direction * (0.8 + dispersion * 2.4),
                vitesseY: 0.5 + dispersion * 2,
                rotation: dispersion * Math.PI,
                vitesseRotation: direction * 0.11
            });
        }
    }

    if (tetrisMorceauxDestruction.length > 120) {
        tetrisMorceauxDestruction.splice(
            0,
            tetrisMorceauxDestruction.length - 120
        );
    }
    tetrisJouerSonCasse(lignes.length);
}

function tetrisSupprimerLignes() {
    const lignesDetruites = [];
    for (let y = 0; y < TETRIS_LIGNES; y++) {
        if (grilleTetris[y].every(cellule => cellule !== null)) {
            lignesDetruites.push({
                y,
                cellules: [...grilleTetris[y]]
            });
        }
    }

    for (let i = lignesDetruites.length - 1; i >= 0; i--) {
        grilleTetris.splice(lignesDetruites[i].y, 1);
        grilleTetris.unshift(Array(TETRIS_COLONNES).fill(null));
    }

    const lignesSupprimees = lignesDetruites.length;

    if (lignesSupprimees > 0) {
        tetrisAjouterEffetDestruction(lignesDetruites);
        const points = [0, 100, 300, 500, 800];

        scoreTetris +=
            points[Math.min(lignesSupprimees, 4)] * niveauTetris;

        lignesTetris += lignesSupprimees;
        tetrisAjouterCombo(lignesSupprimees);
        tetrisTutorielLigne();

        const nouveauNiveau =
            Math.floor(lignesTetris / 10) + 1;

        if (nouveauNiveau > niveauTetris) {
            niveauTetris = nouveauNiveau;

            vitesseTetris = Math.max(
                100,
                700 - (niveauTetris - 1) * 80
            );

            dernierDropTetris = 0;
            accumulationTetris = 0;
        }
    }

    tetrisActualiserInformations();
}


/* =====================================================
   15. PROCHAINE PIÈCE
===================================================== */

function tetrisCreerProchainePiece() {
    pieceTetris = prochainePieceTetris;

    prochainePieceTetris = tetrisCreerPiece();

    tetrisDessinerProchainePiece();

    if (tetrisCollision(pieceTetris)) {
        tetrisTerminer();
    }
}


/* =====================================================
   16. INFORMATIONS
===================================================== */

function tetrisActualiserInformations() {
    if (tetrisElementScore) {
        tetrisElementScore.textContent = scoreTetris;
    }

    if (tetrisElementLignes) {
        tetrisElementLignes.textContent = lignesTetris;
    }

    if (tetrisElementNiveau) {
        tetrisElementNiveau.textContent = niveauTetris;
    }
    tetrisActualiserDecor();
}


/* =====================================================
   17. RECORD
===================================================== */

function tetrisChargerRecord() {
    try {
        recordTetris = Math.max(
            0,
            Number(localStorage.getItem(TETRIS_CLE_RECORD)) || 0
        );
    } catch (erreur) {
        recordTetris = 0;
    }
}


function tetrisSauvegarderRecord() {
    if (tetrisTutoriel || scoreTetris <= recordTetris) return;

    recordTetris = scoreTetris;

    try {
        localStorage.setItem(
            TETRIS_CLE_RECORD,
            String(recordTetris)
        );
    } catch (erreur) {
        console.warn("Impossible de sauvegarder le record Tetris.");
    }
}


/* =====================================================
   18. DESSIN D'UNE CASE
===================================================== */

function tetrisDessinerCase(ctx, x, y, taille, couleur) {
    const marge = 1.5;
    const cote = taille - 3;
    const rayon = taille * 0.2;
    ctx.beginPath();
    ctx.moveTo(x + marge + rayon, y + marge);
    ctx.lineTo(x + marge + cote - rayon, y + marge);
    ctx.quadraticCurveTo(x + marge + cote, y + marge, x + marge + cote, y + marge + rayon);
    ctx.lineTo(x + marge + cote, y + marge + cote - rayon);
    ctx.quadraticCurveTo(x + marge + cote, y + marge + cote, x + marge + cote - rayon, y + marge + cote);
    ctx.lineTo(x + marge + rayon, y + marge + cote);
    ctx.quadraticCurveTo(x + marge, y + marge + cote, x + marge, y + marge + cote - rayon);
    ctx.lineTo(x + marge, y + marge + rayon);
    ctx.quadraticCurveTo(x + marge, y + marge, x + marge + rayon, y + marge);
    ctx.closePath();
    ctx.fillStyle = couleur;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.fillRect(x + taille * 0.2, y + taille * 0.16, taille * 0.42, taille * 0.1);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(x + taille * 0.18, y + taille * 0.82, taille * 0.64, taille * 0.06);
}


/* =====================================================
   19. DESSIN DU PLATEAU
===================================================== */

function tetrisCalculerCiel(date) {
    const heure = date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
    const couleurs = [
        [0, [24, 27, 65], [61, 53, 105]],
        [5, [50, 42, 91], [138, 91, 126]],
        [6, [112, 82, 150], [255, 164, 157]],
        [8, [91, 161, 197], [255, 213, 192]],
        [12, [95, 175, 205], [232, 231, 220]],
        [17, [100, 145, 190], [255, 215, 177]],
        [19, [116, 77, 137], [245, 144, 151]],
        [21, [41, 40, 82], [105, 88, 130]],
        [24, [24, 27, 65], [61, 53, 105]]
    ];
    const suivant = couleurs.findIndex(entree => entree[0] > heure);
    const debut = couleurs[suivant - 1];
    const fin = couleurs[suivant];
    const progression = (heure - debut[0]) / (fin[0] - debut[0]);
    const melanger = (a, b) => `rgb(${a.map((valeur, i) =>
        Math.round(valeur + (b[i] - valeur) * progression)).join(",")})`;
    const jour = heure >= 6 && heure < 18;
    const parcours = jour ? (heure - 6) / 12 : ((heure + 6) % 24) / 12;

    return {
        haut: melanger(debut[1], fin[1]),
        bas: melanger(debut[2], fin[2]),
        jour,
        x: 25 + parcours * 250,
        y: 440 - Math.sin(parcours * Math.PI) * 315
    };
}

function tetrisDessinerNuage(ctx, x, y, taille) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(taille, taille);
    const nuage = ctx.createLinearGradient(-18, -18, 12, 14);
    nuage.addColorStop(0, "rgba(255,255,255,0.94)");
    nuage.addColorStop(1, "rgba(211,224,255,0.78)");
    ctx.fillStyle = nuage;
    ctx.beginPath();
    ctx.arc(-18, 0, 13, 0, Math.PI * 2);
    ctx.arc(-4, -8, 17, 0, Math.PI * 2);
    ctx.arc(15, -3, 14, 0, Math.PI * 2);
    ctx.arc(27, 2, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.62)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
}

function tetrisDessinerCiel(ctx, date, animation) {
    const ciel = tetrisCalculerCiel(date);
    const fond = ctx.createLinearGradient(0, 0, 0, TETRIS_HAUTEUR);
    fond.addColorStop(0, ciel.haut);
    fond.addColorStop(1, ciel.bas);
    ctx.fillStyle = fond;
    ctx.fillRect(0, 0, TETRIS_LARGEUR, TETRIS_HAUTEUR);

    if (!ciel.jour) {
        ctx.fillStyle = "rgba(255, 249, 218, 0.8)";
        for (let i = 0; i < 20; i++) {
            const x = (i * 73 + 19) % 300;
            const y = (i * 101 + 24) % 510;
            const taille = 1 + (Math.sin(animation * 2 + i) + 1) * 0.65;
            ctx.beginPath();
            ctx.arc(x, y, taille, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    ctx.save();
    ctx.translate(ciel.x, ciel.y);
    ctx.globalAlpha = ciel.jour ? 0.34 : 0.2;
    ctx.strokeStyle = ciel.jour ? "#fff0b0" : "#fff8de";
    ctx.lineWidth = 2;
    for (let rayon = 0; rayon < 8; rayon++) {
        const angle = rayon * Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * 34, Math.sin(angle) * 34);
        ctx.lineTo(Math.cos(angle) * 41, Math.sin(angle) * 41);
        ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 38);
    halo.addColorStop(0, ciel.jour ? "#fff7cd" : "#fff9e9");
    halo.addColorStop(0.64, ciel.jour ? "#ffe49a" : "#fff3c9");
    halo.addColorStop(1, "rgba(255,228,154,0.12)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, ciel.jour ? 29 : 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    tetrisDessinerNuage(ctx, ((animation * 7 + 25) % 390) - 45, 115, 0.8);
    tetrisDessinerNuage(ctx, ((animation * 4 + 210) % 400) - 45, 300, 0.65);
    ctx.fillStyle = "rgba(24, 18, 47, 0.18)";
    ctx.fillRect(0, 0, TETRIS_LARGEUR, TETRIS_HAUTEUR);
}

function tetrisCalculerImpact(maintenant = performance.now()) {
    if (tetrisDebutImpact === null) return 0;
    const age = maintenant - tetrisDebutImpact;
    if (age >= 180) {
        tetrisDebutImpact = null;
        return 0;
    }
    return Math.sin(age * 0.18) * 2 * (1 - age / 180);
}

function tetrisDessinerGrille() {
    if (!tetrisCtx) return;

    tetrisPreparerCanvas(tetrisCanvas, tetrisCtx, TETRIS_LARGEUR, TETRIS_HAUTEUR);
    tetrisCtx.save();
    tetrisCtx.translate(tetrisCalculerImpact(), 0);

    const mouvementReduit = window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    tetrisDessinerCiel(tetrisCtx, new Date(), mouvementReduit ? 0 : performance.now() / 1000);

    for (let y = 0; y < TETRIS_LIGNES; y++) {
        for (let x = 0; x < TETRIS_COLONNES; x++) {

            const positionX = x * TETRIS_CASE;
            const positionY = y * TETRIS_CASE;

            tetrisCtx.fillStyle =
                (x + y) % 2 === 0
                    ? "rgba(116,202,255,0.045)"
                    : "rgba(219,154,255,0.035)";

            tetrisCtx.fillRect(
                positionX,
                positionY,
                TETRIS_CASE,
                TETRIS_CASE
            );

            tetrisCtx.strokeStyle = "rgba(202,225,255,0.1)";

            tetrisCtx.strokeRect(
                positionX,
                positionY,
                TETRIS_CASE,
                TETRIS_CASE
            );

            const couleur = grilleTetris[y][x];

            if (couleur) {
                tetrisDessinerCase(
                    tetrisCtx,
                    positionX,
                    positionY,
                    TETRIS_CASE,
                    couleur
                );
            }
        }
    }
    tetrisCtx.restore();
}

function tetrisDessinerDestruction(maintenant = performance.now()) {
    if (!tetrisCtx || (!tetrisMorceauxDestruction.length && !tetrisFlashDestruction.length)) {
        return;
    }

    const dureeFlash = 150;
    const decalage = tetrisCalculerImpact(maintenant);
    tetrisCtx.save();
    tetrisCtx.beginPath();
    tetrisCtx.rect(0, 0, TETRIS_LARGEUR, TETRIS_HAUTEUR);
    tetrisCtx.clip();
    tetrisCtx.translate(decalage, 0);

    tetrisFlashDestruction = tetrisFlashDestruction.filter(flash => {
        const progression = (maintenant - flash.debut) / dureeFlash;
        if (progression >= 1) return false;
        tetrisCtx.fillStyle = `rgba(255,255,255,${(1 - progression) * 0.8})`;
        tetrisCtx.fillRect(0, flash.y, TETRIS_LARGEUR, TETRIS_CASE);
        return true;
    });

    tetrisMorceauxDestruction = tetrisMorceauxDestruction.filter(morceau => {
        const age = maintenant - morceau.debut;
        if (age >= TETRIS_DUREE_EFFET_LIGNE) return false;

        const temps = age / 16.67;
        const progres = age / TETRIS_DUREE_EFFET_LIGNE;
        const x = morceau.x + morceau.vitesseX * temps;
        const y = morceau.y + morceau.vitesseY * temps + 0.12 * temps * temps;
        if (y >= TETRIS_HAUTEUR) return false;

        tetrisCtx.save();
        tetrisCtx.globalAlpha = 1 - progres;
        tetrisCtx.translate(x + TETRIS_CASE / 2, y + TETRIS_CASE / 2);
        tetrisCtx.rotate(morceau.rotation + morceau.vitesseRotation * temps);
        tetrisCtx.shadowColor = morceau.couleur;
        tetrisCtx.shadowBlur = (1 - progres) * 12;
        tetrisDessinerCase(
            tetrisCtx,
            -TETRIS_CASE / 2,
            -TETRIS_CASE / 2,
            TETRIS_CASE,
            morceau.couleur
        );
        tetrisCtx.restore();
        return true;
    });

    tetrisCtx.restore();
}


/* =====================================================
   20. DESSIN DE LA PIÈCE ACTUELLE
===================================================== */

function tetrisDessinerPiece() {
    if (!pieceTetris || !tetrisCtx) return;

    tetrisCtx.save();
    tetrisCtx.translate(tetrisCalculerImpact(), 0);
    tetrisCtx.shadowColor = pieceTetris.couleur;
    tetrisCtx.shadowBlur = 7;

    for (let y = 0; y < pieceTetris.forme.length; y++) {
        for (let x = 0; x < pieceTetris.forme[y].length; x++) {

            if (!pieceTetris.forme[y][x]) continue;

            const positionX =
                (pieceTetris.x + x) * TETRIS_CASE;

            const positionY =
                (pieceTetris.y + y) * TETRIS_CASE;

            tetrisDessinerCase(
                tetrisCtx,
                positionX,
                positionY,
                TETRIS_CASE,
                pieceTetris.couleur
            );
        }
    }

    tetrisCtx.restore();
}


/* =====================================================
   21. DESSIN DE LA PROCHAINE PIÈCE
===================================================== */

function tetrisDessinerProchainePiece() {
    if (!tetrisCtxSuivant || !prochainePieceTetris) return;

    tetrisPreparerCanvas(
        tetrisCanvasSuivant,
        tetrisCtxSuivant,
        TETRIS_SUIVANT_LARGEUR,
        TETRIS_SUIVANT_HAUTEUR
    );

    const largeur = TETRIS_SUIVANT_LARGEUR;
    const hauteur = TETRIS_SUIVANT_HAUTEUR;

    const fond = tetrisCtxSuivant.createLinearGradient(
        0,
        0,
        largeur,
        hauteur
    );

    fond.addColorStop(0, "#17203e");
    fond.addColorStop(1, "#251537");

    tetrisCtxSuivant.fillStyle = fond;

    tetrisCtxSuivant.fillRect(
        0,
        0,
        largeur,
        hauteur
    );

    tetrisCtxSuivant.strokeStyle = "rgba(195,218,255,0.08)";
    tetrisCtxSuivant.lineWidth = 1;

    for (let x = 0; x <= largeur; x += 24) {
        tetrisCtxSuivant.beginPath();
        tetrisCtxSuivant.moveTo(x, 0);
        tetrisCtxSuivant.lineTo(x, hauteur);
        tetrisCtxSuivant.stroke();
    }

    for (let y = 0; y <= hauteur; y += 24) {
        tetrisCtxSuivant.beginPath();
        tetrisCtxSuivant.moveTo(0, y);
        tetrisCtxSuivant.lineTo(largeur, y);
        tetrisCtxSuivant.stroke();
    }

    const forme = prochainePieceTetris.forme;
    const position = tetrisCalculerPositionApercu(forme, largeur, hauteur);
    if (!position) return;

    for (let y = 0; y < forme.length; y++) {
        for (let x = 0; x < forme[y].length; x++) {

            if (!forme[y][x]) continue;

            tetrisDessinerCase(
                tetrisCtxSuivant,
                position.departX + x * position.taille,
                position.departY + y * position.taille,
                position.taille,
                prochainePieceTetris.couleur
            );
        }
    }
}

function tetrisCalculerPositionApercu(forme, largeur, hauteur) {
    let minX = forme[0].length;
    let minY = forme.length;
    let maxX = -1;
    let maxY = -1;

    for (let y = 0; y < forme.length; y++) {
        for (let x = 0; x < forme[y].length; x++) {
            if (!forme[y][x]) continue;
            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            maxX = Math.max(maxX, x);
            maxY = Math.max(maxY, y);
        }
    }
    if (maxX < minX || maxY < minY) return null;

    const taille = Math.min(
        24,
        largeur / (maxX - minX + 1),
        hauteur / (maxY - minY + 1)
    );

    return {
        taille,
        departX: (largeur - (maxX - minX + 1) * taille) / 2 - minX * taille,
        departY: (hauteur - (maxY - minY + 1) * taille) / 2 - minY * taille,
        minX,
        minY,
        maxX,
        maxY
    };
}


/* =====================================================
   22. DESSIN GÉNÉRAL
===================================================== */

function tetrisDessiner() {
    if (!tetrisCtx) return;

    tetrisDessinerGrille();
    tetrisDessinerDestruction();
    tetrisDessinerPiece();
}


/* =====================================================
   23. BOUCLE PRINCIPALE
===================================================== */

function tetrisBoucle(timestamp) {
    if (!tetrisEnCours) return;

    if (!dernierDropTetris) {
        dernierDropTetris = timestamp;
    }

    const delta = Math.min(
        timestamp - dernierDropTetris,
        100
    );

    accumulationTetris += delta;
    dernierDropTetris = timestamp;

    while (accumulationTetris >= vitesseTetris) {
        accumulationTetris -= vitesseTetris;

        if (!tetrisEnCours) break;

        tetrisDescendre(false, false);
    }

    if (tetrisEnCours) {
        tetrisActualiserCompteCombo();
        tetrisDessiner();

        tetrisAnimation = requestAnimationFrame(
            tetrisBoucle
        );
    }
}


/* =====================================================
   24. DÉMARRER UNE PARTIE
===================================================== */

function demarrerTetris(etat = null) {
    console.log("Démarrage de Nini Tetris...");

    if (!tetrisCanvas || !tetrisCtx) {
        console.error("Nini Tetris : canvas introuvable.");
        return;
    }

    if (
        tetrisCanvas.width < TETRIS_LARGEUR ||
        tetrisCanvas.height < TETRIS_HAUTEUR
    ) {
        console.warn(
            "Le canvas Tetris devrait mesurer 300 x 600 pixels."
        );
    }

    if (tetrisAnimation !== null) {
        cancelAnimationFrame(tetrisAnimation);
        tetrisAnimation = null;
    }

    tetrisArreterFondu();
    tetrisArreterEffets();
    tetrisArreterTransitionVolume();
    tetrisTransitionLente = false;
    tetrisEnPause = false;
    tetrisTutorielArreter();
    tetrisReinitialiserCombo();
    tetrisMorceauxDestruction = [];
    tetrisFlashDestruction = [];
    tetrisDebutImpact = null;
    tetrisEnCours = true;
    tetrisInitialiserAudio();
    if (tetrisMusique) {
        tetrisMusique.pause();
        tetrisMusique.currentTime = 0;
        tetrisMusique.volume = TETRIS_VOLUME_MUSIQUE;
    }
    tetrisJouerMusique();

    scoreTetris = 0;
    lignesTetris = 0;
    niveauTetris = 1;
    tetrisPiecesPosees = 0;
    if (tetrisAnnonceCombo) tetrisAnnonceCombo.classList.remove("actif");

    vitesseTetris = 700;

    dernierDropTetris = 0;
    accumulationTetris = 0;

    tetrisCreerGrille();

    if (etat) {
        grilleTetris = etat.grille;
        scoreTetris = etat.score;
        lignesTetris = etat.lignes;
        niveauTetris = etat.niveau;
        vitesseTetris = etat.vitesse;
        tetrisPiecesPosees = etat.piecesPosees;
    }

    tetrisDemarrerCompagnon();

    if (etat) {
        pieceTetris = etat.piece;
        prochainePieceTetris = etat.prochainePiece;
        tetrisDessinerProchainePiece();
    } else {
        pieceTetris = null;
        prochainePieceTetris = tetrisCreerPiece();

        tetrisCreerProchainePiece();
    }

    if (tetrisElementFin) {
        tetrisElementFin.hidden = true;
    }

    tetrisActualiserBoutonCharger();
    tetrisAfficherMenu(false);
    tetrisArreterCompte();

    if (typeof window.activerPauseJeu === "function") {
        window.activerPauseJeu("nini-tetris");
    }

    tetrisActualiserInformations();
    tetrisDessiner();

    if (tetrisEnCours) {
        tetrisAnimation = requestAnimationFrame(tetrisBoucle);
    }
}


/* =====================================================
   25. FIN DE PARTIE
===================================================== */

function tetrisTerminer() {
    if (!tetrisEnCours) return;

    tetrisEnCours = false;
    tetrisEnPause = false;
    if (!tetrisTutoriel) tetrisSupprimerSauvegarde();
    if (typeof window.desactiverPauseJeu === "function") {
        window.desactiverPauseJeu("nini-tetris");
    }
    tetrisArreterCompagnon();
    tetrisReinitialiserCombo();
    tetrisArreterEffets();
    if (tetrisAnnonceCombo) tetrisAnnonceCombo.classList.remove("actif");
    tetrisFondreMusique();
    tetrisJouerDefaite();
    tetrisAfficherNini(10, "Nini pleure et boude", "Oh non… On réessaie ?");

    if (tetrisAnimation !== null) {
        cancelAnimationFrame(tetrisAnimation);
        tetrisAnimation = null;
    }

    tetrisSauvegarderRecord();

    if (tetrisElementScoreFinal) {
        tetrisElementScoreFinal.textContent = scoreTetris;
    }

    if (tetrisElementLignesFinales) {
        tetrisElementLignesFinales.textContent = lignesTetris;
    }

    if (tetrisElementFin) {
        tetrisElementFin.hidden = false;
        const bouton = tetrisElementFin.querySelector("button");
        if (bouton) bouton.focus();
    }
}


/* =====================================================
   26. ARRÊT POUR LA NAVIGATION
===================================================== */

function arreterTetris() {
    tetrisEnCours = false;
    tetrisEnPause = false;
    tetrisArreterCompte();
    tetrisTutorielArreter();
    tetrisTransitionLente = false;
    tetrisComboRestant = 0;
    tetrisArreterFondu();
    tetrisArreterEffets();
    tetrisArreterTransitionVolume();
    if (tetrisAnnonceCombo) tetrisAnnonceCombo.classList.remove("actif");
    tetrisArreterCompagnon();
    tetrisReinitialiserCombo();
    if (tetrisMusique) tetrisMusique.pause();

    if (tetrisAnimation !== null) {
        cancelAnimationFrame(tetrisAnimation);
        tetrisAnimation = null;
    }

    dernierDropTetris = 0;
    accumulationTetris = 0;
    tetrisAfficherMenu(true);
}


/* =====================================================
   MENU DE DÉMARRAGE ET COMPTE À REBOURS
===================================================== */

let tetrisTimeoutCompte = null;

function tetrisAfficherMenu(afficher) {
    const menu = document.getElementById("tetris-menu");
    if (menu) menu.hidden = !afficher;

    if (afficher) {
        if (tetrisElementFin) tetrisElementFin.hidden = true;
        tetrisActualiserBoutonCharger();
    }
}

function tetrisArreterCompte() {
    clearTimeout(tetrisTimeoutCompte);
    tetrisTimeoutCompte = null;

    const compte = document.getElementById("tetris-compte");
    if (compte) compte.hidden = true;
}

function tetrisLancerCompte(apres) {
    tetrisArreterCompte();

    const compte = document.getElementById("tetris-compte");
    let nombre = 3;

    function etape() {
        if (nombre === 0) {
            tetrisArreterCompte();
            apres();
            return;
        }

        if (compte) {
            compte.textContent = nombre;
            compte.hidden = false;
        }
        nombre--;
        tetrisTimeoutCompte = setTimeout(etape, 800);
    }

    etape();
}


/* =====================================================
   26 bis. PAUSE, SAUVEGARDE ET CHARGEMENT
===================================================== */

function tetrisMettreEnPause() {
    if (tetrisTimeoutCompte !== null) {
        tetrisArreterCompte();
        return;
    }

    if (!tetrisEnCours) return;

    tetrisEnCours = false;
    tetrisEnPause = true;
    tetrisTransitionLente = true;

    if (tetrisAnimation !== null) {
        cancelAnimationFrame(tetrisAnimation);
        tetrisAnimation = null;
    }
    dernierDropTetris = 0;

    if (tetrisTimeoutCombo !== null) {
        clearTimeout(tetrisTimeoutCombo);
        tetrisTimeoutCombo = null;
        tetrisComboRestant = Math.max(
            0,
            TETRIS_DUREE_COMBO - (performance.now() - tetrisDerniereLigne)
        );
    } else {
        tetrisComboRestant = 0;
    }

    tetrisArreterCompagnon();
    tetrisArreterEffets();
    tetrisAfficherNini(...tetrisActiviteHeure().slice(0, 2), "Petite pause…");
    tetrisActualiserVolumeMusique();
}

function tetrisReprendrePartie() {
    if (!tetrisEnPause) return;

    tetrisLancerCompte(tetrisRelancerPartie);
}

function tetrisRelancerPartie() {
    if (!tetrisEnPause) return;

    tetrisEnPause = false;
    tetrisEnCours = true;
    tetrisTransitionLente = true;

    if (tetrisCombo > 0 && tetrisComboRestant > 0) {
        tetrisDerniereLigne = performance.now() -
            (TETRIS_DUREE_COMBO - tetrisComboRestant);
        tetrisTimeoutCombo = setTimeout(
            tetrisReinitialiserCombo,
            tetrisComboRestant
        );
        tetrisActualiserCompteCombo();
    } else if (tetrisCombo > 0) {
        tetrisReinitialiserCombo();
    }
    tetrisComboRestant = 0;

    tetrisDemarrerCompagnon();
    tetrisJouerMusique();

    dernierDropTetris = 0;
    tetrisDessiner();
    tetrisAnimation = requestAnimationFrame(tetrisBoucle);
}

function tetrisCopierPiece(piece) {
    return {
        type: piece.type,
        forme: tetrisCopierForme(piece.forme),
        couleur: piece.couleur,
        x: piece.x,
        y: piece.y
    };
}

function tetrisPieceValide(piece) {
    return Boolean(piece) &&
        Object.prototype.hasOwnProperty.call(TETRIS_FORMES, piece.type) &&
        typeof piece.couleur === "string" &&
        /^#[0-9a-f]{6}$/i.test(piece.couleur) &&
        Number.isInteger(piece.x) &&
        Number.isInteger(piece.y) &&
        Array.isArray(piece.forme) &&
        piece.forme.length > 0 &&
        piece.forme.length <= 4 &&
        piece.forme.every(ligne =>
            Array.isArray(ligne) &&
            ligne.length === piece.forme[0].length &&
            ligne.length > 0 &&
            ligne.length <= 4 &&
            ligne.every(cellule => cellule === 0 || cellule === 1));
}

function tetrisGrilleValide(grille) {
    return Array.isArray(grille) &&
        grille.length === TETRIS_LIGNES &&
        grille.every(ligne =>
            Array.isArray(ligne) &&
            ligne.length === TETRIS_COLONNES &&
            ligne.every(cellule =>
                cellule === null ||
                (typeof cellule === "string" && /^#[0-9a-f]{6}$/i.test(cellule))));
}

function tetrisLirePartie() {
    try {
        const brut = localStorage.getItem(TETRIS_CLE_PARTIE);
        if (!brut) return null;

        const etat = JSON.parse(brut);
        const entier = valeur => Number.isInteger(valeur) && valeur >= 0;

        if (
            !etat ||
            !tetrisGrilleValide(etat.grille) ||
            !tetrisPieceValide(etat.piece) ||
            !tetrisPieceValide(etat.prochainePiece) ||
            !entier(etat.score) ||
            !entier(etat.lignes) ||
            !entier(etat.piecesPosees) ||
            !Number.isInteger(etat.niveau) || etat.niveau < 1 ||
            !Number.isFinite(etat.vitesse) || etat.vitesse < 100 || etat.vitesse > 700
        ) {
            return null;
        }

        if (tetrisCollision(etat.piece, 0, 0, null, etat.grille)) return null;

        return etat;
    } catch (erreur) {
        return null;
    }
}

function tetrisSauvegarderPartie() {
    if (tetrisTutoriel) return "Le tutoriel ne se sauvegarde pas.";
    if (!tetrisEnPause || !pieceTetris || !prochainePieceTetris) return false;

    try {
        localStorage.setItem(TETRIS_CLE_PARTIE, JSON.stringify({
            version: 1,
            grille: grilleTetris.map(ligne => [...ligne]),
            piece: tetrisCopierPiece(pieceTetris),
            prochainePiece: tetrisCopierPiece(prochainePieceTetris),
            score: scoreTetris,
            lignes: lignesTetris,
            niveau: niveauTetris,
            vitesse: vitesseTetris,
            piecesPosees: tetrisPiecesPosees
        }));
    } catch (erreur) {
        console.warn("Nini Tetris : impossible de sauvegarder la partie.", erreur);
        return false;
    }

    tetrisRetourMenu();
    return true;
}

function tetrisRetourMenu() {
    arreterTetris();
    if (typeof window.desactiverPauseJeu === "function") {
        window.desactiverPauseJeu("nini-tetris");
    }
    tetrisCreerGrille();
    pieceTetris = null;
    tetrisDessiner();
    tetrisAfficherNini(...tetrisActiviteHeure());
    tetrisActualiserBoutonCharger();
}

/* =====================================================
   TUTORIEL
===================================================== */

const TETRIS_TUTORIEL_TEXTES = [
    "Étape 1/6 : déplace la pièce avec ← → (ou les boutons).",
    "Étape 2/6 : tourne-la avec ↑ (ou le bouton ↻).",
    "Étape 3/6 : accélère la descente avec ↓.",
    "Étape 4/6 : fais-la tomber d'un coup avec Espace (ou Chute).",
    "Étape 5/6 : complète la ligne du bas avec le carré !",
    "Étape 6/6 : vite, une 2e ligne en 15 s lance un COMBO !",
    "Bravo, le tutoriel est terminé !"
];

function tetrisTutorielAfficher() {
    const bandeau = document.getElementById("tetris-tutoriel");
    if (!bandeau) return;

    bandeau.hidden = !tetrisTutoriel;
    if (tetrisTutoriel) bandeau.textContent = TETRIS_TUTORIEL_TEXTES[tetrisTutorielEtape];
}

function tetrisTutorielArreter() {
    clearTimeout(tetrisTimeoutTutoriel);
    tetrisTimeoutTutoriel = null;
    tetrisTutoriel = false;
    tetrisTutorielEtape = 0;
    tetrisTutorielAfficher();
}

function tetrisTutorielAction(etape) {
    if (!tetrisTutoriel || tetrisTutorielEtape !== etape) return;

    tetrisTutorielEtape++;
    tetrisTutorielAfficher();
}

function tetrisTutorielApresPose() {
    if (!tetrisTutoriel || tetrisTutorielEtape !== 4 || tetrisTutorielPrepare) return;

    // Deux lignes presque pleines, à compléter avec deux carrés.
    tetrisCreerGrille();
    for (let x = 0; x < TETRIS_COLONNES; x++) {
        if (x !== 4 && x !== 5) grilleTetris[19][x] = TETRIS_COULEURS.J;
        if (x > 1 && x !== 4 && x !== 5) grilleTetris[18][x] = TETRIS_COULEURS.S;
    }
    tetrisTutorielPrepare = true;
    prochainePieceTetris = tetrisCreerPiece();
}

function tetrisTutorielLigne() {
    if (!tetrisTutoriel || tetrisTutorielEtape < 4) return;

    tetrisTutorielEtape = tetrisTutorielEtape === 4 ? 5 : 6;
    tetrisTutorielAfficher();

    if (tetrisTutorielEtape === 6) {
        tetrisTimeoutTutoriel = setTimeout(tetrisRetourMenu, 4000);
    }
}

function demarrerTetrisTutoriel() {
    demarrerTetris();
    if (!tetrisEnCours) return;

    tetrisTutoriel = true;
    tetrisTutorielEtape = 0;
    tetrisTutorielPrepare = false;
    vitesseTetris = 1000;
    tetrisTutorielAfficher();
}

function tetrisSupprimerSauvegarde() {
    try {
        localStorage.removeItem(TETRIS_CLE_PARTIE);
    } catch (erreur) {
        console.warn("Nini Tetris : impossible de supprimer la sauvegarde.", erreur);
    }
    tetrisActualiserBoutonCharger();
}

function tetrisActualiserBoutonCharger() {
    const bouton = document.getElementById("tetris-charger");
    if (!bouton) return;

    const disponible = tetrisLirePartie() !== null;
    bouton.hidden = !disponible;

    const demarrer = document.getElementById("tetris-demarrer-libelle");
    if (demarrer) {
        demarrer.textContent = disponible ? "Nouvelle partie" : "Commencer une partie";
    }
}

function tetrisChargerPartie() {
    const etat = tetrisLirePartie();
    if (!etat) {
        tetrisActualiserBoutonCharger();
        return;
    }

    demarrerTetris(etat);
    tetrisMettreEnPause();
    tetrisReprendrePartie();
}


/* =====================================================
   27. COMMANDES CLAVIER
===================================================== */

document.addEventListener("keydown", function(event) {
    if (!tetrisEnCours) return;

    switch (event.key) {
        case "ArrowLeft":
            event.preventDefault();
            tetrisDeplacer(-1);
            break;

        case "ArrowRight":
            event.preventDefault();
            tetrisDeplacer(1);
            break;

        case "ArrowDown":
            event.preventDefault();
            tetrisDescendre(true);
            break;

        case "ArrowUp":
            event.preventDefault();
            tetrisRotation();
            break;

        case " ":
            event.preventDefault();
            tetrisChuteRapide();
            break;
    }
});


/* =====================================================
   28. COMMANDES DES BOUTONS
===================================================== */

function tetrisConnecterDeplacementContinu(bouton, direction) {
    if (!bouton) return;

    if (bouton.dataset.tetrisContinuConnecte === "oui") return;

    bouton.dataset.tetrisContinuConnecte = "oui";

    let pointeurActif = null;
    let repetitionInitiale = null;
    let intervalleRepetition = null;
    let dernierAppuiPointeur = -Infinity;

    function arreterRepetition(event) {
        if (
            pointeurActif !== null &&
            event &&
            event.pointerId !== undefined &&
            event.pointerId !== pointeurActif
        ) {
            return;
        }
        if (repetitionInitiale !== null) {
            clearTimeout(repetitionInitiale);
            repetitionInitiale = null;
        }
        if (intervalleRepetition !== null) {
            clearInterval(intervalleRepetition);
            intervalleRepetition = null;
        }
        pointeurActif = null;
    }

    function deplacer() {
        if (!tetrisEnCours) {
            arreterRepetition();
            return;
        }
        tetrisDeplacer(direction);
    }

    bouton.addEventListener("pointerdown", event => {
        if (
            pointeurActif !== null ||
            event.isPrimary === false ||
            (event.button !== undefined && event.button !== 0)
        ) {
            return;
        }
        event.preventDefault();
        pointeurActif = event.pointerId === undefined ? 0 : event.pointerId;
        dernierAppuiPointeur = performance.now();
        deplacer();
        repetitionInitiale = setTimeout(() => {
            repetitionInitiale = null;
            if (pointeurActif !== null) {
                intervalleRepetition = setInterval(
                    deplacer,
                    TETRIS_INTERVALLE_REPETITION
                );
            }
        }, TETRIS_DELAI_REPETITION);
    });

    for (const evenement of [
        "pointerup",
        "pointercancel",
        "pointerleave",
        "lostpointercapture"
    ]) {
        bouton.addEventListener(evenement, arreterRepetition);
    }

    bouton.addEventListener("click", event => {
        event.preventDefault();
        if (
            event.detail !== 0 &&
            performance.now() - dernierAppuiPointeur < 500
        ) {
            return;
        }
        tetrisDeplacer(direction);
    });
}

function tetrisConnecterBouton(bouton, action) {
    if (!bouton) return;

    if (bouton.dataset.tetrisConnecte === "oui") return;

    bouton.dataset.tetrisConnecte = "oui";

    bouton.addEventListener("click", function(event) {
        event.preventDefault();
        action();
    });
}


tetrisConnecterDeplacementContinu(
    tetrisBoutonGauche,
    -1
);

tetrisConnecterDeplacementContinu(
    tetrisBoutonDroite,
    1
);

tetrisConnecterBouton(
    tetrisBoutonRotation,
    tetrisRotation
);

tetrisConnecterBouton(
    tetrisBoutonDescendre,
    () => tetrisDescendre(true)
);

tetrisConnecterBouton(
    document.getElementById("tetris-charger"),
    tetrisChargerPartie
);

tetrisConnecterBouton(
    tetrisBoutonChute,
    tetrisChuteRapide
);


/* =====================================================
   29. CONNEXION DU BOUTON JOUER
===================================================== */

function tetrisConnecterBoutonJouer() {
    const bouton = document.querySelector(
        '#jeu-tetris [onclick*="demarrerTetris"], ' +
        '#jeu-tetris button[data-action="jouer"]'
    );

    if (!bouton) {
        console.warn(
            "Nini Tetris : bouton Jouer non trouvé. Vérifie le HTML."
        );
        return;
    }

    if (bouton.dataset.tetrisJouerConnecte === "oui") return;
    if (bouton.hasAttribute("onclick")) return;

    bouton.dataset.tetrisJouerConnecte = "oui";

    bouton.addEventListener("click", function(event) {
        event.preventDefault();
        demarrerTetris();
    });
}


/* =====================================================
   30. COMPATIBILITÉ NAVIGATION-JEUX.JS
===================================================== */

if (typeof enregistrerPauseJeu === "function") {
    enregistrerPauseJeu("nini-tetris", {
        pause: tetrisMettreEnPause,
        reprise: tetrisReprendrePartie,
        recommencer: () => tetrisTutoriel ? demarrerTetrisTutoriel() : demarrerTetris(),
        sauvegarder: tetrisSauvegarderPartie,
        commandes:
            "← / → : Déplacer\n" +
            "↑ : Tourner\n" +
            "↓ : Accélérer\n" +
            "ESPACE : Chute rapide\n" +
            "Sur mobile : boutons tactiles."
    });
}

if (typeof enregistrerArretJeu === "function") {
    enregistrerArretJeu(
        "nini-tetris",
        arreterTetris
    );
} else {
    console.warn(
        "Nini Tetris : navigation-jeux.js doit être chargé avant ce fichier."
    );
}


/* =====================================================
   31. INITIALISATION
===================================================== */

function initialiserTetris() {
    tetrisChargerRecord();
    tetrisAfficherNini(...tetrisActiviteHeure());
    tetrisActualiserDecor();

    if (tetrisElementFin) {
        tetrisElementFin.hidden = true;
    }

    if (tetrisCtx) {
        tetrisCreerGrille();
        tetrisDessinerGrille();
    }

    if (tetrisCtxSuivant) {
        tetrisPreparerCanvas(
            tetrisCanvasSuivant,
            tetrisCtxSuivant,
            TETRIS_SUIVANT_LARGEUR,
            TETRIS_SUIVANT_HAUTEUR
        );
        tetrisCtxSuivant.fillStyle = "#171329";

        tetrisCtxSuivant.fillRect(
            0,
            0,
            TETRIS_SUIVANT_LARGEUR,
            TETRIS_SUIVANT_HAUTEUR
        );
    }

    tetrisConnecterBoutonJouer();
    tetrisAfficherMenu(true);

    console.log("Nini Tetris : fichier chargé correctement !");
}


// Fonctions accessibles depuis le HTML.
window.demarrerTetris = demarrerTetris;
window.demarrerTetrisTutoriel = demarrerTetrisTutoriel;
window.arreterTetris = arreterTetris;


// Initialisation même si le script est chargé dans le head.
if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initialiserTetris,
        { once: true }
    );
} else {
    initialiserTetris();
}







if (typeof window.enregistrerRepriseJeu === "function") { window.enregistrerRepriseJeu("nini-tetris", () => tetrisAfficherMenu(!tetrisEnCours && !tetrisEnPause)); }
