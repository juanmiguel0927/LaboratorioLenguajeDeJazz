// --- INTEGRATED EAR TRAINER MODULE ---
// Evaluates ALL studied contents coherently: Escalas, Combinaciones de Tonos, Aproximaciones y Bebop!

let earTrainerState = {};
let earTrainerHideScoreUntilAnswer = false;
let earTrainerCategory = 'all'; // 'all' | 'scales' | 'combos' | 'approaches' | 'bebop'

function getCoherentEarContext() {
    const allApproaches = Object.entries(APPROACH_DEFINITIONS)
        .filter(([k]) => k !== 'Favoritos')
        .flatMap(([, v]) => v);

    if (typeof guidedActive !== 'undefined' && guidedActive && typeof GUIDED_CURRICULUM !== 'undefined') {
        const lesson = GUIDED_CURRICULUM[guidedLessonIndex] || GUIDED_CURRICULUM[0];
        const studiedApproachIds = new Set();
        const studiedScaleKeys = new Set();
        const studiedCombos = [];
        const studiedBluesIds = new Set();
        for (let i = 0; i <= guidedLessonIndex; i++) {
            const l = GUIDED_CURRICULUM[i];
            if (!l) continue;
            if (l.approachId) studiedApproachIds.add(l.approachId);
            (l.scales || []).forEach(s => studiedScaleKeys.add(s));
            (l.combos || []).forEach(c => studiedCombos.push(c));
            if (typeof getGuidedLessonBluesIds === 'function') {
                getGuidedLessonBluesIds(i).forEach(bid => studiedBluesIds.add(bid));
            }
        }
        const studiedApproaches = allApproaches.filter(a => studiedApproachIds.has(a.id));
        const currentApproach = allApproaches.find(a => a.id === lesson.approachId) || studiedApproaches[0] || allApproaches[0];
        const distractorGroup = APPROACH_DEFINITIONS[lesson.approachGroup] || allApproaches;
        const bhTotal = typeof BEBOP_LESSONS !== 'undefined' ? BEBOP_LESSONS.length : 12;
        const bhNum = Math.min(bhTotal, Math.floor((guidedLessonIndex * bhTotal) / 24) + 1);

        // Use active chord from the current lesson's tune if available!
        let activeRoot = lesson.root;
        let activeChordType = lesson.chordType;
        let activeScaleKey = lesson.scales[0] || 'ionian';
        if (typeof REPERTOIRE_TUNES !== 'undefined' && typeof getUniqueChordsFromTune === 'function' && typeof guidedTuneChordIdx !== 'undefined') {
            const tune = REPERTOIRE_TUNES.find(t => t.id === lesson.tuneId);
            const tChords = getUniqueChordsFromTune(tune);
            const activeCh = tChords[guidedTuneChordIdx];
            if (activeCh) {
                activeRoot = activeCh.root;
                activeChordType = activeCh.chordType;
                activeScaleKey = activeCh.scaleType || activeScaleKey;
            }
        }

        // Deduplicate studied combos while preserving order
        const uniqueCombos = [];
        const seenCombo = new Set();
        studiedCombos.forEach(c => {
            const key = `${c[0]}-${c[1]}`;
            if (!seenCombo.has(key)) {
                seenCombo.add(key);
                uniqueCombos.push(c);
            }
        });

        return {
            isGuided: true,
            lessonNum: lesson.num,
            lessonTitle: lesson.title,
            root: activeRoot,
            chordType: activeChordType,
            scaleKey: activeScaleKey,
            currentScales: lesson.scales || [activeScaleKey],
            currentCombos: lesson.combos || [],
            approachGroup: lesson.approachGroup,
            currentApproach,
            studiedApproaches: studiedApproaches.length ? studiedApproaches : [currentApproach],
            distractorApproaches: studiedApproaches.length >= 2 ? studiedApproaches : distractorGroup,
            studiedScaleKeys: Array.from(studiedScaleKeys),
            studiedCombos: uniqueCombos.length ? uniqueCombos : lesson.combos,
            studiedBluesIds: Array.from(studiedBluesIds),
            bebopLevel: bhNum,
            bebopTotal: bhTotal
        };
    }

    const harmony = typeof getActiveHarmonyContext === 'function'
        ? getActiveHarmonyContext()
        : { root: 'C', chordKey: 'maj7', scaleKey: 'ionian' };
    const bhTotalFree = typeof BEBOP_LESSONS !== 'undefined' ? BEBOP_LESSONS.length : 12;

    return {
        isGuided: false,
        root: harmony.root,
        chordType: harmony.chordKey,
        scaleKey: harmony.scaleKey,
        currentScales: [harmony.scaleKey],
        currentCombos: [],
        approachGroup: 'Todos los contenidos',
        currentApproach: null,
        studiedApproaches: allApproaches,
        distractorApproaches: allApproaches,
        studiedScaleKeys: Object.keys(SCALE_FORMULAS),
        studiedCombos: COMBINATION_TIERS.flatMap(t => t.pairs),
        studiedBluesIds: typeof BLUES_RESOLUTIONS !== 'undefined' ? BLUES_RESOLUTIONS.map(r => r.id) : [],
        bebopLevel: bhTotalFree,
        bebopTotal: bhTotalFree
    };
}

