// --- MUSICAL CONSTANTS & DEFINITIONS ---

const MIDI_TO_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const MIDI_TO_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const NOTE_LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

const LATIN_NOTE_MAP = {
    'C': 'Do',
    'D': 'Re',
    'E': 'Mi',
    'F': 'Fa',
    'G': 'Sol',
    'A': 'La',
    'B': 'Si'
};

const INSTRUMENT_TRANSPOSITIONS = {
    'C': {
        name: 'Concert C (Piano / Guitarra / Flauta)',
        short: 'C',
        semitones: 0,
        clef: 'treble',
        minMidi: 48, // C3
        maxMidi: 88  // E6
    },
    'Bb': {
        name: 'Bb (Saxo Tenor / Trompeta / Clarinete)',
        short: 'Bb (Saxo)',
        semitones: 2,
        clef: 'treble',
        minMidi: 58, // Bb3 escrito (registro real de saxo)
        maxMidi: 89  // F6 escrito (sin sobreagudos)
    },
    'Eb': {
        name: 'Eb (Saxo Alto / Barítono)',
        short: 'Eb (Saxo)',
        semitones: -3,
        clef: 'treble',
        minMidi: 58, // Bb3 escrito (registro real de saxo)
        maxMidi: 89  // F6 escrito (sin sobreagudos)
    },
    'Requinto': {
        name: 'Requinto (Afinación A–D–G–C–E–A · Transpositor +5 st)',
        short: 'Requinto',
        semitones: -5, // Suena 4.ª justa (+5 st) arriba de la guitarra -> se escribe 4.ª justa abajo (-5 st) para sonar igual que Guitarra/Piano!
        clef: 'treble',
        minMidi: 52, // E3 escrito (6.ª cuerda al aire A2 real)
        maxMidi: 88
    },
    'bass': {
        name: 'Clave de Fa (Bajo / Trombón / Cello)',
        short: 'Clave de Fa',
        semitones: -12,
        clef: 'bass',
        minMidi: 40, // E2
        maxMidi: 67  // G4
    }
};

// --- PDF 2: CHORD SCALES EXERCISES (Chapter 1) ---
const CHORD_SCALE_EXERCISES = [
    { id: '1-7', name: '1 → 7 (Corcheas)', startDeg: 1, endDeg: 7, dir: 'up', subdivision: '8n', noteCount: 7 },
    { id: '7-1', name: '7 → 1 (Corcheas)', startDeg: 7, endDeg: 1, dir: 'down', subdivision: '8n', noteCount: 7 },
    { id: '3-9', name: '3 → 9 (Corcheas)', startDeg: 3, endDeg: 9, dir: 'up', subdivision: '8n', noteCount: 7 },
    { id: '9-3', name: '9 → 3 (Corcheas)', startDeg: 9, endDeg: 3, dir: 'down', subdivision: '8n', noteCount: 7 },
    { id: '5-11', name: '5 → 11 (Corcheas)', startDeg: 5, endDeg: 11, dir: 'up', subdivision: '8n', noteCount: 7 },
    { id: '11-5', name: '11 → 5 (Corcheas)', startDeg: 11, endDeg: 5, dir: 'down', subdivision: '8n', noteCount: 7 },
    { id: '1-9', name: '1 → 9 (Semicorcheas)', startDeg: 1, endDeg: 9, dir: 'up', subdivision: '16n', noteCount: 9 },
    { id: '9-1', name: '9 → 1 (Semicorcheas)', startDeg: 9, endDeg: 1, dir: 'down', subdivision: '16n', noteCount: 9 },
    { id: '3-11', name: '3 → 11 (Semicorcheas)', startDeg: 3, endDeg: 11, dir: 'up', subdivision: '16n', noteCount: 9 },
    { id: '11-3', name: '11 → 3 (Semicorcheas)', startDeg: 11, endDeg: 3, dir: 'down', subdivision: '16n', noteCount: 9 },
    { id: '5-13', name: '5 → 13 (Semicorcheas)', startDeg: 5, endDeg: 13, dir: 'up', subdivision: '16n', noteCount: 9 },
    { id: '13-5', name: '13 → 5 (Semicorcheas)', startDeg: 13, endDeg: 5, dir: 'down', subdivision: '16n', noteCount: 9 }
];

