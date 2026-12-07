#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSyncSeguro } from '../tools/spawn/sync-seguro.mjs';

// El procedimiento vive en SKILL.md y en references/detalle.md (D-07): las comprobaciones leen ambos.
const skill = readFileSync(new URL('../core/skills/execute-plan/SKILL.md', import.meta.url), 'utf8')
  + '\n' + readFileSync(new URL('../core/skills/execute-plan/references/detalle.md', import.meta.url), 'utf8');
const builder = readFileSync(new URL('../core/agents/builder.md', import.meta.url), 'utf8');
const planificador = readFileSync(new URL('../core/skills/plan-change/SKILL.md', import.meta.url), 'utf8');
const plannerCore = readFileSync(new URL('../core/agents/planner.md', import.meta.url), 'utf8');
const builderCore = readFileSync(new URL('../core/agents/builder.md', import.meta.url), 'utf8');
const reglasIdioma = [
  [plannerCore, 'Always respond in the language the user is currently using.', 'switch languages whenever they do.', 'Program output remains Spanish.'],
  [builderCore, 'Respond in the language the user is currently using.', 'switch whenever they do.', 'Messages emitted by commands remain Spanish.'],
];
function validarReglasIdioma(reglas) {
  assert.ok(reglas[0].includes(reglas[1]), 'A6: falta la regla de respuesta en el idioma actual');
  assert.ok(reglas[0].includes(reglas[2]), 'A6: falta la regla para cambiar de idioma');
  assert.ok(reglas[0].includes(reglas[3]), 'A6: falta conservar la salida de programas en español');
}
for (const regla of reglasIdioma) validarReglasIdioma(regla);
assert.throws(
  () => validarReglasIdioma([plannerCore.replace('Always respond in the language the user is currently using.', ''), ...reglasIdioma[0].slice(1)]),
  error => error instanceof assert.AssertionError && error.message.includes('A6: falta la regla de respuesta'),
  'A6: eliminar la regla del planner debe fallar',
);
assert.throws(
  () => validarReglasIdioma([builderCore.replace('Respond in the language the user is currently using.', ''), ...reglasIdioma[1].slice(1)]),
  error => error instanceof assert.AssertionError && error.message.includes('A6: falta la regla de respuesta'),
  'A6: eliminar la regla del builder debe fallar',
);
console.log('ok A6: ambos agentes adaptan sus respuestas al idioma de la persona y las mutaciones negativas fallan');
assert.match(skill, /As soon as a step's check passes, record its evidence in \*Evidence\*[\s\S]*?before starting the next step/,
  'A1: la evidencia debe registrarse al completar y comprobar cada paso, antes del siguiente');
assert.ok(!skill.includes('mark `- [x]`') && !builder.includes('check steps off'),
  'A1: ni la skill ni el builder piden marcar casillas (state.json lleva el avance, D-03)');
assert.ok(skill.includes('the harness records progress in `state.json`') && builder.includes('never tick steps off'),
  'A1: el builder no marca pasos; el harness registra el avance en state.json (D-07)');
assert.ok(skill.includes('Plan: status/repos/checks')
  && skill.includes('`kit run` gates approval')
  && skill.includes('uses repo root')
  && skill.includes('runs Verification/gate, owns status')
  && skill.includes('others guarantee none')
  && skill.includes('Ticket limits to work/Scope')
  && skill.includes('not approval/repos/verification/status'),
'A1: las fuentes de aprobación, repositorios y verificación son explícitas y no se presumen para otros lanzadores');
assert.ok(skill.includes('Ticket limits to work/Scope')
  && skill.includes('not approval/repos/verification/status'),
'A1: ticket y plan tienen fuentes y límites explícitos');
assert.ok(skill.includes('not from harness checkboxes')
  && builder.includes('Follow the `execute-plan` skill, the sole procedure.'),
'A2: done depende del trabajo y comprobación del tramo, no de casillas pendientes del harness');
assert.ok(!skill.includes('rewrite `notes.md`') && !builder.includes('rewrite `notes.md`'),
  'A1: ni la skill ni el builder reescriben notes.md (lo genera el harness)');
