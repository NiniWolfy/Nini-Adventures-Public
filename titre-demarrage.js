(function () {
    const FONT = '"Luckiest Guy", "Arial Black", sans-serif';
    const mouvementReduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ecranDemarrage = document.getElementById('ecran-demarrage');

    const titres = [
        {
            canvas: document.getElementById('titre-canvas'),
            visible: () => !!ecranDemarrage && ecranDemarrage.style.display !== 'none',
            L: 720,
            H: 250,
            lignes: [['NINI', 78, 120, 0], ['ADVENTURES !', 180, 82, 1.2]],
            nbEtincelles: 14
        },
        {
            canvas: document.getElementById('titre-canvas-header'),
            visible: () => !ecranDemarrage || ecranDemarrage.style.display === 'none',
            L: 720,
            H: 100,
            lignes: [['NINI ADVENTURES !', 50, 66, 0]],
            nbEtincelles: 8
        }
    ].filter((t) => t.canvas);

    if (!titres.length) return;

    titres.forEach((t) => {
        t.ctx = t.canvas.getContext('2d');
        t.etincelles = Array.from({ length: t.nbEtincelles }, (_, i) => ({
            x: 30 + ((i * 53) % (t.L - 60)),
            y: 12 + ((i * 37) % (t.H - 24)),
            phase: i * 0.9,
            taille: 4 + (i % 4) * 2
        }));
    });

    function ratio() {
        return Math.min(window.devicePixelRatio || 1, 2);
    }

    function largeurAffichee(t) {
        const rect = typeof t.canvas.getBoundingClientRect === 'function'
            ? t.canvas.getBoundingClientRect()
            : null;
        return rect && rect.width || t.canvas.clientWidth || t.L;
    }

    function ajuster(t) {
        const largeur = largeurAffichee(t);
        t.canvas.width = Math.round(largeur * ratio());
        t.canvas.height = Math.round(largeur * ratio() * t.H / t.L);
    }

    function ligne(t, texte, cy, taille, temps, decalage) {
        const ctx = t.ctx;
        const cx = t.L / 2;
        ctx.font = taille + 'px ' + FONT;
        const largeur = ctx.measureText(texte).width;
        const maxi = t.L - 60;
        if (largeur > maxi) ctx.font = (taille * maxi / largeur) + 'px ' + FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        const y = cy + Math.sin(temps * 2 + decalage) * (t.H < 150 ? 2 : 4);
        const hauteur = parseFloat(ctx.font);
        const relief = Math.round(hauteur * 0.09);

        ctx.save();
        ctx.shadowColor = 'rgba(190, 120, 255, 0.9)';
        ctx.shadowBlur = 26;
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = hauteur * 0.2;
        ctx.strokeText(texte, cx, y + relief);
        ctx.restore();

        ctx.strokeStyle = '#4a1f8a';
        ctx.lineWidth = hauteur * 0.2;
        for (let i = relief; i >= 1; i--) ctx.strokeText(texte, cx, y + i);

        ctx.strokeStyle = '#fff';
        ctx.strokeText(texte, cx, y);

        const degrade = ctx.createLinearGradient(0, y - hauteur / 2, 0, y + hauteur / 2);
        degrade.addColorStop(0, '#e6c8ff');
        degrade.addColorStop(0.45, '#b072ff');
        degrade.addColorStop(1, '#6d2fd1');
        ctx.fillStyle = degrade;
        ctx.fillText(texte, cx, y);

        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.rect(0, y - hauteur / 2, t.L, hauteur * 0.28);
        ctx.clip();
        ctx.fillText(texte, cx, y);
        ctx.restore();
    }

    function etincelle(ctx, x, y, r, alpha) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#fff';
        ctx.shadowColor = '#d9a8ff';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
            const rayon = i % 2 === 0 ? r : r * 0.28;
            const angle = (Math.PI / 4) * i - Math.PI / 2;
            ctx.lineTo(x + Math.cos(angle) * rayon, y + Math.sin(angle) * rayon);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    function dessiner(t, temps) {
        if (!t.canvas.clientWidth) return;
        if (Math.abs(t.canvas.width - largeurAffichee(t) * ratio()) > 2) ajuster(t);
        const ctx = t.ctx;
        const s = mouvementReduit ? 0 : temps / 1000;
        ctx.setTransform(t.canvas.width / t.L, 0, 0, t.canvas.width / t.L, 0, 0);
        ctx.clearRect(0, 0, t.L, t.H);
        t.lignes.forEach(([texte, cy, taille, decalage]) => ligne(t, texte, cy, taille, s, decalage));
        t.etincelles.forEach((e) => {
            const a = 0.35 + 0.65 * Math.abs(Math.sin(s * 2.2 + e.phase));
            etincelle(ctx, e.x, e.y, e.taille * (0.7 + 0.3 * a), a);
        });
    }

    let animation = null;
    let policeChargee = false;
    const peutObserver = typeof MutationObserver === 'function';

    function programmer() {
        if (policeChargee && !document.hidden && animation === null) {
            animation = requestAnimationFrame(boucle);
        }
    }

    function boucle(temps) {
        animation = null;
        if (document.hidden) return;

        let titreVisible = false;
        titres.forEach((t) => {
            if (t.visible() && t.canvas.clientWidth) {
                titreVisible = true;
                dessiner(t, temps);
            }
        });
        if (!mouvementReduit && (titreVisible || !peutObserver)) programmer();
    }

    if (peutObserver) {
        const observateur = new MutationObserver(programmer);
        if (ecranDemarrage) {
            observateur.observe(ecranDemarrage, { attributes: true, attributeFilter: ['style'] });
        }
        document.querySelectorAll('main > section').forEach((section) => {
            observateur.observe(section, { attributes: true, attributeFilter: ['hidden'] });
        });
    } else {
        document.addEventListener('click', programmer);
        document.addEventListener('nini:jeu-ouvert', programmer);
        document.addEventListener('nini:retour-accueil', programmer);
    }

    document.addEventListener('visibilitychange', () => {
        if (document.hidden && animation !== null) {
            cancelAnimationFrame(animation);
            animation = null;
        } else if (!document.hidden) {
            programmer();
        }
    });

    const police = document.fonts && document.fonts.load ? document.fonts.load('80px "Luckiest Guy"') : Promise.resolve();
    police.catch(() => {}).then(() => { policeChargee = true; programmer(); });
    window.addEventListener('resize', () => { titres.forEach(ajuster); programmer(); });
})();
