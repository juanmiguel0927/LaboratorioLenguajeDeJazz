// --- BEBOP GUIDED CURRICULUM: BARRY HARRIS STEP-BY-STEP SOLO CREATION ---
// - Barry Harris 1-bar scale goes strictly up to the 7th (6 eighths + quarter on 7th = exact 4/4!)
// - Every single measure in 4/4 sums to EXACTLY 4 beats (8 eighth-note slots), with real VexFlow Tuplets & triplet audio!
// - 100% chord-coherent spelling (D7 -> F#, NEVER Gb; C7 -> Bb, NEVER A#!)
// - 100% key-coherent across Steps A, B, and full-length Repertoire Tune in Step C!
// - Organic voice-leading connecting phrase-to-phrase across full standards (12-32 bars)
// - Cumulative student progress shared with Práctica Guiada (24 lessons) & Bebop (10 lessons)!

let bebopLessonIdx = 0;          // 0..9
let bebopSubStage = 0;           // 0: A Concepto, 1: B Práctica Guiada Pre-Repertorio, 2: C Tema Completo
let bebopRoot = 'Bb';            // Always synced to the active tune's key (and transposes the tune if user changes it!)
let bebopScaleType = 'dominant'; // 'dominant' | 'major' | 'minor'
let bebopStartDeg = 1;           // 1..7
let bebopExtraRuleIdx = 0;       // 0 = básica, 1 = extendida
let bebopDiatonicDrillKey = 'triads'; // 'thirds' | 'triads' | 'sevenths' | 'chromTriplet' | 'pivotDiatonic' | 'iivi'
let bebopEndingSchemeKey = 'v7i_1';   // 'v7i_1' | 'v7i_2' | 'ending1' | 'ending2' | 'endA' | 'endB' | 'cont'
let bebopExtModeKey = 'deflection';   // 'ext_b7' | 'deflection' | 'enclosure' | 'turns'
let bebopPerpModeKey = 'perpetual';   // 'perpetual' | 'calisthenics' | 'dim_link' | 'wt_link'
let bebopFourScaleKey = 'maj6dim';
let bebopFormulaId = 3;          // 1..6 (defaults to Triplet + Scale so triplets shine!)
let bebopL6ModeKey = 'imp_min';  // 'pivot' | 'imp_min' | 'bvii'
let bebopDimFamilyIdx = 1;       // 0: C°7, 1: C#°7, 2: D°7
let bebopL9ModeKey = 'family';   // 'family' | 'tritone' | 'phrases'
let bebopPhraseKey = '5';        // '5' | '4' | '3' | '2' | 'chain'
let bebopL8ResourceKey = 'all';  // 'all' | 'extras' | 'sixdim' | 'triplets' | 'pivot' | 'dim3' | 'tritone' | 'phrases' | 'turnaround'
let bebopDimInvIdx = 0;          // 0..3 inversions of diminished chord on the 3rd
let bebopActiveRepBar = 0;       // Selected bar in full-tune Step C (Free Mode)
let bebopDrillChecks = {};       // Pre-repertoire guided checklist per lesson
let bebopCompleted = {};         // { BH1: true, ... } persisted in localStorage
let bebopIsPlaying = false;
let bebopStopFlag = false;
let bebopPlaySessionId = 0;
let bebopSleepTimer = null;
let bebopSleepResolve = null;
let bebopCustomBpm = null;       // null = tune's exact original BPM, or user-adjusted BPM
let bebopVariationSeed = 0;      // Incremented by "Nueva Variación" in Step C (Tema Completo)
let bebopPhraseSeeds = {};       // Per-4-bar-phrase regeneration seeds { [phraseIdx]: n }
let bebopStepNoteIdx = -1;       // Manual note-by-note step cursor across barsToRender

function stopBebopPlaybackNow() {
    bebopStopFlag = true;
    bebopIsPlaying = false;
    bebopPlaySessionId++;
    if (bebopSleepTimer) {
        clearTimeout(bebopSleepTimer);
        bebopSleepTimer = null;
    }
    if (bebopSleepResolve) {
        const res = bebopSleepResolve;
        bebopSleepResolve = null;
        res();
    }
    try {
        if (typeof backingPiano !== 'undefined' && backingPiano && typeof backingPiano.releaseAll === 'function') backingPiano.releaseAll();
        if (typeof polySynth !== 'undefined' && polySynth && typeof polySynth.releaseAll === 'function') polySynth.releaseAll();
    } catch (_) { /* ignore */ }
    const playBtn = document.getElementById('bebop-sticky-play-btn');
    if (playBtn) {
        playBtn.textContent = '▶️ Play';
        playBtn.classList.remove('btn-stop');
        playBtn.classList.add('btn-primary');
    }
    if (typeof setMobileScoreFullscreen === 'function') setMobileScoreFullscreen(false);
    if (typeof syncMobilePlayDock === 'function') syncMobilePlayDock();
    if (typeof renderVisualBeatCounter === 'function') renderVisualBeatCounter(0, 4, '');
}

function bebopAbortableSleep(ms) {
    return new Promise(resolve => {
        if (bebopStopFlag) { resolve(); return; }
        bebopSleepResolve = resolve;
        bebopSleepTimer = setTimeout(() => {
            bebopSleepTimer = null;
            bebopSleepResolve = null;
            resolve();
        }, Math.max(20, ms));
    });
}

try {
    const savedBh = localStorage.getItem('jazzLabBebopDone');
    if (savedBh) bebopCompleted = JSON.parse(savedBh) || {};
} catch (_) { /* ignore */ }

function saveBebopProgress() {
    try { localStorage.setItem('jazzLabBebopDone', JSON.stringify(bebopCompleted)); } catch (_) {}
}

/**
 * Returns the student's UNIFIED cumulative vocabulary across BOTH:
 * - Práctica Guiada (Escalas, Combinaciones, Aproximaciones)
 * - Metodología Bebop (Barry Harris L1..L8)
 */
function getStudentCumulativeVocabulary() {
    const jazzDoneIds = (typeof guidedCompletedLessons !== 'undefined' && guidedCompletedLessons)
        ? Object.keys(guidedCompletedLessons).filter(k => guidedCompletedLessons[k])
        : [];
    const bebopDoneIds = Object.keys(bebopCompleted).filter(k => bebopCompleted[k]);

    const unlockedApproaches = [];
    const unlockedCombos = [];
    if (typeof GUIDED_CURRICULUM !== 'undefined') {
        GUIDED_CURRICULUM.forEach(l => {
            if (guidedCompletedLessons && guidedCompletedLessons[l.id]) {
                unlockedApproaches.push(l.approachId);
                l.combos.forEach(c => unlockedCombos.push(c));
            }
        });
    }

    return {
        jazzCount: jazzDoneIds.length,
        bebopCount: bebopDoneIds.length,
        jazzDoneIds,
        bebopDoneIds,
        unlockedApproaches,
        unlockedCombos
    };
}

const BEBOP_LESSONS = [
    {
        id: 'BH1', num: 1, short: 'L1 · 1 Nota Paso',
        title: 'Lección 1 · Notas de Paso Básicas (1 Nota Extra desde Tónica)',
        goal: 'Alinear los tonos del acorde en los pulsos fuertes añadiendo 1 nota de paso cromática: entre 8–♭7 (Dominante) y entre 6–5 (Mayor/Menor). El recorrido escalar 1→7 se practica unificado en el Paso A (Escala).',
        tuneId: 'fly-me-to-the-moon', defaultKey: 'C', repMode: 'extra1',
        drills: ['Practicar Dominante 7 descendente con 1 nota de paso (8–7–♭7)', 'Practicar Mayor 6 descendente con 1 nota de paso (6–♭6–5)', 'Practicar Menor 6 descendente con 1 nota de paso (6–♭6–5)']
    },
    {
        id: 'BH2', num: 2, short: 'L2 · Pares/Impares',
        title: 'Lección 2 · Normas Completas de Notas de Paso (Pares 0/2 · Impares 1/3)',
        goal: 'Iniciar el descenso desde cualquier grado (1–7): Pares (2, 4, 6) llevan 0 o 2 notas de paso; Impares (3, 5, 7) llevan 1 o 3 notas de paso.',
        tuneId: 'blue-bossa', defaultKey: 'C', repMode: 'extraAll',
        drills: ['Grado PAR (2.º, 4.º o 6.º): practicar 0 y 2 notas de paso', 'Grado IMPAR (3.º, 5.º o 7.º): practicar 1 y 3 notas de paso', 'Conectar descensos por nota común o semitono entre acordes']
    },
    {
        id: 'BH3', num: 3, short: 'L3 · Rutina Diat.',
        title: 'Lección 3 · Rutina Diatónica Bebop (Terceras, Tríadas en Tresillos y Cuatríadas I–VII)',
        goal: 'Dominar el vocabulario diatónico en todos los grados (I–VII): terceras, tríadas en tresillos, arpegios de 7.ª, aproximación cromática a contratiempo + tresillo, arpegios con pivoting y frases ii–V–I.',
        tuneId: 'fly-me-to-the-moon', defaultKey: 'C', repMode: 'diatonic',
        drills: ['Tocar Terceras Diatónicas y Tríadas en Tresillos por todos los grados (I–VII)', 'Practicar Cuatríadas Diatónicas (IΔ7–ii7–iii7–IVΔ7–V7–vi7–viiø) y Pivoting', 'Combinar Aproximación Cromática a contratiempo + Tresillo sobre cadencia ii–V–I']
    },
    {
        id: 'BH4', num: 4, short: 'L4 · Escalas 6+°7',
        title: 'Lección 4 · Escalas de Sexta y Disminuido (6 + °7)',
        goal: 'Dominar las 4 escalas Bebop de 8 sonidos (I6+II°7, Im6+II°7, I7+II°7, I7♭5+II°7) alternando acordes de sexta y disminuido en corcheas exactas.',
        tuneId: 'autumn-leaves', defaultKey: 'G', repMode: 'fourScales',
        drills: ['Tocar Mayor 6.ª Disminuida (I6 + II°7)', 'Tocar Menor 6.ª Disminuida (Im6 + II°7)', 'Tocar Dominante Disminuida y Dominante ♭5 Disminuida']
    },
    {
        id: 'BH5', num: 5, short: 'L5 · Tresillos',
        title: 'Lección 5 · Las 4 Normas de Utilización (Cuatríadas y Tresillos)',
        goal: 'Aplicar las 4 normas de utilización combinando ascensos de escala, cuatríadas diatónicas, semitono inferior a contratiempo y tresillos reales de corchea.',
        tuneId: 'oleo', defaultKey: 'Bb', repMode: 'formulas',
        drills: ['Norma 1 y 2: Subir escala o cuatríada y bajar con norma correspondiente', 'Norma 3: Semitono debajo a contratiempo + cuatríada en tresillo', 'Norma 4: Tresillo por grado conjunto + descenso con norma de la 2.ª nota']
    },
    {
        id: 'BH6', num: 6, short: 'L6 · Pivot/Imp.Men',
        title: 'Lección 6 · Pivoting y Arpegios Importantes (I, V Menor, ♭VII)',
        goal: 'Mantener el registro cómodo mediante Pivoting (cambio de octava) y superponer el arpegio del Importante Menor (Vm7) y ♭VII sobre el dominante.',
        tuneId: 'tenor-madness', defaultKey: 'Bb', repMode: 'pivotImpMin',
        drills: ['Practicar Pivoting descendente/ascendente manteniendo registro', 'Superponer el Importante Menor (5–♭7–9–11) sobre el acorde V7', 'Practicar el arpegio sobre el grado ♭VII del dominante']
    },
    {
        id: 'BH7', num: 7, short: 'L7 · °7 en la 3.ª',
        title: 'Lección 7 · Disminuido sobre la 3.ª y Resoluciones (°7 → I)',
        goal: 'Construir las 4 inversiones del arpegio disminuido desde la 3.ª del dominante (3–5–♭7–♭9) y resolver diatónica o cromáticamente a la tónica.',
        tuneId: 'all-the-things', defaultKey: 'Ab', repMode: 'dim3',
        drills: ['Tocar las 4 inversiones del disminuido sobre la 3.ª del V7', 'Enlazar Importante Menor ascendente con Disminuido descendente', 'Resolver la ♭9 y la 7.ª del V7 hacia la 5.ª o 3.ª del acorde I']
    },
    {
        id: 'BH8', num: 8, short: 'L8 · Finales/V7→I',
        title: 'Lección 8 · Esquemas V7→I y Finales de Frase Bebop (Contratiempos 1& y 3&)',
        goal: 'Dominar los dos esquemas clásicos de resolución V7→I (arpegio 1–3–5–♭7→3 y disminuido ♭5–♯9–1–6–♭5→1) y los Finales de Frase Bebop (#1 y #2 en contratiempo 1& / 3&), aplicando la regla de tono entero al finalizar vs. semitono cromático al continuar.',
        tuneId: 'all-the-things', defaultKey: 'C', repMode: 'endings',
        drills: ['Tocar Esquema 1 (V7→I por arpegio 1–3–5–♭7→3) y Esquema 2 (disminuido ♭5→1)', 'Practicar Final #1 (1–7–♭7–9–6–5 en 3&) y Final #2 (♭7–9–6–5–1–♭7 en 1&/3&)', 'Diferenciar la regla: tono entero (1–♭7) si la frase termina vs. semitono (1–7–♭7) si continúa']
    },
    {
        id: 'BH9', num: 9, short: 'L9 · Tritono/5-4-3-2',
        title: 'Lección 9 · Familia de 4 Dominantes, Tritono y Frases 5–4–3–2',
        goal: 'Conectar las 4 dominantes hermanas de un mismo disminuido, aplicar sustitución tritonal (G7 ↔ D♭7) e introducir saltos con las frases 5, 4, 3 y 2.',
        tuneId: 'satin-doll', defaultKey: 'C', repMode: 'tritonePhrases',
        drills: ['Identificar las 3 familias disminuidas (C°7, C♯°7, D°7) y sus tritonos', 'Aplicar sustitución tritonal sobre el V7', 'Practicar las 4 frases de saltos (5, 4, 3, 2) y su encadenamiento']
    },
    {
        id: 'BH10', num: 10, short: 'L10 · Defl./Encierro',
        title: 'Lección 10 · Extensión de la Línea Bebop (Deflexión, Encierro, Giros y Spins)',
        goal: 'Prolongar la línea Bebop manteniendo los tonos del acorde en tiempo fuerte mediante extensión desde ♭7 (♭VIIΔ9), deflexión en la 5.ª, encierros (enclosures) sobre 1/5/3 y giros/spins ascendentes.',
        tuneId: 'ornithology', defaultKey: 'G', repMode: 'extension',
        drills: ['Extender la línea desde ♭7 subiendo por el arpegio ♭VIIΔ9', 'Aplicar Deflexión sobre la 5.ª (5–♯4–5–6–5) sin perder el pulso fuerte', 'Practicar Encierros sobre 1 y 5, Giros (Turns) y Spins ascendentes de 3–4 notas']
    },
    {
        id: 'BH11', num: 11, short: 'L11 · Perpetuo/Sim.',
        title: 'Lección 11 · Movimiento Perpetuo ii–V, Calistenia y Enlaces Simétricos',
        goal: 'Desarrollar sentido de línea continua por ciclo de cuartas (ii7 → V7♭9), dominar las 4 formas de calistenia Bebop e injertar escalas simétricas (Disminuida ST y Tonos Enteros) sobre acordes dominantes.',
        tuneId: 'donna-lee', defaultKey: 'Ab', repMode: 'perpetual',
        drills: ['Tocar el Movimiento Perpetuo ii7 → V7♭9 enlazando por grado conjunto', 'Practicar Calistenia Bebop (Formas A–D) cambiando de dirección desde 1, 3, 5 y ♭7', 'Enlazar escala Bebop con patrones de Disminuida (V7♭9) y Tonos Enteros (V7♯5)']
    },
    {
        id: 'BH12', num: 12, short: 'L12 · Integración',
        title: 'Lección 12 · Integración Bebop Total (Todos los Recursos)',
        goal: 'Combinar todos los recursos Bebop (Notas de Paso, Rutina Diatónica, 6+°7, Tresillos, Pivoting, Importante Menor, °7 en 3.ª, Finales V7→I, Tritono/5–4–3–2, Deflexión/Encierro/Spins, Movimiento Perpetuo y Enlaces Simétricos).',
        tuneId: 'confirmation', defaultKey: 'F', repMode: 'solo',
        drills: ['Combinar Notas de Paso + Rutina Diatónica + Escalas 6+°7 + Tresillos', 'Enlazar Pivoting, °7 en 3.ª, Esquemas V7→I, Finales en 1&/3& y Deflexión/Encierros', 'Integrar Movimiento Perpetuo ii–V, Enlaces Simétricos (Disminuida/Tonos Enteros) y Tritono']
    }
];

/**
 * COMPLETE REGISTRY OF ALL 55 BEBOP PRACTICE SUB-ITEMS across BH1..BH12.
 * Every single sub-topic in the Bebop module is mapped 1-to-1 into the Guided Study Plan
 * so 100% of options are explicitly practiced and tracked!
 */
const BEBOP_GUIDED_SUBITEMS = [
    // BH1 (3): Notas de paso básicas (1+) en los 3 tipos de acorde
    { id: 'bh1_dom', lessonIdx: 0, label: 'L1 · Dominante 7 (1 Nota Paso)', cfg: { scaleType: 'dominant', startDeg: 1, ruleIdx: 0 } },
    { id: 'bh1_maj', lessonIdx: 0, label: 'L1 · Mayor 6 (1 Nota Paso)', cfg: { scaleType: 'major', startDeg: 1, ruleIdx: 0 } },
    { id: 'bh1_min', lessonIdx: 0, label: 'L1 · Menor 6 (1 Nota Paso)', cfg: { scaleType: 'minor', startDeg: 1, ruleIdx: 0 } },

    // BH2 (6): Normas completas (Pares 0/2 · Impares 1/3) en Dom7, Maj6 y Min6
    { id: 'bh2_dom_even', lessonIdx: 1, label: 'L2 · Dom 7 Pares (0/2+ desde 2.º)', cfg: { scaleType: 'dominant', startDeg: 2, ruleIdx: 1 } },
    { id: 'bh2_dom_odd', lessonIdx: 1, label: 'L2 · Dom 7 Impares (1/3+ desde 3.º)', cfg: { scaleType: 'dominant', startDeg: 3, ruleIdx: 1 } },
    { id: 'bh2_maj_even', lessonIdx: 1, label: 'L2 · Mayor 6 Pares (0/2+ desde 4.º)', cfg: { scaleType: 'major', startDeg: 4, ruleIdx: 1 } },
    { id: 'bh2_maj_odd', lessonIdx: 1, label: 'L2 · Mayor 6 Impares (1/3+ desde 5.º)', cfg: { scaleType: 'major', startDeg: 5, ruleIdx: 1 } },
    { id: 'bh2_min_even', lessonIdx: 1, label: 'L2 · Menor 6 Pares (0/2+ desde 6.º)', cfg: { scaleType: 'minor', startDeg: 6, ruleIdx: 1 } },
    { id: 'bh2_min_odd', lessonIdx: 1, label: 'L2 · Menor 6 Impares (1/3+ desde 7.º)', cfg: { scaleType: 'minor', startDeg: 7, ruleIdx: 1 } },

    // BH3 (6): Rutina Diatónica Bebop (los 6 ejercicios completos)
    { id: 'bh3_thirds', lessonIdx: 2, label: 'L3 · Terceras Diatónicas', cfg: { diatonicKey: 'thirds' } },
    { id: 'bh3_triads', lessonIdx: 2, label: 'L3 · Tríadas en Tresillos', cfg: { diatonicKey: 'triads' } },
    { id: 'bh3_sevenths', lessonIdx: 2, label: 'L3 · Cuatríadas Diatónicas I–VII', cfg: { diatonicKey: 'sevenths' } },
    { id: 'bh3_chrom', lessonIdx: 2, label: 'L3 · CB a Contratiempo + Tresillo', cfg: { diatonicKey: 'chromTriplet' } },
    { id: 'bh3_pivot', lessonIdx: 2, label: 'L3 · Arpegios con Pivoting', cfg: { diatonicKey: 'pivotDiatonic' } },
    { id: 'bh3_iivi', lessonIdx: 2, label: 'L3 · Frases ii–V–I Diatónicas', cfg: { diatonicKey: 'iivi' } },

    // BH4 (4): Las 4 Escalas 6 + °7
    { id: 'bh4_maj6', lessonIdx: 3, label: 'L4 · Mayor 6.ª Disminuida', cfg: { fourScaleKey: 'maj6dim' } },
    { id: 'bh4_min6', lessonIdx: 3, label: 'L4 · Menor 6.ª Disminuida', cfg: { fourScaleKey: 'min6dim' } },
    { id: 'bh4_dom7', lessonIdx: 3, label: 'L4 · Dominante 7 Disminuida', cfg: { fourScaleKey: 'dom7dim' } },
    { id: 'bh4_dom7b5', lessonIdx: 3, label: 'L4 · Dominante 7♭5 Disminuida', cfg: { fourScaleKey: 'dom7b5dim' } },

    // BH5 (4): Las 4 Normas de Utilización
    { id: 'bh5_n1', lessonIdx: 4, label: 'L5 · Norma 1 (Escala Simple)', cfg: { formulaId: 1 } },
    { id: 'bh5_n2', lessonIdx: 4, label: 'L5 · Norma 2 (Arpegio + Escala)', cfg: { formulaId: 2 } },
    { id: 'bh5_n3', lessonIdx: 4, label: 'L5 · Norma 3 (Tresillo + Escala)', cfg: { formulaId: 3 } },
    { id: 'bh5_n4', lessonIdx: 4, label: 'L5 · Norma 4 (Aprox. + Tresillo)', cfg: { formulaId: 4 } },

    // BH6 (3): Pivoting, Importante Menor (Vm7) y Arpegio sobre ♭VII
    { id: 'bh6_pivot', lessonIdx: 5, label: 'L6 · Pivoting (Cambio de Octava)', cfg: { l6Mode: 'pivot' } },
    { id: 'bh6_impmin', lessonIdx: 5, label: 'L6 · Importante Menor (Vm7 → I)', cfg: { l6Mode: 'imp_min' } },
    { id: 'bh6_bvii', lessonIdx: 5, label: 'L6 · Arpegio sobre ♭VII (♭VIIΔ7 → I)', cfg: { l6Mode: 'bvii' } },

    // BH7 (5): 4 Inversiones del °7 sobre la 3.ª + Imp. Menor + °7↓ -> I
    { id: 'bh7_inv1', lessonIdx: 6, label: 'L7 · °7 desde 3.ª → I', cfg: { dimInvIdx: 0 } },
    { id: 'bh7_inv2', lessonIdx: 6, label: 'L7 · °7 desde 5.ª → I', cfg: { dimInvIdx: 1 } },
    { id: 'bh7_inv3', lessonIdx: 6, label: 'L7 · °7 desde ♭7 → I', cfg: { dimInvIdx: 2 } },
    { id: 'bh7_inv4', lessonIdx: 6, label: 'L7 · °7 desde ♭9 → I', cfg: { dimInvIdx: 3 } },
    { id: 'bh7_impdim', lessonIdx: 6, label: 'L7 · Imp. Menor + °7↓ → I', cfg: { dimInvIdx: 4 } },

    // BH8 (7): Esquemas V7->I y Finales de Frase Bebop
    { id: 'bh8_v7i1', lessonIdx: 7, label: 'L8 · Esquema 1 V7→I (Arp.)', cfg: { endingKey: 'v7i_1' } },
    { id: 'bh8_v7i2', lessonIdx: 7, label: 'L8 · Esquema 2 V7→I (°7/♭5 Lig.)', cfg: { endingKey: 'v7i_2' } },
    { id: 'bh8_end1', lessonIdx: 7, label: 'L8 · Final #1 (en 3&)', cfg: { endingKey: 'ending1' } },
    { id: 'bh8_end2', lessonIdx: 7, label: 'L8 · Final #2 (en 3&)', cfg: { endingKey: 'ending2' } },
    { id: 'bh8_enda', lessonIdx: 7, label: 'L8 · Ej. (A) Cierre en 1&', cfg: { endingKey: 'endA' } },
    { id: 'bh8_endb', lessonIdx: 7, label: 'L8 · Ej. (B) Cierre en 3&', cfg: { endingKey: 'endB' } },
    { id: 'bh8_cont', lessonIdx: 7, label: 'L8 · Regla Continuar vs Terminar', cfg: { endingKey: 'cont' } },

    // BH9 (6): Familia 4 Dominantes, Tritono y Frases 5-4-3-2 conectadas -> I
    { id: 'bh9_fam', lessonIdx: 8, label: 'L9 · Familia 4 Dominantes → I', cfg: { l9Mode: 'family' } },
    { id: 'bh9_tri', lessonIdx: 8, label: 'L9 · Sustitución Tritonal → I', cfg: { l9Mode: 'tritone' } },
    { id: 'bh9_p5', lessonIdx: 8, label: 'L9 · Frase del 5 → I', cfg: { l9Mode: 'phrases', phraseKey: '5' } },
    { id: 'bh9_p4', lessonIdx: 8, label: 'L9 · Frase del 4 → I', cfg: { l9Mode: 'phrases', phraseKey: '4' } },
    { id: 'bh9_p3', lessonIdx: 8, label: 'L9 · Frase del 3 → I', cfg: { l9Mode: 'phrases', phraseKey: '3' } },
    { id: 'bh9_p2', lessonIdx: 8, label: 'L9 · Frase del 2 + Cadena → I', cfg: { l9Mode: 'phrases', phraseKey: 'chain' } },

    // BH10 (4): Extensión de la Línea Bebop (Deflexión, ♭VIIΔ9, Encierro, Giros/Spins)
    { id: 'bh10_defl', lessonIdx: 9, label: 'L10 · Deflexión en la 5.ª', cfg: { extMode: 'deflection' } },
    { id: 'bh10_b7', lessonIdx: 9, label: 'L10 · Extensión desde ♭7 (♭VIIΔ9)', cfg: { extMode: 'ext_b7' } },
    { id: 'bh10_enc', lessonIdx: 9, label: 'L10 · Encierro (Enclosure) 1 y 5', cfg: { extMode: 'enclosure' } },
    { id: 'bh10_turns', lessonIdx: 9, label: 'L10 · Giros (Turns) y Spins 4N', cfg: { extMode: 'turns' } },

    // BH11 (4): Movimiento Perpetuo, Calistenia y Enlaces Simétricos
    { id: 'bh11_perp', lessonIdx: 10, label: 'L11 · Movimiento Perpetuo ii–V', cfg: { perpMode: 'perpetual' } },
    { id: 'bh11_cal', lessonIdx: 10, label: 'L11 · Calistenia Bebop (4 Formas)', cfg: { perpMode: 'calisthenics' } },
    { id: 'bh11_dim', lessonIdx: 10, label: 'L11 · Enlace Disminuida ST (V7♭9)', cfg: { perpMode: 'dim_link' } },
    { id: 'bh11_wt', lessonIdx: 10, label: 'L11 · Enlace Tonos Enteros (V7♯5)', cfg: { perpMode: 'wt_link' } },

    // BH12 (3): Integración Bebop Total
    { id: 'bh12_all', lessonIdx: 11, label: 'L12 · Integración (4 Compases)', cfg: { l12Res: 'all' } },
    { id: 'bh12_turn', lessonIdx: 11, label: 'L12 · Turnaround I–VI–II–V', cfg: { l12Res: 'turnaround' } },
    { id: 'bh12_solo', lessonIdx: 11, label: 'L12 · Integración Total Bebop', cfg: { l12Res: 'phrases' } }
];

function applyBebopSubItem(subItemId, overrideRoot = null) {
    const item = BEBOP_GUIDED_SUBITEMS.find(s => s.id === subItemId);
    if (!item) return null;
    bebopLessonIdx = item.lessonIdx;
    if (bebopSubStage === 2) bebopSubStage = 0;
    if (overrideRoot) bebopRoot = overrideRoot;
    const c = item.cfg || {};
    if (c.scaleType !== undefined) bebopScaleType = c.scaleType;
    if (c.startDeg !== undefined) bebopStartDeg = c.startDeg;
    if (c.ruleIdx !== undefined) bebopExtraRuleIdx = c.ruleIdx;
    if (c.diatonicKey !== undefined) bebopDiatonicDrillKey = c.diatonicKey;
    if (c.fourScaleKey !== undefined) bebopFourScaleKey = c.fourScaleKey;
    if (c.formulaId !== undefined) bebopFormulaId = c.formulaId;
    if (c.l6Mode !== undefined) bebopL6ModeKey = c.l6Mode;
    if (c.dimInvIdx !== undefined) bebopDimInvIdx = c.dimInvIdx;
    if (c.endingKey !== undefined) bebopEndingSchemeKey = c.endingKey;
    if (c.l9Mode !== undefined) bebopL9ModeKey = c.l9Mode;
    if (c.phraseKey !== undefined) bebopPhraseKey = c.phraseKey;
    if (c.extMode !== undefined) bebopExtModeKey = c.extMode;
    if (c.perpMode !== undefined) bebopPerpModeKey = c.perpMode;
    if (c.l12Res !== undefined) bebopL8ResourceKey = c.l12Res;
    return item;
}

