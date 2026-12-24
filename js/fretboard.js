// --- PRO LUTHIER GUITAR & REQUINTO FRETBOARD MODULE (BY ZONES, WITH FINGERING 0-4) ---
// - Realistic Rosewood/Ebony fretboard with progressive string gauge, ivory bone nut & pearl inlays!
// - Shows ONLY the exact played positions at 100% brightness (with note name + finger 0-4),
//   while other scale tones in the zone appear softly translucent (opacity 0.30) for harmonic reference!
// - Tapping any fret plays the exact concert pitch AND illuminates the note on the VexFlow staff!

let activeVisualInstrument = 'piano'; // 'piano' | 'guitar' | 'requinto' | 'both'
let activeFretboardZone = 'zone1';    // 'zone1' | 'zone2' | 'zone3' | 'zone4' | 'zone5' | 'all'

const FRETBOARD_TUNINGS = {
    guitar: {
        name: 'Guitarra (E–A–D–G–B–E)',
        short: 'Guitarra',
        transposeSemis: 0,
        strings: [
            { num: 1, name: 'E', openMidi: 64, gauge: 1.2 },
            { num: 2, name: 'B', openMidi: 59, gauge: 1.6 },
            { num: 3, name: 'G', openMidi: 55, gauge: 2.0 },
            { num: 4, name: 'D', openMidi: 50, gauge: 2.5 },
            { num: 5, name: 'A', openMidi: 45, gauge: 3.0 },
            { num: 6, name: 'E', openMidi: 40, gauge: 3.6 }
        ]
    },
    requinto: {
        name: 'Requinto (A–D–G–C–E–A · +5 st / 4.ª arriba)',
        short: 'Requinto',
        transposeSemis: 5,
        strings: [
            { num: 1, name: 'A', openMidi: 69, gauge: 1.2 },
            { num: 2, name: 'E', openMidi: 64, gauge: 1.6 },
            { num: 3, name: 'C', openMidi: 60, gauge: 2.0 },
            { num: 4, name: 'G', openMidi: 55, gauge: 2.5 },
            { num: 5, name: 'D', openMidi: 50, gauge: 3.0 },
            { num: 6, name: 'A', openMidi: 45, gauge: 3.5 }
        ]
    }
};

const FRETBOARD_ZONES = {
    zone1: { label: 'Zona 1 (Tr. 1–5)', minFret: 1, maxFret: 5, baseFret: 1, showOpenGutter: true },
    zone2: { label: 'Zona 2 (Tr. 3–7)', minFret: 3, maxFret: 7, baseFret: 4, showOpenGutter: false },
    zone3: { label: 'Zona 3 (Tr. 5–9)', minFret: 5, maxFret: 9, baseFret: 5, showOpenGutter: false },
    zone4: { label: 'Zona 4 (Tr. 7–12)', minFret: 7, maxFret: 12, baseFret: 8, showOpenGutter: false },
    zone5: { label: 'Zona 5 (Tr. 10–15)', minFret: 10, maxFret: 15, baseFret: 11, showOpenGutter: false },
    all:   { label: 'Todo (1–15)', minFret: 1, maxFret: 15, baseFret: 1, showOpenGutter: true }
};

function computeFingerForFret(fret, zoneObj) {
    if (fret === 0) return '0';
    const rel = fret - (zoneObj.baseFret || 1) + 1;
    if (rel <= 1) return '1';
    if (rel === 2) return '2';
    if (rel === 3) return '3';
    return '4';
}

/**
 * Assigns 100% organic, biomechanically natural left-hand guitar/requinto fingering (1–4)
 * across all played positions:
 *  - Anchors the left hand (`handBaseFret`) to the ACTUAL lowest played fret in the phrase (not blindly fret 1!).
 *  - On any 5-fret stretch (e.g. 3 notes/string W-W like frets 2-4-6), places the stretch ONLY between
 *    fingers 1 & 2 (1-2-4), NEVER between fingers 3 & 4 or 2 & 3!
 *  - On any 2-note whole-step pair on a string, uses 1-3 or 2-4 (NEVER 3-4 separated by an empty fret!).
 */
