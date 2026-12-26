// --- JAZZ RHYTHM SECTION ENGINE: PIANO COMPING, WALKING BASS & DRUMS ---

let backingRunning = false;
let backingStyle = 'swing'; // 'swing' | 'bossa' | 'waltz'
let backingLayers = { chords: true, bass: true, drums: true, melody: true };
let backingAlternateBars = false; // true = 1 compás SÍ (Guía) / 1 compás NO (Tu turno)
let backingGhostCompBars = false; // true = silencia también el piano en compases alternos (solo Bajo + Bat.)
let backingSwingRatio = 0.60;     // 0.50 = Recto, 0.60 = Swing Medio, 0.66 = Swing Bebop
let backingCountInEnabled = true; // 4-beat Count-In (1-2-3-4) before bar 1
let backingLoopA = null;          // Optional A-B phrase loop start visual bar index
let backingLoopB = null;          // Optional A-B phrase loop end visual bar index
let backingAutoRampBpm = false;   // Optional +5 BPM every 2 loop repeats
let backingLoopPassCount = 0;
let backingProgressionPass = 0;   // 0 = 1st pass (ALL bars play), 1 = 1 sí / 1 no, 2 = viceversa (1 no / 1 sí)
let backingBarIndex = 0;

function isBarMelodyActiveForPass(barIdx, passIdx) {
    if (!backingAlternateBars) return true;
    if (passIdx === 0) return true; // Al iniciar, suenan TODOS los ejemplos en la 1.ª vuelta!
    return (passIdx % 2 === 1) ? (barIdx % 2 === 0) : (barIdx % 2 === 1); // 2.ª vuelta: 1 sí / 1 no; 3.ª: viceversa!
}

function isBarGhostMutedForPass(barIdx, passIdx) {
    if (!backingAlternateBars || !backingGhostCompBars) return false;
    if (passIdx === 0) return false;
    return !isBarMelodyActiveForPass(barIdx, passIdx);
}

// Quick Practice Microphone Recorder (MediaRecorder)
let practiceRecorder = null;
let practiceRecChunks = [];
let practiceRecUrl = null;
let practiceIsRecording = false;
let backingSubStep = 0; // 0..7 in 4/4 (8th-note steps), 0..5 in 3/4
let backingLoop = null;
let backingSynthsReady = false;

let backingPiano, backingBass, backingBassSub, backingKick, backingHiHat, backingRide, backingRim;
let mobileDrumBuffers = null;

function buildPrebakedDrumBuffers() {
    if (mobileDrumBuffers) return mobileDrumBuffers;
    try {
        const ctx = Tone.context && (Tone.context.rawContext || Tone.context._context || Tone.context);
        if (!ctx || typeof ctx.createBuffer !== 'function') return null;
        const sr = ctx.sampleRate || 44100;

        // 1. Silky Acoustic Jazz Ride Brush (26ms high-passed tapered noise — zero pitch beep, zero static!)
        const rideLen = Math.floor(sr * 0.026);
        const rideBuf = ctx.createBuffer(1, rideLen, sr);
        const rideData = rideBuf.getChannelData(0);
        let prevR = 0;
        for (let i = 0; i < rideLen; i++) {
            const t = i / rideLen;
            const white = Math.random() * 2 - 1;
            // Simple 1st-order high-pass (diff) removes all muddy low/mid static
            const hp = white - 0.85 * prevR;
            prevR = white;
            const env = Math.min(1, i / (sr * 0.003)) * Math.pow(1 - t, 2.4);
            rideData[i] = hp * env * 0.16;
        }

        // 2. Crisp Hi-Hat Foot Chick (20ms bright tapered brush)
        const hhLen = Math.floor(sr * 0.020);
        const hhBuf = ctx.createBuffer(1, hhLen, sr);
        const hhData = hhBuf.getChannelData(0);
        let prevH = 0;
        for (let i = 0; i < hhLen; i++) {
            const t = i / hhLen;
            const white = Math.random() * 2 - 1;
            const hp = white - 0.92 * prevH;
            prevH = white;
            const env = Math.min(1, i / (sr * 0.002)) * Math.pow(1 - t, 3.0);
            hhData[i] = hp * env * 0.22;
        }

        // 3. Warm Feathered Jazz Kick (75ms smooth pitch-drop sine thump, zero clipping)
        const kickLen = Math.floor(sr * 0.075);
        const kickBuf = ctx.createBuffer(1, kickLen, sr);
        const kickData = kickBuf.getChannelData(0);
        let phase = 0;
        for (let i = 0; i < kickLen; i++) {
            const t = i / kickLen;
            const freq = 105 * Math.pow(0.5, t * 1.4); // 105 Hz -> 40 Hz smooth
            phase += (2 * Math.PI * freq) / sr;
            const env = Math.min(1, i / (sr * 0.006)) * Math.pow(1 - t, 2.2);
            kickData[i] = Math.sin(phase) * env * 0.28;
        }

        mobileDrumBuffers = { ctx, rideBuf, hhBuf, kickBuf };
        return mobileDrumBuffers;
    } catch (_) {
        return null;
    }
}

function playPrebakedBuffer(buf, when, gainVal = 0.5) {
    if (!buf || !mobileDrumBuffers || !mobileDrumBuffers.ctx) return;
    try {
        const ctx = mobileDrumBuffers.ctx;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const g = ctx.createGain();
        g.gain.value = Math.max(0.02, Math.min(0.6, gainVal));
        src.connect(g);
        const dest = (typeof getMasterOutput === 'function' && getMasterOutput().input)
            ? getMasterOutput().input
            : ctx.destination;
        g.connect(dest);
        const safeT = Math.max(ctx.currentTime + 0.004, when);
        src.start(safeT);
    } catch (_) { /* ignore */ }
}