const BARRY_FOUR_SCALES = {
    maj6dim: {
        name: 'Mayor 6.ª Disminuida', formula: 'I6 + VII°7', scaleKey: 'ionian',
        intervals: [0, 2, 4, 5, 7, 8, 9, 11], chordIdx: [0, 2, 4, 6],
        degrees: ['1', '2', '3', '4', '5', '♭6', '6', '7'],
        desc: 'Escala mayor con paso cromático ♭6 entre 5.º y 6.º grado (8 sonidos exactos = 8 corcheas en 4/4).'
    },
    min6dim: {
        name: 'Menor 6.ª Disminuida', formula: 'Im6 + VII°7', scaleKey: 'dorian',
        intervals: [0, 2, 3, 5, 7, 8, 9, 11], chordIdx: [0, 2, 4, 6],
        degrees: ['1', '2', '♭3', '4', '5', '♭6', '6', '7'],
        desc: 'Une el acorde Im6 con el disminuido sobre el VII/II grado (8 sonidos exactos en 4/4).'
    },
    dom7dim: {
        name: 'Dominante Disminuida', formula: 'I7 + II°7', scaleKey: 'mixolydian',
        intervals: [0, 2, 4, 5, 7, 8, 10, 11], chordIdx: [0, 2, 4, 6],
        degrees: ['1', '2', '3', '4', '5', '♭6', '♭7', '7'],
        desc: 'Acorde dominante 7 + disminuido una 2.ª mayor arriba (8 sonidos exactos en 4/4).'
    },
    dom7b5dim: {
        name: 'Dominante ♭5 Disminuida', formula: 'I7♭5 + II°7', scaleKey: 'mixolydian',
        intervals: [0, 2, 4, 5, 6, 8, 10, 11], chordIdx: [0, 2, 4, 6],
        degrees: ['1', '2', '3', '4', '♭5', '♭6', '♭7', '7'],
        desc: 'Solo existen 6 escalas distintas por simetría tritonal (C7♭5 = F♯7♭5).'
    }
};

const BARRY_DIM_FAMILIES = [
    { dimName: 'C°7 (C–E♭–G♭–A)', dominants: ['B', 'D', 'F', 'Ab'], tritonePairs: 'B7 ↔ F7 | D7 ↔ A♭7' },
    { dimName: 'C♯°7 (C♯–E–G–B♭)', dominants: ['C', 'Eb', 'F#', 'A'], tritonePairs: 'C7 ↔ F♯7 | E♭7 ↔ A7' },
    { dimName: 'D°7 (D–F–A♭–B)', dominants: ['Db', 'E', 'G', 'Bb'], tritonePairs: 'D♭7 ↔ G7 | E7 ↔ B♭7' }
];

const BARRY_MELODIC_FORMULAS = [
    { id: 1, name: '1. Escala Simple', desc: 'Descenso con nota extra en 4/4 exacto.' },
    { id: 2, name: '2. Arpegio + Escala', desc: 'Sube arpegio 1–3–5–♭7 → baja escala.' },
    { id: 3, name: '3. Tresillo + Escala', desc: 'Tresillo real (3 notas en 1 pulso) → descenso.' },
    { id: 4, name: '4. Aprox. + Arpegio (Tresillo)', desc: 'Aprox. cromática → arpegio en tresillo → descenso.' },
    { id: 5, name: '5. Pivoting (Cambio de Octava)', desc: 'Salto de octava para mantener registro cómodo.' },
    { id: 6, name: '6. Arpegio Pivote', desc: 'Zigzag melódico 8↓–3–5–♭7 → resolución.' }
];

/**
 * STRICTLY chord-coherent spelling:
 * - D7 ALWAYS spells F# (NEVER Gb!)
 * - C7 ALWAYS spells Bb (NEVER A#!)
 * - A7 ALWAYS spells C# (NEVER Db!)
 * - E7 ALWAYS spells G# (NEVER Ab!)
 * - F7 ALWAYS spells Eb (NEVER D#!)
 */
function bebopSpell(midi, chordRoot, chordOrScaleType = 'dominant', chromaticDir = null) {
    const scKey = (chordOrScaleType === 'dominant' || chordOrScaleType === '7' || chordOrScaleType === 'mixolydian')
        ? 'mixolydian'
        : (chordOrScaleType === 'minor' || chordOrScaleType === 'm7' || chordOrScaleType === 'dorian')
            ? 'dorian'
            : (chordOrScaleType === 'm7b5' || chordOrScaleType === 'locrian')
                ? 'locrian'
                : 'ionian';
    const formula = SCALE_FORMULAS[scKey] ? SCALE_FORMULAS[scKey].intervals : [0, 2, 4, 5, 7, 9, 10];
    const diatonicScale = buildScale(chordRoot, formula, 4);
    const defaultDir = chromaticDir || getAccidentalPreferenceForRoot(chordRoot, scKey);
    return getNoteWithOctave(midi, diatonicScale, defaultDir);
}

/**
 * Barry Harris 1-bar scale UP strictly to the 7th:
 * 6 eighth notes (1, 2, 3, 4, 5, 6) + 1 quarter note on the 7th (♭7 or 7) = EXACT 4/4 (8 slots)!
 */
function buildBarryScaleToSeventhBar(rootNote, chordType = '7', scaleKey = 'mixolydian', startOctave = 4) {
    const formula = SCALE_FORMULAS[scaleKey] ? SCALE_FORMULAS[scaleKey].intervals : [0, 2, 4, 5, 7, 9, 10];
    const sc = buildScale(rootNote, formula, startOctave); // 7 notes: 1..7 (NO octave!)
    const degs = SCALE_FORMULAS[scaleKey]?.degrees || ['1', '2', '3', '4', '5', '6', '♭7'];
    return sc.map((n, idx) => ({
        type: 'note',
        concertNote: n,
        duration: idx === 6 ? '4n' : '8n', // 6 eighths (6 slots) + 1 quarter (2 slots) = 8 slots = EXACT 4/4!
        slots: idx === 6 ? 2 : 1,
        startSlot: idx,
        isTarget: idx === 0 || idx === 6,
        degreeLabel: degs[idx] || String(idx + 1)
    }));
}

/**
 * Generates Barry Harris descending scale line applying exact "Extra Notes" rules,
 * returned as rhythmic events that ALWAYS fill exact 4/4 measures!
 */
function buildBarryExtraNotesLine(rootNote, scaleType, startDeg, variantIdx) {
    const rootMidi = getMidiFromNoteName(`${rootNote}4`);
    const baseIntervals = scaleType === 'dominant'
        ? [0, 2, 4, 5, 7, 9, 10]
        : scaleType === 'minor'
            ? [0, 2, 3, 5, 7, 9, 11]
            : [0, 2, 4, 5, 7, 9, 11];

    const isEven = [2, 4, 6].includes(startDeg);
    const isRoot = startDeg === 1;
    let extraGaps = [];

    if (scaleType === 'dominant') {
        if (isRoot) extraGaps = [[1, 7]];
        else if (isEven) extraGaps = variantIdx === 0 ? [] : [[2, 1], [1, 7]];
        else extraGaps = variantIdx === 0 ? [[1, 7]] : [[3, 2], [2, 1], [1, 7]];
    } else if (scaleType === 'minor') {
        // En Menor 6 (1-2-♭3-4-5-6-7), ♭3→2 es semitono, así que las 3 notas extras van en los 3 tonos enteros [4,3], [2,1], [6,5]
        if (isRoot) extraGaps = [[6, 5]];
        else if (isEven) extraGaps = variantIdx === 0 ? [] : [[2, 1], [6, 5]];
        else extraGaps = variantIdx === 0 ? [[6, 5]] : [[4, 3], [2, 1], [6, 5]];
    } else {
        if (isRoot) extraGaps = [[6, 5]];
        else if (isEven) extraGaps = variantIdx === 0 ? [] : [[2, 1], [6, 5]];
        else extraGaps = variantIdx === 0 ? [[6, 5]] : [[3, 2], [2, 1], [6, 5]];
    }

    const startIdx = startDeg - 1;
    const startOctaveShift = startDeg <= 2 ? 12 : 0;
    const notes = [];
    const extraFlags = [];
    const labels = [];

    const degOrder = [];
    for (let step = 0; step < 8; step++) {
        const dIdx = (startIdx - step + 14) % 7;
        const octOffset = (startIdx - step) < 0 ? -12 : 0;
        const midi = rootMidi + startOctaveShift + octOffset + baseIntervals[dIdx];
        degOrder.push({ deg: dIdx + 1, midi });
    }

    const chrDir = getAccidentalPreferenceForRoot(rootNote, scaleType) === '#' ? '#' : 'b';
    for (let i = 0; i < degOrder.length; i++) {
        const cur = degOrder[i];
        notes.push(bebopSpell(cur.midi, rootNote, scaleType, chrDir));
        extraFlags.push(false);
        labels.push(String(cur.deg));

        if (i < degOrder.length - 1) {
            const nxt = degOrder[i + 1];
            const needsExtra = extraGaps.some(([u, l]) => u === cur.deg && l === nxt.deg);
            if (needsExtra) {
                const extraMidi = (cur.midi - nxt.midi === 2) ? (cur.midi - 1) : (cur.midi + 2);
                notes.push(bebopSpell(extraMidi, rootNote, scaleType, 'b'));
                extraFlags.push(true);
                labels.push('+');
            }
        }
    }

    const extraCount = extraFlags.filter(Boolean).length;
    const ruleSummary = isRoot
        ? `Tónica (1): 1 nota extra (${scaleType === 'dominant' ? 'entre 8 y ♭7' : 'entre 6 y 5'}).`
        : isEven
            ? `Grado PAR (${startDeg}.º): ${extraCount === 0 ? '0 notas extras' : '2 notas extras (Pares con Pares)'}.`
            : `Grado IMPAR (${startDeg}.º): ${extraCount === 1 ? '1 nota extra' : '3 notas extras (Impares con Impares)'}.`;

    return { notes, extraFlags, labels, extraCount, ruleSummary };
}

/**
 * Builds any of the 6 Barry Harris Melodic Formulas as EXACT 4/4 events (8 eighth-note slots = 4 beats),
 * WITH REAL TRIPLETS (tupletGroup + triplet timing) for Formulas 3 & 4!
 */
function buildBarryFormulaEvents(rootNote, formulaId, startDeg = 1, chordType = '7', barUid = 'f') {
    const r = getMidiFromNoteName(`${rootNote}4`);
    const sType = chordType === 'm7' ? 'minor' : (chordType === 'maj7' ? 'major' : 'dominant');
    const offsets = sType === 'minor' ? [0, 2, 3, 5, 7, 9, 10] : (sType === 'major' ? [0, 2, 4, 5, 7, 9, 11] : [0, 2, 4, 5, 7, 9, 10]);
    const idx0 = (startDeg - 1) % 7;
    const sp = (semi, dir = null) => bebopSpell(r + semi, rootNote, sType, dir);

    if (formulaId === 1) {
        // 8 eighth notes descending with extra note = exact 4/4 (8 slots)
        const d = buildBarryExtraNotesLine(rootNote, sType, startDeg, 0);
        return d.notes.slice(0, 8).map((n, i) => ({
            type: 'note', concertNote: n, duration: '8n', slots: 1, startSlot: i,
            isTarget: d.extraFlags[i] || i === 7, degreeLabel: d.labels[i] || ''
        }));
    }

    if (formulaId === 2) {
        // Ascending 4-note arpeggio (beats 1-2) + 4 descending scale eighths (beats 3-4) = exact 4/4!
        const semis = [offsets[0], offsets[2], offsets[4], offsets[6]];
        const top = semis[3];
        const desc = [top - 1, top - 3, top - 5, top - 6];
        const all = [...semis, ...desc];
        const lbls = ['1', '3', '5', '7', '6', '5', '4', '3'];
        return all.map((s, i) => ({
            type: 'note', concertNote: sp(s), duration: '8n', slots: 1, startSlot: i,
            isTarget: i === 0 || i === 3 || i === 7, degreeLabel: lbls[i]
        }));
    }

    if (formulaId === 3) {
        // REAL TRIPLET on Beat 1 (3 notes = 2 slots) + 4 eighths (beats 2-3 = 4 slots) + quarter (beat 4 = 2 slots) = EXACT 4/4 (8 slots)!
        const s0 = offsets[idx0] + (startDeg <= 2 ? 12 : 0);
        const nextIdx = (idx0 + 1) % 7;
        const sUp = offsets[nextIdx] + (idx0 + 1 >= 7 ? 12 : 0) + (startDeg <= 2 ? 12 : 0);
        const tg = `tr3_${barUid}`;
        return [
            { type: 'note', concertNote: sp(s0), duration: '8n', slots: 2 / 3, startSlot: 0, tupletGroup: tg, isTarget: true, degreeLabel: 'Tresillo' },
            { type: 'note', concertNote: sp(sUp), duration: '8n', slots: 2 / 3, startSlot: 0.67, tupletGroup: tg, isTarget: false, degreeLabel: '' },
            { type: 'note', concertNote: sp(s0), duration: '8n', slots: 2 / 3, startSlot: 1.33, tupletGroup: tg, isTarget: false, degreeLabel: '' },
            { type: 'note', concertNote: sp(s0 - 1, 'b'), duration: '8n', slots: 1, startSlot: 2, isTarget: true, degreeLabel: '+' },
            { type: 'note', concertNote: sp(s0 - 2), duration: '8n', slots: 1, startSlot: 3, isTarget: false, degreeLabel: '' },
            { type: 'note', concertNote: sp(s0 - 3), duration: '8n', slots: 1, startSlot: 4, isTarget: false, degreeLabel: '' },
            { type: 'note', concertNote: sp(s0 - 5), duration: '8n', slots: 1, startSlot: 5, isTarget: false, degreeLabel: '' },
            { type: 'note', concertNote: sp(s0 - 7), duration: '4n', slots: 2, startSlot: 6, isTarget: true, degreeLabel: 'Res' }
        ];
    }

    if (formulaId === 4) {
        // Beat 1: 8th rest + chromatic approach (2 slots) | Beat 2: REAL TRIPLET arpeggio 1-3-5 (2 slots) | Beats 3-4: 3 eighths + 8th (4 slots) = EXACT 4/4!
        const tg = `tr4_${barUid}`;
        return [
            { type: 'rest', duration: '8n', slots: 1, startSlot: 0 },
            { type: 'note', concertNote: sp(-1, '#'), duration: '8n', slots: 1, startSlot: 1, isTarget: true, degreeLabel: 'CB' },
            { type: 'note', concertNote: sp(offsets[0]), duration: '8n', slots: 2 / 3, startSlot: 2, tupletGroup: tg, isTarget: false, degreeLabel: '1' },
            { type: 'note', concertNote: sp(offsets[2]), duration: '8n', slots: 2 / 3, startSlot: 2.67, tupletGroup: tg, isTarget: false, degreeLabel: '3' },
            { type: 'note', concertNote: sp(offsets[4]), duration: '8n', slots: 2 / 3, startSlot: 3.33, tupletGroup: tg, isTarget: false, degreeLabel: '5' },
            { type: 'note', concertNote: sp(offsets[6]), duration: '8n', slots: 1, startSlot: 4, isTarget: true, degreeLabel: '7' },
            { type: 'note', concertNote: sp(offsets[5]), duration: '8n', slots: 1, startSlot: 5, isTarget: false, degreeLabel: '6' },
            { type: 'note', concertNote: sp(offsets[4]), duration: '4n', slots: 2, startSlot: 6, isTarget: true, degreeLabel: '5' }
        ];
    }

    if (formulaId === 5) {
        // Pivot (Barry Harris): 8 eighth notes = exact 4/4
        const semis = [12, 11, offsets[6], offsets[5], offsets[4], offsets[3] + 12, offsets[2] + 12, offsets[1] + 12];
        const lbls = ['8', '+', '7', '6', '5', 'Pivot↑', '3', '2'];
        return semis.map((s, i) => ({
            type: 'note', concertNote: sp(s, i === 1 ? 'b' : null), duration: '8n', slots: 1, startSlot: i,
            isTarget: i === 0 || i === 1 || i === 5, degreeLabel: lbls[i]
        }));
    }

    // Formula 6: Arpegio Pivote (8 eighth notes = exact 4/4)
    const semis = [12, offsets[2], offsets[4], offsets[6], offsets[5], offsets[4], offsets[3], offsets[2]];
    const lbls = ['8↓', '3', '5', '7', '6', '5', '4', '3'];
    return semis.map((s, i) => ({
        type: 'note', concertNote: sp(s), duration: '8n', slots: 1, startSlot: i,
        isTarget: i === 0 || i === 3 || i === 7, degreeLabel: lbls[i]
    }));
}

/**
 * L6: Pivoting (Cambio de Octava), Importante Menor (Vm7 sobre V7 -> I) y Arpegio sobre ♭VII (♭VIIΔ7 -> I)
 * — 100% fiel a la armonía Bebop (ej. sobre Bb7: Imp. Menor = Fm7 = F–Ab–C–Eb resolviendo 11→3 en D!).
 */
function buildBebopL6Bars(rootNote, modeKey = 'imp_min') {
    const rRaw = getMidiFromNoteName(`${rootNote}4`);
    const r = rRaw >= 67 ? rRaw - 12 : rRaw; // Keep high keys (G..B) comfortably inside the treble staff!
    const resRoot = transposeChordRoot(rootNote, 5); // V7 -> Imaj7
    const vRoot = transposeChordRoot(rootNote, 7);   // Vm7 (Importante Menor)
    const b7Root = transposeChordRoot(rootNote, 10); // ♭VIIΔ7
    const spDom = (semi, dir = null) => bebopSpell(r + semi, rootNote, 'dominant', dir);
    const spRes = (semi, dir = null) => bebopSpell(r + semi, resRoot, 'major', dir);
    const packBar = (events, chRoot, sym, chType, scKey, tag, idx) => {
        const packed = packEventsIntoExact44Bars(events, chRoot, sym, chType, scKey, tag);
        return packed.map((b, j) => ({ ...b, barIndex: idx + j }));
    };

    if (modeKey === 'pivot') {
        // Pivoting real: baja 1–7–♭7–6–5 y pivota una octava arriba en 4 para seguir bajando cómodamente a 3→1
        const b1 = [12, 11, 10, 9, 7, 17, 16, 14];
        const l1 = ['1', '7', '♭7', '6', '5', '4↑(Piv)', '3', '2'];
        const b2 = [12, 10, 9];
        const ev2 = [
            { type: 'note', concertNote: spDom(12), duration: '8n', slots: 1, isTarget: false, degreeLabel: '1' },
            { type: 'note', concertNote: spDom(10, 'b'), duration: '8n', slots: 1, isTarget: true, degreeLabel: '♭7' },
            { type: 'note', concertNote: spRes(9), duration: '2n', slots: 4, isTarget: true, degreeLabel: '3 (Res)' },
            { type: 'rest', duration: '4n', slots: 2 }
        ];
        return [
            ...packBar(b1.map((s, i) => ({ type: 'note', concertNote: spDom(s, i === 1 ? 'b' : null), duration: '8n', slots: 1, isTarget: i === 0 || i === 5, degreeLabel: l1[i] })), rootNote, '7', '7', 'mixolydian', 'Pivoting (Salto 8.ª)', 0),
            ...packBar(ev2, resRoot, 'maj7', 'maj7', 'ionian', 'Res. ♭7→3', 1)
        ];
    }

    if (modeKey === 'bvii') {
        // Arpegio sobre ♭VII (ej. Abmaj7 sobre Bb7): ♭7–9–11–6 (Ab–C–Eb–G) -> baja 5–4–3–2 -> resuelve a 5 de I!
        const b1 = [10, 14, 17, 21, 19, 17, 16, 14];
        const l1 = ['♭7', '9', '11', '6', '5', '4', '3', '2'];
        const ev2 = [
            { type: 'note', concertNote: spRes(12), duration: '2n', slots: 4, isTarget: true, degreeLabel: '5 (Res)' },
            { type: 'rest', duration: '2n', slots: 4 }
        ];
        return [
            ...packBar(b1.map((s, i) => ({ type: 'note', concertNote: spDom(s, i === 0 ? 'b' : null), duration: '8n', slots: 1, isTarget: i <= 3, degreeLabel: l1[i] })), rootNote, '7', '7', 'mixolydian', `Arp. ♭VII (${b7Root}Δ7)`, 0),
            ...packBar(ev2, resRoot, 'maj7', 'maj7', 'ionian', 'Res. 2→5', 1)
        ];
    }

    // Default 'imp_min': Importante Menor REAL (Vm7 sobre V7, ej. Fm7 = F–Ab–C–Eb sobre Bb7 -> 11 resuelve a 3 -> ♭7 resuelve a 3 de I!)
    const b1 = [7, 10, 14, 17, 16, 14, 12, 10];
    const l1 = ['5', '♭7', '9', '11', '3', '9', '1', '♭7'];
    const ev2 = [
        { type: 'note', concertNote: spRes(9), duration: '2n', slots: 4, isTarget: true, degreeLabel: '3 (Res)' },
        { type: 'rest', duration: '2n', slots: 4 }
    ];
    return [
        ...packBar(b1.map((s, i) => ({ type: 'note', concertNote: spDom(s, (i === 1 || i === 7) ? 'b' : null), duration: '8n', slots: 1, isTarget: i <= 3 || i === 7, degreeLabel: l1[i] })), rootNote, '7', '7', 'mixolydian', `Imp. Menor (${vRoot}m7)`, 0),
        ...packBar(ev2, resRoot, 'maj7', 'maj7', 'ionian', 'Res. ♭7→3', 1)
    ];
}

/**
 * L7: Las 4 Inversiones del Disminuido sobre la 3.ª (3–5–♭7–♭9) + Imp. Menor + °7↓,
 * TODAS con ortografía exacta de ♭9 ('b') y resolución melódica por semitono hacia Imaj7!
 */
function buildBebopL7DimBars(rootNote, invIdx = 0) {
    const rRaw = getMidiFromNoteName(`${rootNote}4`);
    const r = rRaw >= 67 ? rRaw - 12 : rRaw; // Keep high keys (G..B) comfortably inside the treble staff!
    const resRoot = transposeChordRoot(rootNote, 5);
    const spDom = (semi, dir = null) => bebopSpell(r + semi, rootNote, 'dominant', dir);
    const spRes = (semi, dir = null) => bebopSpell(r + semi, resRoot, 'major', dir);
    const packBar = (events, chRoot, sym, chType, scKey, tag, idx) => {
        const packed = packEventsIntoExact44Bars(events, chRoot, sym, chType, scKey, tag);
        return packed.map((b, j) => ({ ...b, barIndex: idx + j }));
    };

    const vRootName = transposeChordRoot(rootNote, 7);
    const invDefs = [
        {
            name: '1.ª Inv. (desde 3.ª → I)',
            tag: '°7 desde 3.ª',
            semis: [4, 7, 10, 13, 12, 10, 7, 4],
            dirs: [null, null, 'b', 'b', null, 'b', null, null],
            lbls: ['3', '5', '♭7', '♭9', '1', '♭7', '5', '3'],
            resSemi: 5, resLbl: '1 (Res)', resTag: 'Res. 3→1 (½ tono)',
            desc: 'Arpegia el disminuido desde la <strong>3.ª</strong> (<code>3–5–♭7–♭9</code>), baja <code>1–♭7–5–3</code> y resuelve por semitono ascendente (<code>3→1</code>) al acorde I.'
        },
        {
            name: '2.ª Inv. (desde 5.ª → I)',
            tag: '°7 desde 5.ª',
            semis: [7, 10, 13, 16, 14, 12, 11, 10],
            dirs: [null, 'b', 'b', null, null, null, '#', 'b'],
            lbls: ['5', '♭7', '♭9', '3', '9', '1', '7', '♭7'],
            resSemi: 9, resLbl: '3 (Res)', resTag: 'Res. ♭7→3 (½ tono)',
            desc: 'Parte desde la <strong>5.ª</strong> (<code>5–♭7–♭9–3</code>), desciende con paso cromático <code>9–1–7–♭7</code> y resuelve por semitono descendente (<code>♭7→3</code>) al acorde I.'
        },
        {
            name: '3.ª Inv. (desde ♭7 → I)',
            tag: '°7 desde ♭7',
            semis: [10, 13, 16, 19, 16, 13, 12, 10],
            dirs: ['b', 'b', null, null, null, 'b', null, 'b'],
            lbls: ['♭7', '♭9', '3', '5', '3', '♭9', '1', '♭7'],
            resSemi: 9, resLbl: '3 (Res)', resTag: 'Res. ♭7→3 (½ tono)',
            desc: 'Parte desde la <strong>♭7</strong> (<code>♭7–♭9–3–5</code>), regresa por el disminuido <code>3–♭9–1–♭7</code> y resuelve por semitono (<code>♭7→3</code>) al acorde I.'
        },
        {
            name: '4.ª Inv. (desde ♭9 → I)',
            tag: '°7 desde ♭9',
            semis: [1, 4, 7, 10, 12, 10, 7, 4],
            dirs: ['b', null, null, 'b', null, 'b', null, null],
            lbls: ['♭9', '3', '5', '♭7', '1', '♭7', '5', '3'],
            resSemi: 5, resLbl: '1 (Res)', resTag: 'Res. 3→1 (½ tono)',
            desc: 'Parte desde la <strong>♭9</strong> (<code>♭9–3–5–♭7</code>), continúa por <code>1–♭7–5–3</code> y resuelve por semitono ascendente (<code>3→1</code>) a la tónica del acorde I.'
        },
        {
            name: '5. Imp. Menor + °7↓ → I',
            tag: 'Imp.Men + °7↓',
            semis: [7, 10, 14, 17, 16, 13, 12, 10],
            dirs: [null, 'b', null, null, null, 'b', null, 'b'],
            lbls: ['5', '♭7', '9', '11', '3', '♭9', '1', '♭7'],
            resSemi: 9, resLbl: '3 (Res)', resTag: 'Res. ♭7→3 (½ tono)',
            desc: `Sube el <strong>Importante Menor (${vRootName}m7: 5–♭7–9–11)</strong>, enlaza <code>11→3</code> y desciende por el disminuido (<code>3–♭9–1–♭7</code>) resolviendo <code>♭7→3</code> al acorde I.`
        }
    ];

    const inv = invDefs[invIdx] || invDefs[0];
    const ev1 = inv.semis.map((s, i) => ({
        type: 'note', concertNote: spDom(s, inv.dirs[i]), duration: '8n', slots: 1,
        isTarget: i <= 3 || i === 7, degreeLabel: inv.lbls[i]
    }));
    const ev2 = [
        { type: 'note', concertNote: spRes(inv.resSemi), duration: '2n', slots: 4, isTarget: true, degreeLabel: inv.resLbl },
        { type: 'rest', duration: '2n', slots: 4 }
    ];
    return {
        invDefs,
        inv,
        bars: [
            ...packBar(ev1, rootNote, '7', '7', 'mixolydian', inv.tag, 0),
            ...packBar(ev2, resRoot, 'maj7', 'maj7', 'ionian', inv.resTag, 1)
        ]
    };
}

/**
 * L9: Familia de 4 Dominantes (enlazadas suavemente por grado conjunto -> I) y Sustitución Tritonal (V7 ↔ ♭II7 -> I)!
 */
function buildBebopL9FamilyTritoneBars(rootNote, modeKey = 'family', famIdx = 1) {
    const packBar = (events, chRoot, sym, chType, scKey, tag, idx) => {
        const packed = packEventsIntoExact44Bars(events, chRoot, sym, chType, scKey, tag);
        return packed.map((b, j) => ({ ...b, barIndex: idx + j }));
    };

    if (modeKey === 'tritone') {
        const resRoot = transposeChordRoot(rootNote, 5); // V7 -> Imaj7
        const rRaw = getMidiFromNoteName(`${rootNote}4`);
        const r = rRaw >= 67 ? rRaw - 12 : rRaw;
        const triRoot = getNoteWithOctave(r + 6, [], 'b').replace(/\d+$/, ''); // Prefer flat spelling (Gb7 on C7 -> Fmaj7!)
        const spDom = (semi, dir = null) => bebopSpell(r + semi, rootNote, 'dominant', dir);
        const spRes = (semi, dir = null) => bebopSpell(r + semi, resRoot, 'major', dir);
        // Sustitución Tritonal (ej. C7 -> Gb7 -> Fmaj7): arpegia ♭II7 (♭5–♭7–♭9–3) y resuelve por semitono a 1 de I!
        const b1 = [6, 10, 13, 16, 13, 10, 8, 6];
        const d1 = ['b', 'b', 'b', null, 'b', 'b', 'b', 'b'];
        const l1 = ['1*', '3*', '5*', '♭7*', '5*', '3*', '9*', '1*'];
        const ev2 = [
            { type: 'note', concertNote: spRes(5), duration: '2n', slots: 4, isTarget: true, degreeLabel: '1 (Res)' },
            { type: 'rest', duration: '2n', slots: 4 }
        ];
        return [
            ...packBar(b1.map((s, i) => ({ type: 'note', concertNote: spDom(s, d1[i]), duration: '8n', slots: 1, isTarget: i <= 3 || i === 7, degreeLabel: l1[i] })), rootNote, '7alt', '7', 'mixolydian', `Tritono ${triRoot}7`, 0),
            ...packBar(ev2, resRoot, 'maj7', 'maj7', 'ionian', 'Res. ♭II→I (½ tono)', 1)
        ];
    }

    // Familia de 4 Dominantes: usa la familia seleccionada (famIdx: 0=C°7, 1=C♯°7, 2=D°7) para cambiar acordes y notas!
    const fam = BARRY_DIM_FAMILIES[famIdx] || BARRY_DIM_FAMILIES[1];
    const famRoot = fam.dominants[0];
    const sisRoot = fam.dominants[1];
    const resRoot = transposeChordRoot(famRoot, 5);
    const rRaw = getMidiFromNoteName(`${famRoot}4`);
    const r = rRaw >= 67 ? rRaw - 12 : rRaw;
    const spDom = (semi, dir = null) => bebopSpell(r + semi, famRoot, 'dominant', dir);
    const spRes = (semi, dir = null) => bebopSpell(r + semi, resRoot, 'major', dir);

    const b1 = [4, 7, 10, 13, 15, 13, 12, 10];
    const d1 = [null, null, 'b', 'b', 'b', 'b', null, 'b'];
    const l1 = ['3', '5', '♭7', '♭9', '♯9', '♭7*', '6*', '♭7'];
    const ev2 = [
        { type: 'note', concertNote: spRes(9), duration: '2n', slots: 4, isTarget: true, degreeLabel: '3 (Res)' },
        { type: 'rest', duration: '2n', slots: 4 }
    ];
    return [
        ...packBar(b1.map((s, i) => ({ type: 'note', concertNote: spDom(s, d1[i]), duration: '8n', slots: 1, isTarget: i === 0 || i === 4 || i === 7, degreeLabel: l1[i] })), famRoot, '7', '7', 'mixolydian', `${famRoot}7 ↔ ${sisRoot}7`, 0),
        ...packBar(ev2, resRoot, 'maj7', 'maj7', 'ionian', 'Res. ♭7→3 (½ tono)', 1)
    ];
}