// --- 42 TWO-CHORD-TONE COMBINATIONS ORGANIZED IN 4 SEPARATE LISTS (MOST TO LEAST EFFECTIVE) ---
const COMBINATION_TIERS = [
    {
        id: 'tier-1',
        title: '1. Más Efectivas — Guide Tones y Colores Esenciales (6)',
        badge: 'Máxima efectividad',
        pairs: [[3, 7], [5, 9], [11, 13], [3, 13], [9, 7], [7, 11]]
    },
    {
        id: 'tier-2',
        title: '2. Muy Efectivas — Resoluciones Melódicas y Tensiones (10)',
        badge: 'Alta efectividad',
        pairs: [[7, 3], [9, 5], [13, 3], [13, 11], [7, 9], [11, 7], [3, 9], [9, 3], [13, 9], [9, 13]]
    },
    {
        id: 'tier-3',
        title: '3. Efectivas — Estructura Armónica y Color (12)',
        badge: 'Efectividad media',
        pairs: [[3, 5], [5, 3], [5, 7], [7, 5], [5, 13], [13, 5], [7, 13], [13, 7], [3, 11], [11, 3], [5, 11], [11, 5]]
    },
    {
        id: 'tier-4',
        title: '4. Menos Efectivas — Fundamentales y Saltos Neutros (14)',
        badge: 'Base / menos color',
        pairs: [[1, 3], [3, 1], [1, 5], [5, 1], [1, 7], [7, 1], [1, 9], [9, 1], [1, 11], [11, 1], [1, 13], [13, 1], [9, 11], [11, 9]]
    }
];

const CHORD_TONE_DEGREES = [1, 3, 5, 7, 9, 11, 13];

