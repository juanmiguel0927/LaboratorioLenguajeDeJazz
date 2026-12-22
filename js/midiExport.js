// --- ZERO-DEPENDENCY STANDARD MIDI FILE (SMF TYPE 1) EXPORTER ---
// Exports any Lead Sheet (Repertoire or Bebop) as a standard multi-track .mid file:
//   Track 0: Tempo & Time Signature meta-events
//   Track 1: Lead Melody (Solo / Exercise notes with exact 4/4 & triplet timing!)
//   Track 2: Piano Comping Voicings (Acoustic Grand Piano, Ch 1)
//   Track 3: Walking Acoustic Bass (Acoustic Bass, Ch 2)

function encodeMidiVLQ(value) {
    let v = Math.max(0, Math.floor(value));
    const bytes = [v & 0x7F];
    v >>= 7;
    while (v > 0) {
        bytes.unshift((v & 0x7F) | 0x80);
        v >>= 7;
    }
    return bytes;
}

function encodeMidiUint32(n) {
    return [(n >>> 24) & 0xFF, (n >>> 16) & 0xFF, (n >>> 8) & 0xFF, n & 0xFF];
}

function encodeMidiUint16(n) {
    return [(n >>> 8) & 0xFF, n & 0xFF];
}

function buildMidiTrackChunk(events) {
    // Sort by absolute tick (Note Off before Note On at identical tick)
    events.sort((a, b) => (a.tick - b.tick) || (a.priority - b.priority));
    const body = [];
    let lastTick = 0;
    events.forEach(ev => {
        const delta = Math.max(0, Math.round(ev.tick - lastTick));
        lastTick = ev.tick;
        body.push(...encodeMidiVLQ(delta), ...ev.bytes);
    });
    // End of Track meta event
    body.push(0x00, 0xFF, 0x2F, 0x00);
    return [0x4D, 0x54, 0x72, 0x6B, ...encodeMidiUint32(body.length), ...body];
}

/**
 * Generates a valid binary Standard MIDI File (Uint8Array) from an array of LeadSheet bars.
 */
