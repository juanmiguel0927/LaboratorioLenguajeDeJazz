// --- LANGUAGE TOOLS: CHORD SCALES & CHORD TONES (42 COMBINATIONS + RHYTHMS A-H) ---

let selectedChordScaleExerciseId = '1-7';
let resolve11Target = '3'; // '3' | '5' for 5->11 resolution on Major/Dominant chords
let resolveB9Target = '1'; // '1' | '3' for b9 resolution on Phrygian minor chords
let chordToneViewMode = 'rhythm'; // 'rhythm' | 'arpeggio'
let selectedComboDegA = 3;
let selectedComboDegB = 7;
let selectedChordToneRhythm = 'half';
let lastComboEndMidi = null; // Tracks ending MIDI note of previous chord so next chord links to closest pitch!
let compareScaleAKey = null;
let compareScaleBKey = null;
let compareActiveSide = 'A'; // 'A' | 'B'

function applyVoiceLedComboForChord(chordRoot, chordType, scaleKey) {
    if (lastComboEndMidi === null || typeof chooseVoiceLedComboOrder !== 'function') return;
    const vl = chooseVoiceLedComboOrder(selectedComboDegA, selectedComboDegB, chordRoot, chordType, scaleKey, lastComboEndMidi);
    selectedComboDegA = vl.degA;
    selectedComboDegB = vl.degB;
}

function getHarmonicRoleForLabel(label) {
    const clean = String(label || '').replace(/^T/, '').trim();
    if (/^(♭?3|♭?7|♭♭7)$/.test(clean)) return 'guide';
    if (/^(♭2|♯2|♭9|♯9|♯4|♭4|♯11|♭11|♭5|♯5|♭6|♭13|♯13)$/.test(clean)) return 'altered';
    return 'chord';
}

function paintPianoHarmonicRoles(pianoContainer, concertNotes, labels) {
    if (!pianoContainer || !Array.isArray(concertNotes)) return;
    pianoContainer.querySelectorAll('.piano-key').forEach(k => {
        k.classList.remove('key-in-phrase', 'key-role-guide', 'key-role-altered');
    });
    concertNotes.forEach((n, idx) => {
        if (!n) return;
        const key = pianoContainer.querySelector(`[data-note="${n}"]`) ||
                    pianoContainer.querySelector(`[data-note-flat="${n}"]`);
        if (!key) return;
        key.classList.add('key-in-phrase');
        const role = getHarmonicRoleForLabel(labels && labels[idx]);
        if (role !== 'chord') {
            key.classList.add(role === 'guide' ? 'key-role-guide' : 'key-role-altered');
        }
    });
}

function getCompatibleScaleKeysForChord(chordKey) {
    const formula = CHORD_FORMULAS[chordKey];
    if (!formula) return Object.keys(SCALE_FORMULAS);
    const matches = Object.keys(SCALE_FORMULAS).filter(k => {
        const sc = SCALE_FORMULAS[k];
        return Array.isArray(sc.chords) ? sc.chords.includes(chordKey) : true;
    });
    return matches.length >= 2 ? matches : Object.keys(SCALE_FORMULAS);
}

function renderScaleCompareBarHtml(harmony) {
    const compat = getCompatibleScaleKeysForChord(harmony.chordKey);
    if (!compareScaleAKey || !compat.includes(compareScaleAKey)) {
        compareScaleAKey = harmony.scaleKey;
    }
    if (!compareScaleBKey || compareScaleBKey === compareScaleAKey || !compat.includes(compareScaleBKey)) {
        compareScaleBKey = compat.find(k => k !== compareScaleAKey) || compat[0];
    }
    const nameA = SCALE_FORMULAS[compareScaleAKey]?.name || compareScaleAKey;
    return `
        <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t theme-border text-xs free-only-selector">
            <div class="flex flex-wrap items-center gap-1.5">
                <span class="font-bold theme-heading">🔄 Comparar A/B:</span>
                <button type="button" class="pill-toggle-btn ${harmony.scaleKey === compareScaleAKey ? 'active' : ''}" data-scale-cmp="A">A · ${nameA}</button>
                <select class="p-1 px-2 text-xs theme-select" data-scale-cmp-select="B" aria-label="Escala B para comparar">
                    ${compat.map(k => `<option value="${k}" ${k === compareScaleBKey ? 'selected' : ''}>B · ${SCALE_FORMULAS[k]?.name || k}</option>`).join('')}
                </select>
                <button type="button" class="btn btn-secondary btn-compact" data-scale-cmp="toggle">⚡ Alternar A↔B</button>
            </div>
            <div class="flex flex-wrap items-center gap-2 text-[11px] theme-muted">
                <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>Tono Guía (3/7)</span>
                <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>Tensión Alterada (♭9/♯9/♭5/♯11/♭13)</span>
            </div>
        </div>
    `;
}