// --- PDF 2: EXERCISE #6 RHYTHMS A-H (p. 52) ---
const CHORD_TONE_RHYTHMS = {
    'half': {
        name: 'Blancas (1 y 3)',
        events: [
            { type: 'note', duration: '2n', toneIdx: 0, startSlot: 0, slots: 4 },
            { type: 'note', duration: '2n', toneIdx: 1, startSlot: 4, slots: 4 }
        ]
    },
    'A': {
        name: 'Ritmo A (1, 2, 3)',
        events: [
            { type: 'note', duration: '4n', toneIdx: 0, startSlot: 0, slots: 2 },
            { type: 'note', duration: '4n', toneIdx: 1, startSlot: 2, slots: 2 },
            { type: 'note', duration: '4n', toneIdx: 0, startSlot: 4, slots: 2 },
            { type: 'rest', duration: '4n', startSlot: 6, slots: 2 }
        ]
    },
    'B': {
        name: 'Ritmo B (1&, 2, 2&, 3)',
        events: [
            { type: 'rest', duration: '8n', startSlot: 0, slots: 1 },
            { type: 'note', duration: '8n', toneIdx: 0, startSlot: 1, slots: 1 },
            { type: 'note', duration: '8n', toneIdx: 1, startSlot: 2, slots: 1 },
            { type: 'note', duration: '8n', toneIdx: 0, startSlot: 3, slots: 1 },
            { type: 'note', duration: '4n', toneIdx: 1, startSlot: 4, slots: 2 },
            { type: 'rest', duration: '4n', startSlot: 6, slots: 2 }
        ]
    },
    'C': {
        name: 'Ritmo C (2, 3, 4)',
        events: [
            { type: 'rest', duration: '4n', startSlot: 0, slots: 2 },
            { type: 'note', duration: '4n', toneIdx: 0, startSlot: 2, slots: 2 },
            { type: 'note', duration: '4n', toneIdx: 1, startSlot: 4, slots: 2 },
            { type: 'note', duration: '4n', toneIdx: 0, startSlot: 6, slots: 2 }
        ]
    },
    'D': {
        name: 'Ritmo D (1, 2&, 3, 4)',
        events: [
            { type: 'note', duration: '4n', toneIdx: 0, startSlot: 0, slots: 2 },
            { type: 'rest', duration: '8n', startSlot: 2, slots: 1 },
            { type: 'note', duration: '8n', toneIdx: 1, startSlot: 3, slots: 1 },
            { type: 'note', duration: '4n', toneIdx: 0, startSlot: 4, slots: 2 },
            { type: 'note', duration: '8n', toneIdx: 1, startSlot: 6, slots: 1 },
            { type: 'rest', duration: '8n', startSlot: 7, slots: 1 }
        ]
    },
    'E': {
        name: 'Ritmo E (3, 3&, 4, 4&)',
        events: [
            { type: 'rest', duration: '2n', startSlot: 0, slots: 4 },
            { type: 'note', duration: '8n', toneIdx: 0, startSlot: 4, slots: 1 },
            { type: 'note', duration: '8n', toneIdx: 1, startSlot: 5, slots: 1 },
            { type: 'note', duration: '8n', toneIdx: 0, startSlot: 6, slots: 1 },
            { type: 'note', duration: '8n', toneIdx: 1, startSlot: 7, slots: 1 }
        ]
    },
    'F': {
        name: 'Ritmo F (1, 3&, 4, 4&)',
        events: [
            { type: 'note', duration: '4n', toneIdx: 0, startSlot: 0, slots: 2 },
            { type: 'rest', duration: '4n', startSlot: 2, slots: 2 },
            { type: 'rest', duration: '8n', startSlot: 4, slots: 1 },
            { type: 'note', duration: '8n', toneIdx: 1, startSlot: 5, slots: 1 },
            { type: 'note', duration: '8n', toneIdx: 0, startSlot: 6, slots: 1 },
            { type: 'note', duration: '8n', toneIdx: 1, startSlot: 7, slots: 1 }
        ]
    },
    'G': {
        name: 'Ritmo G (1, 1&, 3, 3&, 4)',
        events: [
            { type: 'note', duration: '8n', toneIdx: 0, startSlot: 0, slots: 1 },
            { type: 'note', duration: '8n', toneIdx: 1, startSlot: 1, slots: 1 },
            { type: 'rest', duration: '4n', startSlot: 2, slots: 2 },
            { type: 'note', duration: '8n', toneIdx: 0, startSlot: 4, slots: 1 },
            { type: 'note', duration: '8n', toneIdx: 1, startSlot: 5, slots: 1 },
            { type: 'note', duration: '4n', toneIdx: 0, startSlot: 6, slots: 2 }
        ]
    },
    'H': {
        name: 'Ritmo H (1, 1&, 2, 4, 4&)',
        events: [
            { type: 'note', duration: '8n', toneIdx: 0, startSlot: 0, slots: 1 },
            { type: 'note', duration: '8n', toneIdx: 1, startSlot: 1, slots: 1 },
            { type: 'note', duration: '4n', toneIdx: 0, startSlot: 2, slots: 2 },
            { type: 'rest', duration: '4n', startSlot: 4, slots: 2 },
            { type: 'note', duration: '8n', toneIdx: 1, startSlot: 6, slots: 1 },
            { type: 'note', duration: '8n', toneIdx: 0, startSlot: 7, slots: 1 }
        ]
    }
};

const SAX_REGISTERS = {
    'standard': { name: 'Estándar (Bb3 – F6)', minMidi: 58, maxMidi: 89 },
    'fsharp': { name: 'Con Fa♯ Agudo (Bb3 – F♯6)', minMidi: 58, maxMidi: 90 },
    'altissimo': { name: 'Altissimo (Bb3 – C7)', minMidi: 58, maxMidi: 96 }
};

const ROOT_NOTES = {
    '#': ['C', 'G', 'D', 'A', 'E', 'B', 'F#'],
    'b': ['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb']
};

const CHORD_FORMULAS = {
    'maj7': { name: 'Major 7', symbol: 'maj7', intervals: [0, 4, 7, 11] },
    'maj7#5': { name: 'Major 7 (#5)', symbol: 'maj7(#5)', intervals: [0, 4, 8, 11] },
    'm7': { name: 'Minor 7', symbol: 'm7', intervals: [0, 3, 7, 10] },
    'mMaj7': { name: 'Minor Major 7', symbol: 'm(maj7)', intervals: [0, 3, 7, 11] },
    '7': { name: 'Dominant 7', symbol: '7', intervals: [0, 4, 7, 10] },
    'm7b5': { name: 'Half-Diminished (m7♭5)', symbol: 'm7(b5)', intervals: [0, 3, 6, 10] },
    'dim7': { name: 'Diminished 7 (°7)', symbol: '°7', intervals: [0, 3, 6, 9] }
};