function initBackingSynths() {
    if (backingSynthsReady || !isAudioReady) return;

    const bus = typeof getMasterBus === 'function' ? getMasterBus() : Tone.Destination;
    const dry = typeof getDryBus === 'function' ? getDryBus() : Tone.Destination;

    const mobile = typeof isMobileAudioDevice === 'function' && isMobileAudioDevice();

    // Clean airy Jazz Piano comping (high-passed at 240 Hz so it never clashes with the bass!)
    const pianoHP = new Tone.Filter(240, 'highpass').connect(bus);
    const pianoFilter = new Tone.Filter(2100, 'lowpass').connect(pianoHP);
    backingPiano = new Tone.PolySynth(Tone.Synth, {
        volume: mobile ? -18 : -17,
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.02, decay: 0.32, sustain: 0.14, release: mobile ? 0.28 : 0.5 }
    }).connect(pianoFilter);
    backingPiano.maxPolyphony = mobile ? 8 : 16;

    // Click-free Acoustic Upright Walking Bass on DRY bus (pure sine on mobile = zero speaker buzz/clipping!)
    const bassFilter = new Tone.Filter({ frequency: 380, type: 'lowpass', Q: 0.7 }).connect(dry);
    backingBass = new Tone.PolySynth(Tone.Synth, {
        volume: mobile ? -14 : -10,
        oscillator: { type: mobile ? 'sine' : 'triangle' },
        envelope: { attack: 0.022, decay: 0.24, sustain: 0.22, release: 0.18 }
    }).connect(bassFilter);
    backingBass.maxPolyphony = 4;
    backingBassSub = null;

    if (mobile) {
        // Pre-bake 3 studio-clean native Web Audio drum buffers (ZERO NoiseSynth static, ZERO C6/G5 beeps!)
        buildPrebakedDrumBuffers();
        backingKick = null;
        backingHiHat = null;
        backingRide = null;
    } else {
        // Gentle Jazz Kick Drum
        backingKick = new Tone.MembraneSynth({
            volume: -18,
            pitchDecay: 0.035,
            octaves: 2.8,
            envelope: { attack: 0.004, decay: 0.14, sustain: 0, release: 0.08 }
        }).connect(dry);

        // Crisp Jazz Hi-Hat pedal "chick"
        const hhFilter = new Tone.Filter({ frequency: 8200, type: 'highpass' }).connect(bus);
        backingHiHat = new Tone.NoiseSynth({
            volume: -25,
            noise: { type: 'white' },
            envelope: { attack: 0.002, decay: 0.024, sustain: 0, release: 0.014 }
        }).connect(hhFilter);

        // Silky Bronze Jazz Ride Cymbal
        const rideFilter = new Tone.Filter({ frequency: 7200, type: 'bandpass', Q: 2.8 }).connect(bus);
        backingRide = new Tone.NoiseSynth({
            volume: -25,
            noise: { type: 'pink' },
            envelope: { attack: 0.002, decay: 0.10, sustain: 0, release: 0.06 }
        }).connect(rideFilter);
    }

    // Woody Bossa Rimshot Clave
    const rimFilter = new Tone.Filter({ frequency: 900, type: 'bandpass', Q: 2.5 }).connect(bus);
    backingRim = new Tone.MembraneSynth({
        volume: -17,
        pitchDecay: 0.006,
        octaves: 1.5,
        envelope: { attack: 0.001, decay: 0.03, sustain: 0, release: 0.015 }
    }).connect(rimFilter);

    backingSynthsReady = true;
}

/**
 * Returns the active chord list depending on which tab & mode the user is practicing.
 */
