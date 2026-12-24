// --- BLUES RESOLUTIONS MODULE (11 OFFICIAL RESOLUTIONS: 7 MAJOR + 4 MINOR · BEATS 1, 2, 3 & 4) ---
// Applies all 11 authentic Blues Resolutions with their exact names & formulas to ANY chord type,
// landing on the target note in Beat 1, 2, 3 or 4 (automatic 4/4 & anacrusis notation),
// with unified Piano / Guitar / Requinto visualizers, live staff illumination, Guided Plan (11/11) & Repertoire integration!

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
    const isGuidedTensionsLocked = typeof guidedActive !== 'undefined' && guidedActive && typeof getLessonTensionConfig === 'function' && !getLessonTensionConfig().allowTensions;
    if (isGuidedTensionsLocked) includeTensions = false;

    const targets = getTargetEntries(harmony.root, harmony.chordKey, harmony.scaleKey, [], includeTensions);
    if (!targets.length) return;
    if (bluesTargetIndex >= targets.length) bluesTargetIndex = 0;

    const inst = INSTRUMENT_TRANSPOSITIONS[currentInstrument] || INSTRUMENT_TRANSPOSITIONS.C;
    const transposedRoot = transposeChordRoot(harmony.root, inst.semitones);
    const scaleFormula = SCALE_FORMULAS[harmony.scaleKey] || SCALE_FORMULAS.mixolydian;
    const writtenScale = buildScale(transposedRoot, scaleFormula.intervals, 4);
    const chordSym = CHORD_FORMULAS[harmony.chordKey]?.symbol || '7';
    const chordLabel = formatChordName(transposedRoot, chordSym, noteNamingMode);
    const scaleConcertNotes = buildScale(harmony.root, scaleFormula.intervals, 4);

    container.innerHTML = `
        <!-- Selector superior de Familia y Resolución Blues (mismo estilo que Aproximaciones; se oculta en Fullscreen Móvil y Modo Guiado) -->
        <section class="theme-panel rounded-xl p-3.5 sm:p-5 space-y-3 free-only-selector">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h2 class="text-base sm:text-xl font-bold theme-heading">🎷 Resoluciones Blues</h2>
                    <p class="text-xs sm:text-sm theme-muted">Aplica las 11 resoluciones blues sobre <strong>${chordLabel}</strong> llegando al <strong>Tiempo 1, 2, 3 o 4</strong>.</p>
                </div>
                <div class="flex flex-wrap items-center gap-1.5">
                    ${BLUES_RESOLUTION_GROUPS.map(g => `
                        <button type="button" class="pill-toggle-btn text-xs ${g === selectedBluesGroup ? 'active' : ''}" data-blues-group="${g}">${g}</button>
                    `).join('')}
                </div>
            </div>

            <div class="combination-strip">
                ${groupItems.map(item => `
                    <div>
                        <button type="button" class="pill-toggle-btn text-xs sm:text-sm ${item.id === activeDef.id ? 'active' : ''}" data-blues-res="${item.id}">
                            ${item.name} · <span class="font-mono opacity-90">${item.formula}</span>
                        </button>
                    </div>
                `).join('')}
            </div>
        </section>

        <!-- Tarjeta Principal idéntica en apariencia y estilo a Aproximaciones / Escalas / Tonos -->
        <div id="blues-active-card" class="card theme-panel rounded-xl p-3.5 sm:p-5 flex flex-col gap-3.5 w-full" data-chord-type="${harmony.chordKey}">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <p class="text-base sm:text-xl font-bold theme-heading leading-snug">${activeDef.name}</p>
                    <p class="text-xs sm:text-sm theme-muted mt-0.5">
                        <span class="font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/15 theme-heading mr-1.5">Fórmula: ${activeDef.formula}</span>
                        ${activeDef.desc}
                    </p>
                </div>
                <div class="flex flex-wrap items-center gap-1.5">
                    <button type="button" id="play-blues-res-btn" class="btn btn-primary btn-compact secondary-play-btn">▶️ Escuchar</button>
                    ${isGuidedTensionsLocked ? '' : `
                        <button id="blues-toggle-tensions-btn" type="button" class="pill-toggle-btn ${includeTensions ? 'active' : ''}">
                            + Tensiones (9, 11, 13)
                        </button>
                    `}
                    <button id="blues-toggle-notation-btn" type="button" class="btn btn-secondary btn-compact ${showNotation ? 'active-toggle' : ''}">
                        🎼 ${showNotation ? 'Ocultar' : 'Partitura'}
                    </button>
                </div>
            </div>

            <!-- Botones de Nota Objetivo (idénticos a Aproximaciones) -->
            <div class="target-buttons-container flex flex-wrap gap-1.5 sm:gap-2 justify-center"></div>

            <!-- Panel de Partitura (idéntico a Aproximaciones) -->
            <div id="notation-panel" class="notation-panel ${showNotation ? '' : 'hidden'}">
                <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2.5">
                    <div class="flex flex-wrap items-center gap-1.5">
                        <span class="text-xs font-semibold theme-muted mr-1">Tiempo (4/4):</span>
                        <div class="flex gap-1" id="blues-beat-selector-group">
                            ${[1, 2, 3, 4].map(b => `
                                <button type="button" class="beat-btn ${selectedTargetBeat === b ? 'active' : ''}" data-blues-beat="${b}">
                                    ${b}${isOffBeatTarget ? '&' : ''}
                                </button>
                            `).join('')}
                        </div>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">
                        <button id="blues-offbeat-btn" type="button" class="pill-toggle-btn ${isOffBeatTarget ? 'active' : ''}" title="Resolver a contratiempo con ligadura">
                            ${isOffBeatTarget ? '⚡ Contratiempo (&)' : '🎯 A tiempo'}
                        </button>
                        <button id="blues-rot34-btn" type="button" class="pill-toggle-btn ${autoRotate3Over4 ? 'active' : ''}" title="Rotar tiempos 1 → 4 → 3 → 2 (Ejercicio 3/4 sobre 4/4)">
                            🔄 3/4
                        </button>
                        <span class="text-[11px] font-bold px-2 py-0.5 rounded-full border theme-border theme-muted">${inst.short}</span>
                    </div>
                </div>

                <div class="notation-svg-wrapper"></div>

                <div class="flex flex-wrap items-center justify-between gap-2 mt-2 text-[11px] sm:text-xs theme-muted">
                    <span id="notation-rhythm-hint"></span>
                    <div class="flex items-center gap-3">
                        <span class="flex items-center gap-1"><span class="inline-block w-2.5 h-2.5 rounded-full notation-legend-approach"></span> Resolución Blues</span>
                        <span class="flex items-center gap-1"><span class="inline-block w-2.5 h-2.5 rounded-full notation-legend-target"></span> Objetivo (<span id="blues-legend-beat-num">${selectedTargetBeat}${isOffBeatTarget ? '&' : ''}</span>)</span>
                    </div>
                </div>
            </div>

            <div class="note-display"><span class="theme-subtle text-sm sm:text-base">Toca una nota objetivo (T1, T3, T5, T7)...</span></div>

            <!-- Visualizador Unificado idéntico a todas las demás pestañas (Piano + Guitarra + Requinto + Ambos) -->
            <div class="piano-container"></div>
        </div>
    `;

    const cardEl = container.querySelector('#blues-active-card');
    if (typeof createPiano === 'function') {
        createPiano(cardEl.querySelector('.piano-container'));
    }

    const getActiveBluesData = () => {
        const activeTarget = targets[bluesTargetIndex] || targets[0];
        const concertSeq = buildBluesResolutionSequence(activeDef.id, activeTarget.note, harmony.root, harmony.scaleKey);
        const writtenAll = transposeSequenceForInstrument([...concertSeq, activeTarget.note], currentInstrument, writtenScale, transposedRoot);
        return {
            activeTarget,
            concertSeq,
            writtenApproach: writtenAll.slice(0, -1),
            writtenTarget: writtenAll[writtenAll.length - 1]
        };
    };

    const refreshBluesNotationAndVisuals = () => {
        const { activeTarget, concertSeq, writtenApproach, writtenTarget } = getActiveBluesData();
        const svgWrapper = cardEl.querySelector('.notation-svg-wrapper');

        if (svgWrapper && showNotation && typeof renderNotationSVG === 'function') {
            renderNotationSVG(svgWrapper, {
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

            if (typeof buildRhythmicMeasures === 'function') {
                const layout = buildRhythmicMeasures(writtenApproach, writtenTarget, selectedTargetBeat, isOffBeatTarget);
                const hintEl = cardEl.querySelector('#notation-rhythm-hint');
                if (hintEl) {
                    const beatTxt = `${selectedTargetBeat}${isOffBeatTarget ? '& (contratiempo)' : ''}`;
                    hintEl.textContent = layout.hasPickup
                        ? `Anacrusa → resuelve en Tiempo ${beatTxt}`
                        : `Compás completo → resuelve en Tiempo ${beatTxt}`;
                }
            }
        }

        const displayEl = cardEl.querySelector('.note-display');
        if (displayEl) {
            displayEl.innerHTML =
                writtenApproach.map((n, idx) =>
                    `<span class="note-approach">${formatNoteName(n, noteNamingMode, false)}<sub class="text-[10px] opacity-75 ml-0.5">${activeDef.formulaArr[idx] || ''}</sub></span>`
                ).join(' ') +
                ` <span class="font-bold">${formatNoteName(writtenTarget, noteNamingMode, false)} (${activeTarget.degreeLabel})</span>`;
        }

        if (typeof mountInstrumentVisualizer === 'function') {
            const formulaDegrees = activeDef.formulaArr.slice(0, -1);
            mountInstrumentVisualizer(cardEl, {
                concertNotes: [...concertSeq, activeTarget.note],
                scaleNotes: scaleConcertNotes,
                degreeLabels: [...formulaDegrees, activeTarget.degreeLabel || 'T'],
                targetNotes: [activeTarget.note]
            });
        }
    };

    cardEl._refreshNotation = refreshBluesNotationAndVisuals;

    const triggerPlayBlues = async () => {
        const { activeTarget, concertSeq } = getActiveBluesData();
        if (!isAudioReady && typeof initializeAudio === 'function') await initializeAudio();
        if (typeof playSequence === 'function') {
            await playSequence(concertSeq, activeTarget.note, cardEl, harmony.root, {
                targetBeat: selectedTargetBeat,
                offBeat: isOffBeatTarget,
                namingMode: noteNamingMode
            });
        }
        if (autoRotate3Over4 && !forceStopPlayAll && typeof advance3Over4Beat === 'function') {
            advance3Over4Beat(cardEl);
        }
    };

    // Populate Target Buttons (exact same style & interaction as Aproximaciones)
    const btnContainer = cardEl.querySelector('.target-buttons-container');
    targets.forEach((entry, idx) => {
        const button = document.createElement('button');
        const displayNote = formatNoteName(entry.note, noteNamingMode, false);
        button.type = 'button';
        button.textContent = `${entry.degreeLabel} (${displayNote})`;
        button.className = `target-button text-xs font-semibold py-1.5 px-3 rounded-full transition-all ${idx === bluesTargetIndex ? 'active-target' : ''}`;
        button.onclick = async () => {
            bluesTargetIndex = idx;
            btnContainer.querySelectorAll('.target-button').forEach((b, i) => {
                b.classList.toggle('active-target', i === bluesTargetIndex);
            });
            refreshBluesNotationAndVisuals();
            await triggerPlayBlues();
        };
        btnContainer.appendChild(button);
    });

    refreshBluesNotationAndVisuals();

    cardEl.querySelector('#play-blues-res-btn')?.addEventListener('click', triggerPlayBlues);

    cardEl.querySelector('#blues-toggle-tensions-btn')?.addEventListener('click', () => {
        includeTensions = !includeTensions;
        renderBluesResolutionsView();
    });

    cardEl.querySelector('#blues-toggle-notation-btn')?.addEventListener('click', () => {
        showNotation = !showNotation;
        const panel = cardEl.querySelector('#notation-panel');
        const toggleBtn = cardEl.querySelector('#blues-toggle-notation-btn');
        panel?.classList.toggle('hidden', !showNotation);
        toggleBtn?.classList.toggle('active-toggle', showNotation);
        if (toggleBtn) toggleBtn.textContent = showNotation ? '🎼 Ocultar' : '🎼 Partitura';
        if (showNotation) refreshBluesNotationAndVisuals();
    });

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
            document.getElementById('play-blues-res-btn')?.click();
        });
    });

    cardEl.querySelectorAll('[data-blues-beat]').forEach(btn => {
        btn.addEventListener('click', () => {
            const newBeat = parseInt(btn.dataset.bluesBeat, 10) || 1;
            if (typeof backingRunning !== 'undefined' && backingRunning) {
                pendingTargetBeat = newBeat;
                cardEl.querySelectorAll('[data-blues-beat]').forEach(b => {
                    b.style.outline = parseInt(b.dataset.bluesBeat, 10) === newBeat ? '2px dashed var(--accent-gold)' : '';
                });
            } else {
                selectedTargetBeat = newBeat;
                cardEl.querySelectorAll('[data-blues-beat]').forEach(b => {
                    b.style.outline = '';
                    b.classList.toggle('active', parseInt(b.dataset.bluesBeat, 10) === selectedTargetBeat);
                });
                const legendBeat = cardEl.querySelector('#blues-legend-beat-num');
                if (legendBeat) legendBeat.textContent = `${selectedTargetBeat}${isOffBeatTarget ? '&' : ''}`;
                refreshBluesNotationAndVisuals();
            }
        });
    });

    cardEl.querySelector('#blues-offbeat-btn')?.addEventListener('click', () => {
        isOffBeatTarget = !isOffBeatTarget;
        const offBtn = cardEl.querySelector('#blues-offbeat-btn');
        if (offBtn) {
            offBtn.classList.toggle('active', isOffBeatTarget);
            offBtn.textContent = isOffBeatTarget ? '⚡ Contratiempo (&)' : '🎯 A tiempo';
        }
        cardEl.querySelectorAll('[data-blues-beat]').forEach(b => {
            b.textContent = `${b.dataset.bluesBeat}${isOffBeatTarget ? '&' : ''}`;
        });
        const legendBeat = cardEl.querySelector('#blues-legend-beat-num');
        if (legendBeat) legendBeat.textContent = `${selectedTargetBeat}${isOffBeatTarget ? '&' : ''}`;
        refreshBluesNotationAndVisuals();
    });

    cardEl.querySelector('#blues-rot34-btn')?.addEventListener('click', () => {
        autoRotate3Over4 = !autoRotate3Over4;
        cardEl.querySelector('#blues-rot34-btn')?.classList.toggle('active', autoRotate3Over4);
    });
}