function wireScaleCompareBar(container, harmony, rerenderFn) {
    const applyScale = (scKey) => {
        const sel = document.getElementById('scale-type');
        if (sel && SCALE_FORMULAS[scKey]) sel.value = scKey;
        const activeChordEl = document.querySelector('.progression-chord.active');
        if (activeChordEl) activeChordEl.dataset.scaleType = scKey;
        rerenderFn();
    };
    container.querySelector('[data-scale-cmp="A"]')?.addEventListener('click', () => {
        compareActiveSide = 'A';
        applyScale(compareScaleAKey);
    });
    container.querySelector('[data-scale-cmp-select="B"]')?.addEventListener('change', e => {
        compareScaleBKey = e.target.value;
        compareActiveSide = 'B';
        applyScale(compareScaleBKey);
    });
    container.querySelector('[data-scale-cmp="toggle"]')?.addEventListener('click', () => {
        if (harmony.scaleKey === compareScaleAKey) {
            compareActiveSide = 'B';
            applyScale(compareScaleBKey);
        } else {
            compareActiveSide = 'A';
            applyScale(compareScaleAKey);
        }
    });
}

function getActiveHarmonyContext() {
    const mode = document.getElementById('practice-mode')?.value || 'single-chord';
    if (mode === 'progression') {
        const activeChordEl = document.querySelector('.progression-chord.active');
        if (activeChordEl) {
            const chordKey = activeChordEl.dataset.chordType || 'maj7';
            return {
                root: activeChordEl.dataset.root || 'C',
                scaleKey: activeChordEl.dataset.scaleType || 'ionian',
                chordKey,
                chordSymbol: activeChordEl.dataset.symbol || CHORD_FORMULAS[chordKey].symbol
            };
        }
    }
    const root = document.getElementById('root-note')?.value || 'C';
    const chordKey = document.getElementById('chord-type')?.value || 'maj7';
    const scaleKey = document.getElementById('scale-type')?.value || 'ionian';
    return {
        root,
        scaleKey,
        chordKey,
        chordSymbol: CHORD_FORMULAS[chordKey]?.symbol || 'maj7'
    };
}

let customPatternRunId = 0;

/**
 * Plays an arbitrary array of concert notes with sample-accurate Web Audio scheduling,
 * lighting BOTH the staff SVG, piano keys & guitar/requinto fretboard (even when `muteAudio: true`!).
 * Never gets blocked by a previous bar finishing 5ms late (uses `customPatternRunId`!).
 */