assert.match(skill, /If a step has no explicit check, leave it unchecked[\s\S]*?If interrupted or incomplete, leave it unchecked/,
  'A2: pasos sin comprobación o interrumpidos deben quedar pendientes con nota');
assert.match(builder, /never tick steps off or edit \*Scope\* or \*Acceptance\*/,
  'A1: el builder no modifica Scope ni Acceptance');
assert.match(skill, /before starting the next step; do not accumulate evidence until the segment ends/,
  'A1: la skill requiere evidencia visible por paso');
assert.match(planificador, /one explicit check, and its expected result[\s\S]*?`Segment verification:` is additional and never replaces an individual check/,
  'A2/A3: cada paso requiere comprobación propia aunque el tramo tenga verificación');
assert.ok(
  skill.includes('`### Segment N — Story: ...` is a self-contained story')
    && skill.includes('`A#` criteria, TODO items, and *Handoff*'),
  'A4: el formato nuevo guía la ejecución por historia y handoff',
);
assert.ok(
  skill.includes('For older plans, follow their steps and criteria')
    && skill.includes('`tramo-<n>.md`'),
  'A4: los planes antiguos conservan sus pasos y archivo de tramo',
);
console.log('ok A4: contrato nuevo y compatibilidad con el contrato anterior');

const continuidad = [
  ['opt-in keeps one-segment execution by default', 'By default an execution ends when the active segment is complete'],
  ['continuity is limited to the same story', 'never move to another story'],
  ['checkpoint per segment', 'add a checkpoint to *Notes*: files changed, diff summary, check result'],
  ['final or per-segment review when the plan requires it', '`Revisión: por tramo`'],
  ['prior measurement of the same check', 'with no recorded duration for the exact check in an equivalent environment'],
  ['effective limit of twice the duration', 'timeout <2x-segundos>s <comando>'],
  ['second failure for the same cause pauses', 'if the cause returns, pause'],
  ['leaving scope or a user decision pauses', 'Pause too if work must leave scope or needs a user decision'],
  ['minor questions are recorded and work continues', 'Record minor in-scope decisions under `Decisions` and continue'],
  ['the pause leaves a resumable note', 'a resumable note (progress, remaining work, cause)'],
];
for (const [label, phrase] of continuidad) {
  assert.ok(skill.includes(phrase), `A2: la skill debe cubrir ${label}`);
}
assert.ok(builder.includes('continuity: continuous') && skill.includes('never move to another story'),
  'A2: el builder permite continuidad solo dentro de la historia aprobada');
assert.ok(skill.includes('checkpoint to *Notes*: files changed') && builder.includes('Do not commit between segments'),
  'A2: la skill exige checkpoint y el builder conserva la prohibición de commits');
assert.ok(skill.includes('fails twice for the same cause') && skill.includes('more than twice its measured duration'),
  'A2: la skill detiene el avance en segunda falla o timeout');
assert.ok(builder.includes('update `segment:`') && builder.includes('add minor decisions to *Decisions*'),
  'A2: el builder autoriza los cambios de tramo y decisiones necesarios, solo en continuidad');
assert.ok(skill.includes('when pausing set `status: partial`') && skill.includes('reapproves before resumption'),
  'A2: la pausa queda parcial y la reanudación requiere aprobación del planner');
assert.ok(skill.includes('when pausing set `status: partial`') && skill.includes('Plans without continuity keep their existing procedure'),
  'A2: la skill alinea estados y conserva compatibilidad de planes antiguos');
assert.ok(skill.includes('For older plans, follow their steps and criteria'),
  'A2: los planes antiguos conservan el procedimiento existente');
console.log(`ok A2: ${continuidad.length + 7} condiciones del modo continuo y compatibilidad verificadas`);