function renderEarTrainerNotation(revealed = true) {
    const wrapper = document.getElementById('ear-trainer-notation');
    const hint = document.getElementById('ear-trainer-notation-hint');
    if (!wrapper || !earTrainerState.kind) return;

    if (earTrainerHideScoreUntilAnswer && !revealed) {
        wrapper.innerHTML = `<p class="text-sm theme-muted py-6">🎧 Escucha primero... la partitura se revelará al responder.</p>`;
        if (hint) hint.textContent = 'Modo reto activo';
        return;
    }

    const inst = INSTRUMENT_TRANSPOSITIONS[currentInstrument] || INSTRUMENT_TRANSPOSITIONS.C;
    const transposedRoot = transposeChordRoot(earTrainerState.root, inst.semitones);
    const scaleFormula = SCALE_FORMULAS[earTrainerState.scaleKey] || SCALE_FORMULAS.ionian;
    const writtenScale = buildScale(transposedRoot, scaleFormula.intervals, 4);
    const chordSym = CHORD_FORMULAS[earTrainerState.chordType]?.symbol || 'maj7';
    const chordLabel = formatChordName(transposedRoot, chordSym, noteNamingMode);

    if (earTrainerState.kind === 'approaches') {
        const writtenAll = transposeSequenceForInstrument(
            [...earTrainerState.sequence, earTrainerState.target],
            currentInstrument,
            writtenScale,
            transposedRoot
        );
        renderNotationSVG(wrapper, {
            approachNotes: writtenAll.slice(0, -1),
            targetNote: writtenAll[writtenAll.length - 1],
            targetBeat: selectedTargetBeat,
            offBeat: isOffBeatTarget,
            chordLabel,
            targetDegreeLabel: earTrainerState.targetDegreeLabel || 'T3',
            clef: inst.clef,
            namingMode: noteNamingMode,
            showNoteLabels: true
        });
        if (hint) hint.textContent = `⚡ Aproximación · Tiempo ${selectedTargetBeat}${isOffBeatTarget ? '&' : ''} · ${inst.short}`;
    } else if (earTrainerState.kind === 'scales') {
        const writtenNotes = transposeSequenceForInstrument(earTrainerState.notes, currentInstrument, writtenScale, transposedRoot);
        renderChordScaleSVG(wrapper, {
            notes: writtenNotes,
            durations: earTrainerState.durations,
            subdivision: '8n',
            chordLabel,
            clef: inst.clef,
            namingMode: noteNamingMode,
            degreeLabels: earTrainerState.degreeLabels || []
        });
        if (hint) hint.textContent = `🎼 Escala · ${inst.short}`;
    } else if (earTrainerState.kind === 'combos') {
        const writtenNotes = transposeSequenceForInstrument(earTrainerState.notes, currentInstrument, writtenScale, transposedRoot);
        renderChordToneRhythmSVG(wrapper, {
            mode: 'rhythm',
            notes: writtenNotes,
            degreeLabels: earTrainerState.degreeLabels || [],
            intervalLabels: earTrainerState.degreeLabels || [],
            rhythmKey: 'half',
            chordLabel,
            clef: inst.clef,
            namingMode: noteNamingMode
        });
        if (hint) hint.textContent = `🎯 Combinación de Tonos · ${inst.short}`;
    } else if (earTrainerState.kind === 'bebop' && earTrainerState.leadBars && typeof renderLeadSheetSVG === 'function') {
        renderLeadSheetSVG(wrapper, {
            leadSheetBars: earTrainerState.leadBars,
            clef: inst.clef,
            timeSig: '4/4',
            namingMode: noteNamingMode,
            activeBarIndex: 0,
            isPreviewModel: true,
            displayOptions: { showNotes: true, showBeats: true, showIntervals: true, showResource: false, showPlayhead: false }
        });
        if (hint) hint.textContent = `🎺 Recurso Bebop · ${inst.short}`;
    }
}