function getBackingChordList() {
    const isRepActive = document.getElementById('tab-repertoire')?.classList.contains('active');
    if (isRepActive && typeof getSelectedTune === 'function') {
        const tune = getSelectedTune();
        const flatBars = flattenTuneBars(tune);
        // Obey repeat barlines (||: :||) and 1st/2nd endings (1. / 2.)!
        const order = (typeof repPlaybackOrder !== 'undefined' && repPlaybackOrder.length)
            ? repPlaybackOrder
            : (typeof buildPlaybackOrder === 'function' ? buildPlaybackOrder(flatBars) : flatBars.map((_, i) => i));
        return {
            source: 'repertoire',
            bars: order.map(visualIdx => ({ ...flatBars[visualIdx], visualBarIdx: visualIdx }))
        };
    }

    // In Guided Mode Step C (Aproximaciones) or Step D (Resoluciones Blues): stay on the active chord while practicing 4 reps of each (degree × beat) pair!
    if (typeof guidedActive !== 'undefined' && guidedActive && typeof guidedMicroStep !== 'undefined' && (guidedMicroStep === 2 || guidedMicroStep === 3) && typeof getUniqueChordsFromTune === 'function' && typeof GUIDED_CURRICULUM !== 'undefined') {
        const lesson = GUIDED_CURRICULUM[guidedLessonIndex];
        const tune = lesson && typeof REPERTOIRE_TUNES !== 'undefined' ? REPERTOIRE_TUNES.find(t => t.id === lesson.tuneId) : null;
        const tuneChords = tune ? getUniqueChordsFromTune(tune) : [];
        const activeChord = tuneChords[guidedTuneChordIdx] || tuneChords[0];
        if (activeChord) {
            return { source: guidedMicroStep === 3 ? 'guided-blues' : 'guided-approach', bars: [activeChord] };
        }
    }

    // In Guided Mode Steps A, B (Escalas, Combinaciones): cycle through ALL unique chords of the lesson's tune!
    if (typeof guidedActive !== 'undefined' && guidedActive && typeof guidedMicroStep !== 'undefined' && guidedMicroStep <= 1 && typeof getUniqueChordsFromTune === 'function' && typeof GUIDED_CURRICULUM !== 'undefined') {
        const lesson = GUIDED_CURRICULUM[guidedLessonIndex];
        const tune = lesson && typeof REPERTOIRE_TUNES !== 'undefined' ? REPERTOIRE_TUNES.find(t => t.id === lesson.tuneId) : null;
        const tuneChords = tune ? getUniqueChordsFromTune(tune) : [];
        if (tuneChords.length > 0) {
            return {
                source: 'guided-chords',
                bars: tuneChords.map(c => ({
                    root: c.root,
                    symbol: c.symbol,
                    chordType: c.chordType,
                    scaleType: c.scaleType
                }))
            };
        }
    }

    const mode = document.getElementById('practice-mode')?.value || 'single-chord';
    if (mode === 'progression') {
        const progEls = Array.from(document.querySelectorAll('.progression-chord'));
        if (progEls.length > 0) {
            return {
                source: 'progression',
                bars: progEls.map(el => ({
                    root: el.dataset.root || 'C',
                    chordType: el.dataset.chordType || 'maj7',
                    scaleType: el.dataset.scaleType || 'ionian'
                }))
            };
        }
    }

    // Single chord vamp
    return {
        source: 'single',
        bars: [{
            root: document.getElementById('root-note')?.value || 'C',
            chordType: document.getElementById('chord-type')?.value || 'maj7',
            scaleType: document.getElementById('scale-type')?.value || 'ionian'
        }]
    };
}

function getWalkingBassNote(bar, nextBar, beatIdx) {
    // Keep contrabass deep in E1 (28) – F#2 (42) range
    let rootMidi = getMidiFromNoteName(`${bar.root}2`);
    if (rootMidi >= 43) rootMidi -= 12;
    const formula = CHORD_FORMULAS[bar.chordType] || CHORD_FORMULAS.maj7;
    if (beatIdx === 0) return getNoteWithOctave(rootMidi, []);
    if (beatIdx === 1) return getNoteWithOctave(rootMidi + formula.intervals[1], []); // 3rd
    if (beatIdx === 2) return getNoteWithOctave(rootMidi + formula.intervals[2], []); // 5th
    // Beat 4: chromatic approach into next bar's root
    let nextRootMidi = getMidiFromNoteName(`${(nextBar || bar).root}2`);
    if (nextRootMidi >= 43) nextRootMidi -= 12;
    const approachMidi = nextRootMidi > rootMidi + 4 ? (nextRootMidi - 1) : (nextRootMidi + 1);
    return getNoteWithOctave(approachMidi, []);
}

function triggerDrumRide(t, vel = 0.7) {
    try {
        const nowReal = typeof Tone.immediate === 'function' ? Tone.immediate() : Tone.now();
        const safeT = Math.max(nowReal + 0.002, t);
        if (typeof isMobileAudioDevice === 'function' && isMobileAudioDevice()) {
            const bufs = buildPrebakedDrumBuffers();
            if (bufs) playPrebakedBuffer(bufs.rideBuf, safeT, vel * 0.42);
        } else if (backingRide) {
            backingRide.triggerAttackRelease('16n', safeT, vel);
        }
    } catch (_) { /* ignore */ }
}

function triggerDrumHiHat(t, vel = 0.8) {
    try {
        const nowReal = typeof Tone.immediate === 'function' ? Tone.immediate() : Tone.now();
        const safeT = Math.max(nowReal + 0.002, t);
        if (typeof isMobileAudioDevice === 'function' && isMobileAudioDevice()) {
            const bufs = buildPrebakedDrumBuffers();
            if (bufs) playPrebakedBuffer(bufs.hhBuf, safeT, vel * 0.52);
        } else if (backingHiHat) {
            backingHiHat.triggerAttackRelease('16n', safeT, vel);
        }
    } catch (_) { /* ignore */ }
}

function triggerDrumKick(t, vel = 0.35) {
    try {
        const nowReal = typeof Tone.immediate === 'function' ? Tone.immediate() : Tone.now();
        const safeT = Math.max(nowReal + 0.002, t);
        if (typeof isMobileAudioDevice === 'function' && isMobileAudioDevice()) {
            const bufs = buildPrebakedDrumBuffers();
            if (bufs) playPrebakedBuffer(bufs.kickBuf, safeT, vel * 0.55);
        } else if (backingKick) {
            backingKick.triggerAttackRelease('C1', '16n', safeT, vel);
        }
    } catch (_) { /* ignore */ }
}

function playDeepBackingBass(note, dur, t) {
    try {
        const nowReal = typeof Tone.immediate === 'function' ? Tone.immediate() : Tone.now();
        const safeT = typeof t === 'number' ? Math.max(nowReal + 0.002, t) : undefined;
        if (backingBass) backingBass.triggerAttackRelease(note, dur, safeT);
        if (backingBassSub) backingBassSub.triggerAttackRelease(note, dur, safeT);
    } catch (_) { /* ignore scheduling race */ }
}

function getJazzVoicingNotes(bar) {
    const rootMidi = getMidiFromNoteName(`${bar.root}3`);
    const formula = CHORD_FORMULAS[bar.chordType] || CHORD_FORMULAS.maj7;
    // Play root + 3rd + 5th + 7th in warm mid-range voicing
    return formula.intervals.map(i => getNoteWithOctave(rootMidi + i, []));
}

