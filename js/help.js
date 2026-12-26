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

        <h2>4. Resoluciones Blues (11 Fórmulas: 7 Mayores · 4 Menores · Tiempos 1–4)</h2>
        <ul>
            <li><strong>7 Resoluciones Mayores:</strong> <em>Resolución de #2</em> (<code>#2–3–1</code>), <em>de ♭3</em> (<code>♭3–2–1</code>), <em>de 4</em> (<code>4–#2–3–1</code>), <em>de #4</em> (<code>3–4–#4–5–#2–3–1</code>), <em>de ♭5</em> (<code>♭5–4–#2–3–1</code>), <em>de ♭7 v1</em> (<code>♭7–5</code>) y <em>de ♭7 v2</em> (<code>♭7–6–5</code>).</li>
            <li><strong>4 Resoluciones Menores:</strong> <em>Resolución de 2</em> (<code>2–♭3–1</code>), <em>de ♭5</em> (<code>♭5–5–♭3</code>), <em>de ♭7</em> (<code>♭7–6–5–♭3</code>) y <em>de 6</em> (<code>6–♭7–♭3</code>).</li>
            <li><strong>Aplicación Universal y Rotación Guiada en Tiempos 1, 2, 3 y 4:</strong> Cada resolución muestra su nombre y fórmula exacta, funciona sobre <strong>cualquier tipo de acorde</strong>, alumbra cada nota en tiempo real en el pentagrama y en <strong>Piano / Guitarra / Requinto</strong>, y acomoda automáticamente la notación (con anacrusa). En <strong>Práctica Guiada (Paso D)</strong> rota automáticamente <strong>4 repeticiones por cada tiempo (1–4), grado objetivo y resolución</strong> antes de avanzar al siguiente sub-tema, e integra 100 % en <strong>Repertorio</strong> y <strong>Oído</strong>.</li>
        </ul>

        <h2>5. Metodología Bebop (12 Lecciones · 55 Sub-temas)</h2>
        <ul>
            <li><strong>Notas de Paso (L1–L2):</strong> 1 nota extra desde tónica (<code>8–7–♭7</code> en Dominante; <code>6–♭6–5</code> en Mayor/Menor) y normas completas para iniciar en cualquier grado: Pares (0 o 2 extras) e Impares (1 o 3 extras).</li>
            <li><strong>Rutina Diatónica (L3) y Escalas 6+°7 (L4):</strong> Terceras, Tríadas en Tresillos, Cuatríadas I–VII, CB a contratiempo + Tresillo, Pivoting diatónico, frases ii–V–I y las 4 escalas de 8 sonidos (<code>I6+VII°7</code>, <code>Im6+VII°7</code>, <code>I7+II°7</code>, <code>I7♭5+II°7</code>).</li>
            <li><strong>4 Normas (L5), Pivoting e Importante Menor (L6):</strong> Cuatríadas y tresillos reales, cambio de octava (<em>Pivoting</em>), superposición del <strong>Importante Menor (<code>Vm7</code> sobre <code>V7</code>)</strong> y del arpegio <code>♭VIIΔ7</code> resolviendo a I.</li>
            <li><strong>Disminuido sobre la 3.ª (L7) y Finales V7→I (L8):</strong> Las 4 inversiones de <code>°7</code> (desde 3.ª, 5.ª, ♭7 y ♭9) + <code>Imp. Menor + °7↓</code> resolviendo por semitono a I; Esquemas V7→I (con <strong>ligado de prolongación</strong> en Esquema 2) y Finales #1 y #2 en contratiempo <code>1&amp;</code> y <code>3&amp;</code>.</li>
            <li><strong>Familia de 4 Dominantes, Tritono y Frases 5–4–3–2 (L9):</strong> Las 3 familias disminuidas (<code>C°7, C♯°7, D°7</code>), sustitución tritonal (<code>V7 ↔ ♭II7 → I</code>) y frases conectadas hacia I.</li>
            <li><strong>Extensión Bebop (L10) y Movimiento Perpetuo / Enlaces Simétricos (L11–L12):</strong> <em>Deflexión en la 5.ª</em>, extensión desde <code>♭7</code> (<code>♭VIIΔ9</code>), <em>Encierros</em>, <em>Giros (Turns)</em> y <em>Spins</em>, <strong>Movimiento Perpetuo</strong> (<code>ii7 → V7♭9</code> por ciclo de 4.ªs), <strong>Calistenia Bebop</strong> e injertos de <strong>Disminuida ST (<code>V7♭9</code>)</strong> y <strong>Tonos Enteros (<code>V7♯5</code>)</strong>.</li>
        </ul>

        <h2>6. Repertorio, Solos Orgánicos, Lead Sheet, Swing Feel y MIDI</h2>
        <ul>
            <li><strong>Solos Orgánicos Compás a Compás:</strong> El generador conecta cada compás con el siguiente mediante seguimiento continuo de registro (octavación inteligente), conducción de voces por semitono/tono (<code>±1/±2</code> st) en la barra de compás y respiración natural cada 4 compases.</li>
            <li><strong>Lead Sheet Sincronizado y Paso a Paso:</strong> Partitura real (4 compases/sistema en PC, 2 compases grandes en celular) con nombre de nota, intervalo debajo sin solapar, tiempos <code>1 2 3 4</code>, barras de repetición (<code>||: :||</code>), casillas (<code>1. / 2.</code>), cursor en tiempo real, <strong>Contador Visual de Tiempos</strong> (Tiempo 1 destacado) y avance manual <strong>⏮ Nota / Nota ⏭</strong>.</li>
            <li><strong>Modo 1 SÍ / 1 NO (y Viceversa), Fantasma, Swing y MIDI:</strong> La 1.ª vuelta suena completa; la 2.ª alterna compases pares/impares; la 3.ª invierte. Incluye <strong>👻 Fantasma</strong>, <strong>Swing Feel (50% · 60% · 66%)</strong>, <strong>Bucle A–B</strong> con <code>+5 BPM</code>, regeneración de frases (<code>🎲 F1, F2...</code>), cadencias <strong>ii–V–I en 12 tonos</strong> y exportación <strong>PDF</strong> y <strong>MIDI (.mid)</strong>.</li>
        </ul>

        <h2>7. Piano, Mástil de Guitarra / Requinto, Oído Acumulativo y Pantalla Completa</h2>
        <ul>
            <li><strong>Visualizador Unificado (Octava Exacta):</strong> Alterna entre <strong>🎹 Piano (C3–C6)</strong>, <strong>🎸 Guitarra (E–A–D–G–B–E)</strong>, <strong>🎸 Requinto (A–D–G–C–E–A, transpositor +5 st / 4.ª justa arriba)</strong> o <strong>Ambos</strong>. Organizado en <strong>5 Zonas del mástil</strong> con digitación ergonómica (<code>1–4</code>) y cuerda al aire opcional; al tocar una tecla o traste alumbra la altura exacta en el pentagrama.</li>
            <li><strong>Oído Estrictamente Acumulativo:</strong> En Práctica Guiada evalúa únicamente lo estudiado hasta tu lección actual (Escalas, Combinaciones, Aproximaciones, Resoluciones Blues y los 12 niveles Bebop) y suma contenidos conforme avanzas.</li>
            <li><strong>Pantalla Completa y Progreso/DOFA:</strong> Botón <strong>⛶ Pantalla Completa</strong> en escritorio; en celular se activa automáticamente al dar Play y sale al pulsar Detener o <strong>✕ Salir</strong>. Revisa tu avance, gamificación, gráficos y <strong>Matriz DOFA</strong> en cualquier momento.</li>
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
