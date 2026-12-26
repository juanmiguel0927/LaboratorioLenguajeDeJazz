// --- AUTOMATIC 24-LESSON GUIDED CURRICULUM (4 LEVELS x 6 LESSONS x 4 MICRO-STEPS) ---
// Covers 100% of all contents: 28 Scales (4 Systems), 42 Combinations (Rhythms A-H),
// 23 Approach Patterns (Beats 1-4, Off-beat, 3/4), Ear Training & 24 Standards across 5 styles.

let guidedActive = false;
let guidedLessonIndex = 0;    // 0..23 (24 lessons)
let guidedMicroStep = 0;      // 0: Escala, 1: Comb., 2: Aprox., 3: Blues, 4: Bebop, 5: Oído, 6: Tema
let guidedScaleSubIdx = 0;    // Index within lesson.scales when a lesson has 2+ scales
let guidedComboSubIdx = 0;    // Index within lesson.combos (always 2 inverse pairs, e.g. 1-3 & 3-1)
let guidedBluesSubIdx = 0;    // Index within the current lesson's Blues Resolutions (covers all 11!)
let guidedBluesSubDone = {};  // { 'major-0': true, ... } persisted in localStorage
let guidedBebopSubIdx = 0;    // Index within the current lesson's Bebop sub-items (covers all 55 sub-items!)
let guidedBebopSubDone = {};  // { bh1_dom: true, ... } persisted in localStorage
let guidedShowFullMap = false;
let guidedMobileExpanded = false; // On mobile (<768px), starts compact so notation & piano are immediately visible!
let guidedCompletedLessons = {}; // { L1: true, ... }

function getLessonTensionConfig(lessonIdx = guidedLessonIndex) {
    // Level 1 (0..5): Chord tones only (1, 3, 5, 7) — no tensions active
    if (lessonIdx < 6) return { allowTensions: false, allowedDegrees: [], label: 'Solo tonos del acorde (1, 3, 5, 7)' };
    // Level 2 (6..11): Unlock 9th
    if (lessonIdx < 12) return { allowTensions: true, allowedDegrees: [9], label: 'Tensiones Nivel 2: 9.ª disponible' };
    // Level 3 (12..17): Unlock 9th & 11th/#11
    if (lessonIdx < 18) return { allowTensions: true, allowedDegrees: [9, 11], label: 'Tensiones Nivel 3: 9.ª y 11.ª/♯11' };
    // Level 4 (18..23): Unlock all available tensions (9, 11/#11, 13/b13)
    return { allowTensions: true, allowedDegrees: [9, 11, 13], label: 'Tensiones Nivel 4: 9.ª, 11.ª y 13.ª' };
}

/**
 * Progressive Guided Approach Curriculum across all 24 lessons:
 * Gradually unlocks target degrees (1,3 -> 1,3,5 -> 1,3,5,7 -> +9 -> +11 -> +13)
 * and beat positions (1,2 -> 1,2,3 -> 1,2,3,4) with 4 repetitions each before advancing!
 */
function getLessonApproachProgression(lessonIdx = guidedLessonIndex) {
    if (lessonIdx <= 1) {
        return { targetDegrees: [1, 3], targetIndices: [0, 1], beats: [1, 2], repsPerCombo: 4, label: 'Grados 1 y 3 · Tiempos 1 y 2 (1 Nota)' };
    }
    if (lessonIdx <= 3) {
        return { targetDegrees: [1, 3, 5], targetIndices: [0, 1, 2], beats: [1, 2, 3], repsPerCombo: 4, label: 'Grados 1, 3 y 5 · Tiempos 1, 2 y 3 (1 Nota)' };
    }
    if (lessonIdx <= 5) {
        return { targetDegrees: [1, 3, 5, 7], targetIndices: [0, 1, 2, 3], beats: [1, 2, 3, 4], repsPerCombo: 4, label: 'Grados 1, 3, 5 y 7 · Tiempos 1, 2, 3 y 4 (2 Notas)' };
    }
    if (lessonIdx <= 11) {
        return { targetDegrees: [1, 3, 5, 7, 9], targetIndices: [0, 1, 2, 3, 4], beats: [1, 2, 3, 4], repsPerCombo: 4, label: '1, 3, 5, 7 y 9.ª · Tiempos 1–4 (2 y 3 Notas)' };
    }
    if (lessonIdx <= 17) {
        return { targetDegrees: [1, 3, 5, 7, 9, 11], targetIndices: [0, 1, 2, 3, 4, 5], beats: [1, 2, 3, 4], repsPerCombo: 4, label: '1, 3, 5, 7, 9.ª y 11.ª · Tiempos 1–4 (4 Notas)' };
    }
    return { targetDegrees: [1, 3, 5, 7, 9, 11, 13], targetIndices: [0, 1, 2, 3, 4, 5, 6], beats: [1, 2, 3, 4], repsPerCombo: 4, label: 'Todos los grados (1–13) · Tiempos 1–4 (4 y 5 Notas)' };
}

// Optional Session Timer (15, 30, or 45 min split across the 4 micro-steps)
let guidedTimerMinutes = 15;
let guidedTimerRemainingSec = 15 * 60;
let guidedTimerRunning = false;
let guidedTimerInterval = null;
let guidedWithBackingTrack = true; // Always play with rhythm section by default (toggleable)
let guidedTuneChordIdx = 0;        // Active chord index within the lesson's tune chords
let guidedCustomBpm = null;        // null = tune's original BPM, or user-adjusted BPM
let guidedApproachTargetIdx = 0;   // Active target index (0..6 -> T1..T13)
let guidedApproachBeatIdx = 0;     // Active beat index (0..3 -> Beats 1..4)
let guidedApproachTargetPos = 0;   // Cursor inside prog.targetIndices
let guidedApproachBeatPos = 0;     // Cursor inside prog.beats
let guidedApproachRepCount = 0;    // 1..4 repetitions on current (target, beat) before advancing!
let guidedApproachCycleAbort = false;
let guidedApproachCycleRunning = false;
let guidedBluesTargetIdx = 0;      // Active target index (0..6 -> T1..T13) for Step D (Blues)
let guidedBluesBeatIdx = 0;        // Active beat index (0..3 -> Beats 1..4) for Step D (Blues)
let guidedBluesTargetPos = 0;      // Cursor inside prog.targetIndices for Step D (Blues)
let guidedBluesBeatPos = 0;        // Cursor inside prog.beats for Step D (Blues)
let guidedBluesRepCount = 0;       // 1..4 repetitions on current (bluesRes, target, beat) before advancing!
let guidedBluesCycleAbort = false;
let guidedBluesCycleRunning = false;
let activeGuidedLessonConstraint = null;

function getUniqueChordsFromTune(tune) {
    if (!tune || typeof flattenTuneBars !== 'function') return [];
    const seen = new Set();
    const list = [];
    flattenTuneBars(tune, 0).forEach(b => {
        const key = `${b.root}|${b.symbol}`;
        if (!seen.has(key)) {
            seen.add(key);
            list.push({ root: b.root, symbol: b.symbol, chordType: b.chordType, scaleType: b.scaleType });
        }
    });
    return list;
}

const GUIDED_LEVELS = [
    { id: 'lvl1', name: 'Nivel 1 · Fundamentos (Sistema Escala Mayor)', lessons: [0, 1, 2, 3, 4, 5] },
    { id: 'lvl2', name: 'Nivel 2 · Lenguaje Bebop (Sistema Menor Armónica)', lessons: [6, 7, 8, 9, 10, 11] },
    { id: 'lvl3', name: 'Nivel 3 · Jazz Moderno (Sistema Menor Melódica)', lessons: [12, 13, 14, 15, 16, 17] },
    { id: 'lvl4', name: 'Nivel 4 · Maestría (Sistema Mayor Armónica)', lessons: [18, 19, 20, 21, 22, 23] }
];

const GUIDED_MICRO_STEPS = [
    { key: 'scale', label: 'A · Escala', icon: '🎼' },
    { key: 'combo', label: 'B · Comb.', icon: '🎯' },
    { key: 'approach', label: 'C · Aprox.', icon: '⚡' },
    { key: 'blues', label: 'D · Blues', icon: '🎷' },
    { key: 'bebop', label: 'E · Bebop', icon: '🎺' },
    { key: 'ear', label: 'F · Oído', icon: '🎧' },
    { key: 'repertoire', label: 'G · Tema', icon: '🎵' }
];