function triggerBackingStep(time) {
    const { source, bars } = getBackingChordList();
    if (!bars.length) return;

    const isWaltz = backingStyle === 'waltz';
    const stepsPerBar = isWaltz ? 6 : 8; // 8th-note steps per bar

    if (backingBarIndex >= bars.length) backingBarIndex = 0;
    const bar = bars[backingBarIndex];
    const nextBar = bars[(backingBarIndex + 1) % bars.length];
    const step = backingSubStep;

    // Adjustable Swing Feel on off-beat 8th notes (50% Straight, 60% Medium Swing, 66% Bebop Swing)
    const bpm = Tone.Transport.bpm.value || 120;
    const eighthSec = (60 / bpm) / 2;
    const swingFrac = backingStyle === 'bossa' ? 0 : Math.max(0, (backingSwingRatio - 0.5) * 2);
    const swingOffset = (step % 2 === 1) ? (eighthSec * swingFrac) : 0;
    const t = time + swingOffset;

    const visualBarIdx = bar.visualBarIdx !== undefined ? bar.visualBarIdx : backingBarIndex;

    // Highlight active bar, visual beat counter (1-2-3-4) & live beat playhead guide in UI!
    Tone.Draw.schedule(() => {
        if (step % 2 === 0 && typeof renderVisualBeatCounter === 'function') {
            const beatsInBar = isWaltz ? 3 : 4;
            const beatNum = (step / 2) + 1;
            const barLbl = source === 'repertoire' ? `Compás #${visualBarIdx + 1}` : `Compás #${backingBarIndex + 1}`;
            renderVisualBeatCounter(beatNum, beatsInBar, barLbl);
        }
        if (source === 'repertoire') {
            if (step === 0) {
                document.querySelectorAll('#rep-chart-grid .rep-bar').forEach((el, i) => {
                    el.classList.toggle('active', i === visualBarIdx);
                });
                if (typeof highlightLeadSheetBar === 'function') {
                    highlightLeadSheetBar(visualBarIdx);
                }
            }
            if (typeof updateLeadSheetPlayhead === 'function') {
                updateLeadSheetPlayhead(visualBarIdx, step, stepsPerBar);
            }
        } else if (source === 'progression' && step === 0) {
            activeProgressionChordIndex = backingBarIndex;
            document.querySelectorAll('.progression-chord').forEach((el, i) => {
                el.classList.toggle('active', i === backingBarIndex);
            });
        }
    }, t);

    // --- 0. REAL-TIME MELODY GUIDE (1.ª vuelta: suenan TODOS; al terminar la progresión alterna 1 sí/1 no y luego viceversa!) ---
    const melodyAllowedThisBar = backingLayers.melody && isBarMelodyActiveForPass(backingBarIndex, backingProgressionPass);

    if (source === 'repertoire' && typeof repLeadSheetCache !== 'undefined' && repLeadSheetCache[visualBarIdx]) {
        const lsBar = repLeadSheetCache[visualBarIdx];
        if (step === 0) {
            Tone.Draw.schedule(() => {
                if (typeof window !== 'undefined' && typeof window._repSyncVisualizerForBar === 'function') {
                    window._repSyncVisualizerForBar(visualBarIdx);
                }
            }, time);
        }
        if (lsBar.resourceType === 'scales' && lsBar.subdivision === '16n') {
            const notesOnly = lsBar.events.filter(e => e.type === 'note');
            const idx1 = step * 2;
            const idx2 = step * 2 + 1;
            const sixteenthMs = Math.round(eighthSec * 500);
            if (melodyAllowedThisBar && notesOnly[idx1] && notesOnly[idx1].concertNote) {
                triggerLeadNote(notesOnly[idx1].concertNote, notesOnly[idx1].duration || '16n', time, 0.8);
                Tone.Draw.schedule(() => {
                    if (typeof flashLeadSheetNote === 'function') flashLeadSheetNote(visualBarIdx, step, sixteenthMs);
                    if (typeof window !== 'undefined' && typeof window._repFlashVisualizerNote === 'function') {
                        window._repFlashVisualizerNote(notesOnly[idx1].concertNote, sixteenthMs);
                    }
                }, time);
            }
            if (notesOnly[idx2]) {
                const halfTime = time + eighthSec * 0.5;
                if (melodyAllowedThisBar && notesOnly[idx2].concertNote && idx2 < 11) {
                    triggerLeadNote(notesOnly[idx2].concertNote, notesOnly[idx2].duration || '16n', halfTime, 0.78);
                }
                // Update playhead & illuminate 16th-note head cleanly!
                Tone.Draw.schedule(() => {
                    if (typeof updateLeadSheetPlayhead === 'function') {
                        updateLeadSheetPlayhead(visualBarIdx, step + 0.5, stepsPerBar);
                    }
                    if (melodyAllowedThisBar && typeof flashLeadSheetNote === 'function') {
                        flashLeadSheetNote(visualBarIdx, step + 0.5, sixteenthMs);
                    }
                    if (melodyAllowedThisBar && notesOnly[idx2].concertNote && typeof window !== 'undefined' && typeof window._repFlashVisualizerNote === 'function') {
                        window._repFlashVisualizerNote(notesOnly[idx2].concertNote, sixteenthMs);
                    }
                }, halfTime);
            }
        } else if (melodyAllowedThisBar) {
            // Check for real triplets starting on this beat (e.g. startSlot === step with tupletGroup)
            const tripletStart = lsBar.events.find(e => e.type === 'note' && e.tupletGroup && Math.abs((e.startSlot ?? -99) - step) < 0.05);
            if (tripletStart) {
                const grp = lsBar.events.filter(e => e.tupletGroup === tripletStart.tupletGroup);
                const tripSec = (eighthSec * 2) / 3;
                const tripMs = Math.round(tripSec * 1000);
                grp.forEach((tev, k) => {
                    const tt = time + k * tripSec;
                    if (tev.concertNote) {
                        triggerLeadNote(tev.concertNote, '8t', tt, tev.isTarget ? 0.9 : 0.8);
                        Tone.Draw.schedule(() => {
                            if (typeof updateLeadSheetPlayhead === 'function') updateLeadSheetPlayhead(visualBarIdx, tev.startSlot ?? (step + k * 0.67), stepsPerBar);
                            if (typeof flashLeadSheetNote === 'function') flashLeadSheetNote(visualBarIdx, tev.startSlot ?? (step + k * 0.67), tripMs);
                            if (typeof window !== 'undefined' && typeof window._repFlashVisualizerNote === 'function') {
                                window._repFlashVisualizerNote(tev.concertNote, tripMs);
                            }
                        }, tt);
                    }
                });
            } else {
                const matchingEv = lsBar.events.find(e => e.type === 'note' && !e.tupletGroup && (e.startSlot === step || (e.startSlot === undefined && lsBar.events.indexOf(e) === step)));
                if (matchingEv && matchingEv.concertNote) {
                    triggerLeadNote(matchingEv.concertNote, matchingEv.duration || '8n', t, matchingEv.isTarget ? 0.9 : 0.78);
                    Tone.Draw.schedule(() => {
                        if (typeof flashLeadSheetNote === 'function') {
                            flashLeadSheetNote(visualBarIdx, step, Math.round(eighthSec * 950));
                        }
                        if (typeof window !== 'undefined' && typeof window._repFlashVisualizerNote === 'function') {
                            window._repFlashVisualizerNote(matchingEv.concertNote, Math.round(eighthSec * 950));
                        }
                    }, t);
                }
            }
        }
    } else if (source !== 'repertoire' && step === 0) {
        // Schedule bar audio IMMEDIATELY in lookAhead (150ms BEFORE `time`!) so Beat 1 NEVER fires late or stutters!
        if (source === 'guided-approach' && typeof advanceGuidedApproachBarStep === 'function') {
            advanceGuidedApproachBarStep(melodyAllowedThisBar, time);
        } else if (source === 'guided-blues' && typeof advanceGuidedBluesBarStep === 'function') {
            advanceGuidedBluesBarStep(melodyAllowedThisBar, time);
        } else {
            if (source === 'guided-chords' && typeof setSharedSingleChordHarmony === 'function') {
                const tonesActiveNow = document.getElementById('tab-chord-tones')?.classList.contains('active');
                if (tonesActiveNow && typeof applyVoiceLedComboForChord === 'function') {
                    applyVoiceLedComboForChord(bar.root, bar.chordType, bar.scaleType);
                }
                guidedTuneChordIdx = backingBarIndex;
                setSharedSingleChordHarmony(bar.root, bar.chordType, bar.scaleType);
                document.querySelectorAll('[data-guided-tune-chord]').forEach((btn, i) => {
                    btn.classList.toggle('active', i === backingBarIndex);
                });
                if (typeof refreshAllNotationViews === 'function') refreshAllNotationViews();
            }
            if (typeof window !== 'undefined') {
                window._activeBackingBarAudioTime = time;
            }
            const scalesActive = document.getElementById('tab-scales')?.classList.contains('active');
            const tonesActive = document.getElementById('tab-chord-tones')?.classList.contains('active');
            const labActive = document.getElementById('tab-lab')?.classList.contains('active');
            if (scalesActive) {
                document.getElementById('play-chord-scale-btn')?.click();
            } else if (tonesActive) {
                document.getElementById('play-chord-tones-btn')?.click();
            } else if (labActive) {
                if (typeof pendingTargetBeat !== 'undefined' && pendingTargetBeat !== null) {
                    selectedTargetBeat = pendingTargetBeat;
                    pendingTargetBeat = null;
                    const card = document.querySelector('#approach-card-container .card');
                    if (card) {
                        card.querySelectorAll('.beat-btn').forEach(b => {
                            b.style.outline = '';
                            b.classList.toggle('active', parseInt(b.dataset.beat, 10) === selectedTargetBeat);
                        });
                        const legendBeat = card.querySelector('#legend-beat-num');
                        if (legendBeat) legendBeat.textContent = `${selectedTargetBeat}${isOffBeatTarget ? '&' : ''}`;
                        if (card._refreshNotation) card._refreshNotation();
                    }
                }
                const btn = document.querySelector('#approach-card-container .target-button.active-target')
                    || document.querySelector('#approach-card-container .target-button');
                if (btn) btn.click();
            } else if (document.getElementById('tab-blues')?.classList.contains('active')) {
                if (typeof pendingTargetBeat !== 'undefined' && pendingTargetBeat !== null) {
                    selectedTargetBeat = pendingTargetBeat;
                    pendingTargetBeat = null;
                    if (typeof renderBluesResolutionsView === 'function') renderBluesResolutionsView();
                }
                document.getElementById('play-blues-res-btn')?.click();
            }
        }
    }

    // --- 1. DEEP WALKING / BOSSA / WALTZ BASS ---
    if (backingLayers.bass && backingBass) {
        if (backingStyle === 'bossa') {
            let rootMidi = getMidiFromNoteName(`${bar.root}2`);
            if (rootMidi >= 43) rootMidi -= 12;
            const formula = CHORD_FORMULAS[bar.chordType] || CHORD_FORMULAS.maj7;
            if (step === 0) playDeepBackingBass(getNoteWithOctave(rootMidi, []), '4n.', t);
            else if (step === 3) playDeepBackingBass(getNoteWithOctave(rootMidi + formula.intervals[2], []), '8n', t);
            else if (step === 4) playDeepBackingBass(getNoteWithOctave(rootMidi + formula.intervals[2], []), '4n.', t);
            else if (step === 7) playDeepBackingBass(getNoteWithOctave(rootMidi, []), '8n', t);
        } else if (isWaltz) {
            if (step % 2 === 0) {
                const note = getWalkingBassNote(bar, nextBar, step / 2);
                playDeepBackingBass(note, '4n', t);
            }
        } else {
            if (step % 2 === 0) {
                const note = getWalkingBassNote(bar, nextBar, step / 2);
                playDeepBackingBass(note, '4n', t);
            }
        }
    }

    // --- 2. PIANO COMPING (supports Ghost Comp Bars on silent alternating bars after pass 1!) ---
    const chordsAllowedThisBar = backingLayers.chords && !isBarGhostMutedForPass(backingBarIndex, backingProgressionPass);
    if (chordsAllowedThisBar) {
        const voicing = getJazzVoicingNotes(bar);
        const compPlay = (dur, vel) => {
            if (typeof triggerCompChord === 'function') {
                triggerCompChord(voicing, dur, t, vel);
            } else if (backingPiano) {
                backingPiano.triggerAttackRelease(voicing, dur, t);
            }
        };
        if (backingStyle === 'bossa') {
            if (step === 0) compPlay('4n', 0.42);
            else if (step === 3) compPlay('8n', 0.34);
            else if (step === 6) compPlay('4n', 0.38);
        } else if (isWaltz) {
            if (step === 0) compPlay('4n', 0.42);
            else if (step === 3) compPlay('8n', 0.32);
        } else {
            if (step === 0) compPlay('4n', 0.42);
            else if (step === 3) compPlay('8n', 0.34);
        }
    }

    // --- 3. DRUMS / PERCUSSION ---
    if (backingLayers.drums) {
        if (backingStyle === 'bossa') {
            // Light shaker/hi-hat every 8th
            triggerDrumHiHat(t, step % 2 === 0 ? 0.55 : 0.3);
            // Bossa kick: 1 (0), 2& (3), 3 (4), 4& (7)
            if (step === 0 || step === 3 || step === 4 || step === 7) {
                triggerDrumKick(t, 0.55);
            }
            // Bossa rimshot clave: 1 (0), 2& (3), 4 (6)
            if (backingRim && (step === 0 || step === 3 || step === 6)) {
                try { backingRim.triggerAttackRelease('G4', '32n', Math.max(Tone.now() + 0.006, t + 0.006), 0.45); } catch (_) {}
            }
        } else if (isWaltz) {
            // 3/4 Jazz Waltz Ride: 1 (0), 2 (2), 2& (3), 3 (4)
            if (step === 0 || step === 2 || step === 3 || step === 4) {
                triggerDrumRide(t, step === 0 ? 0.8 : 0.55);
            }
            // Hi-hat chick on beat 2
            if (step === 2) {
                triggerDrumHiHat(t, 0.75);
            }
            if (step === 0) {
                triggerDrumKick(t, 0.5);
            }
        } else {
            // Swing Ride Pattern: 1 (0), 2 (2), 2& (3), 3 (4), 4 (6), 4& (7)
            if (step === 0 || step === 2 || step === 3 || step === 4 || step === 6 || step === 7) {
                const vel = (step === 2 || step === 6) ? 0.85 : (step === 0 || step === 4 ? 0.7 : 0.5);
                triggerDrumRide(t, vel);
            }
            // Crisp Hi-Hat pedal "chick" on beats 2 & 4
            if (step === 2 || step === 6) {
                triggerDrumHiHat(t, 0.85);
            }
            // Feathered jazz kick on beats 1 & 3
            if (step === 0 || step === 4) {
                triggerDrumKick(t, 0.35);
            }
        }
    }

    // Advance step / bar (honoring optional A-B Phrase Loop + optional +5 BPM ramp!)
    backingSubStep = (backingSubStep + 1) % stepsPerBar;
    if (backingSubStep === 0) {
        if (source === 'repertoire' && backingLoopA !== null && backingLoopB !== null) {
            const lo = Math.min(backingLoopA, backingLoopB);
            const hi = Math.max(backingLoopA, backingLoopB);
            const nextIdx = backingBarIndex + 1;
            const nextVisual = bars[nextIdx]?.visualBarIdx;
            if (nextIdx >= bars.length || nextVisual === undefined || nextVisual > hi || nextVisual < lo) {
                const startPos = bars.findIndex(b => b.visualBarIdx === lo);
                backingBarIndex = startPos >= 0 ? startPos : 0;
                backingLoopPassCount++;
                backingProgressionPass++;
                if (backingAutoRampBpm && backingLoopPassCount % 2 === 0 && typeof Tone !== 'undefined') {
                    const nextBpm = Math.min(240, Math.round((Tone.Transport.bpm.value || 120) + 5));
                    Tone.Transport.bpm.value = nextBpm;
                    if (typeof syncRepBpmToTransport === 'function') syncRepBpmToTransport(nextBpm);
                }
            } else {
                backingBarIndex = nextIdx;
            }
        } else {
            const nextIdx = (backingBarIndex + 1) % bars.length;
            if (nextIdx === 0) backingProgressionPass++;
            backingBarIndex = nextIdx;
        }
    }
}

