// --- AUDIO ENGINE, METRONOME & SYNCED PLAYBACK ---

let synth, chordSynth, bassSynth, bassSubSynth, pianoSampler, metroAccent, metroClick, metroVolumeNode, metronomeSequence, progressionLoop;
let pianoSamplerLoaded = false;
let masterOut = null;
let masterBus = null;
let dryBus = null;
let masterVolumePercent = (() => {
    try {
        const saved = parseInt(localStorage.getItem('jazzLabMasterVol'), 10);
        if (!isNaN(saved) && saved >= 25 && saved <= 200) return saved;
    } catch (_) { /* ignore */ }
    return (typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '')) ? 135 : 100;
})();
let isAudioReady = false;
let isPlaying = false;
let isPlayingAll = false;
let forceStopPlayAll = false;
let lastApproachEndAudioTime = 0;
let backingApproachHasEntered = false;
let lastBackingApproachSig = '';

function computeMasterGainValue(pct = masterVolumePercent) {
    const mobile = isMobileAudioDevice();
    const baseGain = mobile ? 0.78 : 0.68;
    return Math.max(0.15, Math.min(2.2, baseGain * (pct / 100)));
}

function setMasterVolumePercent(pct) {
    const clamped = Math.max(25, Math.min(200, Math.round(Number(pct) || 100)));
    masterVolumePercent = clamped;
    try { localStorage.setItem('jazzLabMasterVol', String(clamped)); } catch (_) { /* ignore */ }
    if (masterOut && masterOut.gain) {
        const targetVal = computeMasterGainValue(clamped);
        try {
            if (typeof masterOut.gain.rampTo === 'function') masterOut.gain.rampTo(targetVal, 0.04);
            else masterOut.gain.value = targetVal;
        } catch (_) {
            masterOut.gain.value = targetVal;
        }
    }
    const slider = document.getElementById('master-volume-slider');
    if (slider && String(slider.value) !== String(clamped)) slider.value = String(clamped);
    const lbl = document.getElementById('master-volume-label');
    if (lbl) lbl.textContent = `${clamped}%`;
    return clamped;
}

function getMasterOutput() {
    if (masterOut) return masterOut;
    const mobile = isMobileAudioDevice();
    const initGain = computeMasterGainValue(masterVolumePercent);
    // Single shared linear gain stage on mobile (zero DynamicsCompressorNode distortion on Android Chrome!)
    if (mobile) {
        masterOut = new Tone.Gain(initGain).toDestination();
        return masterOut;
    }
    const limiter = new Tone.Limiter(-1.5).toDestination();
    masterOut = new Tone.Gain(initGain).connect(limiter);
    return masterOut;
}

function getDryBus() {
    if (dryBus) return dryBus;
    const out = getMasterOutput();
    const mobile = isMobileAudioDevice();
    if (mobile) {
        const hp = new Tone.Filter({ frequency: 105, type: 'highpass', rolloff: -12 }).connect(out);
        dryBus = hp;
        return dryBus;
    }
    const hp = new Tone.Filter({ frequency: 52, type: 'highpass', rolloff: -24 }).connect(out);
    const eq = new Tone.EQ3({ low: 1.5, mid: -2.5, high: -5, lowFrequency: 120, highFrequency: 1600 }).connect(hp);
    dryBus = eq;
    return dryBus;
}

function isMobileAudioDevice() {
    if (typeof navigator === 'undefined' || typeof window === 'undefined') return false;
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') || window.innerWidth < 768;
}

function getMasterBus() {
    if (masterBus) return masterBus;
    const out = getMasterOutput();
    const mobile = isMobileAudioDevice();
    if (mobile) {
        // Pure linear path into shared masterOut — ZERO compressor/limiter distortion on phone speakers!
        masterBus = out;
        return masterBus;
    }
    const comp = new Tone.Compressor({ threshold: -16, ratio: 2.2, attack: 0.015, release: 0.2 }).connect(out);
    const eq = new Tone.EQ3({ low: -1.5, mid: 0, high: 1.5, lowFrequency: 180, highFrequency: 4500 }).connect(comp);
    const reverb = new Tone.Reverb({ decay: 1.3, preDelay: 0.015, wet: 0.12 }).connect(eq);
    masterBus = reverb;
    return masterBus;
}

function getDeepBassNote(rootNote) {
    // Deep contrabass range: E1 (28) – D#2 (39)
    let midi = getMidiFromNoteName(`${rootNote}2`);
    if (midi >= 41) midi -= 12;
    return getNoteWithOctave(midi, []);
}

