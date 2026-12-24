// --- BLUES RESOLUTIONS MODULE (11 OFFICIAL RESOLUTIONS: 7 MAJOR + 4 MINOR · BEATS 1, 2, 3 & 4) ---
// Applies all 11 authentic Blues Resolutions with their exact names & formulas to ANY chord type,
// landing on the target note in Beat 1, 2, 3 or 4 (automatic 4/4 & anacrusis notation),
// with unified Piano / Guitar / Requinto visualizers, Guided Plan (11/11) & Repertoire integration!

const BLUES_RESOLUTION_GROUPS = [
    'Resoluciones Mayores (7)',
    'Resoluciones Menores (4)'
];

const BLUES_INTERVAL_SEMITONES = {
    '1': 0, 'b2': 1, '2': 2, '#2': 3, 'b3': 3, '3': 4, '4': 5,
    '#4': 6, 'b5': 6, '5': 7, '#5': 8, 'b6': 8, '6': 9,
    'b7': 10, '7': 11
};

const BLUES_RESOLUTIONS = [
    // --- 7 RESOLUCIONES MAYORES ---
    {
        id: 'major-0', type: 'major', group: 'Resoluciones Mayores (7)',
        name: 'Resolución de #2', shortLabel: 'Res. de #2',
        formulaArr: ['#2', '3', '1'], formula: '#2 – 3 – 1',
        defaultTargetIdx: 0, // T1
        desc: 'Blue note #2 ascendiendo por semitono hacia la 3.ª mayor para resolver en la tónica (1).'
    },
    {
        id: 'major-1', type: 'major', group: 'Resoluciones Mayores (7)',
        name: 'Resolución de b3', shortLabel: 'Res. de b3',
        formulaArr: ['b3', '2', '1'], formula: '♭3 – 2 – 1',
        defaultTargetIdx: 0, // T1
        desc: 'Caída blues desde la ♭3 pasando por la 2.ª mayor hasta reposar en la tónica (1).'
    },
    {
        id: 'major-2', type: 'major', group: 'Resoluciones Mayores (7)',
        name: 'Resolución de 4', shortLabel: 'Res. de 4ta',
        formulaArr: ['4', '#2', '3', '1'], formula: '4 – #2 – 3 – 1',
        defaultTargetIdx: 0, // T1
        desc: 'Rodeo blues clásico desde la 4.ª sobre la 3.ª (#2–3) resolviendo en la tónica (1).'
    },
    {
        id: 'major-3', type: 'major', group: 'Resoluciones Mayores (7)',
        name: 'Resolución de #4', shortLabel: 'Res. de #4',
        formulaArr: ['3', '4', '#4', '5', '#2', '3', '1'], formula: '3 – 4 – #4 – 5 – #2 – 3 – 1',
        defaultTargetIdx: 0, // T1
        desc: 'Línea blues ascendente cromática por la #4 hasta la 5.ª y cierre clásico #2–3–1.'
    },
    {
        id: 'major-4', type: 'major', group: 'Resoluciones Mayores (7)',
        name: 'Resolución de b5', shortLabel: 'Res. de b5',
        formulaArr: ['b5', '4', '#2', '3', '1'], formula: '♭5 – 4 – #2 – 3 – 1',
        defaultTargetIdx: 0, // T1
        desc: 'Descenso desde la blue note ♭5 hacia la 4.ª enlazado con la resolución #2–3–1.'
    },
    {
        id: 'major-5', type: 'major', group: 'Resoluciones Mayores (7)',
        name: 'Resolución de b7 versión 1', shortLabel: 'Res. de b7 (v1)',
        formulaArr: ['b7', '5'], formula: '♭7 – 5',
        defaultTargetIdx: 2, // T5
        desc: 'Resolución directa blues desde la ♭7 hacia la 5.ª del acorde.'
    },
    {
        id: 'major-6', type: 'major', group: 'Resoluciones Mayores (7)',
        name: 'Resolución de b7 versión 2', shortLabel: 'Res. de b7 (v2)',
        formulaArr: ['b7', '6', '5'], formula: '♭7 – 6 – 5',
        defaultTargetIdx: 2, // T5
        desc: 'Descenso blues desde la ♭7 pasando por la 6.ª mayor hacia la 5.ª del acorde.'
    },

    // --- 4 RESOLUCIONES MENORES ---
    {
        id: 'minor-0', type: 'minor', group: 'Resoluciones Menores (4)',
        name: 'Resolución de 2 (Menor)', shortLabel: 'Res. de 2da',
        formulaArr: ['2', 'b3', '1'], formula: '2 – ♭3 – 1',
        defaultTargetIdx: 0, // T1
        desc: 'Aproximación menor desde la 2.ª hacia la ♭3 cerrando en la tónica (1).'
    },
    {
        id: 'minor-1', type: 'minor', group: 'Resoluciones Menores (4)',
        name: 'Resolución de b5 (Menor)', shortLabel: 'Res. de b5 (m)',
        formulaArr: ['b5', '5', 'b3'], formula: '♭5 – 5 – ♭3',
        defaultTargetIdx: 1, // T3 / Tb3
        desc: 'Blue note ♭5 subiendo por semitono a la 5.ª y resolviendo a la 3.ª (♭3).'
    },
    {
        id: 'minor-2', type: 'minor', group: 'Resoluciones Menores (4)',
        name: 'Resolución de b7 (Menor)', shortLabel: 'Res. de b7 (m)',
        formulaArr: ['b7', '6', '5', 'b3'], formula: '♭7 – 6 – 5 – ♭3',
        defaultTargetIdx: 1, // T3 / Tb3
        desc: 'Descenso dórico/blues desde la ♭7 (♭7–6–5) aterrizando en la 3.ª (♭3).'
    },
    {
        id: 'minor-3', type: 'minor', group: 'Resoluciones Menores (4)',
        name: 'Resolución de 6 (Menor)', shortLabel: 'Res. de 6ta',
        formulaArr: ['6', 'b7', 'b3'], formula: '6 – ♭7 – ♭3',
        defaultTargetIdx: 1, // T3 / Tb3
        desc: 'Giro menor blues desde la 6.ª mayor hacia la ♭7 resolviendo a la 3.ª (♭3).'
    }
];