function updateBackingButtonsUI() {
    document.querySelectorAll('.backing-play-btn').forEach(btn => {
        btn.textContent = backingRunning ? '⏹️ Detener Base' : '🥁 Base (Acordes+Bajo+Bat.)';
        btn.classList.toggle('btn-stop', backingRunning);
        btn.classList.toggle('btn-primary', !backingRunning);
    });
    document.querySelectorAll('.backing-style-select').forEach(sel => {
        sel.value = backingStyle;
    });
    document.querySelectorAll('[data-backing-layer]').forEach(btn => {
        const layer = btn.dataset.backingLayer;
        const on = Boolean(backingLayers[layer]);
        btn.classList.toggle('active', on);
        if (layer === 'melody') {
            btn.textContent = on ? '🎷 Guía (ON)' : '🔇 Guía (Mute)';
        }
    });
    document.querySelectorAll('[data-backing-alternate]').forEach(btn => {
        btn.classList.toggle('active', backingAlternateBars);
        btn.textContent = backingAlternateBars ? '🔁 1 sí / 1 no (ON)' : '🔁 1 sí / 1 no';
    });
    document.querySelectorAll('[data-backing-ghost]').forEach(btn => {
        btn.classList.toggle('active', backingGhostCompBars);
        btn.textContent = backingGhostCompBars ? '👻 Fantasma (ON)' : '👻 Fantasma';
    });
    document.querySelectorAll('[data-swing-ratio]').forEach(sel => {
        if (sel.tagName === 'SELECT') sel.value = String(backingSwingRatio);
        else sel.classList.toggle('active', Math.abs(parseFloat(sel.dataset.swingRatio) - backingSwingRatio) < 0.01);
    });
    document.querySelectorAll('[data-backing-countin]').forEach(btn => {
        btn.classList.toggle('active', backingCountInEnabled);
        btn.textContent = backingCountInEnabled ? '🥁 Count-In 4 (ON)' : '🥁 Count-In OFF';
    });
    document.querySelectorAll('[data-ab-status]').forEach(el => {
        if (backingLoopA !== null && backingLoopB !== null) {
            el.textContent = `Loop ${Math.min(backingLoopA, backingLoopB) + 1}–${Math.max(backingLoopA, backingLoopB) + 1}`;
        } else if (backingLoopA !== null) {
            el.textContent = `A: #${backingLoopA + 1}`;
        } else {
            el.textContent = 'Sin Loop';
        }
    });
    document.querySelectorAll('[data-practice-rec]').forEach(btn => {
        btn.classList.toggle('btn-stop', practiceIsRecording);
        btn.textContent = practiceIsRecording ? '⏹️ Parar Rec' : '🎙️ Grabar';
    });
    document.querySelectorAll('[data-practice-rec-play]').forEach(btn => {
        btn.classList.toggle('hidden', !practiceRecUrl);
    });
    if (typeof renderFreeModePlaybackBar === 'function') {
        renderFreeModePlaybackBar();
    }
}

