// --- MAIN APPLICATION STATE & MOBILE-FIRST UI RENDERING ---

let currentTonality = '#';
let favorites = [];
let activeProgressionChordIndex = 0;

// Notation, Naming, Transposition & Practice State
let showNotation = true;
let selectedTargetBeat = 1;       // 1, 2, 3, or 4
let pendingTargetBeat = null;     // Queued beat change applied cleanly at next bar boundary (zero desync!)
let isOffBeatTarget = false;      // false = on-beat (1,2,3,4), true = off-beat (1&,2&,3&,4&)
let autoRotate3Over4 = false;     // Exercise #5: 1 -> 4 -> 3 -> 2 -> 1
let includeTensions = false;      // Add T9, T11/#11, T13/b13
let activeTargetIndex = 0;
let noteNamingMode = 'american';  // 'american' (C, D, E) | 'latin' (Do, Re, Mi)
let currentInstrument = 'C';      // 'C' | 'Bb' | 'Eb' | 'bass'
let currentSaxRegister = 'standard'; // 'standard' | 'fsharp' | 'altissimo'
let currentTimeSignature = '4/4'; // '4/4' | '3/4'

// --- INTRO SPLASH SCREEN, THEME & PWA ---

function initIntroScreen() {
    const intro = document.getElementById('intro-screen');
    if (!intro) {
        if (typeof openWelcomeModeModal === 'function') openWelcomeModeModal();
        return;
    }

    // ~5 seconds total, no skip text; then automatically open Guided / Free mode modal
    setTimeout(() => {
        intro.classList.add('intro-fade-out');
        setTimeout(() => {
            intro.remove();
            if (typeof openWelcomeModeModal === 'function') {
                openWelcomeModeModal();
            }
        }, 750);
    }, 4600);
}

function registerServiceWorker() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
        navigator.serviceWorker.register('./sw.js').catch(() => {
            // Silent ignore if SW is blocked or unavailable
        });
    }
}

function applyTheme(theme) {
    const normalized = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = normalized;
    localStorage.setItem('jazzLabTheme', normalized);

    const toggleBtn = document.getElementById('theme-toggle-btn');
    if (toggleBtn) {
        toggleBtn.textContent = normalized === 'dark' ? '☀️ Claro' : '🌙 Oscuro';
    }

    refreshAllNotationViews();
}

function initTheme() {
    const savedTheme = localStorage.getItem('jazzLabTheme');
    applyTheme(savedTheme === 'dark' ? 'dark' : 'light');

    const toggleBtn = document.getElementById('theme-toggle-btn');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
            applyTheme(nextTheme);
        });
    }
}

function refreshAllNotationViews() {
    const activeCard = document.querySelector('#approach-card-container .card');
    if (activeCard && activeCard._refreshNotation) {
        activeCard._refreshNotation();
    }
    if (typeof renderEarTrainerNotation === 'function' && earTrainerState && earTrainerState.sequence) {
        renderEarTrainerNotation(earTrainerState.answered || !earTrainerHideScoreUntilAnswer);
    }
    if (typeof renderChordScalesView === 'function' && document.getElementById('tab-scales')?.classList.contains('active')) {
        renderChordScalesView();
    }
    if (typeof renderChordTonesView === 'function' && document.getElementById('tab-chord-tones')?.classList.contains('active')) {
        renderChordTonesView();
    }
    if (typeof renderBluesResolutionsView === 'function' && document.getElementById('tab-blues')?.classList.contains('active')) {
        renderBluesResolutionsView();
    }
    if (typeof renderRepertoireView === 'function' && document.getElementById('tab-repertoire')?.classList.contains('active')) {
        renderRepertoireView();
    }
    if (typeof renderBebopView === 'function' && document.getElementById('tab-bebop')?.classList.contains('active')) {
        renderBebopView();
    }
}

function advance3Over4Beat(card) {
    // 3/4 over 4/4 cycle: 1 -> 4 -> 3 -> 2 -> 1 (Bergonzi Exercise #5)
    const nextMap = { 1: 4, 4: 3, 3: 2, 2: 1 };
    selectedTargetBeat = nextMap[selectedTargetBeat] || 1;
    if (card) {
        card.querySelectorAll('.beat-btn').forEach(b =>
            b.classList.toggle('active', parseInt(b.dataset.beat, 10) === selectedTargetBeat)
        );
        const legendBeat = card.querySelector('#legend-beat-num');
        if (legendBeat) {
            legendBeat.textContent = `${selectedTargetBeat}${isOffBeatTarget ? '&' : ''}`;
        }
        if (card._refreshNotation) card._refreshNotation();
    }
}

// --- CONTROLS & INITIALIZATION ---

function setupControls() {
    document.body.addEventListener('click', initAudio, { once: true });
    document.getElementById('tab-lab').addEventListener('click', () => switchTab('lab'));
    document.getElementById('tab-blues')?.addEventListener('click', () => switchTab('blues'));
    document.getElementById('tab-scales').addEventListener('click', () => switchTab('scales'));
    document.getElementById('tab-chord-tones').addEventListener('click', () => switchTab('chord-tones'));
    document.getElementById('tab-bebop')?.addEventListener('click', () => switchTab('bebop'));
    document.getElementById('tab-repertoire').addEventListener('click', () => switchTab('repertoire'));
    document.getElementById('tab-ear-trainer').addEventListener('click', () => switchTab('ear-trainer'));
    document.getElementById('practice-mode').addEventListener('change', () => {
        activeProgressionChordIndex = 0;
        renderUI();
    });
    document.getElementById('progression-type').addEventListener('change', () => {
        activeProgressionChordIndex = 0;
        renderUI();
    });
    document.getElementById('tonality-selector').addEventListener('change', e => {
        currentTonality = e.target.value;
        updateRootNoteSelector();
    });
    document.getElementById('root-note').addEventListener('change', renderUI);
    document.getElementById('chord-type').addEventListener('change', () => updateScaleSelector(false));
    document.getElementById('scale-type').addEventListener('change', renderUI);
    document.getElementById('approach-group').addEventListener('change', renderUI);

    document.getElementById('note-naming-selector').addEventListener('change', e => {
        noteNamingMode = e.target.value;
        localStorage.setItem('jazzLabNaming', noteNamingMode);
        updateRootNoteSelector(true);
        renderUI();
        refreshAllNotationViews();
    });

    document.getElementById('instrument-selector').addEventListener('change', e => {
        currentInstrument = e.target.value;
        localStorage.setItem('jazzLabInstrument', currentInstrument);
        updateSaxRegisterVisibility();
        renderActiveApproachCard();
        refreshAllNotationViews();
    });

    const saxRegEl = document.getElementById('sax-register-selector');
    if (saxRegEl) {
        saxRegEl.addEventListener('change', e => {
            currentSaxRegister = e.target.value;
            localStorage.setItem('jazzLabSaxRegister', currentSaxRegister);
            renderActiveApproachCard();
            refreshAllNotationViews();
        });
    }

    const printBtn = document.getElementById('print-pdf-btn');
    if (printBtn) {
        printBtn.addEventListener('click', async () => {
            const origText = printBtn.textContent;
            printBtn.disabled = true;
            printBtn.textContent = '⏳ Generando PDF...';

            const prevTheme = document.documentElement.dataset.theme;
            const switchedToLight = prevTheme === 'dark';
            if (switchedToLight) {
                applyTheme('light');
                await new Promise(r => setTimeout(r, 180));
            }

            try {
                await exportActiveScoreToPDF();
            } catch (err) {
                console.warn('Error generando PDF directo, usando impresión del navegador:', err);
                window.print();
            } finally {
                if (switchedToLight) {
                    applyTheme('dark');
                }
                printBtn.disabled = false;
                printBtn.textContent = origText;
            }
        });
    }

    document.getElementById('synth-sound').addEventListener('change', e => {
        changeSynth(e.target.value);
    });
    document.getElementById('tempo-slider').addEventListener('input', e => {
        if (isAudioReady) Tone.Transport.bpm.value = e.target.value;
        document.getElementById('tempo-display').textContent = e.target.value;
    });
    document.getElementById('rhythm-selector').addEventListener('change', e => {
        if (isAudioReady) Tone.Transport.swing = e.target.value === 'swing' ? 0.6 : 0;
    });
    document.getElementById('metronome-toggle').addEventListener('click', toggleMetronome);
    document.getElementById('metronome-accent').addEventListener('change', setupMetronome);
    document.getElementById('metronome-volume').addEventListener('input', e => {
        if (isAudioReady) {
            const volumeValue = e.target.value;
            metroVolumeNode.volume.value = volumeValue;
            document.getElementById('metro-vol-display').textContent =
                volumeValue > 0 ? `+${volumeValue}` : volumeValue;
        }
    });
    document.getElementById('progression-play-btn').addEventListener('click', toggleProgressionPlayback);

    // Shared Backing Track (Acordes + Bajo + Percusión) controls
    const sharedBackingBtn = document.getElementById('shared-backing-play-btn');
    if (sharedBackingBtn) {
        sharedBackingBtn.addEventListener('click', () => {
            if (typeof toggleBackingTrack === 'function') toggleBackingTrack();
        });
    }
    const sharedBackingStyle = document.getElementById('shared-backing-style');
    if (sharedBackingStyle) {
        sharedBackingStyle.addEventListener('change', e => {
            if (typeof setBackingStyle === 'function') setBackingStyle(e.target.value);
        });
    }
    document.querySelectorAll('#control-panel-tour [data-backing-layer]').forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof toggleBackingLayer === 'function') toggleBackingLayer(btn.dataset.backingLayer);
        });
    });

    // Ear Trainer controls
    document.getElementById('ear-trainer-listen-btn').addEventListener('click', startEarTrainerGame);
    document.getElementById('ear-trainer-replay-btn').addEventListener('click', replayEarTrainerAudio);
    const hideToggle = document.getElementById('ear-trainer-hide-toggle');
    if (hideToggle) {
        hideToggle.addEventListener('change', e => {
            earTrainerHideScoreUntilAnswer = e.target.checked;
            if (earTrainerState && earTrainerState.sequence) {
                renderEarTrainerNotation(earTrainerState.answered || !earTrainerHideScoreUntilAnswer);
            }
        });
    }

    // Mobile accordion for configuration panel
    const accBtn = document.getElementById('config-accordion-btn');
    const accBody = document.getElementById('config-panel-body');
    const accIcon = document.getElementById('config-accordion-icon');
    if (accBtn && accBody) {
        accBtn.addEventListener('click', () => {
            if (window.innerWidth >= 640) return; // Always open on tablet/desktop
            const isHidden = accBody.classList.toggle('hidden');
            accBtn.setAttribute('aria-expanded', String(!isHidden));
            if (accIcon) accIcon.textContent = isHidden ? 'Mostrar ▼' : 'Ocultar ▲';
        });
    }

    setupHelpFeatures();
}