function initSalamanderPiano(bus) {
    try {
        const mobile = isMobileAudioDevice();
        // On mobile load 6 lightweight anchor samples (~120 KB total) for real acoustic grand piano sound without RAM pressure!
        const urls = mobile
            ? {
                C2: 'C2.mp3',
                C3: 'C3.mp3',
                'F#3': 'Fs3.mp3',
                C4: 'C4.mp3',
                'F#4': 'Fs4.mp3',
                C5: 'C5.mp3',
                C6: 'C6.mp3'
            }
            : {
                A1: 'A1.mp3',
                C2: 'C2.mp3',
                'D#2': 'Ds2.mp3',
                'F#2': 'Fs2.mp3',
                A2: 'A2.mp3',
                C3: 'C3.mp3',
                'D#3': 'Ds3.mp3',
                'F#3': 'Fs3.mp3',
                A3: 'A3.mp3',
                C4: 'C4.mp3',
                'D#4': 'Ds4.mp3',
                'F#4': 'Fs4.mp3',
                A4: 'A4.mp3',
                C5: 'C5.mp3',
                'D#5': 'Ds5.mp3',
                'F#5': 'Fs5.mp3',
                A5: 'A5.mp3',
                C6: 'C6.mp3'
            };
        pianoSampler = new Tone.Sampler({
            urls,
            release: mobile ? 0.65 : 1.2,
            volume: mobile ? -4 : -3,
            baseUrl: 'https://tonejs.github.io/audio/salamander/',
            onload: () => {
                pianoSamplerLoaded = true;
            }
        }).connect(bus);
    } catch (_) {
        pianoSamplerLoaded = false;
    }
}

let iosAudioUnlocked = false;
let iosSilentAudioEl = null;
let initAudioPromise = null;

function isIOSDevice() {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || '';
    return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function getSilentWavDataUri() {
    // Valid 58-byte silent PCM WAV (switches iOS WebKit audio session to 'playback' even with mute switch ON!)
    return 'data:audio/wav;base64,UklGRjIAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhDgAAAAAAAAAAAAAAAAAAAAAA';
}

/**
 * Bulletproof iPhone / iOS Safari & Chrome WebKit audio unlock:
 * 1. Switches iOS audio session to 'playback' (iOS 17+: sounds even with physical mute switch ON).
 * 2. Plays a valid silent HTML5 <audio playsinline> WAV on every user gesture until running (iOS 12-18).
 * 3. Resumes Tone.context & raw AudioContext synchronously and triggers a 1-sample silent buffer at native sampleRate.
 */
function unlockIOSAudioSessionSync() {
    try {
        if (typeof navigator !== 'undefined' && navigator.audioSession && navigator.audioSession.type !== 'playback') {
            navigator.audioSession.type = 'playback';
        }
    } catch (_) { /* ignore */ }

    if (typeof document !== 'undefined') {
        try {
            if (!iosSilentAudioEl) {
                const audioEl = document.createElement('audio');
                audioEl.setAttribute('playsinline', '');
                audioEl.setAttribute('webkit-playsinline', '');
                audioEl.setAttribute('x-webkit-airplay', 'deny');
                audioEl.preload = 'auto';
                audioEl.volume = 0.01;
                audioEl.src = getSilentWavDataUri();
                iosSilentAudioEl = audioEl;
            }
            if (iosSilentAudioEl && iosSilentAudioEl.paused) {
                const p = iosSilentAudioEl.play();
                if (p && typeof p.catch === 'function') p.catch(() => {});
            }
        } catch (_) { /* ignore */ }
    }

    try {
        if (typeof Tone !== 'undefined' && Tone.context) {
            const rawCtx = Tone.context.rawContext || Tone.context._context || Tone.context;
            if (rawCtx && rawCtx.state !== 'running' && typeof rawCtx.resume === 'function') {
                const rp = rawCtx.resume();
                if (rp && typeof rp.catch === 'function') rp.catch(() => {});
            }
            if (Tone.context.state !== 'running') {
                const sp = Tone.start();
                if (sp && typeof sp.catch === 'function') sp.catch(() => {});
            }
            if (rawCtx && !iosAudioUnlocked && typeof rawCtx.createBuffer === 'function' && typeof rawCtx.createBufferSource === 'function') {
                const buf = rawCtx.createBuffer(1, 1, rawCtx.sampleRate || 44100);
                const src = rawCtx.createBufferSource();
                src.buffer = buf;
                src.connect(rawCtx.destination);
                src.start(0);
                iosAudioUnlocked = true;
            }
        }
    } catch (_) { /* ignore */ }
}

function ensureAudioUnlocked() {
    const rawCtx = (typeof Tone !== 'undefined' && Tone.context)
        ? (Tone.context.rawContext || Tone.context._context || Tone.context)
        : null;
    const needsUnlock = !iosAudioUnlocked || !rawCtx || rawCtx.state !== 'running' || (Tone.context && Tone.context.state !== 'running');
    if (needsUnlock) {
        unlockIOSAudioSessionSync();
    }
}

// Global capture-phase gesture unlock for iPhone / iPad / Android (NEVER deadlocks on touchstart!)
if (typeof document !== 'undefined') {
    const onFirstUserGesture = () => {
        ensureAudioUnlocked();
    };
    ['touchstart', 'touchend', 'pointerdown', 'click'].forEach(evt => {
        document.addEventListener(evt, onFirstUserGesture, { capture: true, passive: true });
    });
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
            iosAudioUnlocked = false;
            try {
                if (typeof Tone !== 'undefined' && Tone.context) {
                    const rawCtx = Tone.context.rawContext || Tone.context._context;
                    if (rawCtx && rawCtx.state !== 'running') {
                        rawCtx.resume().catch(() => {});
                    }
                }
            } catch (_) { /* ignore */ }
        }
    });
}