// 24 coherent lessons covering ALL 28 scales, ALL 42 combinations, ALL 23 approaches & 24 standards
const GUIDED_CURRICULUM = [
    // ==================== NIVEL 1 · SISTEMA ESCALA MAYOR (L1 - L6) ====================
    {
        id: 'L1', num: 1, level: 'Nivel 1 · Mayor',
        title: 'Modo Dórico y Acordes Menores',
        root: 'D', chordType: 'm7', scales: ['dorian'], scaleEx: '1-7',
        combos: [[3, 7], [7, 3]], rhythm: 'half',
        approachGroup: '1 Nota', approachId: '1-0', beat: 1, offBeat: false, rot34: false,
        tuneId: 'so-what', tempoFactor: 0.65
    },
    {
        id: 'L2', num: 2, level: 'Nivel 1 · Mayor',
        title: 'Modo Jónico y Acorde Mayor 7',
        root: 'C', chordType: 'maj7', scales: ['ionian'], scaleEx: '3-9',
        combos: [[5, 9], [9, 5]], rhythm: 'A',
        approachGroup: '1 Nota', approachId: '1-1', beat: 2, offBeat: false, rot34: false,
        tuneId: 'fly-me-to-the-moon', tempoFactor: 0.65
    },
    {
        id: 'L3', num: 3, level: 'Nivel 1 · Mayor',
        title: 'Mixolidio y Resolución de la 11.ª en Blues',
        root: 'Bb', chordType: '7', scales: ['mixolydian'], scaleEx: '5-11',
        combos: [[3, 13], [13, 3]], rhythm: 'B',
        approachGroup: '1 Nota', approachId: '1-2', beat: 3, offBeat: false, rot34: false,
        tuneId: 'tenor-madness', tempoFactor: 0.65
    },
    {
        id: 'L4', num: 4, level: 'Nivel 1 · Mayor',
        title: 'Modo Eólico y Conexión ii–V–I',
        root: 'A', chordType: 'm7', scales: ['aeolian'], scaleEx: '7-1',
        combos: [[9, 7], [7, 9]], rhythm: 'C',
        approachGroup: '1 Nota', approachId: '1-3', beat: 4, offBeat: false, rot34: false,
        tuneId: 'autumn-leaves', tempoFactor: 0.7
    },
    {
        id: 'L5', num: 5, level: 'Nivel 1 · Mayor',
        title: 'Color Lidio (♯11) y Frigio (Resolución ♭9)',
        root: 'F', chordType: 'maj7', scales: ['lydian', 'phrygian'], scaleEx: '1-9',
        combos: [[11, 13], [13, 11]], rhythm: 'D',
        approachGroup: '2 Notas', approachId: '2-0', beat: 1, offBeat: false, rot34: false,
        tuneId: 'nardis', tempoFactor: 0.7
    },
    {
        id: 'L6', num: 6, level: 'Nivel 1 · Mayor',
        title: 'Locrio (m7♭5) y Cadencia Menor',
        root: 'D', chordType: 'm7b5', scales: ['locrian'], scaleEx: '9-3',
        combos: [[7, 11], [11, 7]], rhythm: 'E',
        approachGroup: '2 Notas', approachId: '2-1', beat: 2, offBeat: true, rot34: false,
        tuneId: 'blue-bossa', tempoFactor: 0.72
    },

    // ==================== NIVEL 2 · SISTEMA MENOR ARMÓNICA (L7 - L12) ====================
    {
        id: 'L7', num: 7, level: 'Nivel 2 · Menor Arm.',
        title: 'Eólico ♮7 (Menor Armónica) y Doble Cromática',
        root: 'C', chordType: 'mMaj7', scales: ['aeolianNat7'], scaleEx: '1-7',
        combos: [[7, 3], [9, 5]], rhythm: 'F',
        approachGroup: '2 Notas', approachId: '2-2', beat: 3, offBeat: false, rot34: false,
        tuneId: 'softly-morning', tempoFactor: 0.72
    },
    {
        id: 'L8', num: 8, level: 'Nivel 2 · Menor Arm.',
        title: 'Locrio ♮6 y Doble Cromática Descendente',
        root: 'D', chordType: 'm7b5', scales: ['locrianNat6'], scaleEx: '3-9',
        combos: [[13, 3], [13, 11]], rhythm: 'G',
        approachGroup: '2 Notas', approachId: '2-3', beat: 4, offBeat: false, rot34: false,
        tuneId: 'whisper-not', tempoFactor: 0.75
    },
    {
        id: 'L9', num: 9, level: 'Nivel 2 · Menor Arm.',
        title: 'Jónico ♯5 y Encierros de 3 Notas',
        root: 'Eb', chordType: 'maj7#5', scales: ['ionianSharp5'], scaleEx: '5-11',
        combos: [[7, 9], [11, 7]], rhythm: 'H',
        approachGroup: '3 Notas', approachId: '3-0', beat: 1, offBeat: false, rot34: true,
        tuneId: 'billies-bounce', tempoFactor: 0.75
    },
    {
        id: 'L10', num: 10, level: 'Nivel 2 · Menor Arm.',
        title: 'Dórico ♯4 y Semicorcheas Bebop',
        root: 'D', chordType: 'm7', scales: ['dorianSharp4'], scaleEx: '3-11',
        combos: [[3, 9], [9, 3]], rhythm: 'B',
        approachGroup: '3 Notas', approachId: '3-1', beat: 2, offBeat: false, rot34: true,
        tuneId: 'alone-together', tempoFactor: 0.78
    },
    {
        id: 'L11', num: 11, level: 'Nivel 2 · Menor Arm.',
        title: 'Mix ♭2♭6 (Frigio Dominante) y Resoluciones',
        root: 'A', chordType: '7', scales: ['mixB2B6'], scaleEx: '11-3',
        combos: [[13, 9], [9, 13]], rhythm: 'D',
        approachGroup: '3 Notas', approachId: '3-2', beat: 3, offBeat: true, rot34: false,
        tuneId: 'night-in-tunisia', tempoFactor: 0.78
    },
    {
        id: 'L12', num: 12, level: 'Nivel 2 · Menor Arm.',
        title: 'Lidio ♯2 y Loc ♭4♭♭7 (Disminuido)',
        root: 'F', chordType: 'maj7', scales: ['lydianSharp2', 'locB4BB7'], scaleEx: '5-13',
        combos: [[3, 5], [5, 3]], rhythm: 'E',
        approachGroup: '3 Notas', approachId: '3-3', beat: 4, offBeat: false, rot34: true,
        tuneId: 'confirmation', tempoFactor: 0.8
    },

    // ==================== NIVEL 3 · SISTEMA MENOR MELÓDICA (L13 - L18) ====================
    {
        id: 'L13', num: 13, level: 'Nivel 3 · Menor Mel.',
        title: 'Dórico ♮7 (Menor Melódica) y Encierros 4 Notas',
        root: 'C', chordType: 'mMaj7', scales: ['dorianNat7'], scaleEx: '1-9',
        combos: [[5, 7], [7, 5]], rhythm: 'F',
        approachGroup: '4 Notas (Encierros)', approachId: '4-0', beat: 1, offBeat: false, rot34: false,
        tuneId: 'solar', tempoFactor: 0.8
    },
    {
        id: 'L14', num: 14, level: 'Nivel 3 · Menor Mel.',
        title: 'Frigio ♮6 y Mixo ♭6 en Progresiones Modernas',
        root: 'G', chordType: '7', scales: ['phrygianNat6', 'mixB6'], scaleEx: '9-1',
        combos: [[5, 13], [13, 5]], rhythm: 'G',
        approachGroup: '4 Notas (Encierros)', approachId: '4-1', beat: 2, offBeat: false, rot34: false,
        tuneId: 'all-the-things', tempoFactor: 0.82
    },
    {
        id: 'L15', num: 15, level: 'Nivel 3 · Menor Mel.',
        title: 'Lidio ♯5 (Lidio Aumentado) y Encierros',
        root: 'D', chordType: 'maj7#5', scales: ['lydianSharp5'], scaleEx: '3-9',
        combos: [[7, 13], [13, 7]], rhythm: 'H',
        approachGroup: '4 Notas (Encierros)', approachId: '4-2', beat: 3, offBeat: true, rot34: false,
        tuneId: 'wave', tempoFactor: 0.82
    },
    {
        id: 'L16', num: 16, level: 'Nivel 3 · Menor Mel.',
        title: 'Mixo ♯4 (Lidio ♭7) y Estructura Constante I',
        root: 'Ab', chordType: '7', scales: ['lydianDominant'], scaleEx: '3-11',
        combos: [[3, 11], [11, 3]], rhythm: 'A',
        approachGroup: '4 Notas (Est. Constante)', approachId: '4-3', beat: 4, offBeat: false, rot34: true,
        tuneId: 'girl-from-ipanema', tempoFactor: 0.85
    },
    {
        id: 'L17', num: 17, level: 'Nivel 3 · Menor Mel.',
        title: 'Locrio ♮2 (m7♭5 Moderno) y Estructura Constante II',
        root: 'E', chordType: 'm7b5', scales: ['locrianNat2'], scaleEx: '11-5',
        combos: [[5, 11], [11, 5]], rhythm: 'C',
        approachGroup: '4 Notas (Est. Constante)', approachId: '4-4', beat: 1, offBeat: false, rot34: true,
        tuneId: 'stella-by-starlight', tempoFactor: 0.85
    },
    {
        id: 'L18', num: 18, level: 'Nivel 3 · Menor Mel.',
        title: 'Mixo Alt (Alterada) y Estructura Constante III',
        root: 'G', chordType: '7', scales: ['altered'], scaleEx: '13-5',
        combos: [[1, 3], [3, 1]], rhythm: 'B',
        approachGroup: '4 Notas (Est. Constante)', approachId: '4-5', beat: 2, offBeat: true, rot34: true,
        tuneId: 'footprints', tempoFactor: 0.88
    },

    // ==================== NIVEL 4 · SISTEMA MAYOR ARMÓNICA (L19 - L24) ====================
    {
        id: 'L19', num: 19, level: 'Nivel 4 · Mayor Arm.',
        title: 'Jón ♭6 (Mayor Armónica) y Estructura Constante IV',
        root: 'B', chordType: 'maj7', scales: ['ionianFlat6'], scaleEx: '1-9',
        combos: [[1, 5], [5, 1]], rhythm: 'D',
        approachGroup: '4 Notas (Est. Constante)', approachId: '4-6', beat: 3, offBeat: false, rot34: false,
        tuneId: 'giant-steps', tempoFactor: 0.85
    },
    {
        id: 'L20', num: 20, level: 'Nivel 4 · Mayor Arm.',
        title: 'Loc ♮2♮6 y Aproximaciones de 5 Notas I',
        root: 'E', chordType: 'm7b5', scales: ['locNat2Nat6'], scaleEx: '3-11',
        combos: [[1, 7], [7, 1]], rhythm: 'E',
        approachGroup: '5 Notas', approachId: '5-0', beat: 4, offBeat: false, rot34: false,
        tuneId: 'moments-notice', tempoFactor: 0.88
    },
    {
        id: 'L21', num: 21, level: 'Nivel 4 · Mayor Arm.',
        title: 'Mix ♭2♯2♭6 y Aproximaciones de 5 Notas II',
        root: 'F', chordType: '7', scales: ['mixB2S2B6'], scaleEx: '5-13',
        combos: [[1, 9], [9, 1]], rhythm: 'F',
        approachGroup: '5 Notas', approachId: '5-1', beat: 1, offBeat: true, rot34: true,
        tuneId: 'donna-lee', tempoFactor: 0.9
    },
    {
        id: 'L22', num: 22, level: 'Nivel 4 · Mayor Arm.',
        title: 'Dór ♯4♮7 y Cromatismo Alternado (5 Notas III)',
        root: 'Bb', chordType: 'mMaj7', scales: ['dorSharp4Nat7'], scaleEx: '9-1',
        combos: [[1, 11], [11, 1]], rhythm: 'G',
        approachGroup: '5 Notas', approachId: '5-2', beat: 2, offBeat: false, rot34: true,
        tuneId: 'cherokee', tempoFactor: 0.92
    },
    {
        id: 'L23', num: 23, level: 'Nivel 4 · Mayor Arm.',
        title: 'Mixo ♭2 y Cromatismo Alternado (5 Notas IV)',
        root: 'F#', chordType: '7', scales: ['mixB2'], scaleEx: '11-3',
        combos: [[1, 13], [13, 1]], rhythm: 'H',
        approachGroup: '5 Notas', approachId: '5-3', beat: 3, offBeat: true, rot34: true,
        tuneId: 'spain', tempoFactor: 0.95
    },
    {
        id: 'L24', num: 24, level: 'Nivel 4 · Mayor Arm.',
        title: 'Lid ♯2♯5, Locrio ♭♭7 e Integración Total',
        root: 'Eb', chordType: 'maj7#5', scales: ['lidS2S5', 'locBB7'], scaleEx: '13-5',
        combos: [[9, 11], [11, 9]], rhythm: 'H',
        approachGroup: '5 Notas', approachId: '5-0', beat: 4, offBeat: true, rot34: true,
        tuneId: 'take-five', tempoFactor: 1.0
    }
];

// Maps ALL 55 Bebop sub-items (BH1..BH12) across L1..L24 so 100% of Bebop topics are explicitly practiced!
const GUIDED_BEBOP_SUBITEM_PLAN = [
    ['bh1_dom', 'bh1_maj', 'bh1_min'],            // L1: BH1 (Dom7, Maj6, Min6)
    ['bh2_dom_even', 'bh2_dom_odd'],              // L2: BH2 Dom7 Pares/Impares
    ['bh2_maj_even', 'bh2_maj_odd'],              // L3: BH2 Maj6 Pares/Impares
    ['bh2_min_even', 'bh2_min_odd'],              // L4: BH2 Min6 Pares/Impares
    ['bh3_thirds', 'bh3_triads', 'bh3_sevenths'], // L5: BH3 Diatónica I (3.ªs, Tríadas, Cuatríadas)
    ['bh3_chrom', 'bh3_pivot', 'bh3_iivi'],       // L6: BH3 Diatónica II (CB+Tresillo, Pivoting, ii-V-I)
    ['bh4_maj6', 'bh4_min6'],                     // L7: BH4 Escalas 6+°7 (Maj6, Min6)
    ['bh4_dom7', 'bh4_dom7b5'],                   // L8: BH4 Escalas 6+°7 (Dom7, Dom7♭5)
    ['bh5_n1', 'bh5_n2'],                         // L9: BH5 Normas 1 y 2
    ['bh5_n3', 'bh5_n4'],                         // L10: BH5 Normas 3 y 4 (Tresillos)
    ['bh6_pivot', 'bh6_impmin', 'bh6_bvii'],      // L11: BH6 Pivoting, Imp. Menor (Vm7) y ♭VII
    ['bh7_inv1', 'bh7_inv2'],                     // L12: BH7 °7 desde 3.ª y 5.ª -> I
    ['bh7_inv3', 'bh7_inv4', 'bh7_impdim'],       // L13: BH7 °7 desde ♭7, ♭9 e Imp.Men+°7↓ -> I
    ['bh8_v7i1', 'bh8_v7i2'],                     // L14: BH8 Esquemas 1 y 2 V7->I (con ligado)
    ['bh8_end1', 'bh8_end2'],                     // L15: BH8 Finales #1 y #2 en 3&
    ['bh8_enda', 'bh8_endb', 'bh8_cont'],         // L16: BH8 Ej. A (1&), Ej. B (3&) y Regla Cont. vs Term.
    ['bh9_fam', 'bh9_tri'],                       // L17: BH9 Familia 4 Dominantes y Sust. Tritonal -> I
    ['bh9_p5', 'bh9_p4'],                         // L18: BH9 Frases 5 y 4 -> I
    ['bh9_p3', 'bh9_p2'],                         // L19: BH9 Frases 3 y 2 / Cadena -> I
    ['bh10_defl', 'bh10_b7'],                     // L20: BH10 Deflexión 5.ª y Ext. ♭VIIΔ9
    ['bh10_enc', 'bh10_turns'],                   // L21: BH10 Encierros y Giros/Spins
    ['bh11_perp', 'bh11_cal'],                    // L22: BH11 Movimiento Perpetuo ii-V y Calistenia
    ['bh11_dim', 'bh11_wt'],                      // L23: BH11 Enlaces Simétricos (Disminuida ST y Tonos Enteros)
    ['bh12_all', 'bh12_turn', 'bh12_solo']        // L24: BH12 Integración Bebop Total
];

// Maps ALL 11 Blues Resolutions (7 Major + 4 Minor) progressively across L1..L24 (100% coverage!)
const GUIDED_BLUES_PLAN = [
    ['major-0'], ['major-1'], ['major-2'], ['major-5'],     // L1-L4: #2, b3, 4, b7 v1
    ['major-6'], ['minor-0'],                               // L5-L6: b7 v2, 2 (Menor)
    ['minor-1'], ['minor-2'], ['minor-3'], ['major-4'],     // L7-L10: b5 (m), b7 (m), 6 (m), b5 (M)
    ['major-3'], ['major-0', 'major-1'],                    // L11-L12: #4 (7 notas) + repaso
    ['major-2', 'major-4'], ['major-5', 'major-6'],         // L13-L14: Combinación Mayores
    ['minor-0', 'minor-1'], ['minor-2', 'minor-3'],         // L15-L16: Combinación Menores
    ['major-3', 'major-4'], ['major-0', 'minor-0'],         // L17-L18: Cruce Mayor/Menor
    ['major-1', 'minor-1'], ['major-2', 'minor-2'],         // L19-L20: Cruce Mayor/Menor II
    ['major-5', 'minor-3'], ['major-6', 'major-3'],         // L21-L22: Turnarounds Blues
    ['major-4', 'minor-2'], ['major-3', 'minor-3']          // L23-L24: Integración Total Blues
];

function getGuidedLessonBluesIds(lessonIdx = guidedLessonIndex) {
    return GUIDED_BLUES_PLAN[lessonIdx] || GUIDED_BLUES_PLAN[0];
}

function getGuidedLessonBebopSubItems(lessonIdx = guidedLessonIndex) {
    return GUIDED_BEBOP_SUBITEM_PLAN[lessonIdx] || GUIDED_BEBOP_SUBITEM_PLAN[0];
}

