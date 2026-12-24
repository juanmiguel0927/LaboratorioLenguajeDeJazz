// --- PROFESSIONAL MUSICAL NOTATION RENDERER (VEXFLOW 4 + SVG FALLBACK) ---

const NOTATION_THEMES = {
    light: {
        staff: '#475569',
        barline: '#1E293B',
        clef: '#0F172A',
        rest: '#475569',
        approach: '#0284C7',
        target: '#D97706',
        chord: '#B45309',
        beatMuted: '#94A3B8',
        beatMain: '#334155',
        badgeText: '#FFFFFF',
        noteLabel: '#475569'
    },
    dark: {
        staff: '#94A3B8',
        barline: '#F1F5F9',
        clef: '#FFFFFF',
        rest: '#CBD5E1',
        approach: '#7DD3FC',
        target: '#FDE047',
        chord: '#FDE047',
        beatMuted: '#CBD5E1',
        beatMain: '#F8FAFC',
        badgeText: '#0F172A',
        noteLabel: '#FFFFFF'
    }
};

function getNotationColors() {
    const isDark = typeof document !== 'undefined' &&
        document.documentElement &&
        document.documentElement.dataset.theme === 'dark';
    return isDark ? NOTATION_THEMES.dark : NOTATION_THEMES.light;
}

function parseNoteParts(noteName) {
    const match = /^([A-G])(#|b)?(-?\d+)$/.exec(noteName);
    if (!match) return { letter: 'C', accidental: '', octave: 4, step: 28 };
    const letter = match[1];
    const accidental = match[2] || '';
    const octave = parseInt(match[3], 10);
    const step = octave * 7 + NOTE_LETTERS.indexOf(letter);
    return { letter, accidental, octave, step };
}

function toVexFlowKey(noteName) {
    const { letter, accidental, octave } = parseNoteParts(noteName);
    return `${letter.toLowerCase()}${accidental}/${octave}`;
}

function toVexFlowDuration(duration, isRest) {
    const map = { '1n': 'w', '2n.': 'hd', '2n': 'h', '4n.': 'qd', '4n': 'q', '8n': '8', '16n': '16' };
    const base = map[duration] || '8';
    return isRest ? `${base}r` : base;
}

function getBeatLabelForSlot(slot) {
    const beat = Math.floor(slot / 2) + 1;
    // Standalone '&' for all off-beat slots
    return slot % 2 === 0 ? `${beat}` : '&';
}

/**
 * Groups consecutive eighth-note StaveNotes within a measure for beaming,
 * never beaming across the center of a 4/4 measure (slot 4) and not beaming tie continuations with approaches.
 */
function buildVexFlowBeams(annotatedNotes, colors) {
    const { Beam } = Vex.Flow;
    const beams = [];
    let current = [];

    const flush = () => {
        if (current.length >= 2) {
            const vfNotes = current.map(item => item.vfNote);
            // auto_stem = true computes the optimal unified stem direction for the whole beamed group
            const beam = new Beam(vfNotes, true);
            const allTarget = current.every(item => item.ev.isTarget);
            const beamColor = allTarget ? colors.target : colors.approach;
            beam.setStyle({ fillStyle: beamColor, strokeStyle: beamColor });
            beams.push(beam);
        }
        current = [];
    };

    for (const item of annotatedNotes) {
        const ev = item.ev;
        if (ev.type !== 'note' || ev.duration !== '8n' || ev.isTieContinuation) {
            flush();
            continue;
        }
        if (current.length === 0) {
            current.push(item);
        } else {
            const prev = current[current.length - 1].ev;
            const isConsecutive = ev.startSlot === prev.startSlot + 1;
            const sameHalfBar = Math.floor(prev.startSlot / 4) === Math.floor(ev.startSlot / 4);
            const sameRole = prev.isTarget === ev.isTarget;
            if (isConsecutive && sameHalfBar && sameRole) {
                current.push(item);
            } else {
                flush();
                current.push(item);
            }
        }
    }
    flush();
    return beams;
}

function appendSvgEl(parent, tag, attrs, textContent = null) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
    if (textContent !== null) el.textContent = textContent;
    parent.appendChild(el);
    return el;
}

/**
 * Main entry point: renders professional engraved musical notation using VexFlow 4
 * (with automatic fallback to clean standalone SVG if offline/unavailable).
 */
function renderNotationSVG(container, options) {
    const {
        approachNotes,
        targetNote,
        targetBeat = 1,
        offBeat = false,
        chordLabel = '',
        targetDegreeLabel = '',
        clef = 'treble',
        namingMode = 'american',
        showNoteLabels = true
    } = options;

    const layout = buildRhythmicMeasures(approachNotes, targetNote, targetBeat, offBeat);
    const colors = getNotationColors();

    // Use VexFlow 4 if loaded in browser DOM
    if (typeof window !== 'undefined' && window.Vex && window.Vex.Flow && typeof container.appendChild === 'function') {
        try {
            renderWithVexFlow(container, layout, {
                chordLabel,
                targetDegreeLabel,
                clef,
                namingMode,
                showNoteLabels,
                colors
            });
            return;
        } catch (err) {
            console.warn('VexFlow render fallback:', err);
        }
    }

    // Fallback SVG renderer (also used in headless Node verification)
    renderFallbackSVG(container, layout, {
        chordLabel,
        targetDegreeLabel,
        clef,
        namingMode,
        showNoteLabels,
        colors
    });
}