/**
 * Builds the 4 "Get Out of Trouble" phrases (5, 4, 3, 2) or chained —
 * MELODICALLY CONNECTED (zero awkward 6th leaps!) and resolving smoothly by half-step/step to Imaj7!
 */
function buildBarryTroublePhraseEvents(rootNote, phraseKey) {
    const r = getMidiFromNoteName(`${rootNote}4`);
    const resRoot = transposeChordRoot(rootNote, 5);
    const sp = (semi, dir = null) => bebopSpell(r + semi, rootNote, 'dominant', dir);
    const spRes = (semi, dir = null) => bebopSpell(r + semi, resRoot, 'major', dir);

    const defs = {
        '5': {
            title: 'Frase del 5 (5–4–3–2–1–♮7–1–3 → I)',
            semis: [7, 5, 4, 2, 0, -1, 0, 4],
            dirs: [null, null, null, null, null, '#', null, null],
            labels: ['5', '4', '3', '2', '1', '♮7', '1', '3'],
            resSemi: 5, resLbl: '1 (Res)',
            desc: 'Desciende desde la 5.ª con giro cromático 1–♮7–1 hacia la 3.ª y resuelve por semitono a la tónica de I.'
        },
        '4': {
            title: 'Frase del 4 (4–2–♯2–3–5–♭7–6–5 → I)',
            semis: [5, 2, 3, 4, 7, 10, 9, 7],
            dirs: [null, null, '#', null, null, 'b', null, null],
            labels: ['4', '2', '♯2', '3', '5', '♭7', '6', '5'],
            resSemi: 9, resLbl: '3 (Res)',
            desc: 'Encierro cromático desde la 4.ª hacia la 3.ª (4–2–♯2–3), continúa por arpegio 5–♭7–6–5 y resuelve a la 3.ª de I.'
        },
        '3': {
            title: 'Frase del 3 (5–4–3–2–1–3–5–♭7 → I)',
            semis: [7, 5, 4, 2, 0, 4, 7, 10],
            dirs: [null, null, null, null, null, null, null, 'b'],
            labels: ['5', '4', '3', '2', '1', '3', '5', '♭7'],
            resSemi: 9, resLbl: '3 (Res)',
            desc: 'Desciende 5–4–3–2–1, asciende arpegio 1–3–5–♭7 y resuelve por semitono descendente (♭7→3) hacia I.'
        },
        '2': {
            title: 'Frase del 2 (5–4–3–2–1–♮7–♭9–3 → I)',
            semis: [7, 5, 4, 2, 0, -1, 1, 4],
            dirs: [null, null, null, null, null, '#', 'b', null],
            labels: ['5', '4', '3', '2', '1', '♮7', '♭9', '3'],
            resSemi: 5, resLbl: '1 (Res)',
            desc: 'Giro bebop 5–4–3–2 con rodeo ♮7–♭9 hacia la 3.ª, resolviendo por semitono ascendente a la tónica de I.'
        },
        'chain': {
            title: 'Encadenamiento (5 → 4 → 3 → 2 → I)',
            semis: [7, 5, 4, 2, 3, 4, 7, 10, 9, 7, 5, 4, 2, 1, 2, 4],
            dirs: [null, null, null, null, '#', null, null, 'b', null, null, null, null, null, 'b', null, null],
            labels: ['5', '4', '3', '2', '♯2', '3', '5', '♭7', '6', '5', '4', '3', '2', '♭9', '9', '3'],
            resSemi: 5, resLbl: '1 (Res)',
            desc: 'Las 4 frases conectadas de forma continua y orgánica en 2 compases de 4/4 con resolución final a I.'
        }
    };
    const d = defs[phraseKey] || defs['5'];
    const events = d.semis.map((s, i) => ({
        type: 'note', concertNote: sp(s, d.dirs[i]), duration: '8n', slots: 1,
        isTarget: i === 0 || i === d.semis.length - 1, degreeLabel: d.labels[i]
    }));
    const resBarEvents = [
        { type: 'note', concertNote: spRes(d.resSemi), duration: '2n', slots: 4, isTarget: true, degreeLabel: d.resLbl },
        { type: 'rest', duration: '2n', slots: 4 }
    ];
    return { ...d, events, resRoot, resBarEvents };
}

/**
 * Builds the 6 Diatonic Bebop Practice Routine drills (Thirds, Triads in Triplets,
 * 7th Arpeggios I-VII, Off-beat Chromatic + Triplet Arpeggio, Diatonic Pivoting & ii-V-I Phrases),
 * with EVERY measure summing to EXACT 4/4 (8 eighth-note slots) and real VexFlow tuplets!
 */
function buildBebopDiatonicRoutineBars(rootNote, drillKey = 'triads') {
    const rM = getMidiFromNoteName(`${rootNote}4`);
    const maj = [0, 2, 4, 5, 7, 9, 11];
    // 2 octaves + extra degrees for smooth ascending diatonic patterns (indices 0..15)
    const degMidi = (idx) => rM + maj[idx % 7] + Math.floor(idx / 7) * 12;
    const spMaj = (midi, dir = null) => bebopSpell(midi, rootNote, 'major', dir);

    const diaRoots = maj.map(semi => transposeChordRoot(rootNote, semi));
    const diaTypes = ['maj7', 'm7', 'm7', 'maj7', '7', 'm7', 'm7b5'];
    const diaSyms = ['maj7', 'm7', 'm7', 'maj7', '7', 'm7', 'm7♭5'];
    const diaScales = ['ionian', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'aeolian', 'locrian'];
    const diaRoman = ['IΔ7', 'ii7', 'iii7', 'IVΔ7', 'V7', 'vi7', 'viiø', 'IΔ7'];

    const packBar = (events, chRoot, sym, chType, scKey, tag, idx) => {
        const packed = packEventsIntoExact44Bars(events, chRoot, sym, chType, scKey, tag);
        return packed.map((b, j) => ({ ...b, barIndex: idx + j }));
    };

    if (drillKey === 'thirds') {
        // Ej. 3: Terceras Diatónicas (1-3, 2-4, 3-5, 4-6 | 5-7, 6-8, 7-9, 8) = 2 compases exactos de 4/4
        const bar1Seq = [0, 2, 1, 3, 2, 4, 3, 5];
        const bar1Lbl = ['1', '3', '2', '4', '3', '5', '4', '6'];
        const evs1 = bar1Seq.map((d, i) => ({
            type: 'note', concertNote: spMaj(degMidi(d)), duration: '8n', slots: 1,
            isTarget: i % 2 === 0, degreeLabel: bar1Lbl[i]
        }));
        const bar2Seq = [4, 6, 5, 7, 6, 8, 7];
        const bar2Lbl = ['5', '7', '6', '8', '7', '9', '8'];
        const evs2 = bar2Seq.map((d, i) => ({
            type: 'note', concertNote: spMaj(degMidi(d)),
            duration: i === 6 ? '4n' : '8n', slots: i === 6 ? 2 : 1,
            isTarget: i % 2 === 0, degreeLabel: bar2Lbl[i]
        }));
        return [
            ...packBar(evs1, rootNote, 'maj7', 'maj7', 'ionian', 'Terceras I–IV', 0),
            ...packBar(evs2, rootNote, 'maj7', 'maj7', 'ionian', 'Terceras V–I', 1)
        ];
    }

    if (drillKey === 'triads') {
        // Ej. 4: Tríadas Diatónicas en Tresillos (4 tresillos por compás = 8 slots exactos por compás!)
        const makeTriadBar = (startDegIdx, barIdx, tag) => {
            const evs = [];
            for (let t = 0; t < 4; t++) {
                const d = startDegIdx + t;
                const tg = `dt_${barIdx}_${t}`;
                [0, 2, 4].forEach((step, k) => {
                    evs.push({
                        type: 'note',
                        concertNote: spMaj(degMidi(d + step)),
                        duration: '8n',
                        slots: 2 / 3,
                        tupletGroup: tg,
                        isTarget: k === 0,
                        degreeLabel: k === 0 ? diaRoman[d % 7] : ''
                    });
                });
            }
            return packBar(evs, rootNote, 'maj7', 'maj7', 'ionian', tag, barIdx);
        };
        return [
            ...makeTriadBar(0, 0, 'Tríadas I–IV (Tresillo)'),
            ...makeTriadBar(4, 1, 'Tríadas V–I (Tresillo)')
        ];
    }

    if (drillKey === 'sevenths') {
        // Ej. 5: Cuatríadas Diatónicas I-VII (2 arpegios de 4 corcheas por compás = 4 compases exactos!)
        const pairs = [[0, 1], [2, 3], [4, 5], [6, 7]];
        const bars = [];
        pairs.forEach(([dA, dB], bIdx) => {
            const evs = [];
            [dA, dB].forEach(d => {
                const octShift = d >= 5 ? -12 : 0;
                [0, 2, 4, 6].forEach((step, k) => {
                    evs.push({
                        type: 'note',
                        concertNote: spMaj(degMidi(d + step) + octShift),
                        duration: '8n',
                        slots: 1,
                        isTarget: k === 0 || k === 3,
                        degreeLabel: k === 0 ? diaRoman[d % 7] : ['1', '3', '5', '7'][k]
                    });
                });
            });
            const rA = diaRoots[dA % 7];
            bars.push(...packBar(evs, rA, diaSyms[dA % 7], diaTypes[dA % 7], diaScales[dA % 7], `${diaRoman[dA % 7]} → ${diaRoman[dB % 7]}`, bIdx));
        });
        return bars;
    }

    if (drillKey === 'chromTriplet') {
        // Ej. 6 & 7: Aproximación Cromática a Contratiempo + Cuatríada en Tresillo (I -> ii -> iii -> IV)
        const bars = [];
        for (let d = 0; d < 4; d++) {
            const chRoot = diaRoots[d];
            const chType = diaTypes[d];
            const scKey = diaScales[d];
            const baseMidi = degMidi(d);
            const tg = `dct_${d}`;
            const evs = [
                { type: 'rest', duration: '8n', slots: 1 },
                { type: 'note', concertNote: spMaj(baseMidi - 1, '#'), duration: '8n', slots: 1, isTarget: true, degreeLabel: 'CB' },
                { type: 'note', concertNote: spMaj(degMidi(d)), duration: '8n', slots: 2 / 3, tupletGroup: tg, isTarget: false, degreeLabel: '1' },
                { type: 'note', concertNote: spMaj(degMidi(d + 2)), duration: '8n', slots: 2 / 3, tupletGroup: tg, isTarget: false, degreeLabel: '3' },
                { type: 'note', concertNote: spMaj(degMidi(d + 4)), duration: '8n', slots: 2 / 3, tupletGroup: tg, isTarget: false, degreeLabel: '5' },
                { type: 'note', concertNote: spMaj(degMidi(d + 6)), duration: '8n', slots: 1, isTarget: true, degreeLabel: '7' },
                { type: 'note', concertNote: spMaj(degMidi(d + 5)), duration: '8n', slots: 1, isTarget: false, degreeLabel: '6' },
                { type: 'note', concertNote: spMaj(degMidi(d + 4)), duration: '4n', slots: 2, isTarget: true, degreeLabel: '5' }
            ];
            bars.push(...packBar(evs, chRoot, diaSyms[d], chType, scKey, `${diaRoman[d]} · CB + Tresillo`, d));
        }
        return bars;
    }

    if (drillKey === 'pivotDiatonic') {
        // Ej. 9a, 9b & 11: Arpegios Diatónicos con Pivoting (8↓ - 3 - 5 - 7 - 6 - 5 - 4 - 3)
        const bars = [];
        for (let d = 0; d < 4; d++) {
            const chRoot = diaRoots[d];
            const chType = diaTypes[d];
            const scKey = diaScales[d];
            const midis = [
                degMidi(d) + 12,
                degMidi(d + 2),
                degMidi(d + 4),
                degMidi(d + 6),
                degMidi(d + 5),
                degMidi(d + 4),
                degMidi(d + 3),
                degMidi(d + 2)
            ];
            const lbls = ['8↓', '3', '5', '7', '6', '5', '4', '3'];
            const evs = midis.map((m, i) => ({
                type: 'note', concertNote: spMaj(m), duration: '8n', slots: 1,
                isTarget: i === 0 || i === 3 || i === 7, degreeLabel: lbls[i]
            }));
            bars.push(...packBar(evs, chRoot, diaSyms[d], chType, scKey, `${diaRoman[d]} · Pivot`, d));
        }
        return bars;
    }

    // 'iivi' — Ej. 1, 8, 10, 12, 13: Frase Bebop sobre ii7 - V7 - IΔ7 combinando tresillos, aprox. cromática y pivoting!
    const iiRoot = diaRoots[1];
    const vRoot = diaRoots[4];
    const bar1Evs = [
        { type: 'rest', duration: '8n', slots: 1 },
        { type: 'note', concertNote: spMaj(degMidi(1) - 1, '#'), duration: '8n', slots: 1, isTarget: true, degreeLabel: 'CB' },
        { type: 'note', concertNote: spMaj(degMidi(1)), duration: '8n', slots: 2 / 3, tupletGroup: 'iivi_1', isTarget: false, degreeLabel: '1' },
        { type: 'note', concertNote: spMaj(degMidi(3)), duration: '8n', slots: 2 / 3, tupletGroup: 'iivi_1', isTarget: false, degreeLabel: '♭3' },
        { type: 'note', concertNote: spMaj(degMidi(5)), duration: '8n', slots: 2 / 3, tupletGroup: 'iivi_1', isTarget: false, degreeLabel: '5' },
        { type: 'note', concertNote: spMaj(degMidi(7)), duration: '8n', slots: 1, isTarget: true, degreeLabel: '♭7' },
        { type: 'note', concertNote: spMaj(degMidi(6)), duration: '8n', slots: 1, isTarget: false, degreeLabel: '6' },
        { type: 'note', concertNote: spMaj(degMidi(5)), duration: '8n', slots: 1, isTarget: false, degreeLabel: '5' },
        { type: 'note', concertNote: spMaj(degMidi(4) + 1, 'b'), duration: '8n', slots: 1, isTarget: true, degreeLabel: '→' }
    ];
    // Wait: slots check for bar1Evs = 1 + 1 + 2 + 1 + 1 + 1 + 1 = 8 slots exact!
    const bar2Midis = [degMidi(4) + 12, degMidi(6), degMidi(8), degMidi(10), degMidi(9), degMidi(8), degMidi(7), degMidi(6)];
    const bar2Lbls = ['8↓', '3', '5', '♭7', '6', '5', '4', '3'];
    const bar2Evs = bar2Midis.map((m, i) => ({
        type: 'note', concertNote: bebopSpell(m, vRoot, 'dominant'), duration: '8n', slots: 1,
        isTarget: i === 0 || i === 3 || i === 7, degreeLabel: bar2Lbls[i]
    }));
    const bar3Evs = [
        { type: 'note', concertNote: spMaj(degMidi(2)), duration: '8n', slots: 2 / 3, tupletGroup: 'iivi_3', isTarget: true, degreeLabel: '3' },
        { type: 'note', concertNote: spMaj(degMidi(4)), duration: '8n', slots: 2 / 3, tupletGroup: 'iivi_3', isTarget: false, degreeLabel: '5' },
        { type: 'note', concertNote: spMaj(degMidi(6)), duration: '8n', slots: 2 / 3, tupletGroup: 'iivi_3', isTarget: false, degreeLabel: '7' },
        { type: 'note', concertNote: spMaj(degMidi(5)), duration: '8n', slots: 1, isTarget: false, degreeLabel: '6' },
        { type: 'note', concertNote: spMaj(degMidi(4)), duration: '8n', slots: 1, isTarget: true, degreeLabel: '5' },
        { type: 'note', concertNote: spMaj(degMidi(3)), duration: '8n', slots: 1, isTarget: false, degreeLabel: '4' },
        { type: 'note', concertNote: spMaj(degMidi(2)), duration: '8n', slots: 1, isTarget: true, degreeLabel: '3' },
        { type: 'note', concertNote: spMaj(degMidi(1)), duration: '8n', slots: 1, isTarget: false, degreeLabel: '2' },
        { type: 'note', concertNote: spMaj(degMidi(0)), duration: '8n', slots: 1, isTarget: true, degreeLabel: '1' }
    ];
    // bar3Evs slots = 2 (triplet) + 6 (six eighths) = 8 slots exact!
    const bar4Evs = [
        { type: 'note', concertNote: spMaj(degMidi(1)), duration: '8n', slots: 1, isTarget: false, degreeLabel: '2' },
        { type: 'note', concertNote: spMaj(degMidi(1) + 1, '#'), duration: '8n', slots: 1, isTarget: true, degreeLabel: '♯2' },
        { type: 'note', concertNote: spMaj(degMidi(2)), duration: '8n', slots: 1, isTarget: true, degreeLabel: '3' },
        { type: 'note', concertNote: spMaj(degMidi(4)), duration: '8n', slots: 1, isTarget: false, degreeLabel: '5' },
        { type: 'note', concertNote: spMaj(degMidi(5)), duration: '8n', slots: 1, isTarget: false, degreeLabel: '6' },
        { type: 'note', concertNote: spMaj(degMidi(4)), duration: '8n', slots: 1, isTarget: false, degreeLabel: '5' },
        { type: 'note', concertNote: spMaj(degMidi(0)), duration: '4n', slots: 2, isTarget: true, degreeLabel: '1' }
    ];
    return [
        ...packBar(bar1Evs, iiRoot, 'm7', 'm7', 'dorian', 'ii7 · CB + Tresillo', 0),
        ...packBar(bar2Evs, vRoot, '7', '7', 'mixolydian', 'V7 · Pivot', 1),
        ...packBar(bar3Evs, rootNote, 'maj7', 'maj7', 'ionian', 'IΔ7 · Tríada Tresillo', 2),
        ...packBar(bar4Evs, rootNote, 'maj7', 'maj7', 'ionian', 'IΔ7 · Res.', 3)
    ];
}

/**
 * Generates a 1-bar Diatonic Bebop cell (triad triplets, 7th arpeggio, or chromatic+triplet)
 * adapted to any chord bar for full-tune integration (L3, L9 & Repertoire).
 */
function buildBebopDiatonicBarEvents(bar, variantSeed = 0, barUid = 'd') {
    const r = getMidiFromNoteName(`${bar.root}4`);
    const sType = bar.chordType === '7' ? 'dominant' : (bar.chordType === 'm7' || bar.chordType === 'm7b5' ? 'minor' : 'major');
    const scKey = bar.scaleType || (sType === 'dominant' ? 'mixolydian' : (sType === 'minor' ? 'dorian' : 'ionian'));
    const formula = (SCALE_FORMULAS[scKey] && SCALE_FORMULAS[scKey].intervals) || [0, 2, 4, 5, 7, 9, 10];
    const degMidi = (idx) => r + formula[idx % 7] + Math.floor(idx / 7) * 12;
    const sp = (midi, dir = null) => bebopSpell(midi, bar.root, sType, dir);

    const mode = Math.abs(variantSeed) % 3;
    if (mode === 0) {
        // Diatonic triad triplets (I-ii) + descending scale (2+2+4 = 8 slots)
        const tg1 = `db1_${barUid}`;
        const tg2 = `db2_${barUid}`;
        return {
            tag: 'Tríadas Tresillo',
            events: [
                { type: 'note', concertNote: sp(degMidi(0)), duration: '8n', slots: 2 / 3, startSlot: 0, tupletGroup: tg1, isTarget: true, degreeLabel: '1' },
                { type: 'note', concertNote: sp(degMidi(2)), duration: '8n', slots: 2 / 3, startSlot: 0.67, tupletGroup: tg1, isTarget: false, degreeLabel: '3' },
                { type: 'note', concertNote: sp(degMidi(4)), duration: '8n', slots: 2 / 3, startSlot: 1.33, tupletGroup: tg1, isTarget: false, degreeLabel: '5' },
                { type: 'note', concertNote: sp(degMidi(1)), duration: '8n', slots: 2 / 3, startSlot: 2, tupletGroup: tg2, isTarget: false, degreeLabel: '2' },
                { type: 'note', concertNote: sp(degMidi(3)), duration: '8n', slots: 2 / 3, startSlot: 2.67, tupletGroup: tg2, isTarget: false, degreeLabel: '4' },
                { type: 'note', concertNote: sp(degMidi(5)), duration: '8n', slots: 2 / 3, startSlot: 3.33, tupletGroup: tg2, isTarget: false, degreeLabel: '6' },
                { type: 'note', concertNote: sp(degMidi(4)), duration: '8n', slots: 1, startSlot: 4, isTarget: true, degreeLabel: '5' },
                { type: 'note', concertNote: sp(degMidi(3)), duration: '8n', slots: 1, startSlot: 5, isTarget: false, degreeLabel: '4' },
                { type: 'note', concertNote: sp(degMidi(2)), duration: '8n', slots: 1, startSlot: 6, isTarget: true, degreeLabel: '3' },
                { type: 'note', concertNote: sp(degMidi(1)), duration: '8n', slots: 1, startSlot: 7, isTarget: false, degreeLabel: '2' }
            ]
        };
    }
    if (mode === 1) {
        // Diatonic 7th arpeggio + chromatic enclosure to 5th (8 eighths = 8 slots)
        const midis = [degMidi(0), degMidi(2), degMidi(4), degMidi(6), degMidi(5), degMidi(4) - 1, degMidi(4), degMidi(2)];
        const lbls = ['1', '3', '5', '7', '6', 'CB', '5', '3'];
        return {
            tag: 'Cuatríada I–VII',
            events: midis.map((m, i) => ({
                type: 'note', concertNote: sp(m, i === 5 ? '#' : null), duration: '8n', slots: 1, startSlot: i,
                isTarget: i === 0 || i === 3 || i === 6, degreeLabel: lbls[i]
            }))
        };
    }
    // Off-beat chromatic approach + triplet 1-3-5 -> 7-6-5 (exact 8 slots)
    const tg = `db3_${barUid}`;
    return {
        tag: 'CB + Tresillo',
        events: [
            { type: 'rest', duration: '8n', slots: 1, startSlot: 0 },
            { type: 'note', concertNote: sp(degMidi(0) - 1, '#'), duration: '8n', slots: 1, startSlot: 1, isTarget: true, degreeLabel: 'CB' },
            { type: 'note', concertNote: sp(degMidi(0)), duration: '8n', slots: 2 / 3, startSlot: 2, tupletGroup: tg, isTarget: false, degreeLabel: '1' },
            { type: 'note', concertNote: sp(degMidi(2)), duration: '8n', slots: 2 / 3, startSlot: 2.67, tupletGroup: tg, isTarget: false, degreeLabel: '3' },
            { type: 'note', concertNote: sp(degMidi(4)), duration: '8n', slots: 2 / 3, startSlot: 3.33, tupletGroup: tg, isTarget: false, degreeLabel: '5' },
            { type: 'note', concertNote: sp(degMidi(6)), duration: '8n', slots: 1, startSlot: 4, isTarget: true, degreeLabel: '7' },
            { type: 'note', concertNote: sp(degMidi(5)), duration: '8n', slots: 1, startSlot: 5, isTarget: false, degreeLabel: '6' },
            { type: 'note', concertNote: sp(degMidi(4)), duration: '4n', slots: 2, startSlot: 6, isTarget: true, degreeLabel: '5' }
        ]
    };
}

/**
 * Builds the 7 classic Bebop V7->I Resolution Schemes & Phrase Endings (on upbeats 1& / 3&)
 * in EXACT 4/4 (8 slots per bar), transposed to `rootNote` (V7 root resolving to I = +5 st).
 */
