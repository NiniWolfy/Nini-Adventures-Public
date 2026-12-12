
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

const TETRIS_CLE_RECORD = "nini-tetris-record";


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
let tetrisAnimation = null;

let dernierDropTetris = 0;
let accumulationTetris = 0;


/* =====================================================
   3. ÉLÉMENTS HTML
===================================================== */

const tetrisElementScore = document.getElementById("tetris-score");
const tetrisElementLignes = document.getElementById("tetris-lignes");
const tetrisElementNiveau = document.getElementById("tetris-niveau");

const tetrisElementFin = document.getElementById("tetris-fin");

const tetrisElementScoreFinal = document.getElementById("tetris-score-final");
const tetrisElementLignesFinales = document.getElementById("tetris-lignes-finales");

const tetrisBoutonGauche = document.getElementById("tetris-gauche");
const tetrisBoutonDroite = document.getElementById("tetris-droite");
const tetrisBoutonRotation = document.getElementById("tetris-rotation");
const tetrisBoutonDescendre = document.getElementById("tetris-descendre");
const tetrisBoutonChute = document.getElementById("tetris-chute");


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

    const type = types[
        Math.floor(Math.random() * types.length)
    ];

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
    forme = null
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
                grilleTetris[positionY][positionX] !== null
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
        tetrisDessiner();
    }
}


/* =====================================================
   10. DESCENTE
===================================================== */

function tetrisDescendre(ajouterPoints = false) {
    if (!tetrisEnCours || !pieceTetris) return;

    if (!tetrisCollision(pieceTetris, 0, 1)) {
        pieceTetris.y++;

        if (ajouterPoints) {
            scoreTetris += 1;
            tetrisActualiserInformations();
        }

        tetrisDessiner();

    } else {
        tetrisBloquerPiece();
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

            tetrisDessiner();
            return;
        }
    }
}


/* =====================================================
   13. BLOQUER UNE PIÈCE
===================================================== */

function tetrisBloquerPiece() {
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

    tetrisSupprimerLignes();

    if (!tetrisEnCours) return;

    tetrisSauvegarderRecord();
    tetrisCreerProchainePiece();
    tetrisDessiner();
}


/* =====================================================
   14. SUPPRESSION DES LIGNES
===================================================== */

function tetrisSupprimerLignes() {
    let lignesSupprimees = 0;

    for (let y = TETRIS_LIGNES - 1; y >= 0; y--) {
        const ligneComplete = grilleTetris[y].every(
            cellule => cellule !== null
        );

        if (ligneComplete) {
            grilleTetris.splice(y, 1);

            grilleTetris.unshift(
                Array(TETRIS_COLONNES).fill(null)
            );

            lignesSupprimees++;
            y++;
        }
    }

    if (lignesSupprimees > 0) {
        const points = [0, 100, 300, 500, 800];

        scoreTetris +=
            points[Math.min(lignesSupprimees, 4)] * niveauTetris;

        lignesTetris += lignesSupprimees;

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
    if (scoreTetris <= recordTetris) return;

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
    ctx.fillStyle = couleur;

    ctx.fillRect(x + 1, y + 1, taille - 2, taille - 2);

    ctx.fillStyle = "rgba(255,255,255,0.24)";
    ctx.fillRect(
        x + 3,
        y + 3,
        Math.max(0, taille - 6),
        Math.max(2, taille * 0.13)
    );

    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(
        x + 3,
        y + 7,
        Math.max(2, taille * 0.12),
        Math.max(0, taille - 11)
    );

    ctx.strokeStyle = "rgba(255,255,255,0.48)";
    ctx.lineWidth = 1;

    ctx.strokeRect(
        x + 1.5,
        y + 1.5,
        taille - 3,
        taille - 3
    );

    ctx.fillStyle = "rgba(11,8,28,0.22)";
    ctx.fillRect(
        x + 2,
        y + taille - 4,
        taille - 4,
        2
    );
}


/* =====================================================
   19. DESSIN DU PLATEAU
===================================================== */

function tetrisDessinerGrille() {
    if (!tetrisCtx) return;

    const fond = tetrisCtx.createLinearGradient(
        0,
        0,
        tetrisCanvas.width,
        tetrisCanvas.height
    );

    fond.addColorStop(0, "#111b3a");
    fond.addColorStop(0.52, "#11112d");
    fond.addColorStop(1, "#211332");

    tetrisCtx.fillStyle = fond;

    tetrisCtx.fillRect(
        0,
        0,
        tetrisCanvas.width,
        tetrisCanvas.height
    );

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
}


/* =====================================================
   20. DESSIN DE LA PIÈCE ACTUELLE
===================================================== */

function tetrisDessinerPiece() {
    if (!pieceTetris || !tetrisCtx) return;

    tetrisCtx.save();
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

    const largeur = tetrisCanvasSuivant.width;
    const hauteur = tetrisCanvasSuivant.height;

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

    const taille = 24;
    const forme = prochainePieceTetris.forme;

    const formeLargeur = forme[0].length * taille;
    const formeHauteur = forme.length * taille;

    const departX = (largeur - formeLargeur) / 2;
    const departY = (hauteur - formeHauteur) / 2;

    for (let y = 0; y < forme.length; y++) {
        for (let x = 0; x < forme[y].length; x++) {

            if (!forme[y][x]) continue;

            tetrisDessinerCase(
                tetrisCtxSuivant,
                departX + x * taille,
                departY + y * taille,
                taille,
                prochainePieceTetris.couleur
            );
        }
    }
}


/* =====================================================
   22. DESSIN GÉNÉRAL
===================================================== */

function tetrisDessiner() {
    if (!tetrisCtx) return;

    tetrisDessinerGrille();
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

        tetrisDescendre(false);
    }

    if (tetrisEnCours) {
        tetrisDessiner();

        tetrisAnimation = requestAnimationFrame(
            tetrisBoucle
        );
    }
}