function assignOrganicGuitarFingering(playedMap) {
    const entries = Array.from(playedMap.values());
    if (!entries.length) return;

    const frets = entries.map(e => e.fret).filter(f => f > 0);
    if (!frets.length) return;
    const minPlayedFret = Math.min(...frets);
    const maxPlayedFret = Math.max(...frets);
    const span = maxPlayedFret - minPlayedFret;

    // Group played entries by string number so each string's internal stretches are 100% ergonomic!
    const byString = new Map();
    entries.forEach(e => {
        if (!byString.has(e.strNum)) byString.set(e.strNum, []);
        byString.get(e.strNum).push(e);
    });

    byString.forEach(strEntries => {
        strEntries.sort((a, b) => a.fret - b.fret);

        // Case 1: 3 notes on the same string
        if (strEntries.length === 3) {
            const d1 = strEntries[1].fret - strEntries[0].fret;
            const d2 = strEntries[2].fret - strEntries[1].fret;
            if (d1 === 2 && d2 === 2) {
                // Whole-Whole (e.g. 2-4-6): stretch ONLY between 1 and 2 -> 1, 2, 4!
                strEntries[0].finger = '1';
                strEntries[1].finger = '2';
                strEntries[2].finger = '4';
                return;
            }
            if (d1 === 1 && d2 === 2) {
                // Half-Whole (e.g. 2-3-5): 1, 2, 4!
                strEntries[0].finger = '1';
                strEntries[1].finger = '2';
                strEntries[2].finger = '4';
                return;
            }
            if (d1 === 2 && d2 === 1) {
                // Whole-Half (e.g. 2-4-5): 1, 3, 4!
                strEntries[0].finger = '1';
                strEntries[1].finger = '3';
                strEntries[2].finger = '4';
                return;
            }
            if (d1 === 1 && d2 === 1) {
                // Chromatic (e.g. 2-3-4): anchor to hand position (1-2-3 or 2-3-4)
                const base = Math.max(1, Math.min(2, strEntries[0].fret - minPlayedFret + 1));
                strEntries[0].finger = String(base);
                strEntries[1].finger = String(base + 1);
                strEntries[2].finger = String(base + 2);
                return;
            }
        }

        // Case 2: Standard 1-finger-per-fret anchored to the ACTUAL lowest played fret (`minPlayedFret`)
        strEntries.forEach(e => {
            if (e.fret === 0) {
                e.finger = '0';
                return;
            }
            const rel = e.fret - minPlayedFret + 1;
            if (span <= 3) {
                e.finger = String(Math.max(1, Math.min(4, rel)));
            } else {
                // 5-fret overall span: stretch sits between 1 & 2 (never 3 & 4!)
                if (rel <= 1) e.finger = '1';
                else if (rel <= 3) e.finger = '2';
                else if (rel === 4) e.finger = '3';
                else e.finger = '4';
            }
        });

        // Final biomechanical safety guard on any adjacent pair on the same string:
        // NEVER allow finger 3 and finger 4 (or 2 and 3) separated by an empty fret (>= 2 frets apart)!
        for (let i = 0; i < strEntries.length - 1; i++) {
            const a = strEntries[i];
            const b = strEntries[i + 1];
            const fretGap = b.fret - a.fret;
            if (fretGap >= 2 && a.finger === '3' && b.finger === '4') {
                a.finger = '2';
            } else if (fretGap >= 2 && a.finger === '2' && b.finger === '3') {
                if (b.fret - minPlayedFret >= 3) b.finger = '4';
                else a.finger = '1';
            }
        }
    });
}

/**
 * Picks the SINGLE most ergonomic CLOSED (fretted, no open strings!) position inside `zone`
 * for each played note in `concertNotes`, then computes organic fingering (1–4)!
 */