function renderWithVexFlow(container, layout, opts) {
    const { Renderer, Stave, StaveNote, Voice, Formatter, Accidental, StaveTie, Barline } = Vex.Flow;
    const { chordLabel, targetDegreeLabel, clef, namingMode, showNoteLabels, colors } = opts;

    container.innerHTML = '';

    const svgHeight = 248;
    const staveY = 54;
    const leftPad = 14;
    const rightPad = 16;

    // Generous widths so notes, accidentals, note labels, repeat barlines & rests have clear breathing room
    const measureWidths = layout.measures.map(m => {
        const slots = m.lastSlot - m.firstSlot;
        if (m.isPickup) {
            return Math.max(195, slots * 64 + 105);
        }
        return layout.hasPickup ? 650 : 600;
    });

    const totalWidth = leftPad + measureWidths.reduce((a, b) => a + b, 0) + rightPad;

    const renderer = new Renderer(container, Renderer.Backends.SVG);
    renderer.resize(totalWidth, svgHeight);
    const context = renderer.getContext();
    context.setFillStyle(colors.clef);
    context.setStrokeStyle(colors.staff);

    const svgEl = container.querySelector('svg');
    if (svgEl) {
        svgEl.setAttribute('viewBox', `0 0 ${totalWidth} ${svgHeight}`);
        svgEl.removeAttribute('width');
        svgEl.removeAttribute('height');
        svgEl.classList.add('notation-svg');
        svgEl.setAttribute('role', 'img');
        svgEl.setAttribute(
            'aria-label',
            `Partitura en 4/4 con nota objetivo en tiempo ${layout.targetBeat}${layout.offBeat ? ' a contratiempo' : ''}`
        );
    }

    let cursorX = leftPad;

    layout.measures.forEach((measure, mIdx) => {
        const width = measureWidths[mIdx];
        const stave = new Stave(cursorX, staveY, width);
        stave.setStyle({ strokeStyle: colors.staff, fillStyle: colors.clef });

        if (mIdx === 0) {
            // Authentic SMuFL Treble Clef (centered on 2nd line G4) or Bass Clef (4th line F3)
            stave.addClef(clef);
            stave.addTimeSignature('4/4');
            if (measure.isRepeatBar) {
                stave.setBegBarType(Barline.type.REPEAT_BEGIN);
            }
        }
        if (mIdx === layout.measures.length - 1) {
            stave.setEndBarType(measure.isRepeatBar ? Barline.type.REPEAT_END : Barline.type.END);
        }

        stave.setContext(context).draw();

        // Track accidentals per measure
        const measureAccidentals = {};
        const annotatedNotes = [];
        const restKey = clef === 'bass' ? 'd/3' : 'b/4';

        measure.events.forEach(ev => {
            if (ev.type === 'rest') {
                const vfNote = new StaveNote({
                    clef,
                    keys: [restKey],
                    duration: toVexFlowDuration(ev.duration, true)
                });
                vfNote.setStyle({ fillStyle: colors.rest, strokeStyle: colors.rest });
                annotatedNotes.push({ ev, vfNote });
            } else {
                const parsed = parseNoteParts(ev.note);
                const vfKey = toVexFlowKey(ev.note);
                const vfNote = new StaveNote({
                    clef,
                    keys: [vfKey],
                    duration: toVexFlowDuration(ev.duration, false),
                    auto_stem: true
                });

                const pitchKey = `${parsed.letter}${parsed.octave}`;
                const prevAcc = measureAccidentals[pitchKey] || '';
                if (!ev.isTieContinuation && parsed.accidental !== prevAcc) {
                    const accSymbol = parsed.accidental === '' ? 'n' : parsed.accidental;
                    vfNote.addModifier(new Accidental(accSymbol), 0);
                    measureAccidentals[pitchKey] = parsed.accidental;
                }

                const noteColor = ev.isTarget ? colors.target : colors.approach;
                vfNote.setStyle({ fillStyle: noteColor, strokeStyle: noteColor });
                vfNote.setStemStyle({ strokeStyle: noteColor });
                annotatedNotes.push({ ev, vfNote });
            }
        });

        const totalEighths = measure.lastSlot - measure.firstSlot;
        const voice = new Voice({ num_beats: totalEighths, beat_value: 8 }).setStrict(false);
        voice.addTickables(annotatedNotes.map(a => a.vfNote));

        const beams = buildVexFlowBeams(annotatedNotes, colors);

        const noteStartX = stave.getNoteStartX();
        const noteEndX = stave.getNoteEndX();
        const availableWidth = Math.max(80, noteEndX - noteStartX - 24);

        new Formatter().joinVoices([voice]).format([voice], availableWidth);
        voice.draw(context, stave);

        beams.forEach(b => b.setContext(context).draw());

        // Draw ties for off-beat target notes
        for (let i = 0; i < annotatedNotes.length - 1; i++) {
            if (annotatedNotes[i].ev.tieStart && annotatedNotes[i + 1].ev.tieEnd) {
                const tie = new StaveTie({
                    first_note: annotatedNotes[i].vfNote,
                    last_note: annotatedNotes[i + 1].vfNote,
                    first_indices: [0],
                    last_indices: [0]
                });
                tie.setStyle({ fillStyle: colors.target, strokeStyle: colors.target });
                tie.setContext(context).draw();
            }
        }

        // Attach playback highlight attributes + clear note labels & beat indicators
        if (svgEl) {
            // Chord symbol above the main measure (cleanly separated from target degree arrow)
            if (!measure.isPickup && chordLabel) {
                const firstNoteX = annotatedNotes.length > 0 ? annotatedNotes[0].vfNote.getAbsoluteX() : noteStartX + 10;
                appendSvgEl(svgEl, 'text', {
                    x: Math.max(cursorX + 10, firstNoteX - 4),
                    y: 22,
                    fill: colors.chord,
                    'font-family': 'Inter, sans-serif',
                    'font-weight': '800',
                    'font-size': '17'
                }, chordLabel);
            }

            if (measure.isPickup) {
                appendSvgEl(svgEl, 'text', {
                    x: noteStartX + availableWidth / 2,
                    y: 22,
                    fill: colors.beatMuted,
                    'font-family': 'Inter, sans-serif',
                    'font-weight': '700',
                    'font-size': '10',
                    'text-anchor': 'middle',
                    'letter-spacing': '0.06em'
                }, 'ANACRUSA');
            }

            annotatedNotes.forEach(({ ev, vfNote }) => {
                const x = vfNote.getAbsoluteX() + 5;

                if (ev.type === 'note') {
                    const noteEl = vfNote.getSVGElement && vfNote.getSVGElement();
                    if (noteEl) {
                        noteEl.dataset.noteIndex = String(ev.noteIndex);
                        noteEl.classList.add('notation-note-group');
                        if (ev.note && typeof getMidiFromNoteName === 'function') {
                            const instShift = (typeof INSTRUMENT_TRANSPOSITIONS !== 'undefined' && typeof currentInstrument !== 'undefined' && INSTRUMENT_TRANSPOSITIONS[currentInstrument])
                                ? INSTRUMENT_TRANSPOSITIONS[currentInstrument].semitones : 0;
                            const wMidi = getMidiFromNoteName(ev.note);
                            const cMidi = ev.concertNote ? getMidiFromNoteName(ev.concertNote) : (wMidi - instShift);
                            noteEl.setAttribute('data-written-midi', String(wMidi));
                            noteEl.setAttribute('data-note-midi', String(cMidi));
                            noteEl.setAttribute('data-note-pc', String(((cMidi % 12) + 12) % 12));
                        }
                    }

                    // Show note name label (American or Latin) cleanly separated beneath low ledger lines & beams
                    if (showNoteLabels && !ev.isTieContinuation) {
                        const labelText = formatNoteName(ev.note, namingMode, false);
                        appendSvgEl(svgEl, 'text', {
                            x,
                            y: 194,
                            fill: ev.isTarget ? colors.target : colors.noteLabel,
                            'font-family': 'Inter, sans-serif',
                            'font-size': '12',
                            'font-weight': ev.isTarget ? '800' : '700',
                            'text-anchor': 'middle'
                        }, labelText);
                    }

                    // Target degree arrow & badge
                    if (ev.isTarget && !ev.isTieContinuation) {
                        const beatLabel = getBeatLabelForSlot(ev.startSlot);
                        appendSvgEl(svgEl, 'rect', {
                            x: x - 16,
                            y: 210,
                            width: 32,
                            height: 23,
                            rx: 6,
                            fill: colors.target
                        });
                        appendSvgEl(svgEl, 'text', {
                            x,
                            y: 226,
                            fill: colors.badgeText,
                            'font-family': 'Inter, sans-serif',
                            'font-size': '12',
                            'font-weight': '800',
                            'text-anchor': 'middle'
                        }, beatLabel);

                        if (targetDegreeLabel) {
                            appendSvgEl(svgEl, 'text', {
                                x,
                                y: 44,
                                fill: colors.target,
                                'font-family': 'Inter, sans-serif',
                                'font-size': '11',
                                'font-weight': '700',
                                'text-anchor': 'middle'
                            }, `↓ ${targetDegreeLabel}`);
                        }
                    } else if (!ev.isTieContinuation) {
                        const beatLabel = getBeatLabelForSlot(ev.startSlot);
                        appendSvgEl(svgEl, 'text', {
                            x,
                            y: 226,
                            fill: measure.isPickup ? colors.beatMuted : colors.beatMain,
                            'font-family': 'Inter, sans-serif',
                            'font-size': '12',
                            'font-weight': '600',
                            'text-anchor': 'middle'
                        }, beatLabel);
                    }
                } else {
                    // Beat number under rests on downbeats
                    if (ev.startSlot % 2 === 0) {
                        const beatLabel = getBeatLabelForSlot(ev.startSlot);
                        appendSvgEl(svgEl, 'text', {
                            x,
                            y: 226,
                            fill: colors.beatMuted,
                            'font-family': 'Inter, sans-serif',
                            'font-size': '12',
                            'font-weight': '600',
                            'text-anchor': 'middle'
                        }, beatLabel);
                    }
                }
            });
        }

        cursorX += width;
    });
}

// --- STANDALONE SVG FALLBACK (offline / headless verification) ---

