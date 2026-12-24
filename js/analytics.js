// --- GAMIFICATION, VISUAL ANALYTICS (DONUT & BAR CHARTS) & DYNAMIC DOFA MATRIX ---

let gamificationState = {
    xp: 0,
    streakDays: 1,
    lastPracticeDate: '',
    earCorrect: 0,
    earTotal: 0,
    microStepsDone: 0
};

const JAZZ_RANKS = [
    { minXp: 0, title: 'Aprendiz de Jazz', icon: '🎵' },
    { minXp: 250, title: 'Sideman en Formación', icon: '🎹' },
    { minXp: 700, title: 'Improvisador Activo', icon: '🎷' },
    { minXp: 1400, title: 'Solista Bebop', icon: '🎺' },
    { minXp: 2400, title: 'Maestro del Lenguaje', icon: '🏆' }
];

function loadGamificationState() {
    try {
        const saved = localStorage.getItem('jazzLabGamification');
        if (saved) {
            gamificationState = { ...gamificationState, ...JSON.parse(saved) };
        }
    } catch (_) {
        // Ignore storage errors
    }
    updateDailyStreak();
}

function saveGamificationState() {
    try {
        localStorage.setItem('jazzLabGamification', JSON.stringify(gamificationState));
    } catch (_) {
        // Ignore storage errors
    }
}

function updateDailyStreak() {
    const today = new Date().toISOString().slice(0, 10);
    if (!gamificationState.lastPracticeDate) {
        gamificationState.lastPracticeDate = today;
        gamificationState.streakDays = 1;
        saveGamificationState();
        return;
    }
    if (gamificationState.lastPracticeDate === today) return;

    const prev = new Date(gamificationState.lastPracticeDate);
    const cur = new Date(today);
    const diffDays = Math.round((cur - prev) / 86400000);
    gamificationState.streakDays = diffDays === 1 ? (gamificationState.streakDays + 1) : 1;
    gamificationState.lastPracticeDate = today;
    saveGamificationState();
}

function awardXP(amount, reason = '') {
    updateDailyStreak();
    gamificationState.xp += amount;
    saveGamificationState();
}

function recordEarTrainerResult(isCorrect) {
    gamificationState.earTotal += 1;
    if (isCorrect) {
        gamificationState.earCorrect += 1;
        awardXP(15, 'ear');
    } else {
        saveGamificationState();
    }
}

function getCurrentJazzRank(xp = gamificationState.xp) {
    let rank = JAZZ_RANKS[0];
    for (const r of JAZZ_RANKS) {
        if (xp >= r.minXp) rank = r;
    }
    return rank;
}

function getAnalyticsMetrics() {
    const cov = typeof computeGuidedCoverageStats === 'function'
        ? computeGuidedCoverageStats()
        : { lessons: 0, scales: 0, combos: 0, approaches: 0, tunes: 0 };

    const earAcc = gamificationState.earTotal > 0
        ? Math.round((gamificationState.earCorrect / gamificationState.earTotal) * 100)
        : 0;

    const bebopTotal = (typeof BEBOP_LESSONS !== 'undefined' && BEBOP_LESSONS.length) ? BEBOP_LESSONS.length : 12;
    const bluesTotal = (typeof BLUES_RESOLUTIONS !== 'undefined' && BLUES_RESOLUTIONS.length) ? BLUES_RESOLUTIONS.length : 11;
    const pillars = [
        { key: 'scales', label: 'Escalas', current: cov.scales, total: 28, pct: Math.round((cov.scales / 28) * 100), color: '#0284C7' },
        { key: 'combos', label: 'Combinaciones', current: cov.combos, total: 42, pct: Math.round((cov.combos / 42) * 100), color: '#8B5CF6' },
        { key: 'approaches', label: 'Aproximaciones', current: cov.approaches, total: 23, pct: Math.round((cov.approaches / 23) * 100), color: '#D97706' },
        { key: 'blues', label: 'Resoluciones Blues', current: cov.blues || 0, total: bluesTotal, pct: Math.round(((cov.blues || 0) / bluesTotal) * 100), color: '#6366F1' },
        { key: 'bebop', label: 'Metodología Bebop', current: cov.bebop || 0, total: bebopTotal, pct: Math.round(((cov.bebop || 0) / bebopTotal) * 100), color: '#EA580C' },
        { key: 'ear', label: 'Oído', current: gamificationState.earCorrect, total: Math.max(1, gamificationState.earTotal), pct: earAcc, color: '#10B981', customText: `${earAcc}% (${gamificationState.earCorrect}/${gamificationState.earTotal})` },
        { key: 'tunes', label: 'Repertorio', current: cov.tunes, total: 24, pct: Math.round((cov.tunes / 24) * 100), color: '#EC4899' }
    ];

    const globalPct = Math.round(((cov.lessons + (cov.bebop || 0)) / (24 + bebopTotal)) * 100);
    return { cov, earAcc, pillars, globalPct };
}