async function playCustomPattern(concertNotes, durations, containerCard, chordRoot, chordType, options = {}) {
    const muteAudio = options.muteAudio === true;
    if (!muteAudio && !isAudioReady && typeof initializeAudio === 'function') await initializeAudio();
    if ((!muteAudio && !isAudioReady) || !concertNotes.length || !containerCard) return;

    const myRunId = ++customPatternRunId;
    isPlaying = true;

    try {
        const bpm = (typeof Tone !== 'undefined' && Tone.Transport) ? (Tone.Transport.bpm.value || 120) : 120;
        const quarterSec = 60 / bpm;
        const durMap = { '2n': quarterSec * 2, '4n': quarterSec, '8n': quarterSec / 2, '16n': quarterSec / 4 };

        const pianoContainer = containerCard.querySelector('.piano-container');
        const noteDisplay = containerCard.querySelector('.note-display');
        const notationContainer = containerCard.querySelector('.notation-svg-wrapper');
        const isBackingOn = typeof backingRunning !== 'undefined' && backingRunning;

        const nowReal = (typeof Tone !== 'undefined' && typeof Tone.immediate === 'function') ? Tone.immediate() : Tone.now();
        const baseAudioTime = (typeof options.barStartTime === 'number' && options.barStartTime >= nowReal - 0.15)
            ? options.barStartTime
            : ((typeof window !== 'undefined' && typeof window._activeBackingBarAudioTime === 'number' && window._activeBackingBarAudioTime >= nowReal - 0.15)
                ? window._activeBackingBarAudioTime
                : Tone.now() + 0.015);
        if (typeof window !== 'undefined') window._activeBackingBarAudioTime = null;

        const isSwing = document.getElementById('rhythm-selector')?.value === 'swing' && (typeof backingStyle === 'undefined' || backingStyle !== 'bossa');
        const swingRatio = (typeof backingSwingRatio === 'number') ? backingSwingRatio : 0.60;

        if (!muteAudio && !isBackingOn && chordRoot && CHORD_FORMULAS[chordType]) {
            const chordTones = CHORD_FORMULAS[chordType].intervals.map(i =>
                getNoteWithOctave(getMidiFromNoteName(chordRoot + '3') + i, [])
            );
            const deepBass = typeof getDeepBassNote === 'function' ? getDeepBassNote(chordRoot) : `${chordRoot}2`;
            if (bassSynth) bassSynth.triggerAttackRelease(deepBass, '1m', baseAudioTime);
            if (typeof triggerCompChord === 'function') triggerCompChord(chordTones, '1m', baseAudioTime, 0.30);
        }

        let cursorSec = 0;
        let eighthSlotCount = 0;
        for (let i = 0; i < concertNotes.length; i++) {
            const item = concertNotes[i];
            const durKey = durations[i] || '8n';
            let stepSec = durMap[durKey] || (quarterSec / 2);
            if (isSwing && durKey === '8n') {
                stepSec = (eighthSlotCount % 2 === 0) ? (quarterSec * swingRatio) : (quarterSec * (1 - swingRatio));
            }
            const noteTime = baseAudioTime + cursorSec;
            cursorSec += stepSec;
            eighthSlotCount += (durKey === '8n' ? 1 : (durKey === '4n' ? 2 : (durKey === '2n' ? 4 : 0.5)));

            if (item && item.type === 'rest') continue;

            const note = typeof item === 'string' ? item : item.note;
            const noteIdx = typeof item === 'string' ? i : item.noteIndex;
            const isHighlightTarget = typeof item === 'string'
                ? (i === concertNotes.length - 1)
                : Boolean(item.isTarget);

            // Play audio ONLY if not muted; visual lighting ALWAYS runs!
            if (!muteAudio) {
                if (typeof triggerLeadNote === 'function') {
                    triggerLeadNote(note, durKey, noteTime, isHighlightTarget ? 0.92 : 0.8);
                } else if (synth) {
                    synth.triggerAttackRelease(note, durKey, noteTime);
                }
            }

            const drawDurMs = Math.max(110, Math.round(stepSec * 900));
            Tone.Draw.schedule(() => {
                if (myRunId !== customPatternRunId) return;
                if (pianoContainer) {
                    const key = pianoContainer.querySelector(`[data-note="${note}"]`) ||
                                pianoContainer.querySelector(`[data-note-flat="${note}"]`);
                    if (key) {
                        const cls = isHighlightTarget ? 'key-highlight-target' : 'key-highlight-approach';
                        key.classList.add(cls);
                        setTimeout(() => key.classList.remove(cls), drawDurMs);
                    }
                }
                if (typeof highlightFretboardNote === 'function') {
                    highlightFretboardNote(containerCard, note, drawDurMs);
                }
                if (notationContainer) {
                    const groups = notationContainer.querySelectorAll(`[data-note-index="${noteIdx}"]`);
                    groups.forEach(g => {
                        const cls = isHighlightTarget ? 'playing-target' : 'playing-approach';
                        g.classList.add(cls, 'playing-note-active');
                        setTimeout(() => g.classList.remove(cls, 'playing-note-active'), drawDurMs);
                    });
                }
                if (noteDisplay) {
                    const chips = noteDisplay.querySelectorAll('span');
                    if (chips[noteIdx]) {
                        chips[noteIdx].classList.add('ring-2', 'ring-amber-500', 'scale-105');
                        setTimeout(() => chips[noteIdx]?.classList.remove('ring-2', 'ring-amber-500', 'scale-105'), drawDurMs);
                    }
                }
            }, noteTime);
        }

        const totalWaitMs = Math.max(80, Math.round(((baseAudioTime - Tone.now()) + cursorSec) * 1000));
        await new Promise(r => setTimeout(r, totalWaitMs));
    } finally {
        if (myRunId === customPatternRunId) {
            isPlaying = false;
        }
    }
}

