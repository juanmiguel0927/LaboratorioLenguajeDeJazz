// --- GLOSSARY MODAL & INTERACTIVE TOUR ---

let currentStep = 0;

function setupHelpFeatures() {
    const glossaryModal = document.getElementById('glossary-modal');
    const glossaryBtn = document.getElementById('glossary-btn');

    glossaryBtn.addEventListener('click', () => {
        glossaryModal.querySelector('.prose').innerHTML =
            `<button class="modal-close-btn">&times;</button>` + getGlossaryContent();
        glossaryModal.classList.add('active');
        glossaryModal.querySelectorAll('.interactive-sigla').forEach(sigla => {
            sigla.addEventListener('click', () => playGlossaryExample(sigla.dataset.sigla));
        });
        glossaryModal.querySelector('.modal-close-btn').addEventListener('click', () => {
            glossaryModal.classList.remove('active');
        });
    });

    glossaryModal.addEventListener('click', e => {
        if (e.target === glossaryModal) glossaryModal.classList.remove('active');
    });

    document.getElementById('tutorial-btn').addEventListener('click', startTour);
    document.getElementById('tour-close').addEventListener('click', endTour);
}

function getGlossaryContent() {
    const soundIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M11.536 14.01A8.473 8.473 0 0 0 14.026 8a8.473 8.473 0 0 0-2.49-6.01l-1.414 1.414A6.476 6.476 0 0 1 12.025 8a6.476 6.476 0 0 1-1.904 4.596l1.414 1.414zM10.121 12.596A6.475 6.475 0 0 0 12.025 8a6.475 6.475 0 0 0-1.904-4.596L8.707 4.828A4.478 4.478 0 0 1 10.025 8a4.478 4.478 0 0 1-1.318 3.172l1.414 1.414zM8.5 10.188a2.5 2.5 0 0 0 0-4.376l-1.06-.825A3.5 3.5 0 0 1 8.5 8a3.5 3.5 0 0 1-1.06 2.488l1.06-.824zM6.25 4.633a1.5 1.5 0 0 1 0 2.734L5.19 8.19A2.5 2.5 0 0 0 4 8a2.5 2.5 0 0 0-1.19.367l1.06.824a1.5 1.5 0 0 1 0-2.734L4 5.467zM2.729 6.65A1.5 1.5 0 0 0 2 8a1.5 1.5 0 0 0 .729 1.35l-1.06.824A2.5 2.5 0 0 1 0 8a2.5 2.5 0 0 1 1.669-2.488l1.06.825z"/></svg>`;
    return `
        <h1>Glosario Interactivo del Lenguaje de Jazz</h1>
        <p>Referencia completa de todos los módulos de la app. Haz clic en cualquier sigla con ícono de audio para escucharla.</p>

        <h2>1. Sistemas de Escalas (28 Modos) y Resoluciones</h2>
        <ul>
            <li><strong>4 Sistemas Armónicos:</strong> Mayor (#01–#07), Menor Armónica (#08–#14), Menor Melódica (#15–#21) y Mayor Armónica (#22–#28).</li>
            <li><strong>Resolución de la 11.ª (y ♭9 / ♭13):</strong> En acordes Mayores y Dominantes la 11.ª natural crea tensión y se resuelve hacia la 3.ª o la 5.ª (por ejemplo, <code>11 → 5 → 3</code> en 3–11 o <code>11 → 3</code> al descender).</li>
        </ul>

        <h2>2. Tonos de Acorde y 42 Combinaciones</h2>
        <ul>
            <li><strong>Tonos Guía y Tensiones:</strong> <code>1, 3, 5, 7</code> definen la cualidad del acorde; <code>9, 11, 13</code> añaden color. Los números muestran su distancia interválica exacta (<code>♭3</code>, <code>♯11</code>, <code>♭7</code>, etc.).</li>
            <li><strong>42 Combinaciones en 4 Niveles:</strong> Organizadas de mayor a menor efectividad melódica. Al elegir un <strong>Ritmo (A–H)</strong>, la app construye una línea conectiva diatónica desde la nota de partida hasta la nota objetivo.</li>
        </ul>

        <h2>3. Aproximaciones y Encierros</h2>
        <ul>
            <li><strong>Nota Objetivo (Target Note):</strong> Nota de llegada (<code>T1, T3, T5, T7</code> y tensiones <code>T9, T11, T13</code>).</li>
            <li><strong>Encierro (Enclosure):</strong> Rodear la nota objetivo por arriba y por abajo antes de resolver.</li>
            <li><strong>Tiempo Objetivo (1–4) y Contratiempo (<code>&amp;</code>):</strong> Define en qué pulso cae la resolución. Si las notas de aproximación comienzan antes del tiempo 1, se escriben como anacrusa en el compás anterior.</li>
            <li><strong>Rotación 3/4 sobre 4/4:</strong> Desplaza el patrón rítmico cada 3 pulsos dentro de un compás de 4/4 para crear polirritmia moderna.</li>
        </ul>

        <h2>Siglas de Movimiento (Interactivas)</h2>
        <ul>
            <li><button class="interactive-sigla" data-sigla="SA">${soundIcon} SA</button>: <strong>Scale Above</strong> (Nota de Escala Arriba).</li>
            <li><button class="interactive-sigla" data-sigla="SB">${soundIcon} SB</button>: <strong>Scale Below</strong> (Nota de Escala Abajo).</li>
            <li><button class="interactive-sigla" data-sigla="CA">${soundIcon} CA</button>: <strong>Chromatic Above</strong> (Semitono Arriba).</li>
            <li><button class="interactive-sigla" data-sigla="CB">${soundIcon} CB</button>: <strong>Chromatic Below</strong> (Semitono Abajo).</li>
            <li><button class="interactive-sigla" data-sigla="DCA">${soundIcon} DCA</button>: <strong>Double Chromatic Above</strong> (Doble Cromática Arriba).</li>
            <li><button class="interactive-sigla" data-sigla="DCB">${soundIcon} DCB</button>: <strong>Double Chromatic Below</strong> (Doble Cromática Abajo).</li>
            <li><button class="interactive-sigla" data-sigla="WA">${soundIcon} WA</button>: <strong>Whole Step Above</strong> (Tono Entero Arriba).</li>
            <li><button class="interactive-sigla" data-sigla="WB">${soundIcon} WB</button>: <strong>Whole Step Below</strong> (Tono Entero Abajo).</li>
        </ul>

        <h2>4. Metodología Bebop</h2>
        <ul>
            <li><strong>Esquema de Escalas (<em>Outlining</em>):</strong> Reducción armónica a V–I (2 compases = Up &amp; Down; 1 compás = Up; ½ compás = 1–2–3–5).</li>
            <li><strong>4 Escalas de 8 Sonidos:</strong> Mayor 6.ª Disminuida, Menor 6.ª Disminuida, Dominante Disminuida y Dominante ♭5 Disminuida.</li>
            <li><strong>Reglas de Notas Extras:</strong> Pares con Pares (0 o 2 extras) e Impares con Impares (1 o 3 extras) para alinear los tonos del acorde en tiempos fuertes.</li>
            <li><strong>4 Normas, <em>Pivoting</em>, Importante Menor, Disminuido en la 3.ª, Sustitución Tritonal, Frases 5–4–3–2 y Turnarounds:</strong> Herramientas progresivas paso a paso en la pestaña <strong>Bebop</strong> e integradas al final en el repertorio.</li>
        </ul>

        <h2>5. Repertorio, Lead Sheet y Modo 1 SÍ / 1 NO</h2>
        <ul>
            <li><strong>Lead Sheet (4 Compases por Sistema):</strong> Partitura real sincronizada con la armonía del estándar, incluyendo nombre de cada nota, tiempos <code>1 2 3 4</code>, etiquetas de recurso y <strong>cursor playhead dorado</strong> en tiempo real.</li>
            <li><strong>Barras de Repetición (<code>||: :||</code>) y Casillas (<code>1. / 2.</code>):</strong> La reproducción respeta las repeticiones y salta de la casilla <code>1.</code> a la casilla <code>2.</code> en la segunda vuelta.</li>
            <li><strong>Cambio cada 4 Compases y Modo Integral:</strong> Las aproximaciones se mantienen coherentes por frases de 4 compases y el modo <strong>Integral</strong> rota Escalas, Combinaciones y Aproximaciones a lo largo de la forma.</li>
        </ul>

        <h2>5. Plan Guiado, Audio HD y Matriz DOFA</h2>
        <ul>
            <li><strong>Plan Curricular (24 Lecciones):</strong> Recorre automáticamente los 4 niveles sin distracciones, integrando oído y estándar en cada lección.</li>
            <li><strong>Audio de Estudio:</strong> Piano de Cola acústico (Salamander Grand), contrabajo profundo con sub-graves y batería jazz (Swing, Bossa Nova, Balada, Vals 3/4, Funk).</li>
            <li><strong>Matriz DOFA y Gamificación:</strong> Evalúa tus <em>Fortalezas, Oportunidades, Debilidades y Amenazas</em> en tiempo real según tus aciertos auditivos y lecciones completadas.</li>
        </ul>
    `;
}