function buildDynamicDofaMatrix(metrics) {
    const { cov, earAcc, pillars, globalPct } = metrics;
    const sorted = [...pillars].sort((a, b) => b.pct - a.pct);
    const strongest = sorted[0];
    const weakest = sorted[sorted.length - 1];
    const bebopDone = cov.bebop || 0;

    const fortalezas = [];
    if (cov.lessons > 0) fortalezas.push(`Avance activo en el plan guiado (${cov.lessons}/24 lecciones completadas).`);
    if (bebopDone >= 3) fortalezas.push(`Dominio progresivo del lenguaje Bebop (${bebopDone}/12 lecciones).`);
    if (strongest.pct >= 20) fortalezas.push(`Tu pilar más sólido actualmente es ${strongest.label} (${strongest.pct}%).`);
    if (earAcc >= 70 && gamificationState.earTotal >= 3) fortalezas.push(`Excelente precisión auditiva (${earAcc}% de aciertos).`);
    if (gamificationState.streakDays >= 2) fortalezas.push(`Constancia demostrada con una racha de ${gamificationState.streakDays} días.`);
    if (!fortalezas.length) fortalezas.push('Tienes acceso estructurado a las 28 escalas, 42 combinaciones, 23 aproximaciones, 12 lecciones Bebop y 100 estándares.');

    const debilidades = [];
    if (weakest.pct < 50) debilidades.push(`${weakest.label} es el área con menor avance actual (${weakest.pct}%).`);
    if (bebopDone === 0) debilidades.push('Aún no has iniciado las 10 lecciones de metodología Bebop.');
    if (gamificationState.earTotal < 3) debilidades.push('Aún hay pocas sesiones de Entrenamiento Auditivo registradas.');
    else if (earAcc < 60) debilidades.push(`Precisión auditiva por reforzar (${earAcc}%); conviene escuchar más lento antes de responder.`);
    if (cov.tunes === 0) debilidades.push('Todavía no has completado la aplicación práctica sobre estándares del Repertorio.');

    const oportunidades = [];
    if (bebopDone < 12) oportunidades.push(`Continuar el método Bebop (Lección ${bebopDone + 1}/12) para dominar notas extras, rutina diatónica, finales V7→I, deflexión/encierros, movimiento perpetuo y enlaces simétricos.`);
    if (cov.lessons < 6) oportunidades.push('Completar el Nivel 1 (Sistema Mayor) para dominar Dórico, Jónico, Mixolidio y Lidio.');
    else if (cov.lessons < 12) oportunidades.push('Avanzar al Nivel 2 (Menor Armónica y lenguaje Bebop en 3 notas).');
    else if (cov.lessons < 18) oportunidades.push('Explorar el Nivel 3 (Menor Melódica y encierros de 4 notas).');
    else oportunidades.push('Dominar el Nivel 4 (Mayor Armónica, 5 notas y transposición a 12 tonalidades).');
    oportunidades.push('Usar el Bucle A–B con Count-In y el modo 1 sí / 1 no con Grabadora para perfeccionar tu fraseo.');

    const amenazas = [];
    if (gamificationState.streakDays <= 1) amenazas.push('Practicar sin constancia diaria puede frenar la memoria muscular y auditiva.');
    if (globalPct > 0 && gamificationState.earTotal === 0) amenazas.push('Avanzar solo de forma visual/mecánica sin validar de oído limita la improvisación real.');
    amenazas.push('Subir el BPM demasiado rápido antes de dominar las resoluciones (11.ª, ♭9, ♭13) y las notas extras Bebop genera imprecisión rítmica.');

    return { fortalezas, oportunidades, debilidades, amenazas };
}

