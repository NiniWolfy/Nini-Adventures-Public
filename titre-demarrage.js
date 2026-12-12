(function () {
    const canvas = document.getElementById('titre-canvas');
    const ecran = document.getElementById('ecran-demarrage');
    if (!canvas || !ecran) return;

    const ctx = canvas.getContext('2d');
    const L = 720;
    const H = 250;
    const FONT = '"Luckiest Guy", "Arial Black", sans-serif';
    const etincelles = Array.from({ length: 14 }, (_, i) => ({
        x: 30 + ((i * 53) % (L - 60)),
        y: 20 + ((i * 37) % (H - 40)),
        phase: i * 0.9,
        taille: 5 + (i % 4) * 2
    }));
    const mouvementReduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function ajuster() {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        const largeur = canvas.clientWidth || L;
        canvas.width = Math.round(largeur * ratio);
        canvas.height = Math.round(largeur * ratio * H / L);
    }

    function ligne(texte, cx, cy, taille, t, decalage) {
        ctx.font = taille + 'px ' + FONT;
        const largeur = ctx.measureText(texte).width;
        const maxi = L - 60;
        if (largeur > maxi) ctx.font = (taille * maxi / largeur) + 'px ' + FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        const y = cy + Math.sin(t * 2 + decalage) * 4;
        const hauteur = parseFloat(ctx.font);

        ctx.save();
        ctx.shadowColor = 'rgba(190, 120, 255, 0.9)';
        ctx.shadowBlur = 26;
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = hauteur * 0.2;
        ctx.strokeText(texte, cx, y + 9);
        ctx.restore();

        ctx.fillStyle = '#4a1f8a';
        for (let i = 9; i >= 1; i--) {
            ctx.strokeStyle = '#4a1f8a';
            ctx.lineWidth = hauteur * 0.2;
            ctx.strokeText(texte, cx, y + i);
        }

        ctx.strokeStyle = '#fff';
        ctx.lineWidth = hauteur * 0.2;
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
        ctx.rect(cx - L / 2, y - hauteur / 2, L, hauteur * 0.28);
        ctx.clip();
        ctx.fillText(texte, cx, y);
        ctx.restore();
    }

    function etincelle(x, y, r, alpha) {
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

    function dessiner(temps) {
        const t = mouvementReduit ? 0 : temps / 1000;
        ctx.setTransform(canvas.width / L, 0, 0, canvas.width / L, 0, 0);
        ctx.clearRect(0, 0, L, H);
        ligne('NINI', L / 2, 78, 120, t, 0);
        ligne('ADVENTURES !', L / 2, 180, 82, t, 1.2);
        etincelles.forEach((e) => {
            const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.2 + e.phase));
            etincelle(e.x, e.y, e.taille * (0.7 + 0.3 * a), a);
        });
    }

    function boucle(temps) {
        if (ecran.style.display !== 'none') dessiner(temps);
        if (!mouvementReduit) requestAnimationFrame(boucle);
    }

    ajuster();
    window.addEventListener('resize', () => { ajuster(); dessiner(performance.now()); });
    const police = document.fonts && document.fonts.load ? document.fonts.load('80px "Luckiest Guy"') : Promise.resolve();
    police.catch(() => {}).then(() => requestAnimationFrame(boucle));
})();
