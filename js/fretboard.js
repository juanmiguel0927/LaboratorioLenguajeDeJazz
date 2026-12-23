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
    zone1: { label: 'Zona 1 (Tr. 0–4)', minFret: 0, maxFret: 4, baseFret: 1 },
    zone2: { label: 'Zona 2 (Tr. 3–7)', minFret: 3, maxFret: 7, baseFret: 4 },
    zone3: { label: 'Zona 3 (Tr. 5–9)', minFret: 5, maxFret: 9, baseFret: 5 },
    zone4: { label: 'Zona 4 (Tr. 7–12)', minFret: 7, maxFret: 12, baseFret: 8 },
    zone5: { label: 'Zona 5 (Tr. 10–15)', minFret: 10, maxFret: 15, baseFret: 11 },
    all:   { label: 'Todo (0–15)', minFret: 0, maxFret: 15, baseFret: 1 }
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
 * Picks the SINGLE most ergonomic fret position (stringIdx, fret) inside `zone`
 * for each played note in `concertNotes`, so ONLY the exact played positions shine at 100%!
 */
function pickErgonomicPlayedPositions(tuning, zone, concertNotes, degreeLabels, targetNotes, namingMode) {
    const playedMap = new Map(); // key: `${stringNum}-${fret}` -> info
    const targetPcs = new Set(targetNotes.map(n => ((getMidiFromNoteName(n) % 12) + 12) % 12));

    // Find optimal octave shift so the phrase sits cleanly inside the zone's pitch range
    const zoneMinMidi = tuning.strings[tuning.strings.length - 1].openMidi + zone.minFret;
    const zoneMaxMidi = tuning.strings[0].openMidi + zone.maxFret;
    const rawMidis = concertNotes.filter(n => typeof n === 'string').map(getMidiFromNoteName);
    let octShift = 0;
    if (rawMidis.length) {
        const avg = rawMidis.reduce((a, b) => a + b, 0) / rawMidis.length;
        const zoneMid = (zoneMinMidi + zoneMaxMidi) / 2;
        if (avg - 12 >= zoneMinMidi && Math.abs((avg - 12) - zoneMid) < Math.abs(avg - zoneMid)) octShift = -12;
        else if (avg + 12 <= zoneMaxMidi && Math.abs((avg + 12) - zoneMid) < Math.abs(avg - zoneMid)) octShift = 12;
    }

    let lastStrIdx = 3;
    concertNotes.forEach((n, idx) => {
        if (!n || typeof n !== 'string') return;
        const targetMidi = getMidiFromNoteName(n) + octShift;
        const pc = ((targetMidi % 12) + 12) % 12;

        let best = null;
        let bestScore = 9999;

        tuning.strings.forEach((str, sIdx) => {
            for (let f = zone.minFret; f <= zone.maxFret; f++) {
                const m = str.openMidi + f;
                if (((m % 12) + 12) % 12 !== pc) continue;
                const octPenalty = Math.abs(m - targetMidi) * 3;
                const strDist = Math.abs(sIdx - lastStrIdx) * 2;
                const centerFret = (zone.minFret + zone.maxFret) / 2;
                const fretDist = Math.abs(f - centerFret);
                const score = octPenalty + strDist + fretDist;
                if (score < bestScore) {
                    bestScore = score;
                    best = { str, sIdx, f, m };
                }
            }
        });

        if (best) {
            lastStrIdx = best.sIdx;
            const key = `${best.str.num}-${best.f}`;
            const lbl = degreeLabels[idx] || '';
            const role = (typeof getHarmonicRoleForLabel === 'function')
                ? getHarmonicRoleForLabel(lbl)
                : (targetPcs.has(pc) ? 'target' : 'chord');
            playedMap.set(key, {
                noteName: formatNoteName(n, namingMode, false),
                label: lbl,
                isTarget: targetPcs.has(pc) || idx === concertNotes.length - 1,
                role
            });
        }
    });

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
    const fretStart = zone.minFret;
    const fretEnd = zone.maxFret;
    const fretCount = fretEnd - fretStart + 1;

    // 1. Exact ergonomic played positions (100% opaque, bright, with fingering 0-4!)
    const playedPositions = pickErgonomicPlayedPositions(tuning, zone, concertNotes, degreeLabels, targetNotes, namingMode);

    // 2. Background scale pitch classes (translucent / muted for harmonic context!)
    const scalePcNames = new Map();
    const bgSources = scaleNotes.length ? scaleNotes : concertNotes;
    bgSources.forEach(n => {
        if (!n || typeof n !== 'string') return;
        const pc = ((getMidiFromNoteName(n) % 12) + 12) % 12;
        if (!scalePcNames.has(pc)) {
            scalePcNames.set(pc, formatNoteName(n, namingMode, false));
        }
    });

    const singleInlays = [3, 5, 7, 9, 15];
    const fretHeaders = [];
    for (let f = fretStart; f <= fretEnd; f++) {
        const inlayMark = f === 12 ? ' ••' : (singleInlays.includes(f) ? ' •' : '');
        fretHeaders.push(`<div class="fb-fret-num">${f === 0 ? 'Aire' : f}${inlayMark}</div>`);
    }

    const rowsHtml = tuning.strings.map((str, sIdx) => {
        const cells = [];
        for (let f = fretStart; f <= fretEnd; f++) {
            const midi = str.openMidi + f;
            const pc = ((midi % 12) + 12) % 12;
            const posKey = `${str.num}-${f}`;
            const playedInfo = playedPositions.get(posKey);
            const scaleBgName = scalePcNames.get(pc);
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
                const roleCls = playedInfo.isTarget
                    ? 'fb-dot-target'
                    : (playedInfo.role === 'guide' ? 'fb-dot-guide' : (playedInfo.role === 'altered' ? 'fb-dot-altered' : 'fb-dot-scale'));
                dotHtml = `
                    <button type="button" class="fb-dot ${roleCls}" data-fb-note="${concertNameSharp}" data-fb-note-flat="${concertNameFlat}" data-fb-pc="${pc}" title="${playedInfo.noteName} · Dedo ${finger} · Cuerda ${str.num} Traste ${f}">
                        <span class="fb-dot-note">${playedInfo.noteName}</span>
                        <span class="fb-dot-finger">${finger}</span>
                    </button>
                `;
            } else if (scaleBgName) {
                // Other notes belonging to the scale: subtly translucent so played notes stand out cleanly!
                dotHtml = `
                    <button type="button" class="fb-dot fb-dot-scale-bg" data-fb-note="${concertNameSharp}" data-fb-note-flat="${concertNameFlat}" data-fb-pc="${pc}" title="${scaleBgName} (escala) · Cuerda ${str.num} Traste ${f}">
                        <span class="fb-dot-note">${scaleBgName}</span>
                    </button>
                `;
            } else {
                dotHtml = `<button type="button" class="fb-empty-hit" data-fb-note="${concertNameSharp}" title="Cuerda ${str.num} Traste ${f}"></button>`;
            }

            cells.push(`
                <div class="fb-cell ${f === 0 ? 'fb-nut' : ''}" style="--str-gauge: ${str.gauge}px;">
                    ${inlayHtml}
                    ${dotHtml}
                </div>
            `);
        }
        return `
            <div class="fb-row">
                <div class="fb-string-label">${str.num}ª ${formatNoteName(str.name, namingMode, false)}</div>
                <div class="fb-frets-grid" style="grid-template-columns: repeat(${fretCount}, minmax(48px, 1fr));">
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
                <div class="fb-board">
                    <div class="fb-header-row">
                        <div class="fb-string-label">Cda</div>
                        <div class="fb-frets-grid" style="grid-template-columns: repeat(${fretCount}, minmax(48px, 1fr));">
                            ${fretHeaders.join('')}
                        </div>
                    </div>
                    ${rowsHtml}
                </div>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] theme-muted">
                <span><strong>Brillantes + número (0–4):</strong> notas tocadas · <span class="opacity-60"><strong>Opacas:</strong> otras notas de la escala</span></span>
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

    // Wire clickable frets to play exact concert pitch AND illuminate the note on the staff!
    container.querySelectorAll('[data-fb-note]').forEach(btn => {
        btn.addEventListener('pointerdown', (e) => {
            e.stopPropagation();
            const note = btn.dataset.fbNote;
            if (note && typeof playPianoKeyNote === 'function') {
                playPianoKeyNote(note, null);
            }
            const cardEl = container.closest('section, .card');
            if (note && typeof highlightStaffNotesByPitch === 'function') {
                highlightStaffNotesByPitch(cardEl, note, 360);
            }
            btn.classList.add('fb-dot-playing');
            setTimeout(() => btn.classList.remove('fb-dot-playing'), 340);
        });
    });
}

/**
 * Illuminates any matching fretboard dot inside `cardEl` while audio is playing!
 */
function highlightFretboardNote(cardEl, concertNote, durationMs = 260) {
    if (!cardEl || !concertNote) return;
    const pc = ((getMidiFromNoteName(concertNote) % 12) + 12) % 12;
    const dots = cardEl.querySelectorAll(`.fb-dot:not(.fb-dot-scale-bg)[data-fb-pc="${pc}"]`);
    const targetDots = dots.length ? dots : cardEl.querySelectorAll(`.fb-dot[data-fb-pc="${pc}"]`);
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
            activeVisualInstrument = btn.dataset.visInst || 'piano';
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