// Alias used by app.js, bebop.js, backingTrack.js, guidedMode.js, repertoire.js, languageTools.js & help.js!
function initializeAudio() {
    return initAudio();
}

/**
 * Plays a melodic note using the real Salamander Acoustic Grand Piano when loaded
 * (desktop), falling back cleanly to the warm low-CPU synth on mobile or offline.
 */
function getSafeAudioTime(time, minOffset = 0.002) {
    const nowReal = (typeof Tone !== 'undefined' && typeof Tone.immediate === 'function')
        ? Tone.immediate()
        : (typeof Tone !== 'undefined' ? Tone.now() : 0);
    return typeof time === 'number' ? Math.max(nowReal + minOffset, time) : undefined;
}

function triggerLeadNote(note, duration, time, velocity = 0.85) {
    ensureAudioUnlocked();
    const selectedSound = document.getElementById('synth-sound')?.value || 'piano';
    const humanVel = Math.max(0.2, Math.min(1, velocity * (0.96 + Math.random() * 0.08)));
    const safeTime = getSafeAudioTime(time, 0.002);
    try {
        if (pianoSamplerLoaded && pianoSampler && selectedSound === 'piano') {
            pianoSampler.triggerAttackRelease(note, duration, safeTime, humanVel);
        } else if (synth) {
            synth.triggerAttackRelease(note, duration, safeTime, humanVel);
        }
    } catch (_) { /* ignore past-time scheduling race */ }
}

function triggerCompChord(notes, duration, time, velocity = 0.30) {
    ensureAudioUnlocked();
    const humanVel = Math.max(0.14, Math.min(0.65, velocity * (0.94 + Math.random() * 0.12)));
    const safeTime = getSafeAudioTime(time, 0.002);
    try {
        if (pianoSamplerLoaded && pianoSampler) {
            pianoSampler.triggerAttackRelease(notes, duration, safeTime, humanVel * 0.78);
        } else if (chordSynth) {
            chordSynth.triggerAttackRelease(notes, duration, safeTime, humanVel);
        }
    } catch (_) { /* ignore past-time scheduling race */ }
}