function populateStaticDropdowns() {
    document.getElementById('practice-mode').innerHTML = `
        <option value="single-chord">Acorde Individual</option>
        <option value="progression">Progresión</option>
    `;
    document.getElementById('progression-type').innerHTML = `
        <option value="major">Mayor (ii-V-I)</option>
        <option value="minor">Menor (iiø-V-i)</option>
        <option value="blues">Blues Mayor (12 compases)</option>
        <option value="minor-blues">Blues Menor (12 compases)</option>
        <option value="tone-down">Tone Down (16 compases)</option>
        <option value="fangs-44">Fangs from Afar (36 comp. · 4/4)</option>
        <option value="fangs-34">Fangs from Afar (36 comp. · 3/4)</option>
        <option value="tell-her">Tell Her to Hold Tight (32 comp.)</option>
    `;
    document.getElementById('tonality-selector').innerHTML = `
        <option value="#">Sostenidos (#)</option>
        <option value="b">Bemoles (b)</option>
    `;
    document.getElementById('synth-sound').innerHTML = `
        <option value="piano">Piano de Cola (Salamander)</option>
        <option value="rhodes">Rhodes Eléctrico</option>
        <option value="vibraphone">Vibráfono</option>
        <option value="synth">Synth Jazz</option>
    `;

    const instEl = document.getElementById('instrument-selector');
    instEl.innerHTML = '';
    Object.entries(INSTRUMENT_TRANSPOSITIONS).forEach(([key, inst]) => {
        instEl.innerHTML += `<option value="${key}">${inst.name}</option>`;
    });
    instEl.value = currentInstrument;

    document.getElementById('note-naming-selector').value = noteNamingMode;

    const chordTypeEl = document.getElementById('chord-type');
    chordTypeEl.innerHTML = '';
    Object.keys(CHORD_FORMULAS).forEach(key => {
        chordTypeEl.innerHTML += `<option value="${key}">${CHORD_FORMULAS[key].name}</option>`;
    });

    const groupEl = document.getElementById('approach-group');
    groupEl.innerHTML = '';
    Object.keys(APPROACH_DEFINITIONS).forEach(groupName => {
        const label = groupName === 'Favoritos' ? `Favoritos (${favorites.length})` : groupName;
        groupEl.innerHTML += `<option value="${groupName}">${label}</option>`;
    });

    const saxRegEl = document.getElementById('sax-register-selector');
    if (saxRegEl) saxRegEl.value = currentSaxRegister;
    updateSaxRegisterVisibility();

    chordTypeEl.value = 'maj7';
    groupEl.value = '2 Notas';
}

function updateSaxRegisterVisibility() {
    const wrap = document.getElementById('sax-register-tour');
    if (wrap) {
        const isSax = currentInstrument === 'Bb' || currentInstrument === 'Eb';
        wrap.classList.toggle('hidden', !isSax);
    }
}

function updateFavoritesDropdownLabel() {
    const favOption = document.querySelector('#approach-group option[value="Favoritos"]');
    if (favOption) {
        favOption.textContent = `Favoritos (${favorites.length})`;
    }
}

let freeModeWithBacking = true;
let visualBeatCounterEnabled = true;
try {
    if (localStorage.getItem('jazzLabBeatCounter') === 'false') visualBeatCounterEnabled = false;
} catch (_) { /* ignore */ }

function getActiveBeatsPerBar() {
    if (typeof backingStyle !== 'undefined' && backingStyle === 'waltz') return 3;
    if (typeof currentTimeSignature !== 'undefined' && currentTimeSignature === '3/4') return 3;
    const isRep = document.getElementById('tab-repertoire')?.classList.contains('active');
    if (isRep && typeof getSelectedTune === 'function') {
        const t = getSelectedTune();
        if (t && t.timeSig) {
            const num = parseInt(String(t.timeSig).split('/')[0], 10);
            if (num >= 2 && num <= 7) return num;
        }
    }
    return 4;
}

function renderVisualBeatCounter(activeBeat = 0, totalBeats = null, metaLabel = '') {
    const bar = document.getElementById('visual-beat-counter-bar');
    const toggleBtn = document.getElementById('beat-counter-toggle-btn');
    if (toggleBtn) {
        toggleBtn.classList.toggle('active-toggle', visualBeatCounterEnabled);
        toggleBtn.textContent = visualBeatCounterEnabled ? '⏱️ Conteo ON' : '⏱️ Conteo OFF';
    }
    if (!bar) return;
    if (!visualBeatCounterEnabled) {
        bar.classList.add('hidden');
        return;
    }

    const beats = Math.max(2, Math.min(7, totalBeats || getActiveBeatsPerBar()));
    bar.classList.remove('hidden');

    // Only rebuild pills when total beats changes (zero DOM thrashing during playback!)
    if (parseInt(bar.dataset.totalBeats || '0', 10) !== beats) {
        bar.dataset.totalBeats = String(beats);
        bar.innerHTML = `
            <span class="text-[11px] font-extrabold uppercase tracking-wider theme-muted">Tiempos (${beats}/4):</span>
            <div class="visual-beat-dots">
                ${Array.from({ length: beats }, (_, i) => `
                    <span class="beat-dot ${i === 0 ? 'beat-dot-one' : ''}" data-beat-num="${i + 1}">${i + 1}</span>
                `).join('')}
            </div>
            <span class="visual-beat-meta" id="visual-beat-meta-txt"></span>
        `;
    }

    bar.querySelectorAll('.beat-dot').forEach(dot => {
        const n = parseInt(dot.dataset.beatNum, 10);
        dot.classList.toggle('active', n === activeBeat);
    });
    const metaEl = bar.querySelector('#visual-beat-meta-txt');
    if (metaEl) {
        metaEl.textContent = metaLabel || (activeBeat > 0 ? `Tiempo ${activeBeat}` : 'Listo');
    }
}

function toggleVisualBeatCounter() {
    visualBeatCounterEnabled = !visualBeatCounterEnabled;
    try { localStorage.setItem('jazzLabBeatCounter', String(visualBeatCounterEnabled)); } catch (_) {}
    renderVisualBeatCounter(0, getActiveBeatsPerBar(), '');
}