function loadGuidedProgress() {
    try {
        const saved = localStorage.getItem('jazzLabGuided24');
        if (saved) guidedCompletedLessons = JSON.parse(saved) || {};
        const savedBlues = localStorage.getItem('jazzLabGuidedBluesSub');
        if (savedBlues) guidedBluesSubDone = JSON.parse(savedBlues) || {};
        const savedSub = localStorage.getItem('jazzLabGuidedBebopSub');
        if (savedSub) guidedBebopSubDone = JSON.parse(savedSub) || {};
    } catch (_) {
        guidedCompletedLessons = {};
        guidedBluesSubDone = {};
        guidedBebopSubDone = {};
    }
}

function saveGuidedProgress() {
    try {
        localStorage.setItem('jazzLabGuided24', JSON.stringify(guidedCompletedLessons));
        localStorage.setItem('jazzLabGuidedBluesSub', JSON.stringify(guidedBluesSubDone));
        localStorage.setItem('jazzLabGuidedBebopSub', JSON.stringify(guidedBebopSubDone));
    } catch (_) {
        // Ignore storage errors
    }
}

/**
 * Resets ONLY the currently active lesson (marks it incomplete, resets chord/beat/rep cursors & restarts Step A).
 */
function resetGuidedLesson(skipConfirm = false) {
    const lesson = GUIDED_CURRICULUM[guidedLessonIndex];
    if (!lesson) return false;
    if (!skipConfirm && typeof confirm === 'function') {
        if (!confirm(`¿Reiniciar la Lección ${lesson.num} ("${lesson.title}") desde el Paso A?`)) return false;
    }
    stopAllGuidedPlayback();
    delete guidedCompletedLessons[lesson.id];
    saveGuidedProgress();

    guidedTuneChordIdx = 0;
    guidedScaleSubIdx = 0;
    guidedComboSubIdx = 0;
    guidedBluesSubIdx = 0;
    guidedBluesTargetPos = 0;
    guidedBluesBeatPos = 0;
    guidedBluesRepCount = 0;
    guidedBebopSubIdx = 0;
    getGuidedLessonBluesIds(guidedLessonIndex).forEach(id => { delete guidedBluesSubDone[id]; });
    getGuidedLessonBebopSubItems(guidedLessonIndex).forEach(id => { delete guidedBebopSubDone[id]; });
    saveGuidedProgress();
    guidedApproachTargetPos = 0;
    guidedApproachBeatPos = 0;
    guidedApproachRepCount = 0;
    guidedCustomBpm = null;

    const bhTotal = typeof BEBOP_LESSONS !== 'undefined' ? BEBOP_LESSONS.length : 12;
    const bhIdx = Math.min(bhTotal - 1, Math.floor((guidedLessonIndex * bhTotal) / 24));
    if (typeof BEBOP_LESSONS !== 'undefined' && BEBOP_LESSONS[bhIdx] && typeof bebopDrillChecks !== 'undefined') {
        delete bebopDrillChecks[BEBOP_LESSONS[bhIdx].id];
    }

    if (guidedActive) {
        applyGuidedLesson(guidedLessonIndex, 0);
    }
    return true;
}

/**
 * Resets ALL 6 lessons of the current level (Nivel 1, 2, 3 or 4) and its associated Bebop lessons.
 */
function resetGuidedLevel(skipConfirm = false) {
    const lvlObj = GUIDED_LEVELS.find(l => l.lessons.includes(guidedLessonIndex)) || GUIDED_LEVELS[0];
    if (!lvlObj) return false;
    if (!skipConfirm && typeof confirm === 'function') {
        if (!confirm(`¿Reiniciar todo el ${lvlObj.name} (6 lecciones) desde su primera lección?`)) return false;
    }
    stopAllGuidedPlayback();

    const bebopSet = new Set();
    const bhTotal = typeof BEBOP_LESSONS !== 'undefined' ? BEBOP_LESSONS.length : 12;
    lvlObj.lessons.forEach(idx => {
        const l = GUIDED_CURRICULUM[idx];
        if (l) delete guidedCompletedLessons[l.id];
        bebopSet.add(Math.min(bhTotal - 1, Math.floor((idx * bhTotal) / 24)));
    });
    saveGuidedProgress();

    if (typeof BEBOP_LESSONS !== 'undefined' && typeof bebopCompleted !== 'undefined') {
        bebopSet.forEach(bhIdx => {
            const bh = BEBOP_LESSONS[bhIdx];
            if (bh) {
                delete bebopCompleted[bh.id];
                if (typeof bebopDrillChecks !== 'undefined') delete bebopDrillChecks[bh.id];
            }
        });
        if (typeof saveBebopProgress === 'function') saveBebopProgress();
    }

    guidedTuneChordIdx = 0;
    guidedScaleSubIdx = 0;
    guidedComboSubIdx = 0;
    guidedBluesSubIdx = 0;
    guidedBluesTargetPos = 0;
    guidedBluesBeatPos = 0;
    guidedBluesRepCount = 0;
    guidedBebopSubIdx = 0;
    getGuidedLessonBluesIds(guidedLessonIndex).forEach(id => { delete guidedBluesSubDone[id]; });
    getGuidedLessonBebopSubItems(guidedLessonIndex).forEach(id => { delete guidedBebopSubDone[id]; });
    saveGuidedProgress();
    guidedApproachTargetPos = 0;
    guidedApproachBeatPos = 0;
    guidedApproachRepCount = 0;
    guidedCustomBpm = null;

    if (guidedActive) {
        applyGuidedLesson(lvlObj.lessons[0], 0);
    } else {
        guidedLessonIndex = lvlObj.lessons[0];
    }
    return true;
}

/**
 * Resets ALL progress across the entire app: 24 Guided Lessons, 8 Bebop Lessons,
 * Repertoire Study Plans, and Gamification XP / Streak / Ear Trainer statistics.
 */
function resetAllStudyProgress(skipConfirm = false) {
    if (!skipConfirm && typeof confirm === 'function') {
        if (!confirm('¿Reiniciar TODO el progreso (24 lecciones, 12 lecciones Bebop, planes de repertorio, XP y estadísticas)?')) return false;
    }
    stopAllGuidedPlayback();
    stopGuidedTimer();

    guidedCompletedLessons = {};
    guidedBluesSubDone = {};
    guidedBluesSubIdx = 0;
    guidedBebopSubDone = {};
    guidedBebopSubIdx = 0;
    saveGuidedProgress();

    if (typeof bebopCompleted !== 'undefined') {
        bebopCompleted = {};
        if (typeof saveBebopProgress === 'function') saveBebopProgress();
    }
    if (typeof bebopDrillChecks !== 'undefined') {
        bebopDrillChecks = {};
    }
    if (typeof repStudyProgress !== 'undefined') {
        repStudyProgress = {};
        if (typeof saveStudyProgress === 'function') saveStudyProgress();
    }
    if (typeof gamificationState !== 'undefined') {
        gamificationState = {
            xp: 0,
            streakDays: 1,
            lastPracticeDate: null,
            earHits: 0,
            earTotal: 0,
            earByGroup: {},
            minutesLogged: 0
        };
        if (typeof saveGamificationState === 'function') saveGamificationState();
    }
    try {
        localStorage.removeItem('jazzLabGuided24');
        localStorage.removeItem('jazzLabGuidedBluesSub');
        localStorage.removeItem('jazzLabGuidedBebopSub');
        localStorage.removeItem('jazzLabBebopDone');
        localStorage.removeItem('jazzLabGamification');
        localStorage.removeItem('jazzLabRepProgress');
    } catch (_) { /* ignore */ }

    guidedLessonIndex = 0;
    guidedMicroStep = 0;
    guidedTuneChordIdx = 0;
    guidedScaleSubIdx = 0;
    guidedComboSubIdx = 0;
    guidedBluesSubIdx = 0;
    guidedBluesTargetPos = 0;
    guidedBluesBeatPos = 0;
    guidedBluesRepCount = 0;
    guidedBebopSubIdx = 0;
    getGuidedLessonBluesIds(guidedLessonIndex).forEach(id => { delete guidedBluesSubDone[id]; });
    getGuidedLessonBebopSubItems(guidedLessonIndex).forEach(id => { delete guidedBebopSubDone[id]; });
    saveGuidedProgress();
    guidedApproachTargetPos = 0;
    guidedApproachBeatPos = 0;
    guidedApproachRepCount = 0;
    guidedCustomBpm = null;
    guidedTimerRemainingSec = guidedTimerMinutes * 60;

    if (guidedActive) {
        applyGuidedLesson(0, 0);
    } else {
        if (typeof renderBebopView === 'function') renderBebopView();
        if (typeof renderRepertoireView === 'function') renderRepertoireView();
    }
    return true;
}

function computeGuidedCoverageStats() {
    const scalesDone = new Set();
    const combosDone = new Set();
    const approachesDone = new Set();
    const bluesDone = new Set();
    const tunesDone = new Set();

    GUIDED_CURRICULUM.forEach((lesson, idx) => {
        if (!guidedCompletedLessons[lesson.id]) return;
        lesson.scales.forEach(s => scalesDone.add(s));
        lesson.combos.forEach(([a, b]) => combosDone.add(`${a}-${b}`));
        approachesDone.add(lesson.approachId);
        getGuidedLessonBluesIds(idx).forEach(bid => bluesDone.add(bid));
        tunesDone.add(lesson.tuneId);
    });
    Object.keys(guidedBluesSubDone || {}).forEach(bid => {
        if (guidedBluesSubDone[bid]) bluesDone.add(bid);
    });

    const bebopDone = (typeof bebopCompleted !== 'undefined' && bebopCompleted)
        ? Object.keys(bebopCompleted).filter(k => bebopCompleted[k]).length
        : 0;

    return {
        lessons: Object.keys(guidedCompletedLessons).filter(k => guidedCompletedLessons[k]).length,
        scales: scalesDone.size,
        combos: combosDone.size,
        approaches: approachesDone.size,
        blues: bluesDone.size,
        bebop: bebopDone,
        tunes: tunesDone.size
    };
}

function setSharedSingleChordHarmony(root, chordType, scaleType) {
    const modeEl = document.getElementById('practice-mode');
    if (modeEl) modeEl.value = 'single-chord';

    const isFlatRoot = ROOT_NOTES.b.includes(root);
    currentTonality = isFlatRoot ? 'b' : '#';
    const tonEl = document.getElementById('tonality-selector');
    if (tonEl) tonEl.value = currentTonality;

    const rootEl = document.getElementById('root-note');
    if (rootEl) {
        updateRootNoteSelector(true);
        if (ROOT_NOTES[currentTonality].includes(root)) {
            rootEl.value = root;
        }
    }

    const chordEl = document.getElementById('chord-type');
    if (chordEl && CHORD_FORMULAS[chordType]) {
        chordEl.value = chordType;
    }

    updateScaleSelector(true);
    const scaleEl = document.getElementById('scale-type');
    if (scaleEl && SCALE_FORMULAS[scaleType]) {
        scaleEl.value = scaleType;
    }
}

function openWelcomeModeModal() {
    const modal = document.getElementById('welcome-mode-modal');
    if (modal) modal.classList.add('active');
}

function closeWelcomeModeModal() {
    const modal = document.getElementById('welcome-mode-modal');
    if (modal) modal.classList.remove('active');
}

function stopGuidedTimer() {
    guidedTimerRunning = false;
    if (guidedTimerInterval) {
        clearInterval(guidedTimerInterval);
        guidedTimerInterval = null;
    }
}

function toggleGuidedTimer() {
    if (guidedTimerRunning) {
        stopGuidedTimer();
    } else {
        if (guidedTimerRemainingSec <= 0) guidedTimerRemainingSec = guidedTimerMinutes * 60;
        guidedTimerRunning = true;
        guidedTimerInterval = setInterval(() => {
            guidedTimerRemainingSec = Math.max(0, guidedTimerRemainingSec - 1);
            const clockEl = document.getElementById('guided-timer-clock');
            if (clockEl) clockEl.textContent = formatTimerClock(guidedTimerRemainingSec);
            if (guidedTimerRemainingSec === 0) stopGuidedTimer();
        }, 1000);
    }
    const lesson = GUIDED_CURRICULUM[guidedLessonIndex];
    const tune = REPERTOIRE_TUNES.find(t => t.id === lesson.tuneId) || REPERTOIRE_TUNES[0];
    renderGuidedSessionBar(lesson, tune, Math.max(60, Math.round(tune.tempo * lesson.tempoFactor)));
}