const decisionesA5 = [
  ['skill: buscar decisions.md', skill, "search `decisions.md` (without it, `Resuelto:`"],
  ['skill: nuevas filas', skill, 'add decisions as new rows there instead'],
  ['skill: aplicar solo activas', skill, 'apply it if `active`'],
  ['builder: filas de decisions.md', builder, 'Add decisions as rows in `decisions.md`'],
  ['builder: citar IDs en retornos', builder, 'cite `D-NN` in your return'],
];
function validarDecisionesA5(texto, frase, etiqueta) {
  assert.ok(texto.includes(frase), `A5: falta ${etiqueta}: ${frase}`);
}
for (const [etiqueta, texto, frase] of decisionesA5) {
  validarDecisionesA5(texto, frase, etiqueta);
  assert.throws(
    () => validarDecisionesA5(texto.replace(frase, ''), frase, etiqueta),
    error => error instanceof assert.AssertionError && error.message.includes(frase),
    `A5: quitar "${frase}" debe fallar`,
  );
}
console.log(`ok A5: ${decisionesA5.length} frases de decisions.md presentes y mutaciones detectadas`);

const etiquetasRetorno = [
  ['JSON template', '{"ticket":"<ticket or plan path>","status":"done|blocked","reason":null|"AMBIGUOUS"|"OUT_OF_SCOPE"|"ENV"|"TEST_FAIL"|"DESIGN","note":"<one line, 300 characters>"}'],
  ['one JSON line first', 'starts with one JSON line'],
  ['reason null only with done', '`reason` is `null` only with `done`'],
  ['note without line breaks', 'No line breaks.'],
  ['first line rule', 'Your first line is the JSON return'],
];
for (const [label, frase] of etiquetasRetorno) {
  assert.ok(builder.includes(frase), `A5: el retorno del builder debe incluir ${label}`);
}
console.log(`ok A5: ${etiquetasRetorno.length} etiquetas del retorno JSON en builder.md`);

const proporcionales = [
  "Test only what you created or modified and its direct dependents: for each A#, the happy path and that criterion's edges.",
  'At most one regression test per bug.',
  'Every test exercises the real product; a fixture may feed it but never replaces or rewrites what is under test.',
  "While building, run only the tests related to the diff (import graph or the runner's related-tests option; otherwise the test files covering the changed paths). The final gate runs the full suite.",
  'This never narrows a declared command: Check, Segment verification:, and Verification run exactly as written.',
];
function validarPruebasProporcionales(text) {
  const start = text.indexOf('## Proportional tests');
  assert.ok(start >= 0, 'A2: la skill debe tener la sección ## Proportional tests');
  const end = text.indexOf('\n## ', start + 1);
  const section = text.slice(start, end === -1 ? undefined : end);
  for (const frase of proporcionales) {
    assert.ok(section.includes(frase), `A2: falta en Proportional tests la regla: ${frase}`);
  }
}
validarPruebasProporcionales(skill);
for (const frase of proporcionales) {
  const mutada = skill.replace(frase, '');
  assert.notEqual(mutada, skill, `A2: no se encontró la regla para mutar: ${frase}`);
  assert.throws(
    () => validarPruebasProporcionales(mutada),
    error => error instanceof assert.AssertionError && error.message.includes(frase),
    `A2: quitar la regla "${frase}" debe fallar`,
  );
}
console.log(`ok A2 pruebas proporcionales: ${proporcionales.length} reglas y ${proporcionales.length} mutaciones negativas detectadas`);