function buildBebopEndingsAndV7IBars(rootNote, schemeKey = 'v7i_1') {
    const r = getMidiFromNoteName(`${rootNote}4`);
    const resRoot = transposeChordRoot(rootNote, 5); // e.g., C7 -> F
    const spDom = (semi, dir = null) => bebopSpell(r + semi, rootNote, 'dominant', dir);
    const spRes = (semi, dir = null) => bebopSpell(r + semi, resRoot, 'major', dir);

    const packBar = (events, chRoot, sym, chType, scKey, tag, idx) => {
        const packed = packEventsIntoExact44Bars(events, chRoot, sym, chType, scKey, tag);
        return packed.map((b, j) => ({ ...b, barIndex: idx + j }));
    };

    if (schemeKey === 'v7i_1') {
        // Esquema 1 (V7 -> I): C-D-E-F-G-A-Bb-A | G-F-E-D-C-E-G-Bb | A (whole)
        const b1Semis = [0, 2, 4, 5, 7, 9, 10, 9];
        const b1Lbls = ['1', '2', '3', '4', '5', '6', '♭7', '6'];
        const b2Semis = [7, 5, 4, 2, 0, 4, 7, 10];
        const b2Lbls = ['5', '4', '3', '2', '1', '3', '5', '♭7'];
        const ev1 = b1Semis.map((s, i) => ({ type: 'note', concertNote: spDom(s), duration: '8n', slots: 1, isTarget: i === 0 || i === 6, degreeLabel: b1Lbls[i] }));
        const ev2 = b2Semis.map((s, i) => ({ type: 'note', concertNote: spDom(s), duration: '8n', slots: 1, isTarget: i === 4 || i === 7, degreeLabel: b2Lbls[i] }));
        const ev3 = [{ type: 'note', concertNote: spRes(9), duration: '1n', slots: 8, isTarget: true, degreeLabel: '3 (Res)' }];
        return [
            ...packBar(ev1, rootNote, '7', '7', 'mixolydian', 'Esq. 1 · Esc. 1→♭7', 0),
            ...packBar(ev2, rootNote, '7', '7', 'mixolydian', 'Desc. + Arp. 1–3–5–♭7', 1),
            ...packBar(ev3, resRoot, 'maj7', 'maj7', 'ionian', 'Res. ♭7→3', 2)
        ];
    }

    if (schemeKey === 'v7i_2') {
        // Esquema 2 (V7 -> I con °7/♭5): C-D-E-F-G-A-Bb-A | G-F-Gb-Eb-C-A-Gb-F~ | ~F (redonda ligada!)
        const b1Semis = [0, 2, 4, 5, 7, 9, 10, 9];
        const b1Lbls = ['1', '2', '3', '4', '5', '6', '♭7', '6'];
        const b2Semis = [7, 5, 6, 3, 0, -3, 6, 5];
        const b2Dirs = [null, null, 'b', 'b', null, null, 'b', null];
        const b2Lbls = ['5', '4', '♭5', '♯9', '1', '6', '♭5', '4→1'];
        const ev1 = b1Semis.map((s, i) => ({ type: 'note', concertNote: spDom(s), duration: '8n', slots: 1, isTarget: i === 0 || i === 6, degreeLabel: b1Lbls[i] }));
        const ev2 = b2Semis.map((s, i) => ({
            type: 'note', concertNote: spDom(s, b2Dirs[i]), duration: '8n', slots: 1,
            isTarget: i === 2 || i === 6 || i === 7, degreeLabel: b2Lbls[i],
            tieToNext: i === 7
        }));
        const ev3 = [{ type: 'note', concertNote: spRes(5), duration: '1n', slots: 8, isTarget: true, degreeLabel: '1 (Lig.)', tieFromPrev: true }];
        return [
            ...packBar(ev1, rootNote, '7', '7', 'mixolydian', 'Esq. 2 · Esc. 1→♭7', 0),
            ...packBar(ev2, rootNote, '7', '7', 'mixolydian', 'Arp. °7 (♭5–♯9–1–6)', 1),
            ...packBar(ev3, resRoot, 'maj7', 'maj7', 'ionian', 'Res. ♭5→1 (Lig.)', 2)
        ];
    }

    if (schemeKey === 'ending1') {
        // Final #1: 1 - 7 - b7 - 9 - 6 - 5 (aterriza en contratiempo 3& + silencio de negra)
        const semis = [12, 11, 10, 14, 9, 7];
        const dirs = [null, '#', 'b', null, null, null];
        const lbls = ['1', '7', '♭7', '9', '6', '5 (3&)'];
        const ev = [
            ...semis.map((s, i) => ({ type: 'note', concertNote: spDom(s, dirs[i]), duration: '8n', slots: 1, isTarget: i === 0 || i === 5, degreeLabel: lbls[i] })),
            { type: 'rest', duration: '4n', slots: 2 }
        ];
        return packBar(ev, rootNote, '7', '7', 'mixolydian', 'Final #1 (en 3&)', 0);
    }

    if (schemeKey === 'ending2') {
        // Final #2: Anacrusa (9 - 1) | b7 - 9 - 6 - 5 - 1 - b7 (en 3&, tono entero 1-b7 porque termina!)
        const ev1 = [
            { type: 'rest', duration: '2n', slots: 4 },
            { type: 'rest', duration: '4n', slots: 2 },
            { type: 'note', concertNote: spDom(14), duration: '8n', slots: 1, isTarget: false, degreeLabel: '9' },
            { type: 'note', concertNote: spDom(12), duration: '8n', slots: 1, isTarget: true, degreeLabel: '1' }
        ];
        const b2Semis = [10, 14, 9, 7, 12, 10];
        const b2Lbls = ['♭7', '9', '6', '5', '1', '♭7 (3&)'];
        const ev2 = [
            ...b2Semis.map((s, i) => ({ type: 'note', concertNote: spDom(s), duration: '8n', slots: 1, isTarget: i === 0 || i === 5, degreeLabel: b2Lbls[i] })),
            { type: 'rest', duration: '4n', slots: 2 }
        ];
        return [
            ...packBar(ev1, rootNote, '7', '7', 'mixolydian', 'Anacrusa Final #2', 0),
            ...packBar(ev2, rootNote, '7', '7', 'mixolydian', 'Final #2 (1–♭7 en 3&)', 1)
        ];
    }

    if (schemeKey === 'endA') {
        // Ejemplo (A): termina en contratiempo del tiempo 1 (1&) usando tono entero 1 - b7
        const b1Semis = [14, 16, 14, 12, 10, 14, 9, 7];
        const b1Lbls = ['9', '3', '9', '1', '♭7', '9', '6', '5'];
        const ev1 = b1Semis.map((s, i) => ({ type: 'note', concertNote: spDom(s), duration: '8n', slots: 1, isTarget: i === 3 || i === 7, degreeLabel: b1Lbls[i] }));
        const ev2 = [
            { type: 'note', concertNote: spDom(12), duration: '8n', slots: 1, isTarget: false, degreeLabel: '1' },
            { type: 'note', concertNote: spDom(10), duration: '8n', slots: 1, isTarget: true, degreeLabel: '♭7 (1&)' },
            { type: 'rest', duration: '4n', slots: 2 },
            { type: 'rest', duration: '2n', slots: 4 }
        ];
        return [
            ...packBar(ev1, rootNote, '7', '7', 'mixolydian', 'Ej. (A) · Línea Bebop', 0),
            ...packBar(ev2, rootNote, '7', '7', 'mixolydian', 'Cierre en 1& (tono)', 1)
        ];
    }

    if (schemeKey === 'endB') {
        // Ejemplo (B): sube 1-2-3-4-5-4-3-2 | Final #1 (1-7-b7-9-6-5 en 3&)
        const b1Semis = [12, 14, 16, 17, 19, 17, 16, 14];
        const b1Lbls = ['1', '2', '3', '4', '5', '4', '3', '2'];
        const ev1 = b1Semis.map((s, i) => ({ type: 'note', concertNote: spDom(s), duration: '8n', slots: 1, isTarget: i === 0 || i === 4, degreeLabel: b1Lbls[i] }));
        const b2Semis = [12, 11, 10, 14, 9, 7];
        const b2Dirs = [null, '#', 'b', null, null, null];
        const b2Lbls = ['1', '7', '♭7', '9', '6', '5 (3&)'];
        const ev2 = [
            ...b2Semis.map((s, i) => ({ type: 'note', concertNote: spDom(s, b2Dirs[i]), duration: '8n', slots: 1, isTarget: i === 0 || i === 5, degreeLabel: b2Lbls[i] })),
            { type: 'rest', duration: '4n', slots: 2 }
        ];
        return [
            ...packBar(ev1, rootNote, '7', '7', 'mixolydian', 'Ej. (B) · Arco 1–5–2', 0),
            ...packBar(ev2, rootNote, '7', '7', 'mixolydian', 'Final #1 en 3&', 1)
        ];
    }

    // 'cont': Regla de Continuación (usa semitono cromático 1-7-b7 porque la línea CONTINÚA)
    const c1Semis = [14, 16, 14, 12, 10, 14, 9, 7];
    const c1Lbls = ['9', '3', '9', '1', '♭7', '9', '6', '5'];
    const c2Semis = [12, 11, 10, 9, 7, 5, 4, 2];
    const c2Dirs = [null, '#', 'b', null, null, null, null, null];
    const c2Lbls = ['1', '(7)', '♭7', '6', '5', '4', '3', '2'];
    const c3Semis = [0, -1, -2, 2, 0, -2];
    const c3Dirs = [null, '#', 'b', null, null, 'b'];
    const c3Lbls = ['1', '7', '♭7', '9', '1', '♭7 (3&)'];
    const ev1 = c1Semis.map((s, i) => ({ type: 'note', concertNote: spDom(s), duration: '8n', slots: 1, isTarget: i === 3 || i === 7, degreeLabel: c1Lbls[i] }));
    const ev2 = c2Semis.map((s, i) => ({ type: 'note', concertNote: spDom(s, c2Dirs[i]), duration: '8n', slots: 1, isTarget: i === 0 || i === 1 || i === 2, degreeLabel: c2Lbls[i] }));
    const ev3 = [
        ...c3Semis.map((s, i) => ({ type: 'note', concertNote: spDom(s, c3Dirs[i]), duration: '8n', slots: 1, isTarget: i === 0 || i === 5, degreeLabel: c3Lbls[i] })),
        { type: 'rest', duration: '4n', slots: 2 }
    ];
    return [
        ...packBar(ev1, rootNote, '7', '7', 'mixolydian', 'Regla · Línea', 0),
        ...packBar(ev2, rootNote, '7', '7', 'mixolydian', 'Continúa: 1–(7)–♭7', 1),
        ...packBar(ev3, rootNote, '7', '7', 'mixolydian', 'Termina: 1–♭7 (3&)', 2)
    ];
}

/**
 * Generates a 1-bar Bebop Ending / V7->I Scheme cell for full-tune integration (L8, L10 & Repertoire).
 */
function buildBebopEndingBarEvents(bar, variantSeed = 0) {
    const r = getMidiFromNoteName(`${bar.root}4`);
    const sType = bar.chordType === '7' ? 'dominant' : (bar.chordType === 'm7' || bar.chordType === 'm7b5' ? 'minor' : 'major');
    const sp = (semi, dir = null) => bebopSpell(r + semi, bar.root, sType, dir);
    const mode = Math.abs(variantSeed) % 3;

    if (mode === 0 && bar.chordType === '7') {
        // V7->I Esquema 2 (Disminuido b5-♯9-1-6-b5->4)
        const semis = [7, 5, 6, 3, 0, -3, 6, 5];
        const dirs = [null, null, 'b', 'b', null, null, 'b', null];
        const lbls = ['5', '4', '♭5', '♯9', '1', '6', '♭5', '→1'];
        return {
            tag: 'Esq. V7→I (°7)',
            events: semis.map((s, i) => ({
                type: 'note', concertNote: sp(s, dirs[i]), duration: '8n', slots: 1, startSlot: i,
                isTarget: i === 2 || i === 7, degreeLabel: lbls[i]
            }))
        };
    }
    if (mode === 1) {
        // Final #1: 1 - 7 - b7 - 9 - 6 - 5 (3&) + 4n rest
        const semis = [12, 11, 10, 14, 9, 7];
        const dirs = [null, '#', 'b', null, null, null];
        const lbls = ['1', '7', '♭7', '9', '6', '5 (3&)'];
        return {
            tag: 'Final #1 (3&)',
            events: [
                ...semis.map((s, i) => ({
                    type: 'note', concertNote: sp(s, dirs[i]), duration: '8n', slots: 1, startSlot: i,
                    isTarget: i === 0 || i === 5, degreeLabel: lbls[i]
                })),
                { type: 'rest', duration: '4n', slots: 2, startSlot: 6 }
            ]
        };
    }
    // V7->I Esquema 1: 5 - 4 - 3 - 2 - 1 - 3 - 5 - b7
    const i3 = sType === 'minor' ? 3 : 4;
    const i7 = sType === 'major' ? 11 : 10;
    const semis = [7, 5, i3, 2, 0, i3, 7, i7];
    const lbls = ['5', '4', '3', '2', '1', '3', '5', '7'];
    return {
        tag: 'Esq. V7→I (Arp)',
        events: semis.map((s, i) => ({
            type: 'note', concertNote: sp(s), duration: '8n', slots: 1, startSlot: i,
            isTarget: i === 4 || i === 7, degreeLabel: lbls[i]
        }))
    };
}

/**
 * L10: Extensión de la Línea Bebop (Extensión desde ♭7 / ♭VIIΔ9, Deflexión en la 5.ª,
 * Encierro sobre 1/5/3, y Giros/Spins ascendentes) — exact 4/4 bars!
 */
function buildBebopExtensionBars(rootNote, modeKey = 'deflection') {
    const r = getMidiFromNoteName(`${rootNote}4`);
    const spDom = (semi, dir = null) => bebopSpell(r + semi, rootNote, 'dominant', dir);
    const packBar = (events, chRoot, sym, chType, scKey, tag, idx) => {
        const packed = packEventsIntoExact44Bars(events, chRoot, sym, chType, scKey, tag);
        return packed.map((b, j) => ({ ...b, barIndex: idx + j }));
    };

    if (modeKey === 'ext_b7') {
        const b1 = [12, 11, 10, 9, 7, 5, 4, 2];
        const l1 = ['1', '7', '♭7', '6', '5', '4', '3', '2'];
        const b2 = [-2, 2, 5, 9, 12, 11, 10, 9];
        const l2 = ['♭7', '9', '11', '13', '1', '7', '♭7', '6'];
        return [
            ...packBar(b1.map((s, i) => ({ type: 'note', concertNote: spDom(s, i === 1 ? 'b' : null), duration: '8n', slots: 1, isTarget: i === 0 || i === 4, degreeLabel: l1[i] })), rootNote, '7', '7', 'mixolydian', 'Descenso Bebop', 0),
            ...packBar(b2.map((s, i) => ({ type: 'note', concertNote: spDom(s, i === 5 ? 'b' : null), duration: '8n', slots: 1, isTarget: i === 0 || i === 4, degreeLabel: l2[i] })), rootNote, '7', '7', 'mixolydian', 'Ext. ♭VIIΔ9 (♭7→1)', 1)
        ];
    }

    if (modeKey === 'enclosure') {
        const b1 = [13, 11, 12, 11, 10, 9, 8, 6];
        const d1 = ['b', '#', null, 'b', 'b', null, 'b', '#'];
        const l1 = ['CA', 'CB', '1', '7', '♭7', '6', 'CA', 'CB'];
        const b2 = [7, 5, 4, 2, 0];
        const l2 = ['5', '4', '3', '2', '1'];
        return [
            ...packBar(b1.map((s, i) => ({ type: 'note', concertNote: spDom(s, d1[i]), duration: '8n', slots: 1, isTarget: i === 2 || i === 5, degreeLabel: l1[i] })), rootNote, '7', '7', 'mixolydian', 'Encierro en 1 y 5', 0),
            ...packBar([
                ...b2.slice(0, 4).map((s, i) => ({ type: 'note', concertNote: spDom(s), duration: '8n', slots: 1, isTarget: i === 0 || i === 2, degreeLabel: l2[i] })),
                { type: 'note', concertNote: spDom(b2[4]), duration: '4n', slots: 2, isTarget: true, degreeLabel: '1' },
                { type: 'rest', duration: '4n', slots: 2 }
            ], rootNote, '7', '7', 'mixolydian', 'Resolución en 1', 1)
        ];
    }

    if (modeKey === 'turns') {
        const b1 = [0, 2, 4, 5, 4, 5, 7, 9];
        const l1 = ['1', '2', '3', '4', '3', '4', '5', '6'];
        const b2 = [10, 11, 12, 11, 10, 9, 7, 4];
        const d2 = ['b', '#', null, 'b', 'b', null, null, null];
        const l2 = ['♭7', '7', '1', '7', '♭7', '6', '5', '3'];
        return [
            ...packBar(b1.map((s, i) => ({ type: 'note', concertNote: spDom(s), duration: '8n', slots: 1, isTarget: i === 0 || i === 4, degreeLabel: l1[i] })), rootNote, '7', '7', 'mixolydian', 'Spins 4 Notas (1→6)', 0),
            ...packBar(b2.map((s, i) => ({ type: 'note', concertNote: spDom(s, d2[i]), duration: '8n', slots: 1, isTarget: i === 2 || i === 6, degreeLabel: l2[i] })), rootNote, '7', '7', 'mixolydian', 'Giro en 1 → 5–3', 1)
        ];
    }

    // Default: Deflexión en la 5.ª (1-7-♭7-6 | 5-♯4-5-6-5-4-3-2)
    const b1 = [12, 11, 10, 9, 7, 6, 7, 9];
    const d1 = [null, 'b', 'b', null, null, '#', null, null];
    const l1 = ['1', '7', '♭7', '6', '5', '♯4', '5', '6'];
    const b2 = [7, 5, 4, 2, 0];
    const l2 = ['5', '4', '3', '2', '1'];
    return [
        ...packBar(b1.map((s, i) => ({ type: 'note', concertNote: spDom(s, d1[i]), duration: '8n', slots: 1, isTarget: i === 0 || i === 4, degreeLabel: l1[i] })), rootNote, '7', '7', 'mixolydian', 'Deflexión en 5.ª', 0),
        ...packBar([
            ...b2.slice(0, 4).map((s, i) => ({ type: 'note', concertNote: spDom(s), duration: '8n', slots: 1, isTarget: i === 0 || i === 2, degreeLabel: l2[i] })),
            { type: 'note', concertNote: spDom(b2[4]), duration: '4n', slots: 2, isTarget: true, degreeLabel: '1' },
            { type: 'rest', duration: '4n', slots: 2 }
        ], rootNote, '7', '7', 'mixolydian', 'Retoma 5→1 (Fuerte)', 1)
    ];
}

/**
 * Single-bar L10 generator for Full-Tune Solos & Repertoire (Deflexión / Encierro / Spins).
 */
function buildBebopExtensionBarEvents(bar, variantSeed = 0) {
    const r = getMidiFromNoteName(`${bar.root}4`);
    const sType = bar.chordType === '7' ? 'dominant' : (bar.chordType === 'm7' || bar.chordType === 'm7b5' ? 'minor' : 'major');
    const sp = (semi, dir = null) => bebopSpell(r + semi, bar.root, sType, dir);
    const i3 = sType === 'minor' ? 3 : 4;
    const i7 = sType === 'major' ? 11 : 10;
    const mode = Math.abs(variantSeed) % 3;

    if (mode === 0) {
        const semis = [12, 11, i7, 9, 7, 6, 7, 9];
        const dirs = [null, 'b', 'b', null, null, '#', null, null];
        const lbls = ['1', '+', '7', '6', '5', '♯4', '5', '6'];
        return {
            tag: 'Deflexión 5.ª',
            events: semis.map((s, i) => ({
                type: 'note', concertNote: sp(s, dirs[i]), duration: '8n', slots: 1, startSlot: i,
                isTarget: i === 0 || i === 4 || i === 6, degreeLabel: lbls[i]
            }))
        };
    }
    if (mode === 1) {
        const semis = [13, 11, 12, 11, i7, 9, 7, i3];
        const dirs = ['b', '#', null, 'b', 'b', null, null, null];
        const lbls = ['CA', 'CB', '1', '+', '7', '6', '5', '3'];
        return {
            tag: 'Encierro Bebop',
            events: semis.map((s, i) => ({
                type: 'note', concertNote: sp(s, dirs[i]), duration: '8n', slots: 1, startSlot: i,
                isTarget: i === 2 || i === 6, degreeLabel: lbls[i]
            }))
        };
    }
    const semis = [0, 2, i3, 5, i3, 5, 7, i7];
    const lbls = ['1', '2', '3', '4', '3', '4', '5', '7'];
    return {
        tag: 'Spins 4N',
        events: semis.map((s, i) => ({
            type: 'note', concertNote: sp(s), duration: '8n', slots: 1, startSlot: i,
            isTarget: i === 0 || i === 4 || i === 7, degreeLabel: lbls[i]
        }))
    };
}

/**
 * L11: Movimiento Perpetuo (ii7 -> V7♭9 por ciclo de cuartas), Calistenia Bebop (4 Formas),
 * y Enlaces con Escalas Simétricas (Disminuida ST y Tonos Enteros) — exact 4/4 bars!
 */
function buildBebopPerpetualSymBars(rootNote, modeKey = 'perpetual') {
    const r = getMidiFromNoteName(`${rootNote}4`);
    const vRoot = transposeChordRoot(rootNote, 5);
    const ii2Root = transposeChordRoot(rootNote, 5);
    const v2Root = transposeChordRoot(rootNote, 10);
    const spDom = (semi, dir = null) => bebopSpell(r + semi, rootNote, 'dominant', dir);
    const spOn = (midi, chRoot, st, dir = null) => bebopSpell(midi, chRoot, st, dir);
    const packBar = (events, chRoot, sym, chType, scKey, tag, idx) => {
        const packed = packEventsIntoExact44Bars(events, chRoot, sym, chType, scKey, tag);
        return packed.map((b, j) => ({ ...b, barIndex: idx + j }));
    };

    if (modeKey === 'calisthenics') {
        const b1 = [0, 2, 4, 5, 7, 5, 4, 2];
        const l1 = ['1', '2', '3', '4', '5', '4', '3', '2'];
        const b2 = [0, 2, 4, 5, 7, 9, 10, 11];
        const l2 = ['1', '2', '3', '4', '5', '6', '♭7', '7'];
        const b3 = [12, 11, 10, 9, 7, 5, 4, 2];
        const l3 = ['1', '7', '♭7', '6', '5', '4', '3', '2'];
        return [
            ...packBar(b1.map((s, i) => ({ type: 'note', concertNote: spDom(s), duration: '8n', slots: 1, isTarget: i === 0 || i === 4, degreeLabel: l1[i] })), rootNote, '7', '7', 'mixolydian', 'Calistenia (A)', 0),
            ...packBar(b2.map((s, i) => ({ type: 'note', concertNote: spDom(s, i === 7 ? '#' : null), duration: '8n', slots: 1, isTarget: i === 0 || i === 6, degreeLabel: l2[i] })), rootNote, '7', '7', 'mixolydian', 'Ascenso Bebop', 1),
            ...packBar(b3.map((s, i) => ({ type: 'note', concertNote: spDom(s, i === 1 ? 'b' : null), duration: '8n', slots: 1, isTarget: i === 0 || i === 4, degreeLabel: l3[i] })), rootNote, '7', '7', 'mixolydian', 'Descenso Bebop', 2),
            ...packBar([{ type: 'note', concertNote: spDom(0), duration: '1n', slots: 8, isTarget: true, degreeLabel: '1' }], rootNote, '7', '7', 'mixolydian', 'Cierre Tónica', 3)
        ];
    }

    if (modeKey === 'dim_link') {
        const resRoot = transposeChordRoot(rootNote, 5);
        const b1 = [0, 2, 4, 5, 7, 9, 10, 11];
        const l1 = ['1', '2', '3', '4', '5', '6', '♭7', '7'];
        const b2 = [12, 13, 15, 16, 13, 10, 7, 4];
        const d2 = [null, 'b', 'b', null, 'b', 'b', null, null];
        const l2 = ['1', '♭9', '♯9', '3', '♭9', '♭7', '5', '3'];
        return [
            ...packBar(b1.map((s, i) => ({ type: 'note', concertNote: spDom(s), duration: '8n', slots: 1, isTarget: i === 0 || i === 4, degreeLabel: l1[i] })), rootNote, '7', '7', 'mixolydian', 'Bebop Dominante', 0),
            ...packBar(b2.map((s, i) => ({ type: 'note', concertNote: spDom(s, d2[i]), duration: '8n', slots: 1, isTarget: i === 1 || i === 3 || i === 7, degreeLabel: l2[i] })), rootNote, '7♭9', '7', 'mixolydian', 'Patrón Disminuido', 1),
            ...packBar([{ type: 'note', concertNote: spOn(r + 5, resRoot, 'major'), duration: '1n', slots: 8, isTarget: true, degreeLabel: '1 (Res)' }], resRoot, 'maj7', 'maj7', 'ionian', 'Resolución 3→1', 2)
        ];
    }

    if (modeKey === 'wt_link') {
        const resRoot = transposeChordRoot(rootNote, 5);
        const b1 = [12, 11, 10, 9, 7, 5, 4, 2];
        const l1 = ['1', '7', '♭7', '6', '5', '4', '3', '2'];
        const b2 = [0, 2, 4, 6, 8, 10, 8, 6];
        const d2 = [null, null, null, '#', '#', 'b', '#', '#'];
        const l2 = ['1', '2', '3', '♯4', '♯5', '♭7', '♯5', '♯4'];
        return [
            ...packBar(b1.map((s, i) => ({ type: 'note', concertNote: spDom(s, i === 1 ? 'b' : null), duration: '8n', slots: 1, isTarget: i === 0 || i === 4, degreeLabel: l1[i] })), rootNote, '7', '7', 'mixolydian', 'Bebop Dominante', 0),
            ...packBar(b2.map((s, i) => ({ type: 'note', concertNote: spDom(s, d2[i]), duration: '8n', slots: 1, isTarget: i === 3 || i === 4 || i === 5, degreeLabel: l2[i] })), rootNote, '7♯5', '7', 'mixolydian', 'Tonos Enteros', 1),
            ...packBar([{ type: 'note', concertNote: spOn(r + 5, resRoot, 'major'), duration: '1n', slots: 8, isTarget: true, degreeLabel: '1 (Res)' }], resRoot, 'maj7', 'maj7', 'ionian', 'Res. ♯4→1', 2)
        ];
    }

    const rII1 = getMidiFromNoteName(`${rootNote}4`);
    const rV1 = rII1 + 5;
    const rII2 = rII1 + 5;
    const b1M = [rII1 + 10, rII1 + 9, rII1 + 7, rII1 + 5, rII1 + 4, rII1 + 3, rII1 + 2, rII1 + 0];
    const b1L = ['♭7', '6', '5', '4', '3+', '♭3', '2', '1'];
    const b2M = [rV1 - 5, rV1 - 7, rV1 - 8, rV1 - 5, rV1 - 2, rV1 + 1, rV1 + 0, rV1 - 2];
    const b2L = ['5', '4', '3', '5', '♭7', '♭9', '1', '♭7'];
    const b3M = [rII2 + 9, rII2 + 7, rII2 + 5, rII2 + 3, rII2 + 2, rII2 + 0, rII2 - 2, rII2 - 3];
    const b3L = ['6', '5', '4', '♭3', '2', '1', '♭7', '6'];
    const b4M = [rII2 - 5, rII2 - 7, rII2 - 8, rII2 - 5, rII2 - 2, rII2 + 1, rII2 + 0, rII2 - 2];
    const b4L = ['5', '4', '3', '5', '♭7', '♭9', '1', '♭7'];

    return [
        ...packBar(b1M.map((m, i) => ({ type: 'note', concertNote: spOn(m, rootNote, 'minor', i === 4 ? '#' : 'b'), duration: '8n', slots: 1, isTarget: i === 0 || i === 5, degreeLabel: b1L[i] })), rootNote, 'm7', 'm7', 'dorian', 'Mov. Perpetuo (ii7)', 0),
        ...packBar(b2M.map((m, i) => ({ type: 'note', concertNote: spOn(m, vRoot, 'dominant', i === 5 ? 'b' : null), duration: '8n', slots: 1, isTarget: i === 2 || i === 5, degreeLabel: b2L[i] })), vRoot, '7♭9', '7', 'mixolydian', 'Arp. V7♭9 → ii7', 1),
        ...packBar(b3M.map((m, i) => ({ type: 'note', concertNote: spOn(m, ii2Root, 'minor', 'b'), duration: '8n', slots: 1, isTarget: i === 0 || i === 3, degreeLabel: b3L[i] })), ii2Root, 'm7', 'm7', 'dorian', 'Ciclo 4.ªs (ii7)', 2),
        ...packBar(b4M.map((m, i) => ({ type: 'note', concertNote: spOn(m, v2Root, 'dominant', i === 5 ? 'b' : null), duration: '8n', slots: 1, isTarget: i === 2 || i === 5, degreeLabel: b4L[i] })), v2Root, '7♭9', '7', 'mixolydian', 'Enlace Perpetuo', 3)
    ];
}

/**
 * Single-bar L11 generator for Full-Tune Solos & Repertoire (Perpetual Motion / Diminished / Whole-Tone).
 */
function buildBebopPerpetualSymBarEvents(bar, variantSeed = 0) {
    const r = getMidiFromNoteName(`${bar.root}4`);
    const sType = bar.chordType === '7' ? 'dominant' : (bar.chordType === 'm7' || bar.chordType === 'm7b5' ? 'minor' : 'major');
    const sp = (semi, dir = null) => bebopSpell(r + semi, bar.root, sType, dir);
    const mode = Math.abs(variantSeed) % 3;

    if (bar.chordType === '7' && mode === 0) {
        const semis = [12, 13, 15, 16, 13, 10, 7, 4];
        const dirs = [null, 'b', 'b', null, 'b', 'b', null, null];
        const lbls = ['1', '♭9', '♯9', '3', '♭9', '♭7', '5', '3'];
        return {
            tag: 'Sim. Disminuida',
            events: semis.map((s, i) => ({
                type: 'note', concertNote: sp(s, dirs[i]), duration: '8n', slots: 1, startSlot: i,
                isTarget: i === 1 || i === 3 || i === 7, degreeLabel: lbls[i]
            }))
        };
    }
    if (bar.chordType === '7' && mode === 1) {
        const semis = [0, 2, 4, 6, 8, 10, 8, 6];
        const dirs = [null, null, null, '#', '#', 'b', '#', '#'];
        const lbls = ['1', '2', '3', '♯4', '♯5', '♭7', '♯5', '♯4'];
        return {
            tag: 'Tonos Enteros',
            events: semis.map((s, i) => ({
                type: 'note', concertNote: sp(s, dirs[i]), duration: '8n', slots: 1, startSlot: i,
                isTarget: i === 3 || i === 4 || i === 5, degreeLabel: lbls[i]
            }))
        };
    }
    const i3 = sType === 'minor' ? 3 : 4;
    const semis = [0, 2, i3, 5, 7, 5, i3, 2];
    const lbls = ['1', '2', '3', '4', '5', '4', '3', '2'];
    return {
        tag: 'Mov. Perpetuo',
        events: semis.map((s, i) => ({
            type: 'note', concertNote: sp(s), duration: '8n', slots: 1, startSlot: i,
            isTarget: i === 0 || i === 4, degreeLabel: lbls[i]
        }))
    };
}

/**
 * Splits any array of rhythmic events into EXACT 4/4 Lead Sheet bars (8 slots per bar),
 * filling trailing space cleanly with rests so VexFlow 4/4 notation is 100% textbook accurate!
 */
function packEventsIntoExact44Bars(events, rootNote, symbol, chordType, scaleKey, resourceTag = '') {
    const inst = INSTRUMENT_TRANSPOSITIONS[currentInstrument] || INSTRUMENT_TRANSPOSITIONS.C;
    const trRoot = transposeChordRoot(rootNote, inst.semitones);
    const writtenScale = SCALE_FORMULAS[scaleKey] ? buildScale(trRoot, SCALE_FORMULAS[scaleKey].intervals, 4) : null;

    const bars = [];
    let cur = [];
    let curSlots = 0;

    const flushBar = () => {
        const rounded = Math.round(curSlots * 100) / 100;
        if (rounded < 8 - 0.05) {
            const rem = Math.round(8 - rounded);
            const restMap = buildRestsForRange(8 - rem, 8);
            restMap.forEach(r => cur.push(r));
        }
        const barIdx = bars.length;
        const concertOnly = cur.filter(e => e.type === 'note').map(e => e.concertNote);
        const writtenOnly = transposeSequenceForInstrument(concertOnly, currentInstrument, writtenScale, trRoot);
        let wIdx = 0;
        const finalEvents = cur.map(e => {
            if (e.type === 'rest') return e;
            return { ...e, note: writtenOnly[wIdx++] || e.concertNote };
        });

        bars.push({
            barIndex: barIdx,
            bar: { root: rootNote, symbol, chordType, scaleType: scaleKey, secLabel: barIdx === 0 ? 'Ej' : '' },
            chordRootTransposed: trRoot,
            resourceTag: barIdx === 0 ? resourceTag : '',
            resourceType: 'scales',
            subdivision: '8n',
            events: finalEvents
        });
        cur = [];
        curSlots = 0;
    };

    events.forEach(ev => {
        const evSlots = ev.slots || 1;
        if (curSlots + evSlots > 8 + 0.05 && cur.length > 0) {
            flushBar();
        }
        cur.push({ ...ev, startSlot: Number(curSlots.toFixed(2)) });
        curSlots += evSlots;
        if (curSlots >= 8 - 0.05) {
            flushBar();
        }
    });
    if (cur.length > 0) flushBar();
    return bars;
}

/**
 * Eliminates abrupt quarter-note halts at the end of a bar by replacing the trailing half of
 * a beat-4 quarter note (or trailing rest) with a smooth chromatic/diatonic approach note
 * leading directly into a guide tone (3rd or 7th) of `nextBar`!
 * Preserves natural musical breath ONLY on phrase-ending bars (`isPhraseEnd === true`).
 */