function buildAudioGraphSync() {
    if (isAudioReady) return;
    isAudioReady = true;

    const mobile = isMobileAudioDevice();

    // Tight, clean lookAhead on both mobile and desktop (and NEVER clamp scheduled times against Tone.now()!)
    try {
        if (Tone.context) {
            Tone.context.lookAhead = mobile ? 0.08 : 0.05;
            Tone.context.updateInterval = mobile ? 0.03 : 0.025;
        }
    } catch (_) { /* ignore */ }

    const bus = getMasterBus();

    // Load studio-sampled Salamander Grand Piano (7 lightweight anchor samples on mobile, full 18 on desktop!)
    initSalamanderPiano(bus);

    // Clean Lead Synth chain (warm & instant on mobile, Chorus on desktop)
    const leadDest = mobile
        ? bus
        : new Tone.Chorus({ frequency: 2.2, delayTime: 2.8, depth: 0.25, wet: 0.22 }).connect(bus).start();
    const leadFilter = new Tone.Filter({ frequency: 2600, type: 'lowpass', Q: 0.8 }).connect(leadDest);
    const synthOpts = {
        volume: mobile ? -3 : -6,
        oscillator: { type: mobile ? 'triangle' : 'fmsine', modulationIndex: 1.6, harmonicity: 3 },
        envelope: { attack: 0.008, decay: 0.55, sustain: 0.22, release: mobile ? 0.45 : 1.05 }
    };
    synth = new Tone.PolySynth(Tone.Synth, synthOpts).connect(leadFilter);
    synth.maxPolyphony = mobile ? 10 : 24;

    // Clean Jazz Comping fallback (high-passed at 240 Hz so piano NEVER muddies the bass!)
    const chordHP = new Tone.Filter(240, 'highpass').connect(bus);
    const chordFilter = new Tone.Filter(1900, 'lowpass').connect(chordHP);
    chordSynth = new Tone.PolySynth(Tone.Synth, {
        volume: mobile ? -12 : -17,
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.012, decay: 0.35, sustain: 0.16, release: mobile ? 0.35 : 0.6 }
    }).connect(chordFilter);
    chordSynth.maxPolyphony = mobile ? 8 : 16;

    // Clean, Click-Free Acoustic Upright Bass routed to DRY bus (pure sine on mobile = zero speaker buzz!)
    const dry = getDryBus();
    const bassFilter = new Tone.Filter({ frequency: 380, type: 'lowpass', Q: 0.7 }).connect(dry);
    bassSynth = new Tone.PolySynth(Tone.Synth, {
        volume: mobile ? -12 : -9.5,
        oscillator: { type: mobile ? 'sine' : 'triangle' },
        envelope: { attack: 0.022, decay: 0.26, sustain: 0.22, release: 0.2 }
    }).connect(bassFilter);
    bassSynth.maxPolyphony = 4;
    bassSubSynth = null;

    metroVolumeNode = new Tone.Volume(mobile ? -8 : -4).connect(getMasterOutput());
    const metroOpts = {
        harmonicity: 4,
        modulationIndex: 1.2,
        envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.04 }
    };
    metroAccent = new Tone.FMSynth({ ...metroOpts, volume: -4 }).connect(metroVolumeNode);
    metroClick = new Tone.FMSynth({ ...metroOpts, volume: -10 }).connect(metroVolumeNode);

    progressionLoop = new Tone.Loop(time => {
        const progressionChords = document.querySelectorAll('.progression-chord');
        if (progressionChords.length > 0) {
            activeProgressionChordIndex = (activeProgressionChordIndex + 1) % progressionChords.length;
            const activeEl = progressionChords[activeProgressionChordIndex];
            const chordRoot = activeEl?.dataset?.root;
            const chordType = activeEl?.dataset?.chordType || 'maj7';

            if (chordRoot && CHORD_FORMULAS[chordType]) {
                const chordTones = CHORD_FORMULAS[chordType].intervals.map(i =>
                    getNoteWithOctave(getMidiFromNoteName(chordRoot + '3') + i, [])
                );
                const deepBass = getDeepBassNote(chordRoot);
                bassSynth.triggerAttackRelease(deepBass, '2n', time);
                if (bassSubSynth) bassSubSynth.triggerAttackRelease(deepBass, '2n', time);
                triggerCompChord(chordTones, '2n', time, 0.4);
            }

            Tone.Draw.schedule(() => {
                progressionChords.forEach((c, i) => c.classList.toggle('active', i === activeProgressionChordIndex));
                renderActiveApproachCard();
                if (typeof refreshAllNotationViews === 'function') refreshAllNotationViews();

                const playPattern = document.getElementById('play-along-pattern-toggle')?.checked;
                if (playPattern && !isPlaying) {
                    if (document.getElementById('tab-scales')?.classList.contains('active')) {
                        document.getElementById('play-chord-scale-btn')?.click();
                    } else if (document.getElementById('tab-chord-tones')?.classList.contains('active')) {
                        document.getElementById('play-chord-tones-btn')?.click();
                    } else if (document.getElementById('tab-lab')?.classList.contains('active')) {
                        const activeTargetBtn = document.querySelector('#approach-card-container .target-button.active-target')
                            || document.querySelector('#approach-card-container .target-button');
                        if (activeTargetBtn) activeTargetBtn.click();
                    } else if (document.getElementById('tab-blues')?.classList.contains('active')) {
                        document.getElementById('play-blues-res-btn')?.click();
                    }
                }
            }, time);
        }
    }, '1m');

    Tone.Transport.bpm.value = parseInt(document.getElementById('tempo-slider')?.value, 10) || 120;
    changeSynth(document.getElementById('synth-sound')?.value || 'piano');

    const audioStatus = document.getElementById('audio-status');
    if (audioStatus) {
        audioStatus.textContent = '✓ Audio activado (Piano de Cola + Contrabajo)';
        audioStatus.classList.add('audio-ready');
    }
}