function getFretboardReadOffset(instrument) {
    // Guitarra: transpositor de 8.ª (se escribe 1 octava arriba de lo que suena: +12 st)
    if (instrument === 'guitar') return 12;
    // Requinto: afinado +5 st arriba de la guitarra -> su partitura se transpone -5 st (4.ª abajo),
    // por lo que cada cuerda/traste se lee +7 st arriba de su altura real (+12 - 5 = +7 st)!
    if (instrument === 'requinto') return 7;
    return 0;
}

function pickErgonomicPlayedPositions(tuning, zone, concertNotes, degreeLabels, targetNotes, namingMode, instrument = 'guitar') {
    const playedMap = new Map(); // key: `${stringNum}-${fret}` -> info
    const targetPcs = new Set(targetNotes.map(n => ((getMidiFromNoteName(n) % 12) + 12) % 12));

    // Closed fretted range strictly >= 1 (never forcing open strings as primary jazz fingering!)
    const fMin = Math.max(1, zone.minFret);
    const fMax = zone.maxFret;
    const readOffset = getFretboardReadOffset(instrument);
    const staffShift = (instrument === 'requinto') ? -5 : 0;

    // Derive exact musical accidental spelling matching the transposed staff (e.g. Gmaj7 -> F#, NEVER Gb!)
    const firstValidNote = concertNotes.find(n => typeof n === 'string');
    const firstRootClean = firstValidNote ? firstValidNote.replace(/\d+$/, '') : 'C';
    const trRootGuess = (staffShift !== 0 && typeof transposeChordRoot === 'function')
        ? transposeChordRoot(firstRootClean, staffShift)
        : firstRootClean;
    const reqSpelled = (staffShift !== 0 && typeof transposeSequenceForInstrument === 'function')
        ? transposeSequenceForInstrument(concertNotes.filter(n => typeof n === 'string'), 'Requinto', null, trRootGuess)
        : null;
    let reqSpellIdx = 0;

    let lastStrIdx = 3;
    concertNotes.forEach((n, idx) => {
        if (!n || typeof n !== 'string') return;
        const spelledForReq = reqSpelled ? reqSpelled[reqSpellIdx++] : null;
        const targetWrittenMidi = getMidiFromNoteName(n) + staffShift;
        const targetWrittenPc = ((targetWrittenMidi % 12) + 12) % 12;

        let best = null;
        let bestScore = 9999;

        tuning.strings.forEach((str, sIdx) => {
            for (let f = fMin; f <= fMax; f++) {
                const fretWrittenMidi = str.openMidi + f + readOffset;
                if (((fretWrittenMidi % 12) + 12) % 12 !== targetWrittenPc) continue;
                const octPenalty = Math.abs(fretWrittenMidi - targetWrittenMidi) * 10;
                const strDist = Math.abs(sIdx - lastStrIdx) * 2;
                const centerFret = (fMin + fMax) / 2;
                const fretDist = Math.abs(f - centerFret);
                const score = octPenalty + strDist + fretDist;
                if (score < bestScore) {
                    bestScore = score;
                    best = { str, sIdx, f, m: fretWrittenMidi };
                }
            }
        });

        if (best) {
            lastStrIdx = best.sIdx;
            const key = `${best.str.num}-${best.f}`;
            const lbl = degreeLabels[idx] || '';
            const concertPc = ((getMidiFromNoteName(n) % 12) + 12) % 12;
            const writtenNoteName = staffShift !== 0
                ? formatNoteName(spelledForReq || `${MIDI_TO_SHARP[targetWrittenPc]}4`, namingMode, false)
                : formatNoteName(n, namingMode, false);
            const role = (typeof getHarmonicRoleForLabel === 'function')
                ? getHarmonicRoleForLabel(lbl)
                : (targetPcs.has(concertPc) ? 'target' : 'chord');
            playedMap.set(key, {
                strNum: best.str.num,
                fret: best.f,
                finger: '1',
                noteName: writtenNoteName,
                label: lbl,
                isTarget: targetPcs.has(concertPc) || idx === concertNotes.length - 1,
                role
            });
        }
    });

    assignOrganicGuitarFingering(playedMap);
    return playedMap;
}

/**
 * Renders a pro-grade Rosewood Guitar or Requinto fretboard inside `container`.
 */