// Complete 4 Scale Systems (28 modes: ID #01 – #28)
const SCALE_SYSTEMS = [
    { id: 'major', name: 'Sistema Escala Mayor' },
    { id: 'harmonicMinor', name: 'Sistema Menor Armónica' },
    { id: 'melodicMinor', name: 'Sistema Menor Melódica' },
    { id: 'harmonicMajor', name: 'Sistema Mayor Armónica' }
];

const SCALE_FORMULAS = {
    // --- Sistema Escala Mayor (#01 - #07) ---
    'ionian':         { id: '#01', system: 'major', name: 'Jónico', intervals: [0, 2, 4, 5, 7, 9, 11], degrees: ['1', '2', '3', '4', '5', '6', '7'] },
    'dorian':         { id: '#02', system: 'major', name: 'Dórico', intervals: [0, 2, 3, 5, 7, 9, 10], degrees: ['1', '2', '♭3', '4', '5', '6', '♭7'] },
    'phrygian':       { id: '#03', system: 'major', name: 'Frigio', intervals: [0, 1, 3, 5, 7, 8, 10], degrees: ['1', '♭2', '♭3', '4', '5', '♭6', '♭7'] },
    'lydian':         { id: '#04', system: 'major', name: 'Lidio', intervals: [0, 2, 4, 6, 7, 9, 11], degrees: ['1', '2', '3', '♯4', '5', '6', '7'] },
    'mixolydian':     { id: '#05', system: 'major', name: 'Mixolidio', intervals: [0, 2, 4, 5, 7, 9, 10], degrees: ['1', '2', '3', '4', '5', '6', '♭7'] },
    'aeolian':        { id: '#06', system: 'major', name: 'Eólico', intervals: [0, 2, 3, 5, 7, 8, 10], degrees: ['1', '2', '♭3', '4', '5', '♭6', '♭7'] },
    'locrian':        { id: '#07', system: 'major', name: 'Locrio', intervals: [0, 1, 3, 5, 6, 8, 10], degrees: ['1', '♭2', '♭3', '4', '♭5', '♭6', '♭7'] },

    // --- Sistema Menor Armónica (#08 - #14) ---
    'aeolianNat7':    { id: '#08', system: 'harmonicMinor', name: 'Eólico ♮7 (Menor Armónica)', intervals: [0, 2, 3, 5, 7, 8, 11], degrees: ['1', '2', '♭3', '4', '5', '♭6', '7'] },
    'locrianNat6':    { id: '#09', system: 'harmonicMinor', name: 'Locrio ♮6', intervals: [0, 1, 3, 5, 6, 9, 10], degrees: ['1', '♭2', '♭3', '4', '♭5', '6', '♭7'] },
    'ionianSharp5':   { id: '#10', system: 'harmonicMinor', name: 'Jónico ♯5', intervals: [0, 2, 4, 5, 8, 9, 11], degrees: ['1', '2', '3', '4', '♯5', '6', '7'] },
    'dorianSharp4':   { id: '#11', system: 'harmonicMinor', name: 'Dórico ♯4', intervals: [0, 2, 3, 6, 7, 9, 10], degrees: ['1', '2', '♭3', '♯4', '5', '6', '♭7'] },
    'mixB2B6':        { id: '#12', system: 'harmonicMinor', name: 'Mix ♭2♭6 (Frigio Dom.)', intervals: [0, 1, 4, 5, 7, 8, 10], degrees: ['1', '♭2', '3', '4', '5', '♭6', '♭7'] },
    'lydianSharp2':   { id: '#13', system: 'harmonicMinor', name: 'Lidio ♯2', intervals: [0, 3, 4, 6, 7, 9, 11], degrees: ['1', '♯2', '3', '♯4', '5', '6', '7'] },
    'locB4BB7':       { id: '#14', system: 'harmonicMinor', name: 'Loc ♭4♭♭7', intervals: [0, 1, 3, 4, 6, 8, 9], degrees: ['1', '♭2', '♭3', '♭4', '♭5', '♭6', '♭♭7'] },

    // --- Sistema Menor Melódica (#15 - #21) ---
    'dorianNat7':     { id: '#15', system: 'melodicMinor', name: 'Dórico ♮7 (Menor Melódica)', intervals: [0, 2, 3, 5, 7, 9, 11], degrees: ['1', '2', '♭3', '4', '5', '6', '7'] },
    'phrygianNat6':   { id: '#16', system: 'melodicMinor', name: 'Frigio ♮6 (Dórico ♭2)', intervals: [0, 1, 3, 5, 7, 9, 10], degrees: ['1', '♭2', '♭3', '4', '5', '6', '♭7'] },
    'lydianSharp5':   { id: '#17', system: 'melodicMinor', name: 'Lidio ♯5', intervals: [0, 2, 4, 6, 8, 9, 11], degrees: ['1', '2', '3', '♯4', '♯5', '6', '7'] },
    'lydianDominant': { id: '#18', system: 'melodicMinor', name: 'Mixo ♯4 (Lidio ♭7)', intervals: [0, 2, 4, 6, 7, 9, 10], degrees: ['1', '2', '3', '♯4', '5', '6', '♭7'] },
    'mixB6':          { id: '#19', system: 'melodicMinor', name: 'Mixo ♭6', intervals: [0, 2, 4, 5, 7, 8, 10], degrees: ['1', '2', '3', '4', '5', '♭6', '♭7'] },
    'locrianNat2':    { id: '#20', system: 'melodicMinor', name: 'Locrio ♮2', intervals: [0, 2, 3, 5, 6, 8, 10], degrees: ['1', '2', '♭3', '4', '♭5', '♭6', '♭7'] },
    'altered':        { id: '#21', system: 'melodicMinor', name: 'Mixo Alt (Alterada)', intervals: [0, 1, 3, 4, 6, 8, 10], degrees: ['1', '♭2', '♯2', '3', '♭5', '♭6', '♭7'] },

    // --- Sistema Mayor Armónica (#22 - #28) ---
    'ionianFlat6':    { id: '#22', system: 'harmonicMajor', name: 'Jón ♭6 (Mayor Armónica)', intervals: [0, 2, 4, 5, 7, 8, 11], degrees: ['1', '2', '3', '4', '5', '♭6', '7'] },
    'locNat2Nat6':    { id: '#23', system: 'harmonicMajor', name: 'Loc ♮2♮6 (Dórico ♭5)', intervals: [0, 2, 3, 5, 6, 9, 10], degrees: ['1', '2', '♭3', '4', '♭5', '6', '♭7'] },
    'mixB2S2B6':      { id: '#24', system: 'harmonicMajor', name: 'Mix ♭2♯2♭6', intervals: [0, 1, 3, 4, 7, 8, 10], degrees: ['1', '♭2', '♯2', '3', '5', '♭6', '♭7'] },
    'dorSharp4Nat7':  { id: '#25', system: 'harmonicMajor', name: 'Dór ♯4♮7', intervals: [0, 2, 3, 6, 7, 9, 11], degrees: ['1', '2', '♭3', '♯4', '5', '6', '7'] },
    'mixB2':          { id: '#26', system: 'harmonicMajor', name: 'Mixo ♭2', intervals: [0, 1, 4, 5, 7, 9, 10], degrees: ['1', '♭2', '3', '4', '5', '6', '♭7'] },
    'lidS2S5':        { id: '#27', system: 'harmonicMajor', name: 'Lid ♯2♯5', intervals: [0, 3, 4, 6, 8, 9, 11], degrees: ['1', '♯2', '3', '♯4', '♯5', '6', '7'] },
    'locBB7':         { id: '#28', system: 'harmonicMajor', name: 'Locrio ♭♭7', intervals: [0, 1, 3, 5, 6, 8, 9], degrees: ['1', '♭2', '♭3', '4', '♭5', '♭6', '♭♭7'] }
};