function buildLeadSheetMidiBytes(leadSheetBars, options = {}) {
    if (!Array.isArray(leadSheetBars) || !leadSheetBars.length) return null;

    const {
        bpm = 120,
        title = 'Jazz Lab Solo',
        playbackOrder = null
    } = options;

    const TPQ = 480; // Ticks per quarter note (divisible cleanly by 2, 3, 4, 6, 8, 12, 16!)
    const eighthTicks = TPQ / 2; // 240
    const barTicks = TPQ * 4;    // 1920
    const microsecondsPerQuarter = Math.round(60000000 / Math.max(40, Math.min(260, bpm)));

    const order = (Array.isArray(playbackOrder) && playbackOrder.length)
        ? playbackOrder
        : leadSheetBars.map((_, i) => i);

    // Track 0: Tempo & Time Signature
    const track0 = [
        { tick: 0, priority: 0, bytes: [0xFF, 0x58, 0x04, 0x04, 0x02, 0x18, 0x08] }, // 4/4
        {
            tick: 0, priority: 1, bytes: [
                0xFF, 0x51, 0x03,
                (microsecondsPerQuarter >>> 16) & 0xFF,
                (microsecondsPerQuarter >>> 8) & 0xFF,
                microsecondsPerQuarter & 0xFF
            ]
        }
    ];

    // Track 1: Lead Melody (Ch 0, Program 66 Tenor Sax / 0 Grand Piano)
    const trackMelody = [
        { tick: 0, priority: 0, bytes: [0xC0, 0x00] }
    ];
    // Track 2: Piano Comping (Ch 1, Program 0 Grand Piano)
    const trackChords = [
        { tick: 0, priority: 0, bytes: [0xC1, 0x00] }
    ];
    // Track 3: Acoustic Upright Bass (Ch 2, Program 32 Acoustic Bass)
    const trackBass = [
        { tick: 0, priority: 0, bytes: [0xC2, 0x20] }
    ];

    order.forEach((bIdx, pos) => {
        const lb = leadSheetBars[bIdx];
        const nextLb = leadSheetBars[order[(pos + 1) % order.length]] || lb;
        if (!lb || !lb.bar) return;

        const barStartTick = pos * barTicks;

        // 1. Lead Melody notes
        let cursorTicks = barStartTick;
        (lb.events || []).forEach(ev => {
            const evTicks = ev.tupletGroup
                ? Math.round(TPQ / 3)
                : Math.round((ev.slots || 1) * eighthTicks);

            const noteTick = ev.startSlot !== undefined
                ? (barStartTick + Math.round(ev.startSlot * eighthTicks))
                : cursorTicks;

            if (ev.type === 'note' && ev.concertNote) {
                const midi = Math.max(24, Math.min(108, getMidiFromNoteName(ev.concertNote)));
                const vel = ev.isTarget ? 104 : 88;
                const dur = Math.max(40, Math.round(evTicks * 0.92));
                trackMelody.push({ tick: noteTick, priority: 2, bytes: [0x90, midi, vel] });
                trackMelody.push({ tick: noteTick + dur, priority: 1, bytes: [0x80, midi, 0] });
            }
            cursorTicks += evTicks;
        });

        // 2. Piano Comping (Beat 1 + Beat 2& swing comp)
        const rMidi = getMidiFromNoteName(`${lb.bar.root}3`);
        const formula = (typeof CHORD_FORMULAS !== 'undefined' && CHORD_FORMULAS[lb.bar.chordType])
            ? CHORD_FORMULAS[lb.bar.chordType]
            : { intervals: [0, 4, 7, 10] };
        const voicingMidis = formula.intervals.map(semi => Math.max(36, Math.min(84, rMidi + semi)));
        [
            { off: 0, dur: TPQ * 0.9, vel: 68 },
            { off: Math.round(TPQ * 1.66), dur: Math.round(TPQ * 0.75), vel: 58 }
        ].forEach(hit => {
            voicingMidis.forEach(m => {
                trackChords.push({ tick: barStartTick + hit.off, priority: 2, bytes: [0x91, m, hit.vel] });
                trackChords.push({ tick: barStartTick + hit.off + hit.dur, priority: 1, bytes: [0x81, m, 0] });
            });
        });

        // 3. 4-Beat Walking Bass
        let bassRoot = getMidiFromNoteName(`${lb.bar.root}2`);
        if (bassRoot >= 43) bassRoot -= 12;
        let nextBassRoot = getMidiFromNoteName(`${nextLb.bar.root}2`);
        if (nextBassRoot >= 43) nextBassRoot -= 12;
        const approachBass = nextBassRoot > bassRoot + 4 ? nextBassRoot - 1 : nextBassRoot + 1;
        const walkingMidis = [
            bassRoot,
            bassRoot + (formula.intervals[1] || 4),
            bassRoot + (formula.intervals[2] || 7),
            approachBass
        ];
        walkingMidis.forEach((m, beat) => {
            const clamped = Math.max(28, Math.min(55, m));
            const t0 = barStartTick + beat * TPQ;
            trackBass.push({ tick: t0, priority: 2, bytes: [0x92, clamped, beat % 2 === 0 ? 92 : 82] });
            trackBass.push({ tick: t0 + Math.round(TPQ * 0.9), priority: 1, bytes: [0x82, clamped, 0] });
        });
    });

    const tracks = [
        buildMidiTrackChunk(track0),
        buildMidiTrackChunk(trackMelody),
        buildMidiTrackChunk(trackChords),
        buildMidiTrackChunk(trackBass)
    ];

    // MThd header: format 1 (multi-track), 4 tracks, TPQ = 480
    const header = [
        0x4D, 0x54, 0x68, 0x64,
        ...encodeMidiUint32(6),
        ...encodeMidiUint16(1),
        ...encodeMidiUint16(tracks.length),
        ...encodeMidiUint16(TPQ)
    ];

    const allBytes = [...header];
    tracks.forEach(tr => allBytes.push(...tr));
    return new Uint8Array(allBytes);
}

/**
 * Triggers a direct browser download of the generated .mid file.
 */
function exportLeadSheetToMIDI(leadSheetBars, options = {}) {
    const bytes = buildLeadSheetMidiBytes(leadSheetBars, options);
    if (!bytes) {
        alert('No hay una partitura activa para exportar a MIDI.');
        return false;
    }
    const safeName = String(options.filename || options.title || 'JazzLab-Solo')
        .replace(/[^a-zA-Z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'JazzLab-Solo';
    const blob = new Blob([bytes], { type: 'audio/midi' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}.mid`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }, 500);
    return true;
}