function toggleBackingAlternateBars() {
    backingAlternateBars = !backingAlternateBars;
    updateBackingButtonsUI();
}

function toggleBackingGhostCompBars() {
    backingGhostCompBars = !backingGhostCompBars;
    if (backingGhostCompBars && !backingAlternateBars) {
        backingAlternateBars = true;
    }
    updateBackingButtonsUI();
}

function setBackingSwingRatio(ratio) {
    const val = parseFloat(ratio);
    if (!isNaN(val) && val >= 0.5 && val <= 0.68) {
        backingSwingRatio = val;
        updateBackingButtonsUI();
    }
}

function toggleBackingCountIn() {
    backingCountInEnabled = !backingCountInEnabled;
    updateBackingButtonsUI();
}

function setBackingLoopPoint(which, barIdx) {
    if (which === 'A') backingLoopA = barIdx;
    else if (which === 'B') backingLoopB = barIdx;
    else { backingLoopA = null; backingLoopB = null; backingLoopPassCount = 0; }
    updateBackingButtonsUI();
}

function toggleBackingAutoRamp() {
    backingAutoRampBpm = !backingAutoRampBpm;
    updateBackingButtonsUI();
}

async function runCountIn4Beats() {
    const beats = backingStyle === 'waltz' ? 3 : 4;
    const bpm = (typeof Tone !== 'undefined' && Tone.Transport) ? (Tone.Transport.bpm.value || 120) : 120;
    const beatMs = Math.round((60 / bpm) * 1000);
    const statusEl = document.getElementById('audio-status');
    const prevTxt = statusEl ? statusEl.textContent : '';

    for (let b = 1; b <= beats; b++) {
        if (typeof renderVisualBeatCounter === 'function') {
            renderVisualBeatCounter(b, beats, 'Cuenta regresiva');
        }
        if (backingRim) {
            backingRim.triggerAttackRelease(b === 1 ? 'C5' : 'G4', '32n', Tone.now(), b === 1 ? 0.9 : 0.65);
        } else if (backingHiHat) {
            backingHiHat.triggerAttackRelease('16n', Tone.now(), b === 1 ? 0.9 : 0.6);
        }
        if (statusEl) statusEl.textContent = `🥁 Cuenta regresiva: ${b} / ${beats}...`;
        await new Promise(r => setTimeout(r, beatMs));
    }
    if (statusEl && prevTxt) statusEl.textContent = prevTxt;
}

