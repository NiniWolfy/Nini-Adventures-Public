(() => {
    "use strict";
    const canvas = document.getElementById("nini-beat-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = 900; canvas.height = 500;
    let score = 0, combo = 0, running = false, raf = null;
    let notes = [];
    let audio = null;

    function init() {
        notes = [];
        for (let i = 0; i < 40; i++) {
            notes.push({ t: 1000 + i * 600, x: 0.2 + Math.random() * 0.6, y: 0.2 + Math.random() * 0.6, hit: false });
        }
    }
    function draw() {
        const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        grad.addColorStop(0, "#0f0a1e");
        grad.addColorStop(0.5, "#1a1033");
        grad.addColorStop(1, "#0d0820");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const t = performance.now() % 60000;
        for (const n of notes) {
            if (n.hit) continue;
            if (t < n.t - 1000 || t > n.t + 200) continue;
            const p = Math.max(0, Math.min(1, (t - (n.t - 800)) / 800));
            const r = 48 * (3 - p * 2);
            ctx.beginPath();
            ctx.arc(n.x * canvas.width, n.y * canvas.height, r, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(199,154,255,${0.9 * (1 - p)})`;
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(n.x * canvas.width, n.y * canvas.height, 48, 0, Math.PI * 2);
            ctx.fillStyle = "#d4a0ff";
            ctx.fill();
        }
        ctx.fillStyle = "#fff";
        ctx.font = "bold 24px sans-serif";
        ctx.fillText("Score: " + score, 20, 40);
        ctx.fillText("Combo: " + combo + "x", 20, 70);
    }
    function loop() {
        draw();
        if (running) raf = requestAnimationFrame(loop);
    }

    const selectMusique = document.getElementById("beat-musique");
    const btnJouer = document.getElementById("beat-jouer");

    function chargerListeMusiques() {
        if (!selectMusique) return;
        selectMusique.innerHTML = "";
        const musiques = ["Crown.mp3", "Dubstep.mp3", "Electro Love.mp3"];
        for (const m of musiques) {
            const opt = document.createElement("option");
            opt.value = m; opt.textContent = m;
            selectMusique.appendChild(opt);
        }
    }

    btnJouer?.addEventListener("click", () => {
        if (!audio) { audio = new Audio("music/" + (selectMusique?.value || "Crown.mp3")); }
        audio.play().catch(() => {});
        if (!running) { init(); running = true; loop(); }
    });
    document.getElementById("beat-recommencer")?.addEventListener("click", () => { init(); score = 0; combo = 0; });
    document.getElementById("beat-retour")?.addEventListener("click", () => { if (typeof retourAccueil === "function") retourAccueil(); });
    document.getElementById("beat-aide")?.addEventListener("click", () => alert("Cliquez sur les cercles au bon moment."));

    canvas.addEventListener("pointerdown", e => {
        const rect = canvas.getBoundingClientRect();
        const x = (e.clientX - rect.left) * (canvas.width / rect.width);
        const y = (e.clientY - rect.top) * (canvas.height / rect.height);
        const t = performance.now() % 60000;
        let best = null, bd = Infinity;
        for (const n of notes) {
            if (n.hit) continue;
            const dx = x - n.x * canvas.width, dy = y - n.y * canvas.height;
            const d = Math.hypot(dx, dy);
            if (d < 60 && d < bd && Math.abs(t - n.t) < 150) { bd = d; best = n; }
        }
        if (best) { best.hit = true; score += 300; combo++; } else { combo = 0; }
    });

    chargerListeMusiques();
})();