function renderFretboardWidget(container, options = {}) {
    if (!container) return;
    const {
        instrument = (activeVisualInstrument === 'requinto' ? 'requinto' : 'guitar'),
        concertNotes = [],
        scaleNotes = [],
        degreeLabels = [],
        targetNotes = [],
        zoneKey = activeFretboardZone,
        namingMode = (typeof noteNamingMode !== 'undefined' ? noteNamingMode : 'american'),
        onRerender = null
    } = options;

    const tuning = FRETBOARD_TUNINGS[instrument] || FRETBOARD_TUNINGS.guitar;
    const zone = FRETBOARD_ZONES[zoneKey] || FRETBOARD_ZONES.zone1;
    const fretStart = Math.max(1, zone.minFret);
    const fretEnd = zone.maxFret;
    const fretCount = fretEnd - fretStart + 1;
    const showOpenGutter = Boolean(zone.showOpenGutter);

    // 1. Exact ergonomic CLOSED played positions (100% opaque, bright, fingering 1-4, NO forced open strings!)
    const readOffset = getFretboardReadOffset(instrument);
    const playedPositions = pickErgonomicPlayedPositions(tuning, zone, concertNotes, degreeLabels, targetNotes, namingMode, instrument);
    const playedPcs = new Set(concertNotes.filter(n => typeof n === 'string').map(n => ((getMidiFromNoteName(n) % 12) + 12) % 12));

    // 2. Background scale pitch classes (in WRITTEN pitch for Requinto with exact enharmonic spelling!)
    const scalePcNames = new Map();
    const bgShift = (instrument === 'requinto') ? -5 : 0;
    const bgSources = (scaleNotes.length ? scaleNotes : concertNotes).filter(n => typeof n === 'string');
    const bgFirstRoot = bgSources[0] ? bgSources[0].replace(/\d+$/, '') : 'C';
    const bgTrRoot = (bgShift !== 0 && typeof transposeChordRoot === 'function')
        ? transposeChordRoot(bgFirstRoot, bgShift)
        : bgFirstRoot;
    const bgSpelled = (bgShift !== 0 && typeof transposeSequenceForInstrument === 'function')
        ? transposeSequenceForInstrument(bgSources, 'Requinto', null, bgTrRoot)
        : bgSources;
    bgSources.forEach((n, idx) => {
        const wPc = (((getMidiFromNoteName(n) + bgShift) % 12) + 12) % 12;
        if (!scalePcNames.has(wPc)) {
            scalePcNames.set(wPc, formatNoteName(bgSpelled[idx] || n, namingMode, false));
        }
    });

    const singleInlays = [3, 5, 7, 9, 15];
    const fretHeaders = [];
    for (let f = fretStart; f <= fretEnd; f++) {
        const inlayMark = f === 12 ? ' ••' : (singleInlays.includes(f) ? ' •' : '');
        fretHeaders.push(`<div class="fb-fret-num">${f}${inlayMark}</div>`);
    }

    const colMin = fretCount > 6 ? '44px' : '0px';
    const gridColsCss = `repeat(${fretCount}, minmax(${colMin}, 1fr))`;

    const rowsHtml = tuning.strings.map((str, sIdx) => {
        // Optional narrow Open-String gutter OUTSIDE the ivory nut (shows open string ONLY as possible/optional!)
        const openPc = ((str.openMidi % 12) + 12) % 12;
        const openWrittenMidi = str.openMidi + readOffset;
        const openWrittenPc = ((openWrittenMidi % 12) + 12) % 12;
        const openNoteSharp = `${MIDI_TO_SHARP[openPc]}${Math.floor(str.openMidi / 12) - 1}`;
        const openIsPlayed = playedPcs.has(openPc);
        const openScaleName = scalePcNames.get(openWrittenPc);
        let openGutterHtml = '';
        if (showOpenGutter) {
            const openBtn = openIsPlayed
                ? `<button type="button" class="fb-open-opt fb-open-opt-played" data-fb-note="${openNoteSharp}" data-fb-written-midi="${openWrittenMidi}" data-fb-midi="${str.openMidi}" data-fb-pc="${openPc}" title="Cuerda ${str.num} al aire (opcional): ${openScaleName || formatNoteName(str.name, namingMode, false)}">○</button>`
                : (openScaleName
                    ? `<button type="button" class="fb-open-opt" data-fb-note="${openNoteSharp}" data-fb-written-midi="${openWrittenMidi}" data-fb-midi="${str.openMidi}" data-fb-pc="${openPc}" title="Cuerda ${str.num} al aire (nota de escala): ${openScaleName}">○</button>`
                    : `<span class="fb-open-none">·</span>`);
            openGutterHtml = `<div class="fb-open-gutter">${openBtn}</div>`;
        }

        const cells = [];
        for (let f = fretStart; f <= fretEnd; f++) {
            const midi = str.openMidi + f;
            const writtenMidi = midi + readOffset;
            const pc = ((midi % 12) + 12) % 12;
            const writtenPc = ((writtenMidi % 12) + 12) % 12;
            const posKey = `${str.num}-${f}`;
            const playedInfo = playedPositions.get(posKey);
            const scaleBgName = scalePcNames.get(writtenPc);
            const finger = computeFingerForFret(f, zone);
            const concertNameSharp = `${MIDI_TO_SHARP[pc]}${Math.floor(midi / 12) - 1}`;
            const concertNameFlat = `${MIDI_TO_FLAT[pc]}${Math.floor(midi / 12) - 1}`;

            // Pearl inlay dots placed naturally between strings 3 & 4 (or 2 & 5 for fret 12)
            let inlayHtml = '';
            if (singleInlays.includes(f) && sIdx === 2) {
                inlayHtml = '<span class="fb-inlay-dot"></span>';
            } else if (f === 12 && (sIdx === 1 || sIdx === 4)) {
                inlayHtml = '<span class="fb-inlay-dot fb-inlay-double"></span>';
            }

            let dotHtml = '';
            if (playedInfo) {
                const finger = playedInfo.finger || computeFingerForFret(f, zone);
                const roleCls = playedInfo.isTarget
                    ? 'fb-dot-target'
                    : (playedInfo.role === 'guide' ? 'fb-dot-guide' : (playedInfo.role === 'altered' ? 'fb-dot-altered' : 'fb-dot-scale'));
                dotHtml = `
                    <button type="button" class="fb-dot ${roleCls}" data-fb-note="${concertNameSharp}" data-fb-note-flat="${concertNameFlat}" data-fb-written-midi="${writtenMidi}" data-fb-midi="${midi}" data-fb-pc="${pc}" title="${playedInfo.noteName} · Dedo ${finger} · Cuerda ${str.num} Traste ${f}">
                        <span class="fb-dot-note">${playedInfo.noteName}</span>
                        <span class="fb-dot-finger">${finger}</span>
                    </button>
                `;
            } else if (scaleBgName) {
                dotHtml = `
                    <button type="button" class="fb-dot fb-dot-scale-bg" data-fb-note="${concertNameSharp}" data-fb-note-flat="${concertNameFlat}" data-fb-written-midi="${writtenMidi}" data-fb-midi="${midi}" data-fb-pc="${pc}" title="${scaleBgName} (escala) · Cuerda ${str.num} Traste ${f}">
                        <span class="fb-dot-note">${scaleBgName}</span>
                    </button>
                `;
            } else {
                dotHtml = `<button type="button" class="fb-empty-hit" data-fb-note="${concertNameSharp}" data-fb-written-midi="${writtenMidi}" data-fb-midi="${midi}" title="Cuerda ${str.num} Traste ${f}"></button>`;
            }

            cells.push(`
                <div class="fb-cell" style="--str-gauge: ${str.gauge}px;">
                    ${inlayHtml}
                    ${dotHtml}
                </div>
            `);
        }
        return `
            <div class="fb-row">
                <div class="fb-string-label">${str.num}ª ${formatNoteName(str.name, namingMode, false)}</div>
                ${openGutterHtml}
                <div class="fb-frets-grid ${showOpenGutter ? 'fb-after-nut' : ''}" style="grid-template-columns: ${gridColsCss};">
                    ${cells.join('')}
                </div>
            </div>
        `;
    }).join('');

    container.innerHTML = `
        <div class="fretboard-panel space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                <span class="font-bold theme-heading">🎸 ${tuning.name}</span>
                <div class="flex flex-wrap items-center gap-1">
                    ${Object.entries(FRETBOARD_ZONES).map(([zk, zv]) => `
                        <button type="button" class="pill-toggle-btn text-[11px] py-0.5 px-2 ${zk === zoneKey ? 'active' : ''}" data-fb-zone="${zk}">${zv.label}</button>
                    `).join('')}
                </div>
            </div>
            <div class="fb-scroll-wrap">
                <div class="fb-board ${fretCount > 6 ? 'fb-board-wide' : ''}">
                    <div class="fb-header-row">
                        <div class="fb-string-label">Cda</div>
                        ${showOpenGutter ? '<div class="fb-open-gutter-hdr" title="Cuerda al aire (opcional)">0</div>' : ''}
                        <div class="fb-frets-grid ${showOpenGutter ? 'fb-after-nut' : ''}" style="grid-template-columns: ${gridColsCss};">
                            ${fretHeaders.join('')}
                        </div>
                    </div>
                    ${rowsHtml}
                </div>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] theme-muted">
                <span><strong>Brillantes (1–4):</strong> digitación cerrada transportable · <strong>○</strong> cuerda al aire posible · <span class="opacity-60"><strong>Opacas:</strong> resto de la escala</span></span>
                ${instrument === 'requinto' ? '<span class="font-semibold text-amber-600">Requinto: suena 4.ª justa arriba (+5 st) respecto a la guitarra</span>' : ''}
            </div>
        </div>
    `;

    // Wire zone buttons
    container.querySelectorAll('[data-fb-zone]').forEach(btn => {
        btn.addEventListener('click', () => {
            activeFretboardZone = btn.dataset.fbZone || 'zone1';
            if (typeof onRerender === 'function') onRerender();
            else renderFretboardWidget(container, { ...options, zoneKey: activeFretboardZone });
        });
    });

    // Wire clickable frets to play real acoustic pitch AND illuminate the EXACT written note read on the staff!
    container.querySelectorAll('[data-fb-note]').forEach(btn => {
        btn.addEventListener('pointerdown', (e) => {
            e.stopPropagation();
            const note = btn.dataset.fbNote;
            const writtenMidi = parseInt(btn.dataset.fbWrittenMidi, 10);
            if (note && typeof playPianoKeyNote === 'function') {
                playPianoKeyNote(note, null);
            }
            const cardEl = container.closest('section, .card');
            if (!isNaN(writtenMidi) && typeof highlightStaffNotesByPitch === 'function') {
                highlightStaffNotesByPitch(cardEl, writtenMidi, 360, 'written');
            }
            btn.classList.add('fb-dot-playing');
            setTimeout(() => btn.classList.remove('fb-dot-playing'), 340);
        });
    });
}