async function togglePracticeRecording() {
    if (practiceIsRecording && practiceRecorder) {
        practiceRecorder.stop();
        practiceIsRecording = false;
        updateBackingButtonsUI();
        if (typeof setMobileScoreFullscreen === 'function') setMobileScoreFullscreen(false);
        if (typeof syncMobilePlayDock === 'function') syncMobilePlayDock();
        return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert('Tu navegador no soporta grabación de micrófono en este contexto.');
        return;
    }
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        practiceRecChunks = [];
        practiceRecorder = new MediaRecorder(stream);
        practiceRecorder.ondataavailable = e => { if (e.data && e.data.size > 0) practiceRecChunks.push(e.data); };
        practiceRecorder.onstop = () => {
            const blob = new Blob(practiceRecChunks, { type: 'audio/webm' });
            if (practiceRecUrl) URL.revokeObjectURL(practiceRecUrl);
            practiceRecUrl = URL.createObjectURL(blob);
            stream.getTracks().forEach(t => t.stop());
            updateBackingButtonsUI();
        };
        practiceRecorder.start();
        practiceIsRecording = true;
        updateBackingButtonsUI();
    } catch (err) {
        console.warn('Micrófono no disponible:', err);
        alert('No se pudo acceder al micrófono. Verifica los permisos del navegador.');
    }
}