function renderFallbackSVG(container, layout, opts) {
    const { chordLabel, targetDegreeLabel, clef, namingMode, showNoteLabels, colors } = opts;
    const lineGap = 11;
    const staffTop = 52;
    const staffBottom = staffTop + 4 * lineGap; // 96
    const svgHeight = 178;
    const leftMargin = 16;
    const clefWidth = 44;
    const timeSigWidth = 28;
    const contentStartX = leftMargin + clefWidth + timeSigWidth + 18;
    const rightMargin = 20;

    // Reference bottom line step: E4 (30) for treble, G2 (18) for bass
    const bottomStep = clef === 'bass' ? 18 : 30;
    const getY = (step) => staffBottom - (step - bottomStep) * (lineGap / 2);

    const slotWidth = 52;
    const measurePadX = 20;
    const barlineGap = 20;

    let cursorX = contentStartX;
    const measureMeta = layout.measures.map((m, idx) => {
        const slotCount = m.lastSlot - m.firstSlot;
        const startX = cursorX;
        const width = slotCount * slotWidth + measurePadX * 2;
        const endX = startX + width;
        cursorX = endX + (idx < layout.measures.length - 1 ? barlineGap : 0);
        return { ...m, slotCount, startX, width, endX };
    });

    const staffEndX = cursorX;
    const svgWidth = Math.max(480, staffEndX + rightMargin);

    let svg = `<svg class="notation-svg" viewBox="0 0 ${svgWidth} ${svgHeight}" xmlns="http://www.w3.org/2000/svg">`;

    for (let i = 0; i < 5; i++) {
        const y = staffTop + i * lineGap;
        svg += `<line x1="${leftMargin}" y1="${y}" x2="${staffEndX}" y2="${y}" stroke="${colors.staff}" stroke-width="1.2" />`;
    }
    svg += `<line x1="${leftMargin}" y1="${staffTop}" x2="${leftMargin}" y2="${staffBottom}" stroke="${colors.barline}" stroke-width="1.8" />`;

    // Clef anchored accurately: Treble spiral on line 2 (G4 = staffBottom - lineGap), Bass dots around line 4 (F3 = staffTop + lineGap)
    if (clef === 'bass') {
        const fLineY = staffTop + lineGap;
        svg += `<circle cx="${leftMargin + 14}" cy="${fLineY}" r="4.2" fill="${colors.clef}" />`;
        svg += `<path d="M ${leftMargin + 14} ${fLineY} C ${leftMargin + 22} ${staffTop - 2} ${leftMargin + 34} ${staffTop + 8} ${leftMargin + 28} ${fLineY + 12} C ${leftMargin + 24} ${fLineY + 22} ${leftMargin + 14} ${staffBottom - 2} ${leftMargin + 9} ${staffBottom + 2}" fill="none" stroke="${colors.clef}" stroke-width="2.6" stroke-linecap="round" />`;
        svg += `<circle cx="${leftMargin + 35}" cy="${fLineY - 5}" r="2.2" fill="${colors.clef}" />`;
        svg += `<circle cx="${leftMargin + 35}" cy="${fLineY + 5}" r="2.2" fill="${colors.clef}" />`;
    } else {
        const gLineY = staffBottom - lineGap; // 2nd line from bottom (G4)
        svg += `<g fill="none" stroke="${colors.clef}" stroke-linecap="round" stroke-linejoin="round">
            <path d="M ${leftMargin + 21} ${staffBottom + 14} C ${leftMargin + 14} ${staffBottom + 16} ${leftMargin + 11} ${staffBottom + 10} ${leftMargin + 15} ${staffBottom + 7}" stroke-width="2.2"/>
            <path d="M ${leftMargin + 21} ${staffBottom + 14} L ${leftMargin + 23} ${staffTop - 16} C ${leftMargin + 24} ${staffTop - 22} ${leftMargin + 30} ${staffTop - 18} ${leftMargin + 28} ${staffTop - 8} C ${leftMargin + 26} ${staffTop + 4} ${leftMargin + 12} ${gLineY - 8} ${leftMargin + 12} ${gLineY + 2} C ${leftMargin + 12} ${gLineY + 11} ${leftMargin + 25} ${gLineY + 12} ${leftMargin + 29} ${gLineY + 3} C ${leftMargin + 32} ${gLineY - 4} ${leftMargin + 25} ${gLineY - 9} ${leftMargin + 19} ${gLineY - 4} C ${leftMargin + 16} ${gLineY - 1} ${leftMargin + 18} ${gLineY + 4} ${leftMargin + 22} ${gLineY + 3}" stroke-width="2.3"/>
            <circle cx="${leftMargin + 22}" cy="${gLineY}" r="2.2" fill="${colors.clef}" stroke="none"/>
        </g>`;
    }

    // Time signature 4/4
    svg += `<g fill="${colors.clef}" font-family="Georgia, serif" font-weight="700" font-size="22" text-anchor="middle">
        <text x="${leftMargin + clefWidth + 14}" y="${staffTop + 19}">4</text>
        <text x="${leftMargin + clefWidth + 14}" y="${staffTop + 41}">4</text>
    </g>`;

    measureMeta.forEach((measure, mIdx) => {
        const getSlotX = (slot) => measure.startX + measurePadX + (slot - measure.firstSlot + 0.5) * slotWidth;

        if (!measure.isPickup && chordLabel) {
            svg += `<text x="${getSlotX(0) - 8}" y="26" fill="${colors.chord}" font-family="Inter, sans-serif" font-weight="800" font-size="16">${chordLabel}</text>`;
        }

        measure.events.forEach(ev => {
            const x = getSlotX(ev.startSlot);
            if (ev.type === 'rest') {
                const midY = staffTop + 2 * lineGap;
                svg += `<rect x="${x - 6}" y="${midY - 4}" width="12" height="5" fill="${colors.rest}" />`;
            } else {
                const parsed = parseNoteParts(ev.note);
                const y = getY(parsed.step);
                const color = ev.isTarget ? colors.target : colors.approach;
                svg += `<g class="notation-note-group" data-note-index="${ev.noteIndex}">`;
                svg += `<ellipse cx="${x}" cy="${y}" rx="6" ry="4.4" transform="rotate(-18 ${x} ${y})" fill="${color}" />`;
                svg += `<line x1="${x + 5.2}" y1="${y}" x2="${x + 5.2}" y2="${y - 30}" stroke="${color}" stroke-width="1.6" />`;
                if (showNoteLabels && !ev.isTieContinuation) {
                    svg += `<text x="${x}" y="138" fill="${ev.isTarget ? colors.target : colors.noteLabel}" font-size="11" font-weight="700" text-anchor="middle">${formatNoteName(ev.note, namingMode, false)}</text>`;
                }
                if (ev.isTarget && !ev.isTieContinuation) {
                    svg += `<text x="${x}" y="162" fill="${colors.target}" font-size="12" font-weight="800" text-anchor="middle">${getBeatLabelForSlot(ev.startSlot)}</text>`;
                }
                svg += `</g>`;
            }
        });

        if (mIdx < measureMeta.length - 1) {
            const bx = measure.endX + barlineGap / 2;
            svg += `<line x1="${bx}" y1="${staffTop}" x2="${bx}" y2="${staffBottom}" stroke="${colors.barline}" stroke-width="1.8" />`;
        } else {
            svg += `<line x1="${staffEndX - 5}" y1="${staffTop}" x2="${staffEndX - 5}" y2="${staffBottom}" stroke="${colors.barline}" stroke-width="1.2" />`;
            svg += `<line x1="${staffEndX}" y1="${staffTop}" x2="${staffEndX}" y2="${staffBottom}" stroke="${colors.barline}" stroke-width="3" />`;
        }
    });

    svg += `</svg>`;
    container.innerHTML = svg;
}


/**
 * Renders a Chapter 1 Chord Scale exercise (8th notes 1-7/3-9/5-11 or 16th notes 1-9/3-11/5-13)
 * in a single clean 4/4 measure using VexFlow 4 (with SVG fallback).
 */