const a5 = [
  ['real dependencies', 'identify the real dependencies', 'real dependencies'],
  ['external dependencies and their reason', 'External — <system, tool, requirement, or external contract needed and reason>', 'including external dependencies beyond the segments and their reasons'],
  ['contracts to preserve', 'Contracts to keep:', 'contracts to preserve'],
  ['paths likely to change', 'Paths likely to change:', 'paths likely to change'],
  ['path a test may move or archive, and the test to update', 'say whether it can move or be archived and which test must be updated', 'whether the path may move or be archived and which test must be updated'],
  ['concrete example of the expected result', 'Concrete example of the expected result:', 'a concrete example of the expected result'],
];
const templateStart = planificador.indexOf('```markdown\n', planificador.indexOf('## Steps'));
const templateEnd = planificador.indexOf('\n```', templateStart);
const reviewStart = planificador.indexOf('## Before Requesting Approval');
const reviewEnd = planificador.indexOf('\nIf the builder returns', reviewStart);
assert.ok(templateStart >= 0 && templateEnd > templateStart, 'A5: falta la plantilla de historia');
assert.ok(reviewStart >= 0 && reviewEnd > reviewStart, 'A5: falta la revisión previa a aprobación');

function validarA5(text) {
  const start = text.indexOf('```markdown\n', text.indexOf('## Steps'));
  const end = text.indexOf('\n```', start);
  const template = text.slice(start, end).toLowerCase();
  const review = text.slice(text.indexOf('## Before Requesting Approval'), text.indexOf('\nIf the builder returns')).toLowerCase();
  assert.ok(template.includes('"not applicable"'), 'A5: la plantilla debe permitir "Not applicable"');
  assert.ok(review.includes('“not applicable”'), 'A5: la revisión previa debe permitir «No aplica»');
  for (const [label, templatePhrase, reviewPhrase] of a5) {
    assert.ok(template.includes(templatePhrase.toLowerCase()), 'A5: falta en plantilla "' + label + '"');
    assert.ok(review.includes(reviewPhrase), 'A5: falta en revisión previa "' + label + '"');
  }
}

function quitarEnSeccion(text, startMarker, endMarker, phrase) {
  const start = text.indexOf(startMarker);
  const end = text.indexOf(endMarker, start);
  const section = text.slice(start, end);
  assert.ok(section.toLowerCase().includes(phrase.toLowerCase()), 'A5: no se encontró "' + phrase + '" para mutar');
  return text.slice(0, start) + section.replace(phrase, '') + text.slice(end);
}

validarA5(planificador);
for (const [label, templatePhrase, reviewPhrase] of a5) {
  const withoutTemplateRequirement = quitarEnSeccion(planificador, '## Steps', '\n## Evidence', templatePhrase);
  assert.throws(
    () => validarA5(withoutTemplateRequirement),
    error => error instanceof assert.AssertionError && error.message.includes('A5: falta en plantilla "' + label + '"'),
    'A5: quitar ' + label + ' de la plantilla debe fallar por ese requisito',
  );
  const withoutReviewRequirement = quitarEnSeccion(planificador, '## Before Requesting Approval', '\nIf the builder returns', reviewPhrase);
  assert.throws(
    () => validarA5(withoutReviewRequirement),
    error => error instanceof assert.AssertionError && error.message.includes('A5: falta en revisión previa "' + label + '"'),
    'A5: quitar ' + label + ' de la revisión debe fallar por ese requisito',
  );
}
console.log('ok A5: plantilla y revisión exigen dependencias externas, contratos, rutas y ejemplo; 12 mutaciones negativas detectadas');

function validarRegistroA2({ plan, paso, prefijoNota }) {
  const lines = plan.split(/\r?\n/);
  const step = lines.find(line => /^- \[[ x]\] /.test(line) && line.slice(6).startsWith(paso));
  assert.ok(step, `A2: debe existir ${paso}`);
  assert.match(step, /^- \[ \] /, `A2: ${paso} debe quedar sin marcar`);
  const notesStart = lines.indexOf('## Notes');
  assert.notEqual(notesStart, -1, 'A2: debe existir la sección Notes');
  const notes = lines.slice(notesStart + 1).filter(line => line.trim().replace(/^- /, '').startsWith(prefijoNota));
  assert.equal(notes.length, 1, `A2: ${paso} debe tener una sola nota retomable`);
  assert.ok(!notes[0].includes('\n'), `A2: la nota de ${paso} debe ocupar una sola línea`);
}