async function initAudio() {
    // 1) Synchronous iOS unlock BEFORE any await (never deadlocks on touchstart!)
    unlockIOSAudioSessionSync();
    // 2) Build audio graph synchronously so synths exist immediately on every tap
    buildAudioGraphSync();
    // 3) Explicitly resume raw Web AudioContext & Tone.start() with a non-blocking safety timeout
    try {
        const rawCtx = Tone.context && (Tone.context.rawContext || Tone.context._context);
        if (rawCtx && rawCtx.state !== 'running') {
            await Promise.race([rawCtx.resume().catch(() => {}), new Promise(r => setTimeout(r, 250))]);
        }
        if (Tone.context && Tone.context.state !== 'running') {
            await Promise.race([Tone.start().catch(() => {}), new Promise(r => setTimeout(r, 250))]);
        }
    } catch (_) { /* ignore */ }
}

function changeSynth(soundType) {
    if (!isAudioReady || !synth) return;
    const mobile = isMobileAudioDevice();
    const opts = {
        piano: {
            oscillator: { type: 'triangle' },
            envelope: { attack: mobile ? 0.016 : 0.008, decay: mobile ? 0.45 : 0.72, sustain: 0.14, release: mobile ? 0.35 : 1.0 }
        },
        rhodes: {
            oscillator: { type: mobile ? 'sine' : 'fmsine', modulationIndex: 1.6, harmonicity: 3 },
            envelope: { attack: mobile ? 0.018 : 0.01, decay: mobile ? 0.5 : 0.75, sustain: 0.2, release: mobile ? 0.38 : 1.05 }
        },
        vibraphone: {
            oscillator: { type: 'sine' },
            envelope: { attack: mobile ? 0.015 : 0.008, decay: mobile ? 0.65 : 1.15, sustain: 0.08, release: mobile ? 0.45 : 1.3 }
        },
        synth: {
            oscillator: { type: mobile ? 'triangle' : 'fatsawtooth', count: 2, spread: 10 },
            envelope: { attack: 0.028, decay: 0.3, sustain: 0.4, release: 0.38 }
        }
    };
    synth.set(opts[soundType] || opts.piano);
    synth.volume.value = mobile ? -3 : -6;
}

/**
 * Plays a single piano key note when clicked/tapped by the user.
 */
function playPianoKeyNote(noteName, keyEl = null) {
    const trigger = () => {
        triggerLeadNote(noteName, '2n', Tone.now(), 0.85);
        if (keyEl) {
            keyEl.classList.add('key-highlight-target');
            setTimeout(() => keyEl.classList.remove('key-highlight-target'), 320);
        }
    };
    if (!isAudioReady) {
        initAudio().then(trigger);
    } else {
        trigger();
    }
}

/**
 * Computes delay in milliseconds to align the first approach note to the exact
 * beat/pickup slot of the running metronome so the target lands squarely on targetBeat.
 */
function getMetronomeSyncDelayMs(approachCount, targetBeat, offBeat) {
    if (!metronomeSequence || metronomeSequence.state !== 'started') return 0;

    const bpm = Tone.Transport.bpm.value || 120;
    const eighthSec = (60 / bpm) / 2;

    const posParts = String(Tone.Transport.position || '0:0:0').split(':');
    const beats = parseFloat(posParts[1]) || 0;
    const sixteenths = parseFloat(posParts[2]) || 0;
    const currentEighthInBar = beats * 2 + sixteenths / 2; // 0..8

    const targetSlot = (targetBeat - 1) * 2 + (offBeat ? 1 : 0);
    const startSlot = targetSlot - approachCount;
    const firstNoteSlotInBar = ((startSlot % 8) + 8) % 8;

    let waitEighths = firstNoteSlotInBar - currentEighthInBar;
    if (waitEighths <= 0.2) {
        waitEighths += 8;
    }

    return Math.round(waitEighths * eighthSec * 1000);
}