/**
 * Illuminates ONLY the exact-reading-pitch (same octave!) fretboard dot inside `cardEl` while audio is playing!
 */
function highlightFretboardNote(cardEl, concertNote, durationMs = 260) {
    if (!cardEl || !concertNote) return;
    const instShift = (typeof INSTRUMENT_TRANSPOSITIONS !== 'undefined' && typeof currentInstrument !== 'undefined' && INSTRUMENT_TRANSPOSITIONS[currentInstrument])
        ? INSTRUMENT_TRANSPOSITIONS[currentInstrument].semitones : 0;
    const exactWrittenMidi = getMidiFromNoteName(concertNote) + instShift;
    const exactPlayed = cardEl.querySelectorAll(`.fb-dot:not(.fb-dot-scale-bg)[data-fb-written-midi="${exactWrittenMidi}"]`);
    const targetDots = exactPlayed.length
        ? exactPlayed
        : cardEl.querySelectorAll(`.fb-dot[data-fb-written-midi="${exactWrittenMidi}"]`);
    targetDots.forEach(dot => {
        dot.classList.add('fb-dot-playing');
        setTimeout(() => dot.classList.remove('fb-dot-playing'), Math.max(120, durationMs));
    });
}

/**
 * Renders the unified instrument visualizer switcher (Piano / Guitarra / Requinto / Ambos)
 * directly inside any card that has `.piano-container`!
 */
