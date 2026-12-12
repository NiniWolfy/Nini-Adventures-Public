(function () {
    const bouton = document.getElementById('btn-projet');
    const panneau = document.getElementById('panneau-projet');
    const fermer = document.getElementById('projet-fermer');
    if (!bouton || !panneau || !fermer) return;

    const texte = panneau.querySelector('.projet-texte');

    function ouvrir() {
        panneau.hidden = false;
        texte.scrollTop = 0;
        fermer.focus({ preventScroll: true });
    }

    function fermerPanneau() {
        panneau.hidden = true;
        bouton.focus({ preventScroll: true });
    }

    bouton.addEventListener('click', ouvrir);
    fermer.addEventListener('click', fermerPanneau);
    panneau.addEventListener('click', (e) => { if (e.target === panneau) fermerPanneau(); });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !panneau.hidden) fermerPanneau();
    });
})();