let selectedBluesGroup = BLUES_RESOLUTION_GROUPS[0];
let selectedBluesResId = BLUES_RESOLUTIONS[0].id;
let bluesTargetIndex = 0;

/**
 * Builds the exact concert-pitch approach sequence for a given Blues Resolution ID
 * resolving onto `targetNote` over ANY `chordRoot` / `scaleKey`, preserving exact #/b spelling!
 */
function buildBluesResolutionSequence(resId, targetNote, chordRoot, scaleKey) {
    const def = BLUES_RESOLUTIONS.find(r => r.id === resId) || BLUES_RESOLUTIONS[0];
    const targetMidi = getMidiFromNoteName(targetNote);
    const scaleFormula = SCALE_FORMULAS[scaleKey] || SCALE_FORMULAS.mixolydian;
    const diatonicScale = buildScale(chordRoot, scaleFormula.intervals, 4);

    const arr = def.formulaArr || ['#2', '3', '1'];
    const lastSemi = BLUES_INTERVAL_SEMITONES[arr[arr.length - 1]] || 0;
    const approachTokens = arr.slice(0, -1);

    return approachTokens.map(tok => {
        const semi = BLUES_INTERVAL_SEMITONES[tok] || 0;
        const delta = semi - lastSemi;
        const midi = targetMidi + delta;
        const dir = tok.includes('#') ? '#' : (tok.includes('b') ? 'b' : getAccidentalPreferenceForRoot(chordRoot, scaleKey));
        return getNoteWithOctave(midi, tok.includes('#') || tok.includes('b') ? [] : diatonicScale, dir);
    });
}

function getBluesResolutionById(resId) {
    return BLUES_RESOLUTIONS.find(r => r.id === resId) || BLUES_RESOLUTIONS[0];
}