function renderChordScaleSVG(container, options) {
    const {
        notes,
        durations = [],
        subdivision = '8n',
        chordLabel = '',
        clef = 'treble',
        namingMode = 'american',
        degreeLabels = []
    } = options;

    const colors = getNotationColors();
    const is16th = subdivision === '16n';

    if (!(typeof window !== 'undefined' && window.Vex && window.Vex.Flow && typeof container.appendChild === 'function')) {
        container.innerHTML = `<svg class="notation-svg" viewBox="0 0 560 150" xmlns="http://www.w3.org/2000/svg"><text x="20" y="75" fill="${colors.clef}">${chordLabel}: ${notes.map(n => formatNoteName(n, namingMode)).join(' - ')}</text></svg>`;
        return;
    }

    const { Renderer, Stave, StaveNote, Voice, Formatter, Accidental, Beam, Barline } = Vex.Flow;
    container.innerHTML = '';

    const totalWidth = is16th ? 700 : 640;
    const svgHeight = 242;
    const staveY = 50;

    const renderer = new Renderer(container, Renderer.Backends.SVG);
    renderer.resize(totalWidth, svgHeight);
    const context = renderer.getContext();

    const svgEl = container.querySelector('svg');
    if (svgEl) {
        svgEl.setAttribute('viewBox', `0 0 ${totalWidth} ${svgHeight}`);
        svgEl.removeAttribute('width');
        svgEl.removeAttribute('height');
        svgEl.classList.add('notation-svg');
    }

    const stave = new Stave(14, staveY, totalWidth - 30);
    stave.setStyle({ strokeStyle: colors.staff, fillStyle: colors.clef });
    stave.addClef(clef);
    stave.addTimeSignature('4/4');
    stave.setEndBarType(Barline.type.END);
    stave.setContext(context).draw();

    const measureAccidentals = {};
    const restKey = clef === 'bass' ? 'd/3' : 'b/4';
    const vfNotes = [];
    const noteMeta = [];

    notes.forEach((noteName, idx) => {
        const isDestination = idx === notes.length - 1;
        const durKey = durations[idx] || (isDestination ? '4n' : subdivision);
        const vfDur = toVexFlowDuration(durKey, false);
        const parsed = parseNoteParts(noteName);
        const vfNote = new StaveNote({
            clef,
            keys: [toVexFlowKey(noteName)],
            duration: vfDur,
            auto_stem: true
        });

        const pitchKey = `${parsed.letter}${parsed.octave}`;
        const prevAcc = measureAccidentals[pitchKey] || '';
        if (parsed.accidental !== prevAcc) {
            const accSym = parsed.accidental === '' ? 'n' : parsed.accidental;
            vfNote.addModifier(new Accidental(accSym), 0);
            measureAccidentals[pitchKey] = parsed.accidental;
        }

        const noteColor = isDestination ? colors.target : colors.approach;
        vfNote.setStyle({ fillStyle: noteColor, strokeStyle: noteColor });
        vfNote.setStemStyle({ strokeStyle: noteColor });
        vfNotes.push(vfNote);
        noteMeta.push({ noteName, idx, isDestination, durKey, vfNote });
    });

    // For 16th-note exercises (3 beats of notes), add beat 4 quarter rest
    if (is16th) {
        const qr = new StaveNote({ clef, keys: [restKey], duration: 'qr' });
        qr.setStyle({ fillStyle: colors.rest, strokeStyle: colors.rest });
        vfNotes.push(qr);
    }

    const voice = new Voice({ num_beats: 4, beat_value: 4 }).setStrict(false);
    voice.addTickables(vfNotes);

    // Build clean beams with unified auto-stemming for all cases (including 11th resolutions)
    const beams = [];
    const addBeam = (slice, color) => {
        if (slice.length >= 2) {
            const b = new Beam(slice.map(m => m.vfNote), true);
            b.setStyle({ fillStyle: color, strokeStyle: color });
            beams.push(b);
        }
    };

    if (is16th) {
        addBeam(noteMeta.slice(0, 4), colors.approach);
        addBeam(noteMeta.slice(4, 8), colors.approach);
        // 3->11 resolution on beat 3: 11(16th) + 5(16th) + 3(8th)
        if (noteMeta.length === 11) {
            addBeam(noteMeta.slice(8, 11), colors.target);
        }
    } else {
        addBeam(noteMeta.slice(0, 4), colors.approach);
        if (noteMeta.length === 8) {
            // 5->11 resolution: 4 eighths on beats 3-4
            addBeam(noteMeta.slice(4, 8), colors.approach);
        } else if (noteMeta.length >= 6) {
            addBeam(noteMeta.slice(4, 6), colors.approach);
        }
    }

    const availW = Math.max(120, stave.getNoteEndX() - stave.getNoteStartX() - 26);
    new Formatter().joinVoices([voice]).format([voice], availW);
    voice.draw(context, stave);
    beams.forEach(b => b.setContext(context).draw());

    if (svgEl) {
        if (chordLabel) {
            const fx = noteMeta.length > 0 ? noteMeta[0].vfNote.getAbsoluteX() : stave.getNoteStartX() + 8;
            appendSvgEl(svgEl, 'text', {
                x: fx - 4,
                y: 24,
                fill: colors.chord,
                'font-family': 'Inter, sans-serif',
                'font-weight': '800',
                'font-size': '17'
            }, chordLabel);
        }

        noteMeta.forEach(({ noteName, idx, isDestination, vfNote }) => {
            const x = vfNote.getAbsoluteX() + 5;
            const el = vfNote.getSVGElement && vfNote.getSVGElement();
            if (el) {
                el.dataset.noteIndex = String(idx);
                el.classList.add('notation-note-group');
                if (noteName && typeof getMidiFromNoteName === 'function') {
                    const instShift = (typeof INSTRUMENT_TRANSPOSITIONS !== 'undefined' && typeof currentInstrument !== 'undefined' && INSTRUMENT_TRANSPOSITIONS[currentInstrument])
                        ? INSTRUMENT_TRANSPOSITIONS[currentInstrument].semitones : 0;
                    const wMidi = getMidiFromNoteName(noteName);
                    const cMidi = wMidi - instShift;
                    el.setAttribute('data-written-midi', String(wMidi));
                    el.setAttribute('data-note-midi', String(cMidi));
                    el.setAttribute('data-note-pc', String(((cMidi % 12) + 12) % 12));
                }
            }

            appendSvgEl(svgEl, 'text', {
                x,
                y: 194,
                fill: isDestination ? colors.target : colors.noteLabel,
                'font-family': 'Inter, sans-serif',
                'font-size': is16th ? '10.5' : '11.5',
                'font-weight': isDestination ? '800' : '700',
                'text-anchor': 'middle'
            }, formatNoteName(noteName, namingMode, false));

            if (degreeLabels[idx]) {
                appendSvgEl(svgEl, 'text', {
                    x,
                    y: 218,
                    fill: isDestination ? colors.target : colors.beatMuted,
                    'font-family': 'Inter, sans-serif',
                    'font-size': '11',
                    'font-weight': isDestination ? '800' : '600',
                    'text-anchor': 'middle'
                }, degreeLabels[idx]);
            }
        });
    }
}

/**
 * Renders Chapter 2 Chord Tones: either the 7-note chord tone arpeggio (1,3,5,7,9,11,13)
 * OR a 2-note combination applied to any rhythm (half notes or Exercise #6 Rhythms A-H).
 */