function replayEarTrainerAudio() {
    if (!earTrainerState.kind) return;
    const earView = document.getElementById('ear-trainer-view');
    earView.dataset.chordType = earTrainerState.chordType || 'maj7';

    if (earTrainerState.kind === 'approaches') {
        playSequence(earTrainerState.sequence, earTrainerState.target, earView, earTrainerState.root, {
            syncToMetronome: false
        });
    } else if (earTrainerState.kind === 'bebop' && earTrainerState.notes) {
        playCustomPattern(earTrainerState.notes, earTrainerState.durations, earView, earTrainerState.root, earTrainerState.chordType);
    } else if (earTrainerState.notes) {
        playCustomPattern(earTrainerState.notes, earTrainerState.durations, earView, earTrainerState.root, earTrainerState.chordType);
    }
}

function buildEarQuestion(ctx) {
    const kinds = ['approaches', 'scales', 'combos', 'blues', 'bebop'];
    const chosenKind = earTrainerCategory === 'all'
        ? kinds[Math.floor(Math.random() * kinds.length)]
        : earTrainerCategory;

    if (chosenKind === 'blues' && typeof BLUES_RESOLUTIONS !== 'undefined' && typeof buildBluesResolutionSequence === 'function') {
        const pool = (ctx.studiedBluesIds && ctx.studiedBluesIds.length)
            ? BLUES_RESOLUTIONS.filter(r => ctx.studiedBluesIds.includes(r.id))
            : BLUES_RESOLUTIONS.slice(0, 4);
        const distractorPool = pool.length >= 2 ? pool : BLUES_RESOLUTIONS.slice(0, 4);
        const correct = pool[Math.floor(Math.random() * pool.length)] || BLUES_RESOLUTIONS[0];
        const wrongs = distractorPool.filter(r => r.id !== correct.id).sort(() => Math.random() - 0.5).slice(0, 3);
        const targets = getTargetEntries(ctx.root, ctx.chordType, ctx.scaleKey, [], false);
        const chosenTarget = targets[1] || targets[0];
        const seq = buildBluesResolutionSequence(correct.id, chosenTarget ? chosenTarget.note : 'E4', ctx.root, ctx.scaleKey);
        return {
            kind: 'approaches',
            root: ctx.root,
            chordType: ctx.chordType,
            scaleKey: ctx.scaleKey,
            target: chosenTarget ? chosenTarget.note : 'E4',
            targetDegreeLabel: chosenTarget ? chosenTarget.degreeLabel : 'T3',
            sequence: seq,
            correctAnswer: { id: correct.id, name: `🎷 ${correct.name} (${correct.formula})` },
            options: [correct, ...wrongs]
                .map(r => ({ id: r.id, name: `🎷 ${r.name}` }))
                .sort(() => Math.random() - 0.5)
        };
    }

    if (chosenKind === 'scales') {
        const poolKeys = ctx.studiedScaleKeys.length ? ctx.studiedScaleKeys : [ctx.scaleKey];
        // Lesson 1 (only 1 scale studied so far): quiz Ascending (1→7) vs Descending (7→1) of that exact scale!
        if (ctx.isGuided && poolKeys.length === 1) {
            const scKey = poolKeys[0];
            const ascEx = CHORD_SCALE_EXERCISES.find(e => e.id === '1-7') || CHORD_SCALE_EXERCISES[0];
            const descEx = CHORD_SCALE_EXERCISES.find(e => e.id === '7-1') || CHORD_SCALE_EXERCISES[1];
            const isAsc = Math.random() < 0.5;
            const chosenEx = isAsc ? ascEx : descEx;
            const exData = buildChordScaleExercise(ctx.root, scKey, chosenEx, ctx.chordType);
            const scName = SCALE_FORMULAS[scKey]?.name || scKey;
            const opts = [
                { id: `${scKey}-asc`, name: `🎼 ${scName} (Asc. 1→7)` },
                { id: `${scKey}-desc`, name: `🎼 ${scName} (Desc. 7→1)` }
            ].sort(() => Math.random() - 0.5);
            return {
                kind: 'scales',
                root: ctx.root,
                chordType: ctx.chordType,
                scaleKey: scKey,
                notes: exData.notes,
                durations: exData.durations,
                degreeLabels: exData.degreeLabels,
                correctAnswer: isAsc ? { id: `${scKey}-asc`, name: `🎼 ${scName} (Asc. 1→7)` } : { id: `${scKey}-desc`, name: `🎼 ${scName} (Desc. 7→1)` },
                options: opts
            };
        }

        // Progressive cumulative pool (L2..L24): 55% current lesson's scale, 45% previously studied scales!
        const curScales = (ctx.currentScales || []).filter(k => poolKeys.includes(k));
        const correctKey = (ctx.isGuided && curScales.length && Math.random() < 0.55)
            ? curScales[Math.floor(Math.random() * curScales.length)]
            : poolKeys[Math.floor(Math.random() * poolKeys.length)];
        const wrongs = poolKeys.filter(k => k !== correctKey).sort(() => Math.random() - 0.5).slice(0, 3);
        const ex = CHORD_SCALE_EXERCISES[0]; // 1->7
        const exData = buildChordScaleExercise(ctx.root, correctKey, ex, ctx.chordType);
        return {
            kind: 'scales',
            root: ctx.root,
            chordType: ctx.chordType,
            scaleKey: correctKey,
            notes: exData.notes,
            durations: exData.durations,
            degreeLabels: exData.degreeLabels,
            correctAnswer: { id: correctKey, name: `🎼 Escala: ${SCALE_FORMULAS[correctKey]?.name || correctKey}` },
            options: [correctKey, ...wrongs]
                .map(k => ({ id: k, name: `🎼 ${SCALE_FORMULAS[k]?.name || k}` }))
                .sort(() => Math.random() - 0.5)
        };
    }

    if (chosenKind === 'combos') {
        const iMap = getChordIntervalMap(ctx.chordType, ctx.scaleKey);
        const pool = ctx.studiedCombos.length ? ctx.studiedCombos : [[3, 7], [7, 3]];
        const curCombos = (ctx.currentCombos || []).length ? ctx.currentCombos : pool;
        const correctPair = (ctx.isGuided && Math.random() < 0.55)
            ? curCombos[Math.floor(Math.random() * curCombos.length)]
            : pool[Math.floor(Math.random() * pool.length)];
        const correctId = `${correctPair[0]}-${correctPair[1]}`;
        // Strictly use ONLY studied combos as distractors (never leak unstudied combinations!)
        const wrongs = pool
            .filter(p => `${p[0]}-${p[1]}` !== correctId)
            .sort(() => Math.random() - 0.5)
            .slice(0, 3);
        const allSeven = getTargetEntries(ctx.root, ctx.chordType, ctx.scaleKey, [], true);
        const degMap = {};
        CHORD_TONE_DEGREES.forEach((d, idx) => { if (allSeven[idx]) degMap[d] = allSeven[idx]; });
        const eA = degMap[correctPair[0]] || allSeven[1];
        const eB = degMap[correctPair[1]] || allSeven[3];
        const fmtPair = ([a, b]) => `🎯 Comb. ${iMap[a] || a} → ${iMap[b] || b}`;
        return {
            kind: 'combos',
            root: ctx.root,
            chordType: ctx.chordType,
            scaleKey: ctx.scaleKey,
            notes: [eA.note, eB.note],
            durations: ['2n', '2n'],
            degreeLabels: [iMap[correctPair[0]] || String(correctPair[0]), iMap[correctPair[1]] || String(correctPair[1])],
            correctAnswer: { id: correctId, name: fmtPair(correctPair) },
            options: [correctPair, ...wrongs]
                .map(p => ({ id: `${p[0]}-${p[1]}`, name: fmtPair(p) }))
                .sort(() => Math.random() - 0.5)
        };
    }

    if (chosenKind === 'bebop' && typeof buildBarryExtraNotesLine === 'function') {
        const sType = ctx.chordType === '7' ? 'dominant' : ((ctx.chordType === 'm7' || ctx.chordType === 'm7b5') ? 'minor' : 'major');
        const barMock = { root: ctx.root, chordType: '7', scaleType: 'mixolydian' };
        const fullBebopCatalog = [
            { minLevel: 1, id: 'extras', name: '🎺 Bebop: Notas de Paso (1+)', build: () => {
                const l = buildBarryExtraNotesLine(ctx.root, 'dominant', 1, 0);
                return l.notes.slice(0, 8).map((cn, i) => ({ type: 'note', concertNote: cn, duration: '8n', slots: 1, startSlot: i, isTarget: l.extraFlags[i], degreeLabel: l.labels[i] }));
            }},
            { minLevel: 1, id: 'scale7', name: '🎺 Bebop: Ascenso 1→♭7', build: () => buildBarryScaleToSeventhBar(ctx.root, '7', 'mixolydian', 4) },
            { minLevel: 2, id: 'extras3', name: '🎺 Bebop: Notas Paso desde 3.ª', build: () => {
                const l = buildBarryExtraNotesLine(ctx.root, 'dominant', 3, 0);
                return l.notes.slice(0, 8).map((cn, i) => ({ type: 'note', concertNote: cn, duration: '8n', slots: 1, startSlot: i, isTarget: l.extraFlags[i], degreeLabel: l.labels[i] }));
            }},
            { minLevel: 3, id: 'diatonic', name: '🎺 Bebop: Rutina Diatónica (Tresillo)', build: () => (typeof buildBebopDiatonicBarEvents === 'function' ? buildBebopDiatonicBarEvents(barMock, 1, 'ear_d').events : buildBarryFormulaEvents(ctx.root, 3, 1, '7', 'ear')) },
            { minLevel: 4, id: 'sixdim', name: '🎺 Bebop: Escala 6.ª + °7', build: () => {
                const def = BARRY_FOUR_SCALES.dom7dim;
                const rM = getMidiFromNoteName(`${ctx.root}4`);
                return def.intervals.map((semi, i) => ({ type: 'note', concertNote: bebopSpell(rM + semi, ctx.root, 'dominant'), duration: '8n', slots: 1, startSlot: i, isTarget: def.chordIdx.includes(i), degreeLabel: def.degrees[i] }));
            }},
            { minLevel: 5, id: 'triplets', name: '🎺 Bebop: Tresillo + Escala', build: () => buildBarryFormulaEvents(ctx.root, 3, 1, '7', 'ear') },
            { minLevel: 6, id: 'pivot', name: '🎺 Bebop: Pivoting (Salto 8.ª)', build: () => buildBarryFormulaEvents(ctx.root, 5, 1, '7', 'ear') },
            { minLevel: 7, id: 'dim3', name: '🎺 Bebop: Imp. Menor + °7 en 3.ª', build: () => {
                const rM = getMidiFromNoteName(`${ctx.root}4`);
                return [7, 10, 14, 17, 13, 10, 7, 4].map((s, i) => ({ type: 'note', concertNote: bebopSpell(rM + s, ctx.root, 'dominant'), duration: '8n', slots: 1, startSlot: i, isTarget: i === 0 || i === 4 || i === 7, degreeLabel: '' }));
            }},
            { minLevel: 8, id: 'endings', name: '🎺 Bebop: Final de Frase (3&)', build: () => (typeof buildBebopEndingBarEvents === 'function' ? buildBebopEndingBarEvents(barMock, 1).events : buildBarryTroublePhraseEvents(ctx.root, '2').events) },
            { minLevel: 9, id: 'phrase5', name: '🎺 Bebop: Frase de Salto (5)', build: () => buildBarryTroublePhraseEvents(ctx.root, '5').events },
            { minLevel: 10, id: 'extension', name: '🎺 Bebop: Deflexión / Encierro', build: () => (typeof buildBebopExtensionBarEvents === 'function' ? buildBebopExtensionBarEvents(barMock, 0).events : buildBarryFormulaEvents(ctx.root, 4, 1, '7', 'ear')) },
            { minLevel: 11, id: 'sym_dim', name: '🎺 Bebop: Enlace Disminuida ST', build: () => (typeof buildBebopPerpetualSymBarEvents === 'function' ? buildBebopPerpetualSymBarEvents(barMock, 0).events : buildBarryFormulaEvents(ctx.root, 3, 1, '7', 'ear')) },
            { minLevel: 11, id: 'sym_wt', name: '🎺 Bebop: Enlace Tonos Enteros', build: () => (typeof buildBebopPerpetualSymBarEvents === 'function' ? buildBebopPerpetualSymBarEvents(barMock, 1).events : buildBarryFormulaEvents(ctx.root, 3, 1, '7', 'ear')) }
        ];

        // STRICTLY cumulative: ONLY evaluate Bebop resources unlocked up to ctx.bebopLevel!
        const unlockedBebop = fullBebopCatalog.filter(x => x.minLevel <= ctx.bebopLevel);
        const newestBebop = unlockedBebop.filter(x => x.minLevel === ctx.bebopLevel);
        const correct = (ctx.isGuided && newestBebop.length && Math.random() < 0.55)
            ? newestBebop[Math.floor(Math.random() * newestBebop.length)]
            : unlockedBebop[Math.floor(Math.random() * unlockedBebop.length)];
        const wrongs = unlockedBebop.filter(x => x.id !== correct.id).sort(() => Math.random() - 0.5).slice(0, 3);
        const evs = correct.build();
        const leadBars = typeof packEventsIntoExact44Bars === 'function'
            ? packEventsIntoExact44Bars(evs, ctx.root, '7', '7', 'mixolydian', '')
            : [];
        const notes = evs.filter(e => e.type === 'note').map(e => e.concertNote);
        const durations = evs.filter(e => e.type === 'note').map(e => e.duration || '8n');
        return {
            kind: 'bebop',
            root: ctx.root,
            chordType: '7',
            scaleKey: 'mixolydian',
            leadBars,
            notes,
            durations,
            correctAnswer: { id: correct.id, name: correct.name },
            options: [correct, ...wrongs].map(x => ({ id: x.id, name: x.name })).sort(() => Math.random() - 0.5)
        };
    }

    // Default: 'approaches'
    const pool = ctx.studiedApproaches;
    const candidatePool = ctx.distractorApproaches || pool;
    const correctAnswer = (ctx.isGuided && ctx.currentApproach && Math.random() < 0.65)
        ? ctx.currentApproach
        : pool[Math.floor(Math.random() * pool.length)];
    const wrongAnswers = [];
    let guard = 0;
    while (wrongAnswers.length < Math.min(3, candidatePool.length - 1) && guard < 100) {
        guard++;
        const randomWrong = candidatePool[Math.floor(Math.random() * candidatePool.length)];
        if (randomWrong.id !== correctAnswer.id && !wrongAnswers.some(a => a.id === randomWrong.id)) {
            wrongAnswers.push(randomWrong);
        }
    }
    const targets = getTargetEntries(ctx.root, ctx.chordType, ctx.scaleKey, correctAnswer.code, false);
    const chosenTarget = targets[1] || targets[0];
    return {
        kind: 'approaches',
        root: ctx.root,
        chordType: ctx.chordType,
        scaleKey: ctx.scaleKey,
        target: chosenTarget ? chosenTarget.note : 'E4',
        targetDegreeLabel: chosenTarget ? chosenTarget.degreeLabel : 'T3',
        sequence: chosenTarget ? chosenTarget.sequence : [],
        correctAnswer: { id: correctAnswer.id, name: `⚡ ${correctAnswer.name}` },
        options: [correctAnswer, ...wrongAnswers]
            .map(a => ({ id: a.id, name: `⚡ ${a.name}` }))
            .sort(() => Math.random() - 0.5)
    };
}