function renderBluesResolutionsView() {
    const container = document.getElementById('blues-resolutions-view');
    if (!container) return;

    const harmony = typeof getActiveHarmonyContext === 'function'
        ? getActiveHarmonyContext()
        : { root: 'C', chordKey: '7', scaleKey: 'mixolydian' };

    const activeDef = getBluesResolutionById(selectedBluesResId);
    if (activeDef && activeDef.group !== selectedBluesGroup) {
        selectedBluesGroup = activeDef.group;
    }

    const groupItems = BLUES_RESOLUTIONS.filter(r => r.group === selectedBluesGroup);
    const targets = getTargetEntries(harmony.root, harmony.chordKey, harmony.scaleKey, [], includeTensions);
    if (bluesTargetIndex >= targets.length) bluesTargetIndex = 0;
    const activeTarget = targets[bluesTargetIndex] || targets[0];

    const inst = INSTRUMENT_TRANSPOSITIONS[currentInstrument] || INSTRUMENT_TRANSPOSITIONS.C;
    const transposedRoot = transposeChordRoot(harmony.root, inst.semitones);
    const scaleFormula = SCALE_FORMULAS[harmony.scaleKey] || SCALE_FORMULAS.mixolydian;
    const writtenScale = buildScale(transposedRoot, scaleFormula.intervals, 4);
    const chordSym = CHORD_FORMULAS[harmony.chordKey]?.symbol || '7';
    const chordLabel = formatChordName(transposedRoot, chordSym, noteNamingMode);

    const concertSeq = buildBluesResolutionSequence(activeDef.id, activeTarget.note, harmony.root, harmony.scaleKey);
    const writtenAll = transposeSequenceForInstrument([...concertSeq, activeTarget.note], currentInstrument, writtenScale, transposedRoot);
    const writtenApproach = writtenAll.slice(0, -1);
    const writtenTarget = writtenAll[writtenAll.length - 1];
    const scaleConcertNotes = buildScale(harmony.root, scaleFormula.intervals, 4);

    container.innerHTML = `
        <section class="theme-panel rounded-xl p-3 sm:p-4 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h2 class="text-base sm:text-lg font-extrabold theme-heading">🎷 Resoluciones Blues (7 Mayores · 4 Menores)</h2>
                    <p class="text-xs theme-muted">Aplica cualquier resolución blues sobre <strong>${chordLabel}</strong> llegando a la nota objetivo en el <strong>Tiempo 1, 2, 3 o 4</strong>.</p>
                </div>
                <div class="flex flex-wrap items-center gap-1.5">
                    ${BLUES_RESOLUTION_GROUPS.map(g => `
                        <button type="button" class="pill-toggle-btn text-xs ${g === selectedBluesGroup ? 'active' : ''}" data-blues-group="${g}">${g}</button>
                    `).join('')}
                </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                ${groupItems.map(item => `
                    <button type="button" class="text-left p-2.5 rounded-xl border transition-all ${item.id === activeDef.id ? 'border-amber-500 bg-amber-500/15 shadow-sm' : 'theme-border hover:border-amber-500/50'}" data-blues-res="${item.id}">
                        <div class="text-xs font-extrabold theme-heading leading-snug">${item.name}</div>
                        <div class="text-[11px] font-mono font-bold text-amber-600 dark:text-amber-400 mt-0.5">Fórmula: ${item.formula}</div>
                    </button>
                `).join('')}
            </div>
        </section>

        <section id="blues-active-card" class="approach-card theme-panel rounded-xl p-3 sm:p-5 space-y-3" data-chord-type="${harmony.chordKey}">
            <div class="flex flex-wrap items-start justify-between gap-2 border-b theme-border pb-2.5">
                <div>
                    <h3 class="text-base sm:text-lg font-extrabold theme-heading">${activeDef.name}</h3>
                    <p class="text-xs theme-muted mt-0.5">
                        <span class="font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/15 theme-heading mr-1.5">Fórmula: ${activeDef.formula}</span>
                        ${activeDef.desc}
                    </p>
                </div>
                <div class="flex flex-wrap items-center gap-1.5">
                    <button type="button" id="play-blues-res-btn" class="btn btn-primary btn-compact">▶️ Escuchar Resolución</button>
                </div>
            </div>

            <!-- Selector de Nota Objetivo (T1, T3, T5, T7 + Tensiones) -->
            <div class="flex flex-wrap items-center justify-center gap-1.5">
                ${targets.map((t, idx) => {
                    const dispNote = formatNoteName(transposeSequenceForInstrument([t.note], currentInstrument, writtenScale, transposedRoot)[0], noteNamingMode, false);
                    return `
                        <button type="button" class="target-button ${idx === bluesTargetIndex ? 'active-target' : ''}" data-blues-target="${idx}">
                            ${t.degreeLabel} (${dispNote})
                        </button>
                    `;
                }).join('')}
            </div>

            <!-- Controles de Tiempo Objetivo (1, 2, 3, 4), Contratiempo (&) y Rotación 3/4 -->
            <div class="notation-panel space-y-2">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex flex-wrap items-center gap-1.5">
                        <span class="text-xs font-bold theme-muted">Tiempo (${currentTimeSignature}):</span>
                        ${[1, 2, 3, 4].map(b => `
                            <button type="button" class="beat-btn ${selectedTargetBeat === b ? 'active' : ''}" data-blues-beat="${b}">${b}</button>
                        `).join('')}
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">
                        <button type="button" id="blues-offbeat-btn" class="pill-toggle-btn text-xs ${isOffBeatTarget ? 'active' : ''}">
                            ${isOffBeatTarget ? '🎯 Contratiempo (&)' : '🎯 A tiempo'}
                        </button>
                        <button type="button" id="blues-rot34-btn" class="pill-toggle-btn text-xs ${autoRotate3Over4 ? 'active' : ''}">
                            🔄 3/4
                        </button>
                        <span class="text-xs font-bold px-2 py-0.5 rounded-full border theme-border theme-muted">${inst.short}</span>
                    </div>
                </div>
                <div id="blues-notation-wrapper" class="notation-svg-wrapper"></div>
            </div>

            <div class="note-display text-center py-2 px-3 rounded-lg border theme-border text-sm font-bold theme-heading">
                ${writtenApproach.map((n, i) => `<span class="text-sky-600 dark:text-sky-400 mr-1.5">${formatNoteName(n, noteNamingMode, false)}<sub class="text-[10px] opacity-75 ml-0.5">${activeDef.formulaArr[i] || ''}</sub></span>`).join('')}
                <span class="text-amber-600 dark:text-amber-400">→ ${formatNoteName(writtenTarget, noteNamingMode, false)} (${activeTarget.degreeLabel})</span>
            </div>

            <!-- Visualizador Unificado: Piano Interactivo + Mástil de Guitarra / Requinto -->
            <div class="piano-container"></div>
        </section>
    `;

    const notationWrapper = container.querySelector('#blues-notation-wrapper');
    if (notationWrapper && typeof renderNotationSVG === 'function') {
        renderNotationSVG(notationWrapper, {
            approachNotes: writtenApproach,
            targetNote: writtenTarget,
            targetBeat: selectedTargetBeat,
            offBeat: isOffBeatTarget,
            chordLabel,
            targetDegreeLabel: activeTarget.degreeLabel,
            clef: inst.clef,
            namingMode: noteNamingMode,
            showNoteLabels: true
        });
    }

    const cardEl = container.querySelector('#blues-active-card');
    if (cardEl && typeof renderUnifiedVisualizer === 'function') {
        renderUnifiedVisualizer(cardEl, {
            rootNote: harmony.root,
            chordType: harmony.chordKey,
            scaleKey: harmony.scaleKey,
            scaleNotes: scaleConcertNotes,
            highlightNotes: [...concertSeq, activeTarget.note],
            targetNote: activeTarget.note
        });
    }

    const triggerPlayBlues = async () => {
        if (!isAudioReady && typeof initializeAudio === 'function') await initializeAudio();
        if (typeof playSequence === 'function') {
            await playSequence(concertSeq, activeTarget.note, cardEl, harmony.root, {
                targetBeat: selectedTargetBeat,
                offBeat: isOffBeatTarget,
                syncToMetronome: typeof backingRunning !== 'undefined' && backingRunning
            });
        }
    };

    container.querySelector('#play-blues-res-btn')?.addEventListener('click', triggerPlayBlues);

    container.querySelectorAll('[data-blues-group]').forEach(btn => {
        btn.addEventListener('click', () => {
            selectedBluesGroup = btn.dataset.bluesGroup;
            const firstInGroup = BLUES_RESOLUTIONS.find(r => r.group === selectedBluesGroup);
            if (firstInGroup) {
                selectedBluesResId = firstInGroup.id;
                bluesTargetIndex = firstInGroup.defaultTargetIdx || 0;
            }
            renderBluesResolutionsView();
        });
    });

    container.querySelectorAll('[data-blues-res]').forEach(btn => {
        btn.addEventListener('click', () => {
            selectedBluesResId = btn.dataset.bluesRes;
            const def = getBluesResolutionById(selectedBluesResId);
            if (def && def.defaultTargetIdx !== undefined) bluesTargetIndex = def.defaultTargetIdx;
            renderBluesResolutionsView();
            triggerPlayBlues();
        });
    });

    container.querySelectorAll('[data-blues-target]').forEach(btn => {
        btn.addEventListener('click', () => {
            bluesTargetIndex = parseInt(btn.dataset.bluesTarget, 10) || 0;
            renderBluesResolutionsView();
            triggerPlayBlues();
        });
    });

    container.querySelectorAll('[data-blues-beat]').forEach(btn => {
        btn.addEventListener('click', () => {
            const newBeat = parseInt(btn.dataset.bluesBeat, 10) || 1;
            if (typeof backingRunning !== 'undefined' && backingRunning) {
                pendingTargetBeat = newBeat;
            } else {
                selectedTargetBeat = newBeat;
            }
            renderBluesResolutionsView();
        });
    });

    container.querySelector('#blues-offbeat-btn')?.addEventListener('click', () => {
        isOffBeatTarget = !isOffBeatTarget;
        renderBluesResolutionsView();
    });

    container.querySelector('#blues-rot34-btn')?.addEventListener('click', () => {
        autoRotate3Over4 = !autoRotate3Over4;
        renderBluesResolutionsView();
    });
}