function renderChordToneRhythmSVG(container, options) {
    const {
        mode = 'rhythm', // 'arpeggio' | 'rhythm'
        notes = [],      // for arpeggio: 7 notes; for rhythm: connecting line notes
        degreeLabels = [],
        intervalLabels = [], // exact chord interval per note (e.g. '♭3', '4', '5', '6', '♭7')
        rhythmKey = 'half',
        chordLabel = '',
        clef = 'treble',
        namingMode = 'american'
    } = options;

    const colors = getNotationColors();

    if (!(typeof window !== 'undefined' && window.Vex && window.Vex.Flow && typeof container.appendChild === 'function')) {
        container.innerHTML = `<svg class="notation-svg" viewBox="0 0 560 150" xmlns="http://www.w3.org/2000/svg"><text x="20" y="75" fill="${colors.clef}">${chordLabel}: ${notes.map(n => formatNoteName(n, namingMode)).join(' - ')}</text></svg>`;
        return;
    }

    const { Renderer, Stave, StaveNote, Voice, Formatter, Accidental, Barline } = Vex.Flow;
    container.innerHTML = '';

    const totalWidth = 620;
    const svgHeight = 248;
    const staveY = 50;

    const renderer = new Renderer(container, Renderer.Backends.SVG);
    renderer.resize(totalWidth, svgHeight);
    const context = renderer.getContext();

    const svgEl = container.querySelector('svg');
    if (svgEl) {
        svgEl.setAttribute('viewBox', `0 0 ${totalWidth} ${svgHeight}`);
        svgEl.removeAttribute('width');
        svgEl.removeAttribute('height');
        svgEl.classList.add('notation-svg');
    }

    const stave = new Stave(14, staveY, totalWidth - 30);
    stave.setStyle({ strokeStyle: colors.staff, fillStyle: colors.clef });
    stave.addClef(clef);
    if (mode === 'rhythm') {
        stave.addTimeSignature('4/4');
    }
    stave.setEndBarType(Barline.type.END);
    stave.setContext(context).draw();

    const measureAccidentals = {};
    const restKey = clef === 'bass' ? 'd/3' : 'b/4';
    const annotatedNotes = [];

    if (mode === 'arpeggio') {
        notes.forEach((noteName, idx) => {
            const parsed = parseNoteParts(noteName);
            const vfNote = new StaveNote({
                clef,
                keys: [toVexFlowKey(noteName)],
                duration: 'q',
                auto_stem: true
            });
            const pitchKey = `${parsed.letter}${parsed.octave}`;
            const prevAcc = measureAccidentals[pitchKey] || '';
            if (parsed.accidental !== prevAcc) {
                const accSym = parsed.accidental === '' ? 'n' : parsed.accidental;
                vfNote.addModifier(new Accidental(accSym), 0);
                measureAccidentals[pitchKey] = parsed.accidental;
            }
            const isBasic = idx < 4;
            const c = isBasic ? colors.target : colors.approach;
            vfNote.setStyle({ fillStyle: c, strokeStyle: c });
            vfNote.setStemStyle({ strokeStyle: c });
            annotatedNotes.push({
                ev: { type: 'note', note: noteName, duration: '4n', startSlot: idx * 2, isTarget: isBasic, noteIndex: idx },
                vfNote,
                degreeText: degreeLabels[idx] || ''
            });
        });
    } else {
        const rhythm = CHORD_TONE_RHYTHMS[rhythmKey] || CHORD_TONE_RHYTHMS.half;
        const totalNoteAttacks = rhythm.events.filter(e => e.type === 'note').length;
        let playIdx = 0;
        rhythm.events.forEach(ev => {
            if (ev.type === 'rest') {
                const vfNote = new StaveNote({
                    clef,
                    keys: [restKey],
                    duration: toVexFlowDuration(ev.duration, true)
                });
                vfNote.setStyle({ fillStyle: colors.rest, strokeStyle: colors.rest });
                annotatedNotes.push({ ev, vfNote });
            } else {
                const noteName = notes[playIdx] || notes[notes.length - 1] || notes[0];
                const isDestination = playIdx === totalNoteAttacks - 1;
                const parsed = parseNoteParts(noteName);
                const vfNote = new StaveNote({
                    clef,
                    keys: [toVexFlowKey(noteName)],
                    duration: toVexFlowDuration(ev.duration, false),
                    auto_stem: true
                });
                const pitchKey = `${parsed.letter}${parsed.octave}`;
                const prevAcc = measureAccidentals[pitchKey] || '';
                if (parsed.accidental !== prevAcc) {
                    const accSym = parsed.accidental === '' ? 'n' : parsed.accidental;
                    vfNote.addModifier(new Accidental(accSym), 0);
                    measureAccidentals[pitchKey] = parsed.accidental;
                }
                const c = isDestination ? colors.target : colors.approach;
                vfNote.setStyle({ fillStyle: c, strokeStyle: c });
                vfNote.setStemStyle({ strokeStyle: c });
                annotatedNotes.push({
                    ev: { ...ev, note: noteName, isTarget: isDestination, noteIndex: playIdx },
                    vfNote,
                    degreeText: intervalLabels[playIdx] || (playIdx === 0 ? (degreeLabels[0] || '') : (isDestination ? (degreeLabels[1] || '') : ''))
                });
                playIdx++;
            }
        });
    }

    const voice = new Voice({ num_beats: mode === 'arpeggio' ? notes.length : 4, beat_value: 4 }).setStrict(false);
    voice.addTickables(annotatedNotes.map(a => a.vfNote));

    const beams = mode === 'rhythm' ? buildVexFlowBeams(annotatedNotes, colors) : [];
    const availW = Math.max(120, stave.getNoteEndX() - stave.getNoteStartX() - 26);
    new Formatter().joinVoices([voice]).format([voice], availW);
    voice.draw(context, stave);
    beams.forEach(b => b.setContext(context).draw());

    if (svgEl) {
        if (chordLabel) {
            const fx = annotatedNotes.length > 0 ? annotatedNotes[0].vfNote.getAbsoluteX() : stave.getNoteStartX() + 8;
            appendSvgEl(svgEl, 'text', {
                x: fx - 4,
                y: 24,
                fill: colors.chord,
                'font-family': 'Inter, sans-serif',
                'font-weight': '800',
                'font-size': '17'
            }, chordLabel);
        }

        annotatedNotes.forEach(({ ev, vfNote, degreeText }) => {
            const x = vfNote.getAbsoluteX() + 5;
            if (ev.type === 'note') {
                const el = vfNote.getSVGElement && vfNote.getSVGElement();
                if (el) {
                    el.dataset.noteIndex = String(ev.noteIndex);
                    el.classList.add('notation-note-group');
                    if (ev.note && typeof getMidiFromNoteName === 'function') {
                        const instShift = (typeof INSTRUMENT_TRANSPOSITIONS !== 'undefined' && typeof currentInstrument !== 'undefined' && INSTRUMENT_TRANSPOSITIONS[currentInstrument])
                            ? INSTRUMENT_TRANSPOSITIONS[currentInstrument].semitones : 0;
                        const wMidi = getMidiFromNoteName(ev.note);
                        const cMidi = ev.concertNote ? getMidiFromNoteName(ev.concertNote) : (wMidi - instShift);
                        el.setAttribute('data-written-midi', String(wMidi));
                        el.setAttribute('data-note-midi', String(cMidi));
                        el.setAttribute('data-note-pc', String(((cMidi % 12) + 12) % 12));
                    }
                }
                appendSvgEl(svgEl, 'text', {
                    x,
                    y: 188,
                    fill: ev.isTarget ? colors.target : colors.noteLabel,
                    stroke: 'none',
                    'font-family': 'system-ui, -apple-system, "Segoe UI", Arial, sans-serif',
                    'font-size': '12',
                    'font-weight': ev.isTarget ? '800' : '700',
                    'text-anchor': 'middle'
                }, formatNoteName(ev.note, namingMode, false));

                // Show exact chord interval CLEANLY BELOW the note name (zero overlap!)
                if (mode === 'rhythm' && degreeText) {
                    appendSvgEl(svgEl, 'text', {
                        x,
                        y: 206,
                        fill: ev.isTarget ? colors.target : colors.approach,
                        stroke: 'none',
                        'font-family': 'system-ui, -apple-system, "Segoe UI", Arial, sans-serif',
                        'font-size': '11',
                        'font-weight': '800',
                        'text-anchor': 'middle'
                    }, degreeText);
                }

                const bottomTxt = mode === 'arpeggio' ? degreeText : getBeatLabelForSlot(ev.startSlot);
                appendSvgEl(svgEl, 'text', {
                    x,
                    y: 228,
                    fill: ev.isTarget ? colors.target : colors.beatMain,
                    stroke: 'none',
                    'font-family': 'system-ui, -apple-system, "Segoe UI", Arial, sans-serif',
                    'font-size': '12',
                    'font-weight': '700',
                    'text-anchor': 'middle'
                }, bottomTxt);
            } else if (ev.startSlot % 2 === 0) {
                appendSvgEl(svgEl, 'text', {
                    x,
                    y: 194,
                    fill: colors.beatMuted,
                    'font-family': 'Inter, sans-serif',
                    'font-size': '12',
                    'font-weight': '600',
                    'text-anchor': 'middle'
                }, getBeatLabelForSlot(ev.startSlot));
            }
        });
    }
}


/**
 * Renders a full multi-system Jazz Lead Sheet in VexFlow 4 with EXACTLY 4 bars horizontally
 * per system before dropping vertically to the next system.
 * Supports cross-barline approaches, chord scales, chord-tone combinations, repeat bars,
 * volta endings (1./2.), chord symbols, and interactive bar selection / live playback highlight.
 */