function startEarTrainerGame() {
    const listenBtn = document.getElementById('ear-trainer-listen-btn');
    const replayBtn = document.getElementById('ear-trainer-replay-btn');
    if (listenBtn) listenBtn.disabled = true;

    const ctx = getCoherentEarContext();
    const q = buildEarQuestion(ctx);
    earTrainerState = { ...q, answered: false };

    const contextBanner = document.getElementById('ear-trainer-context-badge');
    if (contextBanner) {
        const chSym = CHORD_FORMULAS[ctx.chordType]?.symbol || '';
        const chLbl = formatChordName(ctx.root, chSym, noteNamingMode);
        contextBanner.textContent = ctx.isGuided
            ? `🎯 Lección ${ctx.lessonNum} (${chLbl}) · Acumulado: ${ctx.studiedScaleKeys.length} Esc. · ${ctx.studiedCombos.length} Comb. · ${ctx.studiedApproaches.length} Aprox. · Bebop Nv. ${ctx.bebopLevel}/${ctx.bebopTotal}`
            : `🎯 Contexto actual (${chLbl}): Escalas, Combinaciones, Aproximaciones y Bebop`;
    }

    const notationBox = document.getElementById('ear-trainer-notation-panel');
    if (notationBox) notationBox.classList.remove('hidden');
    if (replayBtn) replayBtn.classList.remove('hidden');

    renderEarTrainerNotation(!earTrainerHideScoreUntilAnswer);
    replayEarTrainerAudio();

    const optionsContainer = document.getElementById('ear-trainer-options');
    optionsContainer.innerHTML = '';
    q.options.forEach(opt => {
        const button = document.createElement('button');
        button.className = 'btn btn-secondary text-sm py-3 px-3';
        button.textContent = opt.name;
        button.onclick = () => checkEarTrainerAnswer(opt.id, button);
        optionsContainer.appendChild(button);
    });

    document.getElementById('ear-trainer-feedback').textContent = '';
    setTimeout(() => {
        if (listenBtn) listenBtn.disabled = false;
    }, 1000);
}