async function playGlossaryExample(sigla) {
    if (!isAudioReady) await initializeAudio();
    if (!isAudioReady || isPlaying) return;
    const targetNote = 'C4';
    const scale = buildScale('C', SCALE_FORMULAS.ionian.intervals);
    const sequence = getApproachSequence([sigla], targetNote, scale.concat(['C5', 'B3']));

    isPlaying = true;
    try {
        for (const note of sequence) {
            if (typeof triggerLeadNote === 'function') {
                triggerLeadNote(note, '8n', Tone.now(), 0.85);
            } else {
                synth.triggerAttackRelease(note, '8n', Tone.now());
            }
            await new Promise(res => setTimeout(res, 210));
        }
        await new Promise(res => setTimeout(res, 90));
        if (typeof triggerLeadNote === 'function') {
            triggerLeadNote(targetNote, '4n', Tone.now(), 0.92);
        } else {
            synth.triggerAttackRelease(targetNote, '4n', Tone.now());
        }
        await new Promise(res => setTimeout(res, 420));
    } finally {
        isPlaying = false;
    }
}

function startTour() {
    const visibleSteps = TOUR_STEPS.filter(step => {
        const el = document.querySelector(step.selector);
        return el && el.offsetParent !== null;
    });
    if (!visibleSteps.length) return;

    const numberedSteps = visibleSteps.map((step, index) => ({
        ...step,
        content: step.content.replace(/<h3>\d+\./, `<h3>${index + 1}.`)
    }));

    currentStep = 0;
    document.getElementById('tour-overlay').style.display = 'block';
    document.getElementById('tour-popover').style.display = 'block';
    document.querySelectorAll('.tour-highlight').forEach(el => el.classList.remove('tour-highlight'));
    showTourStep(currentStep, numberedSteps);
}