// =========================================================================
// 1. ESCALAS DE ACORDE (con resoluciones de la 11.ª)
// =========================================================================

function renderChordScalesView() {
    const rootEl = document.getElementById('chord-scales-view');
    if (!rootEl) return;

    const harmony = getActiveHarmonyContext();
    const exercise = CHORD_SCALE_EXERCISES.find(e => e.id === selectedChordScaleExerciseId) || CHORD_SCALE_EXERCISES[0];
    const inst = INSTRUMENT_TRANSPOSITIONS[currentInstrument] || INSTRUMENT_TRANSPOSITIONS.C;

    const exData = buildChordScaleExercise(
        harmony.root,
        harmony.scaleKey,
        exercise,
        harmony.chordKey,
        resolve11Target,
        resolveB9Target
    );

    const transposedRoot = transposeChordRoot(harmony.root, inst.semitones);
    const writtenScale = SCALE_FORMULAS[harmony.scaleKey]
        ? buildScale(transposedRoot, SCALE_FORMULAS[harmony.scaleKey].intervals, 4)
        : null;
    const writtenNotes = transposeSequenceForInstrument(exData.notes, currentInstrument, writtenScale, transposedRoot);
    const chordLabel = formatChordName(transposedRoot, harmony.chordSymbol, noteNamingMode);

    const is11Exercise = ['3-11', '11-3', '5-11', '11-5'].includes(exercise.id);
    const show5to11Toggle = exData.has11Resolution && exercise.id === '5-11';
    const showB9Toggle = exData.has11Resolution && exData.resolutionType === 'b9';
    const timeSig = typeof currentTimeSignature !== 'undefined' ? currentTimeSignature : '4/4';
    const iMap = getChordIntervalMap(harmony.chordKey, harmony.scaleKey);
    const formatExName = (ex) => {
        const s = iMap[ex.startDeg] || String(ex.startDeg);
        const e = iMap[ex.endDeg] || String(ex.endDeg);
        return `${s} → ${e} (${ex.subdivision === '16n' ? 'Semicorcheas' : 'Corcheas'})`;
    };

    const scaleObj = SCALE_FORMULAS[harmony.scaleKey] || SCALE_FORMULAS.ionian;
    const scaleDegreesHtml = (scaleObj.degrees || []).map(d =>
        `<span class="scale-degree-pill">${d}</span>`
    ).join('');

    rootEl.innerHTML = `
        <div class="space-y-4">
            <section class="theme-panel rounded-xl p-3 sm:p-4 space-y-2.5 free-only-selector">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="text-xs sm:text-sm font-bold theme-heading">🎼 Escalas de Acorde · ${scaleObj.id || ''} ${scaleObj.name}</span>
                    <div class="flex flex-wrap items-center gap-1">${scaleDegreesHtml}</div>
                </div>
                <div class="combination-strip" id="chord-scale-exercise-strip">
                    ${CHORD_SCALE_EXERCISES.map(ex => `
                        <button type="button" class="beat-btn whitespace-nowrap ${ex.id === exercise.id ? 'active' : ''}" data-ex-id="${ex.id}">
                            ${formatExName(ex)}
                        </button>
                    `).join('')}
                </div>
                ${renderScaleCompareBarHtml(harmony)}
            </section>

            <section id="chord-scale-card" class="theme-panel rounded-xl p-3.5 sm:p-5 space-y-3.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h3 class="text-base sm:text-xl font-bold theme-heading">${chordLabel} · ${formatExName(exercise)}</h3>
                        <p class="text-xs theme-muted">
                            ${SCALE_FORMULAS[harmony.scaleKey]?.name || ''} · Instrumento: <strong>${inst.short}</strong> · Compás: <strong>${timeSig}</strong>
                        </p>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">
                        ${show5to11Toggle ? `
                            <button type="button" id="res11-to-3" class="pill-toggle-btn ${resolve11Target === '3' ? 'active' : ''}">11 → 3</button>
                            <button type="button" id="res11-to-5" class="pill-toggle-btn ${resolve11Target === '5' ? 'active' : ''}">11 → 5</button>
                        ` : ''}
                        ${showB9Toggle ? `
                            <button type="button" id="resb9-to-1" class="pill-toggle-btn ${resolveB9Target === '1' ? 'active' : ''}">♭9 → 1</button>
                            <button type="button" id="resb9-to-3" class="pill-toggle-btn ${resolveB9Target === '3' ? 'active' : ''}">♭9 → ♭3</button>
                        ` : ''}
                        <button id="toggle-scale-audio-btn" type="button" class="pill-toggle-btn ${typeof backingLayers === 'undefined' || backingLayers.melody ? 'active' : ''}" title="Activa o desactiva el sonido de la escala (las notas siempre se iluminan)">
                            ${typeof backingLayers === 'undefined' || backingLayers.melody ? '🔊 Audio Escala (ON)' : '🔇 Solo Visual (Mute)'}
                        </button>
                        <button id="play-chord-scale-btn" type="button" class="btn btn-primary btn-compact secondary-play-btn">▶️ Escuchar Escala</button>
                    </div>
                </div>

                ${exData.has11Resolution ? `
                    <div class="text-xs px-3 py-1.5 rounded-lg border theme-border bg-amber-500/10 theme-heading">
                        🎯 <strong>Resolución armónica activa:</strong> ${exData.resolutionNote}.
                    </div>
                ` : (is11Exercise ? `
                    <div class="text-xs px-3 py-1.5 rounded-lg border theme-border theme-muted">
                        ℹ️ En acordes menores, semidisminuidos o con ♯11, la 11.ª suena estable y no requiere resolución obligatoria.
                    </div>
                ` : '')}

                <div class="notation-panel">
                    <div id="chord-scale-notation" class="notation-svg-wrapper"></div>
                </div>

                <div class="note-display flex-wrap gap-1.5 py-2">
                    ${writtenNotes.map((n, idx) => {
                        const dLbl = exData.degreeLabels[idx] || '';
                        const role = getHarmonicRoleForLabel(dLbl);
                        const roleCls = role === 'guide' ? 'note-role-guide' : (role === 'altered' ? 'note-role-altered' : '');
                        return `<span class="inline-flex items-baseline gap-1 px-2 py-0.5 rounded-md border theme-border ${roleCls} ${idx === writtenNotes.length - 1 ? 'font-bold' : 'note-approach'}">${formatNoteName(n, noteNamingMode, false)}<sub class="text-[11px] opacity-80">${dLbl}</sub></span>`;
                    }).join('')}
                </div>

                <div class="piano-container"></div>
            </section>
        </div>
    `;

    const card = rootEl.querySelector('#chord-scale-card');
    const pianoEl = card.querySelector('.piano-container');
    createPiano(pianoEl);
    paintPianoHarmonicRoles(pianoEl, exData.notes, exData.degreeLabels);
    if (typeof mountInstrumentVisualizer === 'function') {
        const fullScaleNotes = SCALE_FORMULAS[harmony.scaleKey]
            ? buildScale(harmony.root, SCALE_FORMULAS[harmony.scaleKey].intervals, 4)
            : [];
        mountInstrumentVisualizer(card, {
            concertNotes: exData.notes,
            scaleNotes: fullScaleNotes,
            degreeLabels: exData.degreeLabels,
            targetNotes: [exData.notes[0], exData.notes[exData.notes.length - 1]].filter(Boolean)
        });
    }
    wireScaleCompareBar(rootEl, harmony, renderChordScalesView);

    renderChordScaleSVG(card.querySelector('#chord-scale-notation'), {
        notes: writtenNotes,
        durations: exData.durations,
        subdivision: exercise.subdivision,
        chordLabel,
        clef: inst.clef,
        namingMode: noteNamingMode,
        degreeLabels: exData.degreeLabels
    });

    rootEl.querySelectorAll('[data-ex-id]').forEach(btn => {
        btn.addEventListener('click', () => {
            selectedChordScaleExerciseId = btn.dataset.exId;
            renderChordScalesView();
        });
    });

    const btnTo3 = card.querySelector('#res11-to-3');
    const btnTo5 = card.querySelector('#res11-to-5');
    if (btnTo3) btnTo3.addEventListener('click', () => { resolve11Target = '3'; renderChordScalesView(); });
    if (btnTo5) btnTo5.addEventListener('click', () => { resolve11Target = '5'; renderChordScalesView(); });

    const btnB9To1 = card.querySelector('#resb9-to-1');
    const btnB9To3 = card.querySelector('#resb9-to-3');
    if (btnB9To1) btnB9To1.addEventListener('click', () => { resolveB9Target = '1'; renderChordScalesView(); });
    if (btnB9To3) btnB9To3.addEventListener('click', () => { resolveB9Target = '3'; renderChordScalesView(); });

    card.querySelector('#toggle-scale-audio-btn')?.addEventListener('click', () => {
        if (typeof toggleBackingLayer === 'function') toggleBackingLayer('melody');
        renderChordScalesView();
    });

    card.querySelector('#play-chord-scale-btn').addEventListener('click', () => {
        const muteAudio = typeof backingLayers !== 'undefined' && !backingLayers.melody;
        playCustomPattern(exData.notes, exData.durations, card, harmony.root, harmony.chordKey, { muteAudio });
    });
}