function formatTimerClock(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function startGuidedPractice(startLessonIdx = 0) {
    guidedActive = true;
    document.body.classList.add('guided-focus-mode');
    document.getElementById('free-playback-bar')?.classList.add('hidden');
    closeWelcomeModeModal();
    applyGuidedLesson(startLessonIdx, 0);
}

function exitGuidedPractice() {
    stopGuidedTimer();
    guidedActive = false;
    document.body.classList.remove('guided-focus-mode');
    const bar = document.getElementById('guided-session-bar');
    if (bar) bar.classList.add('hidden');
    const activeTabId = document.querySelector('nav .tab.active')?.id;
    const map = { 'tab-scales': 'scales', 'tab-chord-tones': 'chord-tones', 'tab-lab': 'lab', 'tab-blues': 'blues', 'tab-bebop': 'bebop', 'tab-repertoire': 'repertoire', 'tab-ear-trainer': 'ear-trainer' };
    switchTab(map[activeTabId] || 'scales');
    if (typeof renderFreeModePlaybackBar === 'function') renderFreeModePlaybackBar();
}

function stopAllGuidedPlayback() {
    guidedApproachCycleAbort = true;
    guidedApproachCycleRunning = false;
    guidedBluesCycleAbort = true;
    guidedBluesCycleRunning = false;
    if (typeof stopBebopPlaybackNow === 'function') {
        stopBebopPlaybackNow();
    }
    if (typeof backingRunning !== 'undefined' && backingRunning && typeof toggleBackingTrack === 'function') {
        toggleBackingTrack();
    }
    if (typeof repIsPlayingForm !== 'undefined' && repIsPlayingForm) {
        repStopFormFlag = true;
    }
    if (typeof setMobileScoreFullscreen === 'function') {
        setMobileScoreFullscreen(false);
    }
}

/**
 * Advances Step C (Aproximaciones) automatically every bar:
 * Practices each unlocked (degree × beat) combination 4 full times (1/4 -> 2/4 -> 3/4 -> 4/4)
 * before automatically advancing to the next beat, then next degree, then next chord of the tune!
 */
function advanceGuidedApproachBarStep(triggerAudio = true, barAudioTime = null) {
    if (!guidedActive || guidedMicroStep !== 2) return null;
    if (typeof window !== 'undefined' && typeof barAudioTime === 'number') {
        window._activeBackingBarAudioTime = barAudioTime;
    }
    const lesson = GUIDED_CURRICULUM[guidedLessonIndex];
    const tune = REPERTOIRE_TUNES.find(t => t.id === lesson.tuneId) || REPERTOIRE_TUNES[0];
    const tuneChords = getUniqueChordsFromTune(tune);
    const prog = getLessonApproachProgression(guidedLessonIndex);
    const repsTarget = prog.repsPerCombo || 4;

    guidedApproachRepCount++;
    if (guidedApproachRepCount > repsTarget) {
        guidedApproachRepCount = 1;
        guidedApproachBeatPos++;
        if (guidedApproachBeatPos >= prog.beats.length) {
            guidedApproachBeatPos = 0;
            guidedApproachTargetPos++;
            if (guidedApproachTargetPos >= prog.targetIndices.length) {
                guidedApproachTargetPos = 0;
                if (tuneChords.length > 1) {
                    guidedTuneChordIdx = (guidedTuneChordIdx + 1) % tuneChords.length;
                }
            }
        }
    }

    const activeBeat = prog.beats[guidedApproachBeatPos] || 1;
    const activeTargetIdx = prog.targetIndices[guidedApproachTargetPos] || 0;
    const activeChord = tuneChords[guidedTuneChordIdx] || { root: lesson.root, chordType: lesson.chordType, scaleType: lesson.scales[0] };

    guidedApproachBeatIdx = activeBeat - 1;
    guidedApproachTargetIdx = activeTargetIdx;
    selectedTargetBeat = activeBeat;

    setSharedSingleChordHarmony(activeChord.root, activeChord.chordType, activeChord.scaleType || lesson.scales[0]);
    if (typeof renderActiveApproachCard === 'function') renderActiveApproachCard();

    // Highlight & optionally play the exact target button
    const tBtns = document.querySelectorAll('#approach-card-container .target-button');
    const chosenBtn = tBtns[activeTargetIdx] || tBtns[0];
    if (chosenBtn) {
        tBtns.forEach(b => b.classList.remove('active-target'));
        chosenBtn.classList.add('active-target');
        if (triggerAudio && (typeof backingLayers === 'undefined' || backingLayers.melody)) {
            chosenBtn.click();
        }
    }

    // Update live guided bar status pills without interrupting audio
    const repBadge = document.getElementById('guided-appr-rep-badge');
    if (repBadge) {
        const degLbl = prog.targetDegrees[guidedApproachTargetPos] || 1;
        repBadge.textContent = `Rep. ${guidedApproachRepCount}/${repsTarget} · T${degLbl} · Tiempo ${activeBeat}`;
    }
    document.querySelectorAll('[data-guided-appr-target]').forEach(btn => {
        btn.classList.toggle('active', parseInt(btn.dataset.guidedApprTarget, 10) === activeTargetIdx);
    });
    document.querySelectorAll('[data-guided-appr-beat]').forEach(btn => {
        btn.classList.toggle('active', parseInt(btn.dataset.guidedApprBeat, 10) === (activeBeat - 1));
    });
    document.querySelectorAll('[data-guided-tune-chord]').forEach(btn => {
        btn.classList.toggle('active', parseInt(btn.dataset.guidedTuneChord, 10) === guidedTuneChordIdx);
    });

    return { rep: guidedApproachRepCount, beat: activeBeat, targetIdx: activeTargetIdx, chordIdx: guidedTuneChordIdx };
}

/**
 * Automatically practices ALL unlocked (degree × beat) combinations for this lesson,
 * 4 repetitions each, before advancing to the next!
 */
async function toggleGuidedApproachFullCycle() {
    if (guidedApproachCycleRunning) {
        guidedApproachCycleAbort = true;
        guidedApproachCycleRunning = false;
        const lesson = GUIDED_CURRICULUM[guidedLessonIndex];
        const tune = REPERTOIRE_TUNES.find(t => t.id === lesson.tuneId) || REPERTOIRE_TUNES[0];
        renderGuidedSessionBar(lesson, tune, guidedCustomBpm || tune.tempo || 120);
        return;
    }
    if (!isAudioReady && typeof initializeAudio === 'function') await initializeAudio();
    guidedApproachCycleRunning = true;
    guidedApproachCycleAbort = false;
    guidedApproachTargetPos = 0;
    guidedApproachBeatPos = 0;
    guidedApproachRepCount = 0;

    const lesson = GUIDED_CURRICULUM[guidedLessonIndex];
    const tune = REPERTOIRE_TUNES.find(t => t.id === lesson.tuneId) || REPERTOIRE_TUNES[0];
    const prog = getLessonApproachProgression(guidedLessonIndex);
    const bpm = guidedCustomBpm || tune.tempo || 120;
    const barMs = Math.round((60 / bpm) * 4 * 1000);
    const totalBars = prog.targetIndices.length * prog.beats.length * (prog.repsPerCombo || 4);

    renderGuidedSessionBar(lesson, tune, bpm);

    try {
        for (let step = 0; step < totalBars; step++) {
            if (guidedApproachCycleAbort || !guidedActive || guidedMicroStep !== 2) return;
            advanceGuidedApproachBarStep(true);
            await new Promise(r => setTimeout(r, Math.max(1200, barMs)));
        }
    } finally {
        guidedApproachCycleRunning = false;
        guidedApproachCycleAbort = false;
        if (guidedActive && guidedMicroStep === 2) {
            renderGuidedSessionBar(lesson, tune, bpm);
        }
    }
}

/**
 * Advances Step D (Resoluciones Blues) automatically every bar:
 * Practices each unlocked (bluesResolution × degree × beat) combination 4 full times (1/4 -> 4/4)
 * before advancing to the next beat (1->2->3->4), next target degree, next Blues resolution of the lesson, and next chord of the tune!
 */
function advanceGuidedBluesBarStep(triggerAudio = true, barAudioTime = null) {
    if (!guidedActive || guidedMicroStep !== 3) return null;
    if (typeof window !== 'undefined' && typeof barAudioTime === 'number') {
        window._activeBackingBarAudioTime = barAudioTime;
    }
    const lesson = GUIDED_CURRICULUM[guidedLessonIndex];
    const tune = REPERTOIRE_TUNES.find(t => t.id === lesson.tuneId) || REPERTOIRE_TUNES[0];
    const tuneChords = getUniqueChordsFromTune(tune);
    const lessonBlues = getGuidedLessonBluesIds(guidedLessonIndex);
    const prog = getLessonApproachProgression(guidedLessonIndex);
    const repsTarget = prog.repsPerCombo || 4;

    guidedBluesRepCount++;
    if (guidedBluesRepCount > repsTarget) {
        guidedBluesRepCount = 1;
        guidedBluesBeatPos++;
        if (guidedBluesBeatPos >= prog.beats.length) {
            guidedBluesBeatPos = 0;
            guidedBluesTargetPos++;
            if (guidedBluesTargetPos >= prog.targetIndices.length) {
                guidedBluesTargetPos = 0;
                if (lessonBlues.length > 1) {
                    const prevId = lessonBlues[guidedBluesSubIdx];
                    if (prevId) { guidedBluesSubDone[prevId] = true; saveGuidedProgress(); }
                    guidedBluesSubIdx++;
                    if (guidedBluesSubIdx >= lessonBlues.length) {
                        guidedBluesSubIdx = 0;
                        if (tuneChords.length > 1) {
                            guidedTuneChordIdx = (guidedTuneChordIdx + 1) % tuneChords.length;
                        }
                    }
                } else if (tuneChords.length > 1) {
                    guidedTuneChordIdx = (guidedTuneChordIdx + 1) % tuneChords.length;
                }
            }
        }
    }

    const activeBeat = prog.beats[guidedBluesBeatPos] || 1;
    const activeTargetIdx = prog.targetIndices[guidedBluesTargetPos] || 0;
    const activeBluesId = lessonBlues[guidedBluesSubIdx] || lessonBlues[0];
    const activeChord = tuneChords[guidedTuneChordIdx] || { root: lesson.root, chordType: lesson.chordType, scaleType: lesson.scales[0] };

    guidedBluesBeatIdx = activeBeat - 1;
    guidedBluesTargetIdx = activeTargetIdx;
    selectedTargetBeat = activeBeat;
    if (typeof selectedBluesResId !== 'undefined' && activeBluesId) {
        selectedBluesResId = activeBluesId;
    }
    if (typeof bluesTargetIndex !== 'undefined') {
        bluesTargetIndex = activeTargetIdx;
    }

    setSharedSingleChordHarmony(activeChord.root, activeChord.chordType, activeChord.scaleType || lesson.scales[0]);
    if (typeof renderBluesResolutionsView === 'function') renderBluesResolutionsView();

    const playBtn = document.getElementById('play-blues-res-btn');
    if (playBtn && triggerAudio && (typeof backingLayers === 'undefined' || backingLayers.melody)) {
        playBtn.click();
    }

    const repBadge = document.getElementById('guided-blues-rep-badge');
    if (repBadge) {
        const degLbl = prog.targetDegrees[guidedBluesTargetPos] || 1;
        const bDef = typeof getBluesResolutionById === 'function' ? getBluesResolutionById(activeBluesId) : null;
        const bShort = bDef ? bDef.shortLabel : activeBluesId;
        repBadge.textContent = `Rep. ${guidedBluesRepCount}/${repsTarget} · ${bShort} · T${degLbl} · Tiempo ${activeBeat}`;
    }
    document.querySelectorAll('[data-guided-blues-sub]').forEach(btn => {
        btn.classList.toggle('active', parseInt(btn.dataset.guidedBluesSub, 10) === guidedBluesSubIdx);
    });
    document.querySelectorAll('[data-guided-blues-target]').forEach(btn => {
        btn.classList.toggle('active', parseInt(btn.dataset.guidedBluesTarget, 10) === activeTargetIdx);
    });
    document.querySelectorAll('[data-guided-blues-beat]').forEach(btn => {
        btn.classList.toggle('active', parseInt(btn.dataset.guidedBluesBeat, 10) === (activeBeat - 1));
    });
    document.querySelectorAll('[data-guided-tune-chord]').forEach(btn => {
        btn.classList.toggle('active', parseInt(btn.dataset.guidedTuneChord, 10) === guidedTuneChordIdx);
    });

    return { rep: guidedBluesRepCount, beat: activeBeat, targetIdx: activeTargetIdx, bluesId: activeBluesId, chordIdx: guidedTuneChordIdx };
}

/**
 * Automatically practices ALL unlocked (bluesResolution × degree × beat) combinations for Step D,
 * 4 repetitions each, before advancing to the next!
 */
async function toggleGuidedBluesFullCycle() {
    if (guidedBluesCycleRunning) {
        guidedBluesCycleAbort = true;
        guidedBluesCycleRunning = false;
        const lesson = GUIDED_CURRICULUM[guidedLessonIndex];
        const tune = REPERTOIRE_TUNES.find(t => t.id === lesson.tuneId) || REPERTOIRE_TUNES[0];
        renderGuidedSessionBar(lesson, tune, guidedCustomBpm || tune.tempo || 120);
        return;
    }
    if (!isAudioReady && typeof initializeAudio === 'function') await initializeAudio();
    guidedBluesCycleRunning = true;
    guidedBluesCycleAbort = false;
    guidedBluesTargetPos = 0;
    guidedBluesBeatPos = 0;
    guidedBluesRepCount = 0;

    const lesson = GUIDED_CURRICULUM[guidedLessonIndex];
    const tune = REPERTOIRE_TUNES.find(t => t.id === lesson.tuneId) || REPERTOIRE_TUNES[0];
    const lessonBlues = getGuidedLessonBluesIds(guidedLessonIndex);
    const prog = getLessonApproachProgression(guidedLessonIndex);
    const bpm = guidedCustomBpm || tune.tempo || 120;
    const barMs = Math.round((60 / bpm) * 4 * 1000);
    const totalBars = lessonBlues.length * prog.targetIndices.length * prog.beats.length * (prog.repsPerCombo || 4);

    renderGuidedSessionBar(lesson, tune, bpm);

    try {
        for (let step = 0; step < totalBars; step++) {
            if (guidedBluesCycleAbort || !guidedActive || guidedMicroStep !== 3) return;
            advanceGuidedBluesBarStep(true);
            await new Promise(r => setTimeout(r, Math.max(1200, barMs)));
        }
    } finally {
        guidedBluesCycleRunning = false;
        guidedBluesCycleAbort = false;
        if (guidedActive && guidedMicroStep === 3) {
            renderGuidedSessionBar(lesson, tune, bpm);
        }
    }
}

let mobileScoreFullscreen = false;

function setMobileScoreFullscreen(enabled) {
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    mobileScoreFullscreen = Boolean(enabled && isMobile);
    document.body.classList.toggle('mobile-score-fullscreen', mobileScoreFullscreen);
    const exitBtn = document.getElementById('mobile-dock-exit-fs');
    if (exitBtn) exitBtn.classList.toggle('hidden', !mobileScoreFullscreen);
    if (mobileScoreFullscreen) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    syncMobilePlayDock();
}

function scrollToActiveScoreOnMobile() {
    if (typeof window === 'undefined' || window.innerWidth >= 768) return;
    // Automatically enter Mobile Fullscreen Score Mode on Play so the score fills 100% of the screen with essential controls!
    setMobileScoreFullscreen(true);
}

function syncMobilePlayDock() {
    const dock = document.getElementById('mobile-play-dock');
    if (!dock) return;
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    const isPlayingAny = (typeof backingRunning !== 'undefined' && backingRunning)
        || (typeof bebopIsPlaying !== 'undefined' && bebopIsPlaying);
    const showDock = isMobile && (guidedActive || isPlayingAny);

    dock.classList.toggle('hidden', !showDock);
    document.body.classList.toggle('has-mobile-dock', showDock);
    if (!showDock) return;

    const playBtn = document.getElementById('mobile-dock-play');
    if (playBtn) {
        playBtn.textContent = isPlayingAny ? '⏹️ Detener' : '▶️ Play';
        playBtn.classList.toggle('btn-stop', isPlayingAny);
        playBtn.classList.toggle('btn-primary', !isPlayingAny);
    }
    const guideBtn = document.getElementById('mobile-dock-guide');
    if (guideBtn) {
        const gOn = typeof backingLayers === 'undefined' || backingLayers.melody;
        guideBtn.classList.toggle('active', gOn);
        guideBtn.textContent = gOn ? '🎷 Guía' : '🔇 Mute';
    }
    const prevBtn = document.getElementById('mobile-dock-prev');
    const nextBtn = document.getElementById('mobile-dock-next');
    if (prevBtn) prevBtn.classList.toggle('hidden', !guidedActive);
    if (nextBtn) nextBtn.classList.toggle('hidden', !guidedActive);
}

async function triggerUnifiedGuidedPlay() {
    if (!isAudioReady && typeof initializeAudio === 'function') {
        await initializeAudio();
    }

    const lesson = GUIDED_CURRICULUM[guidedLessonIndex];
    const tune = REPERTOIRE_TUNES.find(t => t.id === lesson.tuneId) || REPERTOIRE_TUNES[0];

    // If backing track is currently playing, stop it (single toggle)
    if (typeof backingRunning !== 'undefined' && backingRunning && typeof toggleBackingTrack === 'function') {
        await toggleBackingTrack();
        renderGuidedSessionBar(lesson, tune, Math.max(60, Math.round(tune.tempo * lesson.tempoFactor)));
        return;
    }

    // Ensure coherent backing style matches the lesson's tune
    if (typeof setBackingStyle === 'function') {
        if (tune.timeSig === '3/4') setBackingStyle('waltz');
        else if (tune.style === 'latin') setBackingStyle('bossa');
        else setBackingStyle('swing');
    }

    // Start coherent rhythm section automatically if enabled (backingTrack triggers Bar 1..N cleanly with ZERO double-trigger!)
    const wantsBacking = (guidedWithBackingTrack || guidedMicroStep === 6) && guidedMicroStep !== 5 && guidedMicroStep !== 4;
    if (wantsBacking && typeof toggleBackingTrack === 'function' && !backingRunning) {
        await toggleBackingTrack();
    }

    // Only trigger single-shot playback directly when backingTrack is NOT driving the bar loop (or for Bebop / Ear)
    if (!backingRunning) {
        if (guidedMicroStep === 0) {
            document.getElementById('play-chord-scale-btn')?.click();
        } else if (guidedMicroStep === 1) {
            document.getElementById('play-chord-tones-btn')?.click();
        } else if (guidedMicroStep === 2) {
            const btn = document.querySelector('#approach-card-container .target-button.active-target')
                || document.querySelector('#approach-card-container .target-button');
            if (btn) btn.click();
        } else if (guidedMicroStep === 3) {
            document.getElementById('play-blues-res-btn')?.click();
        } else if (guidedMicroStep === 4) {
            document.getElementById('bebop-sticky-play-btn')?.click();
        } else if (guidedMicroStep === 5) {
            if (typeof startEarTrainerGame === 'function') startEarTrainerGame();
        }
    }

    setTimeout(() => {
        renderGuidedSessionBar(lesson, tune, guidedCustomBpm || tune.tempo || 120);
        syncMobilePlayDock();
        scrollToActiveScoreOnMobile();
    }, 80);
}

function applyGuidedLesson(lessonIdx, microStepIdx = 0) {
    stopAllGuidedPlayback();
    const prevLessonIdx = guidedLessonIndex;
    guidedLessonIndex = Math.max(0, Math.min(GUIDED_CURRICULUM.length - 1, lessonIdx));
    guidedMicroStep = Math.max(0, Math.min(6, microStepIdx));
    if (prevLessonIdx !== guidedLessonIndex) {
        guidedTuneChordIdx = 0;
        guidedCustomBpm = null;
        guidedScaleSubIdx = 0;
        guidedComboSubIdx = 0;
        guidedApproachTargetPos = 0;
        guidedApproachBeatPos = 0;
        guidedApproachRepCount = 0;
        guidedBluesSubIdx = 0;
        guidedBluesTargetPos = 0;
        guidedBluesBeatPos = 0;
        guidedBluesRepCount = 0;
        guidedBebopSubIdx = 0;
    }

    const lesson = GUIDED_CURRICULUM[guidedLessonIndex];
    const tune = (typeof REPERTOIRE_TUNES !== 'undefined' && REPERTOIRE_TUNES.find(t => t.id === lesson.tuneId)) || REPERTOIRE_TUNES[0];
    const targetBpm = guidedCustomBpm || tune.tempo || 120;
    if (typeof syncRepBpmToTransport === 'function') {
        syncRepBpmToTransport(targetBpm);
    }

    if (typeof setBackingStyle === 'function') {
        if (tune.timeSig === '3/4') setBackingStyle('waltz');
        else if (tune.style === 'latin') setBackingStyle('bossa');
        else setBackingStyle('swing');
    }

    const tuneChords = getUniqueChordsFromTune(tune);
    if (guidedTuneChordIdx >= tuneChords.length) guidedTuneChordIdx = 0;
    const activeTuneChord = tuneChords[guidedTuneChordIdx] || { root: lesson.root, chordType: lesson.chordType, scaleType: lesson.scales[0] };

    const tCfg = getLessonTensionConfig(guidedLessonIndex);
    if (guidedScaleSubIdx >= lesson.scales.length) guidedScaleSubIdx = 0;
    if (guidedComboSubIdx >= lesson.combos.length) guidedComboSubIdx = 0;
    const activeLessonScale = (guidedTuneChordIdx === 0 && lesson.scales[guidedScaleSubIdx])
        ? lesson.scales[guidedScaleSubIdx]
        : (activeTuneChord.scaleType || lesson.scales[0]);
    const activeLessonCombo = lesson.combos[guidedComboSubIdx] || lesson.combos[0];

    // Configure ONLY the active micro-step of the current coherent lesson (using ALL chords of the tune!)
    if (guidedMicroStep === 0) {
        setSharedSingleChordHarmony(activeTuneChord.root, activeTuneChord.chordType, activeLessonScale);
        selectedChordScaleExerciseId = lesson.scaleEx;
        switchTab('scales');
    } else if (guidedMicroStep === 1) {
        setSharedSingleChordHarmony(activeTuneChord.root, activeTuneChord.chordType, activeLessonScale);
        chordToneViewMode = 'rhythm';
        selectedComboDegA = activeLessonCombo[0];
        selectedComboDegB = activeLessonCombo[1];
        selectedChordToneRhythm = lesson.rhythm;
        switchTab('chord-tones');
    } else if (guidedMicroStep === 2) {
        const apprProg = getLessonApproachProgression(guidedLessonIndex);
        if (guidedApproachTargetPos >= apprProg.targetIndices.length) guidedApproachTargetPos = 0;
        if (guidedApproachBeatPos >= apprProg.beats.length) guidedApproachBeatPos = 0;
        guidedApproachTargetIdx = apprProg.targetIndices[guidedApproachTargetPos] || 0;
        const curBeat = apprProg.beats[guidedApproachBeatPos] || 1;
        guidedApproachBeatIdx = curBeat - 1;
        guidedApproachRepCount = 0;

        setSharedSingleChordHarmony(activeTuneChord.root, activeTuneChord.chordType, activeLessonScale);
        includeTensions = tCfg.allowTensions;
        const groupEl = document.getElementById('approach-group');
        if (groupEl) groupEl.value = lesson.approachGroup;
        showNotation = true;
        selectedTargetBeat = curBeat;
        isOffBeatTarget = lesson.offBeat;
        autoRotate3Over4 = lesson.rot34;
        renderCombinationSelector();
        const targetRadio = document.getElementById(`combo-${lesson.approachId}`);
        if (targetRadio) targetRadio.checked = true;
        renderActiveApproachCard();
        switchTab('lab');
        // Select the exact unlocked chord tone being practiced!
        const tBtns = document.querySelectorAll('#approach-card-container .target-button');
        if (tBtns[guidedApproachTargetIdx]) {
            tBtns.forEach(b => b.classList.remove('active-target'));
            tBtns[guidedApproachTargetIdx].classList.add('active-target');
        }
    } else if (guidedMicroStep === 3) {
        // D: Resoluciones Blues (11 fórmulas: 7 Mayores + 4 Menores, grados progresivos y tiempos 1–4 sobre cada acorde del tema!)
        const bluesProg = getLessonApproachProgression(guidedLessonIndex);
        const lessonBlues = getGuidedLessonBluesIds(guidedLessonIndex);
        if (guidedBluesSubIdx >= lessonBlues.length) guidedBluesSubIdx = 0;
        if (guidedBluesTargetPos >= bluesProg.targetIndices.length) guidedBluesTargetPos = 0;
        if (guidedBluesBeatPos >= bluesProg.beats.length) guidedBluesBeatPos = 0;

        guidedBluesTargetIdx = bluesProg.targetIndices[guidedBluesTargetPos] || 0;
        const curBluesBeat = bluesProg.beats[guidedBluesBeatPos] || 1;
        guidedBluesBeatIdx = curBluesBeat - 1;
        guidedBluesRepCount = 0;

        setSharedSingleChordHarmony(activeTuneChord.root, activeTuneChord.chordType, activeLessonScale);
        includeTensions = tCfg.allowTensions;
        if (typeof selectedBluesResId !== 'undefined' && lessonBlues[guidedBluesSubIdx]) {
            selectedBluesResId = lessonBlues[guidedBluesSubIdx];
        }
        if (typeof bluesTargetIndex !== 'undefined') {
            bluesTargetIndex = guidedBluesTargetIdx;
        }
        showNotation = true;
        selectedTargetBeat = curBluesBeat;
        isOffBeatTarget = lesson.offBeat;
        autoRotate3Over4 = lesson.rot34;
        switchTab('blues');
    } else if (guidedMicroStep === 4) {
        // E: Metodología Bebop — aplica EXACTAMENTE el sub-tema actual de la lección (cubre los 55 sub-temas!)
        const subIds = getGuidedLessonBebopSubItems(guidedLessonIndex);
        if (guidedBebopSubIdx >= subIds.length) guidedBebopSubIdx = 0;
        const activeSubId = subIds[guidedBebopSubIdx];
        if (typeof applyBebopSubItem === 'function' && activeSubId) {
            applyBebopSubItem(activeSubId, activeTuneChord.root);
        } else if (typeof bebopLessonIdx !== 'undefined') {
            const bhTotal = typeof BEBOP_LESSONS !== 'undefined' ? BEBOP_LESSONS.length : 12;
            bebopLessonIdx = Math.min(bhTotal - 1, Math.floor((guidedLessonIndex * bhTotal) / 24));
            if (bebopSubStage === 2) bebopSubStage = 0;
            bebopRoot = activeTuneChord.root;
        }
        switchTab('bebop');
    } else if (guidedMicroStep === 5) {
        // F: Coherent Ear Trainer for this exact lesson
        setSharedSingleChordHarmony(activeTuneChord.root, activeTuneChord.chordType, activeLessonScale);
        switchTab('ear-trainer');
        const badge = document.getElementById('ear-trainer-context-badge');
        if (badge) {
            const chSym = CHORD_FORMULAS[activeTuneChord.chordType]?.symbol || '';
            badge.textContent = `🎯 Coherente con Lección ${lesson.num}: ${formatChordName(activeTuneChord.root, chSym, noteNamingMode)} · ${lesson.approachGroup}`;
        }
    } else {
        // G: Application on the full standard STRICTLY using cumulative studied resources!
        selectedRepStyle = tune.style;
        selectedRepTuneId = tune.id;
        selectedRepBarIndex = 0;
        repTransposeSemitones = 0;
        repCustomBpm = targetBpm;
        repResourceType = 'mixed';
        repResourceSubFilter = 'all';

        const cumScaleEx = new Set([lesson.scaleEx]);
        const cumCombos = [...lesson.combos];
        const cumRhythms = new Set([lesson.rhythm]);
        const cumApproaches = new Set([lesson.approachId]);
        const cumBlues = new Set(getGuidedLessonBluesIds(guidedLessonIndex));
        for (let i = 0; i < guidedLessonIndex; i++) {
            const prev = GUIDED_CURRICULUM[i];
            if (prev && guidedCompletedLessons[prev.id]) {
                cumScaleEx.add(prev.scaleEx);
                prev.combos.forEach(c => cumCombos.push(c));
                cumRhythms.add(prev.rhythm);
                cumApproaches.add(prev.approachId);
                getGuidedLessonBluesIds(i).forEach(bid => cumBlues.add(bid));
            }
        }

        const apprProgF = getLessonApproachProgression(guidedLessonIndex);
        activeGuidedLessonConstraint = {
            scaleKeys: lesson.scales,
            scaleExIds: Array.from(cumScaleEx),
            comboPairs: cumCombos,
            rhythmKeys: Array.from(cumRhythms),
            approachIds: Array.from(cumApproaches),
            bluesIds: Array.from(cumBlues),
            allowedBeats: apprProgF.beats,
            allowedTargetIndices: apprProgF.targetIndices,
            bebopLessonNum: Math.min(12, Math.floor((guidedLessonIndex * 12) / 24) + 1),
            allowTensions: tCfg.allowTensions,
            allowedTensionDegrees: tCfg.allowedDegrees,
            offBeat: lesson.offBeat,
            rotateTargetsAndBeats: true
        };
        repBarAssignments = generateStrictRandomAssignments(tune, repResourceType, repResourceSubFilter, activeGuidedLessonConstraint);
        switchTab('repertoire');
    }

    renderGuidedSessionBar(lesson, tune, targetBpm);
}

function advanceGuidedMicroStep() {
    const lesson = GUIDED_CURRICULUM[guidedLessonIndex];
    if (typeof awardXP === 'function') awardXP(25, 'microstep');

    // Step A (Escalas): step through EVERY scale in this lesson before moving to Step B
    if (guidedMicroStep === 0 && lesson.scales.length > 1 && guidedScaleSubIdx < lesson.scales.length - 1) {
        guidedScaleSubIdx++;
        applyGuidedLesson(guidedLessonIndex, 0);
        return;
    }

    // Step B (Combinaciones): step through EVERY inverse combo pair before moving to Step C
    if (guidedMicroStep === 1 && lesson.combos.length > 1 && guidedComboSubIdx < lesson.combos.length - 1) {
        guidedComboSubIdx++;
        applyGuidedLesson(guidedLessonIndex, 1);
        return;
    }

    // Step D (Resoluciones Blues): step through EVERY Blues Resolution of this lesson before moving to Step E
    if (guidedMicroStep === 3) {
        const lessonBlues = getGuidedLessonBluesIds(guidedLessonIndex);
        const curBluesId = lessonBlues[guidedBluesSubIdx];
        if (curBluesId) {
            guidedBluesSubDone[curBluesId] = true;
            saveGuidedProgress();
        }
        if (guidedBluesSubIdx < lessonBlues.length - 1) {
            guidedBluesSubIdx++;
            guidedBluesBeatPos = 0;
            guidedBluesTargetPos = 0;
            guidedBluesRepCount = 0;
            applyGuidedLesson(guidedLessonIndex, 3);
            return;
        }
        guidedBluesSubIdx = 0;
        guidedBebopSubIdx = 0;
        applyGuidedLesson(guidedLessonIndex, 4);
        return;
    }

    // Step E (Bebop): step cleanly through EVERY Bebop sub-item of this lesson before moving to Step F!
    if (guidedMicroStep === 4) {
        const subIds = getGuidedLessonBebopSubItems(guidedLessonIndex);
        const curSubId = subIds[guidedBebopSubIdx];
        if (curSubId) {
            guidedBebopSubDone[curSubId] = true;
            saveGuidedProgress();
        }
        if (guidedBebopSubIdx < subIds.length - 1) {
            guidedBebopSubIdx++;
            applyGuidedLesson(guidedLessonIndex, 4);
            return;
        }
        if (typeof BEBOP_GUIDED_SUBITEMS !== 'undefined' && typeof BEBOP_LESSONS !== 'undefined' && typeof bebopCompleted !== 'undefined') {
            const curItem = BEBOP_GUIDED_SUBITEMS.find(s => s.id === curSubId);
            if (curItem) {
                const siblings = BEBOP_GUIDED_SUBITEMS.filter(s => s.lessonIdx === curItem.lessonIdx);
                if (siblings.every(s => guidedBebopSubDone[s.id])) {
                    bebopCompleted[BEBOP_LESSONS[curItem.lessonIdx].id] = true;
                    if (typeof saveBebopProgress === 'function') saveBebopProgress();
                }
            }
        }
        guidedBebopSubIdx = 0;
        applyGuidedLesson(guidedLessonIndex, 5);
        return;
    }

    if (guidedMicroStep < 6) {
        if (guidedMicroStep + 1 === 4) guidedBebopSubIdx = 0;
        applyGuidedLesson(guidedLessonIndex, guidedMicroStep + 1);
    } else {
        if (!guidedCompletedLessons[lesson.id]) {
            guidedCompletedLessons[lesson.id] = true;
            saveGuidedProgress();
            if (typeof awardXP === 'function') awardXP(100, 'lesson');
        }
        if (guidedLessonIndex < GUIDED_CURRICULUM.length - 1) {
            guidedBebopSubIdx = 0;
            applyGuidedLesson(guidedLessonIndex + 1, 0);
        } else {
            exitGuidedPractice();
            if (typeof openAnalyticsModal === 'function') openAnalyticsModal();
        }
    }
}

function renderGuidedSessionBar(lesson, tune, targetBpm) {
    const bar = document.getElementById('guided-session-bar');
    if (!bar) return;
    if (!guidedActive) {
        bar.classList.add('hidden');
        return;
    }

    const stats = computeGuidedCoverageStats();
    const rank = typeof getCurrentJazzRank === 'function' ? getCurrentJazzRank() : { icon: '🎵', title: 'Aprendiz' };
    const xpVal = typeof gamificationState !== 'undefined' ? gamificationState.xp : 0;
    const streakVal = typeof gamificationState !== 'undefined' ? gamificationState.streakDays : 1;
    const isBackingOn = typeof backingRunning !== 'undefined' && backingRunning;

    const scaleNames = lesson.scales.map(k => SCALE_FORMULAS[k]?.name || k).join(' + ');
    const comboNames = lesson.combos.map(([a, b]) => `${a}–${b}`).join(', ');
    const tuneChords = getUniqueChordsFromTune(tune);
    const activeChordObj = tuneChords[guidedTuneChordIdx] || { root: lesson.root, symbol: CHORD_FORMULAS[lesson.chordType]?.symbol || '' };
    const activeChordLabel = formatChordName(activeChordObj.root, activeChordObj.symbol, noteNamingMode);
    const microDescriptions = [
        `Estudia el recorrido escalar <strong>${scaleNames}</strong> (${lesson.scaleEx.replace('-', '→')}, unificando las escalas del tema y Bebop) sobre <strong>${activeChordLabel}</strong>.`,
        `Conecta <strong>${comboNames}</strong> con el <strong>Ritmo ${lesson.rhythm === 'half' ? 'Blancas' : lesson.rhythm}</strong> sobre los acordes de "${tune.title}".`,
        `Practica la aproximación de <strong>${lesson.approachGroup}</strong> sobre <strong>${activeChordLabel}</strong> en tiempos 1, 2, 3 y 4.`,
        `Practica las <strong>Resoluciones Blues</strong> de esta lección sobre <strong>${activeChordLabel}</strong> llegando al objetivo en tiempos 1, 2, 3 y 4.`,
        (() => {
            const subIds = getGuidedLessonBebopSubItems(guidedLessonIndex);
            const curSub = (typeof BEBOP_GUIDED_SUBITEMS !== 'undefined')
                ? BEBOP_GUIDED_SUBITEMS.find(s => s.id === subIds[guidedBebopSubIdx])
                : null;
            return `Practica <strong>${curSub ? curSub.label : 'Bebop'}</strong> (Sub-tema ${guidedBebopSubIdx + 1}/${subIds.length}) sobre <strong>${activeChordLabel}</strong> — al pulsar <strong>Siguiente</strong> avanzas por todos los sub-temas.`;
        })(),
        `Entrenamiento Auditivo coherente: reconoce de oído los contenidos acumulados hasta la Lección ${lesson.num} sobre <strong>${activeChordLabel}</strong>.`,
        `Aplica todos los conceptos (A–E) sobre el tema completo <strong>"${tune.title}"</strong> (${targetBpm} BPM) con Base, Count-In, Bucle A–B y Aleatorio.`
    ];

    const isVeryFirst = guidedLessonIndex === 0 && guidedMicroStep === 0;
    const isLastMicro = guidedMicroStep === 6;
    const isVeryLast = guidedLessonIndex === GUIDED_CURRICULUM.length - 1 && isLastMicro;

    const playBtnLabel = isBackingOn
        ? '⏹️ Detener'
        : (guidedMicroStep === 6 ? '▶️ Play Tema' : (guidedMicroStep === 5 ? '▶️ Escuchar Reto' : '▶️ Play Práctica'));

    const isMobileScreen = typeof window !== 'undefined' && window.innerWidth < 768;
    const hideExtraDetails = isMobileScreen && !guidedMobileExpanded;

    bar.classList.remove('hidden');
    bar.innerHTML = `
        <div class="space-y-2">
            <!-- Fila 1: Título + Toggle Compacto en Celular + Gamificación -->
            <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-1.5 border-b theme-border pb-2">
                <div class="space-y-0.5">
                    <div class="flex flex-wrap items-center justify-between gap-1.5">
                        <div class="flex flex-wrap items-center gap-1.5">
                            <span class="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-500 text-slate-950">
                                🎓 L${lesson.num}/${GUIDED_CURRICULUM.length} · ${lesson.level}
                            </span>
                            <span class="text-xs font-bold theme-heading">${tune.title} (${targetBpm} BPM)</span>
                        </div>
                        <button type="button" id="guided-mobile-expand-btn" class="sm:hidden pill-toggle-btn text-[11px] py-0.5 px-2">
                            ${guidedMobileExpanded ? '▲ Compactar' : '▼ Más controles'}
                        </button>
                    </div>
                    <h3 class="text-sm sm:text-base font-extrabold theme-heading leading-snug">${lesson.title}</h3>
                    <p class="text-xs theme-muted ${hideExtraDetails ? 'hidden' : ''}">${microDescriptions[guidedMicroStep]}</p>
                </div>

                <div class="${hideExtraDetails ? 'hidden' : 'flex'} sm:flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold sm:justify-end shrink-0">
                    <span class="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 theme-heading">${rank.icon} ${rank.title}</span>
                    <span class="px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-500/35 theme-heading">⚡ ${xpVal} XP</span>
                    <span class="px-2.5 py-1 rounded-full bg-orange-500/15 border border-orange-500/35 theme-heading">🔥 ${streakVal}d</span>
                </div>
            </div>

            <!-- Fila 2: UN SOLO PLAY GENERAL + Navegación rápida (siempre visible); controles extra plegables en celular -->
            <div class="flex flex-wrap items-center justify-between gap-1.5">
                <div class="flex flex-wrap items-center gap-1.5">
                    <button type="button" id="guided-unified-play-btn" class="btn ${isBackingOn ? 'btn-stop' : 'btn-primary'} btn-compact">${playBtnLabel}</button>
                    <button type="button" id="guided-backing-toggle-btn" class="${hideExtraDetails ? 'hidden sm:inline-flex' : ''} pill-toggle-btn ${guidedWithBackingTrack ? 'active' : ''}">
                        🥁 Base ${guidedWithBackingTrack ? 'ON' : 'OFF'}
                    </button>
                    <button type="button" id="guided-melody-mute-btn" class="pill-toggle-btn ${typeof backingLayers === 'undefined' || backingLayers.melody ? 'active' : ''}" data-backing-layer="melody">
                        ${typeof backingLayers === 'undefined' || backingLayers.melody ? '🎷 Guía (ON)' : '🔇 Guía'}
                    </button>
                    <button type="button" id="guided-alt-bars-btn" class="${hideExtraDetails ? 'hidden sm:inline-flex' : ''} pill-toggle-btn ${typeof backingAlternateBars !== 'undefined' && backingAlternateBars ? 'active' : ''}" data-backing-alternate="1">
                        ${typeof backingAlternateBars !== 'undefined' && backingAlternateBars ? '🔁 1 sí / 1 no (ON)' : '🔁 1 sí / 1 no'}
                    </button>
                    <div class="${hideExtraDetails ? 'hidden sm:inline-flex' : 'inline-flex'} items-center gap-1 px-1.5 py-0.5 rounded-lg border theme-border text-xs">
                        <button type="button" id="guided-bpm-minus" class="font-bold px-1 theme-heading">-5</button>
                        <span class="font-mono font-bold theme-heading">${targetBpm}</span>
                        <button type="button" id="guided-bpm-plus" class="font-bold px-1 theme-heading">+5</button>
                    </div>
                    <div class="${hideExtraDetails ? 'hidden sm:inline-flex' : 'inline-flex'} items-center gap-1 px-2 py-1 rounded-lg border theme-border text-xs">
                        <select id="guided-timer-dur" class="bg-transparent text-xs font-bold theme-heading focus:outline-none cursor-pointer">
                            <option value="15" ${guidedTimerMinutes === 15 ? 'selected' : ''}>15m</option>
                            <option value="30" ${guidedTimerMinutes === 30 ? 'selected' : ''}>30m</option>
                            <option value="45" ${guidedTimerMinutes === 45 ? 'selected' : ''}>45m</option>
                        </select>
                        <span id="guided-timer-clock" class="font-mono font-bold theme-heading">${formatTimerClock(guidedTimerRemainingSec)}</span>
                        <button type="button" id="guided-timer-toggle" class="text-xs font-bold px-1.5 py-0.5 rounded bg-amber-500/20 theme-heading cursor-pointer">${guidedTimerRunning ? '⏸' : '▶'}</button>
                    </div>
                </div>

                <div class="flex flex-wrap items-center gap-1.5">
                    <button type="button" id="guided-prev-btn" class="btn btn-secondary btn-compact" ${isVeryFirst ? 'disabled' : ''}>← Ant.</button>
                    <button type="button" id="guided-next-btn" class="btn btn-primary btn-compact">
                        ${isVeryLast ? '✓ Finalizar' : (isLastMicro ? 'Completar →' : 'Siguiente →')}
                    </button>
                    <button type="button" id="guided-analytics-btn" class="${hideExtraDetails ? 'hidden sm:inline-flex' : ''} btn btn-secondary btn-compact">📊 Progreso y DOFA</button>
                    <button type="button" id="guided-toggle-map-btn" class="${hideExtraDetails ? 'hidden sm:inline-flex' : ''} btn btn-secondary btn-compact">
                        📋 ${guidedShowFullMap ? 'Ocultar Mapa' : 'Plan (24)'}
                    </button>
                    <select id="guided-reset-select" class="${hideExtraDetails ? 'hidden sm:inline-block' : ''} p-1.5 text-xs font-semibold theme-select cursor-pointer" aria-label="Opciones de reinicio">
                        <option value="">↺ Reiniciar...</option>
                        <option value="lesson">↺ Reiniciar Lección ${lesson.num}</option>
                        <option value="level">↺ Reiniciar ${lesson.level.split('·')[0].trim()}</option>
                        <option value="all">↺ Reiniciar Todo</option>
                    </select>
                    <button type="button" id="guided-exit-btn" class="${hideExtraDetails ? 'hidden sm:inline-flex' : ''} btn btn-secondary btn-compact">Modo Libre</button>
                </div>
            </div>

            <!-- Fila 3: 7 Micro-pasos coherentes (A · Escala hasta G · Tema Completo) -->
            <div class="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
                ${GUIDED_MICRO_STEPS.map((ms, idx) => `
                    <button type="button" class="beat-btn text-xs py-1 ${idx === guidedMicroStep ? 'active' : ''}" data-micro-step="${idx}">
                        ${ms.icon} ${ms.label}
                    </button>
                `).join('')}
            </div>

            <!-- Acordes del Tema para practicar los conceptos A–E sobre TODOS los acordes antes del tema completo en G -->
            ${guidedMicroStep <= 4 && tuneChords.length > 0 ? `
                <div class="flex flex-wrap items-center gap-1.5 text-xs pt-0.5">
                    <span class="font-semibold theme-muted">Acordes de "${tune.title}":</span>
                    ${tuneChords.map((ch, idx) => `
                        <button type="button" class="pill-toggle-btn ${idx === guidedTuneChordIdx ? 'active' : ''}" data-guided-tune-chord="${idx}">
                            ${formatChordName(ch.root, ch.symbol, noteNamingMode)}
                        </button>
                    `).join('')}
                </div>
            ` : ''}

            ${guidedMicroStep === 0 && lesson.scales.length >= 2 ? `
                <div class="flex flex-wrap items-center gap-1.5 text-xs pt-0.5">
                    <span class="font-semibold theme-muted">Escalas de esta lección:</span>
                    ${lesson.scales.map((scKey, idx) => `
                        <button type="button" class="pill-toggle-btn ${idx === guidedScaleSubIdx ? 'active' : ''}" data-guided-scale-sub="${idx}">
                            ${idx + 1}. ${SCALE_FORMULAS[scKey]?.name || scKey}
                        </button>
                    `).join('')}
                </div>
            ` : ''}

            ${guidedMicroStep === 1 && lesson.combos.length >= 2 ? `
                <div class="flex flex-wrap items-center gap-1.5 text-xs pt-0.5">
                    <span class="font-semibold theme-muted">Combinaciones (ida y vuelta):</span>
                    ${lesson.combos.map(([a, b], idx) => `
                        <button type="button" class="pill-toggle-btn ${idx === guidedComboSubIdx ? 'active' : ''}" data-guided-combo-sub="${idx}">
                            ${a} → ${b}
                        </button>
                    `).join('')}
                </div>
            ` : ''}

            ${guidedMicroStep === 2 ? (() => {
                const apprProg = getLessonApproachProgression(guidedLessonIndex);
                const curDeg = apprProg.targetDegrees[guidedApproachTargetPos] || apprProg.targetDegrees[0];
                const curBt = apprProg.beats[guidedApproachBeatPos] || apprProg.beats[0];
                return `
                <div class="flex flex-wrap items-center gap-1.5 text-xs pt-1 border-t theme-border">
                    <span class="font-semibold theme-muted">🎯 Grados de esta lección:</span>
                    ${apprProg.targetDegrees.map((deg, pos) => `
                        <button type="button" class="pill-toggle-btn ${apprProg.targetIndices[pos] === guidedApproachTargetIdx ? 'active' : ''}" data-guided-appr-target="${apprProg.targetIndices[pos]}" data-guided-appr-tpos="${pos}">T${deg}</button>
                    `).join('')}
                    <span class="font-semibold theme-muted ml-1">Tiempos:</span>
                    ${apprProg.beats.map((bt, pos) => `
                        <button type="button" class="beat-btn px-2 ${(bt - 1) === guidedApproachBeatIdx ? 'active' : ''}" data-guided-appr-beat="${bt - 1}" data-guided-appr-bpos="${pos}">${bt}</button>
                    `).join('')}
                    <span id="guided-appr-rep-badge" class="px-2 py-0.5 rounded-full font-extrabold bg-amber-500/20 theme-heading">
                        Rep. ${Math.max(1, guidedApproachRepCount)}/${apprProg.repsPerCombo} · T${curDeg} · Tiempo ${curBt}
                    </span>
                    <button type="button" id="guided-appr-cycle-btn" class="pill-toggle-btn ml-1 ${guidedApproachCycleRunning ? 'active' : ''}">
                        ${guidedApproachCycleRunning ? '⏹️ Detener Ciclo' : '🔄 Auto-Ciclo (4 reps c/u)'}
                    </button>
                </div>
                <div class="text-[11px] font-semibold theme-muted">
                    ${apprProg.label} · Al dar <strong>Play Práctica</strong> o <strong>Auto-Ciclo</strong>, repite <strong>4 veces</strong> cada combinación antes de pasar automáticamente a la siguiente.
                </div>
            `;
            })() : ''}

            ${guidedMicroStep === 3 ? (() => {
                const bluesProg = getLessonApproachProgression(guidedLessonIndex);
                const lessonBlues = getGuidedLessonBluesIds(guidedLessonIndex);
                const activeBId = lessonBlues[guidedBluesSubIdx] || lessonBlues[0];
                const activeBDef = typeof getBluesResolutionById === 'function' ? getBluesResolutionById(activeBId) : null;
                const curDeg = bluesProg.targetDegrees[guidedBluesTargetPos] || bluesProg.targetDegrees[0];
                const curBt = bluesProg.beats[guidedBluesBeatPos] || bluesProg.beats[0];
                return `
                <div class="flex flex-wrap items-center gap-1.5 text-xs pt-1 border-t theme-border">
                    <span class="font-semibold theme-muted">🎷 Resoluciones (${guidedBluesSubIdx + 1}/${lessonBlues.length}):</span>
                    ${lessonBlues.map((bid, idx) => {
                        const def = typeof getBluesResolutionById === 'function' ? getBluesResolutionById(bid) : null;
                        const lbl = def ? `${def.shortLabel} (${def.formula})` : bid;
                        const isDone = !!guidedBluesSubDone[bid];
                        return `<button type="button" class="pill-toggle-btn ${idx === guidedBluesSubIdx ? 'active' : ''}" data-guided-blues-sub="${idx}">${isDone ? '✅ ' : ''}${lbl}</button>`;
                    }).join('')}
                </div>
                <div class="flex flex-wrap items-center gap-1.5 text-xs pt-0.5">
                    <span class="font-semibold theme-muted">🎯 Grados:</span>
                    ${bluesProg.targetDegrees.map((deg, pos) => `
                        <button type="button" class="pill-toggle-btn ${bluesProg.targetIndices[pos] === guidedBluesTargetIdx ? 'active' : ''}" data-guided-blues-target="${bluesProg.targetIndices[pos]}" data-guided-blues-tpos="${pos}">T${deg}</button>
                    `).join('')}
                    <span class="font-semibold theme-muted ml-1">Tiempos:</span>
                    ${bluesProg.beats.map((bt, pos) => `
                        <button type="button" class="beat-btn px-2 ${(bt - 1) === guidedBluesBeatIdx ? 'active' : ''}" data-guided-blues-beat="${bt - 1}" data-guided-blues-bpos="${pos}">${bt}</button>
                    `).join('')}
                    <span id="guided-blues-rep-badge" class="px-2 py-0.5 rounded-full font-extrabold bg-amber-500/20 theme-heading">
                        Rep. ${Math.max(1, guidedBluesRepCount)}/${bluesProg.repsPerCombo} · ${activeBDef ? activeBDef.shortLabel : activeBId} · T${curDeg} · Tiempo ${curBt}
                    </span>
                    <button type="button" id="guided-blues-cycle-btn" class="pill-toggle-btn ml-1 ${guidedBluesCycleRunning ? 'active' : ''}">
                        ${guidedBluesCycleRunning ? '⏹️ Detener Ciclo' : '🔄 Auto-Ciclo (4 reps c/u)'}
                    </button>
                </div>
                <div class="text-[11px] font-semibold theme-muted">
                    ${bluesProg.label} · Al dar <strong>Play Práctica</strong> o <strong>Auto-Ciclo</strong>, repite <strong>4 veces</strong> cada tiempo (1–4) y grado antes de avanzar automáticamente.
                </div>
            `;
            })() : ''}

            ${guidedMicroStep === 4 ? (() => {
                const subIds = getGuidedLessonBebopSubItems(guidedLessonIndex);
                const totalDone = Object.keys(guidedBebopSubDone).filter(k => guidedBebopSubDone[k]).length;
                const totalAll = typeof BEBOP_GUIDED_SUBITEMS !== 'undefined' ? BEBOP_GUIDED_SUBITEMS.length : 55;
                return `
                    <div class="flex flex-wrap items-center gap-1.5 text-xs pt-0.5">
                        <span class="font-semibold theme-muted">🎺 Sub-temas Bebop (${guidedBebopSubIdx + 1}/${subIds.length} · Total ${totalDone}/${totalAll}):</span>
                        ${subIds.map((sid, idx) => {
                            const item = typeof BEBOP_GUIDED_SUBITEMS !== 'undefined' ? BEBOP_GUIDED_SUBITEMS.find(s => s.id === sid) : null;
                            const lbl = item ? item.label : sid;
                            const isDone = !!guidedBebopSubDone[sid];
                            return `<button type="button" class="pill-toggle-btn ${idx === guidedBebopSubIdx ? 'active' : ''}" data-guided-bebop-sub="${idx}">${isDone ? '✅ ' : ''}${lbl}</button>`;
                        }).join('')}
                    </div>
                `;
            })() : ''}

            <!-- Cobertura acumulada (incluyendo Blues y Bebop!) -->
            <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] theme-muted">
                <div class="flex flex-wrap gap-2.5">
                    <span>🎼 Escalas: <strong class="theme-heading">${stats.scales}/28</strong></span>
                    <span>🎯 Comb.: <strong class="theme-heading">${stats.combos}/42</strong></span>
                    <span>⚡ Aprox.: <strong class="theme-heading">${stats.approaches}/23</strong></span>
                    <span>🎷 Blues: <strong class="theme-heading">${stats.blues || 0}/11</strong></span>
                    <span>🎺 Bebop: <strong class="theme-heading">${stats.bebop || 0}/${typeof BEBOP_LESSONS !== 'undefined' ? BEBOP_LESSONS.length : 12}</strong></span>
                    <span>🎵 Temas: <strong class="theme-heading">${stats.tunes}/24</strong></span>
                </div>
                <span class="font-bold theme-heading">${stats.lessons}/${GUIDED_CURRICULUM.length} lecciones</span>
            </div>

            <!-- Mapa completo de 4 Niveles x 6 Lecciones = 24 Lecciones -->
            ${guidedShowFullMap ? `
                <div class="border-t theme-border pt-3 grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto">
                    ${GUIDED_LEVELS.map(lvl => `
                        <div class="p-2.5 rounded-lg border theme-border space-y-1.5">
                            <h4 class="text-xs font-extrabold theme-heading">${lvl.name}</h4>
                            <div class="space-y-1">
                                ${lvl.lessons.map(lIdx => {
                                    const l = GUIDED_CURRICULUM[lIdx];
                                    const isCur = lIdx === guidedLessonIndex;
                                    const isDone = Boolean(guidedCompletedLessons[l.id]);
                                    const tObj = REPERTOIRE_TUNES.find(t => t.id === l.tuneId);
                                    const bIds = getGuidedLessonBluesIds(lIdx);
                                    const bShort = bIds.map(id => (typeof getBluesResolutionById === 'function' ? getBluesResolutionById(id)?.shortLabel : id) || id).join(' + ');
                                    const bhNum = Math.min(12, Math.floor((lIdx * 12) / 24) + 1);
                                    return `
                                        <button type="button" class="w-full text-left text-xs p-1.5 rounded-md flex items-center justify-between gap-2 transition-colors ${isCur ? 'bg-amber-500/20 font-bold theme-heading' : 'hover:bg-slate-400/10 theme-muted'}" data-lesson-jump="${lIdx}">
                                            <span class="truncate">${isDone ? '✅' : (isCur ? '👉' : '○')} <strong>L${l.num}.</strong> ${l.title} · <em class="text-[10px] opacity-80">Blues: ${bShort} · Bebop L${bhNum}</em></span>
                                            <span class="text-[10px] opacity-80 whitespace-nowrap">${tObj ? tObj.title : ''}</span>
                                        </button>
                                    `;
                                }).join('')}
                            </div>
                        </div>
                    `).join('')}
                </div>
            ` : ''}
        </div>
    `;

    // Wire controls
    bar.querySelector('#guided-mobile-expand-btn')?.addEventListener('click', () => {
        guidedMobileExpanded = !guidedMobileExpanded;
        renderGuidedSessionBar(lesson, tune, targetBpm);
    });
    bar.querySelector('#guided-unified-play-btn')?.addEventListener('click', triggerUnifiedGuidedPlay);
    bar.querySelector('#guided-backing-toggle-btn')?.addEventListener('click', () => {
        guidedWithBackingTrack = !guidedWithBackingTrack;
        if (!guidedWithBackingTrack && typeof backingRunning !== 'undefined' && backingRunning && typeof toggleBackingTrack === 'function') {
            toggleBackingTrack();
        }
        renderGuidedSessionBar(lesson, tune, targetBpm);
    });
    bar.querySelector('#guided-melody-mute-btn')?.addEventListener('click', () => {
        if (typeof toggleBackingLayer === 'function') {
            toggleBackingLayer('melody');
        }
        renderGuidedSessionBar(lesson, tune, targetBpm);
    });
    bar.querySelector('#guided-alt-bars-btn')?.addEventListener('click', () => {
        if (typeof toggleBackingAlternateBars === 'function') {
            toggleBackingAlternateBars();
        }
        renderGuidedSessionBar(lesson, tune, targetBpm);
    });
    bar.querySelector('#guided-bpm-minus')?.addEventListener('click', () => {
        guidedCustomBpm = Math.max(40, targetBpm - 5);
        repCustomBpm = guidedCustomBpm;
        if (typeof syncRepBpmToTransport === 'function') syncRepBpmToTransport(guidedCustomBpm);
        renderGuidedSessionBar(lesson, tune, guidedCustomBpm);
    });
    bar.querySelector('#guided-bpm-plus')?.addEventListener('click', () => {
        guidedCustomBpm = Math.min(260, targetBpm + 5);
        repCustomBpm = guidedCustomBpm;
        if (typeof syncRepBpmToTransport === 'function') syncRepBpmToTransport(guidedCustomBpm);
        renderGuidedSessionBar(lesson, tune, guidedCustomBpm);
    });
    bar.querySelectorAll('[data-guided-tune-chord]').forEach(btn => {
        btn.addEventListener('click', () => {
            guidedTuneChordIdx = parseInt(btn.dataset.guidedTuneChord, 10) || 0;
            applyGuidedLesson(guidedLessonIndex, guidedMicroStep);
        });
    });
    bar.querySelectorAll('[data-guided-scale-sub]').forEach(btn => {
        btn.addEventListener('click', () => {
            guidedScaleSubIdx = parseInt(btn.dataset.guidedScaleSub, 10) || 0;
            applyGuidedLesson(guidedLessonIndex, 0);
        });
    });
    bar.querySelectorAll('[data-guided-appr-target]').forEach(btn => {
        btn.addEventListener('click', () => {
            guidedApproachTargetIdx = parseInt(btn.dataset.guidedApprTarget, 10) || 0;
            guidedApproachTargetPos = parseInt(btn.dataset.guidedApprTpos, 10) || 0;
            guidedApproachRepCount = 0;
            applyGuidedLesson(guidedLessonIndex, 2);
            const tBtns = document.querySelectorAll('#approach-card-container .target-button');
            if (tBtns[guidedApproachTargetIdx]) tBtns[guidedApproachTargetIdx].click();
        });
    });
    bar.querySelectorAll('[data-guided-appr-beat]').forEach(btn => {
        btn.addEventListener('click', () => {
            guidedApproachBeatIdx = parseInt(btn.dataset.guidedApprBeat, 10) || 0;
            guidedApproachBeatPos = parseInt(btn.dataset.guidedApprBpos, 10) || 0;
            guidedApproachRepCount = 0;
            applyGuidedLesson(guidedLessonIndex, 2);
            const tBtns = document.querySelectorAll('#approach-card-container .target-button');
            if (tBtns[guidedApproachTargetIdx]) tBtns[guidedApproachTargetIdx].click();
        });
    });
    bar.querySelector('#guided-appr-cycle-btn')?.addEventListener('click', toggleGuidedApproachFullCycle);
    bar.querySelectorAll('[data-guided-blues-sub]').forEach(btn => {
        btn.addEventListener('click', () => {
            guidedBluesSubIdx = parseInt(btn.dataset.guidedBluesSub, 10) || 0;
            guidedBluesRepCount = 0;
            applyGuidedLesson(guidedLessonIndex, 3);
        });
    });
    bar.querySelectorAll('[data-guided-blues-target]').forEach(btn => {
        btn.addEventListener('click', () => {
            guidedBluesTargetIdx = parseInt(btn.dataset.guidedBluesTarget, 10) || 0;
            guidedBluesTargetPos = parseInt(btn.dataset.guidedBluesTpos, 10) || 0;
            guidedBluesRepCount = 0;
            applyGuidedLesson(guidedLessonIndex, 3);
            document.getElementById('play-blues-res-btn')?.click();
        });
    });
    bar.querySelectorAll('[data-guided-blues-beat]').forEach(btn => {
        btn.addEventListener('click', () => {
            guidedBluesBeatIdx = parseInt(btn.dataset.guidedBluesBeat, 10) || 0;
            guidedBluesBeatPos = parseInt(btn.dataset.guidedBluesBpos, 10) || 0;
            guidedBluesRepCount = 0;
            applyGuidedLesson(guidedLessonIndex, 3);
            document.getElementById('play-blues-res-btn')?.click();
        });
    });
    bar.querySelector('#guided-blues-cycle-btn')?.addEventListener('click', toggleGuidedBluesFullCycle);
    bar.querySelectorAll('[data-guided-combo-sub]').forEach(btn => {
        btn.addEventListener('click', () => {
            guidedComboSubIdx = parseInt(btn.dataset.guidedComboSub, 10) || 0;
            applyGuidedLesson(guidedLessonIndex, 1);
        });
    });
    bar.querySelectorAll('[data-guided-bebop-sub]').forEach(btn => {
        btn.addEventListener('click', () => {
            guidedBebopSubIdx = parseInt(btn.dataset.guidedBebopSub, 10) || 0;
            applyGuidedLesson(guidedLessonIndex, 4);
        });
    });
    bar.querySelector('#guided-timer-dur')?.addEventListener('change', e => {
        stopGuidedTimer();
        guidedTimerMinutes = parseInt(e.target.value, 10) || 15;
        guidedTimerRemainingSec = guidedTimerMinutes * 60;
        renderGuidedSessionBar(lesson, tune, targetBpm);
    });
    bar.querySelector('#guided-timer-toggle')?.addEventListener('click', toggleGuidedTimer);
    bar.querySelector('#guided-analytics-btn')?.addEventListener('click', () => {
        if (typeof openAnalyticsModal === 'function') openAnalyticsModal();
    });
    bar.querySelector('#guided-prev-btn')?.addEventListener('click', () => {
        if (guidedMicroStep === 0 && guidedScaleSubIdx > 0) {
            guidedScaleSubIdx--;
            applyGuidedLesson(guidedLessonIndex, 0);
        } else if (guidedMicroStep === 1 && guidedComboSubIdx > 0) {
            guidedComboSubIdx--;
            applyGuidedLesson(guidedLessonIndex, 1);
        } else if (guidedMicroStep === 3 && guidedBluesSubIdx > 0) {
            guidedBluesSubIdx--;
            applyGuidedLesson(guidedLessonIndex, 3);
        } else if (guidedMicroStep === 4 && guidedBebopSubIdx > 0) {
            guidedBebopSubIdx--;
            applyGuidedLesson(guidedLessonIndex, 4);
        } else if (guidedMicroStep > 0) {
            applyGuidedLesson(guidedLessonIndex, guidedMicroStep - 1);
        } else if (guidedLessonIndex > 0) {
            applyGuidedLesson(guidedLessonIndex - 1, 6);
        }
    });
    bar.querySelector('#guided-next-btn')?.addEventListener('click', advanceGuidedMicroStep);
    bar.querySelector('#guided-toggle-map-btn')?.addEventListener('click', () => {
        guidedShowFullMap = !guidedShowFullMap;
        renderGuidedSessionBar(lesson, tune, targetBpm);
    });
    bar.querySelector('#guided-reset-select')?.addEventListener('change', e => {
        const action = e.target.value;
        e.target.value = '';
        if (action === 'lesson') resetGuidedLesson();
        else if (action === 'level') resetGuidedLevel();
        else if (action === 'all') resetAllStudyProgress();
    });
    bar.querySelector('#guided-exit-btn')?.addEventListener('click', exitGuidedPractice);
    bar.querySelectorAll('[data-micro-step]').forEach(btn => {
        btn.addEventListener('click', () => {
            applyGuidedLesson(guidedLessonIndex, parseInt(btn.dataset.microStep, 10));
        });
    });
    bar.querySelectorAll('[data-lesson-jump]').forEach(btn => {
        btn.addEventListener('click', () => {
            applyGuidedLesson(parseInt(btn.dataset.lessonJump, 10), 0);
        });
    });
    syncMobilePlayDock();
}

function setupGuidedModeControls() {
    loadGuidedProgress();

    document.getElementById('welcome-start-guided-btn')?.addEventListener('click', () => {
        const nextIncomplete = GUIDED_CURRICULUM.findIndex(l => !guidedCompletedLessons[l.id]);
        startGuidedPractice(nextIncomplete === -1 ? 0 : nextIncomplete);
    });

    document.getElementById('welcome-start-free-btn')?.addEventListener('click', () => {
        exitGuidedPractice();
        closeWelcomeModeModal();
    });

    document.getElementById('guided-mode-header-btn')?.addEventListener('click', openWelcomeModeModal);

    // Wire Mobile Floating Bottom Dock (Play/Stop, Guía, Ant., Siguiente)
    document.getElementById('mobile-dock-play')?.addEventListener('click', () => {
        if (guidedActive) {
            triggerUnifiedGuidedPlay();
        } else if (document.getElementById('tab-bebop')?.classList.contains('active')) {
            document.getElementById('bebop-sticky-play-btn')?.click();
        } else if (typeof triggerUnifiedFreePlay === 'function' && !document.getElementById('tab-repertoire')?.classList.contains('active')) {
            triggerUnifiedFreePlay();
        } else if (typeof toggleBackingTrack === 'function') {
            toggleBackingTrack();
        }
    });
    document.getElementById('mobile-dock-guide')?.addEventListener('click', () => {
        if (typeof toggleBackingLayer === 'function') toggleBackingLayer('melody');
        syncMobilePlayDock();
        if (guidedActive) {
            const l = GUIDED_CURRICULUM[guidedLessonIndex];
            const t = REPERTOIRE_TUNES.find(x => x.id === l.tuneId) || REPERTOIRE_TUNES[0];
            renderGuidedSessionBar(l, t, guidedCustomBpm || t.tempo || 120);
        }
    });
    document.getElementById('mobile-dock-prev')?.addEventListener('click', () => {
        if (!guidedActive) return;
        if (guidedMicroStep === 3 && guidedBluesSubIdx > 0) {
            guidedBluesSubIdx--;
            applyGuidedLesson(guidedLessonIndex, 3);
        } else if (guidedMicroStep === 4 && guidedBebopSubIdx > 0) {
            guidedBebopSubIdx--;
            applyGuidedLesson(guidedLessonIndex, 4);
        } else if (guidedMicroStep > 0) {
            applyGuidedLesson(guidedLessonIndex, guidedMicroStep - 1);
        } else if (guidedLessonIndex > 0) {
            applyGuidedLesson(guidedLessonIndex - 1, 6);
        }
    });
    document.getElementById('mobile-dock-next')?.addEventListener('click', () => {
        if (guidedActive) advanceGuidedMicroStep();
    });
    document.getElementById('mobile-dock-exit-fs')?.addEventListener('click', () => {
        setMobileScoreFullscreen(false);
    });
    if (typeof window !== 'undefined') {
        window.addEventListener('resize', () => {
            if (window.innerWidth >= 768 && mobileScoreFullscreen) setMobileScoreFullscreen(false);
            syncMobilePlayDock();
        });
    }
}