function checkEarTrainerAnswer(selectedId, button) {
    const scoreEl = document.getElementById('ear-trainer-score');
    const attemptsEl = document.getElementById('ear-trainer-attempts');
    const feedbackEl = document.getElementById('ear-trainer-feedback');

    attemptsEl.textContent = parseInt(attemptsEl.textContent, 10) + 1;
    earTrainerState.answered = true;
    renderEarTrainerNotation(true);

    document.querySelectorAll('#ear-trainer-options button').forEach(btn => {
        btn.disabled = true;
    });

    const isCorrect = selectedId === earTrainerState.correctAnswer.id;
    if (typeof recordEarTrainerResult === 'function') {
        recordEarTrainerResult(isCorrect);
    }

    if (isCorrect) {
        scoreEl.textContent = parseInt(scoreEl.textContent, 10) + 1;
        feedbackEl.textContent = '¡Correcto! (+15 XP)';
        feedbackEl.className = 'mt-4 min-h-6 font-semibold text-emerald-500';
        button.classList.replace('btn-secondary', 'btn-primary');
        setTimeout(startEarTrainerGame, 1500);
    } else {
        feedbackEl.textContent = `Incorrecto. La respuesta era: ${earTrainerState.correctAnswer.name}`;
        feedbackEl.className = 'mt-4 min-h-6 font-semibold text-rose-500';
        button.classList.replace('btn-secondary', 'btn-stop');
        document.getElementById('ear-trainer-listen-btn').textContent = '🎵 Siguiente Pregunta';
        document.querySelectorAll('#ear-trainer-options button').forEach(btn => {
            btn.disabled = false;
        });
    }
}