async function playSequence(approachNotes, targetNote, card, chordRoot, options = {}) {
    const isBackingOn = typeof backingRunning !== 'undefined' && backingRunning;
    if (!isAudioReady || (!isBackingOn && isPlaying)) return;
    if (!isBackingOn) isPlaying = true;

    try {
        const pianoContainer = card.querySelector('.piano-container');
        const noteDisplay = card.querySelector('.note-display');
        const notationContainer = card.querySelector('.notation-svg-wrapper');
        if (noteDisplay) noteDisplay.innerHTML = '';

        const targetBeat = options.targetBeat || (typeof selectedTargetBeat !== 'undefined' ? selectedTargetBeat : 1);
        const offBeat = options.offBeat !== undefined ? options.offBeat : (typeof isOffBeatTarget !== 'undefined' ? isOffBeatTarget : false);
        const naming = options.namingMode || (typeof noteNamingMode !== 'undefined' ? noteNamingMode : 'american');
        const syncToMetronome = options.syncToMetronome !== false;
        const muteAudio = options.muteAudio === true || (isBackingOn && typeof backingLayers !== 'undefined' && !backingLayers.melody);

        const allNotes = [...approachNotes, targetNote];
        const isSwing = document.getElementById('rhythm-selector')?.value === 'swing';
        const swingRatio = (typeof backingSwingRatio === 'number') ? backingSwingRatio : 0.60;
        const bpm = Tone.Transport.bpm.value || 120;
        const quarterSec = 60 / bpm;
        const baseEighthSec = quarterSec / 2;

        const targetSlot = (targetBeat - 1) * 2 + (offBeat ? 1 : 0);
        const startSlot = targetSlot - approachNotes.length;
        // Exact entry slot inside the 4/4 bar (0=1, 1=1&, 2=2, 3=2&, 4=3, 5=3&, 6=4, 7=4&)
        // e.g. Target 1 (slot 0) with 1 note -> slot 7 (4&); 2 notes -> slot 6 (4); 3 notes -> slot 5 (3&)!
        const entrySlotInBar = ((startSlot % 8) + 8) % 8;

        const slotOffsetSec = (slotCount) => {
            let sec = 0;
            for (let s = 0; s < slotCount; s++) {
                sec += isSwing
                    ? (s % 2 === 0 ? quarterSec * swingRatio : quarterSec * (1 - swingRatio))
                    : baseEighthSec;
            }
            return sec;
        };

        // In Backing Track loop mode, play directly from the cyclic 1-bar repeat layout (||: ... :||)
        // so EVERY note plays in its exact slot (0..7) and illuminates 100% reliably on every repetition!
        if (isBackingOn) {
            const barT0 = (typeof window !== 'undefined' && typeof window._activeBackingBarAudioTime === 'number' && window._activeBackingBarAudioTime >= Tone.now() - 0.15)
                ? window._activeBackingBarAudioTime
                : Tone.now() + 0.015;
            if (typeof window !== 'undefined') window._activeBackingBarAudioTime = null;

            const layout = buildRhythmicMeasures(approachNotes, targetNote, targetBeat, offBeat);
            const barEvents = (layout.measures[0]?.events || []).filter(e => e.type === 'note' && !e.isTieContinuation);
            const curSig = `${targetBeat}|${offBeat}|${approachNotes.join(',')}|${targetNote}`;
            if (curSig !== lastBackingApproachSig) {
                lastBackingApproachSig = curSig;
                backingApproachHasEntered = false;
            }
            const isFirstAnacrusisBar = layout.hasPickup && !backingApproachHasEntered;
            backingApproachHasEntered = true;

            const eventsToPlay = isFirstAnacrusisBar
                ? barEvents.filter(e => e.startSlot >= layout.pickupStartSlot)
                : barEvents;

            eventsToPlay.forEach(ev => {
                const slot = ev.startSlot;
                const isTarget = Boolean(ev.isTarget);
                const note = ev.note;
                const isOffbeatSlot = slot % 2 !== 0;
                const stepDurSec = isSwing
                    ? (isOffbeatSlot ? quarterSec * (1 - swingRatio) : quarterSec * swingRatio)
                    : baseEighthSec;
                const noteTime = barT0 + slotOffsetSec(slot);
                const drawDurMs = Math.max(130, Math.round((isTarget ? quarterSec * 0.85 : stepDurSec * 0.9) * 1000));

                // ALWAYS schedule directly on the hardware Web Audio clock (NEVER via setTimeout, which Android throttles!)
                if (!muteAudio) {
                    triggerLeadNote(note, isTarget ? '4n' : '8n', noteTime, isTarget ? 0.92 : 0.78);
                }

                Tone.Draw.schedule(() => {
                    const liveCard = (card && card.isConnected)
                        ? card
                        : (document.querySelector('#approach-card-container .card') || card);
                    const livePiano = liveCard?.querySelector('.piano-container') || pianoContainer;
                    const liveNotation = liveCard?.querySelector('.notation-svg-wrapper') || notationContainer;
                    const liveDisplay = liveCard?.querySelector('.note-display') || noteDisplay;

                    if (livePiano) {
                        const key = livePiano.querySelector(`[data-note="${note}"]`) ||
                                    livePiano.querySelector(`[data-note-flat="${note}"]`);
                        if (key) {
                            const cssClass = isTarget ? 'key-highlight-target' : 'key-highlight-approach';
                            key.classList.add(cssClass);
                            setTimeout(() => key.classList.remove(cssClass), drawDurMs);
                        }
                    }
                    if (typeof highlightFretboardNote === 'function' && liveCard) {
                        highlightFretboardNote(liveCard, note, drawDurMs, isTarget);
                    }
                    if (liveNotation) {
                        const noteGroups = liveNotation.querySelectorAll(`[data-note-index="${ev.noteIndex}"]`);
                        noteGroups.forEach(noteGroup => {
                            const hlClass = isTarget ? 'playing-target' : 'playing-approach';
                            noteGroup.classList.add(hlClass, 'playing-note-active');
                            setTimeout(() => noteGroup.classList.remove(hlClass, 'playing-note-active'), drawDurMs);
                        });
                    }
                    if (liveDisplay) {
                        if (ev.noteIndex === 0) liveDisplay.innerHTML = '';
                        const noteSpan = document.createElement('span');
                        noteSpan.textContent = formatNoteName(note, naming, false);
                        noteSpan.className = isTarget ? 'font-bold' : 'note-approach';
                        liveDisplay.appendChild(noteSpan);
                    }
                }, noteTime);
            });
            return;
        }

        // Standalone / Metronome single-shot playback: play sequentially from approach 0 -> target!
        let baseAudioTime = Tone.now() + 0.02;
        if (syncToMetronome) {
            const syncDelayMs = getMetronomeSyncDelayMs(approachNotes.length, targetBeat, offBeat);
            if (syncDelayMs > 0) {
                const isOffbeatEntry = entrySlotInBar % 2 === 1;
                const swingAdjustSec = (isSwing && isOffbeatEntry) ? quarterSec * (swingRatio - 0.5) : 0;
                baseAudioTime = Tone.now() + (syncDelayMs / 1000) + swingAdjustSec;
            }
        }

        const playChordCompAt = (when) => {
            if (!chordRoot || isBackingOn) return;
            const chordType = card.dataset.chordType || 'maj7';
            const chordFormula = CHORD_FORMULAS[chordType];
            if (!chordFormula) return;
            const chordTones = chordFormula.intervals.map(i =>
                getNoteWithOctave(getMidiFromNoteName(chordRoot + '3') + i, [])
            );
            const deepBass = getDeepBassNote(chordRoot);
            if (bassSynth) bassSynth.triggerAttackRelease(deepBass, '2n', when);
            triggerCompChord(chordTones, '2n', when, 0.30);
        };

        const isMetroRunning = metronomeSequence && metronomeSequence.state === 'started';
        if (!isMetroRunning && !isBackingOn) {
            playChordCompAt(baseAudioTime);
        }

        // Schedule EVERY note on the exact Web Audio clock (ZERO setTimeout drift!)
        let cursorSec = 0;
        let lastNoteEndSec = 0;

        for (let i = 0; i < allNotes.length; i++) {
            const note = allNotes[i];
            const isTarget = i === allNotes.length - 1;
            const slotIdx = ((startSlot + i) % 8 + 8) % 8;
            const isOffbeatSlot = slotIdx % 2 !== 0;
            const stepDurSec = isSwing
                ? (isOffbeatSlot ? quarterSec * (1 - swingRatio) : quarterSec * swingRatio)
                : baseEighthSec;

            const noteTime = baseAudioTime + cursorSec;
            if (isMetroRunning && !isBackingOn && isTarget) {
                playChordCompAt(noteTime);
            }
            if (!muteAudio) {
                triggerLeadNote(note, isTarget ? '4n' : '8n', noteTime, isTarget ? 0.92 : 0.78);
            }

            const drawDurMs = Math.max(120, Math.round(stepDurSec * 900));
            Tone.Draw.schedule(() => {
                if (pianoContainer) {
                    const key = pianoContainer.querySelector(`[data-note="${note}"]`) ||
                                pianoContainer.querySelector(`[data-note-flat="${note}"]`);
                    if (key) {
                        const cssClass = isTarget ? 'key-highlight-target' : 'key-highlight-approach';
                        key.classList.add(cssClass);
                        setTimeout(() => key.classList.remove(cssClass), drawDurMs);
                    }
                }
                if (typeof highlightFretboardNote === 'function') {
                    highlightFretboardNote(card, note, drawDurMs, isTarget);
                }
                if (notationContainer) {
                    const noteGroups = notationContainer.querySelectorAll(`[data-note-index="${i}"]`);
                    noteGroups.forEach(noteGroup => {
                        const hlClass = isTarget ? 'playing-target' : 'playing-approach';
                        noteGroup.classList.add(hlClass, 'playing-note-active');
                        setTimeout(() => noteGroup.classList.remove(hlClass, 'playing-note-active'), drawDurMs);
                    });
                }
                if (noteDisplay) {
                    const noteSpan = document.createElement('span');
                    noteSpan.textContent = formatNoteName(note, naming, false);
                    noteSpan.className = isTarget ? 'font-bold' : 'note-approach';
                    noteDisplay.appendChild(noteSpan);
                }
            }, noteTime);

            cursorSec += stepDurSec;
            lastNoteEndSec = cursorSec + (isTarget ? quarterSec * 0.45 : 0);
        }

        lastApproachEndAudioTime = baseAudioTime + lastNoteEndSec;

        const totalWaitMs = Math.max(80, Math.round(((baseAudioTime - Tone.now()) + lastNoteEndSec) * 1000));
        await new Promise(resolve => setTimeout(resolve, totalWaitMs));
    } finally {
        if (!isBackingOn) isPlaying = false;
    }
}