function mountInstrumentVisualizer(cardEl, options = {}) {
    if (!cardEl) return;
    const pianoEl = cardEl.querySelector('.piano-container');
    if (!pianoEl) return;

    if (typeof currentInstrument !== 'undefined' && currentInstrument === 'Requinto' && activeVisualInstrument === 'piano') {
        activeVisualInstrument = 'requinto';
    }

    let switcher = cardEl.querySelector('.inst-visual-switcher');
    if (!switcher) {
        switcher = document.createElement('div');
        switcher.className = 'inst-visual-switcher flex flex-wrap items-center justify-between gap-1.5 pt-1 text-xs';
        pianoEl.parentNode.insertBefore(switcher, pianoEl);
    }
    let fbHost = cardEl.querySelector('.fretboard-host');
    if (!fbHost) {
        fbHost = document.createElement('div');
        fbHost.className = 'fretboard-host';
        pianoEl.parentNode.insertBefore(fbHost, pianoEl.nextSibling);
    }

    const rerenderSelf = () => mountInstrumentVisualizer(cardEl, options);

    switcher.innerHTML = `
        <span class="font-semibold theme-muted">Visualizador:</span>
        <div class="flex flex-wrap gap-1">
            ${[
                ['piano', '🎹 Piano'],
                ['guitar', '🎸 Guitarra'],
                ['requinto', '🎸 Requinto'],
                ['both', '🎹+🎸 Ambos']
            ].map(([k, lbl]) => `
                <button type="button" class="pill-toggle-btn text-[11px] py-0.5 px-2 ${activeVisualInstrument === k ? 'active' : ''}" data-vis-inst="${k}">${lbl}</button>
            `).join('')}
        </div>
    `;

    switcher.querySelectorAll('[data-vis-inst]').forEach(btn => {
        btn.addEventListener('click', () => {
            const nextVis = btn.dataset.visInst || 'piano';
            activeVisualInstrument = nextVis;

            // Auto-transpose the staff to Requinto (-5 st) when selecting Requinto, and restore Concert C when switching back to Piano/Guitar!
            const instSel = document.getElementById('instrument-selector');
            if (nextVis === 'requinto' && typeof currentInstrument !== 'undefined' && currentInstrument !== 'Requinto') {
                currentInstrument = 'Requinto';
                if (instSel) instSel.value = 'Requinto';
                if (typeof refreshAllNotationViews === 'function') {
                    refreshAllNotationViews();
                    return;
                }
            } else if ((nextVis === 'piano' || nextVis === 'guitar') && typeof currentInstrument !== 'undefined' && currentInstrument === 'Requinto') {
                currentInstrument = 'C';
                if (instSel) instSel.value = 'C';
                if (typeof refreshAllNotationViews === 'function') {
                    refreshAllNotationViews();
                    return;
                }
            }
            rerenderSelf();
        });
    });

    const showPiano = activeVisualInstrument === 'piano' || activeVisualInstrument === 'both';
    const showFretboard = activeVisualInstrument === 'guitar' || activeVisualInstrument === 'requinto' || activeVisualInstrument === 'both';

    pianoEl.classList.toggle('hidden', !showPiano);
    fbHost.classList.toggle('hidden', !showFretboard);

    if (showFretboard) {
        const fbInst = activeVisualInstrument === 'requinto'
            ? 'requinto'
            : (typeof currentInstrument !== 'undefined' && currentInstrument === 'Requinto' && activeVisualInstrument === 'both' ? 'requinto' : 'guitar');
        renderFretboardWidget(fbHost, {
            ...options,
            instrument: fbInst,
            zoneKey: activeFretboardZone,
            onRerender: rerenderSelf
        });
    }
}