// =========================================================================
// 2. TONOS Y 42 COMBINACIONES (4 listas separadas de más a menos efectiva + Ritmos A-H)
// =========================================================================

function renderChordTonesView() {
    const rootEl = document.getElementById('chord-tones-view');
    if (!rootEl) return;

    const harmony = getActiveHarmonyContext();
    const inst = INSTRUMENT_TRANSPOSITIONS[currentInstrument] || INSTRUMENT_TRANSPOSITIONS.C;
    const transposedRoot = transposeChordRoot(harmony.root, inst.semitones);
    const chordLabel = formatChordName(transposedRoot, harmony.chordSymbol, noteNamingMode);
    const writtenScale = SCALE_FORMULAS[harmony.scaleKey]
        ? buildScale(transposedRoot, SCALE_FORMULAS[harmony.scaleKey].intervals, 4)
        : null;

    // Get all 7 chord tones (1, 3, 5, 7, 9, 11/#11, 13/b13)
    const allSeven = getTargetEntries(harmony.root, harmony.chordKey, harmony.scaleKey, [], true);
    const degToEntry = {};
    CHORD_TONE_DEGREES.forEach((deg, idx) => {
        if (allSeven[idx]) degToEntry[deg] = allSeven[idx];
    });

    if (selectedComboDegA === selectedComboDegB) {
        selectedComboDegB = selectedComboDegA === 7 ? 3 : 7;
    }

    const entryA = degToEntry[selectedComboDegA] || allSeven[1];
    const entryB = degToEntry[selectedComboDegB] || allSeven[3];
    const iMap = getChordIntervalMap(harmony.chordKey, harmony.scaleKey);
    const labelA = iMap[selectedComboDegA] || String(selectedComboDegA);
    const labelB = iMap[selectedComboDegB] || String(selectedComboDegB);

    const concertArpeggio = allSeven.map(e => e.note);
    const writtenArpeggio = transposeSequenceForInstrument(concertArpeggio, currentInstrument, writtenScale, transposedRoot);

    const activeRhythm = CHORD_TONE_RHYTHMS[selectedChordToneRhythm] || CHORD_TONE_RHYTHMS.half;
    const rhythmNoteCount = activeRhythm.events.filter(e => e.type === 'note').length;
    const concertLine = buildConnectingLine(entryA.note, entryB.note, rhythmNoteCount, harmony.root, harmony.scaleKey);
    if (concertLine.length) {
        lastComboEndMidi = getMidiFromNoteName(concertLine[concertLine.length - 1]);
    }
    const writtenLine = transposeSequenceForInstrument(concertLine, currentInstrument, writtenScale, transposedRoot);
    const lineIntervals = concertLine.map((n, idx, arr) => {
        if (idx === 0) return labelA;
        if (idx === arr.length - 1) return labelB;
        return getIntervalForNoteOnChord(n, harmony.root, harmony.chordKey, harmony.scaleKey);
    });
    const arpeggioIntervals = allSeven.map(e => e.intervalLabel || e.degreeLabel.replace(/^T/, ''));

    rootEl.innerHTML = `
        <div class="space-y-4">
            <!-- Selector de Modo + Ritmo A-H -->
            <section class="theme-panel rounded-xl p-3 sm:p-4 space-y-3 free-only-selector">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="text-xs sm:text-sm font-bold theme-heading">🎯 Tonos de Acorde y las 42 Combinaciones</span>
                    <div class="flex flex-wrap gap-1.5">
                        <button type="button" id="ct-mode-rhythm" class="pill-toggle-btn ${chordToneViewMode === 'rhythm' ? 'active' : ''}">42 Combinaciones + Ritmos</button>
                        <button type="button" id="ct-mode-arpeggio" class="pill-toggle-btn ${chordToneViewMode === 'arpeggio' ? 'active' : ''}">7 Tonos del Acorde</button>
                    </div>
                </div>

                ${chordToneViewMode === 'rhythm' ? `
                    <div class="space-y-2">
                        <span class="text-xs font-semibold theme-muted block">Ritmo aplicado a la combinación (Blancas y Ritmos A–H):</span>
                        <div class="combination-strip" id="ct-rhythm-strip">
                            ${Object.entries(CHORD_TONE_RHYTHMS).map(([k, r]) => `
                                <button type="button" class="pill-toggle-btn whitespace-nowrap ${k === selectedChordToneRhythm ? 'active' : ''}" data-rhythm-key="${k}">
                                    ${r.name}
                                </button>
                            `).join('')}
                        </div>
                    </div>
                ` : `
                    <p class="text-xs theme-muted">Visualiza y escucha los 7 tonos del acorde (<code>1, 3, 5, 7, 9, 11/♯11, 13</code>) ajustados al registro de tu instrumento.</p>
                `}
                ${renderScaleCompareBarHtml(harmony)}
            </section>

            <!-- Tarjeta Principal de Partitura + Audio + Piano -->
            <section id="chord-tones-card" class="theme-panel rounded-xl p-3.5 sm:p-5 space-y-3.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h3 class="text-base sm:text-xl font-bold theme-heading">
                            ${chordLabel} · ${chordToneViewMode === 'arpeggio' ? `Arpegio 7 Tonos (${iMap[1]}–${iMap[13]})` : `Combinación ${labelA} – ${labelB} · ${CHORD_TONE_RHYTHMS[selectedChordToneRhythm].name}`}
                        </h3>
                        <p class="text-xs theme-muted">Instrumento: <strong>${inst.short}</strong></p>
                    </div>
                    <button id="play-chord-tones-btn" type="button" class="btn btn-primary btn-compact secondary-play-btn">▶️ Escuchar</button>
                </div>

                <div class="notation-panel">
                    <div id="chord-tones-notation" class="notation-svg-wrapper"></div>
                </div>

                <div class="note-display flex-wrap gap-2 py-2">
                    ${(chordToneViewMode === 'arpeggio' ? writtenArpeggio : writtenLine).map((n, idx, arr) => {
                        const intLbl = chordToneViewMode === 'arpeggio' ? arpeggioIntervals[idx] : lineIntervals[idx];
                        const role = getHarmonicRoleForLabel(intLbl);
                        const roleCls = role === 'guide' ? 'note-role-guide' : (role === 'altered' ? 'note-role-altered' : '');
                        const isLast = idx === arr.length - 1;
                        return `<span class="inline-flex items-baseline gap-1 px-2 py-0.5 rounded-md border theme-border ${roleCls} ${isLast ? 'font-bold' : 'note-approach'}">${formatNoteName(n, noteNamingMode, false)}<sub class="text-xs opacity-80">${intLbl}</sub></span>`;
                    }).join('')}
                </div>

                <div class="piano-container"></div>
            </section>

            <!-- 4 Listas Separadas con las 42 Combinaciones (de más efectiva a menos efectiva) -->
            ${chordToneViewMode === 'rhythm' ? `
                <section class="grid grid-cols-1 md:grid-cols-2 gap-3 free-only-selector">
                    ${COMBINATION_TIERS.map(tier => `
                        <div class="theme-panel rounded-xl p-3 sm:p-4 space-y-2.5">
                            <div class="flex flex-wrap items-center justify-between gap-1.5 border-b theme-border pb-2">
                                <h4 class="text-xs sm:text-sm font-bold theme-heading">${tier.title}</h4>
                                <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full border theme-border theme-muted">${tier.badge}</span>
                            </div>
                            <div class="flex flex-wrap gap-1.5">
                                ${tier.pairs.map(([a, b]) => `
                                    <button type="button" class="beat-btn ${selectedComboDegA === a && selectedComboDegB === b ? 'active' : ''}" data-pair="${a}-${b}">
                                        ${iMap[a] || a} – ${iMap[b] || b}
                                    </button>
                                `).join('')}
                            </div>
                        </div>
                    `).join('')}
                </section>
            ` : ''}
        </div>
    `;

    const card = rootEl.querySelector('#chord-tones-card');
    const pianoEl = card.querySelector('.piano-container');
    createPiano(pianoEl);
    const activeNotesCT = chordToneViewMode === 'arpeggio' ? concertArpeggio : concertLine;
    const activeLabelsCT = chordToneViewMode === 'arpeggio' ? arpeggioIntervals : lineIntervals;
    paintPianoHarmonicRoles(pianoEl, activeNotesCT, activeLabelsCT);
    if (typeof mountInstrumentVisualizer === 'function') {
        const fullScaleNotes = SCALE_FORMULAS[harmony.scaleKey]
            ? buildScale(harmony.root, SCALE_FORMULAS[harmony.scaleKey].intervals, 4)
            : [];
        mountInstrumentVisualizer(card, {
            concertNotes: activeNotesCT,
            scaleNotes: fullScaleNotes,
            degreeLabels: activeLabelsCT,
            targetNotes: [activeNotesCT[activeNotesCT.length - 1]].filter(Boolean)
        });
    }
    wireScaleCompareBar(rootEl, harmony, renderChordTonesView);

    renderChordToneRhythmSVG(card.querySelector('#chord-tones-notation'), {
        mode: chordToneViewMode,
        notes: chordToneViewMode === 'arpeggio' ? writtenArpeggio : writtenLine,
        degreeLabels: chordToneViewMode === 'arpeggio'
            ? arpeggioIntervals
            : [labelA, labelB],
        intervalLabels: lineIntervals,
        rhythmKey: selectedChordToneRhythm,
        chordLabel,
        clef: inst.clef,
        namingMode: noteNamingMode
    });

    // Event wiring
    rootEl.querySelector('#ct-mode-rhythm').addEventListener('click', () => {
        chordToneViewMode = 'rhythm';
        renderChordTonesView();
    });
    rootEl.querySelector('#ct-mode-arpeggio').addEventListener('click', () => {
        chordToneViewMode = 'arpeggio';
        renderChordTonesView();
    });

    rootEl.querySelectorAll('[data-rhythm-key]').forEach(btn => {
        btn.addEventListener('click', () => {
            selectedChordToneRhythm = btn.dataset.rhythmKey;
            renderChordTonesView();
        });
    });

    const playCurrentChordToneSelection = () => {
        const muteAudio = typeof backingLayers !== 'undefined' && !backingLayers.melody;
        if (chordToneViewMode === 'arpeggio') {
            const durs = concertArpeggio.map(() => '4n');
            playCustomPattern(concertArpeggio, durs, card, harmony.root, harmony.chordKey, { muteAudio });
        } else {
            const rhythm = CHORD_TONE_RHYTHMS[selectedChordToneRhythm] || CHORD_TONE_RHYTHMS.half;
            const totalAttacks = rhythm.events.filter(e => e.type === 'note').length;
            let playIdx = 0;
            const seq = rhythm.events.map(ev => {
                if (ev.type === 'rest') return { type: 'rest' };
                const isDest = playIdx === totalAttacks - 1;
                const note = concertLine[playIdx] || concertLine[concertLine.length - 1];
                const item = {
                    type: 'note',
                    note,
                    noteIndex: playIdx,
                    isTarget: isDest
                };
                playIdx++;
                return item;
            });
            const durs = rhythm.events.map(ev => ev.duration);
            playCustomPattern(seq, durs, card, harmony.root, harmony.chordKey, { muteAudio });
        }
    };

    rootEl.querySelectorAll('[data-pair]').forEach(btn => {
        btn.addEventListener('click', () => {
            const [a, b] = btn.dataset.pair.split('-').map(Number);
            selectedComboDegA = a;
            selectedComboDegB = b;
            renderChordTonesView();
        });
    });

    card.querySelector('#play-chord-tones-btn').addEventListener('click', playCurrentChordToneSelection);
}
