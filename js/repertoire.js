// --- REPERTOIRE, STRICT RANDOM RESOURCE APPLICATION & GUIDED STUDY PLAN ---

let selectedRepStyle = 'swing';
let selectedRepTuneId = 'autumn-leaves';
let repSearchQuery = '';
let selectedRepBarIndex = 0;
let repTransposeSemitones = 0; // 0..11 semitones transposition of the whole tune
let repCustomBpm = null;       // null = use tune.tempo, or user-modified BPM
let repIiViOpen = false;
let repIiViKey = null;         // null = auto-sync to active tune's key
let repIiViMinor = false;      // false = Major ii-V-I, true = Minor iiø-V7-Im

const ALL_TWELVE_KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

function getTuneOriginalRoot(tune) {
    const m = /^([A-G][#b]?)/.exec(tune.key || 'C');
    return m ? m[1] : 'C';
}

function getEffectiveRepBpm(tune) {
    return repCustomBpm || (tune && tune.tempo) || 120;
}

function syncRepBpmToTransport(bpm) {
    const clamped = Math.max(40, Math.min(260, parseInt(bpm, 10) || 120));
    if (typeof isAudioReady !== 'undefined' && isAudioReady && typeof Tone !== 'undefined') {
        Tone.Transport.bpm.value = clamped;
    }
    const slider = document.getElementById('tempo-slider');
    const disp = document.getElementById('tempo-display');
    if (slider) slider.value = Math.min(240, Math.max(40, clamped));
    if (disp) disp.textContent = clamped;
}

// Strict Resource Application State
let repResourceType = 'mixed';        // 'mixed' (Integral) | 'scales' | 'chord-tones' | 'approaches'
let repResourceSubFilter = 'all';     // e.g. '8n' | '16n' | 'tier-1' | '2 Notas' | 'all'
let repBarAssignments = [];           // Per-bar assignments (approaches change every 4 bars!)
let repChartViewMode = 'leadsheet';   // 'leadsheet' (4 bars/system VexFlow) | 'chords' (compact grid)
let repLeadSheetCache = [];           // Cached leadSheetBars for real-time playback sync
let repPlaybackOrder = [];            // Expanded bar index order obeying ||: :|| and 1./2. endings!
let repIsPlayingForm = false;
let repStopFormFlag = false;
let repStepNoteIdx = -1;              // Manual note-by-note step cursor across repLeadSheetCache

// Toggleable visual guide layers on Lead Sheet (persisted in localStorage)
let repDisplayOptions = {
    showNotes: true,
    showBeats: true,
    showIntervals: true,
    showResource: true,
    showPlayhead: true
};

try {
    const savedDisp = localStorage.getItem('jazzLabLeadDisplay');
    if (savedDisp) repDisplayOptions = { ...repDisplayOptions, ...JSON.parse(savedDisp) };
} catch (_) { /* ignore */ }

function toggleRepDisplayOption(key) {
    if (key in repDisplayOptions) {
        repDisplayOptions[key] = !repDisplayOptions[key];
        try { localStorage.setItem('jazzLabLeadDisplay', JSON.stringify(repDisplayOptions)); } catch (_) {}
        renderRepertoireView();
    }
}

// Study Plan progress persisted per tuneId -> { phase1: bool, ... }
let repStudyProgress = {};

function loadStudyProgress() {
    try {
        const saved = localStorage.getItem('jazzLabStudyPlan');
        if (saved) repStudyProgress = JSON.parse(saved) || {};
    } catch (_) {
        repStudyProgress = {};
    }
}

function saveStudyProgress() {
    try {
        localStorage.setItem('jazzLabStudyPlan', JSON.stringify(repStudyProgress));
    } catch (_) {
        // Ignore storage errors
    }
}

function getSelectedTune() {
    return REPERTOIRE_TUNES.find(t => t.id === selectedRepTuneId) || REPERTOIRE_TUNES[0];
}

function flattenTuneBars(tune, transposeSemitones = repTransposeSemitones) {
    const flat = [];
    tune.sections.forEach((sec, secIdx) => {
        sec.bars.forEach((bar, barInSecIdx) => {
            const shiftedRoot = transposeSemitones
                ? transposeChordRoot(bar.root, transposeSemitones)
                : bar.root;
            flat.push({
                ...bar,
                root: shiftedRoot,
                globalIndex: flat.length,
                secIdx,
                secLabel: barInSecIdx === 0 ? sec.label : '',
                repeatStart: barInSecIdx === 0 && sec.repeatStart,
                repeatEnd: barInSecIdx === sec.bars.length - 1 && sec.repeatEnd,
                ending: sec.ending || '',
                isEndingStart: barInSecIdx === 0 && Boolean(sec.ending),
                isEndingEnd: barInSecIdx === sec.bars.length - 1 && Boolean(sec.ending)
            });
        });
    });
    return flat;
}

/**
 * Expands a tune's flatBars into the REAL musical playback order obeying
 * repeat barlines (||: ... :||) and 1st / 2nd endings (1. / 2.)!
 */
function buildPlaybackOrder(flatBars) {
    const order = [];
    let i = 0;
    let repeatStartIdx = 0;
    const repeatedEnds = new Set();
    let safety = 0;

    while (i < flatBars.length && safety < 500) {
        safety++;
        const bar = flatBars[i];

        if (bar.repeatStart) {
            repeatStartIdx = i;
        }

        // On 2nd pass of a repeat section, skip 1st ending bars and jump straight to 2nd ending!
        if (bar.ending === '1.' && repeatedEnds.has(repeatStartIdx)) {
            while (i < flatBars.length && flatBars[i].ending === '1.') {
                i++;
            }
            continue;
        }

        order.push(i);

        // On 1st pass hitting repeatEnd (:||), mark repeated and jump back to repeatStartIdx!
        if (bar.repeatEnd && !repeatedEnds.has(repeatStartIdx)) {
            repeatedEnds.add(repeatStartIdx);
            i = repeatStartIdx;
            continue;
        }

        i++;
    }

    return order.length ? order : flatBars.map((_, idx) => idx);
}

function getSubFilterOptions(resourceType) {
    if (resourceType === 'mixed') {
        return [
            { value: 'all', label: 'Integral: Escalas + Combinaciones + Aproximaciones (cada 4 comp.)' }
        ];
    }
    if (resourceType === 'scales') {
        return [
            { value: 'all', label: 'Todas las escalas (Corcheas y Semicorcheas)' },
            { value: '8n', label: 'Solo Corcheas (1-7, 7-1, 3-9, 9-3, 5-11, 11-5)' },
            { value: '16n', label: 'Solo Semicorcheas (1-9, 9-1, 3-11, 11-3, 5-13, 13-5)' }
        ];
    }
    if (resourceType === 'chord-tones') {
        return [
            { value: 'all', label: 'Todas las 42 Combinaciones + Ritmos A-H' },
            { value: 'tier-1', label: 'Solo Nivel 1 — Más Efectivas (Guide Tones)' },
            { value: 'tier-2', label: 'Solo Nivel 2 — Muy Efectivas' },
            { value: 'tier-3', label: 'Solo Nivel 3 — Efectivas' },
            { value: 'tier-4', label: 'Solo Nivel 4 — Fundamentales' }
        ];
    }
    if (resourceType === 'blues') {
        const opts = [{ value: 'all', label: 'Todas las 11 Resoluciones Blues (7 Mayores · 4 Menores)' }];
        if (typeof BLUES_RESOLUTION_GROUPS !== 'undefined') {
            BLUES_RESOLUTION_GROUPS.forEach(g => opts.push({ value: g, label: `Solo ${g}` }));
        }
        return opts;
    }
    if (resourceType === 'bebop') {
        return [
            { value: 'all', label: 'Todo Bebop (Completo)' },
            { value: 'extras', label: 'Solo Notas de Paso (Pares/Impares)' },
            { value: 'diatonic', label: 'Solo Rutina Diatónica (Tríadas en Tresillo y Cuatríadas)' },
            { value: 'sixdim', label: 'Solo Escalas 6 + °7' },
            { value: 'triplets', label: 'Solo 4 Normas, Tresillos y Pivoting' },
            { value: 'impMin', label: 'Solo Importante Menor y °7 en 3.ª' },
            { value: 'endings', label: 'Solo Esquemas V7→I y Finales (1& / 3&)' },
            { value: 'tritone', label: 'Solo Sustitución Tritonal' },
            { value: 'phrases', label: 'Solo Frases de Saltos (5–4–3–2)' },
            { value: 'extension', label: 'Solo Deflexión, Encierro y Spins' },
            { value: 'perpetual', label: 'Solo Mov. Perpetuo y Enlaces Simétricos' }
        ];
    }
    // approaches
    const opts = [{ value: 'all', label: 'Todas las Aproximaciones (1 a 5 notas)' }];
    Object.keys(APPROACH_DEFINITIONS).forEach(group => {
        if (group !== 'Favoritos') {
            opts.push({ value: group, label: `Solo ${group}` });
        }
    });
    return opts;
}

/**
 * STRICTLY generates random assignments for every bar of `tune`,
 * guaranteeing 100% adherence to `resourceType` and `subFilter` (never mixing resources!).
 */
function generateStrictRandomAssignments(tune, resourceType, subFilter = 'all', lessonConstraint = null) {
    const bars = flattenTuneBars(tune);
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const allApproachesFlat = Object.entries(APPROACH_DEFINITIONS)
        .filter(([k]) => k !== 'Favoritos')
        .flatMap(([, list]) => list);

    // Pre-pick approach pattern ONCE per 4-bar phrase so approaches change every 4 bars!
    let approachPool;
    if (lessonConstraint && Array.isArray(lessonConstraint.approachIds) && lessonConstraint.approachIds.length) {
        approachPool = allApproachesFlat.filter(a => lessonConstraint.approachIds.includes(a.id));
        if (!approachPool.length) approachPool = allApproachesFlat;
    } else if (resourceType === 'approaches' && subFilter !== 'all' && APPROACH_DEFINITIONS[subFilter] && APPROACH_DEFINITIONS[subFilter].length) {
        approachPool = APPROACH_DEFINITIONS[subFilter];
    } else {
        approachPool = allApproachesFlat;
    }

    const numPhrases = Math.ceil(bars.length / 4);
    const phraseApproaches = Array.from({ length: numPhrases }, () => pick(approachPool));

    // Pre-pick scale exercise ONCE per 4-bar phrase so scales change cleanly every 4 bars!
    let scalePool = CHORD_SCALE_EXERCISES;
    if (lessonConstraint && Array.isArray(lessonConstraint.scaleExIds) && lessonConstraint.scaleExIds.length) {
        const restricted = scalePool.filter(e => lessonConstraint.scaleExIds.includes(e.id));
        if (restricted.length) scalePool = restricted;
    } else if (resourceType === 'scales' && subFilter === '8n') {
        scalePool = scalePool.filter(e => e.subdivision === '8n');
    } else if (resourceType === 'scales' && subFilter === '16n') {
        scalePool = scalePool.filter(e => e.subdivision === '16n');
    }
    const phraseScaleExercises = Array.from({ length: numPhrases }, () => pick(scalePool));
    let bebopTechPool;
    if (resourceType === 'bebop' && subFilter !== 'all') {
        bebopTechPool = [subFilter];
    } else if (lessonConstraint && lessonConstraint.bebopLessonNum) {
        const bhNum = lessonConstraint.bebopLessonNum;
        bebopTechPool = ['extras'];
        if (bhNum >= 3) bebopTechPool.push('diatonic');
        if (bhNum >= 4) bebopTechPool.push('sixdim');
        if (bhNum >= 5) bebopTechPool.push('triplets');
        if (bhNum >= 6) bebopTechPool.push('impMin');
        if (bhNum >= 8) bebopTechPool.push('endings');
        if (bhNum >= 9) bebopTechPool.push('tritone', 'phrases');
        if (bhNum >= 10) bebopTechPool.push('extension');
        if (bhNum >= 11) bebopTechPool.push('perpetual');
    } else {
        bebopTechPool = ['extras', 'diatonic', 'sixdim', 'triplets', 'impMin', 'endings', 'tritone', 'phrases', 'extension', 'perpetual'];
    }
    const phraseBebopTechs = Array.from({ length: numPhrases }, () => pick(bebopTechPool));
    let bluesPool = typeof BLUES_RESOLUTIONS !== 'undefined' ? [...BLUES_RESOLUTIONS] : [];
    if (lessonConstraint && Array.isArray(lessonConstraint.bluesIds) && lessonConstraint.bluesIds.length) {
        const restrictedB = bluesPool.filter(r => lessonConstraint.bluesIds.includes(r.id));
        if (restrictedB.length) bluesPool = restrictedB;
    } else if (resourceType === 'blues' && subFilter !== 'all') {
        const grp = bluesPool.filter(r => r.group === subFilter);
        if (grp.length) bluesPool = grp;
    }
    const phraseBlues = Array.from({ length: numPhrases }, () => pick(bluesPool));
    const phraseTypes = ['scales', 'chord-tones', 'approaches', 'blues', 'bebop'];

    return bars.map((bar, barIdx) => {
        const phraseIdx = Math.floor(barIdx / 4);
        const iMap = getChordIntervalMap(bar.chordType, bar.scaleType);
        const effectiveType = resourceType === 'mixed'
            ? phraseTypes[phraseIdx % phraseTypes.length]
            : resourceType;

        if (effectiveType === 'blues' && bluesPool.length) {
            const br = phraseBlues[phraseIdx] || bluesPool[0];
            const allowedTargets = (lessonConstraint && Array.isArray(lessonConstraint.allowedTargetIndices) && lessonConstraint.allowedTargetIndices.length)
                ? lessonConstraint.allowedTargetIndices
                : [0, 1, 2, 3];
            const allowedBeats = (lessonConstraint && Array.isArray(lessonConstraint.allowedBeats) && lessonConstraint.allowedBeats.length)
                ? lessonConstraint.allowedBeats
                : [1, 2, 3, 4];
            const targetIdx = allowedTargets[barIdx % allowedTargets.length];
            const beat = allowedBeats[barIdx % allowedBeats.length];
            const offBeat = (lessonConstraint && typeof lessonConstraint.offBeat === 'boolean') ? lessonConstraint.offBeat : false;
            const degKeys = [1, 3, 5, 7, 9, 11, 13];
            const degKey = degKeys[targetIdx] || 3;
            const targetLbl = `T${iMap[degKey] || degKey}`;
            return {
                resourceType: 'blues',
                bluesResId: br.id,
                bluesName: br.name,
                bluesFormula: br.formula,
                targetIdx,
                beat,
                offBeat,
                badge: `Blues ${br.formula.split('→')[0].trim()}→${targetLbl}`
            };
        }

        if (effectiveType === 'bebop') {
            const tech = phraseBebopTechs[phraseIdx] || 'extras';
            const labels = {
                extras: 'Bebop Notas+',
                diatonic: 'Diat. Tresillo/7.ª',
                sixdim: 'Bebop 6+°7',
                triplets: 'Tresillo/Pivot',
                impMin: 'Imp.Men+°7',
                endings: 'Finales V7→I',
                tritone: 'Tritono',
                phrases: 'Frase 5-2',
                extension: 'Defl./Encierro',
                perpetual: 'Perpetuo/Sim.'
            };
            return {
                resourceType: 'bebop',
                bebopTech: tech,
                formulaId: [3, 2, 4, 5, 6][barIdx % 5],
                phraseKey: ['5', '4', '3', '2'][barIdx % 4],
                badge: labels[tech] || 'Bebop'
            };
        }

        if (effectiveType === 'scales') {
            const ex = phraseScaleExercises[phraseIdx] || scalePool[0];
            const startLbl = iMap[ex.startDeg] || String(ex.startDeg);
            const endLbl = iMap[ex.endDeg] || String(ex.endDeg);
            return {
                resourceType: 'scales',
                exerciseId: ex.id,
                resolve11: pick(['3', '5']),
                resolveB9: pick(['1', '3']),
                badge: `${startLbl}→${endLbl}` + (ex.subdivision === '16n' ? ' (16)' : '')
            };
        }

        if (effectiveType === 'chord-tones') {
            let pool = COMBINATION_TIERS.flatMap(t => t.pairs);
            if (lessonConstraint && Array.isArray(lessonConstraint.comboPairs) && lessonConstraint.comboPairs.length) {
                pool = lessonConstraint.comboPairs;
            } else if (resourceType === 'chord-tones' && subFilter.startsWith('tier-')) {
                const tier = COMBINATION_TIERS.find(t => t.id === subFilter);
                if (tier) pool = tier.pairs;
            }
            const [degA, degB] = pick(pool);
            const rhythmKeys = (lessonConstraint && Array.isArray(lessonConstraint.rhythmKeys) && lessonConstraint.rhythmKeys.length)
                ? lessonConstraint.rhythmKeys
                : Object.keys(CHORD_TONE_RHYTHMS);
            const rKey = pick(rhythmKeys);
            const lblA = iMap[degA] || String(degA);
            const lblB = iMap[degB] || String(degB);
            return {
                resourceType: 'chord-tones',
                degA,
                degB,
                rhythmKey: rKey,
                badge: `${lblA}–${lblB} · ${rKey === 'half' ? 'Bl.' : 'R.' + rKey}`
            };
        }

        // 'approaches': same pattern for 4 bars, strictly respecting the lesson's unlocked degrees & beats!
        const combo = phraseApproaches[phraseIdx] || approachPool[0];
        const allowedTargets = (lessonConstraint && Array.isArray(lessonConstraint.allowedTargetIndices) && lessonConstraint.allowedTargetIndices.length)
            ? lessonConstraint.allowedTargetIndices
            : [0, 1, 2, 3];
        const allowedBeats = (lessonConstraint && Array.isArray(lessonConstraint.allowedBeats) && lessonConstraint.allowedBeats.length)
            ? lessonConstraint.allowedBeats
            : [1, 2, 3, 4];
        const targetIdx = allowedTargets[barIdx % allowedTargets.length];
        const beat = allowedBeats[barIdx % allowedBeats.length];
        const offBeat = (lessonConstraint && typeof lessonConstraint.offBeat === 'boolean') ? lessonConstraint.offBeat : (Math.random() < 0.2);
        const degKeys = [1, 3, 5, 7, 9, 11, 13];
        const degKey = degKeys[targetIdx] || 1;
        const targetLbl = `T${iMap[degKey] || degKey}`;
        return {
            resourceType: 'approaches',
            comboId: combo.id,
            comboName: combo.name,
            comboCode: combo.code,
            targetIdx,
            beat,
            offBeat,
            badge: `${combo.code.join(',')} → ${targetLbl} (t.${beat}${offBeat ? '&' : ''})`
        };
    });
}

function getGuidedStudyPlan(tune) {
    const baseBpm = tune.tempo || 130;
    const bpm60 = Math.max(60, Math.round(baseBpm * 0.6));
    const bpm75 = Math.max(70, Math.round(baseBpm * 0.75));
    const bpm85 = Math.max(80, Math.round(baseBpm * 0.85));

    return [
        {
            id: 'phase1',
            step: 1,
            title: 'Fase 1 · Dominio de Escalas de Acorde (Corcheas)',
            desc: `Toca escalas en corcheas (1→7, 7→1, 3→9) sobre cada compás de "${tune.title}" para interiorizar la armonía.`,
            tempoHint: `${bpm60} BPM`,
            resourceType: 'scales',
            subFilter: '8n'
        },
        {
            id: 'phase2',
            step: 2,
            title: 'Fase 2 · Escalas en Semicorcheas y Resoluciones (11.ª / ♭9 / ♭13)',
            desc: 'Agrega fluidez con escalas de 16 avos (1→9, 3→11, 5→13) aplicando resoluciones armónicas obligatorias.',
            tempoHint: `${bpm75} BPM`,
            resourceType: 'scales',
            subFilter: '16n'
        },
        {
            id: 'phase3',
            step: 3,
            title: 'Fase 3 · Guide Tones y Conexión Melódica con Ritmos A–H',
            desc: 'Conecta las combinaciones más efectivas (3–7, 5–9, 3–13) a través de la forma usando líneas melódicas con los Ritmos A–H.',
            tempoHint: `${bpm75} BPM`,
            resourceType: 'chord-tones',
            subFilter: 'tier-1'
        },
        {
            id: 'phase4',
            step: 4,
            title: 'Fase 4 · Aproximaciones a Notas Objetivo (Tiempos 1, 2, 3 y 4)',
            desc: 'Aplica aproximaciones de 2 notas (SA, CB / DCB / DCA) resolviendo sobre los tonos guía de cada acorde de la forma.',
            tempoHint: `${bpm85} BPM`,
            resourceType: 'approaches',
            subFilter: '2 Notas'
        },
        {
            id: 'phase5',
            step: 5,
            title: 'Fase 5 · Lenguaje Bebop',
            desc: `Aplica escalas hasta la 7.ª, reglas de notas extras, tresillos, Importante Menor y frases 5–4–3–2 sobre "${tune.title}".`,
            tempoHint: `${bpm85} BPM`,
            resourceType: 'bebop',
            subFilter: 'all'
        },
        {
            id: 'phase6',
            step: 6,
            title: 'Fase 6 · Aplicación Integral Aleatoria (Escalas + Comb. + Aprox. + Bebop)',
            desc: `Integra TODOS los recursos estudiados (Escalas, Combinaciones, Aproximaciones y Bebop) de forma orgánica sobre toda la forma de "${tune.title}" (${tune.form}) a tempo real.`,
            tempoHint: `${baseBpm} BPM`,
            resourceType: 'mixed',
            subFilter: 'all'
        }
    ];
}

function renderSelectedBarNotation(container, bar, assignment) {
    if (!container || !bar || !assignment) return;

    const inst = INSTRUMENT_TRANSPOSITIONS[currentInstrument] || INSTRUMENT_TRANSPOSITIONS.C;
    const transposedRoot = transposeChordRoot(bar.root, inst.semitones);
    const writtenScale = SCALE_FORMULAS[bar.scaleType]
        ? buildScale(transposedRoot, SCALE_FORMULAS[bar.scaleType].intervals, 4)
        : null;
    const chordLabel = formatChordName(transposedRoot, bar.symbol, noteNamingMode);

    if (assignment.resourceType === 'bebop' && typeof repLeadSheetCache !== 'undefined' && repLeadSheetCache[bar.globalIndex]) {
        const lsBar = repLeadSheetCache[bar.globalIndex];
        const cleanModelBar = {
            ...lsBar,
            barIndex: 0,
            bar: { ...lsBar.bar, secLabel: '', repeatStart: false, repeatEnd: false, ending: null }
        };
        renderLeadSheetSVG(container, {
            leadSheetBars: [cleanModelBar],
            clef: inst.clef,
            timeSig: '4/4',
            namingMode: noteNamingMode,
            activeBarIndex: 0,
            isPreviewModel: true,
            displayOptions: { showNotes: true, showBeats: true, showIntervals: true, showResource: true, showPlayhead: false }
        });
        const notes = lsBar.events.filter(e => e.type === 'note').map(e => e.concertNote);
        const durs = lsBar.events.filter(e => e.type === 'note').map(e => e.tupletGroup ? '8t' : (e.duration || '8n'));
        return { concertNotes: notes, durations: durs, mode: 'custom' };
    }

    if (assignment.resourceType === 'scales') {
        const ex = CHORD_SCALE_EXERCISES.find(e => e.id === assignment.exerciseId) || CHORD_SCALE_EXERCISES[0];
        const exData = buildChordScaleExercise(bar.root, bar.scaleType, ex, bar.chordType, assignment.resolve11, assignment.resolveB9);
        const writtenNotes = transposeSequenceForInstrument(exData.notes, currentInstrument, writtenScale, transposedRoot);
        renderChordScaleSVG(container, {
            notes: writtenNotes,
            durations: exData.durations,
            subdivision: ex.subdivision,
            chordLabel,
            clef: inst.clef,
            namingMode: noteNamingMode,
            degreeLabels: exData.degreeLabels
        });
        return { concertNotes: exData.notes, durations: exData.durations, mode: 'custom' };
    }

    if (assignment.resourceType === 'chord-tones') {
        const allSeven = getTargetEntries(bar.root, bar.chordType, bar.scaleType, [], true);
        const degMap = {};
        CHORD_TONE_DEGREES.forEach((d, idx) => { if (allSeven[idx]) degMap[d] = allSeven[idx]; });
        const eA = degMap[assignment.degA] || allSeven[1];
        const eB = degMap[assignment.degB] || allSeven[3];
        const rhythm = CHORD_TONE_RHYTHMS[assignment.rhythmKey] || CHORD_TONE_RHYTHMS.half;
        const count = rhythm.events.filter(e => e.type === 'note').length;
        const concertLine = buildConnectingLine(eA.note, eB.note, count, bar.root, bar.scaleType);
        const writtenLine = transposeSequenceForInstrument(concertLine, currentInstrument, writtenScale, transposedRoot);
        const iMap = getChordIntervalMap(bar.chordType, bar.scaleType);
        const lineIntervals = concertLine.map((n, idx, arr) => {
            if (idx === 0) return iMap[assignment.degA] || String(assignment.degA);
            if (idx === arr.length - 1) return iMap[assignment.degB] || String(assignment.degB);
            return getIntervalForNoteOnChord(n, bar.root, bar.chordType, bar.scaleType);
        });

        renderChordToneRhythmSVG(container, {
            mode: 'rhythm',
            notes: writtenLine,
            degreeLabels: [iMap[assignment.degA], iMap[assignment.degB]],
            intervalLabels: lineIntervals,
            rhythmKey: assignment.rhythmKey,
            chordLabel,
            clef: inst.clef,
            namingMode: noteNamingMode
        });

        let playIdx = 0;
        const seq = rhythm.events.map(ev => {
            if (ev.type === 'rest') return { type: 'rest' };
            const isDest = playIdx === count - 1;
            const item = { type: 'note', note: concertLine[playIdx] || concertLine[concertLine.length - 1], noteIndex: playIdx, isTarget: isDest };
            playIdx++;
            return item;
        });
        return { concertNotes: seq, durations: rhythm.events.map(ev => ev.duration), mode: 'custom' };
    }

    // Strict 'blues'
    if (assignment.resourceType === 'blues' && typeof buildBluesResolutionSequence === 'function') {
        const targets = getTargetEntries(bar.root, bar.chordType, bar.scaleType, [], false);
        const entry = targets[assignment.targetIdx] || targets[1] || targets[0];
        const seq = buildBluesResolutionSequence(assignment.bluesResId, entry.note, bar.root, bar.scaleType);
        const writtenAll = transposeSequenceForInstrument([...seq, entry.note], currentInstrument, writtenScale, transposedRoot);
        renderNotationSVG(container, {
            approachNotes: writtenAll.slice(0, -1),
            targetNote: writtenAll[writtenAll.length - 1],
            targetBeat: assignment.beat,
            offBeat: assignment.offBeat,
            chordLabel,
            targetDegreeLabel: entry.degreeLabel,
            clef: inst.clef,
            namingMode: noteNamingMode,
            showNoteLabels: true
        });
        return { approachNotes: seq, targetNote: entry.note, beat: assignment.beat, offBeat: assignment.offBeat, mode: 'approach' };
    }

    // Strict 'approaches'
    const targets = getTargetEntries(bar.root, bar.chordType, bar.scaleType, assignment.comboCode, false);
    const entry = targets[assignment.targetIdx] || targets[0];
    const writtenAll = transposeSequenceForInstrument([...entry.sequence, entry.note], currentInstrument, writtenScale, transposedRoot);
    renderNotationSVG(container, {
        approachNotes: writtenAll.slice(0, -1),
        targetNote: writtenAll[writtenAll.length - 1],
        targetBeat: assignment.beat,
        offBeat: assignment.offBeat,
        chordLabel,
        targetDegreeLabel: entry.degreeLabel,
        clef: inst.clef,
        namingMode: noteNamingMode,
        showNoteLabels: true
    });
    return { approachNotes: entry.sequence, targetNote: entry.note, beat: assignment.beat, offBeat: assignment.offBeat, mode: 'approach' };
}

function renderRepertoireView() {
    const rootEl = document.getElementById('repertoire-view');
    if (!rootEl) return;

    const tunesInStyle = REPERTOIRE_TUNES.filter(t => {
        const matchStyle = t.style === selectedRepStyle;
        const matchQuery = !repSearchQuery ||
            t.title.toLowerCase().includes(repSearchQuery.toLowerCase()) ||
            t.composer.toLowerCase().includes(repSearchQuery.toLowerCase());
        return matchStyle && matchQuery;
    });

    let activeTune = getSelectedTune();
    if (activeTune.style !== selectedRepStyle && tunesInStyle.length > 0 && !repSearchQuery) {
        selectedRepTuneId = tunesInStyle[0].id;
        activeTune = tunesInStyle[0];
        selectedRepBarIndex = 0;
        repBarAssignments = [];
    }

    const flatBars = flattenTuneBars(activeTune);
    repPlaybackOrder = buildPlaybackOrder(flatBars);
    const needsRegen = repBarAssignments.length !== flatBars.length ||
        (repResourceType !== 'mixed' && repBarAssignments[0] && repBarAssignments[0].resourceType !== repResourceType);
    if (needsRegen) {
        repBarAssignments = generateStrictRandomAssignments(activeTune, repResourceType, repResourceSubFilter);
    }
    if (selectedRepBarIndex >= flatBars.length) selectedRepBarIndex = 0;

    const inst = INSTRUMENT_TRANSPOSITIONS[currentInstrument] || INSTRUMENT_TRANSPOSITIONS.C;
    const studyPlan = getGuidedStudyPlan(activeTune);
    const tuneProgress = repStudyProgress[activeTune.id] || {};
    const completedCount = studyPlan.filter(p => tuneProgress[p.id]).length;
    const subFilterOpts = getSubFilterOptions(repResourceType);

    const activeBar = flatBars[selectedRepBarIndex];
    const activeAssign = repBarAssignments[selectedRepBarIndex];
    const origRoot = getTuneOriginalRoot(activeTune);
    const keySuffix = activeTune.key.slice(origRoot.length);
    const currentConcertRoot = transposeChordRoot(origRoot, repTransposeSemitones);
    const activeBpm = getEffectiveRepBpm(activeTune);
    syncRepBpmToTransport(activeBpm);

    const resourceTitleMap = {
        'mixed': 'Integral (Escalas + Combinaciones + Aproximaciones + Blues + Bebop)',
        'scales': 'Escalas de Acorde (estricto)',
        'chord-tones': 'Tonos y 42 Combinaciones (estricto)',
        'approaches': 'Aproximaciones (cambia cada 4 compases)',
        'blues': 'Resoluciones Blues (7 Mayores · 4 Menores)',
        'bebop': 'Lenguaje Bebop (estricto)'
    };

    rootEl.innerHTML = `
        <div class="space-y-4">
            <!-- 1. Selector de Estilo y Temas (oculto en Modo Guiado automático) -->
            <section class="theme-panel rounded-xl p-3 sm:p-4 space-y-3 free-only-selector">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="text-sm sm:text-base font-bold theme-heading">📚 Repertorio de Jazz</span>
                    <input type="search" id="rep-search-input" value="${repSearchQuery}" placeholder="Buscar tema o compositor..." class="p-1.5 px-3 text-xs sm:text-sm theme-select w-full sm:w-60">
                </div>

                <div class="combination-strip" id="rep-style-strip">
                    ${REPERTOIRE_STYLES.map(st => `
                        <button type="button" class="pill-toggle-btn whitespace-nowrap ${st.id === selectedRepStyle ? 'active' : ''}" data-rep-style="${st.id}">
                            ${st.name}
                        </button>
                    `).join('')}
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                    <div class="sm:col-span-1">
                        <label for="rep-tune-select" class="text-xs font-semibold theme-muted block mb-1">Tema seleccionado:</label>
                        <select id="rep-tune-select" class="w-full p-2 text-sm theme-select">
                            ${tunesInStyle.map((t, idx) => `
                                <option value="${t.id}" ${t.id === activeTune.id ? 'selected' : ''}>
                                    ${idx + 1}. ${t.title} — ${t.composer} (${t.key} · ${t.timeSig})
                                </option>
                            `).join('')}
                        </select>
                    </div>
                    <div>
                        <label for="rep-key-select" class="text-xs font-semibold theme-muted block mb-1">Tonalidad del Tema (12 tonos):</label>
                        <select id="rep-key-select" class="w-full p-2 text-sm theme-select">
                            ${ALL_TWELVE_KEYS.map(k => {
                                const origMidi = getMidiFromNoteName(`${origRoot}4`) % 12;
                                const kMidi = getMidiFromNoteName(`${k}4`) % 12;
                                const delta = (kMidi - origMidi + 12) % 12;
                                const isOrig = delta === 0;
                                const label = `${formatNoteName(k, noteNamingMode)}${keySuffix}${isOrig ? ' (Original)' : ''}`;
                                return `<option value="${delta}" ${delta === repTransposeSemitones ? 'selected' : ''}>${label}</option>`;
                            }).join('')}
                        </select>
                    </div>
                    <div>
                        <label class="text-xs font-semibold theme-muted block mb-1">Tempo del Tema (BPM):</label>
                        <div class="flex items-center gap-1">
                            <button type="button" id="rep-bpm-minus" class="beat-btn px-2.5" title="-5 BPM">-5</button>
                            <input type="number" id="rep-bpm-input" min="40" max="260" value="${activeBpm}" class="w-16 p-1.5 text-center text-sm font-bold theme-select">
                            <button type="button" id="rep-bpm-plus" class="beat-btn px-2.5" title="+5 BPM">+5</button>
                            <button type="button" id="rep-bpm-reset" class="beat-btn text-[11px]" title="Restaurar BPM original (${activeTune.tempo})">↺ ${activeTune.tempo}</button>
                        </div>
                    </div>
                </div>

                <div class="flex flex-wrap items-center gap-2 text-xs theme-muted">
                    <span class="px-2.5 py-1 rounded-full border theme-border">Escrito (${inst.short}): <strong class="theme-heading">${formatNoteName(transposeChordRoot(currentConcertRoot, inst.semitones), noteNamingMode)}${keySuffix}</strong></span>
                    <span class="px-2.5 py-1 rounded-full border theme-border">Compás: <strong class="theme-heading">${activeTune.timeSig}</strong></span>
                    <span class="px-2.5 py-1 rounded-full border theme-border">Forma: <strong class="theme-heading">${activeTune.form}</strong></span>
                    <span class="px-2.5 py-1 rounded-full border theme-border">BPM activo: <strong class="theme-heading">${activeBpm} BPM</strong></span>
                </div>
            </section>

            <!-- Barra Sticky de Reproducción SIEMPRE VISIBLE (Base, Count-In, Bucle A-B, Aleatorio, BPM y Grabadora) -->
            <section class="sticky-playback-bar theme-panel rounded-xl p-2.5 sm:p-3 border-2 border-amber-500/40 space-y-2">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex flex-wrap items-center gap-1.5">
                        <button type="button" class="btn ${typeof backingRunning !== 'undefined' && backingRunning ? 'btn-stop' : 'btn-primary'} btn-compact backing-play-btn">
                            ${typeof backingRunning !== 'undefined' && backingRunning ? '⏹️ Detener Base' : '🥁 Base (Acordes+Bajo+Bat.)'}
                        </button>
                        <select class="p-1.5 text-xs theme-select backing-style-select" aria-label="Estilo de base rítmica">
                            <option value="swing" ${typeof backingStyle !== 'undefined' && backingStyle === 'swing' ? 'selected' : ''}>Swing</option>
                            <option value="bossa" ${typeof backingStyle !== 'undefined' && backingStyle === 'bossa' ? 'selected' : ''}>Bossa</option>
                            <option value="waltz" ${typeof backingStyle !== 'undefined' && backingStyle === 'waltz' ? 'selected' : ''}>Vals 3/4</option>
                        </select>
                        <button type="button" id="rep-sticky-randomize-btn" class="btn btn-secondary btn-compact" title="Generar nueva variación aleatoria coherente con el concepto actual">🎲 Aleatorio</button>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">
                        <button type="button" class="pill-toggle-btn ${typeof backingLayers === 'undefined' || backingLayers.chords ? 'active' : ''}" data-backing-layer="chords">🎹 Acordes</button>
                        <button type="button" class="pill-toggle-btn ${typeof backingLayers === 'undefined' || backingLayers.bass ? 'active' : ''}" data-backing-layer="bass">🎸 Bajo</button>
                        <button type="button" class="pill-toggle-btn ${typeof backingLayers === 'undefined' || backingLayers.drums ? 'active' : ''}" data-backing-layer="drums">🥁 Bat.</button>
                        <button type="button" class="pill-toggle-btn ${typeof backingLayers === 'undefined' || backingLayers.melody ? 'active' : ''}" data-backing-layer="melody">${typeof backingLayers === 'undefined' || backingLayers.melody ? '🎷 Guía (ON)' : '🔇 Guía (Mute)'}</button>
                        <button type="button" class="pill-toggle-btn ${typeof backingAlternateBars !== 'undefined' && backingAlternateBars ? 'active' : ''}" data-backing-alternate="1">${typeof backingAlternateBars !== 'undefined' && backingAlternateBars ? '🔁 1 sí / 1 no (ON)' : '🔁 1 sí / 1 no'}</button>
                        <button type="button" class="pill-toggle-btn ${typeof backingGhostCompBars !== 'undefined' && backingGhostCompBars ? 'active' : ''}" data-backing-ghost="1" title="Silencia también el piano en compases alternos (solo Bajo + Batería)">${typeof backingGhostCompBars !== 'undefined' && backingGhostCompBars ? '👻 Fantasma (ON)' : '👻 Fantasma'}</button>
                        <select class="p-1 text-xs theme-select" data-swing-ratio="select" title="Porcentaje de Swing en corcheas">
                            <option value="0.5" ${typeof backingSwingRatio !== 'undefined' && Math.abs(backingSwingRatio - 0.5) < 0.01 ? 'selected' : ''}>Recto 50%</option>
                            <option value="0.6" ${typeof backingSwingRatio === 'undefined' || Math.abs(backingSwingRatio - 0.6) < 0.01 ? 'selected' : ''}>Swing 60%</option>
                            <option value="0.66" ${typeof backingSwingRatio !== 'undefined' && Math.abs(backingSwingRatio - 0.66) < 0.01 ? 'selected' : ''}>Bebop 66%</option>
                        </select>
                    </div>
                </div>
                <div class="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t theme-border text-xs">
                    <div class="flex flex-wrap items-center gap-1.5">
                        <button type="button" class="pill-toggle-btn ${typeof backingCountInEnabled === 'undefined' || backingCountInEnabled ? 'active' : ''}" data-backing-countin="1">${typeof backingCountInEnabled === 'undefined' || backingCountInEnabled ? '🥁 Count-In 4 (ON)' : '🥁 Count-In OFF'}</button>
                        <button type="button" id="rep-loop-set-a" class="pill-toggle-btn" title="Marcar compás activo como inicio A del bucle">Marcar A (#${selectedRepBarIndex + 1})</button>
                        <button type="button" id="rep-loop-set-b" class="pill-toggle-btn" title="Marcar compás activo como fin B del bucle">Marcar B (#${selectedRepBarIndex + 1})</button>
                        <button type="button" id="rep-loop-clear" class="pill-toggle-btn" title="Quitar bucle A–B">✕</button>
                        <span class="font-bold theme-heading px-1.5" data-ab-status="1">${typeof backingLoopA !== 'undefined' && backingLoopA !== null && backingLoopB !== null ? `Loop ${Math.min(backingLoopA, backingLoopB) + 1}–${Math.max(backingLoopA, backingLoopB) + 1}` : (typeof backingLoopA !== 'undefined' && backingLoopA !== null ? `A: #${backingLoopA + 1}` : 'Sin Loop')}</span>
                        <button type="button" id="rep-loop-ramp-btn" class="pill-toggle-btn ${typeof backingAutoRampBpm !== 'undefined' && backingAutoRampBpm ? 'active' : ''}" title="Subir +5 BPM automáticamente cada 2 vueltas del bucle">+5 BPM</button>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">
                        <button type="button" id="rep-export-midi-btn" class="pill-toggle-btn" title="Descargar el Lead Sheet completo (Melodía + Acordes + Bajo) como archivo MIDI (.mid)">🎹 MIDI (.mid)</button>
                        <button type="button" class="pill-toggle-btn" data-practice-rec="1" title="Grabar tu improvisación con el micrófono">${typeof practiceIsRecording !== 'undefined' && practiceIsRecording ? '⏹️ Parar Rec' : '🎙️ Grabar'}</button>
                        <button type="button" class="pill-toggle-btn ${typeof practiceRecUrl !== 'undefined' && practiceRecUrl ? '' : 'hidden'}" data-practice-rec-play="1">🔊 Escucharme</button>
                    </div>
                </div>
            </section>

            <!-- 2. Selector Estricto de Recurso + Aplicación Aleatoria sobre la Forma (oculto en Modo Guiado automático) -->
            <section class="theme-panel rounded-xl p-3 sm:p-4 space-y-3 free-only-selector">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="text-xs sm:text-sm font-bold theme-heading">🎲 Aplicación Aleatoria Estricta sobre la Forma</span>
                    <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/15 theme-heading border theme-border">
                        Modo Estricto: solo ${resourceTitleMap[repResourceType]}
                    </span>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                        <label class="text-[11px] font-semibold theme-muted block mb-1">Recurso Estricto</label>
                        <select id="rep-resource-select" class="w-full p-2 text-xs sm:text-sm theme-select">
                            <option value="mixed" ${repResourceType === 'mixed' ? 'selected' : ''}>🌟 Integral (Escalas + Comb. + Aprox. + Blues + Bebop)</option>
                            <option value="scales" ${repResourceType === 'scales' ? 'selected' : ''}>Solo Escalas de Acorde</option>
                            <option value="chord-tones" ${repResourceType === 'chord-tones' ? 'selected' : ''}>Solo Tonos y 42 Combinaciones</option>
                            <option value="approaches" ${repResourceType === 'approaches' ? 'selected' : ''}>Solo Aproximaciones (cada 4 comp.)</option>
                            <option value="blues" ${repResourceType === 'blues' ? 'selected' : ''}>🎷 Solo Resoluciones Blues</option>
                            <option value="bebop" ${repResourceType === 'bebop' ? 'selected' : ''}>🎺 Solo Lenguaje Bebop</option>
                        </select>
                    </div>
                    <div>
                        <label class="text-[11px] font-semibold theme-muted block mb-1">Filtro del Recurso</label>
                        <select id="rep-subfilter-select" class="w-full p-2 text-xs sm:text-sm theme-select">
                            ${subFilterOpts.map(o => `<option value="${o.value}" ${o.value === repResourceSubFilter ? 'selected' : ''}>${o.label}</option>`).join('')}
                        </select>
                    </div>
                    <div class="flex items-end gap-1.5">
                        <button type="button" id="rep-randomize-btn" class="btn btn-primary btn-compact flex-1">🎲 Aleatorio Estricto</button>
                    </div>
                </div>
            </section>

            <!-- 2B. Calentamiento ii–V–I en los 12 Tonos (Enlace de Tonos Guía 7.ª → 3.ª) -->
            <section class="theme-panel rounded-xl p-3 sm:p-4 space-y-2.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <span class="text-xs sm:text-sm font-bold theme-heading">🎹 Calentamiento Cadencia ii–V–I (12 Tonos · Enlace 7.ª → 3.ª)</span>
                        <p class="text-[11px] theme-muted">Entrena el enlace melódico de tonos guía antes de improvisar sobre "${activeTune.title}".</p>
                    </div>
                    <button type="button" id="rep-iivi-toggle-btn" class="pill-toggle-btn ${repIiViOpen ? 'active' : ''}">
                        ${repIiViOpen ? '▲ Ocultar ii–V–I' : '▼ Practicar ii–V–I'}
                    </button>
                </div>
                ${repIiViOpen ? `
                    <div class="space-y-2 pt-2 border-t theme-border">
                        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div class="flex flex-wrap items-center gap-1.5">
                                <label class="font-semibold theme-muted">Tonalidad:</label>
                                <select id="rep-iivi-key-select" class="p-1 px-2 text-xs font-bold theme-select">
                                    ${ALL_TWELVE_KEYS.map(k => `<option value="${k}" ${k === (repIiViKey || currentConcertRoot) ? 'selected' : ''}>${formatNoteName(k, noteNamingMode)} ${repIiViMinor ? 'Menor' : 'Mayor'}</option>`).join('')}
                                </select>
                                <button type="button" id="rep-iivi-mode-btn" class="pill-toggle-btn ${repIiViMinor ? 'active' : ''}">
                                    ${repIiViMinor ? 'iiø7 – V7 – Im7 (Menor)' : 'ii7 – V7 – Imaj7 (Mayor)'}
                                </button>
                            </div>
                            <button type="button" id="rep-iivi-play-btn" class="btn btn-primary btn-compact">▶️ Escuchar ii–V–I</button>
                        </div>
                        <div class="notation-panel">
                            <div id="rep-iivi-notation-box" class="lead-sheet-wrapper"></div>
                        </div>
                    </div>
                ` : ''}
            </section>

            <!-- 3. Lead Sheet VexFlow (4 compases por sistema) / Cifrado con Barras de Repetición y Casillas -->
            <section class="theme-panel rounded-xl p-3.5 sm:p-5 space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h3 class="text-base sm:text-xl font-bold theme-heading">${activeTune.title}</h3>
                        <p class="text-xs theme-muted">${activeTune.composer} · Instrumento: <strong>${inst.short}</strong> · Partitura de 4 compases por sistema con análisis en tiempo real</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">
                        <button type="button" id="rep-view-leadsheet-btn" class="pill-toggle-btn ${repChartViewMode === 'leadsheet' ? 'active' : ''}">🎼 Lead Sheet (4 comp./línea)</button>
                        <button type="button" id="rep-view-chords-btn" class="pill-toggle-btn ${repChartViewMode === 'chords' ? 'active' : ''}">📋 Cifrado</button>
                    </div>
                </div>

                ${repChartViewMode === 'leadsheet' ? `
                    <!-- Controles para mostrar/ocultar cada guía visual del Lead Sheet -->
                    <div class="flex flex-wrap items-center justify-between gap-2 pt-1 border-t theme-border text-xs">
                        <div class="flex flex-wrap items-center gap-1.5">
                            <span class="font-semibold theme-muted">Mostrar:</span>
                            <button type="button" class="pill-toggle-btn ${repDisplayOptions.showNotes ? 'active' : ''}" data-lead-display="showNotes">Notas</button>
                            <button type="button" class="pill-toggle-btn ${repDisplayOptions.showBeats ? 'active' : ''}" data-lead-display="showBeats">Tiempos</button>
                            <button type="button" class="pill-toggle-btn ${repDisplayOptions.showIntervals ? 'active' : ''}" data-lead-display="showIntervals">Intervalos</button>
                            <button type="button" class="pill-toggle-btn ${repDisplayOptions.showResource ? 'active' : ''}" data-lead-display="showResource">Recurso</button>
                            <button type="button" class="pill-toggle-btn ${repDisplayOptions.showPlayhead ? 'active' : ''}" data-lead-display="showPlayhead">Cursor</button>
                            <span class="mx-0.5 opacity-40">|</span>
                            <button type="button" id="rep-step-prev-btn" class="pill-toggle-btn text-[11px] py-0.5 px-2" title="Retroceder 1 nota (Paso a paso)">⏮ Nota</button>
                            <button type="button" id="rep-step-next-btn" class="pill-toggle-btn text-[11px] py-0.5 px-2" title="Avanzar 1 nota (Paso a paso)">Nota ⏭</button>
                        </div>
                        <span id="rep-live-bar-status" class="text-[11px] theme-muted">Compás activo: <strong class="theme-heading">#${selectedRepBarIndex + 1}</strong> (clic en cualquier compás para iniciar desde ahí)</span>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5 text-[11px] px-2.5 py-1.5 rounded-lg border theme-border bg-amber-500/5">
                        <span class="font-bold theme-heading">🎯 Contenidos aplicados:</span>
                        ${(() => {
                            const hasScales = repBarAssignments.some(a => a.resourceType === 'scales');
                            const hasCombos = repBarAssignments.some(a => a.resourceType === 'chord-tones');
                            const hasAppr = repBarAssignments.some(a => a.resourceType === 'approaches');
                            const hasBlues = repBarAssignments.some(a => a.resourceType === 'blues');
                            const hasBebop = repBarAssignments.some(a => a.resourceType === 'bebop');
                            const chips = [];
                            if (hasScales) chips.push('<span class="px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-700 font-semibold">🎼 Escalas</span>');
                            if (hasCombos) chips.push('<span class="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 font-semibold">🎯 Combinaciones</span>');
                            if (hasAppr) chips.push('<span class="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 font-semibold">⚡ Aproximaciones</span>');
                            if (hasBlues) chips.push('<span class="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 font-semibold">🎷 Res. Blues</span>');
                            if (hasBebop) chips.push('<span class="px-2 py-0.5 rounded-full bg-orange-500/15 text-orange-700 font-semibold">🎺 Bebop</span>');
                            return chips.join('');
                        })()}
                    </div>
                    <div class="flex flex-wrap items-center gap-1 text-[11px] pt-0.5">
                        <span class="font-semibold theme-muted">Regenerar frase (4 comp.):</span>
                        ${Array.from({ length: Math.ceil(flatBars.length / 4) }, (_, pIdx) => `
                            <button type="button" class="pill-toggle-btn text-[11px] py-0.5 px-2" data-rep-regen-phrase="${pIdx}" title="Regenerar solo los compases ${pIdx * 4 + 1}–${Math.min(flatBars.length, pIdx * 4 + 4)}">🎲 F${pIdx + 1}</button>
                        `).join('')}
                    </div>
                    <div class="notation-panel space-y-2">
                        <div id="rep-lead-sheet-container" class="lead-sheet-wrapper"></div>
                    </div>
                    <!-- Visualizador Unificado en Repertorio: Piano / Guitarra / Requinto sincronizado con el compás activo -->
                    <div id="rep-leadsheet-visualizer-card" class="space-y-2 pt-2 border-t theme-border">
                        <div class="piano-container"></div>
                    </div>
                ` : `
                    <div class="rep-chart-grid" id="rep-chart-grid">
                        ${flatBars.map((b, idx) => {
                            const trRoot = transposeChordRoot(b.root, inst.semitones);
                            const chName = formatChordName(trRoot, b.symbol, noteNamingMode);
                            const assign = repBarAssignments[idx];
                            const isActive = idx === selectedRepBarIndex;
                            return `
                                <div class="rep-bar ${isActive ? 'active' : ''} ${b.repeatStart ? 'rep-repeat-start' : ''} ${b.repeatEnd ? 'rep-repeat-end' : ''} ${b.ending ? 'rep-has-ending' : ''}" data-bar-idx="${idx}">
                                    ${b.secLabel ? `<span class="rep-section-letter">${b.secLabel}</span>` : ''}
                                    ${b.isEndingStart ? `<span class="rep-ending-bracket">${b.ending}</span>` : (b.ending ? `<span class="rep-ending-line"></span>` : '')}
                                    <div class="rep-bar-chord">${chName}</div>
                                    <div class="rep-bar-badge">${assign ? assign.badge : ''}</div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                `}
            </section>

            <!-- 4. Modelo Detallado del Recurso Aplicado en el Compás Seleccionado -->
            <section id="rep-bar-preview-card" class="theme-panel rounded-xl p-3.5 sm:p-5 space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h4 class="text-sm sm:text-base font-bold theme-heading">
                            🔍 Modelo del Recurso · Compás ${selectedRepBarIndex + 1} · ${formatChordName(transposeChordRoot(activeBar.root, inst.semitones), activeBar.symbol, noteNamingMode)} · <span class="text-amber-600">${activeAssign.badge}</span>
                        </h4>
                        <p class="text-xs theme-muted">Vista detallada del recurso aplicado (${resourceTitleMap[repResourceType]}). El cursor en tiempo real corre sobre el Lead Sheet superior.</p>
                    </div>
                    <button type="button" id="rep-play-bar-btn" class="btn btn-primary btn-compact secondary-play-btn">▶️ Escuchar Modelo</button>
                </div>
                <div class="notation-panel">
                    <div id="rep-bar-notation" class="notation-svg-wrapper"></div>
                </div>
                <div class="piano-container"></div>
            </section>

            <!-- 5. Plan de Estudio Guiado del Tema (oculto cuando ya estás en el Plan Guiado Global) -->
            <section class="theme-panel rounded-xl p-3.5 sm:p-5 space-y-3 free-only-selector">
                <div class="flex flex-wrap items-center justify-between gap-2 border-b theme-border pb-2.5">
                    <div>
                        <h3 class="text-sm sm:text-base font-bold theme-heading">🎓 Plan de Estudio Guiado para "${activeTune.title}"</h3>
                        <p class="text-xs theme-muted">Ruta progresiva que desemboca en la improvisación sobre toda la forma del tema.</p>
                    </div>
                    <span class="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 border border-emerald-500/30">
                        Progreso: ${completedCount} / ${studyPlan.length} fases
                    </span>
                </div>

                <div class="space-y-2">
                    ${studyPlan.map(phase => {
                        const done = Boolean(tuneProgress[phase.id]);
                        return `
                            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-lg border theme-border ${done ? 'opacity-80' : ''}">
                                <label class="flex items-start gap-2.5 cursor-pointer flex-1">
                                    <input type="checkbox" class="rep-phase-check mt-1 rounded cursor-pointer" data-phase-id="${phase.id}" ${done ? 'checked' : ''}>
                                    <div>
                                        <p class="text-xs sm:text-sm font-bold theme-heading ${done ? 'line-through' : ''}">${phase.title} <span class="text-[11px] font-semibold theme-muted">(${phase.tempoHint})</span></p>
                                        <p class="text-xs theme-muted">${phase.desc}</p>
                                    </div>
                                </label>
                                <button type="button" class="btn btn-secondary btn-compact whitespace-nowrap rep-apply-phase-btn" data-res="${phase.resourceType}" data-sub="${phase.subFilter}">
                                    Aplicar Fase ${phase.step}
                                </button>
                            </div>
                        `;
                    }).join('')}
                </div>
            </section>
        </div>
    `;

    // Build full 4-bars-per-system Lead Sheet FIRST so the detail model always matches the current solo!
    repLeadSheetCache = buildLeadSheetBars(flatBars, repBarAssignments, currentInstrument);

    const previewCard = rootEl.querySelector('#rep-bar-preview-card');
    createPiano(previewCard.querySelector('.piano-container'));
    const playPayload = renderSelectedBarNotation(previewCard.querySelector('#rep-bar-notation'), activeBar, activeAssign);
    if (typeof mountInstrumentVisualizer === 'function' && playPayload) {
        const prevNotes = playPayload.mode === 'approach'
            ? [...(playPayload.approachNotes || []), playPayload.targetNote].filter(Boolean)
            : (playPayload.concertNotes || []).map(x => typeof x === 'string' ? x : x?.note).filter(Boolean);
        mountInstrumentVisualizer(previewCard, {
            concertNotes: prevNotes,
            degreeLabels: [],
            targetNotes: prevNotes.length ? [prevNotes[prevNotes.length - 1]] : []
        });
    }

    const leadSheetEl = rootEl.querySelector('#rep-lead-sheet-container');
    if (leadSheetEl && typeof renderLeadSheetSVG === 'function') {
        renderLeadSheetSVG(leadSheetEl, {
            leadSheetBars: repLeadSheetCache,
            clef: inst.clef,
            timeSig: activeTune.timeSig || '4/4',
            namingMode: noteNamingMode,
            activeBarIndex: selectedRepBarIndex,
            displayOptions: repDisplayOptions,
            onBarClick: (barIdx) => {
                selectedRepBarIndex = barIdx;
                if (typeof backingRunning !== 'undefined' && backingRunning && typeof seekBackingToVisualBar === 'function') {
                    seekBackingToVisualBar(barIdx);
                }
                renderRepertoireView();
            }
        });
    }

    // Unified Piano / Guitar / Requinto visualizer directly under Repertoire Lead Sheet + live bar sync!
    const repVisCard = rootEl.querySelector('#rep-leadsheet-visualizer-card');
    let lastRepVisBar = -1;
    const mountRepVisualizersForBar = (barIdx = 0) => {
        if (!repVisCard || !repLeadSheetCache.length) return;
        const clamped = Math.max(0, Math.min(repLeadSheetCache.length - 1, barIdx));
        if (clamped === lastRepVisBar && repVisCard.querySelector('.piano-key')) return;
        lastRepVisBar = clamped;
        const lsBar = repLeadSheetCache[clamped] || repLeadSheetCache[0];
        const noteEvs = (lsBar.events || []).filter(e => e.type === 'note' && e.concertNote);
        const concertNotes = noteEvs.map(e => e.concertNote);
        const targetNotes = noteEvs.filter(e => e.isTarget).map(e => e.concertNote);
        const degreeLabels = noteEvs.map(e => e.degreeLabel || '');
        const scKey = (lsBar.bar && lsBar.bar.scaleType) || 'mixolydian';
        const chRoot = (lsBar.bar && lsBar.bar.root) || 'C';
        const fullScaleNotes = (typeof SCALE_FORMULAS !== 'undefined' && SCALE_FORMULAS[scKey] && typeof buildScale === 'function')
            ? buildScale(chRoot, SCALE_FORMULAS[scKey].intervals, 4)
            : concertNotes;

        const pEl = repVisCard.querySelector('.piano-container');
        if (pEl && typeof createPiano === 'function') {
            pEl.innerHTML = '';
            createPiano(pEl);
            if (typeof paintPianoHarmonicRoles === 'function') {
                paintPianoHarmonicRoles(pEl, concertNotes, degreeLabels);
            }
        }
        if (typeof mountInstrumentVisualizer === 'function') {
            mountInstrumentVisualizer(repVisCard, {
                concertNotes,
                scaleNotes: fullScaleNotes,
                degreeLabels,
                targetNotes
            });
        }
        const statusEl = document.getElementById('rep-live-bar-status');
        if (statusEl && lsBar.bar) {
            const trR = transposeChordRoot(lsBar.bar.root, inst.semitones);
            statusEl.innerHTML = `Compás activo: <strong class="theme-heading">#${clamped + 1} (${formatChordName(trR, lsBar.bar.symbol, noteNamingMode)})</strong>`;
        }
    };
    const flashRepVisualizerNote = (concertNote, durMs = 300) => {
        if (!repVisCard || !concertNote) return;
        const keyEl = repVisCard.querySelector(`.piano-key[data-note="${concertNote}"]`)
            || repVisCard.querySelector(`.piano-key[data-note-flat="${concertNote}"]`);
        if (keyEl) {
            keyEl.classList.add('key-playing');
            setTimeout(() => keyEl.classList.remove('key-playing'), Math.max(120, durMs));
        }
        if (typeof highlightFretboardNote === 'function') {
            highlightFretboardNote(repVisCard, concertNote, durMs);
        }
    };
    if (typeof window !== 'undefined') {
        window._repSyncVisualizerForBar = mountRepVisualizersForBar;
        window._repFlashVisualizerNote = flashRepVisualizerNote;
    }
    mountRepVisualizersForBar(selectedRepBarIndex);

    // Step-by-Step ("Paso a Paso") note controls across Repertoire Lead Sheet
    const flatRepNotes = [];
    repLeadSheetCache.forEach((lb, bIdx) => {
        (lb.events || []).forEach((ev, evIdx) => {
            if (ev.type === 'note' && ev.concertNote) {
                flatRepNotes.push({
                    barIdx: bIdx,
                    slotVal: ev.startSlot !== undefined ? ev.startSlot : evIdx,
                    concertNote: ev.concertNote
                });
            }
        });
    });
    repStepNoteIdx = -1;
    const triggerRepStep = async (delta) => {
        if (!flatRepNotes.length) return;
        if (typeof backingRunning !== 'undefined' && backingRunning && typeof toggleBackingTrack === 'function') {
            await toggleBackingTrack();
        }
        if (!isAudioReady && typeof initializeAudio === 'function') await initializeAudio();
        if (repStepNoteIdx < 0) {
            const firstInBar = flatRepNotes.findIndex(n => n.barIdx >= selectedRepBarIndex);
            repStepNoteIdx = delta > 0 ? (firstInBar >= 0 ? firstInBar : 0) : flatRepNotes.length - 1;
        } else {
            repStepNoteIdx = (repStepNoteIdx + delta + flatRepNotes.length) % flatRepNotes.length;
        }
        const item = flatRepNotes[repStepNoteIdx];
        selectedRepBarIndex = item.barIdx;
        if (typeof highlightLeadSheetBar === 'function') highlightLeadSheetBar(item.barIdx);
        mountRepVisualizersForBar(item.barIdx);
        if (typeof updateLeadSheetPlayhead === 'function') updateLeadSheetPlayhead(item.barIdx, item.slotVal, 8);
        if (typeof flashLeadSheetNote === 'function') flashLeadSheetNote(item.barIdx, item.slotVal, 480);
        if (typeof triggerLeadNote === 'function') triggerLeadNote(item.concertNote, '4n', undefined, 0.9);
        flashRepVisualizerNote(item.concertNote, 460);
    };
    rootEl.querySelector('#rep-step-prev-btn')?.addEventListener('click', () => triggerRepStep(-1));
    rootEl.querySelector('#rep-step-next-btn')?.addEventListener('click', () => triggerRepStep(1));

    // Build and render optional 4-bar ii-V-I Cadence Warmup (12 keys, guide-tone voice-leading!)
    let iiViLeadBars = [];
    if (repIiViOpen) {
        const cadKey = repIiViKey || currentConcertRoot;
        const iiRoot = transposeChordRoot(cadKey, 2);
        const vRoot = transposeChordRoot(cadKey, 7);
        const cadBars = repIiViMinor
            ? [
                { root: iiRoot, symbol: 'm7b5', chordType: 'm7b5', scaleType: 'locrian', secLabel: 'iiø' },
                { root: vRoot, symbol: '7', chordType: '7', scaleType: 'mixB2B6', secLabel: 'V7' },
                { root: cadKey, symbol: 'm7', chordType: 'm7', scaleType: 'dorian', secLabel: 'Im' },
                { root: cadKey, symbol: 'm7', chordType: 'm7', scaleType: 'dorian', secLabel: '' }
            ]
            : [
                { root: iiRoot, symbol: 'm7', chordType: 'm7', scaleType: 'dorian', secLabel: 'ii7' },
                { root: vRoot, symbol: '7', chordType: '7', scaleType: 'mixolydian', secLabel: 'V7' },
                { root: cadKey, symbol: 'maj7', chordType: 'maj7', scaleType: 'ionian', secLabel: 'IΔ' },
                { root: cadKey, symbol: 'maj7', chordType: 'maj7', scaleType: 'ionian', secLabel: '' }
            ];
        const cadAssigns = [
            { resourceType: 'bebop', bebopTech: 'extras', badge: '7.ª→3.ª' },
            { resourceType: 'bebop', bebopTech: 'impMin', badge: 'V7→I' },
            { resourceType: 'bebop', bebopTech: 'triplets', formulaId: 2, badge: 'Res. I' },
            { resourceType: 'bebop', bebopTech: 'extras', badge: 'Cierre' }
        ];
        iiViLeadBars = buildLeadSheetBars(cadBars, cadAssigns, currentInstrument);
        const iiViBox = rootEl.querySelector('#rep-iivi-notation-box');
        if (iiViBox && typeof renderLeadSheetSVG === 'function') {
            renderLeadSheetSVG(iiViBox, {
                leadSheetBars: iiViLeadBars,
                clef: inst.clef,
                timeSig: '4/4',
                namingMode: noteNamingMode,
                activeBarIndex: 0,
                isPreviewModel: true,
                displayOptions: { showNotes: true, showBeats: true, showIntervals: true, showResource: true, showPlayhead: false }
            });
        }
    }

    rootEl.querySelector('#rep-iivi-toggle-btn')?.addEventListener('click', () => {
        repIiViOpen = !repIiViOpen;
        renderRepertoireView();
    });
    rootEl.querySelector('#rep-iivi-key-select')?.addEventListener('change', e => {
        repIiViKey = e.target.value;
        renderRepertoireView();
    });
    rootEl.querySelector('#rep-iivi-mode-btn')?.addEventListener('click', () => {
        repIiViMinor = !repIiViMinor;
        renderRepertoireView();
    });
    rootEl.querySelector('#rep-iivi-play-btn')?.addEventListener('click', () => {
        if (iiViLeadBars.length && typeof playBebopBars === 'function') {
            playBebopBars(iiViLeadBars, { startBarIdx: 0, bpm: activeBpm });
        }
    });

    rootEl.querySelectorAll('[data-rep-regen-phrase]').forEach(btn => {
        btn.addEventListener('click', () => {
            const pIdx = parseInt(btn.dataset.repRegenPhrase, 10) || 0;
            const constraint = (typeof guidedActive !== 'undefined' && guidedActive && typeof activeGuidedLessonConstraint !== 'undefined')
                ? activeGuidedLessonConstraint
                : null;
            const fresh = generateStrictRandomAssignments(activeTune, repResourceType, repResourceSubFilter, constraint);
            const start = pIdx * 4;
            const end = Math.min(repBarAssignments.length, start + 4);
            for (let i = start; i < end; i++) {
                if (fresh[i]) repBarAssignments[i] = fresh[i];
            }
            renderRepertoireView();
        });
    });

    rootEl.querySelectorAll('[data-backing-ghost]').forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof toggleBackingGhostCompBars === 'function') toggleBackingGhostCompBars();
            renderRepertoireView();
        });
    });
    rootEl.querySelectorAll('[data-swing-ratio]').forEach(sel => {
        sel.addEventListener('change', e => {
            if (typeof setBackingSwingRatio === 'function') setBackingSwingRatio(e.target.value);
        });
    });

    rootEl.querySelectorAll('[data-lead-display]').forEach(btn => {
        btn.addEventListener('click', () => toggleRepDisplayOption(btn.dataset.leadDisplay));
    });

    rootEl.querySelector('#rep-view-leadsheet-btn')?.addEventListener('click', () => {
        repChartViewMode = 'leadsheet';
        renderRepertoireView();
    });
    rootEl.querySelector('#rep-view-chords-btn')?.addEventListener('click', () => {
        repChartViewMode = 'chords';
        renderRepertoireView();
    });

    // Wire style pills
    rootEl.querySelectorAll('[data-rep-style]').forEach(btn => {
        btn.addEventListener('click', () => {
            selectedRepStyle = btn.dataset.repStyle;
            repSearchQuery = '';
            const firstInStyle = REPERTOIRE_TUNES.find(t => t.style === selectedRepStyle);
            if (firstInStyle) selectedRepTuneId = firstInStyle.id;
            selectedRepBarIndex = 0;
            repBarAssignments = [];
            renderRepertoireView();
        });
    });

    // Wire search
    const searchEl = rootEl.querySelector('#rep-search-input');
    if (searchEl) {
        searchEl.addEventListener('input', e => {
            repSearchQuery = e.target.value;
            renderRepertoireView();
            const refreshedInput = document.getElementById('rep-search-input');
            if (refreshedInput) {
                refreshedInput.focus();
                refreshedInput.setSelectionRange(repSearchQuery.length, repSearchQuery.length);
            }
        });
    }

    // Wire tune selector (reset transpose & sync BPM + backing style)
    rootEl.querySelector('#rep-tune-select').addEventListener('change', e => {
        selectedRepTuneId = e.target.value;
        selectedRepBarIndex = 0;
        repTransposeSemitones = 0;
        repCustomBpm = null;
        repBarAssignments = [];
        const newTune = getSelectedTune();
        if (newTune) {
            syncRepBpmToTransport(newTune.tempo);
            if (typeof setBackingStyle === 'function') {
                if (newTune.timeSig === '3/4') setBackingStyle('waltz');
                else if (newTune.style === 'latin') setBackingStyle('bossa');
                else setBackingStyle('swing');
            }
        }
        renderRepertoireView();
    });

    // Wire 12-key tune transposer
    const keySel = rootEl.querySelector('#rep-key-select');
    if (keySel) {
        keySel.addEventListener('change', e => {
            repTransposeSemitones = parseInt(e.target.value, 10) || 0;
            renderRepertoireView();
        });
    }

    // Wire Repertoire BPM controls (-5, input, +5, reset)
    const setNewRepBpm = (val) => {
        const clamped = Math.max(40, Math.min(260, parseInt(val, 10) || activeTune.tempo));
        repCustomBpm = clamped;
        syncRepBpmToTransport(clamped);
        renderRepertoireView();
    };
    rootEl.querySelector('#rep-bpm-minus')?.addEventListener('click', () => setNewRepBpm(activeBpm - 5));
    rootEl.querySelector('#rep-bpm-plus')?.addEventListener('click', () => setNewRepBpm(activeBpm + 5));
    rootEl.querySelector('#rep-bpm-reset')?.addEventListener('click', () => {
        repCustomBpm = null;
        syncRepBpmToTransport(activeTune.tempo);
        renderRepertoireView();
    });
    rootEl.querySelector('#rep-bpm-input')?.addEventListener('change', e => setNewRepBpm(e.target.value));

    // Wire Backing Track controls inside Repertoire
    rootEl.querySelectorAll('.backing-play-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof toggleBackingTrack === 'function') toggleBackingTrack();
        });
    });
    rootEl.querySelectorAll('.backing-style-select').forEach(sel => {
        sel.addEventListener('change', e => {
            if (typeof setBackingStyle === 'function') setBackingStyle(e.target.value);
        });
    });
    rootEl.querySelectorAll('[data-backing-layer]').forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof toggleBackingLayer === 'function') toggleBackingLayer(btn.dataset.backingLayer);
        });
    });
    rootEl.querySelectorAll('[data-backing-alternate]').forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof toggleBackingAlternateBars === 'function') toggleBackingAlternateBars();
        });
    });
    rootEl.querySelectorAll('[data-backing-countin]').forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof toggleBackingCountIn === 'function') toggleBackingCountIn();
        });
    });
    rootEl.querySelector('#rep-loop-set-a')?.addEventListener('click', () => {
        if (typeof setBackingLoopPoint === 'function') setBackingLoopPoint('A', selectedRepBarIndex);
    });
    rootEl.querySelector('#rep-loop-set-b')?.addEventListener('click', () => {
        if (typeof setBackingLoopPoint === 'function') setBackingLoopPoint('B', selectedRepBarIndex);
    });
    rootEl.querySelector('#rep-loop-clear')?.addEventListener('click', () => {
        if (typeof setBackingLoopPoint === 'function') setBackingLoopPoint('clear', null);
    });
    rootEl.querySelector('#rep-loop-ramp-btn')?.addEventListener('click', () => {
        if (typeof toggleBackingAutoRamp === 'function') toggleBackingAutoRamp();
        renderRepertoireView();
    });
    rootEl.querySelector('#rep-export-midi-btn')?.addEventListener('click', () => {
        if (typeof exportLeadSheetToMIDI === 'function') {
            exportLeadSheetToMIDI(repLeadSheetCache, {
                bpm: activeBpm,
                title: activeTune.title,
                filename: `${activeTune.title}-${repResourceType}`,
                playbackOrder: typeof repPlaybackOrder !== 'undefined' ? repPlaybackOrder : null
            });
        }
    });
    rootEl.querySelectorAll('[data-practice-rec]').forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof togglePracticeRecording === 'function') togglePracticeRecording();
        });
    });
    rootEl.querySelectorAll('[data-practice-rec-play]').forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof playPracticeRecording === 'function') playPracticeRecording();
        });
    });

    const doCoherentRandomize = () => {
        const constraint = (typeof guidedActive !== 'undefined' && guidedActive && typeof activeGuidedLessonConstraint !== 'undefined')
            ? activeGuidedLessonConstraint
            : null;
        repBarAssignments = generateStrictRandomAssignments(activeTune, repResourceType, repResourceSubFilter, constraint);
        renderRepertoireView();
    };
    rootEl.querySelector('#rep-sticky-randomize-btn')?.addEventListener('click', doCoherentRandomize);

    // Wire strict resource selector
    rootEl.querySelector('#rep-resource-select').addEventListener('change', e => {
        repResourceType = e.target.value;
        repResourceSubFilter = 'all';
        doCoherentRandomize();
    });

    // Wire sub-filter
    rootEl.querySelector('#rep-subfilter-select').addEventListener('change', e => {
        repResourceSubFilter = e.target.value;
        doCoherentRandomize();
    });

    // Wire randomize button
    rootEl.querySelector('#rep-randomize-btn').addEventListener('click', doCoherentRandomize);

    // Wire clicking bars (also jumps live playback if running!)
    rootEl.querySelectorAll('[data-bar-idx]').forEach(barEl => {
        barEl.addEventListener('click', () => {
            selectedRepBarIndex = parseInt(barEl.dataset.barIdx, 10);
            if (typeof backingRunning !== 'undefined' && backingRunning && typeof seekBackingToVisualBar === 'function') {
                seekBackingToVisualBar(selectedRepBarIndex);
            }
            renderRepertoireView();
        });
    });

    // Wire play single bar
    previewCard.querySelector('#rep-play-bar-btn')?.addEventListener('click', () => {
        playBarPayload(playPayload, previewCard, activeBar);
    });

    // Wire study plan checkboxes
    rootEl.querySelectorAll('.rep-phase-check').forEach(chk => {
        chk.addEventListener('change', e => {
            if (!repStudyProgress[activeTune.id]) repStudyProgress[activeTune.id] = {};
            repStudyProgress[activeTune.id][e.target.dataset.phaseId] = e.target.checked;
            saveStudyProgress();
            renderRepertoireView();
        });
    });

    // Wire Apply Phase buttons (strictly locks the phase's resource & sub-filter!)
    rootEl.querySelectorAll('.rep-apply-phase-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            repResourceType = btn.dataset.res;
            repResourceSubFilter = btn.dataset.sub;
            repBarAssignments = generateStrictRandomAssignments(activeTune, repResourceType, repResourceSubFilter);
            selectedRepBarIndex = 0;
            renderRepertoireView();
            document.getElementById('rep-chart-grid')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
    });
}

async function playBarPayload(payload, card, bar) {
    if (!payload || !card || !bar) return;
    if (payload.mode === 'approach') {
        card.dataset.chordType = bar.chordType;
        await playSequence(payload.approachNotes, payload.targetNote, card, bar.root, {
            targetBeat: payload.beat,
            offBeat: payload.offBeat,
            namingMode: noteNamingMode,
            syncToMetronome: false
        });
    } else {
        await playCustomPattern(payload.concertNotes, payload.durations, card, bar.root, bar.chordType);
    }
}