const CHORD_TO_SCALE_MAP = {
    'maj7': ['ionian', 'lydian', 'ionianFlat6', 'lydianSharp2'],
    'maj7#5': ['lydianSharp5', 'ionianSharp5', 'lidS2S5'],
    'm7': ['dorian', 'aeolian', 'phrygian', 'dorianSharp4', 'phrygianNat6'],
    'mMaj7': ['dorianNat7', 'aeolianNat7', 'dorSharp4Nat7'],
    '7': ['mixolydian', 'lydianDominant', 'altered', 'mixB2B6', 'mixB6', 'mixB2', 'mixB2S2B6'],
    'm7b5': ['locrian', 'locrianNat2', 'locrianNat6', 'locNat2Nat6'],
    'dim7': ['locBB7', 'locB4BB7']
};

const APPROACH_DEFINITIONS = {
    "Favoritos": [],
    "1 Nota": [
        { id: "1-0", name: "Cromático Abajo (CB)", code: ['CB'] },
        { id: "1-1", name: "Cromático Arriba (CA)", code: ['CA'] },
        { id: "1-2", name: "Escala Arriba (SA)", code: ['SA'] },
        { id: "1-3", name: "Escala Abajo (SB)", code: ['SB'] }
    ],
    "2 Notas": [
        { id: "2-0", name: "Escala Arriba, Cromático Abajo (SA, CB)", code: ['SA', 'CB'] },
        { id: "2-1", name: "Cromático Abajo, Escala Arriba (CB, SA)", code: ['CB', 'SA'] },
        { id: "2-2", name: "Doble Cromático Abajo (DCB)", code: ['DCB'] },
        { id: "2-3", name: "Doble Cromático Arriba (DCA)", code: ['DCA'] }
    ],
    "3 Notas": [
        { id: "3-0", name: "Doble Crom. Abajo, Escala Arriba (DCB, SA)", code: ['DCB', 'SA'] },
        { id: "3-1", name: "Escala Arriba, Doble Crom. Abajo (SA, DCB)", code: ['SA', 'DCB'] },
        { id: "3-2", name: "Encierro (SA, DCB, SA)", code: ['SA', 'DCB', 'SA'] },
        { id: "3-3", name: "Encierro (CB, DCA, CB)", code: ['CB', 'DCA', 'CB'] }
    ],
    "4 Notas (Encierros)": [
        { id: "4-0", name: "Doble Crom. Abajo, Doble Crom. Arriba (DCB, DCA)", code: ['DCB', 'DCA'] },
        { id: "4-1", name: "Doble Crom. Arriba, Doble Crom. Abajo (DCA, DCB)", code: ['DCA', 'DCB'] },
        { id: "4-2", name: "Encierro (DCB, SA, CB)", code: ['DCB', 'SA', 'CB'] }
    ],
    "4 Notas (Est. Constante)": [
        { id: "4-3", name: "T+ T- C+ C-", code: ['WA', 'WB', 'CA', 'CB'] },
        { id: "4-4", name: "T+ T- C- C+", code: ['WA', 'WB', 'CB', 'CA'] },
        { id: "4-5", name: "T- T+ C- C+", code: ['WB', 'WA', 'CB', 'CA'] },
        { id: "4-6", name: "T- T+ C+ C-", code: ['WB', 'WA', 'CA', 'CB'] }
    ],
    "5 Notas": [
        { id: "5-0", name: "(DCB, DCA, CB)", code: ['DCB', 'DCA', 'CB'] },
        { id: "5-1", name: "(DCA, DCB, CA)", code: ['DCA', 'DCB', 'CA'] },
        { id: "5-2", name: "(CA, CB) x2 + CA", code: ['CA', 'CB', 'CA', 'CB', 'CA'] },
        { id: "5-3", name: "(CB, CA) x2 + CB", code: ['CB', 'CA', 'CB', 'CA', 'CB'] }
    ]
};

