// --- CORE MUSIC THEORY, TRANSPOSITION, NAMING & RHYTHMIC PLACEMENT ---

function getMidiFromNoteName(noteName) {
    const match = /^([A-G])(#|b)?(-?\d+)$/.exec(noteName);
    if (!match) return 60;
    const name = match[1] + (match[2] || '');
    const oct = parseInt(match[3], 10);
    let midi = MIDI_TO_SHARP.indexOf(name);
    if (midi === -1) midi = MIDI_TO_FLAT.indexOf(name);
    return midi + (oct + 1) * 12;
}

function getNoteWithOctave(midi, scale, direction = null) {
    const normalizedMod = ((midi % 12) + 12) % 12;
    const matchingScaleNote = scale.find(note => ((getMidiFromNoteName(note) % 12) + 12) % 12 === normalizedMod);
    const octave = Math.floor(midi / 12) - 1;
    if (matchingScaleNote) {
        return `${matchingScaleNote.slice(0, -1)}${octave}`;
    }
    const noteSet = direction === '#'
        ? MIDI_TO_SHARP
        : direction === 'b'
            ? MIDI_TO_FLAT
            : (currentTonality === 'b' ? MIDI_TO_FLAT : MIDI_TO_SHARP);
    return `${noteSet[normalizedMod]}${octave}`;
}

/**
 * Returns '#' or 'b' accidental preference for a given chord root note (and optional scale/chord type).
 */
function getAccidentalPreferenceForRoot(rootNote, scaleOrChord = '') {
    if (rootNote.includes('b') || rootNote === 'F') return 'b';
    if (rootNote === 'C' && /mix|dor|aeol|phryg|loc|alt|min|7|b/i.test(scaleOrChord)) return 'b';
    if (rootNote.includes('#') || ['G', 'D', 'A', 'E', 'B'].includes(rootNote)) {
        // Minor/flat scales on G, D, A still prefer flats for b3/b6/b7
        if (/dor|aeol|phryg|loc|alt|min/i.test(scaleOrChord) && ['G', 'D', 'C'].includes(rootNote)) return 'b';
        return '#';
    }
    return currentTonality === 'b' ? 'b' : '#';
}

/**
 * Spells a MIDI note coherently with a root & scale (e.g. C7 ALWAYS spells Bb, NEVER A#;
 * descending chromatic passing tones use flats, ascending use sharps).
 */
function spellNoteForScale(midi, rootNote, scaleKey = 'mixolydian', chromaticDir = 'b') {
    const formula = (typeof SCALE_FORMULAS !== 'undefined' && SCALE_FORMULAS[scaleKey])
        ? SCALE_FORMULAS[scaleKey].intervals
        : [0, 2, 4, 5, 7, 9, 10];
    const diatonicScale = buildScale(rootNote, formula, 4);
    const dir = chromaticDir || getAccidentalPreferenceForRoot(rootNote, scaleKey);
    return getNoteWithOctave(midi, diatonicScale, dir);
}

/**
 * Builds an ascending 7-note scale starting from rootNoteName in startOctave (default 4)
 * with strictly correct 7-letter diatonic spelling (never repeating or skipping letters).
 */
function buildScale(rootNoteName, intervals, startOctave = 4) {
    const rootMidi = getMidiFromNoteName(`${rootNoteName}${startOctave}`);
    const rootLetter = rootNoteName.charAt(0);
    const rootLetterIndex = NOTE_LETTERS.indexOf(rootLetter);
    const pref = getAccidentalPreferenceForRoot(rootNoteName);

    return intervals.map((interval, i) => {
        const targetMidi = rootMidi + interval;
        const normalizedMod = ((targetMidi % 12) + 12) % 12;
        const targetLetter = NOTE_LETTERS[(rootLetterIndex + i) % 7];
        const noteSet = pref === 'b' ? MIDI_TO_FLAT : MIDI_TO_SHARP;
        let correctName = noteSet[normalizedMod];

        for (const name of [MIDI_TO_SHARP[normalizedMod], MIDI_TO_FLAT[normalizedMod]]) {
            if (name.charAt(0) === targetLetter) {
                correctName = name;
                break;
            }
        }
        const octave = Math.floor(targetMidi / 12) - 1;
        return `${correctName}${octave}`;
    });
}

function spellChromaticApproach(midi, direction) {
    const normalizedMod = ((midi % 12) + 12) % 12;
    const octave = Math.floor(midi / 12) - 1;
    const noteSet = direction === '#' ? MIDI_TO_SHARP : MIDI_TO_FLAT;
    return `${noteSet[normalizedMod]}${octave}`;
}

function getApproachSequence(combinationCode, targetNote, scale) {
    const targetMidi = getMidiFromNoteName(targetNote);
    const scaleMidi = scale.map(getMidiFromNoteName).sort((a, b) => a - b);
    const sequence = [];

    const getDiatonic = (startMidi, direction) => {
        if (direction > 0) {
            return scaleMidi.find(m => m > startMidi) || (scaleMidi[0] + 12);
        }
        return scaleMidi.slice().reverse().find(m => m < startMidi) || (scaleMidi[scaleMidi.length - 1] - 12);
    };

    for (const op of combinationCode) {
        switch (op) {
            case 'CB':
                // Chromatic approach UPWARD -> strictly '#' (e.g., F# -> G, G# -> A)
                sequence.push(spellChromaticApproach(targetMidi - 1, '#'));
                break;
            case 'CA':
                // Chromatic approach DOWNWARD -> strictly 'b' (e.g., Ab -> G, Gb -> F)
                sequence.push(spellChromaticApproach(targetMidi + 1, 'b'));
                break;
            case 'WB':
                sequence.push(getNoteWithOctave(targetMidi - 2, scale, '#'));
                break;
            case 'WA':
                sequence.push(getNoteWithOctave(targetMidi + 2, scale, 'b'));
                break;
            case 'SB': {
                // Scale Below: strictly 1 semitone or 1 whole tone below target (never 3+ semitones!)
                const prevDia = getDiatonic(targetMidi, -1);
                const sbMidi = (targetMidi - prevDia > 2) ? (targetMidi - 2) : prevDia;
                sequence.push(getNoteWithOctave(sbMidi, scale, '#'));
                break;
            }
            case 'SA': {
                // Scale Above: strictly 1 semitone or 1 whole tone above target (e.g. B -> G# -> A, NEVER C -> G# -> A!)
                const nextDia = getDiatonic(targetMidi, 1);
                const saMidi = (nextDia - targetMidi > 2) ? (targetMidi + 2) : nextDia;
                sequence.push(getNoteWithOctave(saMidi, scale, 'b'));
                break;
            }
            case 'DCB':
                // Double Chromatic UPWARD -> strictly '#'
                sequence.push(
                    spellChromaticApproach(targetMidi - 2, '#'),
                    spellChromaticApproach(targetMidi - 1, '#')
                );
                break;
            case 'DCA':
                // Double Chromatic DOWNWARD -> strictly 'b'
                sequence.push(
                    spellChromaticApproach(targetMidi + 2, 'b'),
                    spellChromaticApproach(targetMidi + 1, 'b')
                );
                break;
        }
    }
    return sequence;
}

/**
 * Formats a note name (e.g. 'Bb4', 'C#', 'F4') into American (C, D, E) or Latin (Do, Re, Mi).
 */
function formatNoteName(noteStr, namingMode = 'american', includeOctave = false) {
    const match = /^([A-G])(#|b)?(-?\d+)?$/.exec(noteStr);
    if (!match) return noteStr;
    const letter = match[1];
    const acc = match[2] || '';
    const octave = match[3] || '';
    const prettyAcc = acc === 'b' ? '♭' : acc === '#' ? '♯' : '';
    const base = namingMode === 'latin' ? (LATIN_NOTE_MAP[letter] || letter) : letter;
    return `${base}${prettyAcc}${includeOctave ? octave : ''}`;
}

function formatChordName(rootNote, chordSymbol, namingMode = 'american') {
    return `${formatNoteName(rootNote, namingMode, false)}${chordSymbol}`;
}

/**
 * Transposes a note string by `semitones` (for Bb, Eb, or Bass clef display),
 * respecting an optional accidental preference ('#' or 'b') for clean written notation.
 */
function transposeNoteName(noteName, semitones, accidentalPref = null) {
    if (!semitones) return noteName;
    const midi = getMidiFromNoteName(noteName) + semitones;
    const normalizedMod = ((midi % 12) + 12) % 12;
    const octave = Math.floor(midi / 12) - 1;
    const prefersFlat = accidentalPref
        ? accidentalPref === 'b'
        : (noteName.includes('b') || currentTonality === 'b');
    const noteSet = prefersFlat ? MIDI_TO_FLAT : MIDI_TO_SHARP;
    return `${noteSet[normalizedMod]}${octave}`;
}

function transposeChordRoot(rootNote, semitones) {
    if (!semitones) return rootNote;
    const midi = getMidiFromNoteName(`${rootNote}4`) + semitones;
    const mod = ((midi % 12) + 12) % 12;
    // Standard jazz key spelling for written chord roots (prefer Bb, Eb, Ab, Db, Gb over A#, D#, G#, C#, F# except F#)
    const standardJazzRoots = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
    return standardJazzRoots[mod];
}

/**
 * Transposes a sequence of concert-pitch notes for the given instrument AND guarantees
 * every written note stays strictly inside the playable range of the instrument
 * (e.g. written Bb3 [MIDI 58] to F6 [MIDI 89] for Bb and Eb saxophones).
 * Optional `writtenScale` ensures every diatonic note uses the exact written-key spelling!
 */
function getInstrumentRangeBounds(instrumentKey, saxRegister = 'standard') {
    const inst = INSTRUMENT_TRANSPOSITIONS[instrumentKey] || INSTRUMENT_TRANSPOSITIONS.C;
    if ((instrumentKey === 'Bb' || instrumentKey === 'Eb') && typeof SAX_REGISTERS !== 'undefined' && SAX_REGISTERS[saxRegister]) {
        return {
            minMidi: SAX_REGISTERS[saxRegister].minMidi,
            maxMidi: SAX_REGISTERS[saxRegister].maxMidi
        };
    }
    return {
        minMidi: inst.minMidi ?? 48,
        maxMidi: inst.maxMidi ?? 89
    };
}

function transposeSequenceForInstrument(concertNotes, instrumentKey, writtenScale = null, writtenRoot = null, saxRegister = null) {
    const inst = INSTRUMENT_TRANSPOSITIONS[instrumentKey] || INSTRUMENT_TRANSPOSITIONS.C;
    const pref = writtenRoot ? getAccidentalPreferenceForRoot(writtenRoot) : null;
    const activeReg = saxRegister || (typeof currentSaxRegister !== 'undefined' ? currentSaxRegister : 'standard');
    const { minMidi: minAllowed, maxMidi: maxAllowed } = getInstrumentRangeBounds(instrumentKey, activeReg);

    const spellMidi = (midi, fallbackNote) => {
        const mod = ((midi % 12) + 12) % 12;
        const octave = Math.floor(midi / 12) - 1;
        // When Concert C (no transposition), preserve exact already-computed spelling (e.g. D7 -> F#, E -> G#, CB -> #, CA -> b)
        if (inst.semitones === 0 && fallbackNote && /^([A-G][#b]?)(-?\d+)$/.test(fallbackNote)) {
            const pitchName = fallbackNote.replace(/-?\d+$/, '');
            if (((getMidiFromNoteName(`${pitchName}4`) % 12) + 12) % 12 === mod) {
                return `${pitchName}${octave}`;
            }
        }
        if (writtenScale && writtenScale.length) {
            const match = writtenScale.find(sn => ((getMidiFromNoteName(sn) % 12) + 12) % 12 === mod);
            if (match) {
                return `${match.slice(0, -1)}${octave}`;
            }
        }
        // Preserve sharp/flat resolution direction on chromatic non-scale tones
        const notePref = fallbackNote.includes('#')
            ? '#'
            : fallbackNote.includes('b')
                ? 'b'
                : (pref || (currentTonality === 'b' ? 'b' : '#'));
        const set = notePref === 'b' ? MIDI_TO_FLAT : MIDI_TO_SHARP;
        return `${set[mod]}${octave}`;
    };

    let writtenMidis = concertNotes.map(n => getMidiFromNoteName(n) + inst.semitones);
    if (!writtenMidis.length) return [];

    // Shift whole phrase by octaves first to preserve melodic contour
    let min = Math.min(...writtenMidis);
    let max = Math.max(...writtenMidis);
    let octaveShift = 0;
    while (min + octaveShift < minAllowed && max + octaveShift + 12 <= maxAllowed) {
        octaveShift += 12;
    }
    while (max + octaveShift > maxAllowed && min + octaveShift - 12 >= minAllowed) {
        octaveShift -= 12;
    }
    if (octaveShift !== 0) {
        writtenMidis = writtenMidis.map(m => m + octaveShift);
    }

    // Final safety per-note octave clamp so NO note can ever leave instrument range
    return writtenMidis.map((m, idx) => {
        let clamped = m;
        while (clamped < minAllowed) clamped += 12;
        while (clamped > maxAllowed) clamped -= 12;
        return spellMidi(clamped, concertNotes[idx]);
    });
}

/**
 * Returns true when the chord + scale contains a natural 11th (perfect 4th = 5 semitones)
 * over a major 3rd (4 semitones), where Bergonzi teaches resolving the 11th to 3 or 5.
 */
function chordRequires11thResolution(chordKey, scaleKey) {
    const chord = CHORD_FORMULAS[chordKey];
    const scale = SCALE_FORMULAS[scaleKey];
    if (!chord || !scale) return false;
    const hasMajorThird = chord.intervals.includes(4);
    const hasNatural11 = scale.intervals[3] === 5;
    return hasMajorThird && hasNatural11;
}

/**
 * Generates the exact note sequence, durations, and degree labels for a Chord Scale exercise,
 * applying Bergonzi's 11th resolutions automatically on Major/Dominant chords with natural 11:
 *  - 3->11 (16th): resolves 11 -> 5 -> 3 on beat 3 (16th, 16th, 8th) + quarter rest
 *  - 11->3 (16th): descends from 11 resolving straight into 3 on beat 3 + quarter rest
 *  - 5->11 (8th):  resolves 11 -> 3 or 11 -> 5 on beat 4& (8 eighth notes total)
 *  - 11->5 (8th):  starts 11 -> 3 descending to 5 on beat 4 (6 eighths + quarter)
 */
function buildChordScaleExercise(rootNoteName, scaleKey, exercise, chordKey = '7', resolve11Target = '3', resolveB9Target = '1') {
    const scaleFormula = SCALE_FORMULAS[scaleKey];
    if (!scaleFormula) return { notes: [], durations: [], degreeLabels: [], has11Resolution: false };

    const multiOctaveScale = [
        ...buildScale(rootNoteName, scaleFormula.intervals, 4),
        ...buildScale(rootNoteName, scaleFormula.intervals, 5),
        ...buildScale(rootNoteName, scaleFormula.intervals, 6)
    ];

    const needs11Res = chordRequires11thResolution(chordKey, scaleKey);
    const hasFlat9OnMinor = chordKey === 'm7' && scaleFormula.intervals[1] === 1; // Phrygian b9
    const hasFlat13OnMinor = chordKey === 'm7' && scaleFormula.intervals[5] === 8; // Aeolian/Phrygian b13
    const noteAtDeg = (deg) => multiOctaveScale[deg - 1];

    // Exact intervallic label for any 1-based scale degree (1..14) using the scale's official degrees
    const labelForDeg = (deg) => {
        const scaleIdx = (deg - 1) % 7;
        const isUpper = deg >= 8;
        if (scaleFormula.degrees && scaleFormula.degrees[scaleIdx]) {
            const raw = scaleFormula.degrees[scaleIdx];
            if (isUpper && scaleIdx === 1) return raw.replace('2', '9');
            if (isUpper && scaleIdx === 3) return raw.replace('4', '11');
            if (isUpper && scaleIdx === 5) return raw.replace('6', '13');
            return raw;
        }
        const semitones = scaleFormula.intervals[scaleIdx];
        const base = scaleIdx + 1;
        const displayDeg = (isUpper && (base === 2 || base === 4 || base === 6)) ? (base + 7) : base;
        return getIntervalLabel(semitones, displayDeg);
    };

    // Special b9 resolution on Phrygian minor chords (Bergonzi p. 22: b9 -> 1 or b9 -> b3)
    if (hasFlat9OnMinor && (exercise.id === '1-9' || exercise.id === '3-9')) {
        const is16th = exercise.subdivision === '16n';
        const resDeg = resolveB9Target === '3' ? 10 : 8; // b3 (10) or root (8)
        const resLabel = resolveB9Target === '3' ? '♭3' : '1';
        if (is16th) {
            // 1,b2,b3,4 | 5,b6,b7,1 | b9(16), res(8+16 -> 8th) | rest(4n)
            const degs = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, resDeg];
            const labels = ['1', '♭2', '♭3', '4', '5', '♭6', '♭7', '1', '♭9', '♭3', resLabel];
            const durations = ['16n', '16n', '16n', '16n', '16n', '16n', '16n', '16n', '16n', '16n', '8n'];
            return {
                notes: degs.map(noteAtDeg),
                durations,
                degreeLabels: labels,
                has11Resolution: true,
                resolutionType: 'b9',
                resolutionNote: `Resolución ♭9 → ${resLabel} en acorde menor frigio (pág. 22)`
            };
        } else {
            // 3-9 in 8th notes: 3,4,5,b6 | b7,1,b9, (1 or b3)
            const degs = [3, 4, 5, 6, 7, 8, 9, resDeg];
            const labels = ['♭3', '4', '5', '♭6', '♭7', '1', '♭9', resLabel];
            const durations = ['8n', '8n', '8n', '8n', '8n', '8n', '8n', '8n'];
            return {
                notes: degs.map(noteAtDeg),
                durations,
                degreeLabels: labels,
                has11Resolution: true,
                resolutionType: 'b9',
                resolutionNote: `Resolución ♭9 → ${resLabel} en acorde menor frigio (pág. 22)`
            };
        }
    }

    // Special b13 resolution on Aeolian/Phrygian minor chords in 5->13 (Bergonzi p. 22: b13 -> b7 -> 5)
    if (hasFlat13OnMinor && exercise.id === '5-13') {
        const degs = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 12];
        const labels = ['5', '♭6', '♭7', '1', '9', '♭3', '11', '5', '♭13', '♭7', '5'];
        const durations = ['16n', '16n', '16n', '16n', '16n', '16n', '16n', '16n', '16n', '16n', '8n'];
        return {
            notes: degs.map(noteAtDeg),
            durations,
            degreeLabels: labels,
            has11Resolution: true,
            resolutionType: 'b13',
            resolutionNote: 'Resolución ♭13 → ♭7 → 5 en acorde menor eólico/frigio (pág. 22)'
        };
    }

    // Special 11th resolution patterns (Bergonzi pp. 14 & 16) with exact intervallic labels
    if (needs11Res && exercise.id === '3-11') {
        const degs = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 10];
        const durations = ['16n', '16n', '16n', '16n', '16n', '16n', '16n', '16n', '16n', '16n', '8n'];
        return {
            notes: degs.map(noteAtDeg),
            durations,
            degreeLabels: degs.map(labelForDeg),
            has11Resolution: true,
            resolutionNote: 'Resolución 11 → 5 → 3 (acorde mayor/dominante)'
        };
    }

    if (needs11Res && exercise.id === '11-3') {
        const degs = [11, 10, 9, 8, 7, 6, 5, 4, 3];
        const durations = ['16n', '16n', '16n', '16n', '16n', '16n', '16n', '16n', '4n'];
        return {
            notes: degs.map(noteAtDeg),
            durations,
            degreeLabels: degs.map(labelForDeg),
            has11Resolution: true,
            resolutionNote: 'Resolución directa 11 → 3 al descender'
        };
    }

    if (needs11Res && exercise.id === '5-11') {
        const targetDeg = resolve11Target === '5' ? 12 : 10;
        const targetLabel = resolve11Target === '5' ? '5' : '3';
        const degs = [5, 6, 7, 8, 9, 10, 11, targetDeg];
        const durations = ['8n', '8n', '8n', '8n', '8n', '8n', '8n', '8n'];
        return {
            notes: degs.map(noteAtDeg),
            durations,
            degreeLabels: degs.map(labelForDeg),
            has11Resolution: true,
            resolutionNote: `Resolución 11 → ${targetLabel} en el tiempo & del 4`
        };
    }

    if (needs11Res && exercise.id === '11-5') {
        const degs = [11, 10, 9, 8, 7, 6, 5];
        const durations = ['8n', '8n', '8n', '8n', '8n', '8n', '4n'];
        return {
            notes: degs.map(noteAtDeg),
            durations,
            degreeLabels: degs.map(labelForDeg),
            has11Resolution: true,
            resolutionNote: 'La 11.ª inicial resuelve directamente a la 3.ª'
        };
    }

    // Standard ascending / descending chord scale with exact intervallic distance labels (♭ / ♯)
    const startIdx = exercise.startDeg - 1;
    const notes = [];
    const degreeLabels = [];
    const durations = [];

    for (let i = 0; i < exercise.noteCount; i++) {
        const idx = exercise.dir === 'up' ? (startIdx + i) : (startIdx - i);
        notes.push(multiOctaveScale[idx]);
        degreeLabels.push(labelForDeg(idx + 1));
        durations.push(i === exercise.noteCount - 1 ? '4n' : exercise.subdivision);
    }

    return {
        notes,
        durations,
        degreeLabels,
        has11Resolution: false,
        resolutionNote: ''
    };
}

/**
 * Returns the exact intervallic distance label (with ♭ / ♯) for a scale degree
 * given its semitone distance from the root (mod 12) and diatonic degree number (1..13).
 */
function getIntervalLabel(semitones, degreeNum) {
    const mod = ((semitones % 12) + 12) % 12;
    const isUpper = degreeNum >= 9;
    const baseDeg = isUpper ? (degreeNum - 7) : degreeNum; // 9->2, 11->4, 13->6

    if (baseDeg === 1) return '1';
    if (baseDeg === 2) {
        const d = isUpper ? '9' : '2';
        if (mod === 1) return `♭${d}`;
        if (mod === 3) return `♯${d}`;
        return d;
    }
    if (baseDeg === 3) {
        if (mod === 3) return '♭3';
        if (mod === 2) return '♭♭3';
        return '3';
    }
    if (baseDeg === 4) {
        const d = isUpper ? '11' : '4';
        if (mod === 6) return `♯${d}`;
        if (mod === 4) return `♭${d}`;
        return d;
    }
    if (baseDeg === 5) {
        if (mod === 6) return '♭5';
        if (mod === 8) return '♯5';
        return '5';
    }
    if (baseDeg === 6) {
        const d = isUpper ? '13' : '6';
        if (mod === 8) return `♭${d}`;
        if (mod === 10) return `♯${d}`;
        return d;
    }
    if (baseDeg === 7) {
        if (mod === 10) return '♭7';
        if (mod === 9) return '♭♭7';
        return '7';
    }
    return String(degreeNum);
}

/**
 * Returns a map of chord-tone degree numbers (1, 3, 5, 7, 9, 11, 13) to their exact
 * intervallic distance labels (e.g. ♭3, ♭5, ♭7, ♭9, ♯11, ♭13) for a given chord + scale.
 */
function getChordIntervalMap(chordKey, scaleKey) {
    const scale = SCALE_FORMULAS[scaleKey] || SCALE_FORMULAS.ionian;
    if (scaleKey === 'altered') {
        return { 1: '1', 3: '3', 5: '♭5', 7: '♭7', 9: '♭9', 11: '♯11', 13: '♭13' };
    }
    if (scaleKey === 'mixB2S2B6') {
        return { 1: '1', 3: '3', 5: '5', 7: '♭7', 9: '♭9', 11: '♯9', 13: '♭13' };
    }
    const degs = scale.degrees || ['1', '2', '3', '4', '5', '6', '7'];
    const toUpper = (d, upperNum) => d.replace(/[246]/, String(upperNum));
    return {
        1: '1',
        3: getIntervalLabel(scale.intervals[2], 3),
        5: getIntervalLabel(scale.intervals[4], 5),
        7: getIntervalLabel(scale.intervals[6], 7),
        9: toUpper(degs[1] || '2', 9),
        11: toUpper(degs[3] || '4', 11),
        13: toUpper(degs[5] || '6', 13)
    };
}

/**
 * Computes chord tone targets (T1, T3, T5, T7) and optional upper tensions (T9, T11/#11, T13/b13)
 * with exact intervallic distance labels (♭ / ♯).
 */
function getTargetEntries(rootNoteName, chordKey, scaleKey, combinationCode, includeTensions = false) {
    const scaleFormula = SCALE_FORMULAS[scaleKey];
    if (!scaleFormula) return [];

    const fullScale = buildScale(rootNoteName, scaleFormula.intervals, 4);
    const upperScale = buildScale(rootNoteName, scaleFormula.intervals, 5);
    const extendedScale = [2, 3, 4, 5, 6].flatMap(oct =>
        buildScale(rootNoteName, scaleFormula.intervals, oct)
    );

    const intervalMap = getChordIntervalMap(chordKey, scaleKey);
    const entries = [];

    // Altered & Mix b2#2b6 have their major 3rd at scale index 3 (after 1, b2, #2), not index 2!
    const chordToneSlots = (scaleKey === 'altered' || scaleKey === 'mixB2S2B6')
        ? [
            { scaleIdx: 0, deg: 1 },
            { scaleIdx: 3, deg: 3 },
            { scaleIdx: 4, deg: 5 },
            { scaleIdx: 6, deg: 7 }
        ]
        : [
            { scaleIdx: 0, deg: 1 },
            { scaleIdx: 2, deg: 3 },
            { scaleIdx: 4, deg: 5 },
            { scaleIdx: 6, deg: 7 }
        ];

    const rootMidi4 = getMidiFromNoteName(`${rootNoteName}4`);
    const pref = getAccidentalPreferenceForRoot(rootNoteName, chordKey === '7' ? 'mixolydian' : scaleKey);

    // Basic chord tones: 1, 3, 5, 7
    chordToneSlots.forEach(({ scaleIdx, deg }) => {
        let note = fullScale[scaleIdx];
        // For Altered / Mix b2#2b6 major 3rd, ensure proper chord-3rd spelling (e.g. A7 -> C#, not Db!)
        if ((scaleKey === 'altered' || scaleKey === 'mixB2S2B6') && deg === 3) {
            const thirdMidi = rootMidi4 + 4;
            const mod = ((thirdMidi % 12) + 12) % 12;
            const oct = Math.floor(thirdMidi / 12) - 1;
            const set = pref === '#' ? MIDI_TO_SHARP : MIDI_TO_FLAT;
            note = `${set[mod]}${oct}`;
        }
        entries.push({
            note,
            degreeNum: deg,
            intervalLabel: intervalMap[deg],
            degreeLabel: `T${intervalMap[deg]}`,
            isTension: false,
            sequence: getApproachSequence(combinationCode, note, extendedScale)
        });
    });

    // Optional upper tensions: 9, 11, 13
    if (includeTensions) {
        const tensionSlots = scaleKey === 'altered'
            ? [
                { scaleIdx: 1, deg: 9 },  // b9
                { scaleIdx: 4, deg: 11 }, // #11 / b5
                { scaleIdx: 5, deg: 13 }  // b13
            ]
            : scaleKey === 'mixB2S2B6'
                ? [
                    { scaleIdx: 1, deg: 9 },  // b9
                    { scaleIdx: 2, deg: 11 }, // #9
                    { scaleIdx: 5, deg: 13 }  // b13
                ]
                : [
                    { scaleIdx: 1, deg: 9 },
                    { scaleIdx: 3, deg: 11 },
                    { scaleIdx: 5, deg: 13 }
                ];

        tensionSlots.forEach(({ scaleIdx, deg }) => {
            const note = upperScale[scaleIdx];
            entries.push({
                note,
                degreeNum: deg,
                intervalLabel: intervalMap[deg],
                degreeLabel: `T${intervalMap[deg]}`,
                isTension: true,
                sequence: getApproachSequence(combinationCode, note, extendedScale)
            });
        });
    }

    return entries;
}

/**
 * Splits a range of eighth-note slots [startSlot, endSlot) within a 4/4 measure (0..8)
 * into proper standard rests (half, quarter, eighth), never crossing the middle of the bar (slot 4).
 */
function buildRestsForRange(startSlot, endSlot) {
    const rests = [];
    let pos = startSlot;

    while (pos < endSlot) {
        const remaining = endSlot - pos;

        // Half rest only allowed on beats 1-2 (slot 0..4) or beats 3-4 (slot 4..8)
        if ((pos === 0 || pos === 4) && remaining >= 4) {
            rests.push({ type: 'rest', duration: '2n', startSlot: pos, slots: 4 });
            pos += 4;
        } else if (pos % 2 === 0 && remaining >= 2) {
            rests.push({ type: 'rest', duration: '4n', startSlot: pos, slots: 2 });
            pos += 2;
        } else {
            rests.push({ type: 'rest', duration: '8n', startSlot: pos, slots: 1 });
            pos += 1;
        }
    }

    return rests;
}

/**
 * Builds 1 or 2 measures in 4/4 time so that the approach notes (eighth notes)
 * resolve onto the target note landing on targetBeat (1, 2, 3, or 4), either
 * on the beat (offBeat = false) or off the beat (offBeat = true, with tie).
 */
function buildRhythmicMeasures(approachNotes, targetNote, targetBeat, offBeat = false) {
    const beat = Math.min(4, Math.max(1, parseInt(targetBeat, 10) || 1));
    const targetSlot = (beat - 1) * 2 + (offBeat ? 1 : 0); // 0,2,4,6 (on-beat) or 1,3,5,7 (off-beat)
    const n = approachNotes.length;
    const startSlot = targetSlot - n;

    const appendTargetAndTrailingRests = (events) => {
        if (!offBeat) {
            // On-beat target: quarter note (2 slots)
            events.push({
                type: 'note',
                note: targetNote,
                duration: '4n',
                startSlot: targetSlot,
                slots: 2,
                isTarget: true,
                noteIndex: n
            });
            events.push(...buildRestsForRange(targetSlot + 2, 8));
        } else if (targetSlot < 7) {
            // Off-beat target on 1&, 2&, or 3&: 8th note tied to next downbeat 8th note (2 slots total)
            events.push({
                type: 'note',
                note: targetNote,
                duration: '8n',
                startSlot: targetSlot,
                slots: 1,
                isTarget: true,
                tieStart: true,
                noteIndex: n
            });
            events.push({
                type: 'note',
                note: targetNote,
                duration: '8n',
                startSlot: targetSlot + 1,
                slots: 1,
                isTarget: true,
                isTieContinuation: true,
                tieEnd: true,
                noteIndex: n
            });
            events.push(...buildRestsForRange(targetSlot + 2, 8));
        } else {
            // Off-beat target on 4& (slot 7): final 8th note of bar (1 slot)
            events.push({
                type: 'note',
                note: targetNote,
                duration: '8n',
                startSlot: 7,
                slots: 1,
                isTarget: true,
                noteIndex: n
            });
        }
    };

    if (startSlot >= 0) {
        const events = [];
        events.push(...buildRestsForRange(0, startSlot));

        for (let i = 0; i < n; i++) {
            events.push({
                type: 'note',
                note: approachNotes[i],
                duration: '8n',
                startSlot: startSlot + i,
                slots: 1,
                isTarget: false,
                noteIndex: i
            });
        }

        appendTargetAndTrailingRests(events);

        return {
            hasPickup: false,
            isRepeatLoop: true,
            targetBeat: beat,
            offBeat,
            targetSlot,
            pickupStartSlot: startSlot,
            measures: [
                {
                    isPickup: false,
                    isRepeatBar: true,
                    firstSlot: 0,
                    lastSlot: 8,
                    events
                }
            ]
        };
    }

    // Cyclic 1-bar repeat notation ||: ... :|| — places pickup approach notes cleanly at the END of the bar
    // leading straight into the repeat barline (:||) back to Beat 1!
    const pickupCount = -startSlot;
    const pickupStartSlot = 8 - pickupCount;
    const remainingApproachCount = n - pickupCount;
    const targetEndSlot = !offBeat ? (targetSlot + 2) : (targetSlot < 7 ? targetSlot + 2 : 8);

    const events = [];
    // 1. Remaining approaches on beats 1..targetSlot (if any)
    for (let i = 0; i < remainingApproachCount; i++) {
        events.push({
            type: 'note',
            note: approachNotes[pickupCount + i],
            duration: '8n',
            startSlot: i,
            slots: 1,
            isTarget: false,
            noteIndex: pickupCount + i
        });
    }
    // 2. Target note at targetSlot
    if (!offBeat) {
        events.push({
            type: 'note',
            note: targetNote,
            duration: '4n',
            startSlot: targetSlot,
            slots: 2,
            isTarget: true,
            noteIndex: n
        });
    } else if (targetSlot < 7) {
        events.push({
            type: 'note',
            note: targetNote,
            duration: '8n',
            startSlot: targetSlot,
            slots: 1,
            isTarget: true,
            tieStart: true,
            noteIndex: n
        });
        events.push({
            type: 'note',
            note: targetNote,
            duration: '8n',
            startSlot: targetSlot + 1,
            slots: 1,
            isTarget: true,
            isTieContinuation: true,
            tieEnd: true,
            noteIndex: n
        });
    } else {
        events.push({
            type: 'note',
            note: targetNote,
            duration: '8n',
            startSlot: 7,
            slots: 1,
            isTarget: true,
            noteIndex: n
        });
    }
    // 3. Standard rests between targetEndSlot and pickupStartSlot
    if (targetEndSlot < pickupStartSlot) {
        events.push(...buildRestsForRange(targetEndSlot, pickupStartSlot));
    }
    // 4. Pickup approach notes at the END of the bar leading into the repeat barline (:||)
    for (let i = 0; i < pickupCount; i++) {
        events.push({
            type: 'note',
            note: approachNotes[i],
            duration: '8n',
            startSlot: pickupStartSlot + i,
            slots: 1,
            isTarget: false,
            noteIndex: i
        });
    }

    return {
        hasPickup: true,
        isRepeatLoop: true,
        targetBeat: beat,
        offBeat,
        targetSlot,
        pickupStartSlot,
        measures: [
            {
                isPickup: false,
                isRepeatBar: true,
                firstSlot: 0,
                lastSlot: 8,
                events
            }
        ]
    };
}


/**
 * Voice-leading helper for Chord-Tone Combinations:
 * Compares octave-wrapped pitch distances so e.g. Dm7 (F->C) moving to Ebm7 picks Db->Gb (C->Db = 1 semitone!).
 */
function chooseVoiceLedComboOrder(degA, degB, chordRoot, chordType, scaleKey, prevEndMidi) {
    if (prevEndMidi === null || prevEndMidi === undefined) {
        return { degA, degB, inverted: false };
    }
    const allSeven = getTargetEntries(chordRoot, chordType, scaleKey, [], true);
    const degMap = {};
    CHORD_TONE_DEGREES.forEach((d, idx) => { if (allSeven[idx]) degMap[d] = allSeven[idx]; });
    const eA = degMap[degA];
    const eB = degMap[degB];
    if (!eA || !eB) return { degA, degB, inverted: false };

    const mA = getMidiFromNoteName(eA.note);
    const mB = getMidiFromNoteName(eB.note);
    const minOctDist = (m, ref) => Math.min(Math.abs(m - ref), Math.abs(m + 12 - ref), Math.abs(m - 12 - ref));
    const distA = minOctDist(mA, prevEndMidi);
    const distB = minOctDist(mB, prevEndMidi);

    if (distB < distA) {
        return { degA: degB, degB: degA, inverted: true };
    }
    return { degA, degB, inverted: false };
}

/**
 * Builds a musical connecting melodic line of exact length `noteCount`
 * starting on `startNote` and resolving onto `endNote` using chord-scale tones
 * (and natural enclosures when the rhythm has more notes than the direct interval),
 * never repeating consecutive notes.
 */
function buildConnectingLine(startNote, endNote, noteCount, rootNoteName, scaleKey) {
    if (noteCount <= 1) return [startNote];
    if (noteCount === 2) return [startNote, endNote];

    const scaleFormula = SCALE_FORMULAS[scaleKey] || SCALE_FORMULAS.ionian;
    const multiScale = [
        ...buildScale(rootNoteName, scaleFormula.intervals, 3),
        ...buildScale(rootNoteName, scaleFormula.intervals, 4),
        ...buildScale(rootNoteName, scaleFormula.intervals, 5),
        ...buildScale(rootNoteName, scaleFormula.intervals, 6)
    ];
    const multiMidis = multiScale.map(getMidiFromNoteName);

    const findClosestScaleIdx = (noteName) => {
        const targetMidi = getMidiFromNoteName(noteName);
        let bestIdx = 0;
        let bestDiff = Infinity;
        for (let i = 0; i < multiMidis.length; i++) {
            const diff = Math.abs(multiMidis[i] - targetMidi);
            if (diff < bestDiff) {
                bestDiff = diff;
                bestIdx = i;
            }
        }
        return bestIdx;
    };

    const idxA = findClosestScaleIdx(startNote);
    const idxB = findClosestScaleIdx(endNote);
    const dist = idxB - idxA;
    const steps = noteCount - 1;
    const dir = dist >= 0 ? 1 : -1;

    const indices = [idxA];

    if (Math.abs(dist) >= steps) {
        // Enough diatonic steps: interpolate smoothly along the chord scale
        for (let i = 1; i < steps; i++) {
            let nextIdx = Math.round(idxA + (dist * i) / steps);
            if (nextIdx === indices[indices.length - 1]) {
                nextIdx += dir;
            }
            if (nextIdx === idxB) {
                nextIdx -= dir;
            }
            indices.push(Math.max(0, Math.min(multiScale.length - 1, nextIdx)));
        }
        indices.push(idxB);
    } else {
        // Fewer diatonic steps than rhythm notes: build a natural jazz contour / enclosure into idxB
        const neededMid = noteCount - 2;
        if (neededMid === 1) {
            // 3 notes total: overshoot by 1 step past idxB if adjacent, else midpoint
            const mid = Math.abs(dist) === 1 ? (idxB + dir) : Math.round((idxA + idxB) / 2);
            indices.push(Math.max(0, Math.min(multiScale.length - 1, mid)));
        } else if (neededMid === 2) {
            // 4 notes total: step toward/beyond target then enclose into idxB
            const p1 = Math.abs(dist) >= 2 ? (idxA + dir) : (idxA - dir);
            const p2 = idxB + dir; // upper or lower neighbor enclosing idxB
            indices.push(
                Math.max(0, Math.min(multiScale.length - 1, p1)),
                Math.max(0, Math.min(multiScale.length - 1, p2))
            );
        } else {
            // 5+ notes total: melodic wave + enclosure around idxB with zero consecutive duplicates
            const candidates = [
                idxA - dir,
                idxA + dir,
                idxB + dir,
                idxB - dir,
                idxA + 2 * dir
            ];
            let cursor = idxA;
            for (let i = 0; i < neededMid; i++) {
                let c = candidates[i % candidates.length];
                const isLastMid = i === neededMid - 1;
                if (c === cursor || (isLastMid && c === idxB)) {
                    const alt = candidates.find(x => x !== cursor && (!isLastMid || x !== idxB) && x !== idxB);
                    c = alt !== undefined ? alt : (idxB + dir);
                }
                c = Math.max(0, Math.min(multiScale.length - 1, c));
                indices.push(c);
                cursor = c;
            }
        }
        indices.push(idxB);
    }

    // Build note array guaranteeing exact startNote and endNote
    const result = indices.map((scIdx, i) => {
        if (i === 0) return startNote;
        if (i === indices.length - 1) return endNote;
        return multiScale[scIdx];
    });

    return result;
}


/**
 * Computes the exact intervallic distance label (e.g. 1, ♭2, 2, ♭3, 3, 4, ♯4/♯11, ♭5, 5, ♭6/♭13, 6/13, ♭7, 7)
 * of any note relative to a chord's root, chord type, and scale.
 */
function getIntervalForNoteOnChord(noteName, chordRoot, chordKey, scaleKey) {
    const rootMidi = getMidiFromNoteName(`${chordRoot}4`) % 12;
    const noteMidi = getMidiFromNoteName(noteName) % 12;
    const semitones = (noteMidi - rootMidi + 12) % 12;

    const scale = SCALE_FORMULAS[scaleKey];
    if (scale && scale.intervals && scale.degrees) {
        const idx = scale.intervals.indexOf(semitones);
        if (idx !== -1 && scale.degrees[idx]) {
            return scale.degrees[idx];
        }
    }

    const chord = CHORD_FORMULAS[chordKey];
    const isMinor = chord && chord.intervals.includes(3);
    const isHalfDim = chord && chord.intervals.includes(6);

    const fallbackMap = {
        0: '1',
        1: '♭2',
        2: '2',
        3: isMinor ? '♭3' : '♯9',
        4: '3',
        5: '4',
        6: isHalfDim ? '♭5' : '♯4',
        7: '5',
        8: '♭6',
        9: '6',
        10: '♭7',
        11: '7'
    };
    return fallbackMap[semitones] || '';
}


/**
 * Builds a continuous multi-bar Lead Sheet timeline across all bars of a tune.
 * Supports homogeneous ('scales', 'chord-tones', 'approaches') AND 'mixed' (Integral) bars
 * in the same Lead Sheet, with real cross-barline approach pickups spilling into the prior bar!
 */
function buildLeadSheetBars(flatBars, assignments, instrumentKey = 'C') {
    const inst = INSTRUMENT_TRANSPOSITIONS[instrumentKey] || INSTRUMENT_TRANSPOSITIONS.C;
    const totalBars = flatBars.length;

    // Pre-build global 8th-note slot grid for approach & blues resolution bars (allows cross-barline pickups!)
    const approachSlotGrid = new Array(totalBars * 8).fill(null);
    const hasAnyApproach = assignments.some(a => a && (a.resourceType === 'approaches' || a.resourceType === 'blues'));

    if (hasAnyApproach) {
        flatBars.forEach((bar, barIdx) => {
            const assign = assignments[barIdx];
            if (!assign || (assign.resourceType !== 'approaches' && assign.resourceType !== 'blues')) return;

            let entry = null;
            if (assign.resourceType === 'blues' && typeof buildBluesResolutionSequence === 'function') {
                const targets = getTargetEntries(bar.root, bar.chordType, bar.scaleType, [], false);
                const tEntry = targets[assign.targetIdx] || targets[1] || targets[0];
                if (tEntry) {
                    entry = {
                        ...tEntry,
                        sequence: buildBluesResolutionSequence(assign.bluesResId, tEntry.note, bar.root, bar.scaleType)
                    };
                }
            } else {
                const targets = getTargetEntries(bar.root, bar.chordType, bar.scaleType, assign.comboCode, false);
                entry = targets[assign.targetIdx] || targets[0];
            }
            if (!entry) return;

            const trRoot = transposeChordRoot(bar.root, inst.semitones);
            const writtenScale = SCALE_FORMULAS[bar.scaleType]
                ? buildScale(trRoot, SCALE_FORMULAS[bar.scaleType].intervals, 4)
                : null;
            const writtenAll = transposeSequenceForInstrument(
                [...entry.sequence, entry.note],
                instrumentKey,
                writtenScale,
                trRoot
            );
            const appNotes = writtenAll.slice(0, -1);
            const targetNote = writtenAll[writtenAll.length - 1];
            const concertApp = entry.sequence;
            const concertTarget = entry.note;

            // Only allow cross-barline pickup into barIdx - 1 if barIdx - 1 is also an approach/blues bar
            const prevIsApproach = barIdx > 0 && assignments[barIdx - 1] && (assignments[barIdx - 1].resourceType === 'approaches' || assignments[barIdx - 1].resourceType === 'blues');
            let localTargetSlot = (assign.beat - 1) * 2 + (assign.offBeat ? 1 : 0);
            if (!prevIsApproach && localTargetSlot - appNotes.length < 0) {
                localTargetSlot = Math.min(6, appNotes.length + (appNotes.length % 2));
            }

            const globalTargetSlot = barIdx * 8 + localTargetSlot;
            const globalStartSlot = globalTargetSlot - appNotes.length;
            const minAllowedSlot = prevIsApproach ? Math.max(0, (barIdx - 1) * 8) : (barIdx * 8);

            const canPlaceAll = globalStartSlot >= minAllowedSlot &&
                !approachSlotGrid[globalTargetSlot] &&
                appNotes.every((_, k) => !approachSlotGrid[globalStartSlot + k]);

            const placeFrom = canPlaceAll ? globalStartSlot : Math.max(barIdx * 8, globalTargetSlot - appNotes.length);

            for (let k = 0; k < appNotes.length; k++) {
                const s = placeFrom + k;
                if (s >= minAllowedSlot && s < globalTargetSlot && !approachSlotGrid[s]) {
                    approachSlotGrid[s] = {
                        type: 'note',
                        note: appNotes[k],
                        concertNote: concertApp[k],
                        duration: '8n',
                        slots: 1,
                        isTarget: false,
                        belongsToBar: barIdx,
                        crossBarPickup: Math.floor(s / 8) < barIdx
                    };
                }
            }

            const nextIsFree = (globalTargetSlot + 1 < totalBars * 8) &&
                Math.floor((globalTargetSlot + 1) / 8) === barIdx &&
                !approachSlotGrid[globalTargetSlot + 1];

            if (localTargetSlot % 2 === 0 && nextIsFree) {
                approachSlotGrid[globalTargetSlot] = {
                    type: 'note',
                    note: targetNote,
                    concertNote: concertTarget,
                    duration: '4n',
                    slots: 2,
                    isTarget: true,
                    degreeLabel: entry.degreeLabel,
                    belongsToBar: barIdx
                };
                approachSlotGrid[globalTargetSlot + 1] = { type: 'occupied' };
            } else {
                approachSlotGrid[globalTargetSlot] = {
                    type: 'note',
                    note: targetNote,
                    concertNote: concertTarget,
                    duration: '8n',
                    slots: 1,
                    isTarget: true,
                    degreeLabel: entry.degreeLabel,
                    belongsToBar: barIdx
                };
            }
        });
    }

    // Assemble each bar with melodic voice-leading (closest note connection for combinations!)
    let prevBarLastConcertMidi = null;

    const assembledBars = flatBars.map((bar, barIdx) => {
        const assign = assignments[barIdx] || { resourceType: 'scales', exerciseId: '1-7' };
        const trRoot = transposeChordRoot(bar.root, inst.semitones);
        const writtenScale = SCALE_FORMULAS[bar.scaleType]
            ? buildScale(trRoot, SCALE_FORMULAS[bar.scaleType].intervals, 4)
            : null;

        if (assign.resourceType === 'approaches' || assign.resourceType === 'blues') {
            const events = [];
            let pos = 0;
            while (pos < 8) {
                const cell = approachSlotGrid[barIdx * 8 + pos];
                if (!cell) {
                    let end = pos + 1;
                    while (end < 8 && !approachSlotGrid[barIdx * 8 + end]) end++;
                    events.push(...buildRestsForRange(pos, end));
                    pos = end;
                } else if (cell.type === 'occupied') {
                    pos++;
                } else {
                    events.push({ ...cell, startSlot: pos });
                    pos += cell.slots;
                }
            }
            const lastNoteEv = [...events].reverse().find(e => e.type === 'note' && e.concertNote);
            if (lastNoteEv) prevBarLastConcertMidi = getMidiFromNoteName(lastNoteEv.concertNote);
            return {
                barIndex: barIdx,
                bar,
                chordRootTransposed: trRoot,
                events,
                resourceTag: assign.resourceType === 'blues'
                    ? (assign.badge || 'Res. Blues')
                    : `Aprox. ${assign.comboCode ? assign.comboCode.join(',') : ''}`,
                resourceType: assign.resourceType
            };
        }

        if (assign.resourceType === 'bebop' && typeof buildBarryScaleToSeventhBar === 'function') {
            const sType = bar.chordType === '7' ? 'dominant' : (bar.chordType === 'm7' || bar.chordType === 'm7b5' ? 'minor' : 'major');
            const scKey = bar.scaleType || (sType === 'dominant' ? 'mixolydian' : (sType === 'minor' ? 'dorian' : 'ionian'));
            const tech = assign.bebopTech || 'extras';
            let rawEvs = [];
            let tag = assign.badge || 'Bebop';

            if (tech === 'diatonic' && typeof buildBebopDiatonicBarEvents === 'function') {
                const dia = buildBebopDiatonicBarEvents(bar, barIdx, `repd_${barIdx}`);
                rawEvs = dia.events;
                tag = dia.tag;
            } else if (tech === 'endings' && typeof buildBebopEndingBarEvents === 'function') {
                const endCell = buildBebopEndingBarEvents(bar, barIdx);
                rawEvs = endCell.events;
                tag = endCell.tag;
            } else if (tech === 'extension' && typeof buildBebopExtensionBarEvents === 'function') {
                const extCell = buildBebopExtensionBarEvents(bar, barIdx);
                rawEvs = extCell.events;
                tag = extCell.tag;
            } else if (tech === 'perpetual' && typeof buildBebopPerpetualSymBarEvents === 'function') {
                const perpCell = buildBebopPerpetualSymBarEvents(bar, barIdx);
                rawEvs = perpCell.events;
                tag = perpCell.tag;
            } else if (tech === 'sixdim' && typeof BARRY_FOUR_SCALES !== 'undefined' && typeof bebopSpell === 'function') {
                const fk = (bar.chordType === 'm7' || bar.chordType === 'm7b5') ? 'min6dim' : (bar.chordType === '7' ? 'dom7dim' : 'maj6dim');
                const def = BARRY_FOUR_SCALES[fk];
                const rM = getMidiFromNoteName(`${bar.root}4`);
                rawEvs = def.intervals.map((semi, i) => ({
                    type: 'note', concertNote: bebopSpell(rM + semi, bar.root, sType),
                    duration: '8n', slots: 1, startSlot: i,
                    isTarget: def.chordIdx.includes(i), degreeLabel: def.degrees[i]
                }));
                tag = 'Escala 6+°7';
            } else if (tech === 'tritone' && bar.chordType === '7' && typeof buildBarryExtraNotesLine === 'function') {
                const triRoot = transposeChordRoot(bar.root, 6);
                const line = buildBarryExtraNotesLine(triRoot, 'dominant', 3, 0);
                rawEvs = line.notes.slice(0, 8).map((cn, i) => ({
                    type: 'note', concertNote: cn, duration: '8n', slots: 1, startSlot: i,
                    isTarget: line.extraFlags[i] || i === 7, degreeLabel: line.labels[i]
                }));
                tag = `Tritono ${triRoot}7`;
            } else if (tech === 'triplets' && typeof buildBarryFormulaEvents === 'function') {
                rawEvs = buildBarryFormulaEvents(bar.root, assign.formulaId || 3, 1, bar.chordType, `rep${barIdx}`);
                tag = 'Tresillo/Pivot';
            } else if (tech === 'impMin' && bar.chordType === '7' && typeof bebopSpell === 'function') {
                const rM = getMidiFromNoteName(`${bar.root}4`);
                const semis = [7, 10, 14, 17, 13, 10, 7, 4];
                const lbls = ['5', '♭7', '9', '11', '♭9', '♭7', '5', '3'];
                rawEvs = semis.map((s, i) => ({
                    type: 'note', concertNote: bebopSpell(rM + s, bar.root, 'dominant'),
                    duration: '8n', slots: 1, startSlot: i,
                    isTarget: i === 0 || i === 4 || i === 7, degreeLabel: lbls[i]
                }));
                tag = 'Imp.Men+°7';
            } else if (tech === 'phrases' && bar.chordType === '7' && typeof buildBarryTroublePhraseEvents === 'function') {
                const phr = buildBarryTroublePhraseEvents(bar.root, assign.phraseKey || '2');
                rawEvs = phr.events.slice(0, 8);
                if (rawEvs.length < 8) rawEvs.push(...buildRestsForRange(rawEvs.length, 8));
                tag = `Frase ${assign.phraseKey || '2'}`;
            } else if (barIdx % 2 === 1 && typeof buildIdiomaticJazzMotif === 'function') {
                const motif = buildIdiomaticJazzMotif(bar, prevBarLastConcertMidi, barIdx);
                rawEvs = motif.events;
                tag = motif.tag;
            } else if (typeof buildBarryExtraNotesLine === 'function') {
                const line = buildBarryExtraNotesLine(bar.root, sType, (barIdx % 2 === 0) ? 1 : 3, 0);
                rawEvs = line.notes.slice(0, 8).map((cn, i) => ({
                    type: 'note', concertNote: cn, duration: '8n', slots: 1, startSlot: i,
                    isTarget: line.extraFlags[i] || i === 7, degreeLabel: line.labels[i]
                }));
                tag = 'Notas Paso+';
            }

            const lastEv = [...rawEvs].reverse().find(e => e.type === 'note' && e.concertNote);
            if (lastEv) prevBarLastConcertMidi = getMidiFromNoteName(lastEv.concertNote);

            const concertOnly = rawEvs.filter(e => e.type === 'note').map(e => e.concertNote);
            const writtenOnly = transposeSequenceForInstrument(concertOnly, instrumentKey, writtenScale, trRoot);
            let wIdx = 0;
            const events = rawEvs.map(e => e.type === 'rest' ? e : ({ ...e, note: writtenOnly[wIdx++] || e.concertNote }));

            return {
                barIndex: barIdx,
                bar,
                chordRootTransposed: trRoot,
                events,
                subdivision: '8n',
                resourceTag: tag,
                resourceType: 'bebop'
            };
        }

        if (assign.resourceType === 'scales') {
            const ex = CHORD_SCALE_EXERCISES.find(e => e.id === assign.exerciseId) || CHORD_SCALE_EXERCISES[0];
            const exData = buildChordScaleExercise(bar.root, bar.scaleType, ex, bar.chordType, assign.resolve11, assign.resolveB9);
            const writtenNotes = transposeSequenceForInstrument(exData.notes, instrumentKey, writtenScale, trRoot);

            const events = writtenNotes.map((n, idx) => ({
                type: 'note',
                note: n,
                concertNote: exData.notes[idx],
                duration: exData.durations[idx] || (idx === writtenNotes.length - 1 ? '4n' : ex.subdivision),
                slots: ex.subdivision === '8n' ? ((exData.durations[idx] === '4n' || idx === writtenNotes.length - 1) ? 2 : 1) : undefined,
                startSlot: ex.subdivision === '8n' ? idx : undefined,
                isTarget: idx === writtenNotes.length - 1,
                degreeLabel: exData.degreeLabels[idx] || ''
            }));
            if (ex.subdivision === '16n') {
                events.push({ type: 'rest', duration: '4n' });
            }
            if (exData.notes.length) {
                prevBarLastConcertMidi = getMidiFromNoteName(exData.notes[exData.notes.length - 1]);
            }

            return {
                barIndex: barIdx,
                bar,
                chordRootTransposed: trRoot,
                events,
                subdivision: ex.subdivision,
                resourceTag: `Esc. ${assign.badge || ex.id}`,
                resourceType: 'scales'
            };
        }

        // 'chord-tones': Voice-lead smoothly by choosing between [degA, degB] and [degB, degA]
        // so the starting note is ALWAYS the closest pitch to the previous bar's ending note!
        const allSeven = getTargetEntries(bar.root, bar.chordType, bar.scaleType, [], true);
        const degMap = {};
        CHORD_TONE_DEGREES.forEach((d, idx) => { if (allSeven[idx]) degMap[d] = allSeven[idx]; });
        let eA = degMap[assign.degA] || allSeven[1];
        let eB = degMap[assign.degB] || allSeven[3];

        if (prevBarLastConcertMidi !== null && eA && eB) {
            const minOctDist = (m, ref) => Math.min(Math.abs(m - ref), Math.abs(m + 12 - ref), Math.abs(m - 12 - ref));
            const distA = minOctDist(getMidiFromNoteName(eA.note), prevBarLastConcertMidi);
            const distB = minOctDist(getMidiFromNoteName(eB.note), prevBarLastConcertMidi);
            if (distB < distA) {
                const tmp = eA;
                eA = eB;
                eB = tmp;
            }
        }

        const rhythm = CHORD_TONE_RHYTHMS[assign.rhythmKey] || CHORD_TONE_RHYTHMS.half;
        const count = rhythm.events.filter(e => e.type === 'note').length;
        const concertLine = buildConnectingLine(eA.note, eB.note, count, bar.root, bar.scaleType);
        const writtenLine = transposeSequenceForInstrument(concertLine, instrumentKey, writtenScale, trRoot);

        if (concertLine.length) {
            prevBarLastConcertMidi = getMidiFromNoteName(concertLine[concertLine.length - 1]);
        }

        let nIdx = 0;
        const events = rhythm.events.map(ev => {
            if (ev.type === 'rest') return { type: 'rest', duration: ev.duration, startSlot: ev.startSlot, slots: ev.slots };
            const isDest = nIdx === count - 1;
            const item = {
                type: 'note',
                note: writtenLine[nIdx] || writtenLine[writtenLine.length - 1],
                concertNote: concertLine[nIdx] || concertLine[concertLine.length - 1],
                duration: ev.duration,
                startSlot: ev.startSlot,
                slots: ev.slots,
                isTarget: isDest,
                degreeLabel: isDest ? (eB.intervalLabel || '') : (nIdx === 0 ? (eA.intervalLabel || '') : '')
            };
            nIdx++;
            return item;
        });

        const rLbl = assign.rhythmKey === 'half' ? 'Bl.' : `R.${assign.rhythmKey}`;
        return {
            barIndex: barIdx,
            bar,
            chordRootTransposed: trRoot,
            events,
            resourceTag: `Comb. ${eA.intervalLabel || assign.degA}–${eB.intervalLabel || assign.degB} · ${rLbl}`,
            resourceType: 'chord-tones'
        };
    });

    // OMNIBOOK ORGANIC SOLO STITCHER across Repertoire / Guided Tune bars:
    // Connects Bebop, 8n Scales, and Chord-Tones seamlessly in register and across barlines
    // while strictly preserving Approaches (cross-bar anacrusis) and 16th-note Scales!
    if (typeof stitchOrganicBebopSolo === 'function' && assembledBars.length >= 2) {
        const stitchObjs = assembledBars.map((lb, idx) => {
            const isApproach = lb.resourceType === 'approaches' || lb.resourceType === 'blues';
            const is16n = lb.subdivision === '16n';
            const isChordTones = lb.resourceType === 'chord-tones';
            const isBebop = lb.resourceType === 'bebop';
            return {
                barIndex: idx,
                bar: lb.bar,
                rawEvents: lb.events.map(e => ({ ...e })),
                lockRegister: isApproach || is16n,
                lockNotes: isApproach || is16n || isChordTones,
                isPhraseEnd: (idx % 4 === 3),
                allowSyncopation: isBebop,
                allowBreath: isBebop,
                modifiedByStitcher: false
            };
        });

        stitchOrganicBebopSolo(stitchObjs);

        stitchObjs.forEach((st, idx) => {
            if (!st.modifiedByStitcher) return;
            const lb = assembledBars[idx];
            const trRoot = lb.chordRootTransposed;
            const writtenScale = SCALE_FORMULAS[lb.bar.scaleType]
                ? buildScale(trRoot, SCALE_FORMULAS[lb.bar.scaleType].intervals, 4)
                : null;
            const concertOnly = st.rawEvents.filter(e => e.type === 'note' && e.concertNote).map(e => e.concertNote);
            const writtenOnly = transposeSequenceForInstrument(concertOnly, instrumentKey, writtenScale, trRoot);
            let wIdx = 0;
            lb.events = st.rawEvents.map(e => (e.type === 'rest' ? e : { ...e, note: writtenOnly[wIdx++] || e.concertNote }));
        });
    }

    return assembledBars;
}