function renderLeadSheetSVG(container, options) {
    const {
        leadSheetBars = [],
        clef = 'treble',
        timeSig = '4/4',
        namingMode = 'american',
        activeBarIndex = 0,
        onBarClick = null,
        displayOptions = {}
    } = options;

    const showNotes = displayOptions.showNotes !== false;
    const showBeats = displayOptions.showBeats !== false;
    const showIntervals = displayOptions.showIntervals !== false;
    const showResource = displayOptions.showResource !== false;
    const showPlayhead = displayOptions.showPlayhead !== false;
    const isPreviewModel = options.isPreviewModel === true;

    if (!container || !leadSheetBars.length) return;
    const colors = getNotationColors();

    // Headless fallback
    if (!(typeof window !== 'undefined' && window.Vex && window.Vex.Flow && typeof container.appendChild === 'function')) {
        container.innerHTML = `<div class="lead-sheet-fallback">${leadSheetBars.length} bars (${Math.ceil(leadSheetBars.length / 4)} systems of 4 bars)</div>`;
        return;
    }

    const { Renderer, Stave, StaveNote, Voice, Formatter, Accidental, Beam, Barline, VoltaType, Tuplet } = Vex.Flow;
    container.innerHTML = '';

    const isMobileViewport = !isPreviewModel && typeof window !== 'undefined' && window.innerWidth < 768;
    const barsPerSystem = isMobileViewport ? 2 : 4;
    const systemCount = Math.ceil(leadSheetBars.length / barsPerSystem);
    const totalWidth = isMobileViewport ? 560 : 1040;
    const systemHeight = 238;
    const staveY = 54;
    const leftPad = 10;
    const rightPad = 12;
    const usableWidth = totalWidth - leftPad - rightPad;
    const beatsPerBar = timeSig === '3/4' ? 3 : 4;
    const durToSlots = { '16n': 0.5, '8n': 1, '4n': 2, '4n.': 3, '2n': 4, '2n.': 6, '1n': 8 };

    for (let sysIdx = 0; sysIdx < systemCount; sysIdx++) {
        const slice = leadSheetBars.slice(sysIdx * barsPerSystem, (sysIdx + 1) * barsPerSystem);
        const sysDiv = document.createElement('div');
        sysDiv.className = 'lead-sheet-system';
        container.appendChild(sysDiv);

        const renderer = new Renderer(sysDiv, Renderer.Backends.SVG);
        renderer.resize(totalWidth, systemHeight);
        const context = renderer.getContext();

        const svgEl = sysDiv.querySelector('svg');
        if (svgEl) {
            svgEl.setAttribute('viewBox', `0 0 ${totalWidth} ${systemHeight}`);
            svgEl.removeAttribute('width');
            svgEl.removeAttribute('height');
            svgEl.classList.add('notation-svg', 'lead-sheet-svg');
        }

        // First bar in each 4-bar system gets extra width for Clef (+ Time Sig on system 0)
        const firstBarBonus = sysIdx === 0 ? 64 : 42;
        const baseBarWidth = Math.floor((usableWidth - firstBarBonus) / barsPerSystem);

        let cursorX = leftPad;
        let prevBarLastNoteInfo = null; // For emerald Guide-Tone / Voice-Leading connector arc!

        slice.forEach((item, localIdx) => {
            const isFirstInSys = localIdx === 0;
            const isLastInTune = item.barIndex === leadSheetBars.length - 1;
            const barWidth = isFirstInSys ? (baseBarWidth + firstBarBonus) : baseBarWidth;

            const stave = new Stave(cursorX, staveY, barWidth);
            stave.setStyle({ strokeStyle: colors.staff, fillStyle: colors.clef });

            if (isFirstInSys) stave.addClef(clef);
            if (sysIdx === 0 && isFirstInSys) stave.addTimeSignature(timeSig);

            if (item.bar.repeatStart) stave.setBegBarType(Barline.type.REPEAT_BEGIN);
            if (item.bar.repeatEnd) stave.setEndBarType(Barline.type.REPEAT_END);
            else if (isLastInTune) stave.setEndBarType(Barline.type.END);

            // Volta endings (1. / 2.)
            if (item.bar.ending && VoltaType) {
                const vType = item.bar.isEndingStart && item.bar.isEndingEnd
                    ? VoltaType.BEGIN_END
                    : item.bar.isEndingStart
                        ? VoltaType.BEGIN
                        : item.bar.isEndingEnd
                            ? VoltaType.END
                            : VoltaType.MID;
                stave.setVoltaType(vType, item.bar.ending, 24);
            }

            stave.setContext(context).draw();

            // Active bar highlight rectangle behind stave (skipped for detail preview models so they never collide with the main Lead Sheet cursor!)
            if (svgEl && !isPreviewModel) {
                const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
                rect.setAttribute('x', String(cursorX));
                rect.setAttribute('y', '6');
                rect.setAttribute('width', String(barWidth));
                rect.setAttribute('height', String(systemHeight - 12));
                rect.setAttribute('rx', '6');
                rect.setAttribute('data-lead-bar', String(item.barIndex));
                rect.setAttribute('class', `lead-bar-hitbox ${item.barIndex === activeBarIndex ? 'active' : ''}`);
                if (typeof onBarClick === 'function') {
                    rect.style.cursor = 'pointer';
                    rect.addEventListener('click', () => onBarClick(item.barIndex));
                }
                svgEl.insertBefore(rect, svgEl.firstChild);
            }

            // Build StaveNotes for this bar
            const measureAccidentals = {};
            const restKey = clef === 'bass' ? 'd/3' : 'b/4';
            const vfNotes = [];
            const noteMeta = [];

            const isChordToneOfBar = (concertNoteStr) => {
                if (!concertNoteStr || !item.bar || !CHORD_FORMULAS[item.bar.chordType]) return false;
                const rM = getMidiFromNoteName(`${item.bar.root}4`) % 12;
                const nM = getMidiFromNoteName(concertNoteStr) % 12;
                const semi = (nM - rM + 12) % 12;
                return CHORD_FORMULAS[item.bar.chordType].intervals.includes(semi);
            };

            item.events.forEach(ev => {
                if (ev.type === 'rest') {
                    const vfNote = new StaveNote({
                        clef,
                        keys: [restKey],
                        duration: toVexFlowDuration(ev.duration, true)
                    });
                    vfNote.setStyle({ fillStyle: colors.rest, strokeStyle: colors.rest });
                    vfNotes.push(vfNote);
                    noteMeta.push({ ev, vfNote });
                } else {
                    const parsed = parseNoteParts(ev.note);
                    const vfNote = new StaveNote({
                        clef,
                        keys: [toVexFlowKey(ev.note)],
                        duration: toVexFlowDuration(ev.duration, false),
                        auto_stem: true
                    });
                    const pitchKey = `${parsed.letter}${parsed.octave}`;
                    const prevAcc = measureAccidentals[pitchKey] || '';
                    if (parsed.accidental !== prevAcc) {
                        const accSym = parsed.accidental === '' ? 'n' : parsed.accidental;
                        vfNote.addModifier(new Accidental(accSym), 0);
                        measureAccidentals[pitchKey] = parsed.accidental;
                    }
                    // Color ALL chord tones consistently with colors.target (amber/gold)!
                    const isChordTone = Boolean(ev.isTarget) || isChordToneOfBar(ev.concertNote || ev.note);
                    const noteColor = isChordTone ? colors.target : colors.approach;
                    vfNote.setStyle({ fillStyle: noteColor, strokeStyle: noteColor });
                    vfNote.setStemStyle({ strokeStyle: noteColor });
                    vfNotes.push(vfNote);
                    noteMeta.push({ ev: { ...ev, isChordTone }, vfNote });
                }
            });

            if (vfNotes.length > 0) {
                const voice = new Voice({ num_beats: 4, beat_value: 4 }).setStrict(false);
                voice.addTickables(vfNotes);

                // Build real VexFlow Tuplets (triplets) for any events tagged with ev.tupletGroup
                const tuplets = [];
                const tupletBuckets = {};
                noteMeta.forEach(m => {
                    if (m.ev.tupletGroup) {
                        if (!tupletBuckets[m.ev.tupletGroup]) tupletBuckets[m.ev.tupletGroup] = [];
                        tupletBuckets[m.ev.tupletGroup].push(m);
                    }
                });
                Object.values(tupletBuckets).forEach(group => {
                    if (group.length === 3 && Tuplet) {
                        tuplets.push(new Tuplet(group.map(g => g.vfNote), { num_notes: 3, notes_occupied: 2 }));
                    }
                });

                // Beam consecutive 8th or 16th notes cleanly (keeping triplets in their own 3-note beam!)
                const beams = [];
                let run = [];
                const flushRun = () => {
                    if (run.length >= 2) {
                        const b = new Beam(run.map(r => r.vfNote), true);
                        const allTgt = run.every(r => r.ev.isTarget);
                        const bc = allTgt ? colors.target : colors.approach;
                        b.setStyle({ fillStyle: bc, strokeStyle: bc });
                        beams.push(b);
                    }
                    run = [];
                };

                noteMeta.forEach(m => {
                    const isBeamable = m.ev.type === 'note' && (m.ev.duration === '8n' || m.ev.duration === '16n');
                    if (!isBeamable) {
                        flushRun();
                        return;
                    }
                    if (run.length === 0) {
                        run.push(m);
                    } else {
                        const prev = run[run.length - 1].ev;
                        const sameTuplet = (prev.tupletGroup || '') === (m.ev.tupletGroup || '');
                        const sameDur = prev.duration === m.ev.duration;
                        const maxGroup = m.ev.tupletGroup ? 3 : 4;
                        const sameHalf = (prev.startSlot === undefined || m.ev.startSlot === undefined)
                            ? (run.length < maxGroup)
                            : (Math.floor(prev.startSlot / 4) === Math.floor(m.ev.startSlot / 4));
                        if (sameTuplet && sameDur && sameHalf && run.length < maxGroup) {
                            run.push(m);
                        } else {
                            flushRun();
                            run.push(m);
                        }
                    }
                });
                flushRun();

                const noteStartX = stave.getNoteStartX();
                const availW = Math.max(60, stave.getNoteEndX() - noteStartX - 16);
                new Formatter().joinVoices([voice]).format([voice], availW);
                voice.draw(context, stave);
                beams.forEach(b => b.setContext(context).draw());
                tuplets.forEach(tp => tp.setContext(context).draw());
            }

            // Chord Symbol + Resource Tag + Bar Number + Section Letter + Precision Guide (Note Names, Beats, Playhead)
            if (svgEl) {
                const chordLabel = formatChordName(item.chordRootTransposed, item.bar.symbol, namingMode);
                const noteStartX = stave.getNoteStartX();
                const noteEndX = stave.getNoteEndX();
                const textStartX = noteStartX + 2;

                if (item.bar.secLabel) {
                    appendSvgEl(svgEl, 'rect', {
                        x: cursorX + 4,
                        y: 6,
                        width: 22,
                        height: 15,
                        rx: 3,
                        fill: colors.target
                    });
                    appendSvgEl(svgEl, 'text', {
                        x: cursorX + 15,
                        y: 17,
                        fill: colors.badgeText,
                        'font-family': 'Inter, sans-serif',
                        'font-size': '10',
                        'font-weight': '800',
                        'text-anchor': 'middle'
                    }, item.bar.secLabel.slice(0, 2));
                }

                appendSvgEl(svgEl, 'text', {
                    x: Math.max(cursorX + 30, textStartX),
                    y: 20,
                    fill: colors.chord,
                    'font-family': 'Inter, sans-serif',
                    'font-weight': '800',
                    'font-size': '14'
                }, chordLabel);

                // Resource tag top-right (optional toggle)
                if (showResource && item.resourceTag) {
                    appendSvgEl(svgEl, 'text', {
                        x: cursorX + barWidth - 8,
                        y: 18,
                        fill: colors.approach,
                        'font-family': 'Inter, sans-serif',
                        'font-size': '8.8',
                        'font-weight': '700',
                        'text-anchor': 'end'
                    }, item.resourceTag);
                }

                // Compute exact slot -> X map from rendered VexFlow noteheads for zero-lag playhead!
                const slotMap = [];
                let cumSlot = 0;
                let lastLabelX = -999;

                noteMeta.forEach(({ ev, vfNote }) => {
                    const nx = vfNote.getAbsoluteX() + 4;
                    const evSlot = ev.startSlot !== undefined ? ev.startSlot : cumSlot;
                    slotMap.push({ s: Number(evSlot.toFixed(2)), x: Number(nx.toFixed(1)) });
                    cumSlot += durToSlots[ev.duration] || 1;

                    if (ev.type === 'note' && ev.note) {
                        const noteEl = vfNote.getSVGElement && vfNote.getSVGElement();
                        if (noteEl) {
                            noteEl.classList.add('notation-note-group');
                            noteEl.setAttribute('data-lead-note-bar', String(item.barIndex));
                            noteEl.setAttribute('data-lead-note-slot', String(Number(evSlot.toFixed(2))));
                            const srcNote = ev.concertNote || ev.note;
                            if (srcNote && typeof getMidiFromNoteName === 'function') {
                                const wMidi = getMidiFromNoteName(ev.note);
                                const cMidi = getMidiFromNoteName(srcNote);
                                noteEl.setAttribute('data-written-midi', String(wMidi));
                                noteEl.setAttribute('data-note-midi', String(cMidi));
                                noteEl.setAttribute('data-note-pc', String(((cMidi % 12) + 12) % 12));
                            }
                        }
                        const spacedOk = (nx - lastLabelX >= 14);
                        if (spacedOk) {
                            const highlightCol = ev.isChordTone ? colors.target : colors.noteLabel;
                            if (showNotes) {
                                appendSvgEl(svgEl, 'text', {
                                    x: nx,
                                    y: 186,
                                    fill: highlightCol,
                                    stroke: 'none',
                                    'font-family': 'system-ui, -apple-system, "Segoe UI", Arial, sans-serif',
                                    'font-size': '9.5',
                                    'font-weight': ev.isChordTone ? '800' : '700',
                                    'text-anchor': 'middle'
                                }, formatNoteName(ev.note, namingMode, false));
                            }
                            if (showIntervals) {
                                const intTxt = ev.degreeLabel || (typeof getIntervalForNoteOnChord === 'function'
                                    ? getIntervalForNoteOnChord(ev.concertNote || ev.note, item.bar.root, item.bar.chordType, item.bar.scaleType)
                                    : '');
                                if (intTxt) {
                                    appendSvgEl(svgEl, 'text', {
                                        x: nx,
                                        y: showNotes ? 203 : 186,
                                        fill: ev.isChordTone ? colors.target : colors.approach,
                                        stroke: 'none',
                                        'font-family': 'system-ui, -apple-system, "Segoe UI", Arial, sans-serif',
                                        'font-size': '9',
                                        'font-weight': '800',
                                        'text-anchor': 'middle'
                                    }, intTxt);
                                }
                            }
                            lastLabelX = nx;
                        }
                    }
                });

                // Beat guide numbers (1 2 3 4) cleanly below note names & intervals (zero overlap!)
                if (showBeats) {
                    const guideSpan = Math.max(40, noteEndX - noteStartX - 10);
                    for (let b = 0; b < beatsPerBar; b++) {
                        const bx = noteStartX + 4 + ((b + 0.35) / beatsPerBar) * guideSpan;
                        appendSvgEl(svgEl, 'text', {
                            x: bx,
                            y: 222,
                            fill: colors.beatMuted,
                            stroke: 'none',
                            'font-family': 'system-ui, -apple-system, "Segoe UI", Arial, sans-serif',
                            'font-size': '9.5',
                            'font-weight': '700',
                            'text-anchor': 'middle',
                            opacity: '0.88'
                        }, String(b + 1));
                    }
                }

                // Bar number ONLY on the first bar of each 4-bar system (cleanly below clef, zero overlap!)
                if (isFirstInSys) {
                    appendSvgEl(svgEl, 'text', {
                        x: cursorX + 12,
                        y: staveY + 62,
                        fill: colors.beatMuted,
                        'font-family': 'Inter, sans-serif',
                        'font-size': '10',
                        'font-weight': '700',
                        'text-anchor': 'middle'
                    }, `${item.barIndex + 1}`);
                }

                // Musical Tie Arc (ligado de prolongación) across barline (tieToNext -> tieFromPrev)
                const firstNoteMeta = noteMeta.find(m => m.ev.type === 'note' && m.ev.note);
                const lastNoteMeta = [...noteMeta].reverse().find(m => m.ev.type === 'note' && m.ev.note);
                const isCrossBarTie = !!(prevBarLastNoteInfo && prevBarLastNoteInfo.tieToNext && firstNoteMeta && firstNoteMeta.ev.tieFromPrev);

                if (isCrossBarTie) {
                    const x1 = prevBarLastNoteInfo.x + 7;
                    const x2 = firstNoteMeta.vfNote.getAbsoluteX() + 1;
                    const ys2 = typeof firstNoteMeta.vfNote.getYs === 'function' ? firstNoteMeta.vfNote.getYs() : null;
                    const y1 = (prevBarLastNoteInfo.y !== undefined ? prevBarLastNoteInfo.y : 108) + 8;
                    const y2 = (ys2 && ys2[0] !== undefined ? ys2[0] : (y1 - 8)) + 8;
                    const midX = (x1 + x2) / 2;
                    const ctrlY = Math.max(y1, y2) + 12;
                    appendSvgEl(svgEl, 'path', {
                        d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${midX.toFixed(1)} ${ctrlY.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
                        fill: 'none',
                        stroke: colors.target,
                        'stroke-width': '2.2',
                        'stroke-linecap': 'round'
                    });
                } else if (prevBarLastNoteInfo && firstNoteMeta) {
                    // Emerald Voice-Leading / Guide-Tone Connector Arc between consecutive bars (1-2 semitone resolution!)
                    const m1 = getMidiFromNoteName(prevBarLastNoteInfo.note);
                    const m2 = getMidiFromNoteName(firstNoteMeta.ev.note);
                    const semiDiff = Math.abs(m1 - m2);
                    if (semiDiff >= 1 && semiDiff <= 2) {
                        const x1 = prevBarLastNoteInfo.x + 6;
                        const x2 = firstNoteMeta.vfNote.getAbsoluteX() + 2;
                        const midX = (x1 + x2) / 2;
                        appendSvgEl(svgEl, 'path', {
                            d: `M ${x1.toFixed(1)} 52 Q ${midX.toFixed(1)} 36 ${x2.toFixed(1)} 52`,
                            fill: 'none',
                            stroke: '#10B981',
                            'stroke-width': '1.8',
                            'stroke-dasharray': '3,2',
                            opacity: '0.88'
                        });
                        appendSvgEl(svgEl, 'circle', {
                            cx: x2.toFixed(1),
                            cy: '52',
                            r: '2.5',
                            fill: '#10B981'
                        });
                    }
                }
                const lastYs = (lastNoteMeta && typeof lastNoteMeta.vfNote.getYs === 'function') ? lastNoteMeta.vfNote.getYs() : null;
                prevBarLastNoteInfo = lastNoteMeta
                    ? {
                        note: lastNoteMeta.ev.note,
                        x: lastNoteMeta.vfNote.getAbsoluteX() + 4,
                        y: (lastYs && lastYs[0] !== undefined) ? lastYs[0] : 108,
                        tieToNext: !!lastNoteMeta.ev.tieToNext
                    }
                    : null;

                // Real-time beat playhead line ALWAYS visible on the active bar (unless user toggled Cursor OFF)
                if (showPlayhead && !isPreviewModel) {
                    const isActBar = item.barIndex === activeBarIndex;
                    appendSvgEl(svgEl, 'line', {
                        class: 'lead-playhead-line',
                        'data-playhead-bar': String(item.barIndex),
                        'data-start-x': String(noteStartX + 2),
                        'data-end-x': String(noteEndX - 6),
                        'data-slot-map': JSON.stringify(slotMap),
                        x1: String(noteStartX + 2),
                        y1: '44',
                        x2: String(noteStartX + 2),
                        y2: '166',
                        visibility: isActBar ? 'visible' : 'hidden'
                    });
                }
            }

            cursorX += barWidth;
        });
    }
}

let lastScrolledLeadSystemEl = null;

/**
 * Highlights the currently playing bar on the VISIBLE Lead Sheet SVG in real time,
 * AND reliably auto-scrolls the active system (2 bars/system on mobile, 4 on desktop)
 * into view — ignoring hidden tabs and accounting for sticky playback bars!
 */
function highlightLeadSheetBar(barIndex) {
    let activeVisibleEl = null;
    document.querySelectorAll('.lead-bar-hitbox').forEach(el => {
        const isAct = parseInt(el.getAttribute('data-lead-bar'), 10) === barIndex;
        el.classList.toggle('active', isAct);
        if (isAct) {
            const rect = el.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
                activeVisibleEl = el;
            }
        }
    });

    if (!activeVisibleEl) return;
    const sysDiv = activeVisibleEl.closest('.lead-sheet-system');
    if (!sysDiv) return;

    const rect = sysDiv.getBoundingClientRect();
    const viewH = window.innerHeight || document.documentElement.clientHeight || 700;
    const stickyBar = document.querySelector('.sticky-playback-bar');
    const stickyBottom = (stickyBar && stickyBar.getBoundingClientRect().height > 0)
        ? Math.min(viewH * 0.35, stickyBar.getBoundingClientRect().bottom + 10)
        : 70;
    const bottomSafe = window.innerWidth < 768 ? (viewH - 84) : (viewH - 36);
    const isOutOfView = rect.top < stickyBottom || rect.bottom > bottomSafe;

    if (sysDiv !== lastScrolledLeadSystemEl || isOutOfView) {
        lastScrolledLeadSystemEl = sysDiv;
        const targetScrollY = Math.max(
            0,
            window.scrollY + rect.top - stickyBottom - Math.max(0, ((bottomSafe - stickyBottom) - rect.height) * 0.35)
        );
        window.scrollTo({ top: targetScrollY, behavior: 'smooth' });
    }
}

