// --- INTERACTIVE GUITAR & REQUINTO FRETBOARD MODULE (BY ZONES, WITH FINGERING 0-4 & NOTE NAMES) ---
// Supports:
//  - Guitarra estándar (E2–A2–D3–G3–B3–E4, MIDI [40, 45, 50, 55, 59, 64])
//  - Requinto transpositor (+5 semitonos / 4.ª justa arriba: A2–D3–G3–C4–E4–A4, MIDI [45, 50, 55, 60, 64, 69])
//  - 5 Zones (Posiciones del mástil) + Full Fretboard (0–15)
//  - Automatic ergonomic left-hand fingering (0 = al aire, 1 = índice, 2 = medio, 3 = anular, 4 = meñique)
//  - Live note illumination + click-to-play audio!

let activeVisualInstrument = 'piano'; // 'piano' | 'guitar' | 'requinto' | 'both'
let activeFretboardZone = 'zone1';    // 'zone1' | 'zone2' | 'zone3' | 'zone4' | 'zone5' | 'all'

const FRETBOARD_TUNINGS = {
    guitar: {
        name: 'Guitarra (E–A–D–G–B–E)',
        short: 'Guitarra',
        transposeSemis: 0,
        // High string (1st) at top -> Low string (6th) at bottom for standard guitar diagram reading!
        strings: [
            { num: 1, name: 'E', openMidi: 64 },
            { num: 2, name: 'B', openMidi: 59 },
            { num: 3, name: 'G', openMidi: 55 },
            { num: 4, name: 'D', openMidi: 50 },
            { num: 5, name: 'A', openMidi: 45 },
            { num: 6, name: 'E', openMidi: 40 }
        ]
    },
    requinto: {
        name: 'Requinto (A–D–G–C–E–A · +5 st / 4.ª arriba)',
        short: 'Requinto',
        transposeSemis: 5,
        strings: [
            { num: 1, name: 'A', openMidi: 69 },
            { num: 2, name: 'E', openMidi: 64 },
            { num: 3, name: 'C', openMidi: 60 },
            { num: 4, name: 'G', openMidi: 55 },
            { num: 5, name: 'D', openMidi: 50 },
            { num: 6, name: 'A', openMidi: 45 }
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
 * Renders an interactive Guitar or Requinto fretboard inside `container`,
 * marking all active pitch classes from `concertNotes` with Note Name + Fingering (0-4) + Harmonic Role Color!
 */
function renderFretboardWidget(container, options = {}) {
    if (!container) return;
    const {
        instrument = (activeVisualInstrument === 'requinto' ? 'requinto' : 'guitar'),
        concertNotes = [],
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

    // Build pitch-class lookup from concertNotes (with exact note spelling & harmonic role!)
    const pcInfo = new Map();
    const targetPcs = new Set(targetNotes.map(n => ((getMidiFromNoteName(n) % 12) + 12) % 12));

    concertNotes.forEach((n, idx) => {
        if (!n || typeof n !== 'string') return;
        const m = getMidiFromNoteName(n);
        const pc = ((m % 12) + 12) % 12;
        const lbl = degreeLabels[idx] || '';
        const role = (typeof getHarmonicRoleForLabel === 'function')
            ? getHarmonicRoleForLabel(lbl)
            : (targetPcs.has(pc) ? 'target' : 'chord');
        if (!pcInfo.has(pc)) {
            pcInfo.set(pc, {
                noteName: formatNoteName(n, namingMode, false),
                label: lbl,
                isTarget: targetPcs.has(pc) || idx === concertNotes.length - 1,
                role
            });
        }
    });

    const markers = [3, 5, 7, 9, 12, 15];
    const fretHeaders = [];
    for (let f = fretStart; f <= fretEnd; f++) {
        fretHeaders.push(`<div class="fb-fret-num">${f === 0 ? 'Aire' : f}${markers.includes(f) ? ' •' : ''}</div>`);
    }

    const rowsHtml = tuning.strings.map(str => {
        const cells = [];
        for (let f = fretStart; f <= fretEnd; f++) {
            const midi = str.openMidi + f;
            const pc = ((midi % 12) + 12) % 12;
            const info = pcInfo.get(pc);
            const finger = computeFingerForFret(f, zone);
            const concertNameSharp = `${MIDI_TO_SHARP[pc]}${Math.floor(midi / 12) - 1}`;
            const concertNameFlat = `${MIDI_TO_FLAT[pc]}${Math.floor(midi / 12) - 1}`;

            let dotHtml = '';
            if (info) {
                const roleCls = info.isTarget
                    ? 'fb-dot-target'
                    : (info.role === 'guide' ? 'fb-dot-guide' : (info.role === 'altered' ? 'fb-dot-altered' : 'fb-dot-scale'));
                dotHtml = `
                    <button type="button" class="fb-dot ${roleCls}" data-fb-note="${concertNameSharp}" data-fb-note-flat="${concertNameFlat}" data-fb-pc="${pc}" title="${info.noteName} · Dedo ${finger} · Cuerda ${str.num} Traste ${f}">
                        <span class="fb-dot-note">${info.noteName}</span>
                        <span class="fb-dot-finger">${finger}</span>
                    </button>
                `;
            } else {
                dotHtml = `<button type="button" class="fb-empty-hit" data-fb-note="${concertNameSharp}" title="Cuerda ${str.num} Traste ${f}"></button>`;
            }
            cells.push(`<div class="fb-cell ${f === 0 ? 'fb-nut' : ''}">${dotHtml}</div>`);
        }
        return `
            <div class="fb-row">
                <div class="fb-string-label">${str.num}ª ${formatNoteName(str.name, namingMode, false)}</div>
                <div class="fb-frets-grid" style="grid-template-columns: repeat(${fretCount}, minmax(44px, 1fr));">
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
                        <div class="fb-frets-grid" style="grid-template-columns: repeat(${fretCount}, minmax(44px, 1fr));">
                            ${fretHeaders.join('')}
                        </div>
                    </div>
                    ${rowsHtml}
                </div>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] theme-muted">
                <span>Número pequeño = <strong>Digitación (0 al aire · 1 índice · 2 medio · 3 anular · 4 meñique)</strong></span>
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

    // Wire clickable frets to play exact concert pitch!
    container.querySelectorAll('[data-fb-note]').forEach(btn => {
        btn.addEventListener('pointerdown', (e) => {
            e.stopPropagation();
            const note = btn.dataset.fbNote;
            if (note && typeof playPianoKeyNote === 'function') {
                playPianoKeyNote(note, null);
            }
            btn.classList.add('fb-dot-playing');
            setTimeout(() => btn.classList.remove('fb-dot-playing'), 320);
        });
    });
}

/**
 * Illuminates any matching fretboard dot inside `cardEl` while audio is playing!
 */
function highlightFretboardNote(cardEl, concertNote, durationMs = 260) {
    if (!cardEl || !concertNote) return;
    const pc = ((getMidiFromNoteName(concertNote) % 12) + 12) % 12;
    const dots = cardEl.querySelectorAll(`.fb-dot[data-fb-pc="${pc}"]`);
    dots.forEach(dot => {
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

    // Auto-switch to Requinto fretboard if user chose Requinto as their instrument!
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