/* =====================================================
   24. DÉMARRER UNE PARTIE
===================================================== */

function demarrerTetris() {
    console.log("Démarrage de Nini Tetris...");

    if (!tetrisCanvas || !tetrisCtx) {
        console.error("Nini Tetris : canvas introuvable.");
        return;
    }

    if (
        tetrisCanvas.width !== TETRIS_COLONNES * TETRIS_CASE ||
        tetrisCanvas.height !== TETRIS_LIGNES * TETRIS_CASE
    ) {
        console.warn(
            "Le canvas Tetris devrait mesurer 300 x 600 pixels."
        );
    }

    if (tetrisAnimation !== null) {
        cancelAnimationFrame(tetrisAnimation);
        tetrisAnimation = null;
    }

    tetrisEnCours = true;

    scoreTetris = 0;
    lignesTetris = 0;
    niveauTetris = 1;

    vitesseTetris = 700;

    dernierDropTetris = 0;
    accumulationTetris = 0;

    tetrisCreerGrille();

    pieceTetris = null;
    prochainePieceTetris = tetrisCreerPiece();

    tetrisCreerProchainePiece();

    if (tetrisElementFin) {
        tetrisElementFin.hidden = true;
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
    }
}


/* =====================================================
   26. ARRÊT POUR LA NAVIGATION
===================================================== */

function arreterTetris() {
    tetrisEnCours = false;

    if (tetrisAnimation !== null) {
        cancelAnimationFrame(tetrisAnimation);
        tetrisAnimation = null;
    }

    dernierDropTetris = 0;
    accumulationTetris = 0;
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

function tetrisConnecterBouton(bouton, action) {
    if (!bouton) return;

    if (bouton.dataset.tetrisConnecte === "oui") return;

    bouton.dataset.tetrisConnecte = "oui";

    bouton.addEventListener("click", function(event) {
        event.preventDefault();
        action();
    });
}


tetrisConnecterBouton(
    tetrisBoutonGauche,
    () => tetrisDeplacer(-1)
);

tetrisConnecterBouton(
    tetrisBoutonDroite,
    () => tetrisDeplacer(1)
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

    bouton.dataset.tetrisJouerConnecte = "oui";

    bouton.addEventListener("click", function(event) {
        event.preventDefault();
        demarrerTetris();
    });
}


/* =====================================================
   30. COMPATIBILITÉ NAVIGATION-JEUX.JS
===================================================== */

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

    if (tetrisElementFin) {
        tetrisElementFin.hidden = true;
    }

    if (tetrisCtx) {
        tetrisCreerGrille();
        tetrisDessinerGrille();
    }

    if (tetrisCtxSuivant) {
        tetrisCtxSuivant.fillStyle = "#171329";

        tetrisCtxSuivant.fillRect(
            0,
            0,
            tetrisCanvasSuivant.width,
            tetrisCanvasSuivant.height
        );
    }

    tetrisConnecterBoutonJouer();

    console.log("Nini Tetris : fichier chargé correctement !");
}


// Fonctions accessibles depuis le HTML.
window.demarrerTetris = demarrerTetris;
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







if (typeof window.enregistrerRepriseJeu === "function") { window.enregistrerRepriseJeu("nini-tetris", () => {}); }
