
/* ============================================================
   NINI ADVENTURES
   NAVIGATION-JEUX.JS
   VERSION RENFORCÉE + NINI RYTHM

   Jeux compatibles :
   - Nini Bubulles
   - Nini Jump
   - Nini Tetris
   - Nini Rush
   - Nini Rythm

   Fonctionnalités :
   - Navigation entre les jeux
   - Initialisation sécurisée
   - Actualisation des sections
   - Pause et reprise communes
   - Recommencer une partie
   - Gestion du son
   - Affichage des commandes
   - Retour à l'accueil
   - Sauvegarde des records
   - Suppression individuelle des sauvegardes
   - Suppression des progressions ET des records
   - Compatibilité avec les scripts des jeux
   - Gestion des sections manquantes
   - Protection contre les doubles initialisations
   - Gestion sécurisée des callbacks
   - Préparation de Nini Rythm
============================================================ */

(() => {

    "use strict";


    /* ============================================================
       0. PROTECTION CONTRE LES DOUBLES INITIALISATIONS
    ============================================================ */

    if (window.NiniNavigationJeux) {

        console.warn(
            "Nini Adventures : navigation déjà initialisée."
        );

        return;

    }


    /* ============================================================
       1. CONFIGURATION
    ============================================================ */

    const CLE_SON = "niniAdventuresSon";


    const SECTIONS = {

        accueil: "accueil",

        bubulle: "selection-niveaux",
        jeuBubulle: "jeu",


        tetris: "jeu-tetris",

        rush: "jeu-rush",

        jump: "jeu-jump",






    };


    /*
       Chaque jeu possède :

       - son nom
       - sa section
       - sa zone de pause
       - ses clés de sauvegarde

       IMPORTANT :
       Les clés doivent correspondre à celles utilisées
       par les scripts des jeux.
    */

    const JEUX = {

        "eclate-bulles": {

            nom: "Nini Bubulles",

            section: "bubulle",

            zonePause: "jeuBubulle",

            sauvegardes: [
                "niniBubullesProgression",
                "niniBubullesPartie-v1"
            ]

        },


        "nini-jump": {

            nom: "Nini Jump",

            section: "jump",

            zonePause: "jump",

            sauvegardes: [
                "nini-jump-progression-v4",
                "nini-jump-record"
            ]

        },


        "nini-tetris": {

            nom: "Nini Tetris",

            section: "tetris",

            zonePause: "tetris",

            sauvegardes: [
                "nini-tetris-record",
                "nini-tetris-partie"
            ]

        },




        "nini-rush": {

            nom: "Nini Rush",

            section: "rush",

            zonePause: "rush-pause-zone",

            sauvegardes: [
                "niniRushRecord"
            ]

        },


    };


    /* ============================================================
       2. VARIABLES
    ============================================================ */

    let sectionsNini = {};

    let jeuActuel = null;

    let jeuEnPause = false;

    let pauseActive = false;

    let interfacePause = null;

    let zoneInterfacePause = null;

    let navigationInitialisee = false;

    let sonActif = true;


    const arretsJeuxNini = {};

    const reprisesJeuxNini = {};

    const fonctionsPauseNini = {};


    /* ============================================================
       3. CHARGEMENT DES PRÉFÉRENCES SONORES
    ============================================================ */

    try {

        sonActif =
            localStorage.getItem(CLE_SON) !== "false";

    } catch (erreur) {

        console.warn(
            "Nini Adventures : impossible de charger les préférences sonores.",
            erreur
        );

    }


    /* ============================================================
       4. OUTILS
    ============================================================ */

    function obtenirSection(id) {

        return document.getElementById(id);

    }


    function appelerFonction(fonction, nom, action) {

        if (typeof fonction !== "function") {

            return false;

        }

        try {

            fonction();

            return true;

        } catch (erreur) {

            console.error(
                `Nini Adventures : erreur ${action} pour ${nom} :`,
                erreur
            );

            return false;

        }

    }


    function obtenirConfigurationJeu(nom) {

        return JEUX[nom] || null;

    }


    function actualiserSectionsNini() {

        Object.entries(SECTIONS).forEach(
            ([nom, id]) => {

                sectionsNini[nom] =
                    obtenirSection(id);

            }
        );

        return sectionsNini;

    }


    function obtenirZoneJeu(nom) {

        const configuration =
            obtenirConfigurationJeu(nom);

        if (!configuration) {

            return null;

        }

        actualiserSectionsNini();

        return (
            obtenirSection(configuration.zonePause) ||
            sectionsNini[configuration.zonePause] ||
            null
        );

    }


    function obtenirNomAfficheJeu(nom) {

        const configuration =
            obtenirConfigurationJeu(nom);

        return configuration
            ? configuration.nom
            : nom;

    }


    function declencherEvenementNini(nom, detail = {}) {

        document.dispatchEvent(
            new CustomEvent(nom, {
                detail
            })
        );

    }


    /* ============================================================
       5. INITIALISATION DES SECTIONS
    ============================================================ */

    function initialiserSectionsNini() {

        actualiserSectionsNini();


        injecterStylePause();


        navigationInitialisee = true;


        console.log(
            "Nini Adventures : navigation initialisée."
        );


        verifierSectionsNini();


        afficherSection(sectionsNini.accueil);


        injecterBoutonsProgression();

    }


    function verifierSectionsNini() {

        Object.entries(sectionsNini).forEach(
            ([nom, section]) => {

                if (!section) {

                    console.warn(
                        `Nini Adventures : section "${nom}" introuvable.`
                    );

                }

            }
        );

    }


    function initialiserNavigationNini() {

        if (navigationInitialisee) {

            return;

        }

        initialiserSectionsNini();

    }


    /* ============================================================
       6. BOUTONS DE SUPPRESSION DES SAUVEGARDES
    ============================================================ */

    function trouverNomJeuDansCarte(carte) {

        if (!carte) {

            return null;

        }


        const elements = [

            carte,

            ...carte.querySelectorAll("[onclick]")

        ];


        for (const element of elements) {

            const onclick =
                element.getAttribute("onclick") || "";


            const correspondance = onclick.match(
                /ouvrirJeu\(\s*(['"])([^'"]+)\1\s*\)/
            );


            if (correspondance) {

                return correspondance[2];

            }

        }


        const nomData = carte.dataset.jeu;


        if (nomData && JEUX[nomData]) {

            return nomData;

        }


        return null;

    }


    function injecterBoutonsProgression() {

        const cartes =
            document.querySelectorAll(".carte-jeu");


        cartes.forEach(carte => {

            const nomJeu =
                trouverNomJeuDansCarte(carte);


            if (!nomJeu) {

                return;

            }


            const configuration =
                obtenirConfigurationJeu(nomJeu);


            if (!configuration) {

                return;

            }


            if (
                carte.querySelector(
                    ".nini-supprimer-progression"
                )
            ) {

                return;

            }


            const bouton =
                document.createElement("button");


            bouton.type = "button";

            bouton.className =
                "nini-supprimer-progression";

            bouton.textContent =
                "🗑 Supprimer la sauvegarde";


            bouton.setAttribute(
                "aria-label",
                `Supprimer les sauvegardes de ${configuration.nom}`
            );


            bouton.addEventListener("click", evenement => {

                evenement.preventDefault();

                evenement.stopPropagation();

                supprimerProgressionJeu(nomJeu);

            });


            carte.appendChild(bouton);

        });

    }


    /* ============================================================
       7. SUPPRIMER LES SAUVEGARDES D'UN JEU
    ============================================================ */

    function supprimerProgressionJeu(nomJeu) {

        const configuration =
            obtenirConfigurationJeu(nomJeu);


        if (!configuration) {

            console.error(
                "Nini Adventures : impossible de trouver ce jeu."
            );

            return false;

        }


        const nomAffiche =
            configuration.nom;


        const cles =
            configuration.sauvegardes || [];


        if (cles.length === 0) {

            alert(
                `${nomAffiche} ne possède aucune sauvegarde enregistrée.`
            );

            return false;

        }


        const confirmation = window.confirm(

            `Voulez-vous vraiment supprimer les sauvegardes de ${nomAffiche} ?\n\n` +

            "Cette action supprimera les données de progression et les records enregistrés pour ce jeu.\n\n" +

            "Les sauvegardes des autres jeux et les paramètres généraux seront conservés.\n\n" +

            "Cette action est irréversible."

        );


        if (!confirmation) {

            return false;

        }


        try {

            cles.forEach(cle => {

                localStorage.removeItem(cle);

            });


            console.log(
                `Nini Adventures : sauvegardes supprimées pour ${nomAffiche}.`,
                cles
            );


            alert(
                `Les sauvegardes de ${nomAffiche} ont bien été supprimées !`
            );


            window.location.reload();


            return true;

        } catch (erreur) {

            console.error(
                `Nini Adventures : impossible de supprimer les sauvegardes de ${nomAffiche} :`,
                erreur
            );


            alert(
                "Une erreur est survenue pendant la suppression des sauvegardes."
            );


            return false;

        }

    }


    /* ============================================================
       8. ENREGISTRER L'ARRÊT D'UN JEU
    ============================================================ */

    function enregistrerArretJeu(nom, fonction) {

        if (!JEUX[nom]) {

            console.warn(
                `Nini Adventures : jeu inconnu pour l'arrêt : ${nom}.`
            );

            return false;

        }


        if (typeof fonction !== "function") {

            console.warn(
                `Nini Adventures : fonction d'arrêt invalide pour ${nom}.`
            );

            return false;

        }


        arretsJeuxNini[nom] = fonction;


        console.log(
            `Nini Adventures : arrêt enregistré pour ${nom}.`
        );


        return true;

    }


    /* ============================================================
       9. ENREGISTRER LA REPRISE D'UN JEU
    ============================================================ */

    function enregistrerRepriseJeu(nom, fonction) {

        if (!JEUX[nom]) {

            console.warn(
                `Nini Adventures : jeu inconnu pour la reprise : ${nom}.`
            );

            return false;

        }


        if (typeof fonction !== "function") {

            console.warn(
                `Nini Adventures : fonction de reprise invalide pour ${nom}.`
            );

            return false;

        }


        reprisesJeuxNini[nom] = fonction;


        console.log(
            `Nini Adventures : reprise enregistrée pour ${nom}.`
        );


        return true;

    }


    /* ============================================================
       10. ENREGISTRER LES FONCTIONS DE PAUSE
    ============================================================ */

    function enregistrerPauseJeu(nom, fonctions = {}) {

        if (!JEUX[nom]) {

            console.warn(
                `Nini Adventures : jeu inconnu pour la pause : ${nom}.`
            );

            return false;

        }


        fonctionsPauseNini[nom] = {

            pause:
                typeof fonctions.pause === "function"
                    ? fonctions.pause
                    : null,

            reprise:
                typeof fonctions.reprise === "function"
                    ? fonctions.reprise
                    : null,

            recommencer:
                typeof fonctions.recommencer === "function"
                    ? fonctions.recommencer
                    : null,

            sauvegarder:
                typeof fonctions.sauvegarder === "function"
                    ? fonctions.sauvegarder
                    : null,

            commandes:
                fonctions.commandes ?? null

        };


        console.log(
            `Nini Adventures : commandes de pause enregistrées pour ${nom}.`
        );


        return true;

    }


    /* ============================================================
       11. MASQUER LES SECTIONS
    ============================================================ */

    function masquerToutesLesSections() {

        actualiserSectionsNini();


        Object.values(sectionsNini).forEach(section => {

            if (section) {

                section.hidden = true;

                section.classList.remove("active");

            }

        });

    }


    /* ============================================================
       12. AFFICHER UNE SECTION
    ============================================================ */

    function afficherSection(section) {

        actualiserSectionsNini();


        if (typeof section === "string") {

            const nomSection = section;

            section =
                sectionsNini[nomSection] ||
                obtenirSection(nomSection);

        }


        masquerToutesLesSections();


        if (!section) {

            console.error(
                "Nini Adventures : impossible d'afficher la section demandée."
            );

            return false;

        }


        section.hidden = false;

        section.classList.add("active");


        return true;

    }


    /* ============================================================
       13. ARRÊTER LE JEU ACTUEL
    ============================================================ */

    function arreterJeuActuel() {

        const ancienJeu =
            jeuActuel;


        fermerInterfacePause();


        if (!ancienJeu) {

            return;

        }


        const fonction =
            arretsJeuxNini[ancienJeu];


        if (typeof fonction === "function") {

            appelerFonction(
                fonction,
                ancienJeu,
                "arrêt"
            );

        }


        jeuEnPause = false;

        pauseActive = false;


        declencherEvenementNini(
            "nini:jeu-arrete",
            {
                jeu: ancienJeu
            }
        );

    }


    /* ============================================================
       14. OUVRIR UN JEU
    ============================================================ */

    function ouvrirJeu(nom) {

        if (!navigationInitialisee) {

            initialiserNavigationNini();

        }


        actualiserSectionsNini();


        const configuration =
            obtenirConfigurationJeu(nom);


        if (!configuration) {

            console.error(
                "Nini Adventures : jeu inconnu :",
                nom
            );

            return false;

        }


        const section =
            sectionsNini[configuration.section];


        if (!section) {

            console.error(
                `Nini Adventures : section du jeu "${nom}" introuvable.`
            );

            return false;

        }


        if (jeuActuel === nom) {

            return true;

        }


        arreterJeuActuel();


        jeuActuel = nom;


        afficherSection(section);


        const reprise =
            reprisesJeuxNini[nom];


        if (typeof reprise === "function") {

            appelerFonction(
                reprise,
                nom,
                "ouverture"
            );

        } else {

            console.warn(
                `Nini Adventures : aucune fonction de démarrage enregistrée pour ${nom}.`
            );

        }


        declencherEvenementNini(
            "nini:jeu-ouvert",
            {
                jeu: nom,
                nom: configuration.nom
            }
        );


        return true;

    }


    /* ============================================================
       15. ACTIVER L'INTERFACE DE PAUSE
    ============================================================ */

    function activerPauseJeu(nom, zone = null) {

        if (nom !== jeuActuel) {

            console.warn(
                "Nini Adventures : impossible d'activer la pause, jeu inactif."
            );

            return false;

        }


        if (interfacePause) {

            fermerInterfacePause();

        }


        if (typeof zone === "string") {

            zoneInterfacePause =
                obtenirSection(zone);

        } else {

            zoneInterfacePause =
                zone || obtenirZoneJeu(nom);

        }


        if (!zoneInterfacePause) {

            console.error(
                `Nini Adventures : zone de pause introuvable pour ${nom}.`
            );

            return false;

        }


        const position = window.getComputedStyle(
            zoneInterfacePause
        ).position;


        if (position === "static") {

            zoneInterfacePause.style.position = "relative";

        }


        pauseActive = true;

        jeuEnPause = false;


        creerInterfacePause();


        return true;

    }


    /* ============================================================
       16. CRÉER L'INTERFACE DE PAUSE
    ============================================================ */

    function creerInterfacePause() {

        if (!zoneInterfacePause) {

            return;

        }


        if (interfacePause) {

            interfacePause.remove();

        }


        interfacePause =
            document.createElement("div");


        interfacePause.className =
            "nini-interface-pause";


        interfacePause.innerHTML = `

            <div class="nini-commandes-haut">

                <button
                    class="nini-bouton-son"
                    type="button"
                    aria-label="Activer ou désactiver le son"
                    title="Son"
                    aria-pressed="${sonActif}"
                >${sonActif ? "🔊" : "🔇"}</button>

                <button
                    class="nini-bouton-pause"
                    type="button"
                    aria-label="Mettre le jeu en pause"
                    title="Pause"
                >Ⅱ</button>

            </div>


            <div class="nini-menu-pause" hidden>

                <div class="nini-menu-pause-contenu">

                    <h2>⏸️ Jeu en pause</h2>

                    <p>Ta partie est suspendue.</p>

                    <button class="nini-reprendre" type="button">
                        ▶ Reprendre
                    </button>

                    <button class="nini-recommencer" type="button">
                        ↻ Recommencer
                    </button>

                    <button class="nini-sauvegarder" type="button" hidden>
                        💾 Sauvegarder la partie
                    </button>

                    <button class="nini-commandes" type="button">
                        ⌨ Commandes
                    </button>

                    <button class="nini-accueil" type="button">
                        ⌂ Retour à l'accueil
                    </button>

                    <div class="nini-affichage-commandes" hidden></div>

                </div>

            </div>

        `;


        zoneInterfacePause.appendChild(interfacePause);


        interfacePause
            .querySelector(".nini-bouton-pause")
            .addEventListener("click", () => mettreEnPause());


        interfacePause
            .querySelector(".nini-bouton-son")
            .addEventListener("click", basculerSon);


        interfacePause
            .querySelector(".nini-reprendre")
            .addEventListener("click", () => reprendreJeu());


        interfacePause
            .querySelector(".nini-recommencer")
            .addEventListener("click", () => recommencerJeu());


        const boutonSauvegarde =
            interfacePause.querySelector(".nini-sauvegarder");


        if (
            fonctionsPauseNini[jeuActuel]?.sauvegarder &&
            boutonSauvegarde
        ) {

            boutonSauvegarde.hidden = false;

            boutonSauvegarde.addEventListener(
                "click",
                sauvegarderPartie
            );

        }


        interfacePause
            .querySelector(".nini-commandes")
            .addEventListener("click", afficherCommandes);


        interfacePause
            .querySelector(".nini-accueil")
            .addEventListener("click", retourAccueil);

    }


    /* ============================================================
       17. METTRE EN PAUSE
    ============================================================ */

    function mettreEnPause(nom = jeuActuel) {

        if (
            !pauseActive ||
            jeuEnPause ||
            nom !== jeuActuel
        ) {

            return false;

        }


        const fonctions =
            fonctionsPauseNini[jeuActuel];


        if (
            !fonctions ||
            typeof fonctions.pause !== "function"
        ) {

            console.warn(
                `Nini Adventures : pause non enregistrée pour ${jeuActuel}.`
            );

            return false;

        }


        if (!appelerFonction(
            fonctions.pause,
            jeuActuel,
            "pause"
        )) {

            return false;

        }


        jeuEnPause = true;


        const menu =
            interfacePause?.querySelector(
                ".nini-menu-pause"
            );


        if (menu) {

            menu.hidden = false;

            const texte =
                menu.querySelector(".nini-menu-pause-contenu p");

            if (texte) {

                texte.textContent = "Ta partie est suspendue.";

            }

        }


        declencherEvenementNini(
            "nini:jeu-pause",
            {
                jeu: jeuActuel
            }
        );


        return true;

    }


    /* ============================================================
       18. REPRENDRE LE JEU
    ============================================================ */

    function reprendreJeu(nom = jeuActuel) {

        if (
            !jeuEnPause ||
            nom !== jeuActuel
        ) {

            return false;

        }


        const fonctions =
            fonctionsPauseNini[jeuActuel];


        if (
            !fonctions ||
            typeof fonctions.reprise !== "function"
        ) {

            console.warn(
                `Nini Adventures : reprise non enregistrée pour ${jeuActuel}.`
            );

            return false;

        }


        if (!appelerFonction(
            fonctions.reprise,
            jeuActuel,
            "reprise"
        )) {

            return false;

        }


        jeuEnPause = false;


        const menu =
            interfacePause?.querySelector(
                ".nini-menu-pause"
            );


        if (menu) {

            menu.hidden = true;

        }


        declencherEvenementNini(
            "nini:jeu-reprise",
            {
                jeu: jeuActuel
            }
        );


        return true;

    }


    /* ============================================================
       19. RECOMMENCER LE JEU
    ============================================================ */

    function recommencerJeu(nom = jeuActuel) {

        if (!nom || nom !== jeuActuel) {

            return false;

        }


        const fonctions =
            fonctionsPauseNini[jeuActuel];


        if (
            !fonctions ||
            typeof fonctions.recommencer !== "function"
        ) {

            console.warn(
                `Nini Adventures : redémarrage non enregistré pour ${jeuActuel}.`
            );

            return false;

        }


        const fonction =
            fonctions.recommencer;


        fermerInterfacePause();


        const resultat = appelerFonction(
            fonction,
            jeuActuel,
            "redémarrage"
        );


        if (resultat) {

            declencherEvenementNini(
                "nini:jeu-recommence",
                {
                    jeu: jeuActuel
                }
            );

        }


        return resultat;

    }


    function sauvegarderPartie() {

        const fonction =
            fonctionsPauseNini[jeuActuel]?.sauvegarder;


        const message =
            interfacePause?.querySelector(
                ".nini-menu-pause-contenu p"
            );


        if (!fonction || !message) {

            return false;

        }


        let reussi = false;

        let resultat;

        try {

            resultat = fonction();

            reussi = resultat !== false && typeof resultat !== "string";

        } catch (erreur) {

            console.error(
                `Nini Adventures : erreur sauvegarde pour ${jeuActuel} :`,
                erreur
            );

        }


        message.textContent = reussi
            ? "Partie sauvegardée !"
            : typeof resultat === "string"
                ? resultat
                : "Impossible de sauvegarder la partie.";


        return reussi;

    }


    /* ============================================================
       20. AFFICHER LES COMMANDES
    ============================================================ */

    function afficherCommandes() {

        const fonctions =
            fonctionsPauseNini[jeuActuel];


        const affichage =
            interfacePause?.querySelector(
                ".nini-affichage-commandes"
            );


        if (!affichage) {

            return;

        }


        if (!affichage.hidden) {

            affichage.hidden = true;

            return;

        }


        let contenu =
            "Commandes non renseignées.";


        if (fonctions) {

            try {

                if (typeof fonctions.commandes === "function") {

                    contenu = fonctions.commandes();

                } else if (typeof fonctions.commandes === "string") {

                    contenu = fonctions.commandes;

                } else if (Array.isArray(fonctions.commandes)) {

                    contenu = fonctions.commandes.map(commande => {

                        if (typeof commande === "string") {

                            return commande;

                        }

                        if (commande && typeof commande === "object") {

                            return `${commande.touche || ""} : ${commande.description || ""}`;

                        }

                        return "";

                    }).filter(Boolean).join("\n");

                }

            } catch (erreur) {

                console.error(
                    "Nini Adventures : erreur affichage commandes :",
                    erreur
                );

                contenu = "Impossible d'afficher les commandes.";

            }

        }


        affichage.textContent =
            String(contenu ?? "Commandes non renseignées.");


        affichage.hidden = false;

    }


    /* ============================================================
       21. GESTION DU SON
    ============================================================ */

    function basculerSon() {

        sonActif = !sonActif;


        try {

            localStorage.setItem(
                CLE_SON,
                String(sonActif)
            );

        } catch (erreur) {

            console.warn(
                "Nini Adventures : impossible de sauvegarder le son.",
                erreur
            );

        }


        const bouton =
            interfacePause?.querySelector(
                ".nini-bouton-son"
            );


        if (bouton) {

            bouton.textContent =
                sonActif ? "🔊" : "🔇";

            bouton.setAttribute(
                "aria-pressed",
                String(sonActif)
            );

        }


        window.dispatchEvent(
            new CustomEvent("nini:son-change", {

                detail: {

                    actif: sonActif

                }

            })
        );


        return sonActif;

    }


    function obtenirEtatSon() {

        return sonActif;

    }


    function definirEtatSon(actif) {

        const nouvelEtat = Boolean(actif);


        if (sonActif !== nouvelEtat) {

            sonActif = nouvelEtat;


            try {

                localStorage.setItem(
                    CLE_SON,
                    String(sonActif)
                );

            } catch (erreur) {

                console.warn(
                    "Nini Adventures : impossible de sauvegarder le son.",
                    erreur
                );

            }


            window.dispatchEvent(
                new CustomEvent("nini:son-change", {

                    detail: {

                        actif: sonActif

                    }

                })
            );

        }


        const bouton =
            interfacePause?.querySelector(
                ".nini-bouton-son"
            );


        if (bouton) {

            bouton.textContent =
                sonActif ? "🔊" : "🔇";

            bouton.setAttribute(
                "aria-pressed",
                String(sonActif)
            );

        }


        return sonActif;

    }


    /* ============================================================
       22. FERMER L'INTERFACE DE PAUSE
    ============================================================ */

    function fermerInterfacePause() {

        if (interfacePause) {

            interfacePause.remove();

        }


        interfacePause = null;

        zoneInterfacePause = null;

        pauseActive = false;

        jeuEnPause = false;

    }


    function desactiverPauseJeu(nom = jeuActuel) {

        if (nom && nom !== jeuActuel) {

            return false;

        }


        fermerInterfacePause();


        return true;

    }


    /* ============================================================
       23. ÉTAT DE LA NAVIGATION
    ============================================================ */

    function estEnPauseNini() {

        return jeuEnPause;

    }


    function obtenirJeuActuelNini() {

        return jeuActuel;

    }


    function estNavigationInitialiseeNini() {

        return navigationInitialisee;

    }


    /* ============================================================
       24. RETOUR À L'ACCUEIL
    ============================================================ */

    function retourAccueil() {

        arreterJeuActuel();


        jeuActuel = null;


        actualiserSectionsNini();


        afficherSection(
            sectionsNini.accueil
        );


        declencherEvenementNini(
            "nini:retour-accueil"
        );


        return true;

    }


    /* ============================================================
       25. RECORDS
    ============================================================ */

    function chargerRecordJeu(cle) {

        try {

            const valeur =
                localStorage.getItem(cle);


            if (valeur === null) {

                return 0;

            }


            const record =
                Number(valeur);


            return Number.isFinite(record)
                ? record
                : 0;


        } catch (erreur) {

            console.warn(
                "Nini Adventures : erreur de chargement du record.",
                erreur
            );

            return 0;

        }

    }


    function sauvegarderRecordJeu(cle, score) {

        try {

            const nouveauScore =
                Number(score);


            if (!Number.isFinite(nouveauScore)) {

                return false;

            }


            const ancienRecord =
                chargerRecordJeu(cle);


            if (nouveauScore > ancienRecord) {

                localStorage.setItem(
                    cle,
                    String(nouveauScore)
                );


                return true;

            }


            return false;


        } catch (erreur) {

            console.warn(
                "Nini Adventures : erreur de sauvegarde du record.",
                erreur
            );

            return false;

        }

    }


    /* ============================================================
       26. STYLE DE L'INTERFACE
    ============================================================ */

    function injecterStylePause() {

        if (
            document.getElementById(
                "nini-style-pause"
            )
        ) {

            return;

        }


        const style =
            document.createElement("style");


        style.id =
            "nini-style-pause";


        style.textContent = `

            .nini-interface-pause {
                position: absolute;
                inset: 0;
                z-index: 9999;
                pointer-events: none;
                font-family: inherit;
                box-sizing: border-box;
            }

            .nini-interface-pause * ,
            .nini-interface-pause *::before,
            .nini-interface-pause *::after {
                box-sizing: border-box;
            }

            .nini-commandes-haut {
                position: absolute;
                top: 3px;
                right: 12px;
                display: flex;
                gap: 8px;
                pointer-events: auto;
            }

            .nini-interface-pause button {
                font: inherit;
                cursor: pointer;
                border: 0;
                border-radius: 12px;
                padding: 10px 16px;
                font-weight: bold;
                transition:
                    transform 0.15s,
                    filter 0.15s,
                    box-shadow 0.15s;
            }

            .nini-interface-pause button:hover {
                transform: scale(1.05);
                filter: brightness(1.12);
            }

            .nini-interface-pause button:focus-visible {
                outline: 3px solid #f5d6ff;
                outline-offset: 3px;
            }

            .nini-bouton-pause,
            .nini-bouton-son {
                color: white;
                width: 42px;
                height: 31px;
                min-width: 0;
                min-height: 0;
                margin: 0;
                padding: 0 !important;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-size: 18px;
                line-height: 1;
                border: 1.5px solid rgba(255, 255, 255, 0.75) !important;
                border-radius: 13px;
                background: linear-gradient(180deg, #a77be8, #7046a8);
                box-shadow: 0 0 13px rgba(167, 123, 232, 0.7);
                font-weight: 800;
            }

            .nini-menu-pause {
                position: absolute;
                inset: 0;
                display: flex;
                align-items: center;
                justify-content: center;
                background:
                    radial-gradient(ellipse at 50% 30%, rgba(84, 191, 224, 0.15), transparent 52%),
                    rgba(10, 10, 20, 0.82);
                backdrop-filter: blur(7px);
                pointer-events: auto;
            }

            .nini-menu-pause[hidden],
            .nini-affichage-commandes[hidden] {
                display: none !important;
            }

            .nini-menu-pause-contenu {
                width: min(90%, 380px);
                max-height: 85%;
                overflow-y: auto;
                padding: 24px;
                border-radius: 20px;
                text-align: center;
                color: white;
                background:
                    radial-gradient(ellipse at 50% 0%, rgba(104, 199, 224, 0.12), transparent 58%),
                    linear-gradient(145deg, #292b49, #211c3b 72%, #1d1935);
                border: 1px solid rgba(173, 220, 255, 0.3);
                box-shadow: 0 15px 50px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.08);
            }

            .nini-menu-pause-contenu h2 {
                margin: 0 0 10px;
                font-size: 26px;
                color: #e6f8ff;
                text-shadow: 0 0 16px rgba(104, 199, 224, 0.24);
            }

            .nini-menu-pause-contenu p {
                color: #d2d7e8;
                margin-bottom: 22px;
                line-height: 1.5;
            }

            .nini-menu-pause-contenu > button {
                display: block;
                width: 100%;
                min-height: 42px;
                margin: 10px 0;
                color: white;
                border: 1px solid rgba(255,255,255,0.16);
                border-radius: 12px;
                background: linear-gradient(135deg, #6251a2, #514b83);
                font-weight: 800;
            }

            .nini-menu-pause-contenu > .nini-reprendre {
                background: linear-gradient(135deg, #2e9b86, #26775f);
            }

            .nini-menu-pause-contenu > .nini-sauvegarder {
                background: linear-gradient(135deg, #3f78b8, #345c93);
            }

            .nini-menu-pause-contenu > .nini-sauvegarder[hidden] {
                display: none;
            }

            .nini-menu-pause-contenu > .nini-accueil {
                background: linear-gradient(135deg, #b95d78, #923e5a);
            }

            .nini-affichage-commandes {
                white-space: pre-line;
                margin-top: 16px;
                padding: 14px;
                border-radius: 12px;
                background: rgba(0,0,0,0.25);
                line-height: 1.8;
                text-align: left;
            }


            /* =================================================
               BOUTON DE SUPPRESSION SUR LES CARTES
            ================================================= */

            .nini-supprimer-progression {
                display: block;
                width: calc(100% - 20px);
                margin: 10px auto 14px;
                padding: 10px 12px;
                border: 1px solid rgba(255,255,255,0.15);
                border-radius: 10px;
                color: white;
                background: #9d394d;
                font: inherit;
                font-size: 13px;
                font-weight: bold;
                cursor: pointer;
                transition:
                    background 0.2s ease,
                    transform 0.2s ease,
                    opacity 0.2s ease;
            }

            .nini-supprimer-progression:hover:not(:disabled) {
                background: #c4475e;
                transform: translateY(-2px);
            }

            .nini-supprimer-progression:active:not(:disabled) {
                transform: scale(0.98);
            }

            .nini-supprimer-progression:disabled {
                color: rgba(255,255,255,0.55);
                background: rgba(100,100,115,0.45);
                border-color: rgba(255,255,255,0.08);
                cursor: not-allowed;
                opacity: 0.75;
            }


            /* =================================================
               RESPONSIVE
            ================================================= */

            @media (max-width: 600px) {

                .nini-commandes-haut {
                    top: 8px;
                    right: 8px;
                    gap: 6px;
                }

                .nini-interface-pause .nini-bouton-pause,
                .nini-interface-pause .nini-bouton-son {
                    width: 44px;
                    height: 36px;
                }

                .nini-menu-pause-contenu {
                    padding: 18px;
                }

                .nini-menu-pause-contenu h2 {
                    font-size: 21px;
                }

                .nini-menu-pause-contenu p {
                    margin-bottom: 16px;
                    font-size: 14px;
                }

                .nini-supprimer-progression {
                    font-size: 12px;
                    padding: 9px;
                }

            }

            @media (max-width: 600px) and (max-height: 700px) {

                .nini-menu-pause-contenu {
                    max-height: calc(100% - 12px);
                    padding: 12px;
                }

                .nini-menu-pause-contenu p {
                    margin-bottom: 8px;
                }

                .nini-menu-pause-contenu > button {
                    min-height: 38px;
                    margin: 5px 0;
                    padding: 6px 10px;
                }

                .nini-affichage-commandes {
                    margin-top: 10px;
                    padding: 10px;
                    line-height: 1.5;
                }

            }

            @media (prefers-reduced-motion: reduce) {

                .nini-interface-pause button,
                .nini-supprimer-progression {
                    transition: none;
                }

            }

        `;


        document.head.appendChild(style);

    }


    /* ============================================================
       27. API PUBLIQUE NINI ADVENTURES
    ============================================================ */

    const API = {

        SECTIONS,

        JEUX,


        ouvrirJeu,

        retourAccueil,

        afficherSection,


        enregistrerArretJeu,

        enregistrerRepriseJeu,

        enregistrerPauseJeu,


        activerPauseJeu,

        desactiverPauseJeu,

        mettreEnPauseNini: mettreEnPause,

        reprendreJeuNini: reprendreJeu,

        recommencerJeuNini: recommencerJeu,


        estEnPauseNini,

        obtenirJeuActuelNini,


        basculerSonNini: basculerSon,

        obtenirEtatSonNini: obtenirEtatSon,

        definirEtatSonNini: definirEtatSon,


        chargerRecordJeu,

        sauvegarderRecordJeu,


        supprimerProgressionJeuNini: supprimerProgressionJeu,


        estNavigationInitialiseeNini,

        initialiserNavigationNini

    };


    window.NiniNavigationJeux = API;


    /* ============================================================
       28. COMPATIBILITÉ AVEC LES ANCIENS SCRIPTS
    ============================================================ */

    window.ouvrirJeu =
        ouvrirJeu;


    window.retourAccueil =
        retourAccueil;


    window.enregistrerArretJeu =
        enregistrerArretJeu;


    window.enregistrerRepriseJeu =
        enregistrerRepriseJeu;


    window.enregistrerPauseJeu =
        enregistrerPauseJeu;


    window.activerPauseJeu =
        activerPauseJeu;


    window.desactiverPauseJeu =
        desactiverPauseJeu;


    window.mettreEnPauseNini =
        mettreEnPause;


    window.reprendreJeuNini =
        reprendreJeu;


    window.recommencerJeuNini =
        recommencerJeu;


    window.estEnPauseNini =
        estEnPauseNini;


    window.obtenirJeuActuelNini =
        obtenirJeuActuelNini;


    window.obtenirEtatSonNini =
        obtenirEtatSon;


    window.basculerSonNini =
        basculerSon;


    window.definirEtatSonNini =
        definirEtatSon;


    window.chargerRecordJeu =
        chargerRecordJeu;


    window.sauvegarderRecordJeu =
        sauvegarderRecordJeu;


    window.afficherSection =
        afficherSection;


    window.estNavigationInitialiseeNini =
        estNavigationInitialiseeNini;


    window.supprimerProgressionJeuNini =
        supprimerProgressionJeu;


    window.initialiserNavigationNini =
        initialiserNavigationNini;


    function initialiserCarrouselAccueil() {
        const grille = document.getElementById("nini-grille-jeux");
        const precedent = document.getElementById("nini-jeux-precedent");
        const suivant = document.getElementById("nini-jeux-suivant");

        if (!grille || !precedent || !suivant) return;
        if (grille.dataset.navigationInitialisee === "oui") return;

        grille.dataset.navigationInitialisee = "oui";

        function actualiserBoutons() {
            const maximum = Math.max(0, grille.scrollWidth - grille.clientWidth);
            const tolerance = 4;

            precedent.disabled = grille.scrollLeft <= tolerance;
            suivant.disabled = grille.scrollLeft >= maximum - tolerance;
        }

        function parcourir(direction) {
            const premiereCarte = grille.querySelector(".nini-carte");
            if (!premiereCarte) return;

            const style = window.getComputedStyle(grille);
            const espace = parseFloat(style.columnGap) || 0;
            const distance = premiereCarte.getBoundingClientRect().width + espace;
            const mouvementReduit = window.matchMedia &&
                window.matchMedia("(prefers-reduced-motion: reduce)").matches;

            grille.scrollBy({
                left: direction * distance,
                behavior: mouvementReduit ? "auto" : "smooth"
            });
        }

        precedent.addEventListener("click", () => parcourir(-1));
        suivant.addEventListener("click", () => parcourir(1));

        grille.addEventListener("scroll", actualiserBoutons, { passive: true });

        grille.addEventListener("keydown", evenement => {
            if (evenement.altKey || evenement.ctrlKey || evenement.metaKey) return;

            if (evenement.key === "ArrowLeft") {
                evenement.preventDefault();
                parcourir(-1);
            } else if (evenement.key === "ArrowRight") {
                evenement.preventDefault();
                parcourir(1);
            } else if (evenement.key === "Home") {
                evenement.preventDefault();
                grille.scrollTo({ left: 0, behavior: "smooth" });
            } else if (evenement.key === "End") {
                evenement.preventDefault();
                grille.scrollTo({
                    left: grille.scrollWidth,
                    behavior: "smooth"
                });
            }
        });

        grille.addEventListener("wheel", evenement => {
            const maximum = grille.scrollWidth - grille.clientWidth;
            if (maximum <= 0) return;

            const delta = Math.abs(evenement.deltaX) > Math.abs(evenement.deltaY)
                ? evenement.deltaX
                : evenement.deltaY;
            const positionSuivante = Math.max(
                0,
                Math.min(maximum, grille.scrollLeft + delta)
            );

            if (positionSuivante === grille.scrollLeft) return;

            evenement.preventDefault();
            grille.scrollLeft = positionSuivante;
        }, { passive: false });

        window.addEventListener("resize", actualiserBoutons, { passive: true });
        requestAnimationFrame(actualiserBoutons);
    }


    /* ============================================================
       29. INITIALISATION AUTOMATIQUE
    ============================================================ */

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            initialiserCarrouselAccueil,
            { once: true }
        );

        document.addEventListener(
            "DOMContentLoaded",
            initialiserNavigationNini,
            { once: true }
        );

    } else {

        initialiserCarrouselAccueil();
        initialiserNavigationNini();

    }


    console.log(
        "Nini Adventures : navigation, pause, records et sauvegardes initialisés."
    );


})();