const TOUR_STEPS = [
    {
        selector: '#guided-mode-header-btn',
        content: '<h3>1. Práctica Guiada Automática (24 Lecciones · 100 % Cobertura)</h3><p>Programa organizado en 4 niveles × 6 lecciones. Cada sesión recorre <strong>7 pasos coherentes y todos sus sub-temas</strong>: <strong>A · Escalas</strong> → <strong>B · Combinaciones (ida y vuelta)</strong> → <strong>C · Aproximaciones (rotación automática 4 reps × grados × tiempos 1–4)</strong> → <strong>D · Resoluciones Blues (11 fórmulas con rotación automática 4 reps × grados × tiempos 1–4)</strong> → <strong>E · Bebop (12 lecciones · 55 sub-temas)</strong> → <strong>F · Oído Acumulativo</strong> → <strong>G · Tema Completo</strong>, con opción de <strong>Reiniciar Lección, Nivel o Todo</strong>.</p>'
    },
    {
        selector: 'nav[aria-label="Navegación principal"]',
        content: '<h3>2. Siete Áreas del Lenguaje de Jazz</h3><p><strong>Escalas</strong> (28 modos en 4 sistemas), <strong>Tonos y Combinaciones</strong> (42 pares + 9 ritmos), <strong>Aproximaciones</strong> (23 patrones), <strong>Resoluciones Blues</strong> (11 fórmulas: 7 mayores y 4 menores con nombre, fórmula y tiempos 1–4 sobre cualquier acorde), <strong>Bebop</strong> (12 lecciones · 55 sub-temas), <strong>Repertorio</strong> (100 estándares con solos orgánicos y Paso a Paso) y <strong>Oído</strong> acumulativo.</p>'
    },
    {
        selector: '#chord-scales-view',
        content: '<h3>3. Partitura Viva, Piano, Mástil (Guitarra / Requinto) y Contador Visual</h3><p>Cada nota se <strong>alumbra en tiempo real en el pentagrama</strong> y en el visualizador unificado: <strong>🎹 Piano</strong>, <strong>🎸 Guitarra (5 Zonas con digitación ergonómica)</strong>, <strong>🎸 Requinto (transpositor +5 st)</strong> o <strong>Ambos</strong>, junto al <strong>Contador Visual de Tiempos (1–2–3–4)</strong>. Al tocar una tecla o traste alumbra su altura exacta en el pentagrama.</p>'
    },
    {
        selector: '#control-panel-tour',
        content: '<h3>4. Armonía, Instrumento Transpositor, Volumen y Audio</h3><p>Selecciona acorde o progresión, las 28 escalas, instrumento (<strong>Concert C, Saxo Bb/Eb, Guitarra, Requinto +5 st, Clave de Fa</strong>), cifrado americano o Do-Re-Mi, <strong>Piano de Cola / Rhodes / Vibráfono / Saxo</strong>, <strong>Volumen Maestro (25%–200%)</strong> y sección rítmica limpia (Acordes + Contrabajo + Batería) optimizada para PC, Android y iPhone.</p>'
    },
    {
        selector: '#header-analytics-btn',
        content: '<h3>5. Progreso, Gamificación y Matriz DOFA</h3><p>Revisa tu rango, XP, rachas, insignias, gráficos de Donut y Barras por área (incluyendo <strong>11 Resoluciones Blues</strong> y las <strong>12 lecciones Bebop</strong>), tu <strong>Matriz DOFA</strong> automática y controles de reinicio.</p>'
    },
    {
        selector: '#print-pdf-btn',
        content: '<h3>6. Exportación PDF y MIDI (.mid)</h3><p>Descarga cualquier partitura en <strong>PDF vectorial</strong> desde aquí, o exporta el Lead Sheet completo (Melodía + Acordes + Walking Bass) en formato <strong>MIDI (.mid)</strong> desde Repertorio y Bebop.</p>'
    },
    {
        selector: '#desktop-fullscreen-btn',
        content: '<h3>7. Pantalla Completa (PC y Celular)</h3><p>En escritorio, pulsa <strong>⛶ Pantalla Completa</strong> para maximizar proporcionalmente partitura y controles. En celular, al dar <strong>Play</strong> entra automáticamente en pantalla completa y sale al pulsar Detener o <strong>✕ Salir</strong>.</p>'
    },
    {
        selector: '#glossary-btn',
        content: '<h3>8. Glosario Interactivo</h3><p>Consulta la definición detallada de las <strong>11 Resoluciones Blues</strong>, las <strong>12 lecciones Bebop</strong> (Importante Menor, Deflexión, Spins, Movimiento Perpetuo, Enlaces Simétricos, Ligado), siglas con audio (SA, SB, CA, CB, DCA, DCB, WA, WB), Requinto, Swing Feel, Compás Fantasma y solos orgánicos.</p>'
    }
];