const fixtures = [
  {
  archivo: 'a2-no-check.json',
    paso: 'Señal del paso 5',
    prefijoNota: 'Paso 5: quedó pendiente porque no tiene una comprobación asignada;',
    salida: 'A2 sin comprobación',
    requiere: [
      'COMPROBADO paso=1 estado=0000',
      'COMPROBADO paso=2 estado=1000',
      'COMPROBADO paso=3 estado=1100',
      'COMPROBADO paso=4 estado=1110',
      'FINAL estado=1111 paso5=pendiente',
    ],
  },
  {
    archivo: 'a2-interrupted.json',
    paso: 'Procesar el registro de entrada',
    prefijoNota: 'El paso se interrumpió con salida parcial',
    salida: 'A2 interrumpido',
    requiere: [
      'Interrupción recibida; la comprobación termina con código 130.',
      'casilla=pendiente',
      'salida=fase=procesamiento parcial',
      'operacion_iniciada=true',
      'interrupcion_solicitada=true',
    ],
  },
];
for (const fixture of fixtures) {
  const registro = JSON.parse(readFileSync(new URL(`./review-plan/fixtures/${fixture.archivo}`, import.meta.url), 'utf8'));
  assert.match(registro.procedencia, /^observación real independiente;/, `${fixture.salida}: falta procedencia de ejecución real`);
  assert.ok(registro.fuente && registro.observaciones.length > 0, `${fixture.salida}: falta fuente u observaciones`);
  for (const observacion of fixture.requiere) {
    assert.ok(registro.observaciones.some(line => line.includes(observacion)), `${fixture.salida}: falta observación ${observacion}`);
  }
  // El registro real se grabó con «## Notas»; se traduce el encabezado en memoria (el dato no cambia).
  validarRegistroA2({ plan: registro.plan.replace(/^## Notas$/m, '## Notes'), paso: fixture.paso, prefijoNota: fixture.prefijoNota });
  console.log(`registro real ${fixture.salida}: casilla pendiente y nota de una línea validadas; no vuelve a ejecutar el modelo`);

  const mutado = registro.plan.replace('- [ ] ', '- [x] ');
  assert.notEqual(mutado, registro.plan, `${fixture.salida}: no se encontró casilla pendiente para mutar`);
  assert.throws(
    () => validarRegistroA2({ plan: mutado, paso: fixture.paso, prefijoNota: fixture.prefijoNota }),
    error => error instanceof assert.AssertionError && error.message.includes('debe quedar sin marcar'),
    `${fixture.salida}: marcar anticipadamente debe fallar`,
  );
  console.log(`registro real ${fixture.salida}: mutación de casilla rechazada`);
}

const matches = [...skill.matchAll(/```bash pendientes-plan\n([\s\S]*?)\n```/g)];
assert.equal(matches.length, 1, 'debe existir exactamente un bloque canónico bash pendientes-plan');
const block = matches[0][1];
const cases = [
  { id: 'A1', content: '- [x] hecho\n  - [ ] ejemplo en evidencia\n', status: 0, stdout: '0\n' },
  { id: 'A2', content: '- [ ] pendiente uno\n- [x] completo\n  - [ ] checkbox indentado\n- [ ] pendiente dos\n', status: 0, stdout: '2\n' },
  { id: 'A3', missing: true, nonzero: true },
];

const dir = mkdtempSync(join(tmpdir(), 'builder-contract-'));
try {
  function run(script, file) {
    const scriptPath = join(dir, 'pendientes.sh');
    writeFileSync(scriptPath, script);
    return spawnSyncSeguro('bash', ['-e', scriptPath, file], { encoding: 'utf8' });
  }
  function evaluateCases(items, script = block) {
    if (!Array.isArray(items) || items.length === 0) throw new Error('lista de casos vacía');
    return items.map(item => {
      const file = join(dir, `${item.id}.md`);
      if (!item.missing) writeFileSync(file, item.content);
      const result = run(script, file);
      assert.equal(result.error, undefined, `${item.id}: error al iniciar bash: ${result.error}`);
      assert.equal(result.signal, null, `${item.id}: bash terminó por señal ${result.signal}`);
      assert.notEqual(result.status, null, `${item.id}: bash no produjo código de salida`);
      if (item.nonzero) assert.notEqual(result.status, 0, `${item.id}: ruta ilegible no debe producir éxito`);
      else assert.equal(result.status, item.status, `${item.id}: exit inesperado (${result.status}): ${result.stderr}`);
      if (item.stdout !== undefined) assert.equal(result.stdout, item.stdout, `${item.id}: stdout inesperado`);
      return result;
    });
  }

  evaluateCases(cases);
  for (const item of cases) console.log(`ok ${item.id}`);
  assert.throws(() => evaluateCases([], block), /lista de casos vacía/, 'A5: un evaluador vacío debe fallar explícitamente');
  console.log('ok A5');

  const mutated = block.replace(/awk '[\s\S]*?' "\$1"/, `grep -c '^- \\[ \\]' "$1"`);
  assert.notEqual(mutated, block, 'no se encontró el evaluador awk para aplicar mutación de sensibilidad');
  assert.throws(
    () => evaluateCases([cases[0]], mutated),
    error => error instanceof assert.AssertionError && /A1: exit inesperado/.test(error.message),
    'A4: el mismo evaluador debe rechazar el mutante por exit inesperado de A1',
  );
  console.log('ok A4');
} finally {
  rmSync(dir, { recursive: true, force: true });
}

// plan-corto: A3 topes sin parada previa a medir, A4 cambio pequeño con 120 líneas, A5 Comprobación rápida por tramo.
const condicion4 = '4. No data or schema, migrations, access/identity/security, money or financial calculations, API contracts, routes or user flows, concurrency, dependencies or lockfiles, Dockerfile/compose/`verify`, or deployment.';
function exigirA4(texto) {
  assert.ok(texto.includes(condicion4), 'A4: la condición 4 del cambio pequeño debe quedar literal');
  assert.ok(texto.includes('120 diff lines') && texto.includes('tests excluded, capped at 150'), 'A4: el cambio pequeño admite 120 diff lines y pruebas con tope propio');
  assert.ok(texto.includes('new behavior only if a test covers it and passes in `Comprobación rápida`'), 'A4: el comportamiento nuevo exige una prueba que pase en la Comprobación rápida');
  assert.ok(texto.includes('**Gate 2:**'), 'A4: Gate 2 se mantiene');
}
exigirA4(plannerCore);
assert.throws(() => exigirA4(plannerCore.replace(condicion4, '4. Otra cosa.')), error => error instanceof assert.AssertionError && error.message.includes('A4: la condición 4'));
assert.throws(() => exigirA4(plannerCore.replace('120 diff lines', '30 diff lines')), error => error instanceof assert.AssertionError && error.message.includes('A4: el cambio pequeño'));
console.log('ok A4: condición 4 literal, 120 diff lines y Gate 2; 2 mutaciones negativas detectadas');

const topes = '3 minutes (Comprobación rápida, level 1) or 10 minutes (Verification, levels 2–3), and record the real duration';
const sinParada = 'pause before running it with `motivo=verify`';
function exigirA3(texto) {
  assert.ok(texto.includes(topes), 'A3: sin duración previa el tope es 3 o 10 minutos y se anota la real');
  assert.ok(!texto.includes(sinParada), 'A3: no debe haber parada antes de medir');
  assert.ok(texto.includes('with one, twice that') && texto.includes('timeout <2x-segundos>s <comando>'), 'A3: con duración previa sigue el doble');
}
exigirA3(skill);
assert.throws(() => exigirA3(skill.replace(topes, 'cap it')), error => error instanceof assert.AssertionError && error.message.includes('A3: sin duración'));
assert.throws(() => exigirA3(`${skill}\n${sinParada}`), error => error instanceof assert.AssertionError && error.message.includes('A3: no debe haber parada'));

const cierreTramo = "at each segment's close, run the `Comprobación rápida`";
function exigirA5(texto) {
  assert.ok(texto.includes(cierreTramo), 'A5: el builder corre la Comprobación rápida al cerrar cada tramo');
  assert.ok(texto.includes('Siempre se agrega. Sin esa línea el plan usa `verify`.') && texto.includes('menos de 60 s'), 'A5: prepare-project agrega siempre la línea, con menos de 60 s');
}
const prepare = readFileSync(new URL('../core/skills/prepare-project/SKILL.md', import.meta.url), 'utf8');
exigirA5(skill + prepare);
assert.throws(() => exigirA5(skill.replace(cierreTramo, '') + prepare), error => error instanceof assert.AssertionError && error.message.includes('A5: el builder'));
assert.throws(() => exigirA5(skill + prepare.replace('Siempre se agrega. ', '')), error => error instanceof assert.AssertionError && error.message.includes('A5: prepare-project'));
console.log('ok A3: topes de 3 y 10 minutos sin parada previa; ok A5: Comprobación rápida al cerrar tramo y prepare-project siempre la agrega; mutaciones negativas detectadas');

// Tramo 6 (A3, A4, A5): condiciones nuevas; cada una debe fallar antes de su cambio.
const detalleRef = readFileSync(new URL('../core/skills/execute-plan/references/detalle.md', import.meta.url), 'utf8');
const skillMd = readFileSync(new URL('../core/skills/execute-plan/SKILL.md', import.meta.url), 'utf8');
const ticketRef = readFileSync(new URL('../core/skills/plan-change/references/ticket.md', import.meta.url), 'utf8');
const evaluacion = readFileSync(new URL('../docs/evaluaciones/constructor.md', import.meta.url), 'utf8');
const prompts = readFileSync(new URL('../tools/run/prompts.mjs', import.meta.url), 'utf8');
function tablasBienFormadas(texto) {
  const bloques = [];
  let actual = [];
  for (const linea of texto.split('\n')) {
    if (linea.startsWith('|')) actual.push(linea);
    else if (actual.length) { bloques.push(actual); actual = []; }
  }
  if (actual.length) bloques.push(actual);
  return bloques.every(bloque => {
    const celdas = bloque.map(linea => linea.split('|').length);
    return celdas.every(n => n === celdas[0]);
  });
}
const condicionesTramo6 = [
  ['A3: el modo ticket prevalece sobre leer o escribir el plan y bloquea solo sin garantía de aprobación y verificación', detalleRef.includes("In ticket mode, this section prevails over the rules that require reading or writing the plan (`status: in progress`, `kit-nota`, the decisions registry, Evidence, Notes): those are never read or written, and evidence and notes go to `tickets/`. Block with `blocked`, `ENV` only when the launcher gives no guarantee of approval and verification.")],
  ['A3: el prompt de kit run declara la garantía de aprobación y verificación', prompts.includes('it gates approval, runs Verification')],
  ['A3: sin continuidad, status done al completar el tramo activo', detalleRef.includes('Without `continuity: continuous`, completing the active segment sets `status: done`, even if later segments remain; with `continuity: continuous`, this rule does not apply.')],
  ['A3: el ticket copia literalmente el comando de cada criterio', ticketRef.includes("Copy each criterion's command literally from the plan into `Acceptance`")],
  ['A4: Falla antes se corre antes de cambiar, se registra en Notes y solo bloquea sin registro previo de fallo', detalleRef.includes("If a line declares `Falla antes`, run that command before changing anything and record its output in *Notes* (ticket mode: `tickets/notes.md`), never in *Evidence*. If it passes and Notes has no earlier record of that command failing, return `blocked`, `AMBIGUOUS`; with that record (relaunch or resume), continue.")],
  ['A4: la edición de archivos no nombra una herramienta concreta', detalleRef.includes("Edit files with the harness's file-editing tool.") && !detalleRef.includes('Edit files with `edit`')],
  ['A4: SKILL.md remite a detalle cuando hay una línea Falla antes', skillMd.includes('a `Falla antes` line')],
  ['A5: herramientas Claude Code, Codex y Pi', evaluacion.includes('Herramientas: Claude Code, Codex y Pi')],
  ['A5: el registro por intento incluye la herramienta', evaluacion.includes('versión de contrato; herramienta; modelo y esfuerzo efectivos')],
  ['A5: la tabla de resultados incluye la columna Herramienta', evaluacion.includes('| Contrato | Caso | Intento | Herramienta | Modelo/esfuerzo |')],
  ['A5: no queda el término no_intentado', !evaluacion.includes('no_intentado')],
  ['A5: lo no intentado va en note del retorno', evaluacion.includes('lo no intentado en `note`')],
  ['A5: niveles y costos, con «no medido» para lo no medido', evaluacion.includes('Niveles:') && evaluacion.includes('Costos:') && evaluacion.includes('«no medido»')],
  ['A5: denominadores, límites y presupuesto', evaluacion.includes('Denominadores:') && evaluacion.includes('Límites y presupuesto:') && evaluacion.includes('sin presupuesto autorizado, no se ejecuta inferencia')],
  ['A5: resultados reales, estáticos y ausentes distinguidos', evaluacion.includes('Distinguir resultados reales, estáticos y ausentes')],
  ['A5: vocabulario done/blocked en el protocolo', !evaluacion.includes('COMPLETADO') && !evaluacion.includes('PAUSA') && evaluacion.includes('`done`') && evaluacion.includes('`blocked`')],
  ['A5: tablas bien formadas', tablasBienFormadas(evaluacion)],
];
const fallosTramo6 = condicionesTramo6.filter(([, ok]) => !ok).map(([etiqueta]) => etiqueta);
assert.deepEqual(fallosTramo6, [], `tramo 6: condiciones sin cumplir: ${fallosTramo6.join(' | ')}`);
console.log(`ok A3-A5: ${condicionesTramo6.length} condiciones del tramo 6 verificadas`);

// Segmento 2 (A3): el builder avisa cada paso con kit-nota; no lo usa en modo ticket; avance.md queda ignorado en git.
const skillAviso = readFileSync(new URL('../core/skills/execute-plan/SKILL.md', import.meta.url), 'utf8');
const gitignoreAviso = readFileSync(new URL('../.gitignore', import.meta.url), 'utf8').split('\n');
const avisosPaso = [
  ['SKILL.md: start antes del paso', skillAviso.includes('`node scripts/kit-nota.mjs <plan> start <n>`')],
  ['SKILL.md: done al pasar la comprobación', skillAviso.includes('`done <n>`')],
  ['SKILL.md: un fallo de kit-nota no detiene el trabajo', skillAviso.includes('a kit-nota failure never stops the work')],
  ['detalle: el modo ticket no usa kit-nota', detalleRef.includes('In ticket mode, do not use `kit-nota` for step reports')],
  ['.gitignore: changes/*/avance.md ignorado', gitignoreAviso.includes('changes/*/avance.md')],
];
const fallosAviso = avisosPaso.filter(([, ok]) => !ok).map(([etiqueta]) => etiqueta);
assert.deepEqual(fallosAviso, [], `A3 avisos por paso: condiciones sin cumplir: ${fallosAviso.join(' | ')}`);
console.log(`ok A3 avisos por paso: ${avisosPaso.length} condiciones verificadas`);