function connectPhraseFluentlyToNextBar(rawEvents, currentBar, nextBar, isPhraseEnd = false) {
    if (!Array.isArray(rawEvents) || !rawEvents.length || !nextBar || isPhraseEnd) return rawEvents;

    // Pick a strong guide tone (3rd or 7th) of nextBar closest to our last sounding pitch
    const lastNote = [...rawEvents].reverse().find(e => e.type === 'note' && e.concertNote);
    if (!lastNote) return rawEvents;
    const lastMidi = getMidiFromNoteName(lastNote.concertNote);
    const nextRootMidi = getMidiFromNoteName(`${nextBar.root}4`);
    const nextFormula = CHORD_FORMULAS[nextBar.chordType] || CHORD_FORMULAS['7'];
    const guideSemis = [nextFormula.intervals[1] || 4, nextFormula.intervals[3] || 10, 0];
    let targetMidi = nextRootMidi + guideSemis[0];
    let bestDist = 999;
    guideSemis.forEach(semi => {
        [-12, 0, 12].forEach(oct => {
            const cand = nextRootMidi + semi + oct;
            if (cand >= 55 && cand <= 81) {
                const d = Math.abs(cand - lastMidi);
                if (d < bestDist) { bestDist = d; targetMidi = cand; }
            }
        });
    });

    // Compute smooth leading-tone approach (1 semitone below or above targetMidi, preferring direction of motion)
    const approachMidi = lastMidi <= targetMidi ? targetMidi - 1 : targetMidi + 1;
    const sType = currentBar.chordType === '7' ? 'dominant' : (currentBar.chordType === 'm7' || currentBar.chordType === 'm7b5' ? 'minor' : 'major');
    const approachNote = bebopSpell(approachMidi, currentBar.root, sType, lastMidi <= targetMidi ? '#' : 'b');

    const out = rawEvents.map(e => ({ ...e }));
    const lastIdx = out.length - 1;
    const tail = out[lastIdx];

    // Case 1: Ends on a quarter note (`4n`, 2 slots at slot 6) -> split into 8n + approach 8n at slot 7!
    if (tail.type === 'note' && (tail.duration === '4n' || tail.slots === 2)) {
        const s0 = tail.startSlot !== undefined ? tail.startSlot : 6;
        out[lastIdx] = { ...tail, duration: '8n', slots: 1, startSlot: s0 };
        out.push({
            type: 'note', concertNote: approachNote, duration: '8n', slots: 1, startSlot: s0 + 1,
            isTarget: true, degreeLabel: '→'
        });
        return out;
    }

    // Case 2: Ends with trailing rest(s) covering slot 7 -> replace slot 7 with pickup approach note!
    if (tail.type === 'rest') {
        const totalSlots = out.reduce((acc, e) => acc + (e.slots || 1), 0);
        if (Math.abs(totalSlots - 8) < 0.15) {
            if (tail.slots === 1) {
                out[lastIdx] = {
                    type: 'note', concertNote: approachNote, duration: '8n', slots: 1,
                    startSlot: 7, isTarget: true, degreeLabel: '→'
                };
            } else if (tail.slots >= 2) {
                const remSlots = tail.slots - 1;
                const s0 = tail.startSlot !== undefined ? tail.startSlot : (8 - tail.slots);
                const newRests = buildRestsForRange(s0, s0 + remSlots);
                out.splice(lastIdx, 1, ...newRests, {
                    type: 'note', concertNote: approachNote, duration: '8n', slots: 1,
                    startSlot: 7, isTarget: true, degreeLabel: '→'
                });
            }
        }
    }
    return out;
}

/**
 * Generates an IDIOMATIC JAZZ/BEBOP musical motif (not mechanical up/down scales!):
 * mixes chord-tone arpeggios, chromatic enclosures into 3rds/7ths, syncopated turns & guide-tone lines.
 */
function buildIdiomaticJazzMotif(bar, prevEndMidi, variantSeed = 0) {
    const r = getMidiFromNoteName(`${bar.root}4`);
    const sType = bar.chordType === '7' ? 'dominant' : (bar.chordType === 'm7' || bar.chordType === 'm7b5' ? 'minor' : 'major');
    const sp = (semi, dir = null) => bebopSpell(r + semi, bar.root, sType, dir);
    const ch = CHORD_FORMULAS[bar.chordType] || CHORD_FORMULAS['7'];
    const i3 = ch.intervals[1] || 4;
    const i5 = ch.intervals[2] || 7;
    const i7 = ch.intervals[3] || 10;

    const patternIdx = Math.abs(variantSeed) % 6;
    if (patternIdx === 0) {
        // Ascending arpeggio 3-5-7-9 -> chromatic enclosure -> 5th (classic Parker/Bud Powell cell!)
        const semis = [i3, i5, i7, 14, 13, 12, i7, i5];
        const lbls = ['3', '5', '7', '9', '♭9', '1', '7', '5'];
        return {
            tag: 'Arp + Enc.',
            events: semis.map((s, i) => ({
                type: 'note', concertNote: sp(s, i === 4 ? 'b' : null), duration: '8n', slots: 1, startSlot: i,
                isTarget: i === 0 || i === 3 || i === 7, degreeLabel: lbls[i]
            }))
        };
    }
    if (patternIdx === 1) {
        // Enclosure around 3rd (SA-CB-3) -> arpeggio up to 9th -> step down to 7th
        const semis = [i3 + 2, i3 - 1, i3, i5, i7, 14, 12, i7];
        const lbls = ['SA', 'CB', '3', '5', '7', '9', '8', '7'];
        return {
            tag: 'Encierro→3',
            events: semis.map((s, i) => ({
                type: 'note', concertNote: sp(s, i === 1 ? '#' : null), duration: '8n', slots: 1, startSlot: i,
                isTarget: i === 2 || i === 7, degreeLabel: lbls[i]
            }))
        };
    }
    if (patternIdx === 2) {
        // Syncopated Jazz Phrase: rest on 1, chromatic pickup into 5th -> 3rd -> 9th -> enclosure into 7th
        const semis = [i5 - 1, i5, i3, 2, 0, i7 - 1, i7];
        const lbls = ['CB', '5', '3', '9', '1', 'CB', '7'];
        return {
            tag: 'Motivo Jazz',
            events: [
                { type: 'rest', duration: '8n', slots: 1, startSlot: 0 },
                ...semis.map((s, i) => ({
                    type: 'note', concertNote: sp(s, (i === 0 || i === 5) ? '#' : null), duration: '8n', slots: 1, startSlot: i + 1,
                    isTarget: i === 1 || i === 6, degreeLabel: lbls[i]
                }))
            ]
        };
    }
    if (patternIdx === 3) {
        // Descending chord-tone pivot + enclosure into 3rd
        const semis = [i7, i5, i3, i3 - 1, i3 + 1, i3, 2, 0];
        const lbls = ['7', '5', '3', 'CB', 'CA', '3', '9', '1'];
        return {
            tag: 'Guía+Giro',
            events: semis.map((s, i) => ({
                type: 'note', concertNote: sp(s, i === 3 ? '#' : (i === 4 ? 'b' : null)), duration: '8n', slots: 1, startSlot: i,
                isTarget: i === 0 || i === 5, degreeLabel: lbls[i]
            }))
        };
    }
    if (patternIdx === 4) {
        // Omnibook Parker cell: 3-5-7-b9 (on dom7) / 3-5-7-9 (on maj/min) arch -> descending chord tones
        const topSemi = bar.chordType === '7' ? 13 : 14;
        const topLbl = bar.chordType === '7' ? '♭9' : '9';
        const semis = [i3, i5, i7, topSemi, 12, i7, i5, i3];
        const lbls = ['3', '5', '7', topLbl, '1', '7', '5', '3'];
        return {
            tag: bar.chordType === '7' ? 'Arco °7→3' : 'Arco 3–9–3',
            events: semis.map((s, i) => ({
                type: 'note', concertNote: sp(s, (bar.chordType === '7' && i === 3) ? 'b' : null),
                duration: '8n', slots: 1, startSlot: i,
                isTarget: i === 0 || i === 3 || i === 7, degreeLabel: lbls[i]
            }))
        };
    }
    // Omnibook Parker cell: 1-3-5-7 ascending arpeggio -> chromatic passing tone -> 5-3
    const semis = [0, i3, i5, i7, i7 - 1, i5, i3 + 1, i3];
    const lbls = ['1', '3', '5', '7', '+', '5', 'CA', '3'];
    return {
        tag: 'Arp+Crom.',
        events: semis.map((s, i) => ({
            type: 'note', concertNote: sp(s, (i === 4 || i === 6) ? 'b' : null),
            duration: '8n', slots: 1, startSlot: i,
            isTarget: i === 0 || i === 3 || i === 7, degreeLabel: lbls[i]
        }))
    };
}

/**
 * Shifts a concert note string (e.g. 'F#4', 'Bb5') by octaves (±12, ±24)
 * while strictly preserving its original enharmonic spelling!
 */