function renderDonutChartSVG(pct, subtitle) {
    const r = 46;
    const circ = 2 * Math.PI * r;
    const offset = circ - (Math.min(100, Math.max(0, pct)) / 100) * circ;
    return `
        <svg viewBox="0 0 120 120" class="w-32 h-32 mx-auto" role="img" aria-label="Progreso global ${pct}%">
            <circle cx="60" cy="60" r="${r}" fill="none" stroke="currentColor" stroke-width="11" class="opacity-15" />
            <circle cx="60" cy="60" r="${r}" fill="none" stroke="#F59E0B" stroke-width="11"
                    stroke-linecap="round"
                    stroke-dasharray="${circ.toFixed(1)}"
                    stroke-dashoffset="${offset.toFixed(1)}"
                    transform="rotate(-90 60 60)" />
            <text x="60" y="57" text-anchor="middle" font-size="22" font-weight="800" fill="currentColor">${pct}%</text>
            <text x="60" y="74" text-anchor="middle" font-size="9.5" font-weight="600" fill="currentColor" opacity="0.7">${subtitle}</text>
        </svg>
    `;
}

function renderBarChartHTML(pillars) {
    return `
        <div class="space-y-2.5">
            ${pillars.map(p => `
                <div class="space-y-1">
                    <div class="flex justify-between text-xs">
                        <span class="font-bold theme-heading">${p.label}</span>
                        <span class="theme-muted font-semibold">${p.customText || `${p.current}/${p.total} (${p.pct}%)`}</span>
                    </div>
                    <div class="w-full h-2.5 rounded-full bg-slate-400/20 overflow-hidden">
                        <div class="h-full rounded-full transition-all duration-500" style="width: ${Math.max(4, p.pct)}%; background-color: ${p.color};"></div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

function getUnlockedBadges(metrics) {
    const { cov, earAcc } = metrics;
    return [
        { icon: '🎼', name: 'Primer Paso', desc: '1 lección', unlocked: cov.lessons >= 1 },
        { icon: '🎹', name: 'Sistema Mayor', desc: 'Nivel 1 (6)', unlocked: cov.lessons >= 6 },
        { icon: '🎷', name: 'Bebop Explorer', desc: 'Nivel 2 (12)', unlocked: cov.lessons >= 12 },
        { icon: '🎺', name: 'Maestro Bebop', desc: '12/12 Bebop', unlocked: (cov.bebop || 0) >= 12 },
        { icon: '🌙', name: 'Voz Moderna', desc: 'Nivel 3 (18)', unlocked: cov.lessons >= 18 },
        { icon: '👂', name: 'Oído de Jazz', desc: '5+ aciertos', unlocked: gamificationState.earCorrect >= 5 && earAcc >= 60 },
        { icon: '🏆', name: 'Maestro Total', desc: '24/24 lecc.', unlocked: cov.lessons >= 24 }
    ];
}

function openAnalyticsModal() {
    const modal = document.getElementById('analytics-modal');
    const body = document.getElementById('analytics-modal-body');
    if (!modal || !body) return;

    const metrics = getAnalyticsMetrics();
    const rank = getCurrentJazzRank();
    const badges = getUnlockedBadges(metrics);
    const dofa = buildDynamicDofaMatrix(metrics);

    body.innerHTML = `
        <div class="space-y-5">
            <!-- Encabezado de Gamificación -->
            <div class="flex flex-wrap items-center justify-between gap-3 border-b theme-border pb-3">
                <div>
                    <h2 class="text-xl sm:text-2xl font-extrabold theme-heading">📊 Progreso, Gamificación y Matriz DOFA</h2>
                    <p class="text-xs theme-muted">Seguimiento real de tu plan de estudio en el Laboratorio de Lenguaje de Jazz</p>
                </div>
                <div class="flex flex-wrap gap-2 text-xs font-extrabold">
                    <span class="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 theme-heading">${rank.icon} ${rank.title}</span>
                    <span class="px-3 py-1 rounded-full bg-sky-500/20 border border-sky-500/40 theme-heading">⚡ ${gamificationState.xp} XP</span>
                    <span class="px-3 py-1 rounded-full bg-orange-500/20 border border-orange-500/40 theme-heading">🔥 ${gamificationState.streakDays} día${gamificationState.streakDays === 1 ? '' : 's'}</span>
                </div>
            </div>

            <!-- Gráficos: Donut + Barras -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                <div class="p-4 rounded-xl border theme-border text-center space-y-1 theme-heading">
                    <h3 class="text-xs font-extrabold uppercase tracking-wider theme-muted">Progreso Global (Donut)</h3>
                    ${renderDonutChartSVG(metrics.globalPct, `${metrics.cov.lessons}/24 lecc.`)}
                </div>
                <div class="md:col-span-2 p-4 rounded-xl border theme-border space-y-2.5">
                    <h3 class="text-xs font-extrabold uppercase tracking-wider theme-muted">Dominio por Pilar (Gráfico de Barras)</h3>
                    ${renderBarChartHTML(metrics.pillars)}
                </div>
            </div>

            <!-- Insignias / Logros -->
            <div class="p-3.5 rounded-xl border theme-border space-y-2">
                <h3 class="text-xs font-extrabold uppercase tracking-wider theme-muted">🏅 Insignias y Logros</h3>
                <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                    ${badges.map(b => `
                        <div class="p-2 rounded-lg border text-center ${b.unlocked ? 'border-amber-500 bg-amber-500/10' : 'theme-border opacity-45'}">
                            <div class="text-xl">${b.icon}</div>
                            <div class="text-[11px] font-bold theme-heading leading-tight mt-0.5">${b.name}</div>
                            <div class="text-[10px] theme-muted">${b.desc}</div>
                        </div>
                    `).join('')}
                </div>
            </div>

            <!-- Matriz DOFA Dinámica -->
            <div class="space-y-2">
                <h3 class="text-xs font-extrabold uppercase tracking-wider theme-muted">🧭 Matriz DOFA de tu Práctica</h3>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div class="p-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 space-y-1">
                        <h4 class="text-xs font-extrabold text-emerald-600 dark-bright-emerald">F · Fortalezas</h4>
                        <ul class="text-xs theme-heading space-y-1 list-disc pl-4">${dofa.fortalezas.map(i => `<li>${i}</li>`).join('')}</ul>
                    </div>
                    <div class="p-3 rounded-xl border border-sky-500/40 bg-sky-500/10 space-y-1">
                        <h4 class="text-xs font-extrabold text-sky-600 dark-bright-sky">O · Oportunidades</h4>
                        <ul class="text-xs theme-heading space-y-1 list-disc pl-4">${dofa.oportunidades.map(i => `<li>${i}</li>`).join('')}</ul>
                    </div>
                    <div class="p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 space-y-1">
                        <h4 class="text-xs font-extrabold text-amber-600 dark-bright-amber">D · Debilidades</h4>
                        <ul class="text-xs theme-heading space-y-1 list-disc pl-4">${dofa.debilidades.map(i => `<li>${i}</li>`).join('')}</ul>
                    </div>
                    <div class="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 space-y-1">
                        <h4 class="text-xs font-extrabold text-rose-600 dark-bright-rose">A · Amenazas</h4>
                        <ul class="text-xs theme-heading space-y-1 list-disc pl-4">${dofa.amenazas.map(i => `<li>${i}</li>`).join('')}</ul>
                    </div>
                </div>
            </div>
            <!-- Opciones de Reinicio (Lección, Nivel, Todo) -->
            <div class="pt-3 border-t theme-border flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs font-bold theme-muted">↺ Reiniciar progreso:</span>
                <div class="flex flex-wrap gap-1.5">
                    <button type="button" id="analytics-reset-lesson-btn" class="btn btn-secondary btn-compact">↺ Lección actual</button>
                    <button type="button" id="analytics-reset-level-btn" class="btn btn-secondary btn-compact">↺ Nivel actual</button>
                    <button type="button" id="analytics-reset-all-btn" class="btn btn-stop btn-compact">↺ Reiniciar Todo</button>
                </div>
            </div>
        </div>
    `;

    body.querySelector('#analytics-reset-lesson-btn')?.addEventListener('click', () => {
        if (typeof resetGuidedLesson === 'function' && resetGuidedLesson()) openAnalyticsModal();
    });
    body.querySelector('#analytics-reset-level-btn')?.addEventListener('click', () => {
        if (typeof resetGuidedLevel === 'function' && resetGuidedLevel()) openAnalyticsModal();
    });
    body.querySelector('#analytics-reset-all-btn')?.addEventListener('click', () => {
        if (typeof resetAllStudyProgress === 'function' && resetAllStudyProgress()) openAnalyticsModal();
    });

    modal.classList.add('active');
}

function setupAnalyticsControls() {
    loadGamificationState();
    const modal = document.getElementById('analytics-modal');
    if (modal) {
        modal.querySelector('.modal-close-btn')?.addEventListener('click', () => modal.classList.remove('active'));
        modal.addEventListener('click', e => {
            if (e.target === modal) modal.classList.remove('active');
        });
    }
    document.getElementById('header-analytics-btn')?.addEventListener('click', openAnalyticsModal);
}