/**
 * Moves the real-time precision playhead cursor across the active Lead Sheet bar,
 * snapping directly to VexFlow notehead coordinates (zero lag on 16th-note runs!).
 */
function updateLeadSheetPlayhead(barIndex, slotFloat, stepsPerBar = 8) {
    const lines = document.querySelectorAll('.lead-playhead-line');
    if (!lines.length) return;
    lines.forEach(line => {
        const bIdx = parseInt(line.getAttribute('data-playhead-bar'), 10);
        if (bIdx === barIndex && barIndex >= 0) {
            const startX = parseFloat(line.getAttribute('data-start-x')) || 0;
            const endX = parseFloat(line.getAttribute('data-end-x')) || startX + 100;
            let x = startX + Math.max(0, Math.min(1, slotFloat / Math.max(1, stepsPerBar))) * (endX - startX);

            const rawMap = line.getAttribute('data-slot-map');
            if (rawMap) {
                try {
                    const map = JSON.parse(rawMap);
                    if (Array.isArray(map) && map.length) {
                        let exact = null;
                        let prev = null;
                        let next = null;
                        for (let i = 0; i < map.length; i++) {
                            if (Math.abs(map[i].s - slotFloat) < 0.05) {
                                exact = map[i];
                                break;
                            }
                            if (map[i].s < slotFloat) prev = map[i];
                            else if (!next && map[i].s > slotFloat) next = map[i];
                        }
                        if (exact) {
                            x = exact.x;
                        } else if (prev && next && next.s > prev.s) {
                            const frac = (slotFloat - prev.s) / (next.s - prev.s);
                            x = prev.x + frac * (next.x - prev.x);
                        } else if (prev) {
                            const rem = Math.max(0.5, stepsPerBar - prev.s);
                            const frac = Math.min(1, (slotFloat - prev.s) / rem);
                            x = prev.x + frac * Math.max(0, endX - prev.x);
                        } else if (next) {
                            x = next.x;
                        }
                    }
                } catch (_) {
                    // Fallback to linear x
                }
            }

            line.setAttribute('x1', x.toFixed(1));
            line.setAttribute('x2', x.toFixed(1));
            line.setAttribute('visibility', 'visible');
        } else {
            line.setAttribute('visibility', 'hidden');
        }
    });
}