function shiftConcertNoteOctave(noteStr, semitoneShift) {
    if (!noteStr || !semitoneShift) return noteStr;
    const m = String(noteStr).match(/^([A-G][#b]?)(-?\d+)$/);
    if (!m) return noteStr;
    const octDelta = Math.round(semitoneShift / 12);
    return `${m[1]}${parseInt(m[2], 10) + octDelta}`;
}

/**
 * Checks whether a bar's events represent a clean 8-eighth-note-slot 4/4 grid (no 16th notes).
 */
function isExact8SlotGrid(events) {
    if (!Array.isArray(events) || !events.length) return false;
    if (events.some(e => e.duration === '16n')) return false;
    const total = events.reduce((acc, e) => acc + (e.slots !== undefined ? e.slots : (e.duration === '4n' ? 2 : (e.duration === '2n' ? 4 : 1))), 0);
    return Math.abs(total - 8) <= 0.15;
}

/**
 * OMNIBOOK / CHARLIE PARKER ORGANIC SOLO STITCHER:
 * Transforms an array of independently generated bars into ONE continuous, organic jazz solo:
 *  - Pass 1 (Continuous Register Tracking): octave-aligns each bar (±12 st within G3–G5)
 *    so bar[i+1]'s Beat 1 minimizes distance to bar[i]'s ending instead of jumping back to root+4!
 *    Also introduces natural Parker `1&` syncopated phrase entries on new 4-bar phrases.
 *  - Pass 2 (Guide-Tone Barline Glue + Phrase-End Breathing):
 *    * On non-phrase-ending bars, inspects bar[i+1]'s ACTUAL first sounding pitch (`nextMidi`)
 *      and smoothly steers slot 7 (or slots 6–7 as a 2-note Parker enclosure!) to land ±1 or ±2 st
 *      from `nextMidi` (strictly `#` ascending, `b` descending), guaranteeing zero inorganic leaps.
 *    * On phrase-ending bars (`barIdx % 4 === 3`), provides natural breathing room (Beat 3 strong
 *      chord tone + Beat 4 quarter rest) when a bar would otherwise run relentlessly without rest.
 *  - Preserves exact 4/4 (8.0 slots/bar), preserves all triplets (`tupletId`), and respects locked bars.
 */
function stitchOrganicBebopSolo(rawBarObjects) {
    if (!Array.isArray(rawBarObjects) || rawBarObjects.length < 2) return rawBarObjects;

    const SOFT_MIN = 55; // G3
    const SOFT_MAX = 79; // G5
    const HARD_MIN = 53; // F3
    const HARD_MAX = 81; // A5
    const CENTER_MIDI = 67; // G4

    const getNoteEvents = (evs) => (evs || []).filter(e => e.type === 'note' && e.concertNote);
    const isTupletEv = (e) => !!(e && (e.tupletGroup || e.tupletId || (e.slots !== undefined && Math.abs(e.slots - 2 / 3) < 0.05)));

    // ── PASS 1: Continuous Octave Register Alignment & Natural Phrase Syncopation ──
    let prevEndMidi = null;

    rawBarObjects.forEach((barObj, i) => {
        if (!barObj || !Array.isArray(barObj.rawEvents)) return;
        const notes = getNoteEvents(barObj.rawEvents);
        if (!notes.length) return;

        if (!barObj.lockRegister && prevEndMidi !== null) {
            const midis = notes.map(n => getMidiFromNoteName(n.concertNote));
            const firstMidi = midis[0];
            const barMin = Math.min(...midis);
            const barMax = Math.max(...midis);

            const candidates = [-12, 0, 12];
            let bestShift = 0;
            let bestScore = Infinity;

            candidates.forEach(shift => {
                const sMin = barMin + shift;
                const sMax = barMax + shift;
                let rangePenalty = 0;
                if (sMin < HARD_MIN) rangePenalty += (HARD_MIN - sMin) * 10;
                if (sMax > HARD_MAX) rangePenalty += (sMax - HARD_MAX) * 10;
                if (sMin < SOFT_MIN) rangePenalty += (SOFT_MIN - sMin) * 1.5;
                if (sMax > SOFT_MAX) rangePenalty += (sMax - SOFT_MAX) * 1.5;

                const dist = Math.abs((firstMidi + shift) - prevEndMidi);
                const centerPull = Math.abs(((sMin + sMax) / 2) - CENTER_MIDI) * 0.12;
                const score = dist + rangePenalty + centerPull;

                if (score < bestScore) {
                    bestScore = score;
                    bestShift = shift;
                }
            });

            if (bestShift !== 0) {
                barObj.rawEvents = barObj.rawEvents.map(ev =>
                    (ev.type === 'note' && ev.concertNote)
                        ? { ...ev, concertNote: shiftConcertNoteOctave(ev.concertNote, bestShift) }
                        : { ...ev }
                );
                barObj.modifiedByStitcher = true;
            }
        }

        // Authentic Parker `1&` syncopated phrase start on alternating 4-bar phrase boundaries
        if (barObj.allowSyncopation && !barObj.lockNotes && i > 0 && i % 8 === 4 && isExact8SlotGrid(barObj.rawEvents)) {
            const ev0 = barObj.rawEvents[0];
            if (ev0 && ev0.type === 'note' && !isTupletEv(ev0) && (ev0.slots === 1 || (ev0.slots === undefined && ev0.duration === '8n')) && barObj.rawEvents.length >= 6) {
                barObj.rawEvents[0] = { type: 'rest', duration: '8n', slots: 1, startSlot: 0 };
                barObj.modifiedByStitcher = true;
            }
        }

        const updatedNotes = getNoteEvents(barObj.rawEvents);
        if (updatedNotes.length) {
            prevEndMidi = getMidiFromNoteName(updatedNotes[updatedNotes.length - 1].concertNote);
        }
    });

    // ── PASS 2: Guide-Tone Barline Glue (±1/±2 st into bar[i+1]) & Phrase-End Breathing ──
    for (let i = 0; i < rawBarObjects.length; i++) {
        const barObj = rawBarObjects[i];
        if (!barObj || barObj.lockNotes || !isExact8SlotGrid(barObj.rawEvents)) continue;

        const bar = barObj.bar;
        const sType = bar.chordType === '7' ? 'dominant' : (bar.chordType === 'm7' || bar.chordType === 'm7b5' ? 'minor' : 'major');
        const isPhraseEnd = barObj.isPhraseEnd !== undefined ? barObj.isPhraseEnd : (i % 4 === 3);

        // Case A: Natural Parker Phrase-End Breathing on Beat 3 + Quarter Rest on Beat 4
        if (isPhraseEnd && barObj.allowBreath) {
            const hasRest = barObj.rawEvents.some(e => e.type === 'rest');
            const hasLateTuplet = barObj.rawEvents.some(e => isTupletEv(e) && (e.startSlot || 0) >= 3);
            if (!hasRest && !hasLateTuplet) {
                // Keep beats 1–2 (exact 4.0 slots)
                const kept = [];
                let accSlots = 0;
                for (const ev of barObj.rawEvents) {
                    const sl = ev.slots !== undefined ? ev.slots : (ev.duration === '4n' ? 2 : 1);
                    if (accSlots + sl <= 4.05) {
                        kept.push({ ...ev });
                        accSlots += sl;
                    } else {
                        break;
                    }
                }
                if (Math.abs(accSlots - 4) <= 0.1) {
                    const lastKeptNote = [...kept].reverse().find(e => e.type === 'note' && e.concertNote);
                    const anchorMidi = lastKeptNote ? getMidiFromNoteName(lastKeptNote.concertNote) : 67;
                    const ch = CHORD_FORMULAS[bar.chordType] || CHORD_FORMULAS['7'];
                    const rootBase = getMidiFromNoteName(`${bar.root}4`);
                    const strongSemis = bar.chordType === '7'
                        ? [0, ch.intervals[1] || 4, ch.intervals[2] || 7, ch.intervals[3] || 10]
                        : [0, ch.intervals[1] || 4, ch.intervals[2] || 7, 9];
                    const strongLbls = bar.chordType === '7' ? ['1', '3', '5', '♭7'] : ['1', '3', '5', '6'];

                    let bestTargetMidi = anchorMidi;
                    let bestLbl = '1';
                    let bestD = 999;
                    strongSemis.forEach((semi, idx) => {
                        [-12, 0, 12].forEach(oct => {
                            const cand = rootBase + semi + oct;
                            if (cand >= SOFT_MIN && cand <= SOFT_MAX) {
                                const d = Math.abs(cand - anchorMidi);
                                if (d > 0 && d < bestD) {
                                    bestD = d;
                                    bestTargetMidi = cand;
                                    bestLbl = strongLbls[idx];
                                }
                            }
                        });
                    });

                    kept.push({
                        type: 'note',
                        concertNote: bebopSpell(bestTargetMidi, bar.root, sType, bestTargetMidi >= anchorMidi ? '#' : 'b'),
                        duration: '4n',
                        slots: 2,
                        startSlot: 4,
                        isTarget: true,
                        degreeLabel: bestLbl
                    });
                    kept.push({
                        type: 'rest',
                        duration: '4n',
                        slots: 2,
                        startSlot: 6
                    });
                    if (isExact8SlotGrid(kept)) {
                        barObj.rawEvents = kept;
                        barObj.modifiedByStitcher = true;
                    }
                }
            }
            continue;
        }

        // Case B: Non-phrase-ending bar -> connect organically into bar[i+1]'s ACTUAL first sounding pitch!
        if (i >= rawBarObjects.length - 1) continue;
        const nextBarObj = rawBarObjects[i + 1];
        const nextNotes = getNoteEvents(nextBarObj ? nextBarObj.rawEvents : []);
        if (!nextNotes.length) continue;
        const nextMidi = getMidiFromNoteName(nextNotes[0].concertNote);

        const out = barObj.rawEvents.map(e => ({ ...e }));
        const lastIdx = out.length - 1;
        const tail = out[lastIdx];
        if (!tail || isTupletEv(tail)) continue;

        const pickLeadingMidi = (fromMidi) => {
            if (fromMidi === null || fromMidi === undefined) return nextMidi - 1;
            if (fromMidi < nextMidi) return nextMidi - 1; // chromatic ascending (#)
            if (fromMidi > nextMidi) return nextMidi + 1; // chromatic descending (b)
            return nextMidi - 1; // avoid static unison across barline
        };

        // Subcase B1: Ends on a quarter note (`4n`, 2 slots at slot 6) -> split into 8n + leading tone 8n at slot 7
        if (tail.type === 'note' && (tail.duration === '4n' || tail.slots === 2)) {
            const tailMidi = getMidiFromNoteName(tail.concertNote);
            const leadMidi = pickLeadingMidi(tailMidi);
            const dir = leadMidi < nextMidi ? '#' : 'b';
            const s0 = tail.startSlot !== undefined ? tail.startSlot : 6;
            out[lastIdx] = { ...tail, duration: '8n', slots: 1, startSlot: s0 };
            out.push({
                type: 'note',
                concertNote: bebopSpell(leadMidi, bar.root, sType, dir),
                duration: '8n',
                slots: 1,
                startSlot: s0 + 1,
                isTarget: false,
                degreeLabel: '→'
            });
            if (isExact8SlotGrid(out)) {
                barObj.rawEvents = out;
                barObj.modifiedByStitcher = true;
            }
            continue;
        }

        // Subcase B2: Ends with trailing rest(s) covering slot 7 -> add pickup leading tone on slot 7
        if (tail.type === 'rest') {
            const prevNoteEv = [...out].reverse().find(e => e.type === 'note' && e.concertNote);
            const prevMidi = prevNoteEv ? getMidiFromNoteName(prevNoteEv.concertNote) : nextMidi - 2;
            const leadMidi = pickLeadingMidi(prevMidi);
            const dir = leadMidi < nextMidi ? '#' : 'b';
            const leadEv = {
                type: 'note',
                concertNote: bebopSpell(leadMidi, bar.root, sType, dir),
                duration: '8n',
                slots: 1,
                startSlot: 7,
                isTarget: false,
                degreeLabel: '→'
            };
            const tailSlots = tail.slots !== undefined ? tail.slots : (tail.duration === '4n' ? 2 : (tail.duration === '2n' ? 4 : 1));
            if (tailSlots === 1) {
                out[lastIdx] = leadEv;
            } else if (tailSlots >= 2) {
                const s0 = tail.startSlot !== undefined ? tail.startSlot : (8 - tailSlots);
                const newRests = buildRestsForRange(s0, s0 + tailSlots - 1);
                out.splice(lastIdx, 1, ...newRests, leadEv);
            }
            if (isExact8SlotGrid(out)) {
                barObj.rawEvents = out;
                barObj.modifiedByStitcher = true;
            }
            continue;
        }

        // Subcase B3: Ends on an 8th note at slot 7 -> if gap is 0 (static) or > 2 st (leap!),
        // smoothly guide slot 7 (or slots 6-7 as a classic 2-note Parker enclosure!) into nextMidi!
        if (tail.type === 'note' && (tail.slots === 1 || tail.duration === '8n')) {
            const lastMidi = getMidiFromNoteName(tail.concertNote);
            const gap = Math.abs(lastMidi - nextMidi);

            if (gap === 0 || gap > 2) {
                const prevEv = lastIdx >= 1 ? out[lastIdx - 1] : null;
                const prev2Ev = lastIdx >= 2 ? out[lastIdx - 2] : null;
                const prevMidi = (prevEv && prevEv.type === 'note' && prevEv.concertNote) ? getMidiFromNoteName(prevEv.concertNote) : null;
                const prev2Midi = (prev2Ev && prev2Ev.type === 'note' && prev2Ev.concertNote) ? getMidiFromNoteName(prev2Ev.concertNote) : null;

                const canEditSlot6 = prevEv && prevEv.type === 'note' && !isTupletEv(prevEv) && (prevEv.slots === 1 || (prevEv.slots === undefined && prevEv.duration === '8n'));

                if (canEditSlot6 && prev2Midi !== null && Math.abs(prev2Midi - nextMidi) > 3) {
                    // Classic Charlie Parker 2-note enclosure / chromatic approach on beats 4 & 4&!
                    let m6, d6, m7, d7;
                    if (prev2Midi > nextMidi) {
                        // Coming from above: diatonic/chromatic upper neighbor -> chromatic lower neighbor -> UP to target!
                        m6 = nextMidi + 1;
                        d6 = 'b';
                        m7 = nextMidi - 1;
                        d7 = '#';
                    } else {
                        // Coming from below: 2 semitones below -> 1 semitone below -> UP to target!
                        m6 = nextMidi - 2;
                        d6 = '#';
                        m7 = nextMidi - 1;
                        d7 = '#';
                    }
                    out[lastIdx - 1] = {
                        ...prevEv,
                        concertNote: bebopSpell(m6, bar.root, sType, d6),
                        isTarget: false,
                        degreeLabel: 'Enc'
                    };
                    out[lastIdx] = {
                        ...tail,
                        concertNote: bebopSpell(m7, bar.root, sType, d7),
                        isTarget: false,
                        degreeLabel: '→'
                    };
                } else {
                    // Single smooth leading-tone connection on slot 7 (±1 st into nextMidi!)
                    const leadMidi = pickLeadingMidi(prevMidi);
                    const dir = leadMidi < nextMidi ? '#' : 'b';
                    out[lastIdx] = {
                        ...tail,
                        concertNote: bebopSpell(leadMidi, bar.root, sType, dir),
                        isTarget: false,
                        degreeLabel: '→'
                    };
                }

                if (isExact8SlotGrid(out)) {
                    barObj.rawEvents = out;
                    barObj.modifiedByStitcher = true;
                }
            }
        }
    }

    return rawBarObjects;
}

/**
 * Generates an IDIOMATIC, MELODICALLY CONNECTED full-tune Bebop/Jazz Lead Sheet (12-32 bars!)
 * transposed to `bebopRoot` (matching Steps A & B!), with:
 *  - Variation seed (`bebopVariationSeed`) for fresh random orderings over the same studied concepts!
 *  - Fluent bar-to-bar connection (ZERO dead quarter-note halts — fills with leading-tone approaches!)
 *  - Real Jazz/Bebop musicality (arpeggios, enclosures, guide tones, triplets, passing tones — not raw up/down scales!)
 */
function buildFullBebopTuneLeadSheet(lesson) {
    const tune = (typeof REPERTOIRE_TUNES !== 'undefined' && REPERTOIRE_TUNES.find(t => t.id === lesson.tuneId)) || REPERTOIRE_TUNES[0];
    const origRoot = getTuneOriginalRoot(tune);
    const origMidi = getMidiFromNoteName(`${origRoot}4`) % 12;
    const targetMidi = getMidiFromNoteName(`${bebopRoot}4`) % 12;
    const transposeDelta = (targetMidi - origMidi + 12) % 12;

    const flatBars = flattenTuneBars(tune, transposeDelta);
    const inst = INSTRUMENT_TRANSPOSITIONS[currentInstrument] || INSTRUMENT_TRANSPOSITIONS.C;
    const vocab = getStudentCumulativeVocabulary();

    let prevEndMidi = null;

    const pickClosestStartDeg = (barRoot, scaleKey, candidateDegs) => {
        if (prevEndMidi === null) return candidateDegs[0];
        const sc = buildScale(barRoot, SCALE_FORMULAS[scaleKey].intervals, 4);
        let bestDeg = candidateDegs[0];
        let bestDist = 999;
        candidateDegs.forEach(d => {
            const m = getMidiFromNoteName(sc[(d - 1) % 7]);
            const dist = Math.min(Math.abs(m - prevEndMidi), Math.abs(m + 12 - prevEndMidi), Math.abs(m - 12 - prevEndMidi));
            if (dist < bestDist) { bestDist = dist; bestDeg = d; }
        });
        return bestDeg;
    };

    const rawBarObjects = flatBars.map((bar, barIdx) => {
        const nextBar = flatBars[(barIdx + 1) % flatBars.length] || bar;
        const isPhraseEnd = (barIdx % 4 === 3);
        const phraseIdxCur = Math.floor(barIdx / 4);
        const phraseLocalSeed = bebopPhraseSeeds[phraseIdxCur] || 0;
        const seedShift = (barIdx + bebopVariationSeed * 3 + phraseLocalSeed * 5);
        const sType = bar.chordType === '7' ? 'dominant' : (bar.chordType === 'm7' || bar.chordType === 'm7b5' ? 'minor' : 'major');
        const scKey = bar.scaleType || (sType === 'dominant' ? 'mixolydian' : (sType === 'minor' ? 'dorian' : 'ionian'));
        const trRoot = transposeChordRoot(bar.root, inst.semitones);
        const writtenScale = SCALE_FORMULAS[scKey] ? buildScale(trRoot, SCALE_FORMULAS[scKey].intervals, 4) : null;
        const r = getMidiFromNoteName(`${bar.root}4`);
        const sp = (semi, dir = null) => bebopSpell(r + semi, bar.root, sType, dir);

        let rawEvents = [];
        let tag = '';

        // Cumulative rotation: use the lesson's main concept + idiomatic jazz phrasing + previously studied concepts!
        const n = lesson.num;
        const phraseIdx = Math.floor(barIdx / 4);

        // If student has completed Jazz Language approaches/combos AND we are on L3+, weave them every 3rd phrase!
        const useCumulativeJazzApproach = n >= 3 && vocab.unlockedApproaches.length > 0 && ((phraseIdx + bebopVariationSeed) % 3 === 2) && (barIdx % 2 === 1);

        if (n === 1) {
            // L1: 1 Nota de Paso desde Tónica alternando con motivos jazz de arpegio + encierro (música real, no solo escalas!)
            if (seedShift % 2 === 0) {
                const line = buildBarryExtraNotesLine(bar.root, sType, 1, 0);
                rawEvents = line.notes.slice(0, 8).map((cn, i) => ({
                    type: 'note', concertNote: cn, duration: '8n', slots: 1, startSlot: i,
                    isTarget: line.extraFlags[i] || i === 7, degreeLabel: line.labels[i]
                }));
                tag = '1 Nota Paso (+)';
            } else {
                const motif = buildIdiomaticJazzMotif(bar, prevEndMidi, seedShift);
                rawEvents = motif.events;
                tag = motif.tag;
            }
        } else if (useCumulativeJazzApproach) {
            // Cumulative integration of studied Jazz Language Approach resolving smoothly to closest chord tone!
            const allAppr = Object.entries(APPROACH_DEFINITIONS).filter(([k]) => k !== 'Favoritos').flatMap(([, v]) => v);
            const chosenId = vocab.unlockedApproaches[seedShift % vocab.unlockedApproaches.length];
            const appr = allAppr.find(a => a.id === chosenId) || allAppr[0];
            const targets = getTargetEntries(bar.root, bar.chordType, scKey, appr.code, false);
            let bestT = targets[1] || targets[0];
            if (prevEndMidi !== null) {
                let minD = 999;
                targets.forEach(t => {
                    const d = Math.abs(getMidiFromNoteName(t.note) - prevEndMidi);
                    if (d < minD) { minD = d; bestT = t; }
                });
            }
            const seqNotes = [...bestT.sequence, bestT.note];
            const leadSlots = seqNotes.length - 1;
            const startS = Math.max(0, 4 - leadSlots);
            if (startS > 0) rawEvents.push(...buildRestsForRange(0, startS));
            seqNotes.forEach((cn, i) => {
                const isT = i === seqNotes.length - 1;
                rawEvents.push({
                    type: 'note', concertNote: cn, duration: isT ? '4n' : '8n',
                    slots: isT ? 2 : 1, startSlot: startS + i,
                    isTarget: isT, degreeLabel: isT ? bestT.degreeLabel : ''
                });
            });
            const used = startS + leadSlots + 2;
            if (used < 8) rawEvents.push(...buildRestsForRange(used, 8));
            tag = `Aprox. ${appr.code.join(',')}`;
        } else if (n === 2) {
            // L2: Normas Completas (Pares 0/2 · Impares 1/3) + motivos jazz conectados
            if (seedShift % 3 === 2) {
                const motif = buildIdiomaticJazzMotif(bar, prevEndMidi, seedShift);
                rawEvents = motif.events;
                tag = motif.tag;
            } else {
                const bestDeg = pickClosestStartDeg(bar.root, scKey, [1, 2, 3, 5, 6]);
                const variant = [2, 4, 6].includes(bestDeg) ? 1 : (seedShift % 2);
                const line = buildBarryExtraNotesLine(bar.root, sType, bestDeg, variant);
                rawEvents = line.notes.slice(0, 8).map((cn, i) => ({
                    type: 'note', concertNote: cn, duration: '8n', slots: 1, startSlot: i,
                    isTarget: line.extraFlags[i] || i === 7, degreeLabel: line.labels[i]
                }));
                tag = `Gr.${bestDeg} (${line.extraCount}+)`;
            }
        } else if (n === 3) {
            // L3: Rutina Diatónica Bebop (Terceras, Tríadas en Tresillos, Cuatríadas y CB+3illo)
            if (seedShift % 3 === 2) {
                const motif = buildIdiomaticJazzMotif(bar, prevEndMidi, seedShift);
                rawEvents = motif.events;
                tag = motif.tag;
            } else {
                const dia = buildBebopDiatonicBarEvents(bar, seedShift, `b${barIdx}`);
                rawEvents = dia.events;
                tag = dia.tag;
            }
        } else if (n === 4) {
            // L4: Escalas 6+°7 combinadas con arpegios y motivos jazz (evitando escalas mecánicas!)
            if (seedShift % 2 === 0) {
                const fk = bar.chordType === 'm7' || bar.chordType === 'm7b5' ? 'min6dim' : (bar.chordType === '7' ? 'dom7dim' : 'maj6dim');
                const def = BARRY_FOUR_SCALES[fk];
                const seqIdx = (seedShift % 4 === 0) ? [0, 2, 4, 6, 5, 4, 3, 2] : [7, 6, 5, 4, 3, 2, 1, 0];
                rawEvents = seqIdx.map((idx, i) => ({
                    type: 'note', concertNote: sp(def.intervals[idx]), duration: '8n', slots: 1, startSlot: i,
                    isTarget: def.chordIdx.includes(idx), degreeLabel: def.degrees[idx]
                }));
                tag = fk === 'maj6dim' ? 'Maj6+°7' : (fk === 'min6dim' ? 'Min6+°7' : 'Dom7+°7');
            } else {
                const motif = buildIdiomaticJazzMotif(bar, prevEndMidi, seedShift);
                rawEvents = motif.events;
                tag = motif.tag;
            }
        } else if (n === 5) {
            // L5: Las 4 Normas de Utilización (Cuatríadas y Tresillos reales) + motivos jazz
            const fId = [3, 2, 4, 1][seedShift % 4];
            const bestDeg = pickClosestStartDeg(bar.root, scKey, [1, 3, 5]);
            rawEvents = buildBarryFormulaEvents(bar.root, fId, bestDeg, bar.chordType, `b${barIdx}`);
            tag = BARRY_MELODIC_FORMULAS[fId - 1].name.slice(3);
        } else if (n === 6) {
            // L6: Pivoting + Importante Menor (Vm7) y Arpegios Importantes
            if (bar.chordType === '7') {
                const semis = [7, 10, 14, 17, 16, 14, 12, 10];
                const lbls = ['5', '♭7', '9', '11', '3', '9', '1', '♭7'];
                rawEvents = semis.map((s, i) => ({
                    type: 'note', concertNote: sp(s), duration: '8n', slots: 1, startSlot: i,
                    isTarget: i === 0 || i === 3 || i === 7, degreeLabel: lbls[i]
                }));
                tag = 'Imp. Menor';
            } else if (seedShift % 3 === 1) {
                const motif = buildIdiomaticJazzMotif(bar, prevEndMidi, seedShift);
                rawEvents = motif.events;
                tag = motif.tag;
            } else {
                const fId = seedShift % 2 === 0 ? 5 : 6;
                rawEvents = buildBarryFormulaEvents(bar.root, fId, 1, bar.chordType, `b${barIdx}`);
                tag = fId === 5 ? 'Pivoting' : 'Arp. Pivote';
            }
        } else if (n === 7) {
            // L7: Disminuido sobre la 3.ª y Resoluciones (°7 -> I)
            if (bar.chordType === '7') {
                const semis = [7, 10, 14, 17, 13, 10, 7, 4];
                const lbls = ['5', '♭7', '9', '11', '♭9', '♭7', '5', '3'];
                rawEvents = semis.map((s, i) => ({
                    type: 'note', concertNote: sp(s), duration: '8n', slots: 1, startSlot: i,
                    isTarget: i === 0 || i === 4 || i === 7, degreeLabel: lbls[i]
                }));
                tag = '°7 en 3.ª';
            } else if (seedShift % 3 === 2) {
                const motif = buildIdiomaticJazzMotif(bar, prevEndMidi, seedShift);
                rawEvents = motif.events;
                tag = motif.tag;
            } else {
                const bestDeg = pickClosestStartDeg(bar.root, scKey, [1, 3, 5]);
                rawEvents = buildBarryFormulaEvents(bar.root, seedShift % 2 === 0 ? 3 : 5, bestDeg, bar.chordType, `b${barIdx}`);
                tag = seedShift % 2 === 0 ? 'Tresillo + Esc.' : 'Pivoting';
            }
        } else if (n === 8) {
            // L8: Esquemas V7->I y Finales de Frase Bebop (Endings en 1& y 3&)
            if (bar.chordType === '7' || isPhraseEnd) {
                const endCell = buildBebopEndingBarEvents(bar, seedShift);
                rawEvents = endCell.events;
                tag = endCell.tag;
            } else if (seedShift % 2 === 0) {
                const motif = buildIdiomaticJazzMotif(bar, prevEndMidi, seedShift);
                rawEvents = motif.events;
                tag = motif.tag;
            } else {
                const line = buildBarryExtraNotesLine(bar.root, sType, 1, 0);
                rawEvents = line.notes.slice(0, 8).map((cn, i) => ({
                    type: 'note', concertNote: cn, duration: '8n', slots: 1, startSlot: i,
                    isTarget: line.extraFlags[i] || i === 7, degreeLabel: line.labels[i]
                }));
                tag = '1–7–♭7 (Cont.)';
            }
        } else if (n === 9) {
            // L9: Familia de 4 Dominantes, Sustitución Tritonal y Frases 5–4–3–2
            if (bar.chordType === '7' && seedShift % 2 === 0) {
                const triRoot = transposeChordRoot(bar.root, 6);
                const line = buildBarryExtraNotesLine(triRoot, 'dominant', 3, 0);
                rawEvents = line.notes.slice(0, 8).map((cn, i) => ({
                    type: 'note', concertNote: cn, duration: '8n', slots: 1, startSlot: i,
                    isTarget: line.extraFlags[i] || i === 7, degreeLabel: line.labels[i]
                }));
                tag = `Tritono ${triRoot}7`;
            } else if (bar.chordType === '7') {
                const pKey = ['5', '4', '3', '2'][seedShift % 4];
                const phr = buildBarryTroublePhraseEvents(bar.root, pKey);
                rawEvents = phr.events.slice(0, 8);
                if (rawEvents.length < 8) rawEvents.push(...buildRestsForRange(rawEvents.length, 8));
                tag = `Frase ${pKey}`;
            } else if (seedShift % 2 === 0) {
                const motif = buildIdiomaticJazzMotif(bar, prevEndMidi, seedShift);
                rawEvents = motif.events;
                tag = motif.tag;
            } else {
                const bestDeg = pickClosestStartDeg(bar.root, scKey, [1, 3, 5, 6]);
                rawEvents = buildBarryFormulaEvents(bar.root, 4, bestDeg, bar.chordType, `b${barIdx}`);
                tag = 'Aprox. + Tresillo';
            }
        } else if (n === 10) {
            // L10: Extensión de la Línea Bebop (Deflexión en 5.ª, Encierros, Giros y Spins)
            if (seedShift % 3 === 2) {
                const motif = buildIdiomaticJazzMotif(bar, prevEndMidi, seedShift);
                rawEvents = motif.events;
                tag = motif.tag;
            } else {
                const ext = buildBebopExtensionBarEvents(bar, seedShift);
                rawEvents = ext.events;
                tag = ext.tag;
            }
        } else if (n === 11) {
            // L11: Movimiento Perpetuo ii–V, Calistenia y Enlaces Simétricos (Disminuida / Tonos Enteros)
            if (seedShift % 3 === 2) {
                const motif = buildIdiomaticJazzMotif(bar, prevEndMidi, seedShift);
                rawEvents = motif.events;
                tag = motif.tag;
            } else {
                const perp = buildBebopPerpetualSymBarEvents(bar, seedShift);
                rawEvents = perp.events;
                tag = perp.tag;
            }
        } else {
            // L12: Integración Bebop Total — TODOS los recursos (incl. Deflexión/Encierros/Spins y Mov. Perpetuo/Simétricas)!
            const cycle = seedShift % 11;
            if (cycle === 0) {
                const dia = buildBebopDiatonicBarEvents(bar, seedShift, `l12_${barIdx}`);
                rawEvents = dia.events;
                tag = dia.tag;
            } else if (cycle === 9) {
                const ext = buildBebopExtensionBarEvents(bar, seedShift);
                rawEvents = ext.events;
                tag = ext.tag;
            } else if (cycle === 10) {
                const perp = buildBebopPerpetualSymBarEvents(bar, seedShift);
                rawEvents = perp.events;
                tag = perp.tag;
            } else if (cycle === 8 || (isPhraseEnd && bar.chordType === '7')) {
                const endCell = buildBebopEndingBarEvents(bar, seedShift);
                rawEvents = endCell.events;
                tag = endCell.tag;
            } else if (bar.chordType === '7' && cycle === 1) {
                const pKey = ['5', '4', '3', '2'][seedShift % 4];
                const phr = buildBarryTroublePhraseEvents(bar.root, pKey);
                rawEvents = phr.events.slice(0, 8);
                if (rawEvents.length < 8) rawEvents.push(...buildRestsForRange(rawEvents.length, 8));
                tag = `Frase ${pKey}`;
            } else if (bar.chordType === '7' && cycle === 2) {
                const semis = [7, 10, 14, 17, 13, 10, 7, 4];
                const lbls = ['5', '♭7', '9', '11', '♭9', '♭7', '5', '3'];
                rawEvents = semis.map((s, i) => ({
                    type: 'note', concertNote: sp(s), duration: '8n', slots: 1, startSlot: i,
                    isTarget: i === 0 || i === 4 || i === 7, degreeLabel: lbls[i]
                }));
                tag = 'Imp.Men+°7';
            } else if (bar.chordType === '7' && cycle === 3) {
                const triRoot = transposeChordRoot(bar.root, 6);
                const line = buildBarryExtraNotesLine(triRoot, 'dominant', 3, 0);
                rawEvents = line.notes.slice(0, 8).map((cn, i) => ({
                    type: 'note', concertNote: cn, duration: '8n', slots: 1, startSlot: i,
                    isTarget: line.extraFlags[i] || i === 7, degreeLabel: line.labels[i]
                }));
                tag = `Tritono ${triRoot}7`;
            } else if (cycle === 4) {
                const motif = buildIdiomaticJazzMotif(bar, prevEndMidi, seedShift);
                rawEvents = motif.events;
                tag = motif.tag;
            } else if (cycle === 5) {
                const fk = bar.chordType === 'm7' || bar.chordType === 'm7b5' ? 'min6dim' : (bar.chordType === '7' ? 'dom7dim' : 'maj6dim');
                const def = BARRY_FOUR_SCALES[fk];
                const seqIdx = [0, 2, 4, 6, 5, 4, 3, 2];
                rawEvents = seqIdx.map((idx, i) => ({
                    type: 'note', concertNote: sp(def.intervals[idx]), duration: '8n', slots: 1, startSlot: i,
                    isTarget: def.chordIdx.includes(idx), degreeLabel: def.degrees[idx]
                }));
                tag = 'Arp 6+°7';
            } else {
                const bestDeg = pickClosestStartDeg(bar.root, scKey, [1, 2, 3, 5, 6]);
                const fId = [3, 5, 2, 4, 6][seedShift % 5];
                rawEvents = buildBarryFormulaEvents(bar.root, fId, bestDeg, bar.chordType, `b${barIdx}`);
                tag = BARRY_MELODIC_FORMULAS[fId - 1].name.slice(3);
            }
        }

        // Update prevEndMidi for smooth initial degree selection on the next bar
        const lastNoteEv = [...rawEvents].reverse().find(e => e.type === 'note' && e.concertNote);
        if (lastNoteEv) prevEndMidi = getMidiFromNoteName(lastNoteEv.concertNote);

        return {
            barIndex: barIdx,
            bar,
            trRoot,
            writtenScale,
            resourceTag: tag,
            resourceType: 'scales',
            subdivision: '8n',
            isPhraseEnd,
            allowSyncopation: true,
            allowBreath: true,
            rawEvents
        };
    });

    // OMNIBOOK ORGANIC STITCHING: continuous octave tracking + ±1/±2 st barline glue + natural phrase breathing!
    stitchOrganicBebopSolo(rawBarObjects);

    const leadBars = rawBarObjects.map(obj => {
        // Transpose cleanly using the chord's OWN written diatonic scale (D7 -> F#, C7 -> Bb!)
        const concertNotesOnly = obj.rawEvents.filter(e => e.type === 'note').map(e => e.concertNote);
        const writtenOnly = transposeSequenceForInstrument(concertNotesOnly, currentInstrument, obj.writtenScale, obj.trRoot);
        let wIdx = 0;
        const finalEvents = obj.rawEvents.map(e => {
            if (e.type === 'rest') return e;
            return { ...e, note: writtenOnly[wIdx++] || e.concertNote };
        });

        return {
            barIndex: obj.barIndex,
            bar: obj.bar,
            chordRootTransposed: obj.trRoot,
            resourceTag: obj.resourceTag,
            resourceType: obj.resourceType,
            subdivision: obj.subdivision,
            events: finalEvents
        };
    });

    return { tune, leadBars, playbackOrder: buildPlaybackOrder(flatBars) };
}

/**
 * Plays any array of exact-4/4 LeadSheet bars (with REAL triplet timing + chords + deep bass + live magenta lighting + playhead!).
 */
async function playBebopBars(leadBars, options = {}) {
    if (bebopIsPlaying) {
        stopBebopPlaybackNow();
        return;
    }
    if (!isAudioReady && typeof initializeAudio === 'function') await initializeAudio();
    if (!isAudioReady || !leadBars.length) return;

    const {
        startBarIdx = 0,
        playbackOrder = null,
        bpm = bebopCustomBpm || (typeof Tone !== 'undefined' && Tone.Transport ? Math.round(Tone.Transport.bpm.value || 120) : 120)
    } = options;

    if (typeof Tone !== 'undefined' && Tone.Transport) {
        Tone.Transport.bpm.value = bpm;
    }
    if (typeof initBackingSynths === 'function') initBackingSynths();

    bebopIsPlaying = true;
    bebopStopFlag = false;
    const sessionId = ++bebopPlaySessionId;
    const playBtn = document.getElementById('bebop-sticky-play-btn');
    if (playBtn) {
        playBtn.textContent = '⏹️ Detener';
        playBtn.classList.remove('btn-primary');
        playBtn.classList.add('btn-stop');
    }
    if (typeof syncMobilePlayDock === 'function') syncMobilePlayDock();
    if (typeof scrollToActiveScoreOnMobile === 'function') scrollToActiveScoreOnMobile();

    try {
        if (typeof backingCountInEnabled !== 'undefined' && backingCountInEnabled && typeof runCountIn4Beats === 'function') {
            await runCountIn4Beats();
            if (bebopStopFlag || sessionId !== bebopPlaySessionId) return;
        }

        const quarterSec = 60 / bpm;
        const barDurSec = quarterSec * 4;
        const eighthSec = quarterSec / 2;
        const mobile = typeof isMobileAudioDevice === 'function' && isMobileAudioDevice();
        const getNow = () => (typeof Tone !== 'undefined' && typeof Tone.immediate === 'function') ? Tone.immediate() : Tone.now();
        const order = playbackOrder && playbackOrder.length ? playbackOrder : leadBars.map((_, i) => i);
        let startPos = order.indexOf(startBarIdx);
        if (startPos < 0) startPos = 0;

        const totalPasses = (typeof backingAlternateBars !== 'undefined' && backingAlternateBars) ? 3 : 1;
        // Monotonic hardware Web Audio clock across ALL bars (ZERO JS setTimeout drift or Android barline stutter!)
        let nextBarStart = getNow() + 0.08;

        for (let passIdx = 0; passIdx < totalPasses; passIdx++) {
            if (bebopStopFlag || sessionId !== bebopPlaySessionId) break;
            const passStart = passIdx === 0 ? startPos : 0;
            for (let p = passStart; p < order.length; p++) {
                if (bebopStopFlag || sessionId !== bebopPlaySessionId) break;
                const bIdx = order[p];
                const lb = leadBars[bIdx];
                const nextLb = leadBars[order[(p + 1) % order.length]] || lb;
                if (!lb) continue;

                // Ensure barStart is never in the past if tab was backgrounded
                const curNow = getNow();
                if (nextBarStart < curNow + 0.03) {
                    nextBarStart = curNow + 0.05;
                }
                const barStart = nextBarStart;
                nextBarStart = barStart + barDurSec;

                const altActive = typeof isBarMelodyActiveForPass === 'function'
                    ? isBarMelodyActiveForPass(p, passIdx)
                    : true;
                const melodyAllowed = (typeof backingLayers === 'undefined' || backingLayers.melody) && altActive;
                const ghostMuteChords = typeof isBarGhostMutedForPass === 'function'
                    ? isBarGhostMutedForPass(p, passIdx)
                    : false;
                const layers = typeof backingLayers !== 'undefined' ? backingLayers : { chords: true, bass: true, drums: true };
                const swingRatio = (typeof backingSwingRatio === 'number') ? backingSwingRatio : 0.60;

                // Schedule bar-level visuals on Tone.Draw (never blocks audio thread!)
                const passLbl = totalPasses > 1
                    ? (passIdx === 0 ? ' · V1 (Todo)' : (passIdx === 1 ? ' · V2 (1 sí/1 no)' : ' · V3 (Viceversa)'))
                    : '';
                Tone.Draw.schedule(() => {
                    if (bebopStopFlag || sessionId !== bebopPlaySessionId) return;
                    if (typeof highlightLeadSheetBar === 'function') highlightLeadSheetBar(bIdx);
                    // Skip heavy DOM re-render of Piano/Fretboard on mobile during fast playback so main thread stays 60fps!
                    if (!mobile && typeof window !== 'undefined' && typeof window._bebopSyncVisualizerForBar === 'function') {
                        window._bebopSyncVisualizerForBar(bIdx);
                    }
                    const barCounter = document.getElementById('bebop-live-bar-indicator');
                    if (barCounter) {
                        barCounter.textContent = `Compás #${bIdx + 1} / ${leadBars.length}${passLbl}`;
                    }
                }, barStart);

                for (let beat = 0; beat < 4; beat++) {
                    Tone.Draw.schedule(() => {
                        if (!bebopStopFlag && sessionId === bebopPlaySessionId && typeof renderVisualBeatCounter === 'function') {
                            renderVisualBeatCounter(beat + 1, 4, `Compás #${bIdx + 1}`);
                        }
                    }, barStart + beat * quarterSec);
                }

                // 1. Rhythm Section scheduled on exact hardware Web Audio clock
                if (layers.chords && !ghostMuteChords && typeof triggerCompChord === 'function') {
                    const rMidi = getMidiFromNoteName(`${lb.bar.root}3`);
                    const formula = CHORD_FORMULAS[lb.bar.chordType] || CHORD_FORMULAS['7'];
                    const voicing = formula.intervals.map(i => bebopSpell(rMidi + i, lb.bar.root, lb.bar.chordType));
                    triggerCompChord(voicing, '4n', barStart, 0.30);
                    triggerCompChord(voicing, '8n', barStart + quarterSec * (1 + swingRatio), 0.24);
                }
                if (layers.bass && typeof getWalkingBassNote === 'function' && typeof playDeepBackingBass === 'function') {
                    for (let beat = 0; beat < 4; beat++) {
                        const bNote = getWalkingBassNote(lb.bar, nextLb.bar, beat);
                        playDeepBackingBass(bNote, '4n', barStart + beat * quarterSec);
                    }
                }
                if (layers.drums) {
                    const swingOff = quarterSec * swingRatio;
                    if (typeof triggerDrumRide === 'function') {
                        triggerDrumRide(barStart, 0.68);
                        triggerDrumRide(barStart + quarterSec, 0.78);
                        triggerDrumRide(barStart + quarterSec + swingOff, 0.5);
                        triggerDrumRide(barStart + quarterSec * 2, 0.68);
                        triggerDrumRide(barStart + quarterSec * 3, 0.78);
                        triggerDrumRide(barStart + quarterSec * 3 + swingOff, 0.5);
                    }
                    if (typeof triggerDrumHiHat === 'function') {
                        triggerDrumHiHat(barStart + quarterSec, 0.78);
                        triggerDrumHiHat(barStart + quarterSec * 3, 0.78);
                    }
                    if (typeof triggerDrumKick === 'function') {
                        triggerDrumKick(barStart, 0.32);
                        triggerDrumKick(barStart + quarterSec * 2, 0.28);
                    }
                }

                // 2. ALL Melody Notes of this bar scheduled on exact hardware Web Audio clock (ZERO setTimeout per note!)
                let evOffsetSec = 0;
                for (let i = 0; i < lb.events.length; i++) {
                    const ev = lb.events[i];
                    const slotVal = ev.startSlot !== undefined ? ev.startSlot : i;
                    let evDurSec;
                    if (ev.tupletGroup) {
                        evDurSec = quarterSec / 3;
                    } else if ((ev.slots || 1) === 1) {
                        const isDownbeatEighth = Math.round(slotVal) % 2 === 0;
                        evDurSec = quarterSec * (isDownbeatEighth ? swingRatio : (1 - swingRatio));
                    } else {
                        evDurSec = (ev.slots || 1) * eighthSec;
                    }
                    const evTime = barStart + evOffsetSec;
                    const evDurMs = Math.round(evDurSec * 1000);
                    evOffsetSec += evDurSec;

                    if (ev.type === 'note' && ev.concertNote && melodyAllowed && !ev.tieFromPrev && typeof triggerLeadNote === 'function') {
                        let toneDur = Math.max(0.06, evDurSec * 0.92);
                        if (ev.tieToNext) {
                            const nextEv = (i + 1 < lb.events.length) ? lb.events[i + 1] : (nextLb && nextLb.events ? nextLb.events[0] : null);
                            if (nextEv && nextEv.tieFromPrev) {
                                toneDur = Math.max(0.25, evDurSec + (nextEv.slots || 1) * eighthSec * 0.95);
                            }
                        }
                        triggerLeadNote(ev.concertNote, toneDur, evTime, ev.isTarget ? 0.9 : 0.8);
                    }

                    // Visual playhead & note lighting synced via Tone.Draw
                    Tone.Draw.schedule(() => {
                        if (bebopStopFlag || sessionId !== bebopPlaySessionId) return;
                        if (typeof updateLeadSheetPlayhead === 'function') {
                            updateLeadSheetPlayhead(bIdx, slotVal, 8);
                        }
                        if (ev.type === 'note' && ev.concertNote) {
                            if (typeof flashLeadSheetNote === 'function') {
                                flashLeadSheetNote(bIdx, slotVal, evDurMs);
                            }
                            if (!mobile) {
                                const mainCard = document.getElementById('bebop-main-card');
                                if (mainCard) {
                                    const keyEl = mainCard.querySelector(`.piano-key[data-note="${ev.concertNote}"]`)
                                        || mainCard.querySelector(`.piano-key[data-note-flat="${ev.concertNote}"]`);
                                    if (keyEl) {
                                        keyEl.classList.add('key-playing');
                                        setTimeout(() => keyEl.classList.remove('key-playing'), Math.max(100, evDurMs));
                                    }
                                    if (typeof highlightFretboardNote === 'function') {
                                        highlightFretboardNote(mainCard, ev.concertNote, evDurMs);
                                    }
                                }
                            }
                        }
                    }, evTime);
                }

                // 3. Sleep ONCE per bar, waking 140ms BEFORE nextBarStart so the next bar is pre-scheduled with ZERO stutter!
                const wakeTarget = nextBarStart - 0.14;
                const sleepMs = Math.max(25, Math.round((wakeTarget - getNow()) * 1000));
                await bebopAbortableSleep(sleepMs);
            }
        }

        // Wait cleanly for the final bar to finish sounding before resetting the Play button
        if (!bebopStopFlag && sessionId === bebopPlaySessionId) {
            const tailMs = Math.round((nextBarStart - getNow()) * 1000);
            if (tailMs > 20) await bebopAbortableSleep(tailMs);
        }
    } finally {
        if (sessionId === bebopPlaySessionId) {
            stopBebopPlaybackNow();
        }
    }
}

function selectBebopLesson(idx, stage = 0) {
    stopBebopPlaybackNow();
    bebopLessonIdx = Math.max(0, Math.min(BEBOP_LESSONS.length - 1, idx));
    bebopSubStage = stage;
    bebopActiveRepBar = 0;
    bebopCustomBpm = null;
    // Sync key automatically to the lesson's tune so Steps A, B & C are 100% key-coherent!
    bebopRoot = BEBOP_LESSONS[bebopLessonIdx].defaultKey || 'C';
    renderBebopView();
}

/**
 * Builds L8 Multi-Resource Integration bars combining ALL previous Barry Harris devices!
 */
function buildBarryL8IntegrationBars(rootNote, resourceKey = 'all') {
    const rM = getMidiFromNoteName(`${rootNote}4`);
    const spDom = (semi, dir = null) => bebopSpell(rM + semi, rootNote, 'dominant', dir);

    if (resourceKey === 'extras') {
        const line = buildBarryExtraNotesLine(rootNote, 'dominant', 3, 1);
        const evs = line.notes.slice(0, 8).map((cn, i) => ({
            type: 'note', concertNote: cn, duration: '8n', slots: 1,
            isTarget: line.extraFlags[i] || i === 0, degreeLabel: line.labels[i]
        }));
        return packEventsIntoExact44Bars(evs, rootNote, '7', '7', 'mixolydian', 'Notas Paso (3+)');
    }
    if (resourceKey === 'diatonic') {
        return buildBebopDiatonicRoutineBars(rootNote, 'iivi');
    }
    if (resourceKey === 'endings') {
        return buildBebopEndingsAndV7IBars(rootNote, 'v7i_1');
    }
    if (resourceKey === 'sixdim') {
        const sc = BARRY_FOUR_SCALES.dom7dim;
        const evs = sc.intervals.map((semi, i) => ({
            type: 'note', concertNote: spDom(semi), duration: '8n', slots: 1,
            isTarget: sc.chordIdx.includes(i), degreeLabel: sc.degrees[i]
        }));
        return packEventsIntoExact44Bars(evs, rootNote, '7', '7', 'mixolydian', 'Dom7 + II°7');
    }
    if (resourceKey === 'triplets') {
        const evs = buildBarryFormulaEvents(rootNote, 4, 1, '7', 'l8tr');
        return packEventsIntoExact44Bars(evs, rootNote, '7', '7', 'mixolydian', 'Norma 3 · Tresillo');
    }
    if (resourceKey === 'pivot') {
        const evs = buildBarryFormulaEvents(rootNote, 5, 1, '7', 'l8pv');
        return packEventsIntoExact44Bars(evs, rootNote, '7', '7', 'mixolydian', 'Pivoting BH');
    }
    if (resourceKey === 'dim3') {
        const semis = [7, 10, 14, 17, 13, 10, 7, 4];
        const lbls = ['5', '♭7', '9', '11', '♭9', '♭7', '5', '3'];
        const evs = semis.map((s, i) => ({
            type: 'note', concertNote: spDom(s), duration: '8n', slots: 1,
            isTarget: i === 0 || i === 4 || i === 7, degreeLabel: lbls[i]
        }));
        return packEventsIntoExact44Bars(evs, rootNote, '7', '7', 'mixolydian', 'Imp.Men + °7');
    }
    if (resourceKey === 'tritone') {
        const triRoot = transposeChordRoot(rootNote, 6);
        const line = buildBarryExtraNotesLine(triRoot, 'dominant', 3, 0);
        const evs = line.notes.slice(0, 8).map((cn, i) => ({
            type: 'note', concertNote: cn, duration: '8n', slots: 1,
            isTarget: line.extraFlags[i] || i === 7, degreeLabel: line.labels[i]
        }));
        return packEventsIntoExact44Bars(evs, rootNote, '7', '7', 'mixolydian', `Tritono ${triRoot}7`);
    }
    if (resourceKey === 'phrases') {
        const phr = buildBarryTroublePhraseEvents(rootNote, 'chain');
        return packEventsIntoExact44Bars(phr.events, rootNote, '7', '7', 'mixolydian', 'Frases 5→4→3→2');
    }
    if (resourceKey === 'turnaround') {
        const viRoot = transposeChordRoot(rootNote, 9);
        const iiRoot = transposeChordRoot(rootNote, 2);
        const vRoot = transposeChordRoot(rootNote, 7);
        const b1 = packEventsIntoExact44Bars(
            buildBarryExtraNotesLine(rootNote, 'major', 1, 0).notes.slice(0, 8).map((cn, i) => ({
                type: 'note', concertNote: cn, duration: '8n', slots: 1, isTarget: i === 0 || i === 4, degreeLabel: i === 0 ? 'I6' : ''
            })), rootNote, '6', 'maj7', 'ionian', 'I6 → VI7'
        );
        const b2 = packEventsIntoExact44Bars(
            buildBarryFormulaEvents(viRoot, 3, 1, '7', 'ta2'), viRoot, '7', '7', 'mixolydian', 'VI7 (Tresillo)'
        );
        const b3 = packEventsIntoExact44Bars(
            buildBarryFormulaEvents(iiRoot, 2, 1, 'm7', 'ta3'), iiRoot, 'm7', 'm7', 'dorian', 'IIm7 (Arp)'
        );
        const b4 = packEventsIntoExact44Bars(
            buildBarryTroublePhraseEvents(vRoot, '2').events, vRoot, '7', '7', 'mixolydian', 'V7 (Frase 2)'
        );
        return [...b1, ...b2, ...b3, ...b4].map((b, i) => ({ ...b, barIndex: i }));
    }

    // Default 'all': 4-bar integrated Bebop phrase combining ALL previous resources in one coherent line!
    const iiRoot = transposeChordRoot(rootNote, 2);
    const vRoot = transposeChordRoot(rootNote, 7);
    const triRoot = transposeChordRoot(vRoot, 6);

    const bar1 = packEventsIntoExact44Bars(
        buildBarryExtraNotesLine(iiRoot, 'minor', 3, 0).notes.slice(0, 8).map((cn, i) => ({
            type: 'note', concertNote: cn, duration: '8n', slots: 1, isTarget: i === 0 || i === 4, degreeLabel: i === 0 ? 'IIm7' : ''
        })), iiRoot, 'm7', 'm7', 'dorian', '1. Notas Paso'
    );
    const bar2 = packEventsIntoExact44Bars(
        buildBarryFormulaEvents(vRoot, 4, 1, '7', 'l8b2'), vRoot, '7', '7', 'mixolydian', '2. Tresillo + °7'
    );
    const triLine = buildBarryExtraNotesLine(triRoot, 'dominant', 3, 0);
    const bar3 = packEventsIntoExact44Bars(
        triLine.notes.slice(0, 8).map((cn, i) => ({
            type: 'note', concertNote: cn, duration: '8n', slots: 1, isTarget: triLine.extraFlags[i] || i === 7, degreeLabel: triLine.labels[i]
        })), vRoot, '7', '7', 'mixolydian', `3. Tritono ${triRoot}7`
    );
    const bar4 = packEventsIntoExact44Bars(
        buildBarryTroublePhraseEvents(rootNote, '2').events, rootNote, '6', 'maj7', 'ionian', '4. Frase 2 → I6'
    );
    return [...bar1, ...bar2, ...bar3, ...bar4].map((b, i) => ({ ...b, barIndex: i }));
}

function renderBebopView() {
    const rootEl = document.getElementById('bebop-view');
    if (!rootEl) return;

    const isInGuidedFlow = typeof guidedActive !== 'undefined' && guidedActive;
    if (isInGuidedFlow && bebopSubStage === 2) {
        bebopSubStage = 1;
    }

    const lesson = BEBOP_LESSONS[bebopLessonIdx] || BEBOP_LESSONS[0];
    const lessonTune = (typeof REPERTOIRE_TUNES !== 'undefined' && REPERTOIRE_TUNES.find(t => t.id === lesson.tuneId)) || null;
    const inst = INSTRUMENT_TRANSPOSITIONS[currentInstrument] || INSTRUMENT_TRANSPOSITIONS.C;
    const trRoot = transposeChordRoot(bebopRoot, inst.semitones);
    const rootLabel = formatNoteName(trRoot, noteNamingMode);
    const vocab = getStudentCumulativeVocabulary();
    const defaultTuneBpm = lessonTune ? (lessonTune.tempo || 120) : 120;
    const activeBpm = isInGuidedFlow
        ? ((typeof Tone !== 'undefined' && Tone.Transport) ? Math.round(Tone.Transport.bpm.value || 120) : 120)
        : (bebopCustomBpm || defaultTuneBpm);
    if (!isInGuidedFlow && typeof Tone !== 'undefined' && Tone.Transport) {
        Tone.Transport.bpm.value = activeBpm;
    }

    let stageBodyHtml = '';
    let barsToRender = [];
    let activePlaybackOrder = null;
    let activeTuneObj = null;

    if (bebopSubStage === 2 && !isInGuidedFlow) {
        // STEP C (Solo en Modo Libre): FULL STANDARD REPERTOIRE IN THE EXACT SAME KEY AS STEPS A & B!
        const built = buildFullBebopTuneLeadSheet(lesson);
        activeTuneObj = built.tune;
        barsToRender = built.leadBars;
        activePlaybackOrder = built.playbackOrder;
        if (bebopActiveRepBar >= barsToRender.length) bebopActiveRepBar = 0;

        stageBodyHtml = `
            <div class="space-y-2.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <span class="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-500/20 text-emerald-700 border border-emerald-500/30">Paso C · Tema Completo en ${formatNoteName(bebopRoot, noteNamingMode)}</span>
                        <h3 class="text-base sm:text-lg font-extrabold theme-heading mt-1">🎷 ${activeTuneObj.title} (${barsToRender.length} compases · ${activeTuneObj.form})</h3>
                        <p class="text-xs theme-muted">Aplica lo estudiado en <strong>${formatNoteName(bebopRoot, noteNamingMode)}</strong> conectando frases por grados cercanos entre compases. Haz clic en cualquier compás para iniciar desde ahí.</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">
                        <button type="button" id="bebop-randomize-var-btn" class="btn btn-secondary btn-compact">🎲 Nueva Variación</button>
                        <button type="button" id="bebop-mark-done-btn" class="btn ${bebopCompleted[lesson.id] ? 'btn-secondary' : 'btn-primary'} btn-compact">
                            ${bebopCompleted[lesson.id] ? '✅ Lección Completada' : '✓ Completar Lección (+50 XP)'}
                        </button>
                    </div>
                </div>
                <div class="flex flex-wrap items-center gap-1 text-[11px] pt-1">
                    <span class="font-semibold theme-muted">Regenerar frase (4 comp.):</span>
                    ${Array.from({ length: Math.ceil(barsToRender.length / 4) }, (_, pIdx) => `
                        <button type="button" class="pill-toggle-btn text-[11px] py-0.5 px-2" data-bebop-regen-phrase="${pIdx}" title="Regenerar solo los compases ${pIdx * 4 + 1}–${Math.min(barsToRender.length, pIdx * 4 + 4)}">🎲 F${pIdx + 1}</button>
                    `).join('')}
                </div>
            </div>
        `;
    } else {
        // STEPS A (Concepto) & B (Práctica Guiada sobre los acordes)
        if (bebopLessonIdx === 0) {
            // L1: Notas de Paso Básicas (1 Nota Extra desde Tónica)
            const line = buildBarryExtraNotesLine(bebopRoot, bebopScaleType, 1, 0);
            const evs = line.notes.map((cn, i) => ({ type: 'note', concertNote: cn, duration: i === line.notes.length - 1 ? '4n' : '8n', slots: i === line.notes.length - 1 ? 2 : 1, isTarget: line.extraFlags[i] || i === 0, degreeLabel: line.labels[i] }));
            const sym = bebopScaleType === 'dominant' ? '7' : (bebopScaleType === 'minor' ? 'm6' : '6');
            const scK = bebopScaleType === 'dominant' ? 'mixolydian' : (bebopScaleType === 'minor' ? 'dorian' : 'ionian');
            barsToRender = packEventsIntoExact44Bars(evs, bebopRoot, sym, bebopScaleType === 'dominant' ? '7' : (bebopScaleType === 'minor' ? 'm7' : 'maj7'), scK, '1 Nota Paso (+)');
            stageBodyHtml = `
                <div class="space-y-2">
                    <p class="text-xs sm:text-sm theme-muted">Agrega <strong>1 nota de paso (+)</strong> entre <code>8–♭7</code> (Dominante) o entre <code>6–5</code> (Mayor/Menor) para que los tonos del acorde caigan en tiempos fuertes.</p>
                    <div class="flex flex-wrap gap-1.5">
                        ${[['dominant', 'Dominante 7'], ['major', 'Mayor 6'], ['minor', 'Menor 6']].map(([k, l]) => `<button type="button" class="pill-toggle-btn ${bebopScaleType === k ? 'active' : ''}" data-bebop-stype="${k}">${l}</button>`).join('')}
                    </div>
                </div>
            `;
        } else if (bebopLessonIdx === 1) {
            // L2: Normas Completas (Pares 0/2 · Impares 1/3)
            const line = buildBarryExtraNotesLine(bebopRoot, bebopScaleType, bebopStartDeg, bebopExtraRuleIdx);
            const evs = line.notes.map((cn, i) => ({ type: 'note', concertNote: cn, duration: i === line.notes.length - 1 ? '4n' : '8n', slots: i === line.notes.length - 1 ? 2 : 1, isTarget: line.extraFlags[i] || i === 0, degreeLabel: line.labels[i] }));
            const sym = bebopScaleType === 'dominant' ? '7' : (bebopScaleType === 'minor' ? 'm6' : '6');
            const scK = bebopScaleType === 'dominant' ? 'mixolydian' : (bebopScaleType === 'minor' ? 'dorian' : 'ionian');
            barsToRender = packEventsIntoExact44Bars(evs, bebopRoot, sym, bebopScaleType === 'dominant' ? '7' : (bebopScaleType === 'minor' ? 'm7' : 'maj7'), scK, `Gr.${bebopStartDeg} (${line.extraCount}+)`);
            const isEven = [2, 4, 6].includes(bebopStartDeg);
            const isRoot = bebopStartDeg === 1;
            stageBodyHtml = `
                <div class="space-y-2">
                    <p class="text-xs sm:text-sm theme-muted"><strong>${line.ruleSummary}</strong></p>
                    <div class="flex flex-wrap items-center gap-1.5 text-xs">
                        <span class="font-semibold theme-muted">Tipo:</span>
                        ${[['dominant', 'Dom 7'], ['major', 'Maj 6'], ['minor', 'Min 6']].map(([k, l]) => `<button type="button" class="pill-toggle-btn ${bebopScaleType === k ? 'active' : ''}" data-bebop-stype="${k}">${l}</button>`).join('')}
                        <span class="font-semibold theme-muted ml-1">Grado:</span>
                        ${[1, 2, 3, 4, 5, 6, 7].map(d => `<button type="button" class="beat-btn px-2.5 ${bebopStartDeg === d ? 'active' : ''}" data-bebop-deg="${d}">${d}</button>`).join('')}
                        ${isRoot ? '' : `
                            <button type="button" class="pill-toggle-btn ml-1 ${bebopExtraRuleIdx === 0 ? 'active' : ''}" data-bebop-rule="0">${isEven ? '0 Notas Paso' : '1 Nota Paso'}</button>
                            <button type="button" class="pill-toggle-btn ${bebopExtraRuleIdx === 1 ? 'active' : ''}" data-bebop-rule="1">${isEven ? '2 Notas Paso' : '3 Notas Paso'}</button>
                        `}
                    </div>
                </div>
            `;
        } else if (bebopLessonIdx === 2) {
            // L3: Rutina Diatónica Bebop (Terceras, Tríadas en Tresillos, Cuatríadas I-VII, CB+3illo, Pivoting y ii-V-I)
            const diaOptions = [
                ['thirds', '1. Terceras Diatónicas'],
                ['triads', '2. Tríadas en Tresillos (I–VII)'],
                ['sevenths', '3. Cuatríadas 7.ª (IΔ–viiø)'],
                ['chromTriplet', '4. Aprox. Contratiempo + Tresillo'],
                ['pivotDiatonic', '5. Arpegios con Pivoting'],
                ['iivi', '6. Frase Bebop ii–V–I']
            ];
            const diaDescs = {
                thirds: 'Recorre la escala mayor por terceras alternas (1–3–2–4–3–5…) en corcheas exactas para interiorizar la sonoridad diatónica.',
                triads: 'Toca todas las tríadas diatónicas (I–ii–iii–IV–V–vi–vii°–I) en <strong>tresillos reales de corchea</strong> (4 tresillos por compás).',
                sevenths: 'Arpegia las 7 cuatríadas diatónicas (IΔ7–ii7–iii7–IVΔ7–V7–vi7–viiø–IΔ7) enlazando dos arpegios por compás.',
                chromTriplet: 'Silencio de corchea + aproximación cromática inferior a contratiempo + tríada en tresillo resolviendo a la 7.ª y 5.ª.',
                pivotDiatonic: 'Aplica <strong>Pivoting</strong> (8↓–3–5–7–6–5–4–3) sobre los arpegios diatónicos para mantener el fraseo dentro de tu registro.',
                iivi: 'Aplicación directa sobre <strong>ii7 – V7 – IΔ7</strong> enlazando aproximación a contratiempo + tresillos + arpegio pivoteado y resolución.'
            };
            barsToRender = buildBebopDiatonicRoutineBars(bebopRoot, bebopDiatonicDrillKey);
            stageBodyHtml = `
                <div class="space-y-2">
                    <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        ${diaOptions.map(([k, l]) => `<button type="button" class="pill-toggle-btn text-left ${k === bebopDiatonicDrillKey ? 'active' : ''}" data-bebop-diatonic-drill="${k}">${l}</button>`).join('')}
                    </div>
                    <p class="text-xs theme-muted">${diaDescs[bebopDiatonicDrillKey] || diaDescs.triads}</p>
                </div>
            `;
        } else if (bebopLessonIdx === 3) {
            // L4: Escalas de Sexta y Disminuido (6 + °7)
            const sc = BARRY_FOUR_SCALES[bebopFourScaleKey] || BARRY_FOUR_SCALES.maj6dim;
            const sType = bebopFourScaleKey.startsWith('maj') ? 'major' : (bebopFourScaleKey.startsWith('min') ? 'minor' : 'dominant');
            const rM = getMidiFromNoteName(`${bebopRoot}4`);
            const evs = sc.intervals.map((semi, i) => ({
                type: 'note', concertNote: bebopSpell(rM + semi, bebopRoot, sType),
                duration: '8n', slots: 1, isTarget: sc.chordIdx.includes(i), degreeLabel: sc.degrees[i]
            }));
            barsToRender = packEventsIntoExact44Bars(evs, bebopRoot, sType === 'dominant' ? '7' : (sType === 'minor' ? 'm6' : '6'), sType === 'dominant' ? '7' : 'maj7', sc.scaleKey, sc.name);
            stageBodyHtml = `
                <div class="space-y-2">
                    <div class="flex flex-wrap gap-1.5">
                        ${Object.entries(BARRY_FOUR_SCALES).map(([k, v]) => `<button type="button" class="pill-toggle-btn ${k === bebopFourScaleKey ? 'active' : ''}" data-bebop-scale-key="${k}">${v.name}</button>`).join('')}
                    </div>
                    <p class="text-xs theme-muted"><strong>${sc.name}</strong> (<code>${sc.formula}</code>): ${sc.desc}</p>
                </div>
            `;
        } else if (bebopLessonIdx === 4) {
            // L5: Las 4 Normas de Utilización (Cuatríadas y Tresillos Reales)
            const normId = Math.min(4, Math.max(1, bebopFormulaId));
            const evs = buildBarryFormulaEvents(bebopRoot, normId, bebopStartDeg, '7', 'ex');
            barsToRender = packEventsIntoExact44Bars(evs, bebopRoot, '7', '7', 'mixolydian', BARRY_MELODIC_FORMULAS[normId - 1].name);
            stageBodyHtml = `
                <div class="space-y-2">
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        ${BARRY_MELODIC_FORMULAS.slice(0, 4).map(f => `<button type="button" class="pill-toggle-btn text-left ${f.id === normId ? 'active' : ''}" data-bebop-formula="${f.id}">${f.name}</button>`).join('')}
                    </div>
                    <p class="text-xs theme-muted">${BARRY_MELODIC_FORMULAS[normId - 1].desc} (Notación 4/4 con <strong>tresillos reales</strong> en Normas 3 y 4).</p>
                </div>
            `;
        } else if (bebopLessonIdx === 5) {
            // L6: Pivoting, Importante Menor REAL (Vm7 sobre V7 -> I) y Arpegio sobre ♭VII (♭VIIΔ7 -> I)
            const vRoot = formatNoteName(transposeChordRoot(trRoot, 7), noteNamingMode);
            const b7Root = formatNoteName(transposeChordRoot(trRoot, 10), noteNamingMode);
            const resLabel = formatNoteName(transposeChordRoot(trRoot, 5), noteNamingMode);
            barsToRender = buildBebopL6Bars(bebopRoot, bebopL6ModeKey);
            const l6Descs = {
                pivot: `Sobre <strong>${rootLabel}7 → ${resLabel}Δ7</strong>: desciende desde la tónica y <strong>pivota una octava arriba</strong> en la 4.ª para mantener el registro cómodo y resolver <code>♭7 → 3</code>.`,
                imp_min: `Sobre <strong>${rootLabel}7 → ${resLabel}Δ7</strong>: superpone el arpegio real del <strong>Importante Menor (${vRoot}m7 = 5–♭7–9–11)</strong>, resuelve la <code>11 → 3</code> y cierra <code>♭7 → 3</code> de ${resLabel}Δ7.`,
                bvii: `Sobre <strong>${rootLabel}7 → ${resLabel}Δ7</strong>: superpone el arpegio mayor 7 sobre la ♭7 (<strong>${b7Root}Δ7 = ♭7–9–11–6</strong>) y desciende ordenadamente hacia la 5.ª de ${resLabel}Δ7.`
            };
            stageBodyHtml = `
                <div class="space-y-2">
                    <div class="flex flex-wrap gap-1.5">
                        <button type="button" class="pill-toggle-btn ${bebopL6ModeKey === 'pivot' ? 'active' : ''}" data-bebop-l6-mode="pivot">1. Pivoting (Cambio de Octava)</button>
                        <button type="button" class="pill-toggle-btn ${bebopL6ModeKey === 'imp_min' ? 'active' : ''}" data-bebop-l6-mode="imp_min">2. Importante Menor (${vRoot}m7 → I)</button>
                        <button type="button" class="pill-toggle-btn ${bebopL6ModeKey === 'bvii' ? 'active' : ''}" data-bebop-l6-mode="bvii">3. Arpegio sobre ♭VII (${b7Root}Δ7 → I)</button>
                    </div>
                    <p class="text-xs theme-muted">${l6Descs[bebopL6ModeKey] || l6Descs.imp_min}</p>
                </div>
            `;
        } else if (bebopLessonIdx === 6) {
            // L7: Las 4 Inversiones del Disminuido sobre la 3.ª + Imp. Menor + °7↓, TODAS resolviendo a Imaj7!
            const l7Data = buildBebopL7DimBars(bebopRoot, bebopDimInvIdx);
            barsToRender = l7Data.bars;
            const thirdRoot = formatNoteName(transposeChordRoot(trRoot, 4), noteNamingMode);
            const resLabel = formatNoteName(transposeChordRoot(trRoot, 5), noteNamingMode);
            stageBodyHtml = `
                <div class="space-y-2">
                    <div class="flex flex-wrap gap-1.5">
                        ${l7Data.invDefs.map((d, i) => `<button type="button" class="pill-toggle-btn ${i === bebopDimInvIdx ? 'active' : ''}" data-bebop-dim-inv="${i}">${d.name}</button>`).join('')}
                    </div>
                    <p class="text-xs theme-muted">Sobre <strong>${rootLabel}7 → ${resLabel}Δ7</strong> (<strong>${thirdRoot}°7</strong>): ${l7Data.inv.desc}</p>
                </div>
            `;
        } else if (bebopLessonIdx === 7) {
            // L8: Esquemas V7->I y Finales de Frase Bebop (Endings en Contratiempo 1& y 3&)
            const resLabel = formatNoteName(transposeChordRoot(trRoot, 5), noteNamingMode);
            const endOptions = [
                ['v7i_1', `1. Esquema V7→I (${rootLabel}7 → ${resLabel} · Arp.)`],
                ['v7i_2', `2. Esquema V7→I (${rootLabel}7 → ${resLabel} · °7/♭5)`],
                ['ending1', '3. Final #1 (1–7–♭7–9–6–5 en 3&)'],
                ['ending2', '4. Final #2 (♭7–9–6–5–1–♭7 en 3&)'],
                ['endA', '5. Ej. (A) · Cierre en 1& (Tono 1–♭7)'],
                ['endB', '6. Ej. (B) · Cierre en 3& (Final #1)'],
                ['cont', '7. Regla: Continuar (1–7–♭7) vs. Terminar']
            ];
            const endDescs = {
                v7i_1: `Sube la escala dominante de <strong>${rootLabel}7</strong> hasta ♭7, desciende a tónica y arpegia <code>1–3–5–♭7</code> resolviendo la ♭7 a la <strong>3.ª de ${resLabel}</strong>.`,
                v7i_2: `Sube la escala de <strong>${rootLabel}7</strong> y enlaza el arpegio disminuido <code>♭5–♯9–1–6–♭5</code> resolviendo por semitono descendente a la <strong>tónica de ${resLabel}</strong>.`,
                ending1: 'Final #1 clásico Bebop: <code>1–7–♭7–9–6–5</code> aterrizando en el <strong>contratiempo del tiempo 3 (3&)</strong>.',
                ending2: 'Final #2 clásico Bebop: anacrusa <code>9–1</code> + <code>♭7–9–6–5–1–♭7</code> en <strong>3&</strong>. Se omite el semitono entre <code>1</code> y <code>♭7</code> porque la frase <em>termina</em>.',
                endA: 'Ejemplo (A): la frase cierra en el <strong>contratiempo del tiempo 1 (1&)</strong> usando tono entero <code>1–♭7</code>.',
                endB: 'Ejemplo (B): arco escalar <code>1–2–3–4–5–4–3–2</code> resuelto con Final #1 aterrizando en el <strong>contratiempo del tiempo 3 (3&)</strong>.',
                cont: '<strong>Regla clave:</strong> si la frase <em>termina</em>, usa tono entero (<code>1–♭7</code>); si la línea <em>continúa</em>, usa el semitono cromático habitual (<code>1–(7)–♭7</code>) para mantener los tonos del acorde en tiempo fuerte.'
            };
            barsToRender = buildBebopEndingsAndV7IBars(bebopRoot, bebopEndingSchemeKey);
            stageBodyHtml = `
                <div class="space-y-2">
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                        ${endOptions.map(([k, l]) => `<button type="button" class="pill-toggle-btn text-left ${k === bebopEndingSchemeKey ? 'active' : ''}" data-bebop-ending-scheme="${k}">${l}</button>`).join('')}
                    </div>
                    <p class="text-xs theme-muted">${endDescs[bebopEndingSchemeKey] || endDescs.v7i_1}</p>
                </div>
            `;
        } else if (bebopLessonIdx === 8) {
            // L9: Familia de 4 Dominantes, Sustitución Tritonal y Frases 5–4–3–2 (TODAS conectadas y resolviendo a I!)
            const fam = BARRY_DIM_FAMILIES[bebopDimFamilyIdx] || BARRY_DIM_FAMILIES[1];
            const triFlat = getNoteWithOctave(getMidiFromNoteName(`${trRoot}4`) + 6, [], 'b').replace(/\d+$/, '');
            const triLabel = formatNoteName(triFlat, noteNamingMode);
            const resLabel = formatNoteName(transposeChordRoot(trRoot, 5), noteNamingMode);
            const famResLabel = formatNoteName(transposeChordRoot(transposeChordRoot(fam.dominants[0], inst.semitones), 5), noteNamingMode);
            const famDom0 = formatNoteName(transposeChordRoot(fam.dominants[0], inst.semitones), noteNamingMode);
            const famDom1 = formatNoteName(transposeChordRoot(fam.dominants[1], inst.semitones), noteNamingMode);
            if (bebopL9ModeKey === 'phrases') {
                const phr = buildBarryTroublePhraseEvents(bebopRoot, bebopPhraseKey);
                const vBars = packEventsIntoExact44Bars(phr.events, bebopRoot, '7', '7', 'mixolydian', phr.title.slice(0, 16));
                const rBars = packEventsIntoExact44Bars(phr.resBarEvents, phr.resRoot, 'maj7', 'maj7', 'ionian', 'Res. a I').map((b, j) => ({ ...b, barIndex: vBars.length + j }));
                barsToRender = [...vBars, ...rBars];
            } else {
                barsToRender = buildBebopL9FamilyTritoneBars(bebopRoot, bebopL9ModeKey, bebopDimFamilyIdx);
            }
            stageBodyHtml = `
                <div class="space-y-2">
                    <div class="flex flex-wrap gap-1.5">
                        <button type="button" class="pill-toggle-btn ${bebopL9ModeKey === 'family' ? 'active' : ''}" data-bebop-l9-mode="family">🔁 Familia 4 Dominantes → I</button>
                        <button type="button" class="pill-toggle-btn ${bebopL9ModeKey === 'tritone' ? 'active' : ''}" data-bebop-l9-mode="tritone">⚡ Sust. Tritonal (${rootLabel}7 ↔ ${triLabel}7 → ${resLabel}Δ7)</button>
                        <button type="button" class="pill-toggle-btn ${bebopL9ModeKey === 'phrases' ? 'active' : ''}" data-bebop-l9-mode="phrases">🎯 Frases 5–4–3–2 → I</button>
                    </div>
                    ${bebopL9ModeKey === 'family' ? `
                        <div class="flex flex-wrap gap-1.5">
                            ${BARRY_DIM_FAMILIES.map((f, i) => `<button type="button" class="pill-toggle-btn ${i === bebopDimFamilyIdx ? 'active' : ''}" data-bebop-dim-fam="${i}">${f.dimName.split(' (')[0]} → ${f.dominants.map(x => x + '7').join('·')}</button>`).join('')}
                        </div>
                        <p class="text-xs theme-muted"><strong>Familia ${fam.dimName.split(' (')[0]}</strong> (Tritonos: ${fam.tritonePairs}): enlaza <strong>${famDom0}7 ↔ ${famDom1}7</strong> resolviendo por semitono hacia <strong>${famResLabel}Δ7</strong>.</p>
                    ` : bebopL9ModeKey === 'tritone' ? `
                        <p class="text-xs theme-muted">Superpone el arpegio del sustituto tritonal <strong>${triLabel}7</strong> sobre <strong>${rootLabel}7</strong> resolviendo por semitono descendente hacia la tónica de <strong>${resLabel}Δ7</strong>.</p>
                    ` : `
                        <div class="flex flex-wrap gap-1.5">
                            ${[['5', 'Frase 5 → I'], ['4', 'Frase 4 → I'], ['3', 'Frase 3 → I'], ['2', 'Frase 2 → I'], ['chain', '🔗 Cadena 5→4→3→2 → I']].map(([k, l]) => `<button type="button" class="pill-toggle-btn ${k === bebopPhraseKey ? 'active' : ''}" data-bebop-phrase="${k}">${l}</button>`).join('')}
                        </div>
                        <p class="text-xs theme-muted"><strong>${buildBarryTroublePhraseEvents(bebopRoot, bebopPhraseKey).title}:</strong> ${buildBarryTroublePhraseEvents(bebopRoot, bebopPhraseKey).desc}</p>
                    `}
                </div>
            `;
        } else if (bebopLessonIdx === 9) {
            // L10: Extensión de la Línea Bebop (Deflexión, Encierro, Giros y Spins)
            const extOpts = [
                ['deflection', '1. Deflexión en la 5.ª'],
                ['ext_b7', '2. Extensión desde ♭7 (♭VIIΔ9)'],
                ['enclosure', '3. Encierro (Enclosure) en 1 y 5'],
                ['turns', '4. Giros (Turns) y Spins 4N']
            ];
            const extDescs = {
                deflection: `Al descender sobre <strong>${rootLabel}7</strong>, desvía la 5.ª (<code>5–♯4–5–6–5</code>) asegurando que la 5.ª vuelva a caer en tiempo fuerte al retomar el descenso.`,
                ext_b7: `Al llegar a la ♭7 de <strong>${rootLabel}7</strong>, cambia de dirección ascendiendo por el arpegio <code>♭VIIΔ9</code> para prolongar la frase Bebop.`,
                enclosure: `Retrasa la llegada a la tónica y a la 5.ª de <strong>${rootLabel}7</strong> rodeándolas por semitono superior e inferior (encierro cromático).`,
                turns: `Aplica <strong>Spins</strong> (giros escalares ascendentes de 4 notas) y ornamentos sobre los tonos del acorde manteniendo el equilibrio rítmico.`
            };
            barsToRender = buildBebopExtensionBars(bebopRoot, bebopExtModeKey);
            stageBodyHtml = `
                <div class="space-y-2">
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5">
                        ${extOpts.map(([k, l]) => `<button type="button" class="pill-toggle-btn text-left ${k === bebopExtModeKey ? 'active' : ''}" data-bebop-ext-mode="${k}">${l}</button>`).join('')}
                    </div>
                    <p class="text-xs theme-muted">${extDescs[bebopExtModeKey] || extDescs.deflection}</p>
                </div>
            `;
        } else if (bebopLessonIdx === 10) {
            // L11: Movimiento Perpetuo ii–V, Calistenia (4 Formas) y Enlaces Simétricos
            const perpOpts = [
                ['perpetual', '1. Movimiento Perpetuo (ii7 → V7♭9)'],
                ['calisthenics', '2. Calistenia Bebop (Asc./Desc.)'],
                ['dim_link', '3. Enlace Disminuida ST (V7♭9)'],
                ['wt_link', '4. Enlace Tonos Enteros (V7♯5)']
            ];
            const perpDescs = {
                perpetual: `Línea continua en corcheas por ciclo de cuartas (<code>${rootLabel}m7 → V7♭9 → ii7 → V7♭9</code>) enlazando cada cambio de acorde por grado conjunto.`,
                calisthenics: `Ejercicio de <strong>Calistenia Bebop</strong> sobre <strong>${rootLabel}7</strong> para automatizar cambios de dirección manteniendo los tonos del acorde en tiempos fuertes.`,
                dim_link: `Injerto de escala <strong>Disminuida (semitono–tono)</strong> sobre <strong>${rootLabel}7♭9</strong> (<code>1–♭9–♯9–3–♭9–♭7–5–3</code>) resolviendo por semitono a la tónica.`,
                wt_link: `Injerto de escala de <strong>Tonos Enteros</strong> sobre <strong>${rootLabel}7♯5</strong> (<code>1–2–3–♯4–♯5–♭7</code>) resolviendo por semitono a la tónica.`
            };
            barsToRender = buildBebopPerpetualSymBars(bebopRoot, bebopPerpModeKey);
            stageBodyHtml = `
                <div class="space-y-2">
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5">
                        ${perpOpts.map(([k, l]) => `<button type="button" class="pill-toggle-btn text-left ${k === bebopPerpModeKey ? 'active' : ''}" data-bebop-perp-mode="${k}">${l}</button>`).join('')}
                    </div>
                    <p class="text-xs theme-muted">${perpDescs[bebopPerpModeKey] || perpDescs.perpetual}</p>
                </div>
            `;
        } else {
            // L12: Integración Bebop Total — TODOS los recursos anteriores combinados!
            const l8Options = [
                ['all', '🌟 Integración (4 Compases)'],
                ['extras', 'Notas de Paso'],
                ['diatonic', 'Rutina Diatónica ii–V–I'],
                ['sixdim', 'Escala 6 + °7'],
                ['triplets', '4 Normas / Tresillos'],
                ['pivot', 'Pivoting'],
                ['dim3', 'Imp. Menor + °7'],
                ['endings', 'Finales y V7→I'],
                ['tritone', 'Sust. Tritonal'],
                ['phrases', 'Frases 5–4–3–2'],
                ['turnaround', 'Turnaround I–VI–II–V']
            ];
            barsToRender = buildBarryL8IntegrationBars(bebopRoot, bebopL8ResourceKey);
            stageBodyHtml = `
                <div class="space-y-2">
                    <div class="flex flex-wrap gap-1.5">
                        ${l8Options.map(([k, l]) => `<button type="button" class="pill-toggle-btn ${k === bebopL8ResourceKey ? 'active' : ''}" data-bebop-l8-res="${k}">${l}</button>`).join('')}
                    </div>
                    <p class="text-xs theme-muted">Selecciona <strong>Integración (4 Compases)</strong> para enlazar <em>Notas de Paso + Rutina Diatónica + Tresillos + Finales V7→I + Sustitución Tritonal + Frase 2</em> en un solo estudio, o repasa cualquier recurso anterior de Bebop.</p>
                </div>
            `;
        }

        // Guided Pre-Repertoire Practice Checklist in Step B
        if (bebopSubStage === 1) {
            const checks = bebopDrillChecks[lesson.id] || {};
            stageBodyHtml += `
                <div class="p-3 rounded-lg border theme-border bg-amber-500/5 space-y-1.5 mt-2">
                    <div class="text-xs font-extrabold theme-heading">📋 Práctica Guiada sobre el Acorde (en ${formatNoteName(bebopRoot, noteNamingMode)}):</div>
                    ${lesson.drills.map((d, i) => `
                        <label class="flex items-center gap-2 text-xs theme-muted cursor-pointer">
                            <input type="checkbox" class="bebop-drill-chk rounded" data-drill-idx="${i}" ${checks[i] ? 'checked' : ''}>
                            <span class="${checks[i] ? 'line-through opacity-70' : ''}">${d}</span>
                        </label>
                    `).join('')}
                </div>
            `;
        }
    }

    rootEl.innerHTML = `
        <div class="space-y-3">
            <!-- Barra Superior Fija (Sticky): SIEMPRE visible al hacer scroll con Play, Tono, Guía, 1 sí/1 no y Compás -->
            <section class="sticky-playback-bar theme-panel rounded-xl p-2.5 sm:p-3.5 border-2 border-amber-500/50 space-y-2.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex flex-wrap items-center gap-1.5">
                        <button type="button" id="bebop-sticky-play-btn" class="btn ${bebopIsPlaying ? 'btn-stop' : 'btn-primary'} btn-compact">
                            ${bebopIsPlaying ? '⏹️ Detener' : '▶️ Play'}
                        </button>
                        <div class="inline-flex items-center gap-0.5">
                            <button type="button" id="bebop-step-prev-btn" class="pill-toggle-btn text-[11px] py-0.5 px-2" title="Retroceder 1 nota (Paso a paso)">⏮ Nota</button>
                            <button type="button" id="bebop-step-next-btn" class="pill-toggle-btn text-[11px] py-0.5 px-2" title="Avanzar 1 nota (Paso a paso)">Nota ⏭</button>
                        </div>
                        <button type="button" class="pill-toggle-btn ${typeof backingLayers === 'undefined' || backingLayers.chords ? 'active' : ''}" data-backing-layer="chords">🎹 Acordes</button>
                        <button type="button" class="pill-toggle-btn ${typeof backingLayers === 'undefined' || backingLayers.bass ? 'active' : ''}" data-backing-layer="bass">🎸 Bajo</button>
                        <button type="button" class="pill-toggle-btn ${typeof backingLayers === 'undefined' || backingLayers.drums ? 'active' : ''}" data-backing-layer="drums">🥁 Bat.</button>
                        <button type="button" class="pill-toggle-btn ${typeof backingLayers === 'undefined' || backingLayers.melody ? 'active' : ''}" data-backing-layer="melody">
                            ${typeof backingLayers === 'undefined' || backingLayers.melody ? '🎷 Guía (ON)' : '🔇 Guía (Mute)'}
                        </button>
                        <button type="button" class="pill-toggle-btn ${typeof backingAlternateBars !== 'undefined' && backingAlternateBars ? 'active' : ''}" data-backing-alternate="1">
                            ${typeof backingAlternateBars !== 'undefined' && backingAlternateBars ? '🔁 1 sí / 1 no (ON)' : '🔁 1 sí / 1 no'}
                        </button>
                        <button type="button" class="pill-toggle-btn ${typeof backingGhostCompBars !== 'undefined' && backingGhostCompBars ? 'active' : ''}" data-backing-ghost="1" title="Silencia también el piano en compases alternos (solo Bajo + Batería)">
                            ${typeof backingGhostCompBars !== 'undefined' && backingGhostCompBars ? '👻 Fantasma (ON)' : '👻 Fantasma'}
                        </button>
                        <select class="p-1 text-xs theme-select" data-swing-ratio="select" title="Porcentaje de Swing en corcheas">
                            <option value="0.5" ${typeof backingSwingRatio !== 'undefined' && Math.abs(backingSwingRatio - 0.5) < 0.01 ? 'selected' : ''}>Recto 50%</option>
                            <option value="0.6" ${typeof backingSwingRatio === 'undefined' || Math.abs(backingSwingRatio - 0.6) < 0.01 ? 'selected' : ''}>Swing 60%</option>
                            <option value="0.66" ${typeof backingSwingRatio !== 'undefined' && Math.abs(backingSwingRatio - 0.66) < 0.01 ? 'selected' : ''}>Bebop 66%</option>
                        </select>
                        <span id="bebop-live-bar-indicator" class="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-500/15 theme-heading">
                            Compás #${bebopActiveRepBar + 1} / ${barsToRender.length}
                        </span>
                        <button type="button" id="bebop-export-midi-btn" class="pill-toggle-btn" title="Descargar esta partitura Bebop (Melodía + Acordes + Bajo) en formato MIDI (.mid)">🎹 MIDI (.mid)</button>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5 text-xs">
                        ${isInGuidedFlow ? `
                            <span class="px-2 py-0.5 rounded-full font-bold bg-amber-500/15 theme-heading">Acorde activo: ${rootLabel}</span>
                            <span class="px-2 py-0.5 rounded border theme-border theme-muted">${activeBpm} BPM · ${inst.short}</span>
                        ` : `
                            <label class="font-semibold theme-muted">Tonalidad (A+B+Tema):</label>
                            <select id="bebop-root-select" class="p-1 px-2 text-xs font-bold theme-select">
                                ${ALL_TWELVE_KEYS.map(k => `<option value="${k}" ${k === bebopRoot ? 'selected' : ''}>${formatNoteName(k, noteNamingMode)}</option>`).join('')}
                            </select>
                            <div class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg border theme-border">
                                <button type="button" id="bebop-bpm-minus" class="font-bold px-1 theme-heading">-5</button>
                                <span class="font-mono font-bold theme-heading">${activeBpm} BPM</span>
                                <button type="button" id="bebop-bpm-plus" class="font-bold px-1 theme-heading">+5</button>
                                <button type="button" id="bebop-bpm-reset" class="text-[10px] px-1 theme-muted" title="Restaurar BPM original">↺</button>
                            </div>
                            <span class="px-2 py-0.5 rounded border theme-border theme-muted">${inst.short}</span>
                        `}
                    </div>
                </div>

                ${isInGuidedFlow ? '' : `
                    <!-- 12 Lecciones Bebop (Solo Modo Libre) -->
                    <div class="grid grid-cols-2 sm:grid-cols-6 gap-1">
                        ${BEBOP_LESSONS.map((l, idx) => `
                            <button type="button" class="beat-btn text-[11px] py-1 px-1.5 ${idx === bebopLessonIdx ? 'active' : ''}" data-bebop-lesson="${idx}">
                                ${bebopCompleted[l.id] ? '✅ ' : ''}${l.short}
                            </button>
                        `).join('')}
                    </div>
                `}

                <div class="flex flex-wrap items-center justify-between gap-2 pt-1 border-t theme-border">
                    <div class="flex flex-wrap gap-1.5">
                        <button type="button" class="pill-toggle-btn ${bebopSubStage === 0 ? 'active' : ''}" data-bebop-stage="0">A · Concepto</button>
                        <button type="button" class="pill-toggle-btn ${bebopSubStage === 1 ? 'active' : ''}" data-bebop-stage="1">B · Práctica Guiada</button>
                        ${isInGuidedFlow ? `
                            <span class="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 font-semibold border border-emerald-500/25">🎷 El tema completo se aplica al final en el Paso F · Tema</span>
                        ` : `
                            <button type="button" class="pill-toggle-btn ${bebopSubStage === 2 ? 'active' : ''}" data-bebop-stage="2">C · Tema Completo</button>
                        `}
                    </div>
                    <span class="text-[11px] theme-muted">
                        📈 Acumulado: <strong>${vocab.bebopCount}/${BEBOP_LESSONS.length} Bebop</strong> · <strong>${vocab.jazzCount}/24 Plan Jazz</strong>
                    </span>
                </div>
            </section>

            <!-- Contenido, Partitura 4/4 Exacta y Visualizadores Unificados (Piano / Guitarra / Requinto) -->
            <section id="bebop-main-card" class="theme-panel rounded-xl p-3.5 sm:p-5 space-y-3.5">
                <div class="flex flex-wrap items-start justify-between gap-2 border-b theme-border pb-2">
                    <div>
                        <h2 class="text-base sm:text-lg font-extrabold theme-heading">${lesson.title}</h2>
                        <p class="text-xs theme-muted">${lesson.goal}</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-1 text-[11px]">
                        <span class="font-semibold theme-muted mr-0.5">Mostrar:</span>
                        ${[
                            ['showNotes', 'Notas'],
                            ['showBeats', 'Tiempos'],
                            ['showIntervals', 'Intervalos'],
                            ['showResource', 'Recurso'],
                            ['showPlayhead', 'Cursor']
                        ].map(([k, lbl]) => `
                            <button type="button" class="pill-toggle-btn text-[11px] py-0.5 px-2 ${typeof repDisplayOptions === 'undefined' || repDisplayOptions[k] ? 'active' : ''}" data-bebop-disp="${k}">${lbl}</button>
                        `).join('')}
                    </div>
                </div>

                ${stageBodyHtml}

                <div class="notation-panel">
                    <div id="bebop-leadsheet-box" class="lead-sheet-wrapper"></div>
                </div>

                <!-- Visualizador Unificado: Piano Interactivo + Mástil de Guitarra / Requinto por Zonas -->
                <div class="piano-container"></div>

                <div class="flex items-center justify-between pt-2 border-t theme-border">
                    <button type="button" id="bebop-prev-btn" class="btn btn-secondary btn-compact" ${!isInGuidedFlow && bebopLessonIdx === 0 && bebopSubStage === 0 ? 'disabled' : ''}>← Anterior</button>
                    <span class="text-xs font-bold theme-muted">Lección ${lesson.num}/${BEBOP_LESSONS.length} · Paso ${['A', 'B', 'C'][bebopSubStage]}</span>
                    <button type="button" id="bebop-next-btn" class="btn btn-primary btn-compact">
                        ${isInGuidedFlow
                            ? (bebopSubStage === 0 ? 'Ir a Práctica Guiada →' : 'Ir a E · Oído →')
                            : (bebopSubStage < 2 ? 'Siguiente Paso →' : (bebopLessonIdx < BEBOP_LESSONS.length - 1 ? 'Siguiente Lección →' : '✓ Finalizar Curso'))}
                    </button>
                </div>
            </section>
        </div>
    `;

    // Helper: mounts Piano + Guitarra + Requinto visualizers synced to the active Bebop bar!
    const mainCard = rootEl.querySelector('#bebop-main-card');
    let lastMountedBebopBar = -1;
    const mountBebopVisualizersForBar = (barIdx = 0) => {
        if (!mainCard || !barsToRender.length) return;
        const clampedIdx = Math.max(0, Math.min(barsToRender.length - 1, barIdx));
        if (clampedIdx === lastMountedBebopBar && mainCard.querySelector('.piano-key')) return;
        lastMountedBebopBar = clampedIdx;
        const barObj = barsToRender[clampedIdx] || barsToRender[0];
        const noteEvents = (barObj.events || []).filter(e => e.type === 'note' && e.concertNote);
        const activeConcertNotes = noteEvents.map(e => e.concertNote);
        const targetConcertNotes = noteEvents.filter(e => e.isTarget).map(e => e.concertNote);
        const degreeLabels = noteEvents.map(e => e.degreeLabel || '');
        const scKey = (barObj.bar && barObj.bar.scaleType) || 'mixolydian';
        const chRoot = (barObj.bar && barObj.bar.root) || bebopRoot;
        const fullScaleNotes = (typeof SCALE_FORMULAS !== 'undefined' && SCALE_FORMULAS[scKey] && typeof buildScale === 'function')
            ? buildScale(chRoot, SCALE_FORMULAS[scKey].intervals, 4)
            : activeConcertNotes;

        const pianoEl = mainCard.querySelector('.piano-container');
        if (pianoEl && typeof createPiano === 'function') {
            pianoEl.innerHTML = '';
            createPiano(pianoEl);
            if (typeof paintPianoHarmonicRoles === 'function') {
                paintPianoHarmonicRoles(pianoEl, activeConcertNotes, degreeLabels);
            }
        }
        if (typeof mountInstrumentVisualizer === 'function') {
            mountInstrumentVisualizer(mainCard, {
                concertNotes: activeConcertNotes,
                scaleNotes: fullScaleNotes,
                degreeLabels,
                targetNotes: targetConcertNotes
            });
        }
    };
    if (typeof window !== 'undefined') {
        window._bebopSyncVisualizerForBar = mountBebopVisualizersForBar;
    }

    // Flat list of all playable notes across barsToRender for manual Step-by-Step ("Paso a Paso")
    const flatBebopNotes = [];
    barsToRender.forEach((lb, bIdx) => {
        (lb.events || []).forEach((ev, evIdx) => {
            if (ev.type === 'note' && ev.concertNote) {
                flatBebopNotes.push({
                    barIdx: bIdx,
                    slotVal: ev.startSlot !== undefined ? ev.startSlot : evIdx,
                    concertNote: ev.concertNote,
                    isTarget: ev.isTarget
                });
            }
        });
    });
    bebopStepNoteIdx = -1;

    const triggerBebopStep = async (delta) => {
        if (!flatBebopNotes.length) return;
        stopBebopPlaybackNow();
        if (!isAudioReady && typeof initializeAudio === 'function') await initializeAudio();
        if (bebopStepNoteIdx < 0) {
            bebopStepNoteIdx = delta > 0 ? 0 : flatBebopNotes.length - 1;
        } else {
            bebopStepNoteIdx = (bebopStepNoteIdx + delta + flatBebopNotes.length) % flatBebopNotes.length;
        }
        const item = flatBebopNotes[bebopStepNoteIdx];
        bebopActiveRepBar = item.barIdx;
        if (typeof highlightLeadSheetBar === 'function') highlightLeadSheetBar(item.barIdx);
        mountBebopVisualizersForBar(item.barIdx);
        if (typeof updateLeadSheetPlayhead === 'function') updateLeadSheetPlayhead(item.barIdx, item.slotVal, 8);
        if (typeof flashLeadSheetNote === 'function') flashLeadSheetNote(item.barIdx, item.slotVal, 480);
        if (typeof triggerLeadNote === 'function') triggerLeadNote(item.concertNote, '4n', undefined, 0.9);
        const ind = document.getElementById('bebop-live-bar-indicator');
        if (ind) ind.textContent = `Compás #${item.barIdx + 1}/${barsToRender.length} · Nota ${bebopStepNoteIdx + 1}/${flatBebopNotes.length}`;
        if (mainCard) {
            const keyEl = mainCard.querySelector(`.piano-key[data-note="${item.concertNote}"]`)
                || mainCard.querySelector(`.piano-key[data-note-flat="${item.concertNote}"]`);
            if (keyEl) {
                keyEl.classList.add('key-playing');
                setTimeout(() => keyEl.classList.remove('key-playing'), 460);
            }
            if (typeof highlightFretboardNote === 'function') highlightFretboardNote(mainCard, item.concertNote, 460);
        }
    };
    rootEl.querySelector('#bebop-step-prev-btn')?.addEventListener('click', () => triggerBebopStep(-1));
    rootEl.querySelector('#bebop-step-next-btn')?.addEventListener('click', () => triggerBebopStep(1));

    // Render exact 4/4 Lead Sheet (both for Steps A/B and Full Tune Step C!) with always-visible playhead!
    const lsBox = rootEl.querySelector('#bebop-leadsheet-box');
    const dispOpts = typeof repDisplayOptions !== 'undefined'
        ? repDisplayOptions
        : { showNotes: true, showBeats: true, showIntervals: true, showResource: true, showPlayhead: true };
    if (lsBox && typeof renderLeadSheetSVG === 'function') {
        renderLeadSheetSVG(lsBox, {
            leadSheetBars: barsToRender,
            clef: inst.clef,
            timeSig: '4/4',
            namingMode: noteNamingMode,
            activeBarIndex: bebopSubStage === 2 ? bebopActiveRepBar : 0,
            displayOptions: dispOpts,
            onBarClick: (barIdx) => {
                bebopActiveRepBar = barIdx;
                if (typeof highlightLeadSheetBar === 'function') highlightLeadSheetBar(barIdx);
                if (typeof updateLeadSheetPlayhead === 'function') updateLeadSheetPlayhead(barIdx, 0, 8);
                const ind = document.getElementById('bebop-live-bar-indicator');
                if (ind) ind.textContent = `Compás #${barIdx + 1} / ${barsToRender.length}`;
                mountBebopVisualizersForBar(barIdx);
            }
        });
    }
    mountBebopVisualizersForBar(bebopSubStage === 2 ? bebopActiveRepBar : 0);

    // Wire display toggles
    rootEl.querySelectorAll('[data-bebop-disp]').forEach(btn => {
        btn.addEventListener('click', () => {
            const key = btn.dataset.bebopDisp;
            if (typeof repDisplayOptions !== 'undefined' && key in repDisplayOptions) {
                repDisplayOptions[key] = !repDisplayOptions[key];
                try { localStorage.setItem('jazzLabLeadDisplay', JSON.stringify(repDisplayOptions)); } catch (_) {}
                renderBebopView();
            }
        });
    });

    // Wire events
    rootEl.querySelector('#bebop-sticky-play-btn')?.addEventListener('click', () => {
        playBebopBars(barsToRender, {
            startBarIdx: bebopSubStage === 2 ? bebopActiveRepBar : 0,
            playbackOrder: activePlaybackOrder,
            bpm: activeBpm
        });
    });
    rootEl.querySelector('#bebop-bpm-minus')?.addEventListener('click', () => {
        stopBebopPlaybackNow();
        bebopCustomBpm = Math.max(40, activeBpm - 5);
        renderBebopView();
    });
    rootEl.querySelector('#bebop-bpm-plus')?.addEventListener('click', () => {
        stopBebopPlaybackNow();
        bebopCustomBpm = Math.min(260, activeBpm + 5);
        renderBebopView();
    });
    rootEl.querySelector('#bebop-bpm-reset')?.addEventListener('click', () => {
        stopBebopPlaybackNow();
        bebopCustomBpm = null;
        renderBebopView();
    });
    rootEl.querySelector('#bebop-randomize-var-btn')?.addEventListener('click', () => {
        stopBebopPlaybackNow();
        bebopVariationSeed++;
        bebopPhraseSeeds = {};
        bebopActiveRepBar = 0;
        renderBebopView();
    });
    rootEl.querySelectorAll('[data-bebop-regen-phrase]').forEach(btn => {
        btn.addEventListener('click', () => {
            stopBebopPlaybackNow();
            const pIdx = parseInt(btn.dataset.bebopRegenPhrase, 10) || 0;
            bebopPhraseSeeds[pIdx] = (bebopPhraseSeeds[pIdx] || 0) + 1;
            renderBebopView();
        });
    });
    rootEl.querySelector('#bebop-export-midi-btn')?.addEventListener('click', () => {
        if (typeof exportLeadSheetToMIDI === 'function') {
            exportLeadSheetToMIDI(barsToRender, {
                bpm: activeBpm,
                title: activeTuneObj ? activeTuneObj.title : lesson.title,
                filename: activeTuneObj ? `${activeTuneObj.title}-Bebop-L${lesson.num}` : `Bebop-L${lesson.num}-${bebopRoot}`,
                playbackOrder: activePlaybackOrder
            });
        }
    });
    rootEl.querySelectorAll('[data-backing-layer]').forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof toggleBackingLayer === 'function') toggleBackingLayer(btn.dataset.backingLayer);
            renderBebopView();
        });
    });
    rootEl.querySelectorAll('[data-backing-alternate]').forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof toggleBackingAlternateBars === 'function') toggleBackingAlternateBars();
            renderBebopView();
        });
    });
    rootEl.querySelectorAll('[data-backing-ghost]').forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof toggleBackingGhostCompBars === 'function') toggleBackingGhostCompBars();
            renderBebopView();
        });
    });
    rootEl.querySelectorAll('[data-swing-ratio]').forEach(sel => {
        sel.addEventListener('change', e => {
            if (typeof setBackingSwingRatio === 'function') setBackingSwingRatio(e.target.value);
        });
    });
    rootEl.querySelector('#bebop-root-select')?.addEventListener('change', e => {
        bebopRoot = e.target.value;
        renderBebopView();
    });
    rootEl.querySelector('#bebop-mark-done-btn')?.addEventListener('click', () => {
        bebopCompleted[lesson.id] = true;
        saveBebopProgress();
        if (typeof awardXP === 'function') awardXP(50, 'lesson');
        renderBebopView();
    });
    rootEl.querySelectorAll('.bebop-drill-chk').forEach(chk => {
        chk.addEventListener('change', e => {
            if (!bebopDrillChecks[lesson.id]) bebopDrillChecks[lesson.id] = {};
            bebopDrillChecks[lesson.id][e.target.dataset.drillIdx] = e.target.checked;
            renderBebopView();
        });
    });
    rootEl.querySelectorAll('[data-bebop-lesson]').forEach(btn => {
        btn.addEventListener('click', () => selectBebopLesson(parseInt(btn.dataset.bebopLesson, 10) || 0, 0));
    });
    rootEl.querySelectorAll('[data-bebop-stage]').forEach(btn => {
        btn.addEventListener('click', () => { bebopSubStage = parseInt(btn.dataset.bebopStage, 10) || 0; renderBebopView(); });
    });
    rootEl.querySelector('#bebop-prev-btn')?.addEventListener('click', () => {
        if (bebopSubStage > 0) { bebopSubStage--; renderBebopView(); }
        else if (isInGuidedFlow && typeof applyGuidedLesson === 'function') {
            applyGuidedLesson(guidedLessonIndex, 2);
        } else if (bebopLessonIdx > 0) selectBebopLesson(bebopLessonIdx - 1, 2);
    });
    rootEl.querySelector('#bebop-next-btn')?.addEventListener('click', () => {
        if (isInGuidedFlow) {
            if (bebopSubStage === 0) { bebopSubStage = 1; renderBebopView(); }
            else {
                bebopCompleted[lesson.id] = true;
                saveBebopProgress();
                if (typeof advanceGuidedMicroStep === 'function') advanceGuidedMicroStep();
            }
            return;
        }
        if (bebopSubStage < 2) { bebopSubStage++; renderBebopView(); }
        else {
            bebopCompleted[lesson.id] = true;
            saveBebopProgress();
            if (bebopLessonIdx < BEBOP_LESSONS.length - 1) selectBebopLesson(bebopLessonIdx + 1, 0);
            else renderBebopView();
        }
    });
    rootEl.querySelectorAll('[data-bebop-dim-inv]').forEach(btn => {
        btn.addEventListener('click', () => { bebopDimInvIdx = parseInt(btn.dataset.bebopDimInv, 10) || 0; renderBebopView(); });
    });
    rootEl.querySelectorAll('[data-bebop-l6-mode]').forEach(btn => {
        btn.addEventListener('click', () => { bebopL6ModeKey = btn.dataset.bebopL6Mode || 'imp_min'; renderBebopView(); });
    });
    rootEl.querySelectorAll('[data-bebop-l9-mode]').forEach(btn => {
        btn.addEventListener('click', () => { bebopL9ModeKey = btn.dataset.bebopL9Mode || 'family'; renderBebopView(); });
    });
    rootEl.querySelectorAll('[data-bebop-diatonic-drill]').forEach(btn => {
        btn.addEventListener('click', () => { bebopDiatonicDrillKey = btn.dataset.bebopDiatonicDrill || 'triads'; renderBebopView(); });
    });
    rootEl.querySelectorAll('[data-bebop-ending-scheme]').forEach(btn => {
        btn.addEventListener('click', () => { bebopEndingSchemeKey = btn.dataset.bebopEndingScheme || 'v7i_1'; renderBebopView(); });
    });
    rootEl.querySelectorAll('[data-bebop-ext-mode]').forEach(btn => {
        btn.addEventListener('click', () => { bebopExtModeKey = btn.dataset.bebopExtMode || 'deflection'; renderBebopView(); });
    });
    rootEl.querySelectorAll('[data-bebop-perp-mode]').forEach(btn => {
        btn.addEventListener('click', () => { bebopPerpModeKey = btn.dataset.bebopPerpMode || 'perpetual'; renderBebopView(); });
    });
    rootEl.querySelectorAll('[data-bebop-l8-res]').forEach(btn => {
        btn.addEventListener('click', () => { bebopL8ResourceKey = btn.dataset.bebopL8Res || 'all'; renderBebopView(); });
    });
    rootEl.querySelectorAll('[data-bebop-stype]').forEach(btn => {
        btn.addEventListener('click', () => { bebopScaleType = btn.dataset.bebopStype; renderBebopView(); });
    });
    rootEl.querySelectorAll('[data-bebop-deg]').forEach(btn => {
        btn.addEventListener('click', () => {
            bebopStartDeg = parseInt(btn.dataset.bebopDeg, 10) || 1;
            if (bebopStartDeg === 1) bebopExtraRuleIdx = 0;
            renderBebopView();
        });
    });
    rootEl.querySelectorAll('[data-bebop-rule]').forEach(btn => {
        btn.addEventListener('click', () => { bebopExtraRuleIdx = parseInt(btn.dataset.bebopRule, 10) || 0; renderBebopView(); });
    });
    rootEl.querySelectorAll('[data-bebop-scale-key]').forEach(btn => {
        btn.addEventListener('click', () => { bebopFourScaleKey = btn.dataset.bebopScaleKey; renderBebopView(); });
    });
    rootEl.querySelectorAll('[data-bebop-formula]').forEach(btn => {
        btn.addEventListener('click', () => { bebopFormulaId = parseInt(btn.dataset.bebopFormula, 10) || 1; renderBebopView(); });
    });
    rootEl.querySelectorAll('[data-bebop-dim-fam]').forEach(btn => {
        btn.addEventListener('click', () => { bebopDimFamilyIdx = parseInt(btn.dataset.bebopDimFam, 10) || 0; renderBebopView(); });
    });
    rootEl.querySelectorAll('[data-bebop-phrase]').forEach(btn => {
        btn.addEventListener('click', () => { bebopPhraseKey = btn.dataset.bebopPhrase; renderBebopView(); });
    });
}