function endTour() {
    document.getElementById('tour-overlay').style.display = 'none';
    document.getElementById('tour-popover').style.display = 'none';
    const highlightedEl = document.querySelector('.tour-highlight');
    if (highlightedEl) highlightedEl.classList.remove('tour-highlight');
}

function showTourStep(index, steps) {
    document.querySelectorAll('.tour-highlight').forEach(el => el.classList.remove('tour-highlight'));
    const step = steps[index];
    const targetElement = document.querySelector(step.selector);

    if (!targetElement || targetElement.offsetParent === null) {
        endTour();
        return;
    }

    targetElement.classList.add('tour-highlight');
    targetElement.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });

    const popoverContent = document.getElementById('tour-content');
    popoverContent.innerHTML = step.content;

    const rect = targetElement.getBoundingClientRect();
    const popover = document.getElementById('tour-popover');

    let popoverTop = rect.bottom + 15;
    if (popoverTop + popover.offsetHeight + 10 > window.innerHeight) {
        popoverTop = rect.top - popover.offsetHeight - 15;
    }
    const popoverLeft = rect.left + rect.width / 2 - popover.offsetWidth / 2;

    popover.style.top = `${Math.max(10, popoverTop)}px`;
    popover.style.left = `${Math.max(10, Math.min(popoverLeft, window.innerWidth - popover.offsetWidth - 10))}px`;

    document.getElementById('tour-step-indicator').textContent = `${index + 1} / ${steps.length}`;
    const prevBtn = document.getElementById('tour-prev');
    const nextBtn = document.getElementById('tour-next');

    prevBtn.disabled = index === 0;
    nextBtn.textContent = index === steps.length - 1 ? 'Finalizar' : 'Siguiente';
    prevBtn.onclick = () => { if (index > 0) showTourStep(index - 1, steps); };
    nextBtn.onclick = () => {
        if (index < steps.length - 1) showTourStep(index + 1, steps);
        else endTour();
    };
}