/**
 * Illuminates the exact sounding notehead on a Lead Sheet SVG with high-contrast color.
 */
function flashLeadSheetNote(barIndex, slotFloat, durationMs = 240) {
    const notes = document.querySelectorAll(`[data-lead-note-bar="${barIndex}"]`);
    if (!notes.length) return;
    notes.forEach(el => {
        const s = parseFloat(el.getAttribute('data-lead-note-slot'));
        if (!isNaN(s) && Math.abs(s - slotFloat) < 0.08) {
            el.classList.add('playing-note-active');
            setTimeout(() => el.classList.remove('playing-note-active'), Math.max(110, durationMs));
        }
    });
}

/**
 * Illuminates ONLY the exact-pitch (same octave!) notehead(s) on the staff when the user clicks/taps
 * a Piano key (concert MIDI), Guitar fret (written MIDI = sound + 12), or Requinto fret (written MIDI)!
 */
function highlightStaffNotesByPitch(scopeEl, noteOrMidi, durationMs = 360, matchMode = 'concert') {
    if (noteOrMidi === null || noteOrMidi === undefined || typeof getMidiFromNoteName !== 'function') return;
    const exactMidi = typeof noteOrMidi === 'number' ? noteOrMidi : getMidiFromNoteName(noteOrMidi);
    const attr = matchMode === 'written' ? 'data-written-midi' : 'data-note-midi';
    const root = scopeEl || document;
    let matches = root.querySelectorAll(`.notation-note-group[${attr}="${exactMidi}"]`);
    if (!matches.length && scopeEl) {
        matches = document.querySelectorAll(`.notation-note-group[${attr}="${exactMidi}"]`);
    }
    matches.forEach(el => {
        el.classList.add('playing-note-active');
        setTimeout(() => el.classList.remove('playing-note-active'), Math.max(140, durationMs));
    });
}
