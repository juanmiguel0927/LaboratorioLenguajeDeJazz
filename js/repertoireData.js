// --- JAZZ REPERTOIRE DATABASE: 5 STYLES x 20 ICONIC STANDARDS = 100 TUNES ---
// Compact bar token syntax: "Root:symbol:chordType:scaleType" (e.g., "D:m7:m7:dorian")
// Sections support repeatStart, repeatEnd, and ending ('1.' / '2.') for authentic jazz charts.

const REPERTOIRE_STYLES = [
    { id: 'swing', name: 'Swing / Standards' },
    { id: 'bebop', name: 'Bebop' },
    { id: 'hardbop', name: 'Hard Bop & Post-Bop' },
    { id: 'modal', name: 'Modal & Jazz Moderno' },
    { id: 'latin', name: 'Bossa Nova & Latin Jazz' }
];

function parseChordToken(token) {
    const [root, symbol, chordType, scaleType] = token.split(':');
    return {
        root: root || 'C',
        symbol: symbol || 'maj7',
        chordType: chordType || 'maj7',
        scaleType: scaleType || 'ionian'
    };
}

function makeTune(id, style, title, composer, key, tempo, timeSig, form, sections) {
    return {
        id,
        style,
        title,
        composer,
        key,
        tempo,
        timeSig,
        form,
        sections: sections.map(sec => ({
            label: sec.label || '',
            repeatStart: Boolean(sec.repeatStart),
            repeatEnd: Boolean(sec.repeatEnd),
            ending: sec.ending || '',
            bars: sec.bars.map(parseChordToken)
        }))
    };
}