// --- METRONOME ---

function setupMetronome() {
    if (!isAudioReady) return;
    const wasPlaying = metronomeSequence && metronomeSequence.state === 'started';
    if (metronomeSequence) {
        metronomeSequence.stop().dispose();
        metronomeSequence = null;
    }

    const accent = parseInt(document.getElementById('metronome-accent').value, 10);
    if (accent < 0) {
        const btn = document.getElementById('metronome-toggle');
        btn.classList.remove('active-metronome');
        if (progressionLoop.state !== 'started' && wasPlaying) {
            Tone.Transport.stop();
        }
        return;
    }

    const events = accent > 0 ? ['C5', ...Array(accent - 1).fill('C4')] : ['C4'];
    metronomeSequence = new Tone.Sequence((time, note) => {
        if (note === 'C5') {
            metroAccent.triggerAttackRelease('G5', '32n', time);
        } else {
            metroClick.triggerAttackRelease('G4', '32n', time);
        }
    }, events, '4n');

    if (wasPlaying) {
        metronomeSequence.start(0);
    }
}

function toggleMetronome() {
    if (!isAudioReady) return;
    const btn = document.getElementById('metronome-toggle');
    const accentDropdown = document.getElementById('metronome-accent');

    if (metronomeSequence && metronomeSequence.state === 'started') {
        metronomeSequence.stop();
        btn.classList.remove('active-metronome');
        if (progressionLoop.state !== 'started') {
            Tone.Transport.stop();
        }
    } else {
        if (parseInt(accentDropdown.value, 10) < 0) {
            accentDropdown.value = '4';
        }
        if (!metronomeSequence) {
            setupMetronome();
        }
        if (metronomeSequence) {
            Tone.Transport.start();
            metronomeSequence.start(0);
            btn.classList.add('active-metronome');
        }
    }
}

function toggleProgressionPlayback() {
    if (!isAudioReady) return;
    const btn = document.getElementById('progression-play-btn');
    if (progressionLoop.state === 'started') {
        progressionLoop.stop();
        btn.textContent = '🔁 Play-Along';
        btn.classList.remove('btn-stop');
        btn.classList.add('btn-primary');
        if (!metronomeSequence || metronomeSequence.state !== 'started') {
            Tone.Transport.stop();
        }
    } else {
        const is34 = typeof currentTimeSignature !== 'undefined' && currentTimeSignature === '3/4';
        progressionLoop.interval = is34 ? '0:3:0' : '1m';
        Tone.Transport.start();
        progressionLoop.start(0);
        btn.textContent = '⏹️ Detener Play-Along';
        btn.classList.remove('btn-primary');
        btn.classList.add('btn-stop');
    }
}
