
/* =====================================================
   NINI ADVENTURES - NINI RUSH
   Endless runner 2D à perspective simulée
   Compatible avec navigation-jeux.js

   Fonctionnalités :
   - Perspective 3D simulée
   - 3 voies
   - Personnage NiniWolfy animé par sprite
   - Saut et glissade
   - Obstacles et pièces
   - Aimant et bouclier
   - Vitesse progressive
   - Score, distance et record
   - Commandes clavier et tactiles
   - Pause et reprise communes
===================================================== */

(() => {

    "use strict";

    /* =====================================================
       1. CONFIGURATION
    ===================================================== */

    const CLE_RECORD = "niniRushRecord";

    const canvas = document.getElementById("rush-canvas");

    if (!canvas) {
        console.warn("Nini Rush : canvas introuvable.");
        return;
    }

    const ctx = canvas.getContext("2d");

    if (!ctx) {
        console.error("Nini Rush : impossible d'initialiser le rendu 2D.");
        return;
    }

    const spriteNini = new Image();
    spriteNini.onload = () => {
        if (largeur > 0 && hauteur > 0) dessiner();
    };
    spriteNini.onerror = () => {
        console.error("Nini Rush : impossible de charger le sprite assets/nini-rush-runner.svg.");
    };
    spriteNini.src = "assets/nini-rush-runner.svg";

    const elements = {
        pieces: document.getElementById("rush-pieces"),
        score: document.getElementById("rush-score"),
        distance: document.getElementById("rush-distance"),
        record: document.getElementById("rush-record"),

        demarrage: document.getElementById("rush-demarrage"),
        fin: document.getElementById("rush-fin"),

        boutonDemarrer: document.getElementById("rush-bouton-demarrer"),
        boutonRejouer: document.getElementById("rush-bouton-rejouer"),

        scoreFinal: document.getElementById("rush-score-final"),
        piecesFinal: document.getElementById("rush-pieces-final"),
        distanceFinale: document.getElementById("rush-distance-finale"),
        messageFin: document.getElementById("rush-message-fin"),

        gauche: document.getElementById("rush-gauche"),
        droite: document.getElementById("rush-droite"),
        saut: document.getElementById("rush-saut"),
        glisse: document.getElementById("rush-glisse")
    };


    /* =====================================================
       2. ÉTAT DU JEU
    ===================================================== */

    let largeur = 0;
    let hauteur = 0;
    let dpr = 1;

    let actif = false;
    let enPause = false;
    let termine = false;

    let animationId = null;
    let dernierTemps = 0;

    let score = 0;
    let pieces = 0;
    let distance = 0;

    let record = 0;

    const valeursHUDAffichees = {
        pieces: null,
        score: null,
        distance: null
    };

    let vitesse = 0.34;
    let tempsApparition = 0;

    let objets = [];
    const objetsTries = [];
    const marquesRoute = new Float64Array(12 * 5);

    let voie = 1;
    let voieCible = 1;

    let tempsSaut = 0;
    let tempsGlissade = 0;

    let tempsBouclier = 0;
    let tempsAimant = 0;

    let invincible = 0;

    let secousse = 0;

    let derniereAction = 0;

    let sonActif = true;

    const joueur = {
        x: 0,
        animation: 0
    };


    /* =====================================================
       3. OUTILS
    ===================================================== */

    function aleatoire(min, max) {
        return Math.random() * (max - min) + min;
    }


    function entierAleatoire(min, max) {
        return Math.floor(aleatoire(min, max + 1));
    }


    function chargerRecord() {

        try {
            record = Number(localStorage.getItem(CLE_RECORD)) || 0;
        } catch (erreur) {
            record = 0;
        }

        actualiserTexteHUD(elements.record, record.toLocaleString("fr-FR"));
    }


    function sauvegarderRecord() {

        if (score <= record) return;

        record = score;

        try {
            localStorage.setItem(CLE_RECORD, String(record));
        } catch (erreur) {
            console.warn("Nini Rush : sauvegarde impossible.");
        }

        actualiserTexteHUD(elements.record, record.toLocaleString("fr-FR"));
    }


    function actualiserTexteHUD(element, texte) {
        if (element.textContent !== texte) {
            element.textContent = texte;
        }
    }


    function mettreAJourHUD() {

        const scoreAffiche = Math.floor(score);
        const distanceAffichee = Math.floor(distance);

        if (valeursHUDAffichees.pieces !== pieces) {
            actualiserTexteHUD(elements.pieces, pieces.toLocaleString("fr-FR"));
            valeursHUDAffichees.pieces = pieces;
        }

        if (valeursHUDAffichees.score !== scoreAffiche) {
            actualiserTexteHUD(elements.score, scoreAffiche.toLocaleString("fr-FR"));
            valeursHUDAffichees.score = scoreAffiche;
        }

        if (valeursHUDAffichees.distance !== distanceAffichee) {
            actualiserTexteHUD(elements.distance, distanceAffichee + " m");
            valeursHUDAffichees.distance = distanceAffichee;
        }
    }


    function jouerSon(frequence = 600, duree = 0.08) {

        if (!sonActif) return;

        try {

            const AudioContextClasse =
                window.AudioContext || window.webkitAudioContext;

            if (!AudioContextClasse) return;

            if (!jouerSon.audio) {
                jouerSon.audio = new AudioContextClasse();
            }

            const audio = jouerSon.audio;

            if (audio.state === "suspended") {
                audio.resume();
            }

            const oscillateur = audio.createOscillator();
            const volume = audio.createGain();

            oscillateur.type = "sine";
            oscillateur.frequency.value = frequence;

            volume.gain.setValueAtTime(0.08, audio.currentTime);
            volume.gain.exponentialRampToValueAtTime(
                0.001,
                audio.currentTime + duree
            );

            oscillateur.connect(volume);
            volume.connect(audio.destination);

            oscillateur.start();
            oscillateur.stop(audio.currentTime + duree);

        } catch (erreur) {
            // Le jeu continue même si le son est indisponible.
        }

    }


    /* =====================================================
       4. DIMENSIONS DU CANVAS
    ===================================================== */

    function redimensionner() {

        const rect = canvas.getBoundingClientRect();

        if (rect.width <= 0 || rect.height <= 0) return;

        largeur = rect.width;
        hauteur = rect.height;
        dpr = Math.min(window.devicePixelRatio || 1, 3);

        canvas.width = Math.floor(largeur * dpr);
        canvas.height = Math.floor(hauteur * dpr);

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";

        dessiner();

    }


    window.addEventListener("resize", redimensionner);

    const zoneRush = canvas.closest(".rush-zone");
    if (zoneRush && typeof ResizeObserver === "function") {
        const observateurTaille = new ResizeObserver(redimensionner);
        observateurTaille.observe(zoneRush);
    }


    /* =====================================================
       5. PERSPECTIVE
    ===================================================== */

    function horizon() {
        return hauteur * 0.32;
    }


    function profondeurVersY(z) {

        const progression = 1 - z;

        return horizon() +
            Math.pow(progression, 1.55) * (hauteur - horizon());

    }


    function largeurRoute(z) {

        const progression = 1 - z;

        return largeur * (0.075 + progression * 0.39);

    }


    function positionVoie(lane, z) {

        const centre = largeur / 2;

        const demiRoute = largeurRoute(z);

        return centre + (lane - 1) * demiRoute * 0.64;

    }


    function taillePerspective(z) {

        return 0.2 + (1 - z) * 1.2;

    }


    /* =====================================================
       6. DÉCOR
    ===================================================== */

    function dessinerFond() {

        const ligneHorizon = horizon();
        const ciel = ctx.createLinearGradient(0, 0, 0, ligneHorizon * 1.4);
        ciel.addColorStop(0, "#19264d");
        ciel.addColorStop(0.56, "#536fa7");
        ciel.addColorStop(1, "#f5a77e");
        ctx.fillStyle = ciel;
        ctx.fillRect(0, 0, largeur, hauteur);

        const soleilX = largeur * 0.78;
        const soleilY = ligneHorizon * 0.55;
        const lueur = ctx.createRadialGradient(
            soleilX, soleilY, 2, soleilX, soleilY, hauteur * 0.22
        );
        lueur.addColorStop(0, "rgba(255,221,160,0.46)");
        lueur.addColorStop(1, "rgba(255,190,145,0)");
        ctx.fillStyle = lueur;
        ctx.fillRect(soleilX - hauteur * 0.24, 0, hauteur * 0.48, ligneHorizon * 1.7);

        ctx.fillStyle = "rgba(255,228,184,0.72)";
        ctx.beginPath();
        ctx.arc(soleilX, soleilY, Math.max(12, hauteur * 0.055), 0, Math.PI * 2);
        ctx.fill();

        for (let i = 0; i < 5; i++) {
            const nuageX = ((i * 0.27 + distance * 0.0015) % 1.25) * largeur - largeur * 0.12;
            const nuageY = ligneHorizon * (0.18 + (i % 3) * 0.13);
            const echelle = Math.max(0.45, largeur / 680) * (0.55 + (i % 2) * 0.2);
            ctx.fillStyle = "rgba(225,235,255,0.16)";
            ctx.beginPath();
            ctx.ellipse(nuageX, nuageY, 27 * echelle, 7 * echelle, 0, 0, Math.PI * 2);
            ctx.ellipse(nuageX + 17 * echelle, nuageY - 5 * echelle, 17 * echelle, 9 * echelle, 0, 0, Math.PI * 2);
            ctx.ellipse(nuageX + 34 * echelle, nuageY, 24 * echelle, 6 * echelle, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.fillStyle = "#465780";
        ctx.beginPath();
        ctx.moveTo(0, ligneHorizon);
        for (let i = 0; i <= 12; i++) {
            const x = i * largeur / 12;
            const y = ligneHorizon - hauteur * (0.045 + ((i * 17) % 5) * 0.012);
            ctx.lineTo(x, y);
        }
        ctx.lineTo(largeur, ligneHorizon);
        ctx.closePath();
        ctx.fill();

        for (let i = 0; i < 17; i++) {
            const x = i * largeur / 16;
            const batimentLargeur = Math.max(12, largeur / 22);
            const batimentHauteur = hauteur * (0.07 + ((i * 11) % 8) * 0.015);
            const y = ligneHorizon - batimentHauteur;
            ctx.fillStyle = i % 2 ? "#25385f" : "#2b3f68";
            ctx.fillRect(x - batimentLargeur / 2, y, batimentLargeur, batimentHauteur);
            ctx.fillStyle = "rgba(255,218,156,0.7)";
            for (let fenetreY = y + 8; fenetreY < ligneHorizon - 4; fenetreY += 11) {
                for (let fenetreX = x - batimentLargeur / 2 + 4; fenetreX < x + batimentLargeur / 2 - 2; fenetreX += 8) {
                    if ((i + Math.floor(fenetreY + fenetreX)) % 4 !== 0) {
                        ctx.fillRect(fenetreX, fenetreY, 3, 4);
                    }
                }
            }
        }

        const terrain = ctx.createLinearGradient(0, ligneHorizon, 0, hauteur);
        terrain.addColorStop(0, "#477c69");
        terrain.addColorStop(0.48, "#2c624e");
        terrain.addColorStop(1, "#173d3c");
        ctx.fillStyle = terrain;
        ctx.fillRect(0, ligneHorizon, largeur, hauteur - ligneHorizon);

        for (let i = 0; i < 12; i++) {
            const z = 1 - ((i / 12 + distance * 0.055) % 1);
            const y = profondeurVersY(z);
            const echelle = taillePerspective(z);
            const demiRoute = largeurRoute(z);

            for (const cote of [-1, 1]) {
                const x = largeur / 2 + cote * (demiRoute * 1.16 + 7 * echelle);
                const tailleArbre = (5 + (1 - z) * 14) * Math.max(0.55, largeur / 600);
                ctx.fillStyle = "rgba(23,51,54,0.42)";
                ctx.beginPath();
                ctx.ellipse(x + 2 * echelle, y + 3 * echelle, tailleArbre * 0.8, tailleArbre * 0.25, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = "#5b493f";
                ctx.fillRect(x - 1.5 * echelle, y - tailleArbre * 0.8, 3 * echelle, tailleArbre);
                ctx.fillStyle = i % 2 ? "#296f64" : "#347f68";
                ctx.beginPath();
                ctx.arc(x, y - tailleArbre, tailleArbre * 0.72, 0, Math.PI * 2);
                ctx.arc(x - tailleArbre * 0.42, y - tailleArbre * 0.72, tailleArbre * 0.45, 0, Math.PI * 2);
                ctx.arc(x + tailleArbre * 0.42, y - tailleArbre * 0.72, tailleArbre * 0.45, 0, Math.PI * 2);
                ctx.fill();
            }
        }

    }


    /* =====================================================
       7. ROUTE EN PERSPECTIVE
    ===================================================== */

    function dessinerRoute() {

        const centre = largeur / 2;
        const haut = horizon();

        const routeHaut = largeurRoute(1);
        const routeBas = largeurRoute(0);

        ctx.beginPath();

        ctx.moveTo(centre - routeHaut, haut);
        ctx.lineTo(centre + routeHaut, haut);
        ctx.lineTo(centre + routeBas, hauteur);
        ctx.lineTo(centre - routeBas, hauteur);

        ctx.closePath();

        const gradient = ctx.createLinearGradient(
            0,
            haut,
            0,
            hauteur
        );

        gradient.addColorStop(0, "#53627a");
        gradient.addColorStop(0.5, "#35455d");
        gradient.addColorStop(1, "#202a43");

        ctx.fillStyle = gradient;
        ctx.fill();

        ctx.strokeStyle = "rgba(245,193,142,0.48)";
        ctx.lineWidth = Math.max(1, largeur * 0.012);
        ctx.beginPath();
        ctx.moveTo(centre - routeHaut, haut);
        ctx.lineTo(centre - routeBas, hauteur);
        ctx.moveTo(centre + routeHaut, haut);
        ctx.lineTo(centre + routeBas, hauteur);
        ctx.stroke();

        // Liserés et réflecteurs rendent les bords de voie plus lisibles.
        ctx.strokeStyle = "#75ead7";
        ctx.lineWidth = Math.max(2, largeur * 0.006);
        ctx.shadowColor = "#75ead7";
        ctx.shadowBlur = 9;

        ctx.beginPath();
        ctx.moveTo(centre - routeHaut, haut);
        ctx.lineTo(centre - routeBas, hauteur);
        ctx.moveTo(centre + routeHaut, haut);
        ctx.lineTo(centre + routeBas, hauteur);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Lignes des trois voies

        const decalage = (distance * 0.65) % 1;
        for (let ligne = 1; ligne <= 2; ligne++) {

            const ratio = ligne - 1.5;

            const xHaut = centre + ratio * routeHaut * 0.64;
            const xBas = centre + ratio * routeBas * 0.64;

            for (let i = 0; i < 12; i++) {

                const index = i * 5;
                if (ligne === 1) {
                    const z = 1 - ((i / 12 + decalage) % 1);
                    const z2 = Math.max(0, z - 0.035);
                    marquesRoute[index] = z;
                    marquesRoute[index + 1] = profondeurVersY(z);
                    marquesRoute[index + 2] = profondeurVersY(z2);
                    marquesRoute[index + 3] = largeurRoute(z);
                    marquesRoute[index + 4] = largeurRoute(z2);
                }
                const z = marquesRoute[index];
                const y1 = marquesRoute[index + 1];
                const y2 = marquesRoute[index + 2];
                const x1 = centre + ratio * marquesRoute[index + 3] * 0.64;
                const x2 = centre + ratio * marquesRoute[index + 4] * 0.64;

                ctx.strokeStyle = "rgba(224,241,255,0.64)";
                ctx.lineWidth = Math.max(1, 3 * taillePerspective(z));
                ctx.lineCap = "round";

                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.stroke();

            }

        }

        const decalageBord = (distance * 0.8) % 1;
        for (let i = 0; i < 10; i++) {
            const z = 1 - ((i / 10 + decalageBord) % 1);
            const y = profondeurVersY(z);
            const largeurReflet = Math.max(1, taillePerspective(z) * 2.2);
            const rayon = Math.max(1, taillePerspective(z) * 2.8);
            ctx.fillStyle = i % 2 ? "#ffbd79" : "#a5fff0";
            for (const cote of [-1, 1]) {
                const x = centre + cote * (largeurRoute(z) * 1.035);
                ctx.beginPath();
                ctx.ellipse(x, y, rayon, largeurReflet, 0, 0, Math.PI * 2);
                ctx.fill();
            }
        }

    }

    /* =====================================================
       8. PERSONNAGE NINIWOLFY
    ===================================================== */

    function dessinerNini(x, y, echelle) {

        const enSaut = tempsSaut > 0;
        const enGlisse = tempsGlissade > 0;
        const phase = joueur.animation * (tempsAimant > 0 ? 9 : 7);
        const frame = enGlisse ? 3 : enSaut ? 2 : Math.floor(phase) % 2;
        const taille = Math.max(0.44, Math.min(0.86, echelle * 0.85));
        const largeurSprite = 180 * taille;
        const hauteurSprite = 240 * taille;
        const ySprite = y + (enGlisse ? 5 : 0);

        ctx.save();
        ctx.globalAlpha = invincible > 0 && Math.floor(joueur.animation * 12) % 2 === 0
            ? 0.55
            : 1;

        if (tempsBouclier > 0) {
            ctx.strokeStyle = "rgba(125,220,255,0.82)";
            ctx.lineWidth = Math.max(2, 4 * taille);
            ctx.shadowColor = "#72dcff";
            ctx.shadowBlur = 16 * taille;
            ctx.beginPath();
            ctx.ellipse(
                x,
                ySprite - hauteurSprite * 0.5,
                largeurSprite * 0.43,
                hauteurSprite * 0.52,
                0,
                0,
                Math.PI * 2
            );
            ctx.stroke();
            ctx.shadowBlur = 0;
        }

        if (tempsAimant > 0) {
            const pulsation = 0.75 + 0.25 * Math.sin(joueur.animation * 5);
            ctx.strokeStyle = "rgba(255,139,231,0.7)";
            ctx.lineWidth = Math.max(2, 3 * taille);
            ctx.beginPath();
            ctx.ellipse(x, ySprite - hauteurSprite * 0.5,
                largeurSprite * (0.46 + pulsation * 0.03), hauteurSprite * 0.52,
                0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = "#ffd3ef";
            for (let i = 0; i < 4; i++) {
                const angle = joueur.animation * 1.8 + i * Math.PI / 2;
                const etoileX = x + Math.cos(angle) * largeurSprite * 0.51;
                const etoileY = ySprite - hauteurSprite * 0.5 +
                    Math.sin(angle) * hauteurSprite * 0.5;
                const rayon = (2 + pulsation) * taille;
                ctx.beginPath();
                ctx.moveTo(etoileX, etoileY - rayon * 2);
                ctx.lineTo(etoileX + rayon, etoileY);
                ctx.lineTo(etoileX, etoileY + rayon * 2);
                ctx.lineTo(etoileX - rayon, etoileY);
                ctx.closePath();
                ctx.fill();
            }
        }

        if (spriteNini.complete && spriteNini.naturalWidth >= 720) {
            const rebond = enSaut || enGlisse ? 0 : Math.abs(Math.sin(phase * Math.PI)) * 3 * taille;
            const inclinaison = enSaut || enGlisse ? 0 : Math.sin(phase * Math.PI) * 0.035;
            ctx.translate(x, ySprite - rebond);
            ctx.rotate(inclinaison);
            ctx.drawImage(
                spriteNini,
                frame * 180,
                95,
                180,
                145,
                -largeurSprite / 2,
                -145 * taille,
                largeurSprite,
                145 * taille
            );
            ctx.save();
            ctx.translate(0, -145 * taille);
            ctx.rotate(enSaut || enGlisse ? 0 : Math.sin(phase * Math.PI) * 0.025);
            ctx.drawImage(
                spriteNini,
                frame * 180,
                0,
                180,
                95,
                -largeurSprite / 2,
                -95 * taille,
                largeurSprite,
                95 * taille
            );
            ctx.restore();
        } else {
            dessinerNiniSecours(x, ySprite, taille, enSaut, enGlisse);
        }

        ctx.restore();

    }


    function dessinerNiniSecours(x, y, taille, enSaut, enGlisse) {

        ctx.save();
        ctx.translate(x, y);
        ctx.scale(taille, taille);

        const pas = enSaut || enGlisse
            ? 0
            : Math.sin(joueur.animation * 12) * 5;

        ctx.fillStyle = "#7351b8";
        ctx.beginPath();
        ctx.moveTo(18, -42);
        ctx.bezierCurveTo(49, -65, 72, -43, 61, -22);
        ctx.bezierCurveTo(54, -8, 37, -8, 25, -20);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#315eb1";
        ctx.beginPath();
        ctx.moveTo(-19, -94);
        ctx.lineTo(-28, -139);
        ctx.quadraticCurveTo(-14, -131, -8, -98);
        ctx.moveTo(19, -94);
        ctx.lineTo(28, -139);
        ctx.quadraticCurveTo(14, -131, 8, -98);
        ctx.fill();

        ctx.fillStyle = "#473b93";
        ctx.fillRect(-23, -77, 46, 62);
        ctx.fillStyle = "#ffbd70";
        ctx.fillRect(-17, -38, 34, 4);

        ctx.strokeStyle = "#263c71";
        ctx.lineWidth = 9;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-9, -15);
        ctx.lineTo(-12 + pas, -2);
        ctx.moveTo(9, -15);
        ctx.lineTo(12 - pas, -2);
        ctx.stroke();

        const cheveux = ctx.createLinearGradient(0, -151, 0, -70);
        cheveux.addColorStop(0, "#17346f");
        cheveux.addColorStop(0.58, "#5d65b7");
        cheveux.addColorStop(1, "#ff9a45");
        ctx.fillStyle = cheveux;
        ctx.beginPath();
        ctx.ellipse(0, -108, 32, 35, 0, 0, Math.PI * 2);
        ctx.moveTo(-27, -110);
        ctx.quadraticCurveTo(-38, -82, -23, -66);
        ctx.lineTo(-10, -87);
        ctx.lineTo(0, -69);
        ctx.lineTo(13, -91);
        ctx.lineTo(26, -67);
        ctx.quadraticCurveTo(39, -94, 27, -119);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#ffb8d7";
        ctx.beginPath();
        for (let petale = 0; petale < 5; petale++) {
            const angle = petale * Math.PI * 2 / 5;
            ctx.ellipse(
                -23 + Math.cos(angle) * 6,
                -125 + Math.sin(angle) * 6,
                4,
                6,
                angle,
                0,
                Math.PI * 2
            );
        }
        ctx.fill();
        ctx.fillStyle = "#ffd38a";
        ctx.beginPath();
        ctx.arc(-23, -125, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

    }

    /* =====================================================
       9. DESSIN DES OBSTACLES
    ===================================================== */

    function dessinerObstacle(objet) {

        const z = objet.z;

        const x = positionVoie(objet.lane, z);
        const y = profondeurVersY(z);

        const taille = taillePerspective(z);

        ctx.save();

        ctx.translate(x, y);
        ctx.scale(taille, taille);

        if (objet.type === "barriere") {
            ctx.fillStyle = "rgba(25,18,40,0.28)";
            ctx.beginPath();
            ctx.ellipse(0, -2, 35, 8, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#b93f55";
            ctx.beginPath();
            ctx.moveTo(-28, -2);
            ctx.lineTo(-25, -31);
            ctx.lineTo(-16, -39);
            ctx.lineTo(18, -39);
            ctx.lineTo(28, -30);
            ctx.lineTo(30, -2);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = "#ffbd79";
            ctx.fillRect(-30, -41, 60, 8);
            ctx.fillStyle = "#fff1bd";
            ctx.fillRect(-21, -39, 8, 4);
            ctx.fillRect(7, -39, 8, 4);
            ctx.fillStyle = "rgba(255,235,194,0.95)";
            ctx.font = "bold 11px Arial";
            ctx.textAlign = "center";
            ctx.fillText("SAUTE", 0, -15);

        } else if (objet.type === "poutre") {
            ctx.fillStyle = "rgba(25,18,40,0.28)";
            ctx.beginPath();
            ctx.ellipse(0, -1, 42, 8, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#543f68";
            ctx.fillRect(-33, -58, 9, 58);
            ctx.fillRect(24, -58, 9, 58);
            ctx.fillStyle = "#ffae58";
            ctx.fillRect(-40, -73, 80, 17);
            ctx.fillStyle = "#ffe4a8";
            for (let bande = -32; bande < 36; bande += 17) {
                ctx.beginPath();
                ctx.moveTo(bande, -72);
                ctx.lineTo(bande + 8, -72);
                ctx.lineTo(bande + 1, -57);
                ctx.lineTo(bande - 7, -57);
                ctx.closePath();
                ctx.fill();
            }
            ctx.fillStyle = "#fff1bd";
            ctx.font = "bold 10px Arial";
            ctx.textAlign = "center";
            ctx.fillText("GLISSE", 0, -81);

        } else {
            ctx.fillStyle = "rgba(25,18,40,0.3)";
            ctx.beginPath();
            ctx.ellipse(0, -1, 35, 8, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#794e83";
            ctx.beginPath();
            ctx.moveTo(-29, -3);
            ctx.lineTo(-29, -49);
            ctx.lineTo(-18, -63);
            ctx.lineTo(17, -63);
            ctx.lineTo(29, -49);
            ctx.lineTo(29, -3);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = "#d48bac";
            ctx.fillRect(-21, -54, 42, 7);
            ctx.fillStyle = "#f4c778";
            ctx.fillRect(-19, -40, 9, 6);
            ctx.fillRect(10, -40, 9, 6);
            ctx.fillStyle = "#48395d";
            ctx.fillRect(-12, -25, 24, 20);
            ctx.strokeStyle = "rgba(255,239,202,0.85)";
            ctx.lineWidth = 2;
            ctx.strokeRect(-29, -49, 58, 46);

        }

        ctx.restore();

    }


    /* =====================================================
       10. DESSIN DES PIÈCES ET BONUS
    ===================================================== */

    function dessinerObjet(objet, rotationPiece) {

        const x = positionVoie(objet.type === "piece" ? objet.voieAffichee : objet.lane, objet.z);
        const y = profondeurVersY(objet.z);

        const taille = taillePerspective(objet.z);

        ctx.save();

        ctx.translate(x, y);
        ctx.scale(taille, taille);

        if (objet.type === "piece") {

            ctx.scale(rotationPiece, 1);
            ctx.fillStyle = "#ffe16a";
            ctx.strokeStyle = "#fff3b1";
            ctx.lineWidth = 3;

            ctx.beginPath();
            ctx.ellipse(0, -15, 9, 13, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#b77a19";
            ctx.font = "bold 12px Arial";
            ctx.textAlign = "center";
            ctx.fillText("N", 0, -11);

        } else if (objet.type === "bouclier") {

            ctx.fillStyle = "#4fd9ff";

            ctx.beginPath();
            ctx.moveTo(0, -34);
            ctx.lineTo(19, -25);
            ctx.lineTo(15, -7);
            ctx.lineTo(0, 0);
            ctx.lineTo(-15, -7);
            ctx.lineTo(-19, -25);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = "white";
            ctx.font = "bold 17px Arial";
            ctx.textAlign = "center";
            ctx.fillText("S", 0, -16);

        } else if (objet.type === "aimant") {
            ctx.beginPath();
            ctx.arc(0, -19, 17, 0, Math.PI * 2);
            ctx.fillStyle = "#f36bc8";
            ctx.fill();
            ctx.strokeStyle = "#ffe2f5";
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = "#ffb9e8";
            ctx.beginPath();
            ctx.ellipse(-4, -26, 8, 4, -0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#6b2860";
            ctx.beginPath();
            ctx.arc(-6, -19, 1.5, 0, Math.PI * 2);
            ctx.moveTo(7.5, -19);
            ctx.arc(6, -19, 1.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#6b2860";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(0, -16, 3, 0.2, Math.PI - 0.2);
            ctx.stroke();
            ctx.fillStyle = "#ffe16a";
            ctx.beginPath();
            ctx.arc(-23, -18, 4, 0, Math.PI * 2);
            ctx.moveTo(27, -18);
            ctx.arc(23, -18, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#fff3b1";
            ctx.globalAlpha = 0.7 + 0.3 * Math.sin(joueur.animation * 6);
            ctx.fillRect(-2, -42, 4, 9);
            ctx.fillRect(-4.5, -39.5, 9, 4);

        }

        ctx.restore();

    }


    /* =====================================================
       11. DESSIN DU JEU
    ===================================================== */

    function comparerProfondeur(a, b) {
        return b.z - a.z;
    }

    function dessiner() {

        if (!ctx || largeur <= 0 || hauteur <= 0) return;

        ctx.clearRect(0, 0, largeur, hauteur);

        ctx.save();

        if (secousse > 0) {

            ctx.translate(
                aleatoire(-secousse, secousse),
                aleatoire(-secousse, secousse)
            );

        }

        dessinerFond();
        dessinerRoute();

        // Objets éloignés en premier

        for (const objet of objets) objetsTries.push(objet);
        objetsTries.sort(comparerProfondeur);

        let rotationPiece = null;
        objetsTries.forEach(objet => {

            if (objet.z < 0 || objet.z > 1.2) return;

            if (objet.type === "piece" ||
                objet.type === "bouclier" ||
                objet.type === "aimant") {

                if (objet.type === "piece" && rotationPiece === null) {
                    rotationPiece = 0.12 + 0.88 * Math.abs(Math.cos(joueur.animation * 6));
                }
                dessinerObjet(objet, rotationPiece);

            } else {

                dessinerObstacle(objet);

            }

        });
        objetsTries.length = 0;

        // Position du joueur

        const xJoueur = largeur / 2 +
            (joueur.x - 1) * largeurRoute(0) * 0.64;

        const hauteurSaut = tempsSaut > 0
            ? Math.sin((tempsSaut / 0.85) * Math.PI) * 75
            : 0;

        const yJoueur = hauteur - 40 - hauteurSaut;

        dessinerNini(
            xJoueur,
            yJoueur,
            Math.min(1.1, largeur / 650)
        );

        // Effet de vitesse

        if (vitesse > 0.5) {

            ctx.strokeStyle = "rgba(180,255,240,0.12)";
            ctx.lineWidth = 2;

            for (let i = 0; i < 8; i++) {

                const x = aleatoire(0, largeur);
                const y = aleatoire(hauteur * 0.5, hauteur);

                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(x, y + aleatoire(8, 30));
                ctx.stroke();

            }

        }

        ctx.restore();

    }


    /* =====================================================
       12. CRÉATION DES OBJETS
    ===================================================== */

    let derniereVoieObstacle = 1;
    let dernierTypeObstacle = -1;

    function ajouterObstacle() {
        const voiesLibres = [0, 1, 2].filter(lane => lane !== derniereVoieObstacle);
        const lane = voiesLibres[entierAleatoire(0, voiesLibres.length - 1)];
        const types = ["bloc", "barriere", "poutre"];
        dernierTypeObstacle = (dernierTypeObstacle + 1) % types.length;
        const type = types[dernierTypeObstacle];
        derniereVoieObstacle = lane;

        objets.push({
            type,
            lane,
            z: 1.05,
            touche: false
        });

    }


    function ajouterPieces() {

        const lane = entierAleatoire(0, 2);

        const nombre = entierAleatoire(3, 5);

        for (let i = 0; i < nombre; i++) {

            objets.push({
                type: "piece",
                lane,
                voieAffichee: lane,
                z: 1.05 + i * 0.13,
                touche: false
            });

        }

    }


    function ajouterBonus() {

        const lane = entierAleatoire(0, 2);

        const type = Math.random() < 0.5
            ? "bouclier"
            : "aimant";

        objets.push({
            type,
            lane,
            z: 1.05,
            touche: false
        });

    }


    /* =====================================================
       13. DÉPLACEMENT DU JOUEUR
    ===================================================== */

    function changerVoie(direction) {

        if (!actif || enPause || termine) return;

        voieCible = Math.max(
            0,
            Math.min(2, voieCible + direction)
        );

    }


    function sauter() {

        if (!actif || enPause || termine) return;

        if (tempsSaut <= 0 && tempsGlissade <= 0) {

            tempsSaut = 0.85;

            derniereAction = performance.now();

            jouerSon(700, 0.06);

        }

    }


    function glisser() {

        if (!actif || enPause || termine) return;

        if (tempsGlissade <= 0 && tempsSaut <= 0) {

            tempsGlissade = 0.7;

            derniereAction = performance.now();

            jouerSon(350, 0.06);

        }

    }


    /* =====================================================
       14. COLLISIONS
    ===================================================== */

    function collisionObstacle(objet) {

        if (objet.lane !== Math.round(joueur.x)) return false;

        if (objet.z > 0.12 || objet.z < 0.035) return false;

        if (objet.type === "barriere") {
            return tempsSaut <= 0;
        }

        if (objet.type === "poutre") {
            return tempsGlissade <= 0;
        }

        return true;

    }


    function collisionPiece(objet) {

        const difference = Math.abs(objet.lane - joueur.x);

        return objet.z < 0.12 &&
            objet.z > 0.025 &&
            difference < 0.65;

    }


    function traiterCollision(objet) {

        if (objet.touche) return;

        objet.touche = true;

        if (objet.type === "piece") {

            pieces++;
            score += 10;

            jouerSon(900, 0.07);

            return;

        }

        if (objet.type === "bouclier") {

            tempsBouclier = 8;

            jouerSon(1100, 0.15);

            return;

        }

        if (objet.type === "aimant") {

            tempsAimant = 8;

            jouerSon(1000, 0.15);

            return;

        }

        if (collisionObstacle(objet)) {

            if (tempsBouclier > 0 || invincible > 0) {

                tempsBouclier = 0;
                invincible = 1.2;

                jouerSon(250, 0.12);

                secousse = 8;

                return;

            }

            terminerPartie();

        }

    }


    /* =====================================================
       15. MISE À JOUR DU JEU
    ===================================================== */

    function mettreAJour(dt) {

        if (!actif || enPause || termine) return;

        joueur.animation += dt;

        // Progression

        vitesse = Math.min(0.85, vitesse + dt * 0.006);

        distance += vitesse * dt * 18;

        score += vitesse * dt * 18;

        // Déplacement progressif entre les voies

        joueur.x += (voieCible - joueur.x) * Math.min(1, dt * 12);

        voie = voieCible;

        // Actions temporaires

        tempsSaut = Math.max(0, tempsSaut - dt);
        tempsGlissade = Math.max(0, tempsGlissade - dt);

        tempsBouclier = Math.max(0, tempsBouclier - dt);
        tempsAimant = Math.max(0, tempsAimant - dt);

        invincible = Math.max(0, invincible - dt);

        secousse = Math.max(0, secousse - dt * 25);

        // Apparition des objets

        tempsApparition -= dt;

        if (tempsApparition <= 0) {

            const hasard = Math.random();

            if (hasard < 0.48) {
                ajouterPieces();
            } else if (hasard < 0.9) {
                ajouterObstacle();
            } else {
                ajouterBonus();
            }

            tempsApparition = aleatoire(1.05, 1.35) /
                (vitesse / 0.34);

        }

        // Déplacement des objets

        objets.forEach(objet => {

            objet.z -= vitesse * dt;

            if (objet.touche) return;

            if (objet.type === "piece") {

                if (tempsAimant > 0 && objet.z < 0.45) {

                    if (Math.abs(objet.lane - joueur.x) <= 1) {
                        objet.lane = Math.round(joueur.x);
                    }

                }

                if (objet.voieAffichee !== objet.lane) {
                    const ecart = objet.lane - objet.voieAffichee;
                    const pas = Math.min(Math.abs(ecart), dt * 5);
                    objet.voieAffichee += ecart > 0 ? pas : -pas;
                }

                if (collisionPiece(objet)) {
                    traiterCollision(objet);
                }

            } else if (objet.z <= 0.12) {

                traiterCollision(objet);

            }

        });

        // Nettoyage

        let nombreConserve = 0;
        for (const objet of objets) {
            if (objet.z > -0.1 && !objet.touche) {
                objets[nombreConserve++] = objet;
            }
        }
        objets.length = nombreConserve;

        mettreAJourHUD();

    }


    /* =====================================================
       16. BOUCLE D'ANIMATION
    ===================================================== */

    function boucle(temps) {

        if (!actif || enPause || termine) {
            animationId = null;
            return;
        }

        if (!dernierTemps) {
            dernierTemps = temps;
        }

        const dt = Math.min(
            (temps - dernierTemps) / 1000,
            0.035
        );

        dernierTemps = temps;

        mettreAJour(dt);
        dessiner();

        animationId = requestAnimationFrame(boucle);

    }


    function lancerBoucle() {

        if (animationId !== null) return;

        dernierTemps = 0;

        animationId = requestAnimationFrame(boucle);

    }


    function arreterBoucle() {

        if (animationId !== null) {

            cancelAnimationFrame(animationId);

            animationId = null;

        }

    }


    /* =====================================================
       17. DÉMARRER UNE PARTIE
    ===================================================== */

    function demarrerPartie() {

        arreterBoucle();

        actif = true;
        enPause = false;
        termine = false;

        score = 0;
        pieces = 0;
        distance = 0;

        vitesse = 0.34;
        tempsApparition = 0.7;
        derniereVoieObstacle = 1;
        dernierTypeObstacle = -1;

        objets = [];

        voie = 1;
        voieCible = 1;
        joueur.x = 1;

        joueur.animation = 0;

        tempsSaut = 0;
        tempsGlissade = 0;

        tempsBouclier = 0;
        tempsAimant = 0;

        invincible = 0;
        secousse = 0;

        elements.demarrage.hidden = true;
        elements.fin.hidden = true;

        mettreAJourHUD();

        if (typeof window.activerPauseJeu === "function") {
            window.activerPauseJeu("nini-rush");
        }

        dessiner();

        lancerBoucle();

    }


    /* =====================================================
       18. FIN DE PARTIE
    ===================================================== */

    function terminerPartie() {

        if (termine) return;

        termine = true;
        actif = false;

        arreterBoucle();

        sauvegarderRecord();

        const scoreFinal = Math.floor(score);
        const distanceFinale = Math.floor(distance);

        elements.scoreFinal.textContent =
            scoreFinal.toLocaleString("fr-FR");

        elements.piecesFinal.textContent =
            pieces.toLocaleString("fr-FR");

        elements.distanceFinale.textContent =
            distanceFinale + " m";

        elements.messageFin.textContent =
            scoreFinal >= record
                ? "Nouveau record ! Bien joué Nini !"
                : "Bien joué ! Tu peux tenter de battre ton record.";

        elements.fin.hidden = false;

        if (typeof window.desactiverPauseJeu === "function") {
            window.desactiverPauseJeu();
        }

        jouerSon(180, 0.3);

    }


    /* =====================================================
       19. PAUSE ET REPRISE
    ===================================================== */

    function pausePartie() {

        if (!actif || termine) return;

        enPause = true;

        arreterBoucle();

    }


    function reprendrePartie() {

        if (!actif || termine) return;

        enPause = false;

        lancerBoucle();

    }


    function arreterPartie() {

        actif = false;
        enPause = false;

        arreterBoucle();

        objets = [];

        if (typeof window.desactiverPauseJeu === "function") {
            window.desactiverPauseJeu();
        }

    }

    function repriseNavigation() {

        if (actif && enPause) {
            reprendrePartie();
        } else if (!actif && !termine) {
            elements.demarrage.hidden = false;
            elements.fin.hidden = true;
        }

    }



/* =====================================================
   20. COMMANDES CLAVIER ET MENU PAUSE
===================================================== */

window.addEventListener("keydown", evenement => {

    if (
        window.obtenirJeuActuelNini &&
        window.obtenirJeuActuelNini() !== "nini-rush"
    ) {
        return;
    }

    // MENU PAUSE AVEC ECHAP

    if (evenement.key === "Escape") {

        evenement.preventDefault();

        if (!actif || termine) return;

        if (enPause) {

            if (typeof window.reprendreJeuNini === "function") {
                window.reprendreJeuNini();
            } else {
                reprendrePartie();
            }

        } else {

            if (typeof window.mettreEnPauseNini === "function") {
                window.mettreEnPauseNini();
            }

        }

        return;
    }

    if (evenement.repeat) return;

    if (!actif || enPause || termine) return;

    switch (evenement.key.toLowerCase()) {

        case "arrowleft":
        case "q":
        case "a":
            evenement.preventDefault();
            changerVoie(-1);
            break;

        case "arrowright":
        case "d":
            evenement.preventDefault();
            changerVoie(1);
            break;

        case "arrowup":
        case " ":
        case "w":
        case "z":
            evenement.preventDefault();
            sauter();
            break;

        case "arrowdown":
        case "s":
            evenement.preventDefault();
            glisser();
            break;

    }

});



    /* =====================================================
       21. COMMANDES TACTILES
    ===================================================== */

    function actionBouton(element, action) {

        if (!element) return;

        element.addEventListener("pointerdown", evenement => {

            evenement.preventDefault();

            action();

        });

    }


    actionBouton(elements.gauche, () => changerVoie(-1));
    actionBouton(elements.droite, () => changerVoie(1));
    actionBouton(elements.saut, sauter);
    actionBouton(elements.glisse, glisser);


    /* =====================================================
       22. GLISSEMENT SUR LE CANVAS
    ===================================================== */

    let toucheX = 0;
    let toucheY = 0;

    canvas.addEventListener("pointerdown", evenement => {

        toucheX = evenement.clientX;
        toucheY = evenement.clientY;

    });

    canvas.addEventListener("pointerup", evenement => {

        if (!actif || enPause || termine) return;

        const dx = evenement.clientX - toucheX;
        const dy = evenement.clientY - toucheY;

        if (Math.abs(dx) > Math.abs(dy)) {

            if (dx > 25) changerVoie(1);
            else if (dx < -25) changerVoie(-1);

        } else {

            if (dy < -25) sauter();
            else if (dy > 25) glisser();

        }

    });


    /* =====================================================
       23. BOUTONS
    ===================================================== */

    elements.boutonDemarrer.addEventListener(
        "click",
        demarrerPartie
    );

    elements.boutonRejouer.addEventListener(
        "click",
        demarrerPartie
    );


    /* =====================================================
       24. GESTION DU SON COMMUN
    ===================================================== */

    window.addEventListener("nini:son-change", evenement => {

        sonActif = evenement.detail.actif;

    });

    if (typeof window.obtenirEtatSonNini === "function") {
        sonActif = window.obtenirEtatSonNini();
    }


    /* =====================================================
       25. INTÉGRATION NAVIGATION COMMUNE
    ===================================================== */

if (typeof window.enregistrerPauseJeu === "function") {

    window.enregistrerPauseJeu("nini-rush", {

        pause: pausePartie,

        reprise: reprendrePartie,

        recommencer: demarrerPartie,

        commandes: () =>
            "← / Q / A : Aller à gauche\n" +
            "→ / D : Aller à droite\n" +
            "↑ / Z / W / ESPACE : Sauter\n" +
            "↓ / S : Glisser\n" +
            "ÉCHAP : Ouvrir ou fermer le menu pause\n" +
            "Sur mobile : boutons ou glissements sur l'écran."

    });

}

if (typeof window.enregistrerArretJeu === "function") {
    window.enregistrerArretJeu("nini-rush", arreterPartie);
}

if (typeof window.enregistrerRepriseJeu === "function") {
    window.enregistrerRepriseJeu("nini-rush", repriseNavigation);
}

    /* =====================================================
       26. INITIALISATION
    ===================================================== */

    chargerRecord();

    redimensionner();

    mettreAJourHUD();

    dessiner();

    console.log("Nini Rush : jeu initialisé.");

})();






