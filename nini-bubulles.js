
/* =====================================================
   NINI ADVENTURES - NINI BUBULLES
   100 NIVEAUX + MODE INFINI
   Version compatible navigation-jeux.js

   HUD :
   - HUD intégré directement dans #zone-jeu
   - Libellés au-dessus des valeurs
   - VIES / SCORE / TEMPS / SÉRIE / MULTIPLICATEUR

   Fonctionnalités :
   - 100 niveaux avec progression sauvegardée
   - 3 étoiles selon le temps restant
   - Mode Infini débloqué après le niveau 100
   - Score, vies et vies supplémentaires
   - Combos et multiplicateurs jusqu'à x5
   - Bulles bonus de temps et de vie
   - Bombes mobiles à éviter
   - Animations, particules et retour visuel en cas de raté
   - Sons générés avec Web Audio, dont 3 éclatements de bulle
   - Navigation commune Nini Adventures
===================================================== */

(() => {
    "use strict";

    /* =================================================
       1. CONFIGURATION
    ================================================= */

    const NOMBRE_NIVEAUX = 100;
    const CLE_SAUVEGARDE = "niniBubullesProgression";

    const $ = id => document.getElementById(id);

    let score = 0;
    let tempsRestant = 60;
    let vies = 3;
    let serie = 0;

    let niveauActuel = 1;
    let objectifNiveau = 100;

    let modeInfini = false;
    let niveauInfini = 1;

    let chronometre = null;
    let surveillanceBombes = null;
    let pauseEcoulee = null;
    let intervalleCompte = null;

    let timeoutDemarrage = null;
    let timeoutAnimationBulle = null;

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

    let viesAffichees = null;
    let maximumViesAffiche = null;

    let contexteAudio = null;
    let dernierSonBulle = -1;
    let animationRatage = null;
    let voileRatage = null;

    /* =================================================
       2. ELEMENTS HTML
    ================================================= */

    const accueil = $("accueil");
    const selectionNiveaux = $("selection-niveaux");
    const jeu = $("jeu");

    const grilleNiveaux = $("grille-niveaux");

    const bulle = $("bulle");
    const zoneJeu = $("zone-jeu");

    const boutonDemarrer = $("demarrer");
    const finJeu = $("fin-jeu");

    const compteARebours =
        $("compte-a-rebours") || $("decompte");

    const scoreFinal = $("score-final");

    const niveauActuelElement = $("niveau-actuel");
    const objectifScoreElement = $("objectif-score");

    const niveauxTerminesElement = $("niveaux-termines");
    const progressionGlobaleElement = $("progression-globale");
    const totalEtoilesElement = $("total-etoiles");

    const blocModeInfini = $("bloc-mode-infini");
    const boutonModeInfini = $("bouton-mode-infini");

    const titreFinJeu = $("titre-fin-jeu");
    const messageFinJeu = $("message-fin-jeu");
    const resultatEtoiles = $("resultat-etoiles");
    const messageEtoiles = $("message-etoiles");

    const boutonRejouer = $("bouton-rejouer");
    const boutonNiveauSuivant = $("bouton-niveau-suivant");
    const boutonRetourNiveaux = $("bouton-retour-niveaux");


/* =================================================
   3. HUD INTERNE AU JEU
   - HUD toujours visible au-dessus des bulles
   - Contexte de superposition isolé
   - Statistiques conservées
================================================= */

function initialiserHUDInterne() {
    if (!zoneJeu) return;

    // Prépare la zone de jeu
    if (getComputedStyle(zoneJeu).position === "static") {
        zoneJeu.style.position = "relative";
    }

    // Isole les couches d'affichage du jeu
    zoneJeu.style.isolation = "isolate";

    const statistiques = [
        { id: "vies", label: "VIES" },
        { id: "score", label: "SCORE" },
        { id: "temps", label: "TEMPS" },
        { id: "serie", label: "SÉRIE" },
        { id: "multiplicateur", label: "MULTIPLICATEUR" }
    ];

    // Récupération ou création du HUD
    let hud = $("hud-bubulles");

    if (!hud) {
        hud = document.createElement("div");
        hud.id = "hud-bubulles";
    }

    // Apparence et position du HUD
    Object.assign(hud.style, {
        position: "absolute",
        top: "10px",
        left: "10px",
        right: "10px",
        zIndex: "1000",
        display: "flex",
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-around",
        alignItems: "flex-start",
        gap: "8px",
        padding: "8px",
        boxSizing: "border-box",
        borderRadius: "14px",
        background: "rgba(15, 15, 35, 0.78)",
        backdropFilter: "blur(6px)",
        pointerEvents: "none"
    });

    // Place le HUD directement dans la zone de jeu
    zoneJeu.prepend(hud);

    // Construction des statistiques
    statistiques.forEach(stat => {
        let valeur = $(stat.id);

        if (!valeur) {
            valeur = document.createElement("div");
            valeur.id = stat.id;
        }

        // Récupération ou création du conteneur
        let wrapper = valeur.closest(".statistique-hud-nini");

        if (!wrapper) {
            wrapper = document.createElement("div");
            wrapper.className = "statistique-hud-nini";
        }

        wrapper.appendChild(valeur);

        // Récupération ou création du libellé
        let label = wrapper.querySelector(".libelle-hud-nini");

        if (!label) {
            label = document.createElement("span");
            label.className = "libelle-hud-nini";
            wrapper.prepend(label);
        }

        label.textContent = stat.label;

        // Style du conteneur statistique
        Object.assign(wrapper.style, {
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "3px",
            minWidth: "48px",
            color: "#ffffff",
            textAlign: "center",
            position: "relative",
            zIndex: "1001"
        });

        // Style du libellé
        Object.assign(label.style, {
            display: "block",
            fontSize: "clamp(9px, 1.5vw, 11px)",
            fontWeight: "900",
            letterSpacing: "0.08em",
            lineHeight: "1.2",
            opacity: "0.85",
            whiteSpace: "nowrap",
            textShadow: "0 1px 3px #000000"
        });

        // Style de la valeur
        Object.assign(valeur.style, {
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            minHeight: "22px",
            fontWeight: "900",
            textShadow: "0 1px 4px #000000"
        });

        hud.appendChild(wrapper);
    });

    // Masque les anciennes statistiques éventuellement présentes
    statistiques.forEach(stat => {
        const element = $(stat.id);

        if (!element) return;

        let parent = element.parentElement;

        while (parent && parent !== zoneJeu && parent !== hud) {
            if (
                parent.classList.contains("statistique") ||
                parent.classList.contains("statistique-jeu") ||
                parent.classList.contains("hud-statistique")
            ) {
                parent.style.display = "none";
                break;
            }

            parent = parent.parentElement;
        }
    });

    // Sécurisation finale de la superposition
    hud.style.position = "absolute";
    hud.style.zIndex = "1000";

    // Le HUD reste au premier plan dans la zone de jeu
    hud.style.transform = "translateZ(0)";
}


    /* =================================================
       4. VERIFICATION DES ELEMENTS
    ================================================= */

    const elementsEssentiels = {
        selectionNiveaux,
        jeu,
        grilleNiveaux,
        bulle,
        zoneJeu,
        boutonDemarrer,
        finJeu,
        compteARebours
    };

    Object.entries(elementsEssentiels).forEach(([nom, element]) => {
        if (!element) {
            console.error(
                "Nini Bubulles : élément HTML manquant : " + nom
            );
        }
    });

    /* =================================================
       5. PROGRESSION ET SAUVEGARDE
    ================================================= */

    let progression = {
        dernierNiveauDebloque: 1,
        niveauxTermines: [],
        etoiles: {},
        modeInfiniDebloque: false
    };

    function chargerProgression() {
        try {
            const sauvegarde = localStorage.getItem(CLE_SAUVEGARDE);

            if (!sauvegarde) {
                progression = {
                    dernierNiveauDebloque: 1,
                    niveauxTermines: [],
                    etoiles: {},
                    modeInfiniDebloque: false
                };
                return;
            }

            const donnees = JSON.parse(sauvegarde);

            if (!donnees || typeof donnees !== "object") {
                throw new Error("Sauvegarde invalide.");
            }

            progression = {
                dernierNiveauDebloque: 1,
                niveauxTermines: [],
                etoiles: {},
                modeInfiniDebloque: false,
                ...donnees
            };

            progression.dernierNiveauDebloque = Math.max(
                1,
                Math.min(
                    NOMBRE_NIVEAUX,
                    Number(progression.dernierNiveauDebloque) || 1
                )
            );

            progression.niveauxTermines = Array.isArray(
                progression.niveauxTermines
            )
                ? [...new Set(
                    progression.niveauxTermines
                        .map(Number)
                        .filter(n =>
                            Number.isInteger(n) &&
                            n >= 1 &&
                            n <= NOMBRE_NIVEAUX
                        )
                )]
                : [];

            if (
                !progression.etoiles ||
                typeof progression.etoiles !== "object"
            ) {
                progression.etoiles = {};
            }

            progression.modeInfiniDebloque =
                Boolean(progression.modeInfiniDebloque);

        } catch (erreur) {
            console.error(
                "Nini Bubulles : erreur de chargement :",
                erreur
            );

            progression = {
                dernierNiveauDebloque: 1,
                niveauxTermines: [],
                etoiles: {},
                modeInfiniDebloque: false
            };
        }
    }

    function sauvegarderProgression() {
        try {
            localStorage.setItem(
                CLE_SAUVEGARDE,
                JSON.stringify(progression)
            );

            return true;
        } catch (erreur) {
            console.error(
                "Nini Bubulles : erreur de sauvegarde :",
                erreur
            );

            return false;
        }
    }

    /* =================================================
       6. OBJECTIFS ET ETOILES
    ================================================= */

    function obtenirObjectifNiveau(niveau) {
        return 100 + (niveau - 1) * 50;
    }

    function calculerEtoiles(temps, niveau) {
        const bonusNiveau = niveau - 1;

        if (temps >= 20 + bonusNiveau) return 3;
        if (temps >= 15 + bonusNiveau) return 2;
        if (temps >= 10 + bonusNiveau) return 1;

        return 0;
    }

    /* =================================================
       7. NETTOYAGE DES MINUTERIES
    ================================================= */

    function nettoyerChronometres() {
        clearInterval(chronometre);
        clearInterval(surveillanceBombes);
        clearInterval(intervalleCompte);

        clearTimeout(timeoutDemarrage);
        clearTimeout(timeoutAnimationBulle);

        chronometre = null;
        surveillanceBombes = null;
        intervalleCompte = null;

        timeoutDemarrage = null;
        timeoutAnimationBulle = null;

        pauseEcoulee = null;

        if (typeof window.desactiverPauseJeu === "function") {
            window.desactiverPauseJeu("eclate-bulles");
        }
    }

    function demarrerMinuteries() {
        chronometre = setInterval(() => {
            if (!partieEnCours) return;

            tempsRestant--;

            actualiserInformations();

            if (tempsRestant <= 0) {
                terminerJeu();
            }
        }, 1000);

        surveillanceBombes = setInterval(() => {
            surveillerApparitionBombes();
        }, 100);
    }

    function mettreBubullesEnPause() {
        if (!partieEnCours || pauseEcoulee !== null) return;

        // Termine l'éclatement en cours pour ne pas figer une bulle à moitié éclatée.
        if (timeoutAnimationBulle !== null) {
            clearTimeout(timeoutAnimationBulle);
            timeoutAnimationBulle = null;
            bulle.classList.remove("bulle-eclate");
            deplacerBulle();
            animationEnCours = false;
            actualiserInformations();
        }

        clearInterval(chronometre);
        clearInterval(surveillanceBombes);
        chronometre = null;
        surveillanceBombes = null;

        pauseEcoulee = Date.now() - dernierSpawnBombe;

        bombesActives.forEach(bombe => {
            if (bombe.animationDeplacement) bombe.animationDeplacement.pause();
        });
    }

    function reprendreBubulles() {
        if (pauseEcoulee === null) return;

        dernierSpawnBombe = Date.now() - pauseEcoulee;
        pauseEcoulee = null;

        bombesActives.forEach(bombe => {
            if (bombe.animationDeplacement) bombe.animationDeplacement.play();
        });

        demarrerMinuteries();
    }

    function recommencerBubulles() {
        nettoyerPartie();
        demarrerJeu();
    }

    function nettoyerPartie() {
        nettoyerChronometres();

        partieEnCours = false;
        compteAReboursEnCours = false;
        animationEnCours = false;

        supprimerToutesLesBombes();
        supprimerTousLesConfettis();

        if (bulle) {
            bulle.hidden = true;
            bulle.classList.remove("bulle-eclate");
        }

        if (compteARebours) {
            compteARebours.hidden = true;
            compteARebours.classList.remove("go");
        }
    }

    /* =================================================
       8. NAVIGATION COMMUNE
    ================================================= */

      function repriseBubulles() {
          nettoyerPartie();

          chargerProgression();
          initialiserStructureBulle();
          actualiserDessinNiniBulle();
          afficherNiveaux();

        if (selectionNiveaux) {
            selectionNiveaux.hidden = false;
        }

        if (jeu) {
            jeu.hidden = true;
        }

        if (finJeu) {
            finJeu.hidden = true;
        }

        if (boutonDemarrer) {
            boutonDemarrer.hidden = false;
        }
    }

    function arreterBubulles() {
        nettoyerPartie();
    }

    function retourSelectionNiveaux() {
        nettoyerPartie();

        if (finJeu) {
            finJeu.hidden = true;
        }

        if (boutonDemarrer) {
            boutonDemarrer.hidden = false;
        }

        if (jeu) {
            jeu.hidden = true;
        }

        if (selectionNiveaux) {
            selectionNiveaux.hidden = false;
        }

        afficherNiveaux();
    }

    /* =================================================
       9. AFFICHAGE DES 100 NIVEAUX
    ================================================= */

    function afficherNiveaux() {
        if (!grilleNiveaux) return;

        grilleNiveaux.innerHTML = "";

        const nombreTermines =
            progression.niveauxTermines.length;

        const nombreEtoiles =
            Object.values(progression.etoiles).reduce(
                (total, valeur) => {
                    return total + Math.max(
                        0,
                        Math.min(3, Number(valeur) || 0)
                    );
                },
                0
            );

        if (niveauxTerminesElement) {
            niveauxTerminesElement.textContent = nombreTermines;
        }

        if (totalEtoilesElement) {
            totalEtoilesElement.textContent = nombreEtoiles;
        }

        if (progressionGlobaleElement) {
            progressionGlobaleElement.style.width =
                (nombreTermines / NOMBRE_NIVEAUX * 100) + "%";
        }

        for (let niveau = 1; niveau <= NOMBRE_NIVEAUX; niveau++) {
            const debloque =
                niveau <= progression.dernierNiveauDebloque;

            const termine =
                progression.niveauxTermines.includes(niveau);

            const etoiles = Math.max(
                0,
                Math.min(3, Number(progression.etoiles[niveau]) || 0)
            );

            const carte = document.createElement("button");

            carte.type = "button";
            carte.className = "carte-niveau";

            carte.classList.toggle(
                "niveau-verrouille",
                !debloque
            );

            carte.classList.toggle(
                "niveau-termine",
                termine
            );

            carte.disabled = !debloque;

            const numero = document.createElement("span");
            numero.className = "numero-niveau";
            numero.textContent = niveau;

            const etoilesElement = document.createElement("span");
            etoilesElement.className = "etoiles-niveau";

            etoilesElement.textContent =
                "★".repeat(etoiles) +
                "☆".repeat(3 - etoiles);

            const objectif = document.createElement("span");
            objectif.className = "objectif-niveau";

            objectif.textContent =
                obtenirObjectifNiveau(niveau) + " pts";

            carte.append(numero, etoilesElement, objectif);

            if (!debloque) {
                const verrou = document.createElement("span");

                verrou.className = "icone-verrou";
                verrou.textContent = "🔒";

                carte.appendChild(verrou);
            }

            if (debloque) {
                carte.addEventListener("click", () => {
                    lancerNiveau(niveau);
                });
            }

            grilleNiveaux.appendChild(carte);
        }

        if (blocModeInfini) {
            blocModeInfini.hidden =
                !progression.modeInfiniDebloque;
        }
    }

    /* =================================================
       10. LANCEMENT DES NIVEAUX
    ================================================= */

    function lancerNiveau(niveau) {
        niveau = Number(niveau);

        if (!Number.isInteger(niveau)) return;
        if (niveau < 1 || niveau > NOMBRE_NIVEAUX) return;
        if (niveau > progression.dernierNiveauDebloque) return;

        nettoyerPartie();

        niveauActuel = niveau;
        objectifNiveau = obtenirObjectifNiveau(niveau);

        modeInfini = false;
        niveauInfini = 1;

        if (selectionNiveaux) {
            selectionNiveaux.hidden = true;
        }

        if (jeu) {
            jeu.hidden = false;
        }

        actualiserAffichageNiveau();
        demarrerJeu();
    }

    function actualiserAffichageNiveau() {
        if (niveauActuelElement) {
            niveauActuelElement.textContent = modeInfini
                ? "Mode Infini - Niveau " + niveauInfini
                : "Niveau " + niveauActuel;
        }

        if (objectifScoreElement) {
            objectifScoreElement.textContent = objectifNiveau;
        }
    }

    /* =================================================
       11. SYSTEME DE VIES
    ================================================= */

    function obtenirMaximumVies() {
        return Math.min(10, 3 + Math.floor(score / 100));
    }

    function actualiserAffichageVies() {
        const conteneur = $("vies");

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

            if (
                anciennesVies !== null &&
                vies < anciennesVies &&
                i >= vies &&
                i < anciennesVies
            ) {
                coeur.classList.remove(
                    "coeur-plein",
                    "coeur-vide"
                );

                coeur.classList.add("coeur-perdu");

                setTimeout(() => {
                    coeur.textContent = "♡";
                    coeur.classList.remove("coeur-perdu");
                    coeur.classList.add("coeur-vide");
                }, 550);
            }

            if (
                anciennesVies !== null &&
                vies > anciennesVies &&
                i >= anciennesVies &&
                i < vies
            ) {
                coeur.classList.remove("coeur-vide");
                coeur.classList.add("coeur-gagne");

                setTimeout(() => {
                    coeur.classList.remove("coeur-gagne");
                    coeur.classList.add("coeur-plein");
                }, 650);
            }

            if (
                ancienMaximum !== null &&
                maximum > ancienMaximum &&
                i >= ancienMaximum &&
                i < maximum &&
                i < vies
            ) {
                coeur.classList.remove("coeur-plein");
                coeur.classList.add("coeur-gagne");

                setTimeout(() => {
                    coeur.classList.remove("coeur-gagne");
                    coeur.classList.add("coeur-plein");
                }, 650);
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

    /* =================================================
       12. MULTIPLICATEUR ET SERIE
    ================================================= */

    function obtenirMultiplicateur() {
        return Math.min(5, Math.floor(serie / 50) + 1);
    }

    function actualiserMultiplicateur() {
        const element = $("multiplicateur");

        if (!element) return;

        const multiplicateur = obtenirMultiplicateur();

        element.textContent = "x" + multiplicateur;

        element.className =
            "multiplicateur-x" + multiplicateur;
    }

    function obtenirAffichageSerie() {
        if (serie >= 250) return "250/250";

        const prochainPalier =
            (Math.floor(serie / 50) + 1) * 50;

        return serie + "/" + prochainPalier;
    }

    /* =================================================
       13. TAILLE DES BULLES
    ================================================= */

    function actualiserTailleBulle() {
        if (!bulle) return;

        const tailles = {
            1: 60,
            2: 50,
            3: 40,
            4: 32,
            5: 25
        };

        const niveau = obtenirMultiplicateur();

        const estMobile = window.matchMedia &&
            window.matchMedia("(max-width: 600px)").matches;

        let taille = tailles[niveau];

        if (estMobile) {
            taille = Math.max(34, taille);
        }

        bulle.style.width = taille + "px";
        bulle.style.height = taille + "px";
        bulle.style.minWidth = taille + "px";
        bulle.style.minHeight = taille + "px";

        bulle.style.fontSize =
            taille <= 36 ? "10px" : "13px";
    }

    /* =================================================
       14. BONUS DE TEMPS
    ================================================= */

    function obtenirBonusTemps() {
        if (score >= 1000) return 3;
        if (score >= 500) return 5;

        return 10;
    }

    /* =================================================
       15. ACTUALISATION DES INFORMATIONS
    ================================================= */

    function actualiserInformations() {
        const scoreElement = $("score");
        const tempsElement = $("temps");
        const serieElement = $("serie");

        if (scoreElement) {
            scoreElement.textContent = score;
        }

        if (tempsElement) {
            tempsElement.textContent = tempsRestant;
        }

        if (serieElement) {
            serieElement.textContent = obtenirAffichageSerie();
        }

        actualiserAffichageVies();
        actualiserMultiplicateur();
        actualiserTailleBulle();
    }

    /* =================================================
       16. AJOUT DES POINTS
    ================================================= */

    function ajouterPoints(points) {
        const ancienMaximum = obtenirMaximumVies();

        score += points;

        const nouveauMaximum = obtenirMaximumVies();
        const coeursGagnes = nouveauMaximum - ancienMaximum;

        if (coeursGagnes > 0) {
            vies = Math.min(
                nouveauMaximum,
                vies + coeursGagnes
            );

            jouerSonCoeurPalier();
        }
    }


/* =========================================================
   17. APPARENCE ET STRUCTURE DE LA BULLE
   NINI INTEGREE DANS LA BULLE
========================================================= */

let niniBulleCanvas = null;
let niniBulleContexte = null;
let niniBulleSurface = null;
let niniBulleTexte = null;

function initialiserStructureBulle(dessiner = true) {
    if (!bulle) return;

    // Préparation de la bulle
    bulle.style.position = "absolute";
    bulle.style.overflow = "hidden";
    bulle.style.borderRadius = "50%";
    bulle.style.isolation = "isolate";
    bulle.style.padding = "0";
    bulle.style.background = "transparent";

    // Canvas du personnage
    if (!niniBulleCanvas) {
        niniBulleCanvas = document.createElement("canvas");
        niniBulleCanvas.id = "nini-bulle-personnage";

        Object.assign(niniBulleCanvas.style, {
            position: "absolute",
            inset: "0",
            width: "100%",
            height: "100%",
            zIndex: "0",
            pointerEvents: "none",
            borderRadius: "50%",
            animation: "niniBulleFlottement 2.8s ease-in-out infinite"
        });

        niniBulleContexte = niniBulleCanvas.getContext("2d");
        bulle.appendChild(niniBulleCanvas);
    }

    // Surface de verre translucide
    if (!niniBulleSurface) {
        niniBulleSurface = document.createElement("div");
        niniBulleSurface.id = "nini-bulle-verre";

        Object.assign(niniBulleSurface.style, {
            position: "absolute",
            inset: "0",
            zIndex: "1",
            borderRadius: "50%",
            pointerEvents: "none",
            boxSizing: "border-box",
            border: "1.5px solid rgba(238,252,255,0.82)",
            background: "radial-gradient(circle at 30% 22%, rgba(255,255,255,0.36), rgba(101,217,255,0.08) 36%, rgba(169,115,255,0.13) 72%, rgba(255,131,210,0.2))",
            boxShadow: "inset 2px 3px 10px rgba(255,255,255,0.42), inset -4px -6px 14px rgba(67,188,255,0.2), 0 0 18px rgba(101,217,255,0.28)"
        });

        bulle.appendChild(niniBulleSurface);
    }

    // Texte des bonus
    if (!niniBulleTexte) {
        niniBulleTexte = document.createElement("span");
        niniBulleTexte.id = "nini-bulle-texte";

        Object.assign(niniBulleTexte.style, {
            position: "absolute",
            inset: "0",
            zIndex: "2",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            fontWeight: "900",
            fontSize: "clamp(10px, 2.5vw, 16px)",
            color: "#ffffff",
            textShadow: "0 1px 4px rgba(0,0,0,0.8)",
            pointerEvents: "none",
            padding: "3px",
            boxSizing: "border-box"
        });

        bulle.appendChild(niniBulleTexte);
    }

    if (!document.getElementById("nini-bulle-animation-style")) {
        const style = document.createElement("style");
        style.id = "nini-bulle-animation-style";
        style.textContent = `
            @keyframes niniBulleFlottement {
                0%, 100% {
                    transform: translateY(0px);
                }
                50% {
                    transform: translateY(-2px);
                }
            }
        `;
        document.head.appendChild(style);
    }

    if (dessiner) actualiserDessinNiniBulle();
}

/* =========================================================
   17 BIS. DESSIN DE NINI DANS LA BULLE
   CENTRAGE AUTOMATIQUE DU PERSONNAGE
========================================================= */

let niniBulleAnimationFrame = null;

function dessinerNiniBulle() {
    if (!niniBulleCanvas || !niniBulleContexte || !bulle) return;

    const taille = Math.max(1, bulle.clientWidth);
    if (taille <= 1) return;

    const rect = bulle.getBoundingClientRect();
    const facteurAffichage = rect.width ? rect.width / taille : 1;
    const ratio = (window.devicePixelRatio || 1) * facteurAffichage;
    const dimension = Math.round(taille * ratio);

    if (
        niniBulleCanvas.width !== dimension ||
        niniBulleCanvas.height !== dimension
    ) {
        niniBulleCanvas.width = dimension;
        niniBulleCanvas.height = dimension;
    }

    niniBulleCanvas.style.width = taille + "px";
    niniBulleCanvas.style.height = taille + "px";

    const ctx = niniBulleContexte;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, taille, taille);

    const temps = performance.now();
    const mouvement = Math.sin(temps / 450) * 1.2;
    const balancement = Math.sin(temps / 650) * 0.8;

    /*
       Les coordonnées du dessin original vont environ :
       X : -17 à 58
       Y : -99 à 73

       On calcule le centre réel de ces limites.
    */

    const limites = {
        gauche: -17,
        droite: 58,
        haut: -99,
        bas: 73
    };

    const largeurPersonnage = limites.droite - limites.gauche;
    const hauteurPersonnage = limites.bas - limites.haut;

    const marge = taille * 0.12;

    const echelle = Math.min(
        (taille - marge * 2) / largeurPersonnage,
        (taille - marge * 2) / hauteurPersonnage
    );

    const centreX = (limites.gauche + limites.droite) / 2;
    const centreY = (limites.haut + limites.bas) / 2;

    const destinationX = taille / 2 + balancement;
    const destinationY = taille / 2;

    ctx.save();

    /* Découpage circulaire */
    ctx.beginPath();
    ctx.arc(
        taille / 2,
        taille / 2,
        taille / 2 - 1,
        0,
        Math.PI * 2
    );
    ctx.clip();

    /*
       Transformation unique :
       le centre du dessin est exactement au centre de la bulle.
    */

    ctx.translate(destinationX, destinationY);
    ctx.scale(echelle, echelle);
    ctx.translate(-centreX, -centreY);

    /* =====================================================
       QUEUE
    ===================================================== */

    ctx.save();
    ctx.translate(47, 5 + mouvement);

    const queue = ctx.createLinearGradient(0, 0, 35, 25);
    queue.addColorStop(0, "#d5c5ff");
    queue.addColorStop(0.55, "#a58bdf");
    queue.addColorStop(1, "#7656bd");

    ctx.fillStyle = queue;

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(22, -9, 38, 4, 27, 21);
    ctx.bezierCurveTo(18, 31, 5, 23, 8, 13);
    ctx.bezierCurveTo(13, 9, 17, 17, 21, 12);
    ctx.bezierCurveTo(25, 4, 12, 1, 0, 0);
    ctx.fill();

    ctx.fillStyle = "#eee4ff";
    ctx.beginPath();
    ctx.ellipse(27, 7, 7, 5, -0.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    /* =====================================================
       JAMBES
    ===================================================== */

    ctx.fillStyle = "#f4d6e8";

    ctx.beginPath();
    ctx.moveTo(5, 40);
    ctx.quadraticCurveTo(2, 55 + mouvement, -1, 65);
    ctx.quadraticCurveTo(7, 70, 14, 65);
    ctx.lineTo(17, 43);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(30, 42);
    ctx.quadraticCurveTo(33, 55 - mouvement, 37, 65);
    ctx.quadraticCurveTo(44, 69, 49, 63);
    ctx.lineTo(43, 40);
    ctx.fill();

    /* =====================================================
       CHAUSSURES
    ===================================================== */

    const chaussures = ctx.createLinearGradient(0, 60, 0, 73);
    chaussures.addColorStop(0, "#a987ed");
    chaussures.addColorStop(1, "#6845b3");

    ctx.fillStyle = chaussures;

    ctx.beginPath();
    ctx.ellipse(5, 67, 11, 5, -0.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(42, 66, 11, 5, 0.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e9dcff";
    ctx.beginPath();
    ctx.ellipse(5, 65, 5, 1.5, 0, 0, Math.PI * 2);
    ctx.ellipse(42, 64, 5, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();

    /* =====================================================
       CORPS ET KIMONO
    ===================================================== */

    ctx.fillStyle = "#f5d6e9";

    ctx.beginPath();
    ctx.moveTo(3, -5);
    ctx.lineTo(40, -5);
    ctx.quadraticCurveTo(48, 15, 43, 43);
    ctx.lineTo(-2, 43);
    ctx.quadraticCurveTo(-7, 15, 3, -5);
    ctx.fill();

    const tenue = ctx.createLinearGradient(-8, -5, 51, 45);
    tenue.addColorStop(0, "#f5a1d5");
    tenue.addColorStop(0.3, "#c18cff");
    tenue.addColorStop(0.7, "#9472ed");
    tenue.addColorStop(1, "#6255c5");

    ctx.fillStyle = tenue;

    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(43, -4);
    ctx.lineTo(51, 42);
    ctx.lineTo(-8, 42);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 1.2;

    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(-8, 42);
    ctx.moveTo(43, -4);
    ctx.lineTo(51, 42);
    ctx.stroke();

    /* Col */
    ctx.fillStyle = "#fff1fb";

    ctx.beginPath();
    ctx.moveTo(11, -3);
    ctx.lineTo(21, 13);
    ctx.lineTo(31, -3);
    ctx.lineTo(26, -8);
    ctx.lineTo(16, -8);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#d9c5ff";
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.moveTo(11, -3);
    ctx.lineTo(21, 13);
    ctx.lineTo(31, -3);
    ctx.stroke();

    /* Ceinture */
    ctx.fillStyle = "#8b69d4";
    ctx.fillRect(-3, 25, 49, 6);

    ctx.fillStyle = "#ffe28a";
    ctx.beginPath();
    ctx.arc(21, 28, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#fff4c9";
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.arc(21, 28, 2, 0, Math.PI * 2);
    ctx.stroke();

    /* Nœud */
    ctx.fillStyle = "#ffb66f";

    ctx.beginPath();
    ctx.moveTo(21, 28);
    ctx.quadraticCurveTo(13, 21, 12, 27);
    ctx.quadraticCurveTo(14, 32, 21, 28);
    ctx.quadraticCurveTo(28, 21, 30, 27);
    ctx.quadraticCurveTo(27, 33, 21, 28);
    ctx.fill();

    /* =====================================================
       BRAS ET MANCHES
    ===================================================== */

    ctx.fillStyle = "#f5d6e9";

    ctx.beginPath();
    ctx.moveTo(1, 0);
    ctx.quadraticCurveTo(-14, 9, -15, 22);
    ctx.quadraticCurveTo(-12, 30, -4, 25);
    ctx.lineTo(9, 9);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(41, 0);
    ctx.quadraticCurveTo(56, 9, 56, 22);
    ctx.quadraticCurveTo(53, 30, 45, 25);
    ctx.lineTo(34, 9);
    ctx.fill();

    const manches = ctx.createLinearGradient(0, 0, 0, 30);
    manches.addColorStop(0, "#d9baff");
    manches.addColorStop(1, "#9274e0");

    ctx.fillStyle = manches;

    ctx.beginPath();
    ctx.moveTo(-2, 2);
    ctx.quadraticCurveTo(-14, 7, -17, 21);
    ctx.quadraticCurveTo(-8, 28, 0, 21);
    ctx.lineTo(9, 7);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(43, 2);
    ctx.quadraticCurveTo(55, 7, 58, 21);
    ctx.quadraticCurveTo(49, 28, 41, 21);
    ctx.lineTo(33, 7);
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.moveTo(-12, 19);
    ctx.quadraticCurveTo(-6, 24, 0, 18);
    ctx.moveTo(53, 19);
    ctx.quadraticCurveTo(47, 24, 41, 18);
    ctx.stroke();

    /* =====================================================
       TÊTE
    ===================================================== */

    ctx.fillStyle = "#f8dce9";

    ctx.beginPath();
    ctx.ellipse(21, -48 + mouvement, 25, 29, 0, 0, Math.PI * 2);
    ctx.fill();

    /* =====================================================
       OREILLES
    ===================================================== */

    const oreilles = ctx.createLinearGradient(0, -100, 0, -65);
    oreilles.addColorStop(0, "#d0baff");
    oreilles.addColorStop(1, "#8c70ce");

    ctx.fillStyle = oreilles;

    ctx.beginPath();
    ctx.moveTo(1, -67 + mouvement);
    ctx.lineTo(-8, -99 + mouvement);
    ctx.quadraticCurveTo(13, -91 + mouvement, 17, -70 + mouvement);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(36, -69 + mouvement);
    ctx.lineTo(49, -98 + mouvement);
    ctx.quadraticCurveTo(27, -91 + mouvement, 25, -69 + mouvement);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#ffb9d8";

    ctx.beginPath();
    ctx.moveTo(4, -72 + mouvement);
    ctx.lineTo(-2, -91 + mouvement);
    ctx.lineTo(12, -76 + mouvement);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(34, -73 + mouvement);
    ctx.lineTo(44, -91 + mouvement);
    ctx.lineTo(27, -77 + mouvement);
    ctx.closePath();
    ctx.fill();

    /* =====================================================
       CHEVEUX
    ===================================================== */

    const cheveux = ctx.createLinearGradient(-8, -90, 48, -30);
    cheveux.addColorStop(0, "#263e79");
    cheveux.addColorStop(0.22, "#426bd1");
    cheveux.addColorStop(0.48, "#8874ed");
    cheveux.addColorStop(0.72, "#e58bdc");
    cheveux.addColorStop(1, "#ffbd91");

    ctx.fillStyle = cheveux;

    ctx.beginPath();
    ctx.moveTo(-4, -53 + mouvement);
    ctx.quadraticCurveTo(-12, -94 + mouvement, 21, -91 + mouvement);
    ctx.quadraticCurveTo(53, -92 + mouvement, 47, -49 + mouvement);
    ctx.quadraticCurveTo(43, -30 + mouvement, 39, -22 + mouvement);
    ctx.lineTo(32, -40 + mouvement);
    ctx.lineTo(25, -30 + mouvement);
    ctx.lineTo(19, -46 + mouvement);
    ctx.lineTo(8, -31 + mouvement);
    ctx.lineTo(3, -49 + mouvement);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(1, -78 + mouvement);
    ctx.quadraticCurveTo(12, -91 + mouvement, 25, -84 + mouvement);
    ctx.moveTo(29, -85 + mouvement);
    ctx.quadraticCurveTo(43, -80 + mouvement, 43, -62 + mouvement);
    ctx.stroke();

    /* =====================================================
       VISAGE ET FRANGE
    ===================================================== */

    ctx.fillStyle = "#f8dce9";

    ctx.beginPath();
    ctx.ellipse(21, -49 + mouvement, 19, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = cheveux;

    ctx.beginPath();
    ctx.moveTo(2, -62 + mouvement);
    ctx.quadraticCurveTo(10, -83 + mouvement, 25, -72 + mouvement);
    ctx.quadraticCurveTo(39, -84 + mouvement, 43, -59 + mouvement);
    ctx.quadraticCurveTo(30, -65 + mouvement, 25, -52 + mouvement);
    ctx.quadraticCurveTo(18, -65 + mouvement, 2, -62 + mouvement);
    ctx.fill();

    /* =====================================================
       YEUX
    ===================================================== */

    ctx.fillStyle = "#ffffff";

    ctx.beginPath();
    ctx.ellipse(12, -48 + mouvement, 5, 7, 0, 0, Math.PI * 2);
    ctx.ellipse(30, -48 + mouvement, 5, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    const iris = ctx.createLinearGradient(0, -54, 0, -42);
    iris.addColorStop(0, "#b28aff");
    iris.addColorStop(1, "#6540bd");

    ctx.fillStyle = iris;

    ctx.beginPath();
    ctx.ellipse(13, -47 + mouvement, 2.8, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(29, -47 + mouvement, 2.8, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#29203f";

    ctx.beginPath();
    ctx.arc(13, -47 + mouvement, 1.3, 0, Math.PI * 2);
    ctx.arc(29, -47 + mouvement, 1.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";

    ctx.beginPath();
    ctx.arc(14, -49 + mouvement, 1.2, 0, Math.PI * 2);
    ctx.arc(30, -49 + mouvement, 1.2, 0, Math.PI * 2);
    ctx.fill();

    /* Cils */
    ctx.strokeStyle = "#49345f";
    ctx.lineWidth = 1.2;

    ctx.beginPath();
    ctx.moveTo(7, -53 + mouvement);
    ctx.lineTo(5, -56 + mouvement);
    ctx.moveTo(17, -54 + mouvement);
    ctx.lineTo(19, -56 + mouvement);
    ctx.moveTo(25, -54 + mouvement);
    ctx.lineTo(23, -56 + mouvement);
    ctx.moveTo(35, -53 + mouvement);
    ctx.lineTo(37, -56 + mouvement);
    ctx.stroke();

    /* Sourcils */
    ctx.strokeStyle = "#7955a8";
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.moveTo(7, -57 + mouvement);
    ctx.quadraticCurveTo(12, -60 + mouvement, 17, -57 + mouvement);
    ctx.moveTo(25, -57 + mouvement);
    ctx.quadraticCurveTo(30, -60 + mouvement, 35, -57 + mouvement);
    ctx.stroke();

    /* Nez */
    ctx.fillStyle = "#c47da7";

    ctx.beginPath();
    ctx.arc(21, -39 + mouvement, 1.5, 0, Math.PI * 2);
    ctx.fill();

    /* Sourire */
    ctx.strokeStyle = "#a65d8a";
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.moveTo(21, -37 + mouvement);
    ctx.quadraticCurveTo(18, -33 + mouvement, 15, -36 + mouvement);
    ctx.moveTo(21, -37 + mouvement);
    ctx.quadraticCurveTo(24, -33 + mouvement, 27, -36 + mouvement);
    ctx.stroke();

    /* Joues */
    ctx.fillStyle = "rgba(255,130,180,0.35)";

    ctx.beginPath();
    ctx.ellipse(5, -39 + mouvement, 5, 2.5, 0, 0, Math.PI * 2);
    ctx.ellipse(37, -39 + mouvement, 5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    /* =====================================================
       FLEUR
    ===================================================== */

    ctx.fillStyle = "#fff0a6";

    for (let i = 0; i < 5; i++) {
        const angle = (Math.PI * 2 * i) / 5;

        ctx.beginPath();
        ctx.ellipse(
            39 + Math.cos(angle) * 4,
            -68 + mouvement + Math.sin(angle) * 4,
            3,
            2,
            angle,
            0,
            Math.PI * 2
        );
        ctx.fill();
    }

    ctx.fillStyle = "#ff91cb";

    ctx.beginPath();
    ctx.arc(39, -68 + mouvement, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

/* =========================================================
   ACTUALISATION DU PERSONNAGE
========================================================= */

function actualiserDessinNiniBulle() {
    if (!bulle) return;

    if (!niniBulleCanvas || !niniBulleContexte) {
        initialiserStructureBulle();
        return;
    }

    dessinerNiniBulle();
}

/* =========================================================
   ANIMATION DU PERSONNAGE
========================================================= */

function animerNiniBulle() {
    if (!niniBulleCanvas || !bulle || !bulle.isConnected) {
        niniBulleAnimationFrame = null;
        return;
    }

    dessinerNiniBulle();

    niniBulleAnimationFrame = requestAnimationFrame(animerNiniBulle);
}

/* =========================================================
   TEXTE DES BONUS
========================================================= */

function afficherTexteBulle(texte) {
    if (niniBulleTexte) {
        niniBulleTexte.textContent = texte || "";
    }
}

function definirTexteBulle(texte) {
    afficherTexteBulle(texte);
}

/* =========================================================
   APPARENCE ET COULEURS DE LA BULLE
========================================================= */

function appliquerApparenceBulle(couleur) {
    const couleurs = {
        "#ff65cb": "255,101,203",
        "#55d6ff": "85,214,255",
        "#ffe066": "255,224,102",
        "#7dff91": "125,255,145",
        "#b46aff": "180,106,255"
    };

    const rgb = couleurs[couleur] || "180,106,255";

    if (niniBulleSurface) {
        niniBulleSurface.style.background = `
            radial-gradient(
                ellipse at 27% 18%,
                rgba(255,255,255,0.78) 0%,
                rgba(255,255,255,0.22) 13%,
                transparent 34%
            ),
            radial-gradient(
                circle at 35% 30%,
                rgba(255,255,255,0.12) 0%,
                rgba(${rgb},0.12) 48%,
                rgba(${rgb},0.30) 100%
            )
        `;

        niniBulleSurface.style.border =
            "1.5px solid rgba(238,252,255,0.82)";

        niniBulleSurface.style.boxShadow = `
            inset 2px 3px 10px rgba(255,255,255,0.42),
            inset -4px -6px 14px rgba(${rgb},0.18),
            0 0 18px rgba(${rgb},0.26)
        `;
    }

    bulle.style.boxShadow = `
        0 0 12px rgba(${rgb},0.55),
        0 0 25px rgba(${rgb},0.25),
        inset 0 0 12px rgba(255,255,255,0.15)
    `;
}


/* =========================================================
   18. TAILLE ET DEPLACEMENT DE LA BULLE
========================================================= */

function actualiserTailleBulle(dessiner = true) {
    if (!bulle) return;

    const multiplicateur = obtenirMultiplicateur();
    const tailleBase = 60;

    const taille = Math.max(
        25,
        Math.min(75, tailleBase + (multiplicateur - 1) * 4)
    );

    bulle.style.width = taille + "px";
    bulle.style.height = taille + "px";

    if (dessiner) actualiserDessinNiniBulle();
}

function deplacerBulle() {
    if (!partieEnCours || !bulle || !zoneJeu) return;

    initialiserStructureBulle(false);

    actualiserTailleBulle(false);

    const largeur = zoneJeu.clientWidth;
    const hauteur = zoneJeu.clientHeight;


const hud = zoneJeu.querySelector("#hud-bubulles");

// Récupère la vraie hauteur du HUD
const hauteurHUD = hud ? hud.offsetHeight : 0;

// Espace de sécurité sous les statistiques
const margeHUD = 20;

const tailleBulle = bulle.offsetWidth;

const largeurDisponible = Math.max(
    0,
    largeur - tailleBulle
);

const hauteurDisponible = Math.max(
    0,
    hauteur - hauteurHUD - margeHUD - tailleBulle
);

const gauche = Math.random() * largeurDisponible;

const haut = hauteurHUD + margeHUD +
    Math.random() * hauteurDisponible;


    bulle.style.left = gauche + "px";
    bulle.style.top = haut + "px";

    // Réinitialisation des bonus
    estBulleTemps = false;
    estBulleVie = false;

    bulle.classList.remove("bulle-temps", "bulle-vie");

    // Couleur aléatoire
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

        definirTexteBulle("+" + valeurBulleTemps + "s");

        bulle.setAttribute(
            "aria-label",
            "Bonus de temps : +" + valeurBulleTemps + " secondes"
        );

        actualiserDessinNiniBulle();
        return;
    }

    // Bonus de vie
    if (bullesDepuisBonusVie >= prochainBonusVie) {
        estBulleVie = true;

        bulle.classList.add("bulle-vie");

        definirTexteBulle("+1 ❤️");

        bulle.setAttribute(
            "aria-label",
            "Bonus : une vie supplémentaire"
        );

        actualiserDessinNiniBulle();
        return;
    }

    // Bulle normale : Nini reste visible
    definirTexteBulle("");

    bulle.setAttribute(
        "aria-label",
        "Éclater la bulle"
    );

    actualiserDessinNiniBulle();
}

    /* =================================================
       19. PARTICULES D'ECLATEMENT
    ================================================= */

    function creerParticulesEclatement() {
        if (!zoneJeu || !bulle) return;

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

        const centreX =
            bulle.offsetLeft + bulle.offsetWidth / 2;

        const centreY =
            bulle.offsetTop + bulle.offsetHeight / 2;

        for (let i = 0; i < 16; i++) {
            const particule = document.createElement("span");

            particule.className = "particule-eclatement";

            const angle = Math.PI * 2 * i / 16;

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

            particule.style.width =
                (5 + Math.random() * 5) + "px";

            particule.style.height =
                (7 + Math.random() * 8) + "px";

            zoneJeu.appendChild(particule);

            setTimeout(() => particule.remove(), 550);
        }
    }

    function supprimerTousLesConfettis() {
        if (!zoneJeu) return;

        zoneJeu
            .querySelectorAll(".particule-eclatement")
            .forEach(element => element.remove());
    }

    /* =================================================
       20. SYSTEME DE BOMBES
    ================================================= */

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
        return score >= 1000 ? 2100 : 4200;
    }

    function obtenirTailleBombes() {
        const niveau = obtenirNiveauBombes();

        return Math.min(
            100,
            44 + Math.max(0, niveau - 1) * 3
        );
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

    /* =================================================
       21. CREATION DES BOMBES
    ================================================= */

    function creerBombe() {
        if (!partieEnCours || !zoneJeu) return;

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

        const direction = directions[
            Math.floor(Math.random() * directions.length)
        ];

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
            distanceX * distanceX +
            distanceY * distanceY
        );

        const distanceReference = Math.max(
            1,
            Math.sqrt(largeur * largeur + hauteur * hauteur)
        );

        const duree = obtenirVitesseBombes() *
            (distance / distanceReference);

        const animation = bombe.animate(
            [
                {
                    left: departX + "px",
                    top: departY + "px"
                },
                {
                    left: arriveeX + "px",
                    top: arriveeY + "px"
                }
            ],
            {
                duration: Math.max(500, duree),
                easing: "linear",
                fill: "forwards"
            }
        );

        bombe.animationDeplacement = animation;
        bombesActives.push(bombe);

        bombe.addEventListener("click", event => {
            event.stopPropagation();

            if (
                !partieEnCours ||
                bombe.dataset.explosee === "true"
            ) {
                return;
            }

            bombe.dataset.explosee = "true";

            animation.cancel();

            jouerSonExplosion();
            perdreVie();

            supprimerBombe(bombe);
        });

        animation.onfinish = () => {
            supprimerBombe(bombe);
        };
    }

    /* =================================================
       22. SUPPRESSION DES BOMBES
    ================================================= */

    function supprimerBombe(bombe) {
        if (!bombe) return;

        if (bombe.animationDeplacement) {
            bombe.animationDeplacement.onfinish = null;
        }

        bombe.remove();

        bombesActives = bombesActives.filter(
            element => element !== bombe
        );
    }

    function supprimerToutesLesBombes() {
        bombesActives.forEach(bombe => {
            if (bombe.animationDeplacement) {
                bombe.animationDeplacement.onfinish = null;
                bombe.animationDeplacement.cancel();
            }

            bombe.remove();
        });

        bombesActives = [];

        if (zoneJeu) {
            zoneJeu
                .querySelectorAll(".bombe-jeu")
                .forEach(bombe => bombe.remove());
        }
    }


/* =================================================
   23. DEMARRAGE D'UNE PARTIE
================================================= */

function demarrerJeu() {
    if (!compteARebours || !bulle || !finJeu) return;

    if (partieEnCours || compteAReboursEnCours) return;

    nettoyerChronometres();

    supprimerToutesLesBombes();
    supprimerTousLesConfettis();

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
    prochainBonusTemps =
        Math.floor(Math.random() * 6) + 5;

    bullesDepuisBonusVie = 0;
    prochainBonusVie =
        Math.floor(Math.random() * 11) + 15;

    dernierSpawnBombe = 0;

    partieEnCours = false;
    compteAReboursEnCours = true;
    animationEnCours = false;

    const audio = obtenirAudio();

    bulle.classList.remove("bulle-eclate");
    bulle.hidden = true;

    finJeu.hidden = true;

    if (boutonDemarrer) {
        boutonDemarrer.hidden = true;
    }

    actualiserAffichageNiveau();
    actualiserInformations();

    let secondes = 3;

    compteARebours.hidden = false;
    compteARebours.classList.remove("go");
    compteARebours.textContent = secondes;

    compteARebours.style.animation = "none";
    void compteARebours.offsetWidth;
    compteARebours.style.animation = "";

    // Premier son : 3
    if (audio) {
        jouerNote(523, audio.currentTime, 0.20, 0.12);
    }

    intervalleCompte = setInterval(() => {
        if (!compteAReboursEnCours) {
            clearInterval(intervalleCompte);
            intervalleCompte = null;
            return;
        }

        secondes--;

        if (secondes > 0) {
            compteARebours.textContent = secondes;

            compteARebours.style.animation = "none";
            void compteARebours.offsetWidth;
            compteARebours.style.animation = "";

            // Sons : 2 puis 1
            if (audio && audio.state === "running") {
                jouerNote(
                    secondes === 2 ? 659 : 784,
                    audio.currentTime,
                    0.20,
                    0.12
                );
            }

            return;
        }

        clearInterval(intervalleCompte);
        intervalleCompte = null;

        lancerPartieApresCompte();

    }, 1000);
}


/* =================================================
   24. DECOMPTE ET DEBUT EFFECTIF
================================================= */

function lancerPartieApresCompte() {
    if (!compteAReboursEnCours) return;

    compteAReboursEnCours = false;

    compteARebours.textContent = "GO !";
    compteARebours.classList.add("go");

    compteARebours.style.animation = "none";
    void compteARebours.offsetWidth;
    compteARebours.style.animation = "";

    // Son spécial du GO !
    const audio = obtenirAudio();

    if (audio) {
        jouerNote(1040, audio.currentTime, 0.35, 0.13);
        jouerNote(1560, audio.currentTime + 0.12, 0.30, 0.08);
    }

    partieEnCours = true;
    animationEnCours = false;

    bulle.hidden = false;

    deplacerBulle();

    demarrerMinuteries();

    dernierSpawnBombe = Date.now();

    timeoutDemarrage = setTimeout(() => {
        compteARebours.hidden = true;
        compteARebours.classList.remove("go");
        timeoutDemarrage = null;
    }, 450);

    if (typeof window.activerPauseJeu === "function") {
        window.activerPauseJeu("eclate-bulles", zoneJeu);
    }
}

    /* =================================================
       25. OBJECTIFS DE NIVEAU
    ================================================= */

    function verifierObjectifNiveau() {
        if (!partieEnCours) return;
        if (score < objectifNiveau) return;

        if (modeInfini) {
            progresserModeInfini();
            return;
        }

        gagnerNiveau();
    }

    /* =================================================
       26. ECLATEMENT D'UNE BULLE
    ================================================= */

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

        if (estBulleTemps) {
            jouerSonTemps();

            tempsRestant += valeurBulleTemps;

            bullesDepuisBonusTemps = 0;

            prochainBonusTemps =
                Math.floor(Math.random() * 6) + 5;

        } else if (estBulleVie) {
            const maximum = obtenirMaximumVies();

            if (vies < maximum) {
                vies++;
                jouerSonVie();
            }

            bullesDepuisBonusVie = 0;

            prochainBonusVie =
                Math.floor(Math.random() * 11) + 15;

        } else {
            bullesDepuisBonusTemps++;
            bullesDepuisBonusVie++;
        }

        actualiserInformations();

        creerParticulesEclatement();

        bulle.classList.remove("bulle-eclate");
        void bulle.offsetWidth;
        bulle.classList.add("bulle-eclate");

        verifierObjectifNiveau();

        if (!partieEnCours) return;

        timeoutAnimationBulle = setTimeout(() => {
            timeoutAnimationBulle = null;

            if (!partieEnCours) return;

            bulle.classList.remove("bulle-eclate");

            deplacerBulle();

            animationEnCours = false;

            actualiserInformations();

        }, 180);
    }

    /* =================================================
       27. PERTE DE VIE
    ================================================= */

    function perdreVie() {
        if (!partieEnCours) return;

        const ancienMultiplicateur =
            obtenirMultiplicateur();

        vies = Math.max(0, vies - 1);
        serie = 0;

        if (ancienMultiplicateur > 1) {
            jouerSonPerteMultiplicateur(
                ancienMultiplicateur
            );
        }

        actualiserInformations();

        if (vies <= 0) {
            terminerJeu();
        }
    }

    function raterBulle() {
        if (!partieEnCours || animationEnCours) return;

        afficherRatage();
        jouerSonErreur();
        perdreVie();
    }

    function afficherRatage() {
        if (!zoneJeu) return;

        if (animationRatage) animationRatage.cancel();
        if (voileRatage) voileRatage.remove();

        const voile = document.createElement("div");
        Object.assign(voile.style, {
            position: "absolute",
            inset: "0",
            zIndex: "1100",
            background: "rgba(255, 35, 45, 0.42)",
            boxShadow: "inset 0 0 55px rgba(200, 0, 20, 0.8)",
            pointerEvents: "none"
        });
        zoneJeu.appendChild(voile);
        voileRatage = voile;

        const flash = voile.animate(
            [{ opacity: 1 }, { opacity: 0 }],
            { duration: 350, easing: "ease-out" }
        );
        flash.onfinish = () => {
            voile.remove();
            if (voileRatage === voile) voileRatage = null;
        };

        if (
            !window.matchMedia ||
            !window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ) {
            animationRatage = zoneJeu.animate(
                [
                    { transform: "translateX(0)" },
                    { transform: "translateX(-7px)" },
                    { transform: "translateX(6px)" },
                    { transform: "translateX(-4px)" },
                    { transform: "translateX(3px)" },
                    { transform: "translateX(0)" }
                ],
                { duration: 300, easing: "ease-out" }
            );
        }
    }

    /* =================================================
       28. VICTOIRE D'UN NIVEAU
    ================================================= */

    function gagnerNiveau() {
        if (!partieEnCours || modeInfini) return;

        nettoyerChronometres();

        partieEnCours = false;
        compteAReboursEnCours = false;
        animationEnCours = false;

        supprimerToutesLesBombes();

        bulle.hidden = true;
        bulle.classList.remove("bulle-eclate");

        compteARebours.hidden = true;
        compteARebours.classList.remove("go");

        const etoilesGagnees = calculerEtoiles(
            tempsRestant,
            niveauActuel
        );

        const anciennesEtoiles =
            Number(progression.etoiles[niveauActuel]) || 0;

        progression.etoiles[niveauActuel] = Math.max(
            anciennesEtoiles,
            etoilesGagnees
        );

        if (!progression.niveauxTermines.includes(niveauActuel)) {
            progression.niveauxTermines.push(niveauActuel);
        }

        if (niveauActuel < NOMBRE_NIVEAUX) {
            progression.dernierNiveauDebloque = Math.max(
                progression.dernierNiveauDebloque,
                niveauActuel + 1
            );
        }

        if (niveauActuel === NOMBRE_NIVEAUX) {
            progression.modeInfiniDebloque = true;
        }

        sauvegarderProgression();

        afficherResultatVictoire(etoilesGagnees);
        afficherNiveaux();

        jouerSonVictoire();
    }

    function afficherResultatVictoire(etoilesGagnees) {
        if (scoreFinal) {
            scoreFinal.textContent = score;
        }

        if (titreFinJeu) {
            titreFinJeu.textContent = "Niveau terminé !";
        }

        if (messageFinJeu) {
            messageFinJeu.textContent =
                "Bravo ! Tu as atteint ton objectif de " +
                objectifNiveau + " points.";
        }

        if (resultatEtoiles) {
            resultatEtoiles.textContent =
                "★".repeat(etoilesGagnees) +
                "☆".repeat(3 - etoilesGagnees);
        }

        if (messageEtoiles) {
            const messages = {
                3: "Excellent ! Tu as obtenu les 3 étoiles !",
                2: "Bien joué ! Tu as obtenu 2 étoiles !",
                1: "Niveau réussi ! Tu as obtenu 1 étoile.",
                0: "Niveau réussi ! Tu peux rejouer pour obtenir des étoiles."
            };

            messageEtoiles.textContent =
                messages[etoilesGagnees];
        }

        if (boutonRejouer) {
            boutonRejouer.hidden = false;
        }

        if (boutonNiveauSuivant) {
            boutonNiveauSuivant.hidden =
                niveauActuel >= NOMBRE_NIVEAUX;
        }

        if (boutonRetourNiveaux) {
            boutonRetourNiveaux.hidden = false;
        }

        finJeu.classList.remove("fin-defaite");
        finJeu.hidden = false;

        if (boutonDemarrer) {
            boutonDemarrer.hidden = true;
        }
    }

    /* =================================================
       29. NIVEAU SUIVANT
    ================================================= */

    function niveauSuivant() {
        if (niveauActuel >= NOMBRE_NIVEAUX) return;

        lancerNiveau(niveauActuel + 1);
    }

    /* =================================================
       30. MODE INFINI
    ================================================= */

    function demarrerInfini() {
        if (!progression.modeInfiniDebloque) return;

        nettoyerPartie();

        modeInfini = true;
        niveauInfini = 1;

        objectifNiveau = 100;

        if (selectionNiveaux) {
            selectionNiveaux.hidden = true;
        }

        if (jeu) {
            jeu.hidden = false;
        }

        actualiserAffichageNiveau();

        demarrerJeu();
    }

    function progresserModeInfini() {
        if (!partieEnCours || !modeInfini) return;

        niveauInfini++;
        objectifNiveau += 50;

        actualiserAffichageNiveau();
        actualiserInformations();

        jouerSonMultiplicateur(5);

        compteARebours.textContent =
            "NIVEAU " + niveauInfini;

        compteARebours.hidden = false;
        compteARebours.classList.add("go");

        clearTimeout(timeoutDemarrage);

        timeoutDemarrage = setTimeout(() => {
            if (!partieEnCours) return;

            compteARebours.hidden = true;
            compteARebours.classList.remove("go");

            timeoutDemarrage = null;
        }, 900);
    }

    /* =================================================
       31. DEFAITE
    ================================================= */

    function terminerJeu() {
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

        if (scoreFinal) {
            scoreFinal.textContent = score;
        }

        if (titreFinJeu) {
            titreFinJeu.textContent = "Partie terminée !";
        }

        if (messageFinJeu) {
            messageFinJeu.textContent =
                "Objectif : " + objectifNiveau +
                " points. Il t'en manquait " +
                Math.max(0, objectifNiveau - score) + ".";
        }

        if (resultatEtoiles) {
            resultatEtoiles.textContent = "☆☆☆";
        }

        if (messageEtoiles) {
            messageEtoiles.textContent =
                "Aucune étoile cette fois. Tu peux réessayer !";
        }

        if (boutonRejouer) {
            boutonRejouer.hidden = false;
        }

        if (boutonNiveauSuivant) {
            boutonNiveauSuivant.hidden = true;
        }

        if (boutonRetourNiveaux) {
            boutonRetourNiveaux.hidden = false;
        }

        finJeu.classList.add("fin-defaite");
        finJeu.hidden = false;

        if (boutonDemarrer) {
            boutonDemarrer.hidden = true;
        }
    }

    /* =================================================
       32. SYSTEME AUDIO
    ================================================= */

    function obtenirAudio() {
        const AudioContextClass =
            window.AudioContext ||
            window.webkitAudioContext;

        if (!AudioContextClass) return null;

        if (!contexteAudio) {
            contexteAudio = new AudioContextClass();
        }

        if (contexteAudio.state === "suspended") {
            contexteAudio.resume().catch(() => {});
        }

        return contexteAudio;
    }

    function jouerNote(
        frequence,
        debut,
        duree,
        volume = 0.07
    ) {
        const audio = obtenirAudio();

        if (!audio) return;

        const oscillateur = audio.createOscillator();
        const gain = audio.createGain();

        oscillateur.type = "sine";

        oscillateur.frequency.setValueAtTime(
            frequence,
            debut
        );

        gain.gain.setValueAtTime(0.0001, debut);

        gain.gain.exponentialRampToValueAtTime(
            volume,
            debut + 0.02
        );

        gain.gain.exponentialRampToValueAtTime(
            0.0001,
            debut + duree
        );

        oscillateur.connect(gain);
        gain.connect(audio.destination);

        oscillateur.start(debut);
        oscillateur.stop(debut + duree);
    }

    /* =================================================
       33. SONS DE BULLE
    ================================================= */

    function jouerSonBulle() {
        const audio = obtenirAudio();

        if (!audio) return;

        const variantes = [
            { duree: 0.065, filtre: 1800, debut: 760, fin: 360 },
            { duree: 0.09, filtre: 1100, debut: 520, fin: 220 },
            { duree: 0.12, filtre: 2400, debut: 1050, fin: 480 }
        ];
        let choix = Math.floor(Math.random() * (
            dernierSonBulle < 0 ? variantes.length : variantes.length - 1
        ));
        if (dernierSonBulle >= 0 && choix >= dernierSonBulle) choix++;
        dernierSonBulle = choix;

        const { duree, filtre: frequenceFiltre, debut, fin } = variantes[choix];
        const maintenant = audio.currentTime;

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
        filtre.frequency.value = frequenceFiltre;

        gain.gain.setValueAtTime(0.12, maintenant);

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            maintenant + duree
        );

        source.connect(filtre);
        filtre.connect(gain);
        gain.connect(audio.destination);

        source.start(maintenant);

        const oscillateur = audio.createOscillator();
        const volume = audio.createGain();
        oscillateur.type = "sine";
        oscillateur.frequency.setValueAtTime(debut, maintenant);
        oscillateur.frequency.exponentialRampToValueAtTime(fin, maintenant + duree);
        volume.gain.setValueAtTime(0.08, maintenant);
        volume.gain.exponentialRampToValueAtTime(0.001, maintenant + duree);
        oscillateur.connect(volume);
        volume.connect(audio.destination);
        oscillateur.start(maintenant);
        oscillateur.stop(maintenant + duree);
    }

    /* =================================================
       34. SONS DES BONUS
    ================================================= */

    function jouerSonVie() {
        const audio = obtenirAudio();

        if (!audio) return;

        const maintenant = audio.currentTime;

        jouerNote(523, maintenant, 0.18);
        jouerNote(659, maintenant + 0.13, 0.18);
        jouerNote(784, maintenant + 0.26, 0.25);
        jouerNote(1046, maintenant + 0.42, 0.35);
    }

    function jouerSonTemps() {
        const audio = obtenirAudio();

        if (!audio) return;

        const maintenant = audio.currentTime;

        jouerNote(1000, maintenant, 0.07, 0.06);
        jouerNote(700, maintenant + 0.16, 0.07, 0.06);
        jouerNote(1000, maintenant + 0.32, 0.07, 0.06);
    }

    function jouerSonErreur() {
        const audio = obtenirAudio();

        if (!audio) return;

        const maintenant = audio.currentTime;

        const oscillateur = audio.createOscillator();
        const gain = audio.createGain();

        oscillateur.type = "triangle";
        oscillateur.frequency.setValueAtTime(440, maintenant);
        oscillateur.frequency.exponentialRampToValueAtTime(140, maintenant + 0.3);
        gain.gain.setValueAtTime(0.0001, maintenant);
        gain.gain.exponentialRampToValueAtTime(0.09, maintenant + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, maintenant + 0.3);

        oscillateur.connect(gain);
        gain.connect(audio.destination);
        oscillateur.start(maintenant);
        oscillateur.stop(maintenant + 0.3);
    }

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

        const progressionNotes = notes[niveau];

        if (!progressionNotes) return;

        progressionNotes.forEach((frequence, index) => {
            jouerNote(
                frequence,
                maintenant + index * 0.12,
                0.2,
                0.09
            );
        });
    }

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

    function jouerSonCoeurPalier() {
        const audio = obtenirAudio();

        if (!audio) return;

        const maintenant = audio.currentTime;

        jouerNote(659, maintenant, 0.16, 0.08);
        jouerNote(784, maintenant + 0.12, 0.16, 0.08);
        jouerNote(988, maintenant + 0.24, 0.2, 0.09);
        jouerNote(1318, maintenant + 0.38, 0.3, 0.1);
    }

    /* =================================================
       35. SON EXPLOSION
    ================================================= */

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

            donnees[i] =
                (Math.random() * 2 - 1) * (1 - progression);
        }

        const source = audio.createBufferSource();
        const filtre = audio.createBiquadFilter();
        const gain = audio.createGain();

        source.buffer = buffer;

        filtre.type = "lowpass";

        filtre.frequency.setValueAtTime(
            1100,
            maintenant
        );

        filtre.frequency.exponentialRampToValueAtTime(
            90,
            maintenant + duree
        );

        gain.gain.setValueAtTime(0.35, maintenant);

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            maintenant + duree
        );

        source.connect(filtre);
        filtre.connect(gain);
        gain.connect(audio.destination);

        source.start();

        const oscillateur = audio.createOscillator();
        const volume = audio.createGain();

        oscillateur.type = "sine";

        oscillateur.frequency.setValueAtTime(
            120,
            maintenant
        );

        oscillateur.frequency.exponentialRampToValueAtTime(
            35,
            maintenant + 0.3
        );

        volume.gain.setValueAtTime(0.35, maintenant);

        volume.gain.exponentialRampToValueAtTime(
            0.001,
            maintenant + 0.3
        );

        oscillateur.connect(volume);
        volume.connect(audio.destination);

        oscillateur.start(maintenant);
        oscillateur.stop(maintenant + 0.3);
    }

    /* =================================================
       36. SONS DE FIN DE PARTIE
    ================================================= */

    function jouerSonDefaite() {
        const audio = obtenirAudio();

        if (!audio) return;

        const maintenant = audio.currentTime;

        jouerNote(392, maintenant, 0.35, 0.12);
        jouerNote(330, maintenant + 0.25, 0.4, 0.12);
        jouerNote(262, maintenant + 0.55, 0.5, 0.13);
        jouerNote(196, maintenant + 0.95, 0.85, 0.14);
    }

    function jouerSonVictoire() {
        const audio = obtenirAudio();

        if (!audio) return;

        const maintenant = audio.currentTime;

        jouerNote(523, maintenant, 0.2, 0.1);
        jouerNote(659, maintenant + 0.15, 0.2, 0.1);
        jouerNote(784, maintenant + 0.3, 0.2, 0.1);
        jouerNote(1046, maintenant + 0.45, 0.45, 0.12);
    }

    /* =================================================
       37. EVENEMENTS DU JEU
    ================================================= */

    if (bulle) {
        bulle.addEventListener("click", eclaterBulle);
    }

    if (zoneJeu) {
        zoneJeu.addEventListener("click", event => {
            if (!partieEnCours) return;

            if (
                event.target !== bulle &&
                !bulle.contains(event.target) &&
                !event.target.closest(".bombe-jeu") &&
                !event.target.closest(".nini-interface-pause")
            ) {
                raterBulle();
            }
        });
    }

    function ajouterEvenementSiSansOnclick(element, evenement, fonction) {
        if (!element) return;
        if (element.hasAttribute("onclick")) return;

        element.addEventListener(evenement, fonction);
    }

    ajouterEvenementSiSansOnclick(
        boutonDemarrer,
        "click",
        () => {
            demarrerJeu();
        }
    );

    ajouterEvenementSiSansOnclick(
        boutonRejouer,
        "click",
        () => {
            demarrerJeu();
        }
    );

    ajouterEvenementSiSansOnclick(
        boutonNiveauSuivant,
        "click",
        niveauSuivant
    );

    ajouterEvenementSiSansOnclick(
        boutonRetourNiveaux,
        "click",
        retourSelectionNiveaux
    );

    ajouterEvenementSiSansOnclick(
        boutonModeInfini,
        "click",
        demarrerInfini
    );

    /* =================================================
       38. COMPATIBILITE AVEC LE HTML
    ================================================= */

    window.lancerNiveau = lancerNiveau;
    window.demarrerJeu = demarrerJeu;
    window.retourSelectionNiveaux = retourSelectionNiveaux;
    window.niveauSuivant = niveauSuivant;
    window.demarrerInfini = demarrerInfini;
    window.afficherNiveaux = afficherNiveaux;

    window.eclaterBulle = eclaterBulle;
    window.raterBulle = raterBulle;
    window.chargerProgression = chargerProgression;

    /* =================================================
       39. INITIALISATION
    ================================================= */

    chargerProgression();

    // Le HUD est placé directement dans la zone de jeu.
    initialiserHUDInterne();

    // navigation-jeux.js reste responsable des sections.

    if (finJeu) {
        finJeu.hidden = true;
    }

    if (bulle) {
        bulle.hidden = true;
    }

    if (compteARebours) {
        compteARebours.hidden = true;
    }

    afficherNiveaux();

    // Enregistrement dans la navigation commune.

    if (typeof window.enregistrerArretJeu === "function") {
        window.enregistrerArretJeu(
            "eclate-bulles",
            arreterBubulles
        );
    }

    if (typeof window.enregistrerPauseJeu === "function") {
        window.enregistrerPauseJeu("eclate-bulles", {
            pause: mettreBubullesEnPause,
            reprise: reprendreBubulles,
            recommencer: recommencerBubulles,
            commandes:
                "Clique ou touche les bulles pour les éclater.\n" +
                "Évite les bombes et ne rate pas les bulles."
        });
    }

    if (typeof window.enregistrerRepriseJeu === "function") {
        window.enregistrerRepriseJeu(
            "eclate-bulles",
            repriseBubulles
        );
    }

    console.log(
        "Nini Bubulles : 100 niveaux, mode Infini et HUD initialisés !"
    );

})();