// Reusable authentic harmonic templates for common jazz forms (transposed cleanly per tune)
function transposeToken(token, semitones) {
    const [root, sym, ct, sc] = token.split(':');
    const roots = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
    const sharpMap = { 'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11 };
    const idx = ((sharpMap[root] || 0) + semitones + 120) % 12;
    return `${roots[idx]}:${sym}:${ct}:${sc}`;
}

function rhythmChangesSections(semitones = 0) {
    const t = (arr) => arr.map(x => transposeToken(x, semitones));
    return [
        { label: 'A', repeatStart: true, bars: t(['Bb:maj7:maj7:ionian', 'C:m7:m7:dorian', 'D:m7:m7:dorian', 'C:m7:m7:dorian', 'F:m7:m7:dorian', 'Eb:maj7:maj7:ionian']) },
        { label: '', ending: '1.', repeatEnd: true, bars: t(['C:m7:m7:dorian', 'F:7:7:mixolydian']) },
        { label: '', ending: '2.', bars: t(['F:7:7:mixolydian', 'Bb:maj7:maj7:ionian']) },
        { label: 'B', bars: t(['D:7:7:mixolydian', 'D:7:7:mixolydian', 'G:7:7:mixolydian', 'G:7:7:mixolydian', 'C:7:7:mixolydian', 'C:7:7:mixolydian', 'F:7:7:mixolydian', 'F:7:7:mixolydian']) },
        { label: 'A', bars: t(['Bb:maj7:maj7:ionian', 'C:m7:m7:dorian', 'D:m7:m7:dorian', 'C:m7:m7:dorian', 'F:m7:m7:dorian', 'Eb:maj7:maj7:ionian', 'F:7:7:mixolydian', 'Bb:maj7:maj7:ionian']) }
    ];
}

function jazzBluesSections(semitones = 0) {
    const t = (arr) => arr.map(x => transposeToken(x, semitones));
    return [
        {
            label: 'A (Blues)',
            repeatStart: true,
            repeatEnd: true,
            bars: t([
                'Bb:7:7:mixolydian', 'Eb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'F:m7:m7:dorian',
                'Eb:7:7:mixolydian', 'Eb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'G:7alt:7:altered',
                'C:m7:m7:dorian', 'F:7:7:mixolydian', 'Bb:7:7:mixolydian', 'F:7:7:mixolydian'
            ])
        }
    ];
}

function minorBluesSections(semitones = 0) {
    const t = (arr) => arr.map(x => transposeToken(x, semitones));
    return [
        {
            label: 'A (Blues Menor)',
            repeatStart: true,
            repeatEnd: true,
            bars: t([
                'C:m7:m7:dorian', 'C:m7:m7:dorian', 'C:m7:m7:dorian', 'C:7alt:7:altered',
                'F:m7:m7:dorian', 'F:m7:m7:dorian', 'C:m7:m7:dorian', 'C:m7:m7:dorian',
                'Ab:7#11:7:lydianDominant', 'G:7alt:7:altered', 'C:m7:m7:dorian', 'G:7alt:7:altered'
            ])
        }
    ];
}

const REPERTOIRE_TUNES = [
    // ==================== 1. SWING / STANDARDS (20) ====================
    makeTune('autumn-leaves', 'swing', 'Autumn Leaves', 'Joseph Kosma', 'Gm', 140, '4/4', 'AABC', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['C:m7:m7:dorian', 'F:7:7:mixolydian', 'Bb:maj7:maj7:ionian', 'Eb:maj7:maj7:lydian', 'A:m7(b5):m7b5:locrian', 'D:7alt:7:altered', 'G:m7:m7:aeolian', 'G:m7:m7:dorian'] },
        { label: 'B', bars: ['A:m7(b5):m7b5:locrian', 'D:7alt:7:altered', 'G:m7:m7:dorian', 'G:m7:m7:dorian', 'C:m7:m7:dorian', 'F:7:7:mixolydian', 'Bb:maj7:maj7:ionian', 'Eb:maj7:maj7:lydian'] },
        { label: 'C', bars: ['A:m7(b5):m7b5:locrian', 'D:7alt:7:altered', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'A:m7(b5):m7b5:locrian', 'G:m7:m7:dorian'] }
    ]),
    makeTune('all-the-things', 'swing', 'All the Things You Are', 'Jerome Kern', 'Ab', 160, '4/4', 'ABCA (36)', [
        { label: 'A', bars: ['F:m7:m7:aeolian', 'Bb:m7:m7:dorian', 'Eb:7:7:mixolydian', 'Ab:maj7:maj7:ionian', 'Db:maj7:maj7:lydian', 'G:7:7:mixolydian', 'C:maj7:maj7:ionian', 'C:maj7:maj7:ionian'] },
        { label: 'B', bars: ['C:m7:m7:aeolian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'Ab:maj7:maj7:lydian', 'D:7:7:mixolydian', 'G:maj7:maj7:ionian', 'G:maj7:maj7:ionian'] },
        { label: 'C', bars: ['A:m7:m7:dorian', 'D:7:7:mixolydian', 'G:maj7:maj7:ionian', 'G:maj7:maj7:ionian', 'F#:m7:m7:dorian', 'B:7:7:mixolydian', 'E:maj7:maj7:ionian', 'C:7alt:7:altered'] },
        { label: "A'", bars: ['F:m7:m7:aeolian', 'Bb:m7:m7:dorian', 'Eb:7:7:mixolydian', 'Ab:maj7:maj7:ionian', 'Db:maj7:maj7:lydian', 'Gb:7#11:7:lydianDominant', 'C:m7:m7:phrygian', 'B:m7(b5):m7b5:locrian', 'Bb:m7:m7:dorian', 'Eb:7:7:mixolydian', 'Ab:maj7:maj7:ionian', 'C:7alt:7:altered'] }
    ]),
    makeTune('fly-me-to-the-moon', 'swing', 'Fly Me to the Moon', 'Bart Howard', 'C', 130, '4/4', 'ABAC', [
        { label: 'A', repeatStart: true, bars: ['A:m7:m7:aeolian', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'C:maj7:maj7:ionian', 'F:maj7:maj7:lydian', 'B:m7(b5):m7b5:locrian', 'E:7alt:7:altered', 'A:m7:m7:aeolian'] },
        { label: 'B', ending: '1.', repeatEnd: true, bars: ['D:m7:m7:dorian', 'G:7:7:mixolydian', 'C:maj7:maj7:ionian', 'A:7alt:7:altered', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'C:maj7:maj7:ionian', 'E:7alt:7:altered'] },
        { label: 'C', ending: '2.', bars: ['D:m7:m7:dorian', 'G:7:7:mixolydian', 'E:m7:m7:phrygian', 'A:7alt:7:altered', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'C:maj7:maj7:ionian', 'C:maj7:maj7:ionian'] }
    ]),
    makeTune('take-the-a-train', 'swing', 'Take the "A" Train', 'Billy Strayhorn', 'C', 165, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, bars: ['C:maj7:maj7:ionian', 'C:maj7:maj7:ionian', 'D:7#11:7:lydianDominant', 'D:7#11:7:lydianDominant', 'D:m7:m7:dorian', 'G:7:7:mixolydian'] },
        { label: '', ending: '1.', repeatEnd: true, bars: ['C:maj7:maj7:ionian', 'G:7:7:mixolydian'] },
        { label: '', ending: '2.', bars: ['C:maj7:maj7:ionian', 'C:7:7:mixolydian'] },
        { label: 'B', bars: ['F:maj7:maj7:ionian', 'F:maj7:maj7:ionian', 'F:maj7:maj7:ionian', 'F:maj7:maj7:ionian', 'D:7:7:mixolydian', 'D:7:7:mixolydian', 'D:m7:m7:dorian', 'G:7:7:mixolydian'] },
        { label: 'A', bars: ['C:maj7:maj7:ionian', 'C:maj7:maj7:ionian', 'D:7#11:7:lydianDominant', 'D:7#11:7:lydianDominant', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'C:maj7:maj7:ionian', 'G:7:7:mixolydian'] }
    ]),
    makeTune('there-will-never', 'swing', 'There Will Never Be Another You', 'Harry Warren', 'Eb', 165, '4/4', 'ABAC', [
        { label: 'A', repeatStart: true, bars: ['Eb:maj7:maj7:ionian', 'Eb:maj7:maj7:ionian', 'D:m7(b5):m7b5:locrian', 'G:7alt:7:altered', 'C:m7:m7:aeolian', 'C:m7:m7:dorian', 'Bb:m7:m7:dorian', 'Eb:7:7:mixolydian'] },
        { label: 'B', ending: '1.', repeatEnd: true, bars: ['Ab:maj7:maj7:lydian', 'Db:7#11:7:lydianDominant', 'Eb:maj7:maj7:ionian', 'C:m7:m7:aeolian', 'F:7:7:mixolydian', 'F:7:7:mixolydian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian'] },
        { label: 'C', ending: '2.', bars: ['Ab:maj7:maj7:lydian', 'Db:7#11:7:lydianDominant', 'Eb:maj7:maj7:ionian', 'G:m7:m7:phrygian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'Bb:7:7:mixolydian'] }
    ]),
    makeTune('satin-doll', 'swing', 'Satin Doll', 'Duke Ellington', 'C', 115, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['D:m7:m7:dorian', 'G:7:7:mixolydian', 'E:m7:m7:dorian', 'A:7:7:mixolydian', 'D:7:7:mixolydian', 'Db:7#11:7:lydianDominant', 'C:maj7:maj7:ionian', 'G:7:7:mixolydian'] },
        { label: 'B', bars: ['G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:maj7:maj7:ionian', 'F:maj7:maj7:ionian', 'A:m7:m7:dorian', 'D:7:7:mixolydian', 'G:7:7:mixolydian', 'G:7:7:mixolydian'] },
        { label: 'A', bars: ['D:m7:m7:dorian', 'G:7:7:mixolydian', 'E:m7:m7:dorian', 'A:7:7:mixolydian', 'D:7:7:mixolydian', 'Db:7#11:7:lydianDominant', 'C:maj7:maj7:ionian', 'C:maj7:maj7:ionian'] }
    ]),
    makeTune('softly-morning', 'swing', 'Softly, As in a Morning Sunrise', 'Sigmund Romberg', 'Cm', 150, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['C:m7:m7:dorian', 'D:m7(b5):m7b5:locrian', 'C:m7:m7:dorian', 'G:7alt:7:altered', 'C:m7:m7:dorian', 'D:m7(b5):m7b5:locrian', 'G:7alt:7:altered', 'C:m7:m7:dorian'] },
        { label: 'B', bars: ['Eb:maj7:maj7:ionian', 'Eb:maj7:maj7:ionian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'D:m7(b5):m7b5:locrian', 'G:7alt:7:altered', 'G:7alt:7:altered'] },
        { label: 'A', bars: ['C:m7:m7:dorian', 'D:m7(b5):m7b5:locrian', 'C:m7:m7:dorian', 'G:7alt:7:altered', 'C:m7:m7:dorian', 'D:m7(b5):m7b5:locrian', 'G:7alt:7:altered', 'C:m7:m7:dorian'] }
    ]),
    makeTune('misty', 'swing', 'Misty', 'Erroll Garner', 'Eb', 76, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, bars: ['Eb:maj7:maj7:ionian', 'Bb:m7:m7:dorian', 'Ab:maj7:maj7:lydian', 'Ab:m7:m7:dorian', 'Eb:maj7:maj7:ionian', 'F:m7:m7:dorian'] },
        { label: '', ending: '1.', repeatEnd: true, bars: ['G:m7:m7:dorian', 'F:m7:m7:dorian'] },
        { label: '', ending: '2.', bars: ['Eb:maj7:maj7:ionian', 'Eb:maj7:maj7:ionian'] },
        { label: 'B', bars: ['Bb:m7:m7:dorian', 'Eb:7:7:mixolydian', 'Ab:maj7:maj7:ionian', 'Ab:maj7:maj7:ionian', 'A:m7:m7:dorian', 'D:7:7:mixolydian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian'] },
        { label: 'A', bars: ['Eb:maj7:maj7:ionian', 'Bb:m7:m7:dorian', 'Ab:maj7:maj7:lydian', 'Ab:m7:m7:dorian', 'Eb:maj7:maj7:ionian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian'] }
    ]),
    makeTune('body-and-soul', 'swing', 'Body and Soul', 'Johnny Green', 'Db', 72, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, bars: ['Eb:m7:m7:dorian', 'Eb:m7:m7:dorian', 'Db:maj7:maj7:ionian', 'Eb:m7:m7:dorian', 'Db:maj7:maj7:ionian', 'C:m7(b5):m7b5:locrian'] },
        { label: '', ending: '1.', repeatEnd: true, bars: ['Bb:m7:m7:dorian', 'Bb:7alt:7:altered'] },
        { label: '', ending: '2.', bars: ['Db:maj7:maj7:ionian', 'E:m7:m7:dorian'] },
        { label: 'B', bars: ['D:maj7:maj7:ionian', 'E:m7:m7:dorian', 'D:maj7:maj7:ionian', 'G:m7:m7:dorian', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'C:m7:m7:dorian', 'Bb:7alt:7:altered'] },
        { label: 'A', bars: ['Eb:m7:m7:dorian', 'Ab:7:7:mixolydian', 'Db:maj7:maj7:ionian', 'Gb:7#11:7:lydianDominant', 'F:m7:m7:dorian', 'Bb:7alt:7:altered', 'Eb:m7:m7:dorian', 'Db:maj7:maj7:ionian'] }
    ]),
    makeTune('stella-by-starlight', 'swing', 'Stella by Starlight', 'Victor Young', 'Bb', 135, '4/4', 'ABCD', [
        { label: 'A', bars: ['E:m7(b5):m7b5:locrian', 'A:7alt:7:altered', 'C:m7:m7:dorian', 'F:7:7:mixolydian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'Ab:7#11:7:lydianDominant'] },
        { label: 'B', bars: ['Bb:maj7:maj7:ionian', 'E:m7(b5):m7b5:locrian', 'D:m7:m7:dorian', 'Bb:m7:m7:dorian', 'F:maj7:maj7:ionian', 'G:m7:m7:dorian', 'A:m7(b5):m7b5:locrian', 'D:7alt:7:altered'] },
        { label: 'C', bars: ['G:7alt:7:altered', 'G:7alt:7:altered', 'C:m7:m7:dorian', 'C:m7:m7:dorian', 'Ab:7#11:7:lydianDominant', 'Ab:7#11:7:lydianDominant', 'Bb:maj7:maj7:ionian', 'Bb:maj7:maj7:ionian'] },
        { label: 'D', bars: ['E:m7(b5):m7b5:locrian', 'A:7alt:7:altered', 'D:m7(b5):m7b5:locrian', 'G:7alt:7:altered', 'C:m7(b5):m7b5:locrian', 'F:7alt:7:altered', 'Bb:maj7:maj7:ionian', 'Bb:maj7:maj7:ionian'] }
    ]),
    makeTune('beautiful-love', 'swing', 'Beautiful Love', 'Victor Young', 'Dm', 145, '4/4', 'ABAC', [
        { label: 'A', repeatStart: true, bars: ['E:m7(b5):m7b5:locrian', 'A:7alt:7:altered', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:maj7:maj7:ionian', 'E:m7(b5):m7b5:locrian'] },
        { label: 'B', ending: '1.', repeatEnd: true, bars: ['D:m7:m7:dorian', 'Bb:7#11:7:lydianDominant', 'E:m7(b5):m7b5:locrian', 'A:7alt:7:altered', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'E:m7(b5):m7b5:locrian', 'A:7alt:7:altered'] },
        { label: 'C', ending: '2.', bars: ['D:m7:m7:dorian', 'G:m7:m7:dorian', 'Bb:7#11:7:lydianDominant', 'A:7alt:7:altered', 'D:m7:m7:dorian', 'E:m7(b5):m7b5:locrian', 'A:7alt:7:altered', 'D:m7:m7:dorian'] }
    ]),
    makeTune('summertime', 'swing', 'Summertime', 'George Gershwin', 'Am', 110, '4/4', 'AB (16)', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['A:m7:m7:dorian', 'E:7alt:7:altered', 'A:m7:m7:dorian', 'A:7alt:7:altered', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'B:m7(b5):m7b5:locrian', 'E:7alt:7:altered', 'A:m7:m7:dorian', 'E:7alt:7:altered', 'A:m7:m7:dorian', 'D:m7:m7:dorian', 'C:maj7:maj7:ionian', 'B:m7(b5):m7b5:locrian', 'A:m7:m7:dorian', 'E:7alt:7:altered'] }
    ]),
    makeTune('all-of-me', 'swing', 'All of Me', 'Gerald Marks', 'C', 135, '4/4', 'ABAC', [
        { label: 'A', repeatStart: true, bars: ['C:maj7:maj7:ionian', 'C:maj7:maj7:ionian', 'E:7alt:7:altered', 'E:7alt:7:altered', 'A:7alt:7:altered', 'A:7alt:7:altered', 'D:m7:m7:dorian', 'D:m7:m7:dorian'] },
        { label: 'B', ending: '1.', repeatEnd: true, bars: ['E:7alt:7:altered', 'E:7alt:7:altered', 'A:m7:m7:aeolian', 'A:m7:m7:aeolian', 'D:7:7:mixolydian', 'D:7:7:mixolydian', 'D:m7:m7:dorian', 'G:7:7:mixolydian'] },
        { label: 'C', ending: '2.', bars: ['F:maj7:maj7:ionian', 'F:m7:m7:dorian', 'C:maj7:maj7:ionian', 'A:7alt:7:altered', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'C:maj7:maj7:ionian', 'G:7:7:mixolydian'] }
    ]),
    makeTune('days-of-wine', 'swing', 'The Days of Wine and Roses', 'Henry Mancini', 'F', 130, '4/4', 'ABAC', [
        { label: 'A', repeatStart: true, bars: ['F:maj7:maj7:ionian', 'Eb:7#11:7:lydianDominant', 'D:7alt:7:altered', 'D:7alt:7:altered', 'G:m7:m7:dorian', 'G:m7:m7:dorian', 'Bb:m7:m7:dorian', 'Eb:7:7:mixolydian'] },
        { label: 'B', ending: '1.', repeatEnd: true, bars: ['A:m7:m7:dorian', 'D:m7:m7:dorian', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'A:m7(b5):m7b5:locrian', 'D:7alt:7:altered', 'G:m7:m7:dorian', 'C:7:7:mixolydian'] },
        { label: 'C', ending: '2.', bars: ['A:m7:m7:dorian', 'D:7alt:7:altered', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:maj7:maj7:ionian', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:maj7:maj7:ionian'] }
    ]),
    makeTune('green-dolphin', 'swing', 'On Green Dolphin Street', 'Bronislaw Kaper', 'Eb', 155, '4/4', 'ABAC', [
        { label: 'A', repeatStart: true, bars: ['Eb:maj7:maj7:ionian', 'Eb:maj7:maj7:ionian', 'Eb:m7:m7:dorian', 'Eb:m7:m7:dorian', 'F:7#11:7:lydianDominant', 'E:maj7:maj7:lydian', 'Eb:maj7:maj7:ionian', 'Eb:maj7:maj7:ionian'] },
        { label: 'B', ending: '1.', repeatEnd: true, bars: ['F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'Eb:maj7:maj7:ionian', 'Ab:m7:m7:dorian', 'Db:7:7:mixolydian', 'Gb:maj7:maj7:ionian', 'Bb:7:7:mixolydian'] },
        { label: 'C', ending: '2.', bars: ['F:m7:m7:dorian', 'D:m7(b5):m7b5:locrian', 'C:m7:m7:dorian', 'F:7:7:mixolydian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'Eb:maj7:maj7:ionian'] }
    ]),
    makeTune('no-greater-love', 'swing', 'There Is No Greater Love', 'Isham Jones', 'Bb', 135, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['Bb:maj7:maj7:ionian', 'Eb:7:7:mixolydian', 'Ab:7#11:7:lydianDominant', 'G:7alt:7:altered', 'C:7:7:mixolydian', 'C:7:7:mixolydian', 'C:m7:m7:dorian', 'F:7:7:mixolydian'] },
        { label: 'B', bars: ['G:m7:m7:dorian', 'D:7alt:7:altered', 'G:m7:m7:dorian', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'C:7:7:mixolydian', 'C:m7:m7:dorian', 'F:7:7:mixolydian'] },
        { label: 'A', bars: ['Bb:maj7:maj7:ionian', 'Eb:7:7:mixolydian', 'Ab:7#11:7:lydianDominant', 'G:7alt:7:altered', 'C:7:7:mixolydian', 'F:7:7:mixolydian', 'Bb:maj7:maj7:ionian', 'Bb:maj7:maj7:ionian'] }
    ]),
    makeTune('it-could-happen', 'swing', 'It Could Happen to You', 'Jimmy Van Heusen', 'Eb', 140, '4/4', 'ABAC', [
        { label: 'A', repeatStart: true, bars: ['Eb:maj7:maj7:ionian', 'G:m7(b5):m7b5:locrian', 'F:m7:m7:dorian', 'A:m7(b5):m7b5:locrian', 'Eb:maj7:maj7:ionian', 'Ab:maj7:maj7:lydian', 'G:m7:m7:dorian', 'C:7alt:7:altered'] },
        { label: 'B', ending: '1.', repeatEnd: true, bars: ['F:m7:m7:dorian', 'F:m7:m7:dorian', 'F:7:7:mixolydian', 'F:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian'] },
        { label: 'C', ending: '2.', bars: ['F:m7:m7:dorian', 'Db:7#11:7:lydianDominant', 'Eb:maj7:maj7:ionian', 'C:7alt:7:altered', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'Eb:maj7:maj7:ionian'] }
    ]),
    makeTune('alone-together', 'swing', 'Alone Together', 'Arthur Schwartz', 'Dm', 130, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, bars: ['D:m7:m7:dorian', 'E:m7(b5):m7b5:locrian', 'D:m7:m7:dorian', 'E:m7(b5):m7b5:locrian', 'D:m7:m7:dorian', 'A:m7(b5):m7b5:locrian', 'G:m7:m7:dorian', 'E:m7(b5):m7b5:locrian'] },
        { label: '', ending: '1.', repeatEnd: true, bars: ['F:maj7:maj7:ionian', 'E:m7(b5):m7b5:locrian', 'A:7alt:7:altered', 'A:7alt:7:altered'] },
        { label: '', ending: '2.', bars: ['D:m7:m7:dorian', 'D:m7:m7:dorian'] },
        { label: 'B', bars: ['A:m7(b5):m7b5:locrian', 'D:7alt:7:altered', 'G:m7:m7:dorian', 'G:m7:m7:dorian', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:maj7:maj7:ionian', 'A:7alt:7:altered'] },
        { label: 'A', bars: ['D:m7:m7:dorian', 'E:m7(b5):m7b5:locrian', 'D:m7:m7:dorian', 'A:7alt:7:altered', 'G:m7:m7:dorian', 'E:m7(b5):m7b5:locrian', 'A:7alt:7:altered', 'D:m7:m7:dorian'] }
    ]),
    makeTune('out-of-nowhere', 'swing', 'Out of Nowhere', 'Johnny Green', 'G', 135, '4/4', 'ABAC', [
        { label: 'A', repeatStart: true, bars: ['G:maj7:maj7:ionian', 'G:maj7:maj7:ionian', 'Bb:m7:m7:dorian', 'Eb:7:7:mixolydian', 'G:maj7:maj7:ionian', 'G:maj7:maj7:ionian', 'B:m7:m7:dorian', 'E:7alt:7:altered'] },
        { label: 'B', ending: '1.', repeatEnd: true, bars: ['A:m7:m7:dorian', 'E:7alt:7:altered', 'A:m7:m7:dorian', 'A:m7:m7:dorian', 'Bb:m7:m7:dorian', 'Eb:7:7:mixolydian', 'A:m7:m7:dorian', 'D:7:7:mixolydian'] },
        { label: 'C', ending: '2.', bars: ['E:7alt:7:altered', 'A:m7:m7:dorian', 'C:m7:m7:dorian', 'B:m7:m7:dorian', 'A:m7:m7:dorian', 'D:7:7:mixolydian', 'G:maj7:maj7:ionian', 'G:maj7:maj7:ionian'] }
    ]),
    makeTune('honeysuckle-rose', 'swing', 'Honeysuckle Rose', 'Fats Waller', 'F', 155, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['G:m7:m7:dorian', 'C:7:7:mixolydian', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:maj7:maj7:ionian', 'Bb:7:7:mixolydian', 'A:m7:m7:dorian', 'D:7:7:mixolydian'] },
        { label: 'B', bars: ['C:m7:m7:dorian', 'F:7:7:mixolydian', 'Bb:maj7:maj7:ionian', 'Bb:maj7:maj7:ionian', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'G:m7:m7:dorian', 'C:7:7:mixolydian'] },
        { label: 'A', bars: ['G:m7:m7:dorian', 'C:7:7:mixolydian', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:maj7:maj7:ionian', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:maj7:maj7:ionian'] }
    ]),

    // ==================== 2. BEBOP (20) ====================
    makeTune('confirmation', 'bebop', 'Confirmation', 'Charlie Parker', 'F', 190, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['F:maj7:maj7:ionian', 'E:m7(b5):m7b5:locrian', 'D:m7:m7:dorian', 'C:m7:m7:dorian', 'Bb:7:7:mixolydian', 'A:m7:m7:dorian', 'G:7:7:mixolydian', 'G:m7:m7:dorian'] },
        { label: 'B', bars: ['C:m7:m7:dorian', 'F:7:7:mixolydian', 'Bb:maj7:maj7:ionian', 'Bb:maj7:maj7:ionian', 'Eb:m7:m7:dorian', 'Ab:7:7:mixolydian', 'Db:maj7:maj7:ionian', 'G:m7:m7:dorian'] },
        { label: 'A', bars: ['F:maj7:maj7:ionian', 'E:m7(b5):m7b5:locrian', 'D:m7:m7:dorian', 'C:m7:m7:dorian', 'Bb:7:7:mixolydian', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:maj7:maj7:ionian'] }
    ]),
    makeTune('donna-lee', 'bebop', 'Donna Lee', 'Charlie Parker / Miles Davis', 'Ab', 210, '4/4', 'ABAC', [
        { label: 'A', repeatStart: true, bars: ['Ab:maj7:maj7:ionian', 'F:7alt:7:altered', 'Bb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Bb:m7:m7:dorian', 'Eb:7:7:mixolydian', 'Ab:maj7:maj7:ionian', 'Eb:m7:m7:dorian'] },
        { label: 'B', ending: '1.', repeatEnd: true, bars: ['Db:maj7:maj7:ionian', 'Db:m7:m7:dorian', 'Ab:maj7:maj7:ionian', 'F:7alt:7:altered', 'Bb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Bb:m7:m7:dorian', 'Eb:7:7:mixolydian'] },
        { label: 'C', ending: '2.', bars: ['Db:maj7:maj7:ionian', 'Gb:7#11:7:lydianDominant', 'C:m7:m7:dorian', 'F:7alt:7:altered', 'Bb:m7:m7:dorian', 'Eb:7:7:mixolydian', 'Ab:maj7:maj7:ionian', 'Eb:7:7:mixolydian'] }
    ]),
    makeTune('anthropology', 'bebop', 'Anthropology', 'Charlie Parker & Dizzy Gillespie', 'Bb', 220, '4/4', 'AABA (Rhythm)', rhythmChangesSections(0)),
    makeTune('oleo', 'bebop', 'Oleo', 'Sonny Rollins', 'Bb', 210, '4/4', 'AABA (Rhythm)', rhythmChangesSections(0)),
    makeTune('scrapple-apple', 'bebop', 'Scrapple from the Apple', 'Charlie Parker', 'F', 185, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['G:m7:m7:dorian', 'C:7:7:mixolydian', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:maj7:maj7:ionian', 'Bb:7:7:mixolydian', 'G:m7:m7:dorian', 'C:7:7:mixolydian'] },
        { label: 'B', bars: ['A:7:7:mixolydian', 'A:7:7:mixolydian', 'D:7:7:mixolydian', 'D:7:7:mixolydian', 'G:7:7:mixolydian', 'G:7:7:mixolydian', 'C:7:7:mixolydian', 'C:7:7:mixolydian'] },
        { label: 'A', bars: ['G:m7:m7:dorian', 'C:7:7:mixolydian', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:maj7:maj7:ionian', 'Bb:7:7:mixolydian', 'F:maj7:maj7:ionian', 'C:7:7:mixolydian'] }
    ]),
    makeTune('ornithology', 'bebop', 'Ornithology', 'Charlie Parker', 'G', 195, '4/4', 'ABAC', [
        { label: 'A', repeatStart: true, bars: ['G:maj7:maj7:ionian', 'G:maj7:maj7:ionian', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:maj7:maj7:ionian', 'F:maj7:maj7:ionian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian'] },
        { label: 'B', ending: '1.', repeatEnd: true, bars: ['Eb:maj7:maj7:ionian', 'A:m7(b5):m7b5:locrian', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'B:m7:m7:dorian', 'E:7alt:7:altered', 'A:m7:m7:dorian', 'D:7:7:mixolydian'] },
        { label: 'C', ending: '2.', bars: ['Eb:maj7:maj7:ionian', 'D:7alt:7:altered', 'G:maj7:maj7:ionian', 'E:7alt:7:altered', 'A:m7:m7:dorian', 'D:7:7:mixolydian', 'G:maj7:maj7:ionian', 'D:7:7:mixolydian'] }
    ]),
    makeTune('billies-bounce', 'bebop', "Billie's Bounce", 'Charlie Parker', 'F', 175, '4/4', '12-bar Blues', jazzBluesSections(-5)),
    makeTune('nows-the-time', 'bebop', "Now's the Time", 'Charlie Parker', 'F', 155, '4/4', '12-bar Blues', jazzBluesSections(-5)),
    makeTune('yardbird-suite', 'bebop', 'Yardbird Suite', 'Charlie Parker', 'C', 175, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['C:maj7:maj7:ionian', 'F:m7:m7:dorian', 'C:maj7:maj7:ionian', 'D:7:7:mixolydian', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'E:m7:m7:dorian', 'D:m7:m7:dorian'] },
        { label: 'B', bars: ['E:m7:m7:dorian', 'F#:m7(b5):m7b5:locrian', 'E:m7:m7:dorian', 'A:7:7:mixolydian', 'D:7:7:mixolydian', 'D:7:7:mixolydian', 'D:m7:m7:dorian', 'G:7:7:mixolydian'] },
        { label: 'A', bars: ['C:maj7:maj7:ionian', 'F:m7:m7:dorian', 'C:maj7:maj7:ionian', 'D:7:7:mixolydian', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'C:maj7:maj7:ionian', 'G:7:7:mixolydian'] }
    ]),
    makeTune('joy-spring', 'bebop', 'Joy Spring', 'Clifford Brown', 'F', 180, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, bars: ['F:maj7:maj7:ionian', 'G:m7:m7:dorian', 'F:maj7:maj7:ionian', 'Bb:m7:m7:dorian', 'A:m7:m7:dorian', 'G:m7:m7:dorian', 'F:maj7:maj7:ionian', 'Ab:m7:m7:dorian'] },
        { label: 'A2', bars: ['Gb:maj7:maj7:ionian', 'Ab:m7:m7:dorian', 'Gb:maj7:maj7:ionian', 'B:m7:m7:dorian', 'Bb:m7:m7:dorian', 'Ab:m7:m7:dorian', 'Gb:maj7:maj7:ionian', 'A:m7:m7:dorian'] },
        { label: 'B', bars: ['G:maj7:maj7:ionian', 'C:m7:m7:dorian', 'Bb:maj7:maj7:ionian', 'Eb:m7:m7:dorian', 'Db:maj7:maj7:ionian', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'C:7:7:mixolydian'] },
        { label: 'A', bars: ['F:maj7:maj7:ionian', 'G:m7:m7:dorian', 'F:maj7:maj7:ionian', 'Bb:m7:m7:dorian', 'A:m7:m7:dorian', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:maj7:maj7:ionian'] }
    ]),
    makeTune('night-in-tunisia', 'bebop', 'A Night in Tunisia', 'Dizzy Gillespie', 'Dm', 175, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['Eb:7#11:7:lydianDominant', 'D:m7:m7:dorian', 'Eb:7#11:7:lydianDominant', 'D:m7:m7:dorian', 'Eb:7#11:7:lydianDominant', 'D:m7:m7:dorian', 'E:m7(b5):m7b5:locrian', 'D:m7:m7:dorian'] },
        { label: 'B', bars: ['A:m7(b5):m7b5:locrian', 'D:7alt:7:altered', 'G:m7:m7:dorian', 'G:m7:m7:dorian', 'G:m7(b5):m7b5:locrian', 'C:7alt:7:altered', 'F:maj7:maj7:ionian', 'E:m7(b5):m7b5:locrian'] },
        { label: 'A', bars: ['Eb:7#11:7:lydianDominant', 'D:m7:m7:dorian', 'Eb:7#11:7:lydianDominant', 'D:m7:m7:dorian', 'Eb:7#11:7:lydianDominant', 'D:m7:m7:dorian', 'A:7alt:7:altered', 'D:m7:m7:dorian'] }
    ]),
    makeTune('cherokee', 'bebop', 'Cherokee', 'Ray Noble', 'Bb', 240, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['Bb:maj7:maj7:ionian', 'F:m7:m7:dorian', 'Eb:maj7:maj7:ionian', 'Ab:7#11:7:lydianDominant', 'Bb:maj7:maj7:ionian', 'C:7:7:mixolydian', 'C:m7:m7:dorian', 'F:7:7:mixolydian'] },
        { label: 'B', bars: ['C#:m7:m7:dorian', 'F#:7:7:mixolydian', 'B:maj7:maj7:ionian', 'B:m7:m7:dorian', 'E:7:7:mixolydian', 'A:maj7:maj7:ionian', 'A:m7:m7:dorian', 'D:7:7:mixolydian'] },
        { label: 'A', bars: ['Bb:maj7:maj7:ionian', 'F:m7:m7:dorian', 'Eb:maj7:maj7:ionian', 'Ab:7#11:7:lydianDominant', 'Bb:maj7:maj7:ionian', 'C:m7:m7:dorian', 'F:7:7:mixolydian', 'Bb:maj7:maj7:ionian'] }
    ]),
    makeTune('blues-for-alice', 'bebop', 'Blues for Alice', 'Charlie Parker', 'F', 175, '4/4', 'Bird Blues (12)', [
        { label: 'A (Bird Blues)', repeatStart: true, repeatEnd: true, bars: ['F:maj7:maj7:ionian', 'E:m7(b5):m7b5:locrian', 'D:m7:m7:dorian', 'C:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Bb:m7:m7:dorian', 'A:m7:m7:dorian', 'Ab:m7:m7:dorian', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:maj7:maj7:ionian', 'G:m7:m7:dorian'] }
    ]),
    makeTune('au-privave', 'bebop', 'Au Privave', 'Charlie Parker', 'F', 180, '4/4', '12-bar Blues', jazzBluesSections(-5)),
    makeTune('hot-house', 'bebop', 'Hot House', 'Tadd Dameron', 'C', 190, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['G:m7(b5):m7b5:locrian', 'C:7alt:7:altered', 'F:m7:m7:dorian', 'F:m7:m7:dorian', 'D:m7(b5):m7b5:locrian', 'G:7alt:7:altered', 'C:maj7:maj7:ionian', 'C:maj7:maj7:ionian'] },
        { label: 'B', bars: ['C:m7:m7:dorian', 'F:7:7:mixolydian', 'Bb:maj7:maj7:ionian', 'Bb:maj7:maj7:ionian', 'Ab:7#11:7:lydianDominant', 'Ab:7#11:7:lydianDominant', 'D:m7(b5):m7b5:locrian', 'G:7alt:7:altered'] },
        { label: 'A', bars: ['G:m7(b5):m7b5:locrian', 'C:7alt:7:altered', 'F:m7:m7:dorian', 'F:m7:m7:dorian', 'D:m7(b5):m7b5:locrian', 'G:7alt:7:altered', 'C:maj7:maj7:ionian', 'G:7alt:7:altered'] }
    ]),
    makeTune('groovin-high', 'bebop', "Groovin' High", 'Dizzy Gillespie', 'Eb', 180, '4/4', 'ABAC', [
        { label: 'A', repeatStart: true, bars: ['Eb:maj7:maj7:ionian', 'Eb:maj7:maj7:ionian', 'A:m7:m7:dorian', 'D:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'Eb:maj7:maj7:ionian', 'G:m7:m7:dorian', 'C:7:7:mixolydian'] },
        { label: 'B', ending: '1.', repeatEnd: true, bars: ['F:m7:m7:dorian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'Bb:7:7:mixolydian'] },
        { label: 'C', ending: '2.', bars: ['F:m7:m7:dorian', 'Db:7#11:7:lydianDominant', 'Eb:maj7:maj7:ionian', 'C:7alt:7:altered', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'Eb:maj7:maj7:ionian'] }
    ]),
    makeTune('lady-bird', 'bebop', 'Lady Bird', 'Tadd Dameron', 'C', 165, '4/4', '16-bar', [
        { label: 'A (16)', repeatStart: true, repeatEnd: true, bars: ['C:maj7:maj7:ionian', 'C:maj7:maj7:ionian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'C:maj7:maj7:ionian', 'C:maj7:maj7:ionian', 'Bb:m7:m7:dorian', 'Eb:7:7:mixolydian', 'Ab:maj7:maj7:ionian', 'Ab:maj7:maj7:ionian', 'A:m7:m7:dorian', 'D:7:7:mixolydian', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'C:maj7:maj7:ionian', 'Ab:maj7:maj7:lydian'] }
    ]),
    makeTune('half-nelson', 'bebop', 'Half Nelson', 'Miles Davis', 'C', 185, '4/4', '16-bar', [
        { label: 'A (16)', repeatStart: true, repeatEnd: true, bars: ['C:maj7:maj7:ionian', 'C:maj7:maj7:ionian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'C:maj7:maj7:ionian', 'C:maj7:maj7:ionian', 'C:m7:m7:dorian', 'F:7:7:mixolydian', 'Bb:maj7:maj7:ionian', 'Bb:maj7:maj7:ionian', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'E:m7:m7:dorian', 'A:7:7:mixolydian', 'D:m7:m7:dorian', 'G:7:7:mixolydian'] }
    ]),
    makeTune('airegin', 'bebop', 'Airegin', 'Sonny Rollins', 'Fm', 210, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['F:m7:m7:dorian', 'C:7alt:7:altered', 'F:m7:m7:dorian', 'F:7alt:7:altered', 'Bb:m7:m7:dorian', 'F:7alt:7:altered', 'Bb:m7:m7:dorian', 'G:m7(b5):m7b5:locrian'] },
        { label: 'B', bars: ['Db:maj7:maj7:ionian', 'Db:maj7:maj7:ionian', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'C:maj7:maj7:ionian', 'C:m7:m7:dorian', 'F:7:7:mixolydian', 'Bb:maj7:maj7:ionian'] },
        { label: 'A', bars: ['Bb:m7:m7:dorian', 'Eb:7:7:mixolydian', 'Ab:maj7:maj7:ionian', 'G:m7(b5):m7b5:locrian', 'C:7alt:7:altered', 'F:m7:m7:dorian', 'G:m7(b5):m7b5:locrian', 'C:7alt:7:altered'] }
    ]),
    makeTune('moose-the-mooche', 'bebop', 'Moose the Mooche', 'Charlie Parker', 'Bb', 215, '4/4', 'AABA (Rhythm)', rhythmChangesSections(0)),

    // ==================== 3. HARD BOP & POST-BOP (20) ====================
    makeTune('blue-bossa', 'hardbop', 'Blue Bossa', 'Kenny Dorham', 'Cm', 145, '4/4', '16-bar', [
        { label: 'A (16)', repeatStart: true, repeatEnd: true, bars: ['C:m7:m7:dorian', 'C:m7:m7:dorian', 'F:m7:m7:dorian', 'F:m7:m7:dorian', 'D:m7(b5):m7b5:locrian', 'G:7alt:7:altered', 'C:m7:m7:dorian', 'C:m7:m7:dorian', 'Eb:m7:m7:dorian', 'Ab:7:7:mixolydian', 'Db:maj7:maj7:ionian', 'Db:maj7:maj7:ionian', 'D:m7(b5):m7b5:locrian', 'G:7alt:7:altered', 'C:m7:m7:dorian', 'G:7alt:7:altered'] }
    ]),
    makeTune('song-for-my-father', 'hardbop', 'Song for My Father', 'Horace Silver', 'Fm', 125, '4/4', 'AAB (24)', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['F:m7:m7:dorian', 'F:m7:m7:dorian', 'Eb:7:7:mixolydian', 'Eb:7:7:mixolydian', 'Db:7#11:7:lydianDominant', 'C:7alt:7:altered', 'F:m7:m7:dorian', 'F:m7:m7:dorian'] },
        { label: 'B', bars: ['Eb:7:7:mixolydian', 'Eb:7:7:mixolydian', 'F:m7:m7:dorian', 'F:m7:m7:dorian', 'Db:7#11:7:lydianDominant', 'C:7alt:7:altered', 'F:m7:m7:dorian', 'F:m7:m7:dorian'] }
    ]),
    makeTune('moanin', 'hardbop', "Moanin'", 'Bobby Timmons', 'Fm', 125, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['F:m7:m7:dorian', 'Eb:7:7:mixolydian', 'Db:7#11:7:lydianDominant', 'C:7alt:7:altered', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'G:m7(b5):m7b5:locrian', 'C:7alt:7:altered'] },
        { label: 'B', bars: ['F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'Eb:maj7:maj7:ionian', 'D:m7(b5):m7b5:locrian', 'G:7alt:7:altered', 'C:7alt:7:altered', 'C:7alt:7:altered'] },
        { label: 'A', bars: ['F:m7:m7:dorian', 'Eb:7:7:mixolydian', 'Db:7#11:7:lydianDominant', 'C:7alt:7:altered', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'F:m7:m7:dorian', 'C:7alt:7:altered'] }
    ]),
    makeTune('recorda-me', 'hardbop', 'Recorda Me', 'Joe Henderson', 'Am', 160, '4/4', '16-bar', [
        { label: 'A (16)', repeatStart: true, repeatEnd: true, bars: ['A:m7:m7:dorian', 'A:m7:m7:dorian', 'A:m7:m7:dorian', 'A:m7:m7:dorian', 'C:m7:m7:dorian', 'C:m7:m7:dorian', 'C:m7:m7:dorian', 'F:7:7:mixolydian', 'Bb:maj7:maj7:ionian', 'Bb:m7:m7:dorian', 'Ab:maj7:maj7:ionian', 'G:m7:m7:dorian', 'F#:maj7:maj7:ionian', 'E:7alt:7:altered', 'A:m7:m7:dorian', 'E:7alt:7:altered'] }
    ]),
    makeTune('tune-up', 'hardbop', 'Tune Up', 'Eddie Vinson / Miles Davis', 'D', 175, '4/4', '16-bar', [
        { label: 'A (16)', repeatStart: true, repeatEnd: true, bars: ['E:m7:m7:dorian', 'A:7:7:mixolydian', 'D:maj7:maj7:ionian', 'D:maj7:maj7:ionian', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'C:maj7:maj7:ionian', 'C:maj7:maj7:ionian', 'C:m7:m7:dorian', 'F:7:7:mixolydian', 'Bb:maj7:maj7:ionian', 'Bb:maj7:maj7:ionian', 'E:m7:m7:dorian', 'F:7:7:mixolydian', 'Bb:maj7:maj7:ionian', 'A:7:7:mixolydian'] }
    ]),
    makeTune('solar', 'hardbop', 'Solar', 'Miles Davis / Chuck Wayne', 'Cm', 165, '4/4', '12-bar', [
        { label: 'A (12)', repeatStart: true, repeatEnd: true, bars: ['C:m7:m7:dorian', 'C:m7:m7:dorian', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:maj7:maj7:ionian', 'F:maj7:maj7:ionian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'Eb:m7:m7:dorian', 'Db:maj7:maj7:ionian', 'D:m7(b5):m7b5:locrian'] }
    ]),
    makeTune('nardis', 'hardbop', 'Nardis', 'Miles Davis', 'Em', 145, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['E:m7:m7:phrygian', 'F:maj7:maj7:lydian', 'B:7alt:7:altered', 'C:maj7:maj7:lydian', 'A:m7:m7:dorian', 'F:maj7:maj7:lydian', 'E:maj7:maj7:ionian', 'E:m7:m7:phrygian'] },
        { label: 'B', bars: ['A:m7:m7:dorian', 'F:maj7:maj7:lydian', 'A:m7:m7:dorian', 'F:maj7:maj7:lydian', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'C:maj7:maj7:ionian', 'F:maj7:maj7:lydian'] },
        { label: 'A', bars: ['E:m7:m7:phrygian', 'F:maj7:maj7:lydian', 'B:7alt:7:altered', 'C:maj7:maj7:lydian', 'A:m7:m7:dorian', 'F:maj7:maj7:lydian', 'E:m7:m7:dorian', 'E:m7:m7:phrygian'] }
    ]),
    makeTune('footprints', 'hardbop', 'Footprints', 'Wayne Shorter', 'Cm', 145, '3/4', '12-bar (3/4)', [
        { label: 'A (3/4)', repeatStart: true, repeatEnd: true, bars: ['C:m7:m7:dorian', 'C:m7:m7:dorian', 'C:m7:m7:dorian', 'C:m7:m7:dorian', 'F:m7:m7:dorian', 'F:m7:m7:dorian', 'C:m7:m7:dorian', 'C:m7:m7:dorian', 'F#:m7(b5):m7b5:locrian', 'F:7#11:7:lydianDominant', 'C:m7:m7:dorian', 'C:m7:m7:dorian'] }
    ]),
    makeTune('speak-no-evil', 'hardbop', 'Speak No Evil', 'Wayne Shorter', 'Cm', 140, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['C:m7:m7:dorian', 'Db:maj7:maj7:lydian', 'C:m7:m7:dorian', 'Db:maj7:maj7:lydian', 'C:m7:m7:dorian', 'Db:maj7:maj7:lydian', 'A:m7(b5):m7b5:locrian', 'G:7alt:7:altered'] },
        { label: 'B', bars: ['C#:m7:m7:dorian', 'C#:m7:m7:dorian', 'D:maj7:maj7:lydian', 'D:maj7:maj7:lydian', 'B:m7:m7:dorian', 'B:m7:m7:dorian', 'C:maj7:maj7:lydian', 'G:7alt:7:altered'] },
        { label: 'A', bars: ['C:m7:m7:dorian', 'Db:maj7:maj7:lydian', 'C:m7:m7:dorian', 'Db:maj7:maj7:lydian', 'C:m7:m7:dorian', 'Db:maj7:maj7:lydian', 'C:m7:m7:dorian', 'C:m7:m7:dorian'] }
    ]),
    makeTune('dolphin-dance', 'hardbop', 'Dolphin Dance', 'Herbie Hancock', 'Eb', 130, '4/4', 'ABCD', [
        { label: 'A', bars: ['Eb:maj7:maj7:ionian', 'C:m7:m7:dorian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'A:m7:m7:dorian', 'D:7:7:mixolydian', 'G:maj7:maj7:ionian'] },
        { label: 'B', bars: ['C:m7:m7:dorian', 'F:7:7:mixolydian', 'Bb:maj7:maj7:ionian', 'Ab:7#11:7:lydianDominant', 'G:m7:m7:dorian', 'C:7alt:7:altered', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian'] }
    ]),
    makeTune('giant-steps', 'hardbop', 'Giant Steps', 'John Coltrane', 'B', 240, '4/4', '16-bar', [
        { label: 'A (16)', repeatStart: true, repeatEnd: true, bars: ['B:maj7:maj7:ionian', 'D:7:7:mixolydian', 'G:maj7:maj7:ionian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'A:m7:m7:dorian', 'D:7:7:mixolydian', 'G:maj7:maj7:ionian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'F#:7:7:mixolydian', 'B:maj7:maj7:ionian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'C#:m7:m7:dorian'] }
    ]),
    makeTune('moments-notice', 'hardbop', "Moment's Notice", 'John Coltrane', 'Eb', 215, '4/4', 'ABAC', [
        { label: 'A', repeatStart: true, bars: ['E:m7:m7:dorian', 'A:7:7:mixolydian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'Ab:m7:m7:dorian', 'D:m7:m7:dorian', 'G:7:7:mixolydian'] },
        { label: 'B', ending: '1.', repeatEnd: true, bars: ['Eb:m7:m7:dorian', 'Ab:7:7:mixolydian', 'Db:maj7:maj7:ionian', 'D:m7:m7:dorian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'Bb:7:7:mixolydian'] },
        { label: 'C', ending: '2.', bars: ['Eb:m7:m7:dorian', 'Ab:7:7:mixolydian', 'Db:maj7:maj7:ionian', 'G:7alt:7:altered', 'C:m7:m7:dorian', 'F:7:7:mixolydian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian'] }
    ]),
    makeTune('stablemates', 'hardbop', 'Stablemates', 'Benny Golson', 'Db', 155, '4/4', 'ABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['E:m7:m7:dorian', 'A:7:7:mixolydian', 'Eb:m7:m7:dorian', 'Ab:7:7:mixolydian', 'E:m7:m7:dorian', 'A:7:7:mixolydian', 'Db:maj7:maj7:ionian', 'Ab:7:7:mixolydian'] },
        { label: 'B', bars: ['Ab:m7:m7:dorian', 'Db:7:7:mixolydian', 'Gb:maj7:maj7:ionian', 'Gb:m7:m7:dorian', 'F:m7:m7:dorian', 'Bb:7alt:7:altered', 'Eb:m7:m7:dorian', 'Ab:7:7:mixolydian'] }
    ]),
    makeTune('whisper-not', 'hardbop', 'Whisper Not', 'Benny Golson', 'Cm', 120, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['C:m7:m7:dorian', 'C:m7:m7:dorian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'D:m7(b5):m7b5:locrian', 'G:7alt:7:altered', 'C:m7:m7:dorian'] },
        { label: 'B', bars: ['A:m7(b5):m7b5:locrian', 'D:7alt:7:altered', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'D:m7(b5):m7b5:locrian', 'G:7alt:7:altered'] },
        { label: 'A', bars: ['C:m7:m7:dorian', 'C:m7:m7:dorian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'D:m7(b5):m7b5:locrian', 'G:7alt:7:altered', 'C:m7:m7:dorian'] }
    ]),
    makeTune('killer-joe', 'hardbop', 'Killer Joe', 'Benny Golson', 'C', 115, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['C:7:7:mixolydian', 'Bb:7:7:mixolydian', 'C:7:7:mixolydian', 'Bb:7:7:mixolydian', 'C:7:7:mixolydian', 'Bb:7:7:mixolydian', 'C:7:7:mixolydian', 'Bb:7:7:mixolydian'] },
        { label: 'B', bars: ['E:m7:m7:dorian', 'A:7alt:7:altered', 'A:m7:m7:dorian', 'D:7:7:mixolydian', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'Eb:m7:m7:dorian', 'Ab:7:7:mixolydian'] },
        { label: 'A', bars: ['C:7:7:mixolydian', 'Bb:7:7:mixolydian', 'C:7:7:mixolydian', 'Bb:7:7:mixolydian', 'C:7:7:mixolydian', 'Bb:7:7:mixolydian', 'C:7:7:mixolydian', 'Bb:7:7:mixolydian'] }
    ]),
    makeTune('work-song', 'hardbop', 'Work Song', 'Nat Adderley', 'Fm', 145, '4/4', '16-bar', [
        { label: 'A (16)', repeatStart: true, repeatEnd: true, bars: ['F:m7:m7:dorian', 'F:m7:m7:dorian', 'F:m7:m7:dorian', 'F:m7:m7:dorian', 'F:m7:m7:dorian', 'F:m7:m7:dorian', 'C:7alt:7:altered', 'C:7alt:7:altered', 'F:m7:m7:dorian', 'F:m7:m7:dorian', 'Bb:m7:m7:dorian', 'Bb:m7:m7:dorian', 'Db:7#11:7:lydianDominant', 'C:7alt:7:altered', 'F:m7:m7:dorian', 'C:7alt:7:altered'] }
    ]),
    makeTune('ceora', 'hardbop', 'Ceora', 'Lee Morgan', 'Ab', 135, '4/4', 'AB (16)', [
        { label: 'A (16)', repeatStart: true, repeatEnd: true, bars: ['Ab:maj7:maj7:ionian', 'Bb:m7:m7:dorian', 'C:m7:m7:dorian', 'F:m7:m7:dorian', 'Bb:m7:m7:dorian', 'Eb:7:7:mixolydian', 'Ab:maj7:maj7:ionian', 'Eb:m7:m7:dorian', 'Db:maj7:maj7:ionian', 'Db:m7:m7:dorian', 'C:m7:m7:dorian', 'F:7alt:7:altered', 'Bb:m7:m7:dorian', 'Eb:7:7:mixolydian', 'Ab:maj7:maj7:ionian', 'Eb:7:7:mixolydian'] }
    ]),
    makeTune('doxy', 'hardbop', 'Doxy', 'Sonny Rollins', 'Bb', 135, '4/4', '16-bar', [
        { label: 'A (16)', repeatStart: true, repeatEnd: true, bars: ['Bb:7:7:mixolydian', 'G:7:7:mixolydian', 'C:7:7:mixolydian', 'F:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Eb:7:7:mixolydian', 'Eb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'G:7:7:mixolydian', 'C:7:7:mixolydian', 'F:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Eb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'F:7:7:mixolydian'] }
    ]),
    makeTune('st-thomas', 'hardbop', 'St. Thomas', 'Sonny Rollins', 'C', 175, '4/4', '16-bar', [
        { label: 'A (16)', repeatStart: true, repeatEnd: true, bars: ['C:maj7:maj7:ionian', 'E:m7:m7:dorian', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'C:maj7:maj7:ionian', 'E:m7:m7:dorian', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'E:m7(b5):m7b5:locrian', 'A:7alt:7:altered', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'C:maj7:maj7:ionian', 'F:maj7:maj7:ionian', 'D:m7:m7:dorian', 'C:maj7:maj7:ionian'] }
    ]),
    makeTune('tenor-madness', 'hardbop', 'Tenor Madness', 'Sonny Rollins', 'Bb', 180, '4/4', '12-bar Blues', jazzBluesSections(0)),

    // ==================== 4. MODAL & JAZZ MODERNO (20) ====================
    makeTune('so-what', 'modal', 'So What', 'Miles Davis', 'Dm', 136, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian'] },
        { label: 'B', bars: ['Eb:m7:m7:dorian', 'Eb:m7:m7:dorian', 'Eb:m7:m7:dorian', 'Eb:m7:m7:dorian', 'Eb:m7:m7:dorian', 'Eb:m7:m7:dorian', 'Eb:m7:m7:dorian', 'Eb:m7:m7:dorian'] },
        { label: 'A', bars: ['D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian'] }
    ]),
    makeTune('impressions', 'modal', 'Impressions', 'John Coltrane', 'Dm', 220, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian'] },
        { label: 'B', bars: ['Eb:m7:m7:dorian', 'Eb:m7:m7:dorian', 'Eb:m7:m7:dorian', 'Eb:m7:m7:dorian', 'Eb:m7:m7:dorian', 'Eb:m7:m7:dorian', 'Eb:m7:m7:dorian', 'Eb:m7:m7:dorian'] },
        { label: 'A', bars: ['D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian'] }
    ]),
    makeTune('maiden-voyage', 'modal', 'Maiden Voyage', 'Herbie Hancock', 'D7sus', 120, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['D:7:7:mixolydian', 'D:7:7:mixolydian', 'D:7:7:mixolydian', 'D:7:7:mixolydian', 'F:7:7:mixolydian', 'F:7:7:mixolydian', 'F:7:7:mixolydian', 'F:7:7:mixolydian'] },
        { label: 'B', bars: ['Eb:7:7:mixolydian', 'Eb:7:7:mixolydian', 'Eb:7:7:mixolydian', 'Eb:7:7:mixolydian', 'Db:m7:m7:dorian', 'Db:m7:m7:dorian', 'Db:m7:m7:dorian', 'Db:m7:m7:dorian'] },
        { label: 'A', bars: ['D:7:7:mixolydian', 'D:7:7:mixolydian', 'D:7:7:mixolydian', 'D:7:7:mixolydian', 'F:7:7:mixolydian', 'F:7:7:mixolydian', 'F:7:7:mixolydian', 'F:7:7:mixolydian'] }
    ]),
    makeTune('cantaloupe-island', 'modal', 'Cantaloupe Island', 'Herbie Hancock', 'Fm', 115, '4/4', '16-bar', [
        { label: 'A (16)', repeatStart: true, repeatEnd: true, bars: ['F:m7:m7:dorian', 'F:m7:m7:dorian', 'F:m7:m7:dorian', 'F:m7:m7:dorian', 'Db:7#11:7:lydianDominant', 'Db:7#11:7:lydianDominant', 'Db:7#11:7:lydianDominant', 'Db:7#11:7:lydianDominant', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'F:m7:m7:dorian', 'F:m7:m7:dorian', 'F:m7:m7:dorian', 'F:m7:m7:dorian'] }
    ]),
    makeTune('watermelon-man', 'modal', 'Watermelon Man', 'Herbie Hancock', 'F', 120, '4/4', '16-bar Blues', [
        { label: 'A (16)', repeatStart: true, repeatEnd: true, bars: ['F:7:7:mixolydian', 'F:7:7:mixolydian', 'F:7:7:mixolydian', 'F:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'F:7:7:mixolydian', 'F:7:7:mixolydian', 'C:7:7:mixolydian', 'Bb:7:7:mixolydian', 'C:7:7:mixolydian', 'Bb:7:7:mixolydian', 'C:7:7:mixolydian', 'Bb:7:7:mixolydian', 'F:7:7:mixolydian', 'F:7:7:mixolydian'] }
    ]),
    makeTune('little-sunflower', 'modal', 'Little Sunflower', 'Freddie Hubbard', 'Dm', 125, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian'] },
        { label: 'B', bars: ['Eb:maj7:maj7:lydian', 'Eb:maj7:maj7:lydian', 'Eb:maj7:maj7:lydian', 'Eb:maj7:maj7:lydian', 'D:maj7:maj7:lydian', 'D:maj7:maj7:lydian', 'D:maj7:maj7:lydian', 'D:maj7:maj7:lydian'] },
        { label: 'A', bars: ['D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'D:m7:m7:dorian'] }
    ]),
    makeTune('chameleon', 'modal', 'Chameleon', 'Herbie Hancock', 'Bbm', 105, '4/4', 'Vamp (8)', [
        { label: 'Vamp', repeatStart: true, repeatEnd: true, bars: ['Bb:m7:m7:dorian', 'Eb:7:7:mixolydian', 'Bb:m7:m7:dorian', 'Eb:7:7:mixolydian', 'Bb:m7:m7:dorian', 'Eb:7:7:mixolydian', 'Bb:m7:m7:dorian', 'Eb:7:7:mixolydian'] }
    ]),
    makeTune('red-clay', 'modal', 'Red Clay', 'Freddie Hubbard', 'C#m', 128, '4/4', '16-bar', [
        { label: 'A (16)', repeatStart: true, repeatEnd: true, bars: ['C#:m7:m7:dorian', 'C#:m7:m7:dorian', 'B:m7:m7:dorian', 'B:m7:m7:dorian', 'A:maj7:maj7:lydian', 'A:maj7:maj7:lydian', 'G#:7alt:7:altered', 'G#:7alt:7:altered', 'C#:m7:m7:dorian', 'C#:m7:m7:dorian', 'B:m7:m7:dorian', 'B:m7:m7:dorian', 'A:maj7:maj7:lydian', 'G#:7alt:7:altered', 'C#:m7:m7:dorian', 'G#:7alt:7:altered'] }
    ]),
    makeTune('spain', 'modal', 'Spain', 'Chick Corea', 'Bm', 190, '4/4', 'Montuno', [
        { label: 'Montuno', repeatStart: true, repeatEnd: true, bars: ['G:maj7:maj7:lydian', 'G:maj7:maj7:lydian', 'F#:7alt:7:altered', 'F#:7alt:7:altered', 'E:m7:m7:dorian', 'A:7:7:mixolydian', 'D:maj7:maj7:ionian', 'G:maj7:maj7:lydian', 'C#:7alt:7:altered', 'F#:7alt:7:altered', 'B:m7:m7:dorian', 'B:7alt:7:altered'] }
    ]),
    makeTune('milestones', 'modal', 'Milestones (Modal)', 'Miles Davis', 'Gm', 210, '4/4', 'AABBA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['G:m7:m7:dorian', 'G:m7:m7:dorian', 'G:m7:m7:dorian', 'G:m7:m7:dorian', 'G:m7:m7:dorian', 'G:m7:m7:dorian', 'G:m7:m7:dorian', 'G:m7:m7:dorian'] },
        { label: 'B', repeatStart: true, repeatEnd: true, bars: ['A:m7:m7:aeolian', 'A:m7:m7:aeolian', 'A:m7:m7:aeolian', 'A:m7:m7:aeolian', 'A:m7:m7:aeolian', 'A:m7:m7:aeolian', 'A:m7:m7:aeolian', 'A:m7:m7:aeolian'] },
        { label: 'A', bars: ['G:m7:m7:dorian', 'G:m7:m7:dorian', 'G:m7:m7:dorian', 'G:m7:m7:dorian', 'G:m7:m7:dorian', 'G:m7:m7:dorian', 'G:m7:m7:dorian', 'G:m7:m7:dorian'] }
    ]),
    makeTune('passion-dance', 'modal', 'Passion Dance', 'McCoy Tyner', 'F7sus', 210, '4/4', 'Modal (16)', [
        { label: 'A (Modal)', repeatStart: true, repeatEnd: true, bars: ['F:7:7:mixolydian', 'F:7:7:mixolydian', 'F:7:7:mixolydian', 'F:7:7:mixolydian', 'F:7:7:mixolydian', 'F:7:7:mixolydian', 'F:7:7:mixolydian', 'F:7:7:mixolydian', 'Eb:7:7:mixolydian', 'Eb:7:7:mixolydian', 'F:7:7:mixolydian', 'F:7:7:mixolydian', 'G:7:7:mixolydian', 'F:7:7:mixolydian', 'F:7:7:mixolydian', 'F:7:7:mixolydian'] }
    ]),
    makeTune('equinox', 'modal', 'Equinox', 'John Coltrane', 'C#m', 120, '4/4', 'Minor Blues', minorBluesSections(1)),
    makeTune('mr-pc', 'modal', 'Mr. P.C.', 'John Coltrane', 'Cm', 230, '4/4', 'Minor Blues', minorBluesSections(0)),
    makeTune('freddie-freeloader', 'modal', 'Freddie Freeloader', 'Miles Davis', 'Bb', 125, '4/4', '12-bar Blues', [
        { label: 'A (Blues)', repeatStart: true, repeatEnd: true, bars: ['Bb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Eb:7:7:mixolydian', 'Eb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'F:7:7:mixolydian', 'Eb:7:7:mixolydian', 'Ab:7#11:7:lydianDominant', 'Ab:7#11:7:lydianDominant'] }
    ]),
    makeTune('all-blues', 'modal', 'All Blues', 'Miles Davis', 'G', 135, '3/4', '12-bar (3/4)', [
        { label: 'A (3/4)', repeatStart: true, repeatEnd: true, bars: ['G:7:7:mixolydian', 'G:7:7:mixolydian', 'G:7:7:mixolydian', 'G:7:7:mixolydian', 'C:7:7:mixolydian', 'C:7:7:mixolydian', 'G:7:7:mixolydian', 'G:7:7:mixolydian', 'D:7alt:7:altered', 'Eb:7#11:7:lydianDominant', 'G:7:7:mixolydian', 'G:7:7:mixolydian'] }
    ]),
    makeTune('freedom-jazz-dance', 'modal', 'Freedom Jazz Dance', 'Eddie Harris', 'Bb', 155, '4/4', '16-bar Modal', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['Bb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Eb:7:7:mixolydian', 'Eb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'F:7:7:mixolydian', 'Eb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Bb:7:7:mixolydian'] }
    ]),
    makeTune('strasbourg-st-denis', 'modal', 'Strasbourg / St. Denis', 'Roy Hargrove', 'Ab', 112, '4/4', 'AB (16)', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['Bb:m7:m7:dorian', 'C:m7:m7:dorian', 'Db:maj7:maj7:lydian', 'Db:maj7:maj7:lydian', 'Bb:m7:m7:dorian', 'C:7alt:7:altered', 'F:m7:m7:dorian', 'F:m7:m7:dorian'] },
        { label: 'B', bars: ['Bb:m7:m7:dorian', 'Eb:7:7:mixolydian', 'Ab:maj7:maj7:ionian', 'Db:maj7:maj7:lydian', 'G:m7(b5):m7b5:locrian', 'C:7alt:7:altered', 'F:m7:m7:dorian', 'F:m7:m7:dorian'] }
    ]),
    makeTune('afro-blue', 'modal', 'Afro Blue', 'Mongo Santamaría', 'Fm', 165, '3/4', '12-bar (3/4)', [
        { label: 'A (3/4)', repeatStart: true, repeatEnd: true, bars: ['F:m7:m7:dorian', 'F:m7:m7:dorian', 'G:m7:m7:dorian', 'F:m7:m7:dorian', 'Eb:maj7:maj7:ionian', 'Db:maj7:maj7:lydian', 'F:m7:m7:dorian', 'F:m7:m7:dorian', 'Eb:7:7:mixolydian', 'Db:maj7:maj7:lydian', 'C:7alt:7:altered', 'F:m7:m7:dorian'] }
    ]),
    makeTune('naima', 'modal', 'Naima', 'John Coltrane', 'Ab', 66, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['Bb:m7:m7:dorian', 'Eb:m7:m7:dorian', 'A:maj7:maj7:lydian', 'Ab:maj7:maj7:ionian'] },
        { label: 'B', bars: ['B:maj7:maj7:lydian', 'Bb:7:7:mixolydian', 'B:maj7:maj7:lydian', 'Bb:7:7:mixolydian', 'D:maj7:maj7:lydian', 'B:maj7:maj7:lydian', 'Bb:7:7:mixolydian', 'Ab:maj7:maj7:ionian'] },
        { label: 'A', bars: ['Bb:m7:m7:dorian', 'Eb:m7:m7:dorian', 'A:maj7:maj7:lydian', 'Ab:maj7:maj7:ionian'] }
    ]),
    makeTune('take-five', 'modal', 'Take Five', 'Paul Desmond', 'Ebm', 170, '5/4', 'AABA (5/4)', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['Eb:m7:m7:dorian', 'Bb:m7:m7:dorian', 'Eb:m7:m7:dorian', 'Bb:m7:m7:dorian', 'Eb:m7:m7:dorian', 'Bb:m7:m7:dorian', 'Eb:m7:m7:dorian', 'Bb:m7:m7:dorian'] },
        { label: 'B', bars: ['B:maj7:maj7:lydian', 'Ab:m7:m7:dorian', 'Bb:m7:m7:dorian', 'Eb:m7:m7:dorian', 'Ab:m7:m7:dorian', 'Db:7:7:mixolydian', 'Gb:maj7:maj7:ionian', 'F:m7(b5):m7b5:locrian'] },
        { label: 'A', bars: ['Eb:m7:m7:dorian', 'Bb:m7:m7:dorian', 'Eb:m7:m7:dorian', 'Bb:m7:m7:dorian', 'Eb:m7:m7:dorian', 'Bb:m7:m7:dorian', 'Eb:m7:m7:dorian', 'Bb:m7:m7:dorian'] }
    ]),

    // ==================== 5. BOSSA NOVA & LATIN JAZZ (20) ====================
    makeTune('girl-from-ipanema', 'latin', 'The Girl from Ipanema', 'Antônio Carlos Jobim', 'F', 130, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, bars: ['F:maj7:maj7:ionian', 'F:maj7:maj7:ionian', 'G:7:7:mixolydian', 'G:7:7:mixolydian', 'G:m7:m7:dorian', 'Gb:7#11:7:lydianDominant'] },
        { label: '', ending: '1.', repeatEnd: true, bars: ['F:maj7:maj7:ionian', 'Gb:7#11:7:lydianDominant'] },
        { label: '', ending: '2.', bars: ['F:maj7:maj7:ionian', 'F:maj7:maj7:ionian'] },
        { label: 'B', bars: ['Gb:maj7:maj7:ionian', 'Gb:maj7:maj7:ionian', 'B:7:7:mixolydian', 'B:7:7:mixolydian', 'F#:m7:m7:dorian', 'F#:m7:m7:dorian', 'D:7:7:mixolydian', 'D:7:7:mixolydian', 'G:m7:m7:dorian', 'G:m7:m7:dorian', 'Eb:7:7:mixolydian', 'Eb:7:7:mixolydian', 'A:m7:m7:dorian', 'D:7alt:7:altered', 'G:m7:m7:dorian', 'C:7alt:7:altered'] },
        { label: 'A', bars: ['F:maj7:maj7:ionian', 'F:maj7:maj7:ionian', 'G:7:7:mixolydian', 'G:7:7:mixolydian', 'G:m7:m7:dorian', 'Gb:7#11:7:lydianDominant', 'F:maj7:maj7:ionian', 'F:maj7:maj7:ionian'] }
    ]),
    makeTune('corcovado', 'latin', 'Corcovado (Quiet Nights)', 'Antônio Carlos Jobim', 'C', 115, '4/4', 'ABAC', [
        { label: 'A', repeatStart: true, bars: ['A:m7:m7:dorian', 'A:m7:m7:dorian', 'G#:m7(b5):m7b5:locrian', 'G#:m7(b5):m7b5:locrian', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:maj7:maj7:ionian', 'F:maj7:maj7:ionian'] },
        { label: 'B', ending: '1.', repeatEnd: true, bars: ['F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'E:m7:m7:dorian', 'A:m7:m7:dorian', 'D:7:7:mixolydian', 'D:7:7:mixolydian', 'D:m7:m7:dorian', 'G:7:7:mixolydian'] },
        { label: 'C', ending: '2.', bars: ['F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'E:m7:m7:dorian', 'A:7alt:7:altered', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'C:maj7:maj7:ionian', 'C:maj7:maj7:ionian'] }
    ]),
    makeTune('wave', 'latin', 'Wave', 'Antônio Carlos Jobim', 'D', 132, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['D:maj7:maj7:ionian', 'Bb:7#11:7:lydianDominant', 'A:m7:m7:dorian', 'D:7:7:mixolydian', 'G:maj7:maj7:ionian', 'G:m7:m7:dorian', 'F#:7alt:7:altered', 'B:7alt:7:altered', 'E:7:7:mixolydian', 'Bb:7#11:7:lydianDominant', 'A:7:7:mixolydian', 'D:maj7:maj7:ionian'] },
        { label: 'B', bars: ['G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:maj7:maj7:ionian', 'F:maj7:maj7:ionian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'A:7alt:7:altered'] }
    ]),
    makeTune('desafinado', 'latin', 'Desafinado', 'Antônio Carlos Jobim', 'F', 135, '4/4', 'ABAC', [
        { label: 'A', repeatStart: true, bars: ['F:maj7:maj7:ionian', 'F:maj7:maj7:ionian', 'G:7#11:7:lydianDominant', 'G:7#11:7:lydianDominant', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'A:m7(b5):m7b5:locrian', 'D:7alt:7:altered'] },
        { label: 'B', ending: '1.', repeatEnd: true, bars: ['G:m7:m7:dorian', 'A:7alt:7:altered', 'D:7:7:mixolydian', 'D:7:7:mixolydian', 'G:7:7:mixolydian', 'G:7:7:mixolydian', 'Gb:maj7:maj7:lydian', 'C:7:7:mixolydian'] },
        { label: 'C', ending: '2.', bars: ['G:m7:m7:dorian', 'Bb:m7:m7:dorian', 'F:maj7:maj7:ionian', 'D:7alt:7:altered', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:maj7:maj7:ionian', 'F:maj7:maj7:ionian'] }
    ]),
    makeTune('black-orpheus', 'latin', 'Black Orpheus (Manhã de Carnaval)', 'Luiz Bonfá', 'Am', 120, '4/4', 'ABAC', [
        { label: 'A', repeatStart: true, bars: ['A:m7:m7:aeolian', 'B:m7(b5):m7b5:locrian', 'A:m7:m7:aeolian', 'E:7alt:7:altered', 'A:m7:m7:dorian', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'C:maj7:maj7:ionian'] },
        { label: 'B', ending: '1.', repeatEnd: true, bars: ['C#:m7(b5):m7b5:locrian', 'A:7alt:7:altered', 'D:m7:m7:dorian', 'D:m7:m7:dorian', 'B:m7(b5):m7b5:locrian', 'E:7alt:7:altered', 'A:m7:m7:aeolian', 'E:7alt:7:altered'] },
        { label: 'C', ending: '2.', bars: ['D:m7:m7:dorian', 'G:7:7:mixolydian', 'C:maj7:maj7:ionian', 'F:maj7:maj7:lydian', 'B:m7(b5):m7b5:locrian', 'E:7alt:7:altered', 'A:m7:m7:aeolian', 'A:m7:m7:aeolian'] }
    ]),
    makeTune('how-insensitive', 'latin', 'How Insensitive', 'Antônio Carlos Jobim', 'Dm', 112, '4/4', 'AB (16)', [
        { label: 'A (16)', repeatStart: true, repeatEnd: true, bars: ['D:m7:m7:dorian', 'D:m7:m7:dorian', 'C#:m7(b5):m7b5:locrian', 'C#:m7(b5):m7b5:locrian', 'C:m7:m7:dorian', 'C:m7:m7:dorian', 'G:7:7:mixolydian', 'G:7:7:mixolydian', 'Bb:maj7:maj7:lydian', 'Bb:maj7:maj7:lydian', 'Eb:maj7:maj7:lydian', 'E:m7(b5):m7b5:locrian', 'A:7alt:7:altered', 'D:m7:m7:dorian', 'E:m7(b5):m7b5:locrian', 'A:7alt:7:altered'] }
    ]),
    makeTune('triste', 'latin', 'Triste', 'Antônio Carlos Jobim', 'A', 145, '4/4', 'ABAC', [
        { label: 'A', repeatStart: true, bars: ['A:maj7:maj7:ionian', 'A:maj7:maj7:ionian', 'F:maj7:maj7:lydian', 'F:maj7:maj7:lydian', 'A:maj7:maj7:ionian', 'A:maj7:maj7:ionian', 'C#:m7:m7:dorian', 'F#:7alt:7:altered'] },
        { label: 'B', ending: '1.', repeatEnd: true, bars: ['B:m7:m7:dorian', 'G:7#11:7:lydianDominant', 'A:maj7:maj7:ionian', 'C:7#11:7:lydianDominant', 'B:m7:m7:dorian', 'E:7:7:mixolydian', 'A:maj7:maj7:ionian', 'E:7:7:mixolydian'] },
        { label: 'C', ending: '2.', bars: ['B:m7:m7:dorian', 'E:7:7:mixolydian', 'C#:m7:m7:dorian', 'F#:7alt:7:altered', 'B:m7:m7:dorian', 'E:7:7:mixolydian', 'A:maj7:maj7:ionian', 'A:maj7:maj7:ionian'] }
    ]),
    makeTune('meditation', 'latin', 'Meditation', 'Antônio Carlos Jobim', 'C', 118, '4/4', 'ABAC', [
        { label: 'A', repeatStart: true, bars: ['C:maj7:maj7:ionian', 'C:maj7:maj7:ionian', 'B:7alt:7:altered', 'B:7alt:7:altered', 'C:maj7:maj7:ionian', 'A:7alt:7:altered', 'D:m7:m7:dorian', 'D:m7:m7:dorian'] },
        { label: 'B', ending: '1.', repeatEnd: true, bars: ['D:m7:m7:dorian', 'G:7:7:mixolydian', 'E:m7:m7:dorian', 'A:7alt:7:altered', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'C:maj7:maj7:ionian', 'G:7:7:mixolydian'] },
        { label: 'C', ending: '2.', bars: ['F:maj7:maj7:ionian', 'F:m7:m7:dorian', 'E:m7:m7:dorian', 'A:7alt:7:altered', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'C:maj7:maj7:ionian', 'C:maj7:maj7:ionian'] }
    ]),
    makeTune('one-note-samba', 'latin', 'One Note Samba', 'Antônio Carlos Jobim', 'Bb', 150, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['D:m7:m7:dorian', 'Db:7#11:7:lydianDominant', 'C:m7:m7:dorian', 'B:7#11:7:lydianDominant', 'D:m7:m7:dorian', 'Db:7#11:7:lydianDominant', 'C:m7:m7:dorian', 'F:7:7:mixolydian'] },
        { label: 'B', bars: ['F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'Eb:maj7:maj7:ionian', 'Eb:m7:m7:dorian', 'Ab:7:7:mixolydian', 'Db:maj7:maj7:ionian', 'F:7:7:mixolydian'] },
        { label: 'A', bars: ['D:m7:m7:dorian', 'Db:7#11:7:lydianDominant', 'C:m7:m7:dorian', 'B:7#11:7:lydianDominant', 'C:m7:m7:dorian', 'F:7:7:mixolydian', 'Bb:maj7:maj7:ionian', 'Bb:maj7:maj7:ionian'] }
    ]),
    makeTune('chega-de-saudade', 'latin', 'Chega de Saudade', 'Antônio Carlos Jobim', 'Dm', 145, '4/4', 'AB', [
        { label: 'A (Dm)', repeatStart: true, repeatEnd: true, bars: ['D:m7:m7:dorian', 'E:7:7:mixolydian', 'E:m7(b5):m7b5:locrian', 'A:7alt:7:altered', 'D:m7:m7:dorian', 'D:7alt:7:altered', 'G:m7:m7:dorian', 'A:7alt:7:altered'] },
        { label: 'B (D)', bars: ['D:maj7:maj7:ionian', 'B:7alt:7:altered', 'E:7:7:mixolydian', 'A:7:7:mixolydian', 'D:maj7:maj7:ionian', 'G:maj7:maj7:lydian', 'E:m7:m7:dorian', 'A:7:7:mixolydian'] }
    ]),
    makeTune('agua-de-beber', 'latin', 'Água de Beber', 'Antônio Carlos Jobim', 'Am', 150, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['A:m7:m7:dorian', 'B:m7(b5):m7b5:locrian', 'E:7alt:7:altered', 'A:m7:m7:dorian', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'C:maj7:maj7:ionian', 'E:7alt:7:altered'] },
        { label: 'B', bars: ['F:maj7:maj7:lydian', 'E:7alt:7:altered', 'A:m7:m7:dorian', 'A:7alt:7:altered', 'D:m7:m7:dorian', 'B:m7(b5):m7b5:locrian', 'E:7alt:7:altered', 'E:7alt:7:altered'] }
    ]),
    makeTune('dindi', 'latin', 'Dindi', 'Antônio Carlos Jobim', 'Eb', 110, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['Eb:maj7:maj7:ionian', 'Db:maj7:maj7:lydian', 'Eb:maj7:maj7:ionian', 'Db:maj7:maj7:lydian', 'Eb:maj7:maj7:ionian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian'] },
        { label: 'B', bars: ['G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'G:m7:m7:dorian', 'C:7alt:7:altered', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian'] }
    ]),
    makeTune('o-grande-amor', 'latin', 'O Grande Amor', 'Antônio Carlos Jobim', 'Am', 120, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['A:m7:m7:aeolian', 'A:m7:m7:dorian', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'C:maj7:maj7:ionian', 'F:maj7:maj7:lydian', 'B:m7(b5):m7b5:locrian', 'E:7alt:7:altered'] },
        { label: 'B', bars: ['A:7alt:7:altered', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'C:maj7:maj7:ionian', 'B:m7(b5):m7b5:locrian', 'E:7alt:7:altered', 'A:m7:m7:aeolian', 'E:7alt:7:altered'] }
    ]),
    makeTune('once-i-loved', 'latin', 'Once I Loved (O Amor em Paz)', 'Antônio Carlos Jobim', 'Dm', 128, '4/4', 'AB (16)', [
        { label: 'A (16)', repeatStart: true, repeatEnd: true, bars: ['D:m7:m7:dorian', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'G:7:7:mixolydian', 'F:maj7:maj7:ionian', 'F:maj7:maj7:ionian', 'Bb:maj7:maj7:lydian', 'E:m7(b5):m7b5:locrian', 'A:7alt:7:altered', 'D:m7:m7:dorian', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:maj7:maj7:ionian', 'E:m7(b5):m7b5:locrian', 'A:7alt:7:altered', 'D:m7:m7:dorian'] }
    ]),
    makeTune('manteca', 'latin', 'Manteca', 'Dizzy Gillespie & Chano Pozo', 'Bb', 180, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['Bb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Bb:7:7:mixolydian'] },
        { label: 'B', bars: ['Db:maj7:maj7:ionian', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:maj7:maj7:ionian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'F:7:7:mixolydian'] }
    ]),
    makeTune('caravan', 'latin', 'Caravan', 'Juan Tizol & Duke Ellington', 'Fm', 195, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['C:7alt:7:altered', 'C:7alt:7:altered', 'C:7alt:7:altered', 'C:7alt:7:altered', 'C:7alt:7:altered', 'C:7alt:7:altered', 'F:m7:m7:dorian', 'F:m7:m7:dorian'] },
        { label: 'B', bars: ['F:7:7:mixolydian', 'F:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Bb:7:7:mixolydian', 'Eb:7:7:mixolydian', 'Eb:7:7:mixolydian', 'Ab:maj7:maj7:ionian', 'C:7alt:7:altered'] }
    ]),
    makeTune('mambo-inn', 'latin', 'Mambo Inn', 'Mario Bauzá', 'F', 185, '4/4', 'AABA', [
        { label: 'A', repeatStart: true, repeatEnd: true, bars: ['F:maj7:maj7:ionian', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:maj7:maj7:ionian', 'F:maj7:maj7:ionian', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'F:maj7:maj7:ionian'] },
        { label: 'B', bars: ['C:m7:m7:dorian', 'F:7:7:mixolydian', 'Bb:maj7:maj7:ionian', 'Bb:maj7:maj7:ionian', 'D:m7:m7:dorian', 'G:7:7:mixolydian', 'G:m7:m7:dorian', 'C:7:7:mixolydian'] }
    ]),
    makeTune('stolen-moments', 'latin', 'Stolen Moments', 'Oliver Nelson', 'Cm', 120, '4/4', '16-bar', [
        { label: 'A (16)', repeatStart: true, repeatEnd: true, bars: ['C:m7:m7:dorian', 'C:m7:m7:dorian', 'C:m7:m7:dorian', 'C:m7:m7:dorian', 'F:m7:m7:dorian', 'F:m7:m7:dorian', 'C:m7:m7:dorian', 'C:m7:m7:dorian', 'D:m7:m7:dorian', 'Eb:m7:m7:dorian', 'F:m7:m7:dorian', 'E:m7:m7:dorian', 'Eb:m7:m7:dorian', 'D:m7:m7:dorian', 'C:m7:m7:dorian', 'G:7alt:7:altered'] }
    ]),
    makeTune('little-boat', 'latin', 'Little Boat (O Barquinho)', 'Roberto Menescal', 'Bb', 135, '4/4', '16-bar', [
        { label: 'A (16)', repeatStart: true, repeatEnd: true, bars: ['Bb:maj7:maj7:ionian', 'Bb:maj7:maj7:ionian', 'C:7:7:mixolydian', 'C:7:7:mixolydian', 'C:m7:m7:dorian', 'F:7:7:mixolydian', 'Bb:maj7:maj7:ionian', 'Bb:maj7:maj7:ionian', 'Bb:m7:m7:dorian', 'Eb:7:7:mixolydian', 'Ab:maj7:maj7:ionian', 'Ab:maj7:maj7:ionian', 'G:m7:m7:dorian', 'C:7:7:mixolydian', 'C:m7:m7:dorian', 'F:7:7:mixolydian'] }
    ]),
    makeTune('watch-what-happens', 'latin', 'Watch What Happens', 'Michel Legrand', 'Eb', 138, '4/4', 'ABAC', [
        { label: 'A', repeatStart: true, bars: ['Eb:maj7:maj7:ionian', 'Eb:maj7:maj7:ionian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'Eb:maj7:maj7:ionian'] },
        { label: 'B', ending: '1.', repeatEnd: true, bars: ['Eb:m7:m7:dorian', 'Ab:7:7:mixolydian', 'Db:maj7:maj7:ionian', 'G:7alt:7:altered', 'C:m7:m7:dorian', 'F:7:7:mixolydian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian'] },
        { label: 'C', ending: '2.', bars: ['Ab:maj7:maj7:lydian', 'G:m7:m7:dorian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian', 'F:m7:m7:dorian', 'Bb:7:7:mixolydian', 'Eb:maj7:maj7:ionian'] }
    ])
];