function playPracticeRecording() {
    if (!practiceRecUrl) return;
    const audio = new Audio(practiceRecUrl);
    audio.play().catch(() => {});
}

function seekBackingToVisualBar(visualBarIdx) {
    const { source, bars } = getBackingChordList();
    if (source !== 'repertoire' || !bars.length) return;
    const found = bars.findIndex(b => b.visualBarIdx === visualBarIdx);
    backingBarIndex = found >= 0 ? found : 0;
    backingSubStep = 0;
}

async function toggleBackingTrack() {
    if (!isAudioReady) {
        if (typeof initializeAudio === 'function') {
            await initializeAudio();
        }
        if (!isAudioReady) return;
    }

    initBackingSynths();

    if (backingRunning) {
        if (backingLoop) {
            backingLoop.stop();
            backingLoop.dispose();
            backingLoop = null;
        }
        backingRunning = false;
        if (typeof lastApproachEndAudioTime !== 'undefined') lastApproachEndAudioTime = 0;
        if (typeof backingApproachHasEntered !== 'undefined') backingApproachHasEntered = false;
        if (typeof lastBackingApproachSig !== 'undefined') lastBackingApproachSig = '';
        if (typeof pendingTargetBeat !== 'undefined') pendingTargetBeat = null;
        if (typeof renderVisualBeatCounter === 'function') {
            renderVisualBeatCounter(0, typeof getActiveBeatsPerBar === 'function' ? getActiveBeatsPerBar() : 4, '');
        }
        if (typeof updateLeadSheetPlayhead === 'function') {
            const restBar = typeof selectedRepBarIndex === 'number' ? selectedRepBarIndex : 0;
            updateLeadSheetPlayhead(restBar, 0, 8);
        }
        if ((!metronomeSequence || metronomeSequence.state !== 'started') &&
            (!progressionLoop || progressionLoop.state !== 'started')) {
            Tone.Transport.stop();
        }
        updateBackingButtonsUI();
        if (typeof setMobileScoreFullscreen === 'function') setMobileScoreFullscreen(false);
        if (typeof syncMobilePlayDock === 'function') syncMobilePlayDock();
        return;
    }

    // Optional 4-beat Count-In (1-2-3-4) before bar 1!
    if (backingCountInEnabled) {
        await runCountIn4Beats();
    }

    // Start from A-B Loop start or user's selected bar if in Repertoire!
    const { source, bars } = getBackingChordList();
    if (source === 'repertoire' && backingLoopA !== null && backingLoopB !== null) {
        const lo = Math.min(backingLoopA, backingLoopB);
        const found = bars.findIndex(b => b.visualBarIdx === lo);
        backingBarIndex = found >= 0 ? found : 0;
    } else if (source === 'repertoire' && typeof selectedRepBarIndex === 'number' && selectedRepBarIndex > 0) {
        const found = bars.findIndex(b => b.visualBarIdx === selectedRepBarIndex);
        backingBarIndex = found >= 0 ? found : 0;
    } else {
        backingBarIndex = 0;
    }
    // Ensure AudioContext is fully awake before Beat 1 (prevents first-note cutoff/pop on mobile speakers!)
    try {
        await Tone.start();
        if (Tone.context && Tone.context.state !== 'running' && typeof Tone.context.resume === 'function') {
            await Tone.context.resume();
        }
    } catch (_) { /* ignore */ }

    backingSubStep = 0;
    backingLoopPassCount = 0;
    backingProgressionPass = 0;
    backingLoop = new Tone.Loop(time => triggerBackingStep(time), '8n');
    backingLoop.start(0);
    Tone.Transport.start('+0.08');
    backingRunning = true;
    updateBackingButtonsUI();
    if (typeof syncMobilePlayDock === 'function') syncMobilePlayDock();
    if (typeof scrollToActiveScoreOnMobile === 'function') scrollToActiveScoreOnMobile();
}

function setBackingStyle(style) {
    if (['swing', 'bossa', 'waltz'].includes(style)) {
        backingStyle = style;
        backingSubStep = 0;
        updateBackingButtonsUI();
    }
}

function toggleBackingLayer(layer) {
    if (layer in backingLayers) {
        backingLayers[layer] = !backingLayers[layer];
        updateBackingButtonsUI();
    }
}