function syncCopyrightYear() {
    const yearEl = document.getElementById('copyright-year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
}

async function triggerUnifiedFreePlay() {
    if (!isAudioReady && typeof initializeAudio === 'function') {
        await initializeAudio();
    }
    if (typeof backingRunning !== 'undefined' && backingRunning && typeof toggleBackingTrack === 'function') {
        await toggleBackingTrack();
        renderFreeModePlaybackBar();
        return;
    }
    if (freeModeWithBacking && typeof toggleBackingTrack === 'function' && !backingRunning) {
        await toggleBackingTrack();
    }
    if (typeof backingRunning === 'undefined' || !backingRunning) {
        if (document.getElementById('tab-scales')?.classList.contains('active')) {
            document.getElementById('play-chord-scale-btn')?.click();
        } else if (document.getElementById('tab-chord-tones')?.classList.contains('active')) {
            document.getElementById('play-chord-tones-btn')?.click();
        } else if (document.getElementById('tab-lab')?.classList.contains('active')) {
            const btn = document.querySelector('#approach-card-container .target-button.active-target')
                || document.querySelector('#approach-card-container .target-button');
            if (btn) btn.click();
        } else if (document.getElementById('tab-blues')?.classList.contains('active')) {
            document.getElementById('play-blues-res-btn')?.click();
        }
    }
    renderFreeModePlaybackBar();
    if (typeof syncMobilePlayDock === 'function') syncMobilePlayDock();
    if (typeof scrollToActiveScoreOnMobile === 'function') scrollToActiveScoreOnMobile();
}

function renderFreeModePlaybackBar() {
    const bar = document.getElementById('free-playback-bar');
    if (!bar) return;
    const isGuided = typeof guidedActive !== 'undefined' && guidedActive;
    const activeTabId = document.querySelector('nav .tab.active')?.id || 'tab-scales';
    const showOnTab = ['tab-scales', 'tab-chord-tones', 'tab-lab', 'tab-blues'].includes(activeTabId);

    if (isGuided || !showOnTab) {
        bar.classList.add('hidden');
        return;
    }

    const isBackingOn = typeof backingRunning !== 'undefined' && backingRunning;
    const bpm = (typeof Tone !== 'undefined' && Tone.Transport && isAudioReady)
        ? Math.round(Tone.Transport.bpm.value || 120)
        : (parseInt(document.getElementById('tempo-slider')?.value, 10) || 120);
    const curStyle = typeof backingStyle !== 'undefined' ? backingStyle : 'swing';
    const layers = typeof backingLayers !== 'undefined' ? backingLayers : { chords: true, bass: true, drums: true, melody: true };
    const altOn = typeof backingAlternateBars !== 'undefined' && backingAlternateBars;

    bar.classList.remove('hidden');
    bar.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5">
                <button type="button" id="free-unified-play-btn" class="btn ${isBackingOn ? 'btn-stop' : 'btn-primary'} btn-compact">
                    ${isBackingOn ? '⏹️ Detener' : '▶️ Play Práctica'}
                </button>
                <button type="button" id="free-backing-toggle-btn" class="pill-toggle-btn ${freeModeWithBacking ? 'active' : ''}">
                    🥁 Base ${freeModeWithBacking ? 'ON' : 'OFF'}
                </button>
                <button type="button" id="free-melody-mute-btn" class="pill-toggle-btn ${layers.melody ? 'active' : ''}">
                    ${layers.melody ? '🎷 Guía (ON)' : '🔇 Guía'}
                </button>
                <button type="button" id="free-alt-bars-btn" class="pill-toggle-btn ${altOn ? 'active' : ''}">
                    ${altOn ? '🔁 1 sí / 1 no (ON)' : '🔁 1 sí / 1 no'}
                </button>
                <div class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg border theme-border text-xs">
                    <button type="button" id="free-bpm-minus" class="font-bold px-1 theme-heading">-5</button>
                    <span class="font-mono font-bold theme-heading">${bpm} BPM</span>
                    <button type="button" id="free-bpm-plus" class="font-bold px-1 theme-heading">+5</button>
                </div>
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
                <select id="free-backing-style-sel" class="p-1 text-xs theme-select" aria-label="Estilo de base">
                    <option value="swing" ${curStyle === 'swing' ? 'selected' : ''}>Swing</option>
                    <option value="bossa" ${curStyle === 'bossa' ? 'selected' : ''}>Bossa</option>
                    <option value="waltz" ${curStyle === 'waltz' ? 'selected' : ''}>Vals 3/4</option>
                </select>
                <button type="button" class="pill-toggle-btn ${layers.chords ? 'active' : ''}" data-free-layer="chords">🎹 Acordes</button>
                <button type="button" class="pill-toggle-btn ${layers.bass ? 'active' : ''}" data-free-layer="bass">🎸 Bajo</button>
                <button type="button" class="pill-toggle-btn ${layers.drums ? 'active' : ''}" data-free-layer="drums">🥁 Bat.</button>
            </div>
        </div>
    `;

    bar.querySelector('#free-unified-play-btn')?.addEventListener('click', triggerUnifiedFreePlay);
    bar.querySelector('#free-backing-toggle-btn')?.addEventListener('click', () => {
        freeModeWithBacking = !freeModeWithBacking;
        if (!freeModeWithBacking && typeof backingRunning !== 'undefined' && backingRunning && typeof toggleBackingTrack === 'function') {
            toggleBackingTrack();
        }
        renderFreeModePlaybackBar();
    });
    bar.querySelector('#free-melody-mute-btn')?.addEventListener('click', () => {
        if (typeof toggleBackingLayer === 'function') toggleBackingLayer('melody');
        renderFreeModePlaybackBar();
    });
    bar.querySelector('#free-alt-bars-btn')?.addEventListener('click', () => {
        if (typeof toggleBackingAlternateBars === 'function') toggleBackingAlternateBars();
        renderFreeModePlaybackBar();
    });
    bar.querySelector('#free-bpm-minus')?.addEventListener('click', () => {
        const nextBpm = Math.max(40, bpm - 5);
        if (typeof syncRepBpmToTransport === 'function') syncRepBpmToTransport(nextBpm);
        renderFreeModePlaybackBar();
    });
    bar.querySelector('#free-bpm-plus')?.addEventListener('click', () => {
        const nextBpm = Math.min(240, bpm + 5);
        if (typeof syncRepBpmToTransport === 'function') syncRepBpmToTransport(nextBpm);
        renderFreeModePlaybackBar();
    });
    bar.querySelector('#free-backing-style-sel')?.addEventListener('change', e => {
        if (typeof setBackingStyle === 'function') setBackingStyle(e.target.value);
        renderFreeModePlaybackBar();
    });
    bar.querySelectorAll('[data-free-layer]').forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof toggleBackingLayer === 'function') toggleBackingLayer(btn.dataset.freeLayer);
            renderFreeModePlaybackBar();
        });
    });
}

function switchTab(tab) {
    const views = {
        'scales': 'chord-scales-view',
        'chord-tones': 'chord-tones-view',
        'lab': 'practice-lab-view',
        'blues': 'blues-resolutions-view',
        'bebop': 'bebop-view',
        'repertoire': 'repertoire-view',
        'ear-trainer': 'ear-trainer-view'
    };
    const tabs = {
        'scales': 'tab-scales',
        'chord-tones': 'tab-chord-tones',
        'lab': 'tab-lab',
        'blues': 'tab-blues',
        'bebop': 'tab-bebop',
        'repertoire': 'tab-repertoire',
        'ear-trainer': 'tab-ear-trainer'
    };

    Object.entries(views).forEach(([k, id]) => {
        const el = document.getElementById(id);
        if (el) {
            el.classList.toggle('hidden', k !== tab);
            el.style.display = k === tab ? 'block' : 'none';
        }
    });
    Object.entries(tabs).forEach(([k, id]) => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('active', k === tab);
    });

    // Show shared harmony/metronome panel on Escalas, Tonos y Combinaciones, Aproximaciones, Bebop, and Repertorio
    document.body.classList.toggle('tab-bebop-active', tab === 'bebop');
    document.body.classList.toggle('tab-repertoire-active', tab === 'repertoire');
    const sharedConfig = document.getElementById('control-panel-tour');
    if (sharedConfig) {
        sharedConfig.style.display = tab === 'ear-trainer' ? 'none' : 'block';
        const cfgTitle = sharedConfig.querySelector('#config-accordion-btn > span:first-child');
        if (cfgTitle) {
            cfgTitle.textContent = (tab === 'bebop' || tab === 'repertoire')
                ? '⚙️ Instrumento, Nomenclatura y Sonido'
                : '⚙️ Armonía, Instrumento, Nomenclatura y Metrónomo';
        }
    }
    const progContainer = document.getElementById('progression-view-container');
    if (progContainer) {
        const isProgMode = document.getElementById('practice-mode')?.value === 'progression';
        progContainer.classList.toggle('hidden', tab === 'ear-trainer' || tab === 'repertoire' || tab === 'bebop' || !isProgMode);
    }

    if (tab === 'scales' && typeof renderChordScalesView === 'function') {
        renderChordScalesView();
    } else if (tab === 'chord-tones' && typeof renderChordTonesView === 'function') {
        renderChordTonesView();
    } else if (tab === 'lab') {
        renderActiveApproachCard();
    } else if (tab === 'blues' && typeof renderBluesResolutionsView === 'function') {
        renderBluesResolutionsView();
    } else if (tab === 'bebop' && typeof renderBebopView === 'function') {
        renderBebopView();
    } else if (tab === 'repertoire' && typeof renderRepertoireView === 'function') {
        renderRepertoireView();
    }
    renderFreeModePlaybackBar();
    renderVisualBeatCounter(0, getActiveBeatsPerBar(), '');
}

function updateRootNoteSelector(preserveCurrentValue = false) {
    const rootSelect = document.getElementById('root-note');
    const prevValue = rootSelect.value;
    rootSelect.innerHTML = '';
    ROOT_NOTES[currentTonality].forEach(note => {
        const display = formatNoteName(note, noteNamingMode, false);
        rootSelect.innerHTML += `<option value="${note}">${display}</option>`;
    });
    if (preserveCurrentValue && ROOT_NOTES[currentTonality].includes(prevValue)) {
        rootSelect.value = prevValue;
    }
    if (!preserveCurrentValue) {
        updateScaleSelector(true);
    }
}

function updateScaleSelector(isChainedCall = false) {
    const chordKey = document.getElementById('chord-type').value;
    const recommended = CHORD_TO_SCALE_MAP[chordKey] || [];
    const scaleSelect = document.getElementById('scale-type');
    const prevVal = scaleSelect.value;

    let html = '';
    if (recommended.length > 0) {
        html += `<optgroup label="★ Recomendadas para ${CHORD_FORMULAS[chordKey]?.name || chordKey}">`;
        recommended.forEach(scaleKey => {
            const sc = SCALE_FORMULAS[scaleKey];
            if (sc) html += `<option value="${scaleKey}">${sc.id} ${sc.name}</option>`;
        });
        html += `</optgroup>`;
    }

    // All 4 harmonic scale systems (28 scales total)
    SCALE_SYSTEMS.forEach(sys => {
        const modes = Object.entries(SCALE_FORMULAS).filter(([, s]) => s.system === sys.id);
        html += `<optgroup label="${sys.name}">`;
        modes.forEach(([key, sc]) => {
            html += `<option value="${key}">${sc.id} ${sc.name} (${sc.degrees.join(' ')})</option>`;
        });
        html += `</optgroup>`;
    });

    scaleSelect.innerHTML = html;

    if (recommended.includes(prevVal)) {
        scaleSelect.value = prevVal;
    } else if (chordKey === '7') {
        scaleSelect.value = 'mixolydian';
    } else if (recommended.length > 0) {
        scaleSelect.value = recommended[0];
    }
    renderUI();
}

function renderUI() {
    const mode = document.getElementById('practice-mode').value;
    const chordControls = document.getElementById('chord-tour');
    const scaleControls = document.getElementById('scale-tour');
    const progPlayBtn = document.getElementById('progression-play-btn');
    const playAlongWrap = document.getElementById('play-along-pattern-wrap');
    const progTypeControl = document.getElementById('progression-type-tour');

    if (mode === 'progression') {
        chordControls.classList.add('hidden');
        scaleControls.classList.add('hidden');
        progPlayBtn.classList.remove('hidden');
        if (playAlongWrap) playAlongWrap.classList.remove('hidden');
        progTypeControl.classList.remove('hidden');
        const pType = document.getElementById('progression-type').value;
        currentTimeSignature = pType === 'fangs-34' ? '3/4' : '4/4';
        if (pType === 'fangs-34') {
            const accentEl = document.getElementById('metronome-accent');
            if (accentEl && accentEl.value === '4') {
                accentEl.value = '3';
                if (typeof setupMetronome === 'function') setupMetronome();
            }
        }
    } else {
        chordControls.classList.remove('hidden');
        scaleControls.classList.remove('hidden');
        progPlayBtn.classList.add('hidden');
        if (playAlongWrap) playAlongWrap.classList.add('hidden');
        progTypeControl.classList.add('hidden');
        currentTimeSignature = '4/4';
    }

    const progContainer = document.getElementById('progression-view-container');
    progContainer.classList.toggle('hidden', mode !== 'progression');
    document.querySelector('[for="root-note"]').textContent =
        mode === 'progression' ? 'Tónica (I)' : 'Raíz';

    if (mode === 'progression') {
        renderProgression();
    }
    renderCombinationSelector();
    renderActiveApproachCard();
    refreshAllNotationViews();
}

function buildProgressionData(rootNoteName, progType) {
    const rootMidi = getMidiFromNoteName(`${rootNoteName}4`);
    const noteAt = (semitones) => getNoteWithOctave(rootMidi + semitones, []).slice(0, -1);

    const iiNote = noteAt(2);
    const ivNote = noteAt(5);
    const vNote = noteAt(7);
    const viNote = noteAt(9);
    const iNote = rootNoteName;

    if (progType === 'major') {
        return [
            { label: 'ii', root: iiNote, symbol: 'm7', chordType: 'm7', scaleType: 'dorian' },
            { label: 'V', root: vNote, symbol: '7', chordType: '7', scaleType: 'mixolydian' },
            { label: 'I', root: iNote, symbol: 'maj7', chordType: 'maj7', scaleType: 'ionian' }
        ];
    }

    if (progType === 'minor') {
        return [
            { label: 'iiø', root: iiNote, symbol: 'm7(b5)', chordType: 'm7b5', scaleType: 'locrian' },
            { label: 'V', root: vNote, symbol: '7alt', chordType: '7', scaleType: 'altered' },
            { label: 'i', root: iNote, symbol: 'm7', chordType: 'm7', scaleType: 'aeolian' }
        ];
    }

    if (progType === 'minor-blues') {
        const bVINote = noteAt(8);
        return [
            { label: '1 · i7', root: iNote, symbol: 'm7', chordType: 'm7', scaleType: 'dorian' },
            { label: '2 · i7', root: iNote, symbol: 'm7', chordType: 'm7', scaleType: 'dorian' },
            { label: '3 · i7', root: iNote, symbol: 'm7', chordType: 'm7', scaleType: 'dorian' },
            { label: '4 · I7alt', root: iNote, symbol: '7alt', chordType: '7', scaleType: 'altered' },
            { label: '5 · iv7', root: ivNote, symbol: 'm7', chordType: 'm7', scaleType: 'dorian' },
            { label: '6 · iv7', root: ivNote, symbol: 'm7', chordType: 'm7', scaleType: 'dorian' },
            { label: '7 · i7', root: iNote, symbol: 'm7', chordType: 'm7', scaleType: 'dorian' },
            { label: '8 · i7', root: iNote, symbol: 'm7', chordType: 'm7', scaleType: 'dorian' },
            { label: '9 · ♭VI7#11', root: bVINote, symbol: '7#11', chordType: '7', scaleType: 'lydianDominant' },
            { label: '10 · V7alt', root: vNote, symbol: '7alt', chordType: '7', scaleType: 'altered' },
            { label: '11 · i7', root: iNote, symbol: 'm7', chordType: 'm7', scaleType: 'dorian' },
            { label: '12 · V7alt', root: vNote, symbol: '7alt', chordType: '7', scaleType: 'altered' }
        ];
    }

    if (progType === 'tone-down') {
        // Tune 5 - Tone Down (16 bars, modulates down in whole steps like Tune Up)
        const n = (semi) => noteAt(semi);
        return [
            { label: '1 · ii', root: n(2), symbol: 'm7', chordType: 'm7', scaleType: 'dorian' },
            { label: '2 · V', root: n(7), symbol: '7', chordType: '7', scaleType: 'mixolydian' },
            { label: '3 · I', root: iNote, symbol: 'maj7', chordType: 'maj7', scaleType: 'ionian' },
            { label: '4 · ii-V', root: n(1), symbol: 'm7', chordType: 'm7', scaleType: 'dorian' },
            { label: '5 · ii', root: iNote, symbol: 'm7', chordType: 'm7', scaleType: 'dorian' },
            { label: '6 · V', root: n(5), symbol: '7', chordType: '7', scaleType: 'mixolydian' },
            { label: '7 · I', root: n(10), symbol: 'maj7', chordType: 'maj7', scaleType: 'ionian' },
            { label: '8 · ii-V', root: n(11), symbol: 'm7', chordType: 'm7', scaleType: 'dorian' },
            { label: '9 · ii', root: n(10), symbol: 'm7', chordType: 'm7', scaleType: 'dorian' },
            { label: '10 · V', root: n(3), symbol: '7', chordType: '7', scaleType: 'mixolydian' },
            { label: '11 · I', root: n(8), symbol: 'maj7', chordType: 'maj7', scaleType: 'ionian' },
            { label: '12 · IV', root: n(1), symbol: 'maj7', chordType: 'maj7', scaleType: 'lydian' },
            { label: '13 · ii', root: n(2), symbol: 'm7', chordType: 'm7', scaleType: 'dorian' },
            { label: '14 · V', root: n(3), symbol: '7', chordType: '7', scaleType: 'mixolydian' },
            { label: '15 · I', root: n(8), symbol: 'maj7', chordType: 'maj7', scaleType: 'ionian' },
            { label: '16 · IV7#11', root: n(1), symbol: '7#11', chordType: '7', scaleType: 'lydianDominant' }
        ];
    }

    if (progType === 'fangs-44' || progType === 'fangs-34') {
        // Tune 3 - Fangs from Afar (36 bars, PDF 2 p. 34 / 37 — classic All the Things You Are form)
        const f = [
            ['F', 'm7', 'm7', 'aeolian'], ['Bb', 'm7', 'm7', 'dorian'], ['Eb', '7', '7', 'mixolydian'], ['Ab', 'maj7', 'maj7', 'ionian'],
            ['Db', 'maj7', 'maj7', 'lydian'], ['G', '7alt', '7', 'altered'], ['C', 'maj7', 'maj7', 'ionian'], ['C', 'maj7', 'maj7', 'ionian'],
            ['C', 'm7', 'm7', 'aeolian'], ['F', 'm7', 'm7', 'dorian'], ['Bb', '7', '7', 'mixolydian'], ['Eb', 'maj7', 'maj7', 'ionian'],
            ['Ab', 'maj7', 'maj7', 'lydian'], ['D', '7alt', '7', 'altered'], ['G', 'maj7', 'maj7', 'ionian'], ['G', 'maj7', 'maj7', 'ionian'],
            ['A', 'm7', 'm7', 'dorian'], ['D', '7', '7', 'mixolydian'], ['G', 'maj7', 'maj7', 'ionian'], ['G', 'maj7', 'maj7', 'ionian'],
            ['F#', 'm7', 'm7', 'dorian'], ['B', '7', '7', 'mixolydian'], ['E', 'maj7', 'maj7', 'ionian'], ['C', '7alt', '7', 'altered'],
            ['F', 'm7', 'm7', 'aeolian'], ['Bb', 'm7', 'm7', 'dorian'], ['Eb', '7', '7', 'mixolydian'], ['Ab', 'maj7', 'maj7', 'ionian'],
            ['Db', 'maj7', 'maj7', 'lydian'], ['Gb', '7#11', '7', 'lydianDominant'], ['C', 'm7', 'm7', 'phrygian'], ['B', 'm7(b5)', 'm7b5', 'locrian'],
            ['Bb', 'm7', 'm7', 'dorian'], ['Eb', '7', '7', 'mixolydian'], ['Ab', 'maj7', 'maj7', 'ionian'], ['C', '7alt', '7', 'altered']
        ];
        return f.map(([r, sym, ct, sc], idx) => ({
            label: `C.${idx + 1}`,
            root: r,
            symbol: sym,
            chordType: ct,
            scaleType: sc
        }));
    }

    if (progType === 'tell-her') {
        // Tune 4 - Tell Her to Hold Tight (32 bars, PDF 2 p. 40 — classic Stella by Starlight form)
        const t = [
            ['E', 'm7(b5)', 'm7b5', 'locrian'], ['A', '7alt', '7', 'altered'], ['C', 'm7', 'm7', 'dorian'], ['F', '7', '7', 'mixolydian'],
            ['F', 'm7', 'm7', 'dorian'], ['Bb', '7', '7', 'mixolydian'], ['Eb', 'maj7', 'maj7', 'ionian'], ['Ab', '7#11', '7', 'lydianDominant'],
            ['Bb', 'maj7', 'maj7', 'ionian'], ['E', 'm7(b5)', 'm7b5', 'locrian'], ['D', 'm7', 'm7', 'dorian'], ['Bb', 'm7', 'm7', 'dorian'],
            ['F', 'maj7', 'maj7', 'ionian'], ['G', 'm7', 'm7', 'dorian'], ['A', 'm7(b5)', 'm7b5', 'locrian'], ['D', '7alt', '7', 'altered'],
            ['G', '7alt', '7', 'altered'], ['G', '7alt', '7', 'altered'], ['C', 'm7', 'm7', 'dorian'], ['C', 'm7', 'm7', 'dorian'],
            ['Ab', '7#11', '7', 'lydianDominant'], ['Ab', '7#11', '7', 'lydianDominant'], ['Bb', 'maj7', 'maj7', 'ionian'], ['Bb', 'maj7', 'maj7', 'ionian'],
            ['E', 'm7(b5)', 'm7b5', 'locrian'], ['A', '7alt', '7', 'altered'], ['D', 'm7(b5)', 'm7b5', 'locrian'], ['G', '7alt', '7', 'altered'],
            ['C', 'm7(b5)', 'm7b5', 'locrian'], ['F', '7alt', '7', 'altered'], ['Bb', 'maj7', 'maj7', 'ionian'], ['Bb', 'maj7', 'maj7', 'ionian']
        ];
        return t.map(([r, sym, ct, sc], idx) => ({
            label: `C.${idx + 1}`,
            root: r,
            symbol: sym,
            chordType: ct,
            scaleType: sc
        }));
    }

    // 12-Bar Jazz Blues (Tune 1 - Blues in Bb form)
    return [
        { label: '1 · I7', root: iNote, symbol: '7', chordType: '7', scaleType: 'mixolydian' },
        { label: '2 · IV7', root: ivNote, symbol: '7', chordType: '7', scaleType: 'mixolydian' },
        { label: '3 · I7', root: iNote, symbol: '7', chordType: '7', scaleType: 'mixolydian' },
        { label: '4 · I7', root: iNote, symbol: '7', chordType: '7', scaleType: 'mixolydian' },
        { label: '5 · IV7', root: ivNote, symbol: '7', chordType: '7', scaleType: 'mixolydian' },
        { label: '6 · IV7', root: ivNote, symbol: '7', chordType: '7', scaleType: 'mixolydian' },
        { label: '7 · I7', root: iNote, symbol: '7', chordType: '7', scaleType: 'mixolydian' },
        { label: '8 · VI7alt', root: viNote, symbol: '7alt', chordType: '7', scaleType: 'altered' },
        { label: '9 · ii7', root: iiNote, symbol: 'm7', chordType: 'm7', scaleType: 'dorian' },
        { label: '10 · V7', root: vNote, symbol: '7', chordType: '7', scaleType: 'mixolydian' },
        { label: '11 · I7', root: iNote, symbol: '7', chordType: '7', scaleType: 'mixolydian' },
        { label: '12 · V7', root: vNote, symbol: '7', chordType: '7', scaleType: 'mixolydian' }
    ];
}

function renderProgression() {
    const rootNoteName = document.getElementById('root-note').value;
    const progType = document.getElementById('progression-type').value;
    const progressionContainer = document.getElementById('progression-view-container');
    progressionContainer.innerHTML = '';

    const progressionData = buildProgressionData(rootNoteName, progType);
    if (activeProgressionChordIndex >= progressionData.length) {
        activeProgressionChordIndex = 0;
    }

    progressionContainer.className = (progType === 'major' || progType === 'minor')
        ? 'progression-grid-3'
        : 'progression-grid-blues max-h-56 overflow-y-auto p-1';

    progressionData.forEach((chord, index) => {
        const displayName = formatChordName(chord.root, chord.symbol, noteNamingMode);
        const chordEl = document.createElement('div');
        chordEl.className = 'progression-chord';
        chordEl.dataset.index = index;
        chordEl.dataset.root = chord.root;
        chordEl.dataset.symbol = chord.symbol;
        chordEl.dataset.chordType = chord.chordType;
        chordEl.dataset.scaleType = chord.scaleType;
        chordEl.innerHTML = `<h3 class="font-bold text-sm sm:text-base theme-heading leading-tight">${displayName}</h3><p class="text-[11px] sm:text-xs theme-muted mt-0.5">${chord.label}</p>`;
        chordEl.addEventListener('click', () => {
            activeProgressionChordIndex = index;
            progressionContainer.querySelectorAll('.progression-chord').forEach(c => c.classList.remove('active'));
            chordEl.classList.add('active');
            renderActiveApproachCard();
            refreshAllNotationViews();
        });
        progressionContainer.appendChild(chordEl);
    });

    if (progressionContainer.children.length > 0) {
        progressionContainer.children[activeProgressionChordIndex].classList.add('active');
    }
}

function renderCombinationSelector() {
    const groupKey = document.getElementById('approach-group').value;
    const combinations = groupKey === 'Favoritos' ? favorites : APPROACH_DEFINITIONS[groupKey];
    const container = document.getElementById('combination-selector-container');

    let html = '<div class="combination-strip">';
    if (combinations && combinations.length > 0) {
        combinations.forEach((combo, index) => {
            const isFavorited = favorites.some(f => f.id === combo.id);
            html += `
                <div class="flex items-center gap-1">
                    <button type="button" class="favorite-star ${isFavorited ? 'favorited' : ''}" data-id="${combo.id}" title="${isFavorited ? 'Quitar de favoritos' : 'Añadir a favoritos'}" aria-label="${isFavorited ? 'Quitar de favoritos' : 'Añadir a favoritos'}">${isFavorited ? '★' : '☆'}</button>
                    <input type="radio" name="combination-selector" id="combo-${combo.id}" value="${index}" class="hidden combination-input">
                    <label for="combo-${combo.id}" class="combination-label text-xs sm:text-sm">${combo.name}</label>
                </div>
            `;
        });
    } else {
        html += '<p class="text-xs sm:text-sm theme-muted">Aún no has añadido favoritos. ¡Toca la estrella ☆ junto a cualquier patrón!</p>';
    }
    html += '</div>';

    container.innerHTML = html;
    document.querySelectorAll('input[name="combination-selector"]').forEach(radio => {
        radio.addEventListener('change', renderActiveApproachCard);
    });
    document.querySelectorAll('.favorite-star').forEach(star => {
        star.addEventListener('click', toggleFavorite);
    });

    document.getElementById('play-all-container').innerHTML =
        `<button id="play-all-btn" class="btn btn-primary btn-compact whitespace-nowrap">▶️ Tocar Todas</button>`;
    document.getElementById('play-all-btn').addEventListener('click', playAllCombinations);
}

function renderActiveApproachCard() {
    const mode = document.getElementById('practice-mode').value;
    const groupKey = document.getElementById('approach-group').value;
    let combination;

    if (mode === 'single-chord' || mode === 'progression') {
        const combinations = groupKey === 'Favoritos' ? favorites : APPROACH_DEFINITIONS[groupKey];
        const selectedIdx = document.querySelector('input[name="combination-selector"]:checked')?.value || 0;
        if (combinations && combinations.length > 0) {
            combination = combinations[selectedIdx] || combinations[0];
            const radioEl = document.querySelector(`#combo-${combination.id}`);
            if (radioEl) radioEl.checked = true;
        }
    }

    const container = document.getElementById('approach-card-container');
    if (!combination) {
        container.innerHTML = '<p class="text-sm theme-muted">Selecciona un grupo de aproximaciones.</p>';
        return;
    }

    const inst = INSTRUMENT_TRANSPOSITIONS[currentInstrument] || INSTRUMENT_TRANSPOSITIONS.C;
    const isGuidedTensionsLocked = typeof guidedActive !== 'undefined' && guidedActive && typeof getLessonTensionConfig === 'function' && !getLessonTensionConfig().allowTensions;
    if (isGuidedTensionsLocked) includeTensions = false;

    container.innerHTML = `<div class="card theme-panel rounded-xl p-3.5 sm:p-5 flex flex-col gap-3.5 w-full"></div>`;
    const card = container.querySelector('.card');

    card.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="text-base sm:text-xl font-bold theme-heading leading-snug">${combination.name}</p>
            <div class="flex items-center gap-1.5">
                ${isGuidedTensionsLocked ? '' : `
                    <button id="toggle-tensions-btn" type="button" class="pill-toggle-btn ${includeTensions ? 'active' : ''}">
                        + Tensiones (9, 11, 13)
                    </button>
                `}
                <button id="toggle-notation-btn" type="button" class="btn btn-secondary btn-compact ${showNotation ? 'active-toggle' : ''}">
                    🎼 ${showNotation ? 'Ocultar' : 'Partitura'}
                </button>
            </div>
        </div>

        <div class="target-buttons-container flex flex-wrap gap-1.5 sm:gap-2 justify-center"></div>

        <div id="notation-panel" class="notation-panel ${showNotation ? '' : 'hidden'}">
            <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2.5">
                <div class="flex flex-wrap items-center gap-1.5">
                    <span class="text-xs font-semibold theme-muted mr-1">Tiempo (4/4):</span>
                    <div class="flex gap-1" id="beat-selector-group">
                        ${[1, 2, 3, 4].map(b => `
                            <button type="button" class="beat-btn ${selectedTargetBeat === b ? 'active' : ''}" data-beat="${b}">
                                ${b}${isOffBeatTarget ? '&' : ''}
                            </button>
                        `).join('')}
                    </div>
                </div>
                <div class="flex flex-wrap items-center gap-1.5">
                    <button id="toggle-offbeat-btn" type="button" class="pill-toggle-btn ${isOffBeatTarget ? 'active' : ''}" title="Resolver a contratiempo con ligadura">
                        ${isOffBeatTarget ? '⚡ Contratiempo (&)' : '🎯 A tiempo'}
                    </button>
                    <button id="toggle-rotate-btn" type="button" class="pill-toggle-btn ${autoRotate3Over4 ? 'active' : ''}" title="Rotar tiempos 1 → 4 → 3 → 2 (Ejercicio 3/4 sobre 4/4)">
                        🔄 3/4
                    </button>
                    <span class="text-[11px] font-bold px-2 py-0.5 rounded-full border theme-border theme-muted">${inst.short}</span>
                </div>
            </div>

            <div class="notation-svg-wrapper"></div>

            <div class="flex flex-wrap items-center justify-between gap-2 mt-2 text-[11px] sm:text-xs theme-muted">
                <span id="notation-rhythm-hint"></span>
                <div class="flex items-center gap-3">
                    <span class="flex items-center gap-1"><span class="inline-block w-2.5 h-2.5 rounded-full notation-legend-approach"></span> Aproximación</span>
                    <span class="flex items-center gap-1"><span class="inline-block w-2.5 h-2.5 rounded-full notation-legend-target"></span> Objetivo (<span id="legend-beat-num">${selectedTargetBeat}${isOffBeatTarget ? '&' : ''}</span>)</span>
                </div>
            </div>
        </div>

        <div class="note-display"><span class="theme-subtle text-sm sm:text-base">Toca una nota objetivo (T1, T3, T5, T7)...</span></div>
        <div class="piano-container"></div>
    `;

    createPiano(card.querySelector('.piano-container'));
    updateCardTargets(card, combination);

    // Toggle tensions (9, 11, 13) — only present when tensions are unlocked/available
    card.querySelector('#toggle-tensions-btn')?.addEventListener('click', () => {
        includeTensions = !includeTensions;
        renderActiveApproachCard();
    });

    // Toggle musical notation visibility
    card.querySelector('#toggle-notation-btn').addEventListener('click', () => {
        showNotation = !showNotation;
        const panel = card.querySelector('#notation-panel');
        const toggleBtn = card.querySelector('#toggle-notation-btn');
        panel.classList.toggle('hidden', !showNotation);
        toggleBtn.classList.toggle('active-toggle', showNotation);
        toggleBtn.textContent = showNotation ? '🎼 Ocultar' : '🎼 Partitura';
        if (showNotation && card._refreshNotation) {
            card._refreshNotation();
        }
    });

    // Beat 1, 2, 3, 4 selector buttons (bar-quantized when backing track is running so audio NEVER desyncs!)
    card.querySelectorAll('.beat-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const nextBeat = parseInt(btn.dataset.beat, 10);
            if (typeof backingRunning !== 'undefined' && backingRunning && nextBeat !== selectedTargetBeat) {
                pendingTargetBeat = nextBeat;
                card.querySelectorAll('.beat-btn').forEach(b => {
                    const bVal = parseInt(b.dataset.beat, 10);
                    b.style.outline = (bVal === pendingTargetBeat) ? '2px dashed #F59E0B' : '';
                });
                return;
            }
            pendingTargetBeat = null;
            selectedTargetBeat = nextBeat;
            card.querySelectorAll('.beat-btn').forEach(b => {
                b.style.outline = '';
                b.classList.toggle('active', parseInt(b.dataset.beat, 10) === selectedTargetBeat);
            });
            const legendBeat = card.querySelector('#legend-beat-num');
            if (legendBeat) legendBeat.textContent = `${selectedTargetBeat}${isOffBeatTarget ? '&' : ''}`;
            if (card._refreshNotation) card._refreshNotation();
        });
    });

    // On-beat vs Off-beat toggle
    card.querySelector('#toggle-offbeat-btn').addEventListener('click', () => {
        isOffBeatTarget = !isOffBeatTarget;
        renderActiveApproachCard();
    });

    // 3/4 over 4/4 rotation toggle (1 -> 4 -> 3 -> 2)
    card.querySelector('#toggle-rotate-btn').addEventListener('click', () => {
        autoRotate3Over4 = !autoRotate3Over4;
        card.querySelector('#toggle-rotate-btn').classList.toggle('active', autoRotate3Over4);
    });
}

function updateCardTargets(card, combination) {
    let rootNoteName, scaleKey, chordKey, chordSymbol;
    const mode = document.getElementById('practice-mode').value;

    if (mode === 'progression') {
        const activeChordEl = document.querySelector('.progression-chord.active');
        if (!activeChordEl) return;
        rootNoteName = activeChordEl.dataset.root;
        scaleKey = activeChordEl.dataset.scaleType;
        chordKey = activeChordEl.dataset.chordType;
        chordSymbol = activeChordEl.dataset.symbol || CHORD_FORMULAS[chordKey].symbol;
        card.dataset.chordType = chordKey;
    } else {
        rootNoteName = document.getElementById('root-note').value;
        scaleKey = document.getElementById('scale-type').value;
        chordKey = document.getElementById('chord-type').value;
        chordSymbol = CHORD_FORMULAS[chordKey].symbol;
        card.dataset.chordType = chordKey;
    }

    const targetEntries = getTargetEntries(rootNoteName, chordKey, scaleKey, combination.code, includeTensions);
    if (!targetEntries.length) return;

    if (activeTargetIndex >= targetEntries.length) {
        activeTargetIndex = 0;
    }

    const inst = INSTRUMENT_TRANSPOSITIONS[currentInstrument] || INSTRUMENT_TRANSPOSITIONS.C;
    const transposedRoot = transposeChordRoot(rootNoteName, inst.semitones);
    const writtenScale = SCALE_FORMULAS[scaleKey]
        ? buildScale(transposedRoot, SCALE_FORMULAS[scaleKey].intervals, 4)
        : null;

    const refreshNotation = () => {
        const activeEntry = targetEntries[activeTargetIndex];
        if (!activeEntry) return;

        const svgWrapper = card.querySelector('.notation-svg-wrapper');
        if (svgWrapper && showNotation) {
            const writtenAll = transposeSequenceForInstrument(
                [...activeEntry.sequence, activeEntry.note],
                currentInstrument,
                writtenScale,
                transposedRoot
            );
            const transposedApproach = writtenAll.slice(0, -1);
            const transposedTarget = writtenAll[writtenAll.length - 1];
            const chordLabel = formatChordName(transposedRoot, chordSymbol, noteNamingMode);

            renderNotationSVG(svgWrapper, {
                approachNotes: transposedApproach,
                targetNote: transposedTarget,
                targetBeat: selectedTargetBeat,
                offBeat: isOffBeatTarget,
                chordLabel,
                targetDegreeLabel: activeEntry.degreeLabel,
                clef: inst.clef,
                namingMode: noteNamingMode,
                showNoteLabels: true
            });

            const layout = buildRhythmicMeasures(transposedApproach, transposedTarget, selectedTargetBeat, isOffBeatTarget);
            const hintEl = card.querySelector('#notation-rhythm-hint');
            if (hintEl) {
                const beatTxt = `${selectedTargetBeat}${isOffBeatTarget ? '& (contratiempo)' : ''}`;
                hintEl.textContent = layout.hasPickup
                    ? `Anacrusa → resuelve en Tiempo ${beatTxt}`
                    : `Compás completo → resuelve en Tiempo ${beatTxt}`;
            }
        }
        if (typeof mountInstrumentVisualizer === 'function') {
            const fullScaleNotes = SCALE_FORMULAS[scaleKey]
                ? buildScale(rootNoteName, SCALE_FORMULAS[scaleKey].intervals, 4)
                : [];
            mountInstrumentVisualizer(card, {
                concertNotes: [...activeEntry.sequence, activeEntry.note],
                scaleNotes: fullScaleNotes,
                degreeLabels: [...activeEntry.sequence.map(() => 'Ap'), activeEntry.degreeLabel || 'T'],
                targetNotes: [activeEntry.note]
            });
        }
    };

    card._refreshNotation = refreshNotation;

    const btnContainer = card.querySelector('.target-buttons-container');
    btnContainer.innerHTML = '';

    targetEntries.forEach((entry, i) => {
        const button = document.createElement('button');
        const displayNote = formatNoteName(entry.note, noteNamingMode, false);
        button.textContent = `${entry.degreeLabel} (${displayNote})`;
        button.className = `target-button text-xs font-semibold py-1.5 px-3 rounded-full transition-all ${i === activeTargetIndex ? 'active-target' : ''}`;

        button.onclick = async () => {
            activeTargetIndex = i;
            btnContainer.querySelectorAll('.target-button').forEach((b, idx) => {
                b.classList.toggle('active-target', idx === activeTargetIndex);
            });
            refreshNotation();
            await playSequence(entry.sequence, entry.note, card, rootNoteName, {
                targetBeat: selectedTargetBeat,
                offBeat: isOffBeatTarget,
                namingMode: noteNamingMode
            });
            if (autoRotate3Over4 && !forceStopPlayAll) {
                advance3Over4Beat(card);
            }
        };

        btnContainer.appendChild(button);
    });

    refreshNotation();
}

function createPiano(container) {
    // 3 full octaves + C6 (C3=48 .. C6=84) so EVERY written treble-clef note & upper tension is present at its exact octave!
    const startMidi = 48;
    const endMidi = 84;
    const piano = Array.from({ length: endMidi - startMidi + 1 }, (_, i) => i + startMidi);
    const numWhiteKeys = piano.filter(midi => MIDI_TO_SHARP[midi % 12].length === 1).length;
    let whiteKeyIndex = 0;

    for (const midi of piano) {
        const noteSharp = `${MIDI_TO_SHARP[midi % 12]}${Math.floor(midi / 12) - 1}`;
        const noteFlat = `${MIDI_TO_FLAT[midi % 12]}${Math.floor(midi / 12) - 1}`;
        const key = document.createElement('div');
        key.dataset.note = noteSharp;
        key.dataset.midi = String(midi);
        if (noteSharp !== noteFlat) key.dataset.noteFlat = noteFlat;
        key.classList.add('piano-key');

        if (MIDI_TO_SHARP[midi % 12].length > 1) {
            key.classList.add('black-key');
            key.style.left = `${(whiteKeyIndex - 0.35) * (100 / numWhiteKeys)}%`;
        } else {
            key.classList.add('white-key');
            key.style.width = `${100 / numWhiteKeys}%`;
            key.style.left = `${whiteKeyIndex * (100 / numWhiteKeys)}%`;
            whiteKeyIndex++;
        }

        // Clickable / touchable piano key sound + EXACT-OCTAVE staff & fretboard illumination!
        key.title = formatNoteName(noteSharp, noteNamingMode, true);
        key.addEventListener('pointerdown', (e) => {
            e.stopPropagation();
            if (typeof playPianoKeyNote === 'function') {
                playPianoKeyNote(noteSharp, key);
            }
            const cardEl = container.closest('section, .card');
            if (typeof highlightStaffNotesByPitch === 'function') {
                highlightStaffNotesByPitch(cardEl, noteSharp, 360, 'concert');
            }
            if (typeof highlightFretboardNote === 'function') {
                highlightFretboardNote(cardEl, noteSharp, 360);
            }
            const display = cardEl?.querySelector('.note-display');
            if (display && !isPlaying) {
                display.innerHTML = `<span class="font-bold">${formatNoteName(noteSharp, noteNamingMode, true)}</span>`;
            }
        });

        container.appendChild(key);
    }
}

// --- FAVORITES & PLAY ALL ---

function toggleFavorite(e) {
    e.preventDefault();
    e.stopPropagation();
    const starBtn = e.currentTarget || e.target;
    const id = starBtn.dataset.id;
    const allApproaches = Object.entries(APPROACH_DEFINITIONS)
        .filter(([k]) => k !== 'Favoritos')
        .flatMap(([, list]) => list);
    const approach = allApproaches.find(a => a.id === id);
    if (!approach) return;

    const prevCheckedId = document.querySelector('input[name="combination-selector"]:checked')?.id;
    const favIndex = favorites.findIndex(f => f.id === id);
    if (favIndex > -1) {
        favorites.splice(favIndex, 1);
    } else {
        favorites.push(approach);
    }

    try {
        localStorage.setItem('jazzLabFavorites', JSON.stringify(favorites));
    } catch (_) {
        // Ignore storage quota errors
    }

    updateFavoritesDropdownLabel();
    renderCombinationSelector();

    const activeRadio = (prevCheckedId && document.getElementById(prevCheckedId))
        || document.querySelector(`input[id="combo-${id}"]`)
        || document.querySelector('input[name="combination-selector"]');
    if (activeRadio) activeRadio.checked = true;

    // Always refresh card when viewing Favoritos so removals/additions update immediately
    if (document.getElementById('approach-group').value === 'Favoritos') {
        renderActiveApproachCard();
    }
}

async function playAllCombinations() {
    const playAllBtn = document.getElementById('play-all-btn');
    if (isPlayingAll) {
        forceStopPlayAll = true;
        if (synth) synth.releaseAll();
        return;
    }

    isPlayingAll = true;
    forceStopPlayAll = false;
    document.querySelectorAll('button:not(#play-all-btn), select, .combination-input, .favorite-star, .progression-chord, .tab')
        .forEach(el => { el.disabled = true; });

    if (playAllBtn) {
        playAllBtn.textContent = '⏹️ Stop';
        playAllBtn.classList.remove('btn-primary');
        playAllBtn.classList.add('btn-stop');
    }

    if (progressionLoop && progressionLoop.state === 'started') {
        progressionLoop.stop();
        const progBtn = document.getElementById('progression-play-btn');
        progBtn.textContent = '▶️ Reproducir Progresión';
        progBtn.classList.remove('btn-stop');
        progBtn.classList.add('btn-primary');
    }

    try {
        const groupKey = document.getElementById('approach-group').value;
        const allCombinations = groupKey === 'Favoritos' ? favorites : APPROACH_DEFINITIONS[groupKey];
        if (!allCombinations || allCombinations.length === 0) return;

        const selectedRadio = document.querySelector('input[name="combination-selector"]:checked');
        const startCombinationIndex = selectedRadio ? parseInt(selectedRadio.value, 10) : 0;
        const mode = document.getElementById('practice-mode').value;

        let chordElements = [null];
        let startChordIndex = 0;
        if (mode === 'progression') {
            chordElements = Array.from(document.querySelectorAll('.progression-chord'));
            startChordIndex = activeProgressionChordIndex;
        }

        for (let i = startChordIndex; i < chordElements.length; i++) {
            if (forceStopPlayAll) break;
            if (mode === 'progression') {
                activeProgressionChordIndex = i;
                document.querySelectorAll('.progression-chord').forEach((c, cIdx) =>
                    c.classList.toggle('active', cIdx === i)
                );
            }

            const currentCombinationIndex = i === startChordIndex ? startCombinationIndex : 0;
            const combinationsToPlay = allCombinations.slice(currentCombinationIndex);

            for (const combination of combinationsToPlay) {
                if (forceStopPlayAll) break;
                const radioToSelect = document.getElementById(`combo-${combination.id}`);
                if (radioToSelect) {
                    radioToSelect.checked = true;
                    const label = radioToSelect.nextElementSibling;
                    document.querySelectorAll('.combination-label').forEach(l => l.classList.remove('highlight'));
                    if (label) label.classList.add('highlight');

                    renderActiveApproachCard();
                    await new Promise(res => setTimeout(res, 50));
                    if (forceStopPlayAll) break;

                    const targetButtons = document.querySelectorAll('#approach-card-container .target-button');
                    for (let btnIndex = 0; btnIndex < targetButtons.length; btnIndex++) {
                        const button = targetButtons[btnIndex];
                        if (forceStopPlayAll) break;
                        button.classList.add('highlight-target');
                        button.click();
                        await new Promise(resolve => {
                            const checkPlaying = setInterval(() => {
                                if (!isPlaying || forceStopPlayAll) {
                                    clearInterval(checkPlaying);
                                    resolve();
                                }
                            }, 50);
                        });
                        button.classList.remove('highlight-target');
                        if (forceStopPlayAll) break;
                        await new Promise(resolve => setTimeout(resolve, 750));
                    }
                }
            }
        }
    } finally {
        isPlayingAll = false;
        forceStopPlayAll = false;
        document.querySelectorAll('button, select, .combination-input, .favorite-star, .progression-chord, .tab')
            .forEach(el => { el.disabled = false; });

        if (playAllBtn) {
            playAllBtn.textContent = '▶️ Tocar Todas';
            playAllBtn.classList.remove('btn-stop');
            playAllBtn.classList.add('btn-primary');
        }
        document.querySelectorAll('.combination-label').forEach(l => l.classList.remove('highlight'));
        document.querySelectorAll('.target-button.highlight-target').forEach(b => b.classList.remove('highlight-target'));
    }
}

// --- BOOTSTRAP ---

function renderSvgElementToPngDataUrl(svgEl, scale = 2.2) {
    return new Promise((resolve, reject) => {
        const vb = (svgEl.getAttribute('viewBox') || '').trim().split(/\s+/).map(Number);
        const w = (vb.length === 4 && vb[2] > 0) ? vb[2] : (svgEl.getBoundingClientRect().width || 1040);
        const h = (vb.length === 4 && vb[3] > 0) ? vb[3] : (svgEl.getBoundingClientRect().height || 212);

        const clone = svgEl.cloneNode(true);
        clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        clone.setAttribute('width', String(w));
        clone.setAttribute('height', String(h));
        clone.setAttribute('viewBox', `0 0 ${w} ${h}`);

        // Remove interactive UI hitboxes & live playhead cursor from printed PDF
        clone.querySelectorAll('.lead-bar-hitbox, .lead-playhead-line').forEach(n => n.remove());

        const svgStr = new XMLSerializer().serializeToString(clone);
        const dataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(w * scale);
            canvas.height = Math.round(h * scale);
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve({ png: canvas.toDataURL('image/png'), width: w, height: h });
        };
        img.onerror = (err) => reject(err);
        img.src = dataUrl;
    });
}

async function exportActiveScoreToPDF() {
    const jsPDFCtor = window.jspdf && window.jspdf.jsPDF;
    if (!jsPDFCtor) {
        window.print();
        return;
    }

    const viewIds = ['repertoire-view', 'bebop-view', 'blues-resolutions-view', 'chord-scales-view', 'chord-tones-view', 'practice-lab-view', 'ear-trainer-view'];
    let targetEl = null;
    let viewTitle = 'Partitura de Práctica';
    let viewSubtitle = '';
    let viewSlug = 'Partitura';

    for (const id of viewIds) {
        const el = document.getElementById(id);
        if (el && !el.classList.contains('hidden')) {
            targetEl = el;
            viewSlug = id.replace('-view', '');
            break;
        }
    }
    if (!targetEl) targetEl = document.getElementById('app-content') || document.body;

    const inst = INSTRUMENT_TRANSPOSITIONS[currentInstrument] || INSTRUMENT_TRANSPOSITIONS.C;
    if (targetEl.id === 'repertoire-view' && typeof getSelectedTune === 'function') {
        const tune = getSelectedTune();
        if (tune) {
            viewTitle = tune.title;
            viewSubtitle = `${tune.composer} · Forma: ${tune.form} · Compás: ${tune.timeSig} · Instrumento: ${inst.name}`;
            viewSlug = tune.title.replace(/[^a-zA-Z0-9_-]+/g, '-');
        }
        const lsWrap = document.getElementById('rep-lead-sheet-container');
        if (lsWrap) targetEl = lsWrap;
    } else if (targetEl.id === 'bebop-view') {
        viewTitle = 'Metodología Bebop';
        viewSubtitle = `Instrumento: ${inst.name}`;
        viewSlug = 'Metodologia-Bebop';
    } else {
        const h = targetEl.querySelector('h2, h3, h4');
        if (h) viewTitle = h.textContent.trim();
        viewSubtitle = `Instrumento: ${inst.name}`;
    }

    const svgs = Array.from(targetEl.querySelectorAll('svg.notation-svg'));
    if (!svgs.length) {
        window.print();
        return;
    }

    const doc = new jsPDFCtor({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const marginX = 12;
    const marginTop = 12;
    const marginBottom = 12;
    const usableW = pageW - marginX * 2;

    const drawHeader = (isFirstPage) => {
        doc.setTextColor(15, 23, 42);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(isFirstPage ? 16 : 11);
        doc.text(viewTitle, marginX, marginTop + 2);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(71, 85, 105);
        doc.text(viewSubtitle || 'Laboratorio de Lenguaje de Jazz', marginX, marginTop + (isFirstPage ? 7.5 : 6));
        doc.setFontSize(8);
        doc.text('Laboratorio de Lenguaje de Jazz · Juan Miguel Ríos Redondo', pageW - marginX, marginTop + 2, { align: 'right' });
        doc.setDrawColor(203, 213, 225);
        doc.line(marginX, marginTop + (isFirstPage ? 10 : 8), pageW - marginX, marginTop + (isFirstPage ? 10 : 8));
        return marginTop + (isFirstPage ? 14 : 11);
    };

    let cursorY = drawHeader(true);
    for (let i = 0; i < svgs.length; i++) {
        const { png, width, height } = await renderSvgElementToPngDataUrl(svgs[i], 2.2);
        const aspect = height / Math.max(1, width);
        let drawW = usableW;
        let drawH = drawW * aspect;
        const maxSingleH = (pageH - marginTop - marginBottom - 16) * 0.48;
        if (svgs.length > 1 && drawH > maxSingleH) {
            drawH = maxSingleH;
            drawW = drawH / aspect;
        }
        if (cursorY + drawH > pageH - marginBottom) {
            doc.addPage();
            cursorY = drawHeader(false);
        }
        const offsetX = marginX + (usableW - drawW) / 2;
        doc.addImage(png, 'PNG', offsetX, cursorY, drawW, drawH, undefined, 'FAST');
        cursorY += drawH + 3;
    }

    doc.save(`Laboratorio-Jazz-${viewSlug}.pdf`);
}

document.addEventListener('DOMContentLoaded', () => {
    initIntroScreen();
    registerServiceWorker();

    // Auto-updating copyright year (refreshes on load and whenever the date changes!)
    syncCopyrightYear();
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) syncCopyrightYear();
    });
    setInterval(syncCopyrightYear, 3600000);

    document.getElementById('beat-counter-toggle-btn')?.addEventListener('click', toggleVisualBeatCounter);

    try {
        const savedFavorites = localStorage.getItem('jazzLabFavorites');
        if (savedFavorites) {
            const parsed = JSON.parse(savedFavorites);
            if (Array.isArray(parsed)) favorites = parsed.filter(f => f && f.id && Array.isArray(f.code));
        }
    } catch (_) {
        favorites = [];
    }

    const savedNaming = localStorage.getItem('jazzLabNaming');
    if (savedNaming === 'latin' || savedNaming === 'american') noteNamingMode = savedNaming;

    const savedInst = localStorage.getItem('jazzLabInstrument');
    if (savedInst && INSTRUMENT_TRANSPOSITIONS[savedInst]) currentInstrument = savedInst;

    const savedSaxReg = localStorage.getItem('jazzLabSaxRegister');
    if (savedSaxReg && SAX_REGISTERS[savedSaxReg]) currentSaxRegister = savedSaxReg;

    document.getElementById('desktop-fullscreen-btn')?.addEventListener('click', () => {
        const isFs = Boolean(document.fullscreenElement || document.body.classList.contains('desktop-score-fullscreen'));
        if (!isFs) {
            document.body.classList.add('desktop-score-fullscreen');
            if (document.documentElement.requestFullscreen) {
                document.documentElement.requestFullscreen().catch(() => {});
            }
        } else {
            document.body.classList.remove('desktop-score-fullscreen');
            if (document.fullscreenElement && document.exitFullscreen) {
                document.exitFullscreen().catch(() => {});
            }
        }
        const btn = document.getElementById('desktop-fullscreen-btn');
        if (btn) btn.textContent = !isFs ? '✕ Salir Pantalla Completa' : '⛶ Pantalla Completa';
    });
    document.addEventListener('fullscreenchange', () => {
        const active = Boolean(document.fullscreenElement);
        if (!active) document.body.classList.remove('desktop-score-fullscreen');
        const btn = document.getElementById('desktop-fullscreen-btn');
        if (btn) btn.textContent = active ? '✕ Salir Pantalla Completa' : '⛶ Pantalla Completa';
    });

    if (typeof loadStudyProgress === 'function') loadStudyProgress();
    if (typeof setupAnalyticsControls === 'function') setupAnalyticsControls();
    if (typeof setupGuidedModeControls === 'function') setupGuidedModeControls();

    // Master Volume control (with boost up to 200% for mobile speakers!)
    if (typeof setMasterVolumePercent === 'function' && typeof masterVolumePercent !== 'undefined') {
        setMasterVolumePercent(masterVolumePercent);
        document.getElementById('master-volume-slider')?.addEventListener('input', e => {
            setMasterVolumePercent(e.target.value);
        });
        document.getElementById('master-vol-minus')?.addEventListener('click', () => {
            setMasterVolumePercent(masterVolumePercent - 15);
        });
        document.getElementById('master-vol-plus')?.addEventListener('click', () => {
            setMasterVolumePercent(masterVolumePercent + 15);
        });
    }

    document.querySelectorAll('[data-ear-cat]').forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof earTrainerCategory !== 'undefined') {
                earTrainerCategory = btn.dataset.earCat || 'all';
            }
            document.querySelectorAll('[data-ear-cat]').forEach(b => b.classList.toggle('active', b === btn));
            if (isAudioReady && typeof startEarTrainerGame === 'function') startEarTrainerGame();
        });
    });

    initTheme();
    populateStaticDropdowns();
    setupControls();
    updateRootNoteSelector();
    switchTab('scales');
});
