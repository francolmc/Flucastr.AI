#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { checkDecisions } from '../tools/check/decisiones.mjs';
import { analizarCobertura, tieneCobertura } from '../tools/check/cobertura.mjs';
import { avisoFormato3Tickets, avisosDeTickets } from '../tools/check/tickets.mjs';

const HELP = `Uso: node scripts/review-plan.mjs <plan.md>

Lee un plan Markdown e imprime un aviso por línea y motivo. No modifica archivos.
Revisa ## Steps y sus tramos ### Segment N. Los archivos se declaran en «Files:»;
documentos Markdown y rutas de pruebas no cuentan como archivos de producto.
Los pasos deben nombrar una ruta y una comprobación (comando entre acentos graves
o «Check:»). Las pantallas se detectan con «pantalla(s):» o con los nombres
de F13: acceso, saldo inicial y resumen. Las capas explícitas son interfaz/UI/web,
API y datos/base de datos. Son heurísticas textuales, no un análisis semántico.
En historias «### Segment N — Story:» también comprueba los campos de la plantilla y
Segment verification: que cubra cada A# de su tramo, que tenga comando y level,
que level 2 solo esté en el último tramo de la historia, que level 3 solo esté en el
último tramo del plan, que level 1 no use marcas de servicio (docker, compose,
VERIFY_RAPIDO, ./verify, playwright, e2e, psql, redis, localhost) y que dos A# no
mezclen unidades (archivos de producto disjuntos en sus TODO).
Los planes antiguos sin ese encabezado mantienen las comprobaciones anteriores y
añaden una nota «nota: formato anterior» en stderr (salida 0 si no hay avisos).
Con dos o más tramos en ## Steps y sin «continuity: continuous», avisa una vez.
Falsos positivos conocidos: A# que no comparten archivo por diseño (documentación
frente a código), archivos raíz sin «/» que no se ven, «level» en prosa dentro de la
línea de verificación. Revisar un tramo suelto lo trata como último del plan.
Con «format: 2» en el frontmatter (o en el plan.md vecino de un tramo-N.md), cada historia
solo exige Files, Segment verification, TODO y A# con un comando entre acentos graves y un resultado esperado («expect», «espera» o «esperado»), o «revisión manual»; no valida el binario;
Goal, Scope, Verification y Steps siguen siendo del plan. Sin la marca no cambia nada.
Con tickets/ junto al plan (ticket-<n>.md por tramo): avisa si un «check with» del tramo N
no está copiado literal en el ## Acceptance de tickets/ticket-N.md, o si un A# no tiene
«check with». Sin tickets/, o sin ticket del tramo, no cambia nada. Con «format: 3» y
tickets/, avisa que aún no cierra el modo ticket (D-03).
El límite de tamaño es 8192 bytes UTF-8 por archivo de plan/tramo y el máximo son
3 tramos por plan. Una línea «Excepción de tamaño: <razón>» con razón no vacía sube el
tope de tamaño a 12288 bytes y anula el aviso de tramos; sin razón, no cuenta.
Con «format: 3» el plan usa ## Tickets (tabla id | objetivo | depende de | A#) y no
tiene ## Steps. Un archivo «ticket-*.md» se revisa con 2048 bytes, ≤ 3 archivos en
«Files you may edit» y ≤ 3 comprobaciones en «Acceptance».
Si hay decisions.md junto al plan, también revisa las decisiones citadas (IDs D-NN;
avisos «decisiones:»; formato en records.md). Sin decisions.md solo avisa si el plan cita un ID.
Con «cobertura: 1» en el frontmatter revisa Request y Coverage (avisos «cobertura:») y
escribe en stderr una línea «nota: cobertura» con los totales; los enlaces a tramo-N.md
en líneas «done» no cuentan para el tope de 3 tramos (formato en references/cobertura.md).`;

const productPath = (value) => !/\.md\b/i.test(value) && !/(^|\/)(test|tests|pruebas|spec|specs)(\/|$)/i.test(value);
const routeTokens = (text) => [...text.matchAll(/(?:^|[\s`(])((?:\.?\/?[\w@.-]+\/)+[\w@.-]*\/?)(?=$|[\s`,;)])/gm)].map((m) => m[1]);
// La detección de A# también necesita archivos de raíz, sin alterar la heurística de tamaño.
const criterionPaths = (text) => [...new Set([
  ...routeTokens(text),
  ...[...text.matchAll(/(?:^|[\s`(])([\w@-]+(?:\.[\w-]+)+)(?=$|[\s`,;:)])/gm)].map((m) => m[1]),
  // A4: un número de paso «1.1» no es una ruta.
])].filter((ruta) => !/^\d+(?:\.\d+)+$/.test(ruta));
const SERVICE_MARKERS = /docker|compose|VERIFY_RAPIDO|\.\/verify|playwright|e2e|psql|redis|localhost/i;
const COMMAND_RE = /^(?:node|npm|pnpm|yarn|bun|deno|bash|sh|git|curl|wget|python(?:3)?|pytest|vitest|playwright|docker|make|cargo|go|tsc|eslint|prettier)\b|^\.\/(?:verify|scripts\/\S+|node_modules\/\.bin\/\S+)/i;
const frontmatterFormat = (source) => {
  const lines = source.split(/\r?\n/);
  if (lines[0]?.trim() !== '---') return null;
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === '---');
  if (end < 0) return null;
  return lines.slice(1, end).find((line) => /^format\s*:/.test(line.trim()))?.split(':')[1].trim() ?? null;
};
const frontmatterValue = (source, key) => {
  const lines = source.split(/\r?\n/);
  if (lines[0]?.trim() !== '---') return null;
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === '---');
  if (end < 0) return null;
  return lines.slice(1, end).find((line) => new RegExp(`^${key}\\s*:`).test(line.trim()))?.split(':').slice(1).join(':').replace(/\s+#.*$/, '').trim() ?? null;
};
const planDeCodigo = async (file, source) => {
  if (frontmatterValue(source, 'type') === 'code') return { code: true, source };
  if (!/^tramo-\d+\.md$/i.test(path.basename(file))) return { code: false, source };
  const plan = await readFile(path.join(path.dirname(file), 'plan.md'), 'utf8').catch(() => '');
  return { code: frontmatterValue(plan, 'type') === 'code', source: plan };
};
// «format: 2» en el frontmatter; un tramo-N.md hereda la marca de su plan.md vecino.
const formatoCorto = async (file, source) => {
  if (frontmatterFormat(source) === '2') return true;
  if (!/^tramo-\d+\.md$/i.test(path.basename(file))) return false;
  const plan = await readFile(path.join(path.dirname(file), 'plan.md'), 'utf8').catch(() => '');
  return frontmatterFormat(plan) === '2';
};

// D-03: sin razón, tope 8192 bytes; con «Excepción de tamaño: <razón>», tope 12288.
// El tope de tamaño mide lo que escribe el planner: ## Evidence y ## Notes los llena el builder durante la ejecución.
const writtenByPlanner = (source) => {
  let skip = false;
  return source.split(/\r?\n/).filter((line) => {
    if (/^##\s+/.test(line)) skip = /^##\s+(?:Evidence|Notes)\s*$/i.test(line);
    return !skip;
  }).join('\n');
};
const sizeWarnings = (source, file) => {
  const hasException = source.split(/\r?\n/).some((line) => /^\s*Excepción de tamaño\s*:\s*\S/i.test(line));
  const size = Buffer.byteLength(writtenByPlanner(source), 'utf8');
  if (hasException && size > 12288) return [`${file}:1: el plan supera 12288 bytes incluso con «Excepción de tamaño»; parte el cambio`];
  if (!hasException && size > 8192) return [`${file}:1: el plan supera 8192 bytes; parte el cambio o declara «Excepción de tamaño: <razón>»`];
  return [];
};
// D-02/D-04: un ticket-*.md no es plan; sus límites son de tamaño, archivos y comprobaciones.
const sectionOf = (lines, name) => {
  const start = lines.findIndex((line) => new RegExp(`^##\\s+${name}\\s*$`, 'i').test(line.trim()));
  if (start < 0) return null;
  const next = lines.findIndex((line, index) => index > start && /^##\s+/.test(line));
  return { start, end: next < 0 ? lines.length : next };
};
// P19: las líneas «Duración verify: +N s» del plan suman los segundos de verify por tramo; más de 30 s avisa.
function duracionWarnings(source, file) {
  let total = 0;
  let primera = 0;
  source.split(/\r?\n/).forEach((linea, i) => {
    for (const m of linea.matchAll(/Duración verify:\s*\+(\d+)\s*s\b/gi)) {
      total += Number(m[1]);
      if (!primera) primera = i + 1;
    }
  });
  return total > 30 ? [`${file}:${primera}: las líneas Duración verify suman ${total} s; el máximo es 30 s`] : [];
}
function ticketWarnings(source, file) {
  const warnings = [];
  const lines = source.split(/\r?\n/);
  const size = Buffer.byteLength(source, 'utf8');
  if (size > 2048) warnings.push(`${file}:1: el ticket supera 2048 bytes (${size}); divide la tarea`);
  for (const name of ['Goal', 'Files you may edit', 'Context', 'Acceptance', 'Return']) {
    if (!sectionOf(lines, name)) warnings.push(`${file}:1: el ticket no tiene ## ${name}`);
  }
  const files = sectionOf(lines, 'Files you may edit');
  if (files) {
    const paths = new Set(lines.slice(files.start + 1, files.end).flatMap((line) => [...line.matchAll(/`([^`]+)`/g)].map((match) => match[1])).filter((value) => /[/.]/.test(value)));
    if (paths.size > 3) warnings.push(`${file}:${files.start + 1}: Files you may edit lista ${paths.size} rutas (máximo 3)`);
  }
  const acceptance = sectionOf(lines, 'Acceptance');
  if (acceptance) {
    const checks = lines.slice(acceptance.start + 1, acceptance.end).filter((line) => /^\s*-\s/.test(line) && /`[^`]+`/.test(line)).length;
    if (checks > 3) warnings.push(`${file}:${acceptance.start + 1}: Acceptance lista ${checks} comprobaciones (máximo 3)`);
  }
  return warnings;
}
// D-01: «format: 3» no tiene ## Steps; exige Goal, Scope, Tickets (tabla) y Acceptance.
function planTicketsWarnings(source, file, superficieValida, planDeCodigo) {
  const warnings = sizeWarnings(source, file);
  const lines = source.split(/\r?\n/);
  for (const name of ['Goal', 'Scope', 'Tickets', 'Acceptance']) {
    if (!sectionOf(lines, name)) warnings.push(`${file}:1: format: 3 requiere ## ${name}`);
  }
  const tickets = sectionOf(lines, 'Tickets');
  if (tickets && !lines.slice(tickets.start + 1, tickets.end).some((line) => /^\|?\s*id\s*\|\s*objetivo\s*\|\s*depende de\s*\|\s*A#\s*\|?\s*$/i.test(line.trim()))) {
    warnings.push(`${file}:${tickets.start + 1}: ## Tickets necesita una tabla con cabecera «id | objetivo | depende de | A#»`);
  }
  if (planDeCodigo && !superficieValida) warnings.push(`${file}:1: plan de código: falta «Superficie:» en exploracion.md`);
  return warnings;
}

function firstFailureWarnings(source, file) {
  const lines = source.split(/\r?\n/);
  const warnings = [];
  const warn = (line, message) => warnings.push(`${file}:${line}: ${message}`);
  const checkFirstFailure = () => {
    if (frontmatterValue(source, 'prueba-primero') !== '1') return;
    lines.forEach((line, index) => {
      const criterion = line.match(/^\s*(?:[-*]\s*)?(?:Acceptance\s+)?(A\d+)\s*:/i)?.[1];
      if (!criterion || /revisi[oó]n\s+manual/i.test(line) || line.includes('suite general sin pruebas nuevas o modificadas')) return;
      const block = [line];
      for (let i = index + 1; i < lines.length && /^\s+\S/.test(lines[i]) && !/^\s*(?:[-*]\s*)?(?:Acceptance\s+)?A\d+\s*:/i.test(lines[i]); i++) block.push(lines[i]);
      const commands = [...block.join('\n').matchAll(/`([^`]+)`/g)].map((match) => match[1].trim());
      if (commands.some((value) => /^node\s+--test\b/.test(value)) && !/Falla antes:\s*`[^`]+`\s*;\s*esperado exit distinto de 0\b/i.test(line)) {
        warn(index + 1, `${criterion} requiere «Falla antes: <comando contra el código sin el cambio>; esperado exit distinto de 0» en la misma línea`);
      }
    });
  };
  checkFirstFailure();
  return warnings;
}

// A4: con «avance: 1», cada paso del tramo N empieza con N.<posición> y los A# definidos crecen en orden.
function avanceWarnings(source, file) {
  if (frontmatterValue(source, 'avance') !== '1') return [];
  const warnings = [];
  let tramo = null;
  let maximo = 0;
  source.split(/\r?\n/).forEach((line, index) => {
    if (/^#{2,3}\s/.test(line)) tramo = Number(line.match(/^###\s+Segment\s+(\d+)\b/i)?.[1]) || null;
    const paso = line.match(/^\s*-\s+\[[ xX]\]\s+(.*)$/)?.[1];
    if (paso !== undefined && tramo !== null && !new RegExp(`^${tramo}\\.\\d+(?=\\s|$)`).test(paso)) {
      warnings.push(`${file}:${index + 1}: el paso debe empezar con ${tramo}.<posición>: «${paso.slice(0, 40)}»`);
    }
    const criterio = line.match(/^\s*(?:[-*]\s*)?(?:Acceptance\s+)?A(\d+)\s*:/i)?.[1];
    if (criterio !== undefined) {
      const numero = Number(criterio);
      if (numero <= maximo) warnings.push(`${file}:${index + 1}: A# fuera de orden: A${numero} aparece después de A${maximo}`);
      else maximo = numero;
    }
  });
  return warnings;
}

// A8: «tramo-listo: 1» en el frontmatter exige en cada tramo estos campos no vacíos,
// y que cada A# sea ejecutable o «revisión manual». Sin la marca no se llama.
const CAMPOS_TRAMO_LISTO = ['Context', 'Edge cases', 'Contracts to keep', 'Concrete example of the expected result', 'Do not touch'];
const CHECK_EJECUTABLE = /\bcheck(?:\s+with)?\b[^`;]*`[^`]+`/i;
const EXPECT_RESULTADO = /\bexpect\s+`?(?:exit\s+\d+|falla\b|contiene\s+«[^»]+»)/i;
// Un campo puede ir en la misma línea o en líneas sangradas que siguen; un campo vacío cuenta como falta.
const campoDeTramo = (lines, from, to, nombre) => {
  const re = new RegExp(`^\\s*(?:[-*]\\s*)?${nombre}\\s*:(.*)$`, 'i');
  const at = lines.findIndex((line, index) => index >= from && index < to && re.test(line));
  if (at < 0) return null;
  const partes = [lines[at].match(re)[1]];
  for (let i = at + 1; i < to && /^\s+\S/.test(lines[i]) && !/^\s*-\s*\[/.test(lines[i]); i++) partes.push(lines[i]);
  return { linea: at + 1, valor: partes.join(' ').trim() };
};
function tramoListoWarnings(source, file) {
  const lines = source.split(/\r?\n/);
  const warnings = [];
  const warn = (linea, mensaje) => warnings.push(`${file}:${linea}: tramo-listo: ${mensaje}`);
  const abiertas = campoDeTramo(lines, 0, lines.length, 'Open questions');
  if (abiertas?.valor && !/^(?:ninguna|none|no|-)\.?$/i.test(abiertas.valor)) {
    warn(abiertas.linea, 'Open questions: tiene contenido; resuélvelas antes de entregar el plan');
  }
  const stepsHeader = lines.findIndex((line) => /^##\s+Steps\s*$/i.test(line.trim()));
  if (stepsHeader < 0) return warnings;
  let end = lines.findIndex((line, index) => index > stepsHeader && /^##\s+/.test(line));
  if (end < 0) end = lines.length;
  const heads = [];
  for (let i = stepsHeader + 1; i < end; i++) if (/^###\s+Segment\s+\d+/i.test(lines[i].trim())) heads.push(i);
  const tramos = heads.length
    ? heads.map((head, n) => ({ head, from: head + 1, to: heads[n + 1] ?? end, numero: Number(lines[head].match(/Segment\s+(\d+)/i)[1]) }))
    : [{ head: stepsHeader, from: stepsHeader + 1, to: end, numero: 1 }];
  for (const tramo of tramos) {
    for (const campo of CAMPOS_TRAMO_LISTO) {
      if (!campoDeTramo(lines, tramo.from, tramo.to, campo)?.valor) {
        warn(tramo.head + 1, `falta «${campo}:» (o está vacío) en el tramo ${tramo.numero}`);
      }
    }
    const contexto = campoDeTramo(lines, tramo.from, tramo.to, 'Context');
    if (contexto?.valor && !(/[\w@./-]+\.\w+:\d+/.test(contexto.valor) || /\barchivo\s+nuevo\b/i.test(contexto.valor))) {
      warn(contexto.linea, `Context: necesita una ruta archivo:línea o «archivo nuevo» en el tramo ${tramo.numero}`);
    }
    for (let i = tramo.from; i < tramo.to; i++) {
      const id = lines[i].match(/^\s*(?:[-*]\s*)?(?:Acceptance\s+)?(A\d+)\s*:/i)?.[1];
      if (!id) continue;
      let fin = i + 1;
      while (fin < tramo.to && /^\s+\S/.test(lines[fin]) && !/^\s*(?:[-*]\s*)?(?:Acceptance\s+)?A\d+\s*:|^\s*-\s*\[/i.test(lines[fin])) fin++;
      const bloque = lines.slice(i, fin).join(' ');
      if (!(CHECK_EJECUTABLE.test(bloque) && EXPECT_RESULTADO.test(bloque)) && !/revisi[oó]n\s+manual/i.test(bloque)) {
        warn(i + 1, `${id} no es ejecutable: indica check con comando entre acentos graves y expect exit N, falla o contiene «…», o «revisión manual»`);
      }
    }
  }
  return warnings;
}

function analyze(source, file, corto = false, planDeCodigo = false, superficieValida = false, scopeSource = source) {
  const lines = source.split(/\r?\n/);
  const warnings = [];
  const warn = (line, message) => warnings.push(`${file}:${line}: ${message}`);
  const hasException = lines.some((line) => /^\s*Excepción de tamaño\s*:\s*\S/i.test(line));
  warnings.push(...sizeWarnings(source, file));
  const isNewStory = (line) => /^###\s+Segment\s+\d+\s+[—–-]\s*Story\s*:/i.test(line.trim());
  const storyTitle = (line) => line.match(/Story\s*:\s*(.*)$/i)?.[1].trim() ?? '';
  const hasNewFormat = lines.some(isNewStory) || lines.some((line) => /^\s*(?:WHEN\b|TODO\s*:)/i.test(line));
  const stepsHeader = lines.findIndex((line) => /^##\s+Steps\s*$/i.test(line.trim()));
  if (planDeCodigo && !superficieValida) {
    const explorationHeader = lines.findIndex((line) => /^##\s+Exploration\s*$/i.test(line.trim()));
    warn(explorationHeader < 0 ? 1 : explorationHeader + 1, 'plan de código: falta «Superficie:» en ## Exploration');
  }
  if (stepsHeader < 0) {
    if (hasNewFormat) warn(1, 'el plan nuevo no contiene ## Steps');
    return warnings;
  }
  let stepsEnd = lines.length;
  for (let i = stepsHeader + 1; i < lines.length; i++) {
    if (/^##\s+/.test(lines[i])) { stepsEnd = i; break; }
  }
  const chunks = [];
  const trancheHeads = [];
  const storyHeads = [];
  for (let i = stepsHeader + 1; i < stepsEnd; i++) {
    if (/^###\s+Segment\s+\d+/i.test(lines[i].trim())) trancheHeads.push(i);
    if (isNewStory(lines[i])) storyHeads.push(i);
  }
  const hasContinuity = lines.some((line) => /^\s*continuity\s*:\s*continuous\b/i.test(line));
  // Con «encadenar: si» el tramo siguiente va a un builder nuevo; no hace falta continuity (A8).
  const encadenar = frontmatterValue(source, 'encadenar') === 'si';
  // Con «cobertura: 1», un enlace a tramo-N.md en una línea «done» es un tramo cerrado y no cuenta para el tope.
  const conCobertura = tieneCobertura(source);
  const linkedTramos = new Set(lines.slice(stepsHeader + 1, stepsEnd)
    .filter((line) => !(conCobertura && /\bdone\b/i.test(line)))
    .flatMap((line) => line.match(/tramo-\d+\.md/g) ?? []));
  const tramoCount = Math.max(trancheHeads.length, linkedTramos.size);
  if (tramoCount > 3 && !hasException) {
    warn(stepsHeader + 1, `el plan tiene ${tramoCount} tramos (máximo 3); parte el cambio o declara «Excepción de tamaño: <razón>»`);
  }
  if (tramoCount >= 2 && !hasContinuity && !encadenar) {
    warn((trancheHeads[0] ?? stepsHeader) + 1, `el plan tiene ${tramoCount} tramos sin «continuity: continuous»; si son de una misma historia, declárala (heurística)`);
  }
  if (trancheHeads.length) {
    for (let n = 0; n < trancheHeads.length; n++) chunks.push({ start: trancheHeads[n], end: trancheHeads[n + 1] ?? stepsEnd });
  } else chunks.push({ start: stepsHeader, end: stepsEnd });

  for (const [index, chunk] of chunks.entries()) {
    const relevant = lines.slice(chunk.start, chunk.end);
    const chunkText = relevant.join('\n');
    const chunkLine = chunk.start + 1;
    if (planDeCodigo) {
      const scopeLines = scopeSource.split(/\r?\n/);
      const scopeHeader = scopeLines.findIndex((line) => /^##\s+Scope\s*$/i.test(line.trim()));
      const scopePaths = [];
      if (scopeHeader >= 0) {
        for (let i = scopeHeader + 1; i < scopeLines.length && !/^##\s+/.test(scopeLines[i]); i++) {
          if (!/\b(?:no tocar|fuera de alcance|excluid[oa]s?)\b/i.test(scopeLines[i])) scopePaths.push(...criterionPaths(scopeLines[i]));
        }
      }
      const filesPaths = relevant.filter((line) => /(?:^|\s)(?:[-*]\s*)?Files\s*:/i.test(line)).flatMap(criterionPaths);
      const allowed = [...scopePaths, ...filesPaths];
      relevant.forEach((line, offset) => {
        if (!/\bA\d+\b/i.test(line)) return;
        const block = [line];
        if (/^\s*(?:[-*]\s*)?(?:Acceptance\s+)?A\d+\s*:/i.test(line)) {
          for (let i = offset + 1; i < relevant.length && /^\s+\S/.test(relevant[i]) && !/^\s*(?:[-*]\s*)?(?:Acceptance\s+)?A\d+\s*:|^\s*-\s*\[/i.test(relevant[i]); i++) block.push(relevant[i]);
        }
        // Una orden ejecutable (`node scripts/x.mjs`, `npm --prefix dir test`) solo se corre: sus rutas no son archivos a editar.
        const sinOrdenes = block.join('\n').replace(/`([^`]+)`/g, (span, contenido) => (COMMAND_RE.test(contenido.trim()) ? ' ' : span));
        for (const route of criterionPaths(sinOrdenes).filter((candidate) => !candidate.endsWith('/'))) {
          const inside = allowed.some((candidate) => candidate === route || candidate.endsWith('/') && route.startsWith(candidate));
          if (!inside) warn(chunk.start + offset + 1, `ruta de A# fuera de Files/Scope/Scope ampliable: «${route}»`);
        }
      });
    }
    const newStory = storyHeads.includes(chunk.start);
    if (newStory) {
      const field = (pattern) => relevant.some((line) => pattern.test(line.trim()));
      const requiredFields = corto ? [[/^Files\s*:/i, 'Files:'], [/^Segment\s+verification\s*:/i, 'Segment verification:']] : [
        [/^As\s+.+\bI want\b.+\bso that\b.+[.]?$/i, 'story «As … I want … so that …»'],
        [/\bDependencies\s*:/i, 'Dependencies:'],
        [/^Files\s*:/i, 'Files:'],
        [/^WHEN\s+.+\s+THEN\s+.+\bA\d+\b.*$/i, 'WHEN/THEN con A#'],
        [/^Acceptance(?:\s+A\d+)?\s*:/i, 'Acceptance:'],
        [/^Segment\s+verification\s*:/i, 'Segment verification:'],
        [/^Handoff\s*:/i, 'Handoff:'],
      ];
      for (const [pattern, label] of requiredFields) {
        if (!field(pattern)) warn(chunkLine, `historia nueva: falta ${label}`);
      }
      if (!field(/^Scope\s*:/i) && !lines.slice(0, stepsHeader).some((line) => /^##\s+Scope\s*$/i.test(line.trim()))) {
        warn(chunkLine, 'historia nueva: falta Scope:');
      }
      if (!/^\s*-\s*\[[ xX]\]/m.test(chunkText)) warn(chunkLine, 'historia nueva: falta TODO con pasos en casillas');
      const criteria = [...chunkText.matchAll(/^\s*(?:[-*]\s*)?(?:Acceptance\s+)?A(\d+)\s*:/gim)].map((match) => `A${match[1]}`);
      const behaviorCriteria = [...chunkText.matchAll(/\bWHEN\b[\s\S]*?\bTHEN\b[^\n]*?\b(A\d+)\b/gim)].map((match) => match[1]);
      // Solo cuentan los ids entre paréntesis, p. ej. «(A1)» o «(A1, A2)»; un «prueba A8» en prosa no es un criterio.
      const todoCriteria = [...chunkText.matchAll(/^\s*-\s*\[[ xX]\].*$/gim)].flatMap((linea) =>
        [...linea[0].matchAll(/\(\s*(A\d+(?:\s*(?:,|;|y|and)\s*A\d+)*)\s*\)/g)].flatMap((grupo) => grupo[1].match(/A\d+/g)));
      if (criteria.length === 0) warn(chunkLine, 'historia nueva: falta al menos un criterio A#');
      if (corto) {
        relevant.forEach((line, offset) => {
          const criterion = line.match(/^\s*(?:[-*]\s*)?(?:Acceptance\s+)?(A\d+)\s*:/i)?.[1];
          if (!criterion) return;
          // El comando puede estar en líneas sangradas que siguen al mismo A# (sin otro A# ni casilla).
          const bloque = [line];
          for (let i = offset + 1; i < relevant.length && /^\s+\S/.test(relevant[i]) && !/^\s*(?:[-*]\s*)?(?:Acceptance\s+)?A\d+\s*:|^\s*-\s*\[/i.test(relevant[i]); i++) bloque.push(relevant[i]);
          const texto = bloque.join('\n');
          // D-06: sin validar el binario; basta un comando entre acentos graves y un resultado esperado.
          const comando = [...texto.matchAll(/`([^`]+)`/g)].some((match) => match[1].trim() !== '');
          const resultado = /\b(?:expect|espera|esperado)\b/i.test(texto);
          if (!(comando && resultado) && !/revisi[oó]n\s+manual/i.test(texto)) warn(chunk.start + offset + 1, `historia nueva: ${criterion} sin comando entre acentos graves y resultado esperado; indica ambos o «revisión manual»`);
        });
      }
      for (const criterion of behaviorCriteria) if (!criteria.includes(criterion)) warn(chunkLine, `historia nueva: ${criterion} no tiene criterio de aceptación`);
      for (const criterion of todoCriteria) if (!criteria.includes(criterion)) warn(chunkLine, `historia nueva: ${criterion} en TODO no tiene criterio de aceptación`);

      const verificationLine = relevant.find((line) => /^Segment\s+verification\s*:/i.test(line.trim()));
      if (verificationLine) {
        const at = chunk.start + relevant.indexOf(verificationLine) + 1;
        const command = verificationLine.match(/`([^`]+)`/)?.[1].trim();
        const level = verificationLine.match(/\b(?:level|nivel)\s+(\d+)\b/i)?.[1];
        const coverage = verificationLine.match(/\b(?:covers|cubre)\b(.*)$/i)?.[1] ?? '';
        const covered = (coverage.match(/\bA\d+\b/gi) ?? []).map((criterion) => criterion.toUpperCase());
        if (!command) warn(at, 'Segment verification: falta el comando entre acentos graves');
        if (level === undefined) warn(at, 'Segment verification: falta level (1, 2 o 3)');
        if (covered.length === 0) warn(at, 'Segment verification: no cubre ningún A#');
        for (const criterion of criteria) {
          if (!covered.includes(criterion)) warn(at, `historia nueva: ${criterion} no tiene Segment verification`);
        }
        if (level !== undefined) {
          const number = Number(level);
          const nextChunk = chunks[index + 1];
          const lastOfStory = !nextChunk || !storyHeads.includes(nextChunk.start) || storyTitle(lines[nextChunk.start]) !== storyTitle(lines[chunk.start]);
          const lastOfPlan = index === chunks.length - 1;
          if (number === 2 && !lastOfStory) warn(at, 'nivel 2 solo en el último tramo de la historia');
          else if (number === 3 && !lastOfPlan) warn(at, 'nivel 3 solo en el último tramo del plan');
          else if (![1, 2, 3].includes(number)) warn(at, `nivel ${level} no existe (use 1, 2 o 3)`);
          const marker = command?.match(SERVICE_MARKERS)?.[0];
          if (number === 1 && marker) warn(at, `nivel 1 con marca de servicio «${marker}»; usa un comando de host`);
        }
      }

      const filesByCriterion = new Map();
      for (const line of relevant) {
        if (!/^\s*-\s*\[[ xX]\]/.test(line)) continue;
        const work = line.split(/\bCheck\s*:/i)[0];
        const files = routeTokens(work).filter((path) => !path.endsWith('/') && productPath(path));
        for (const criterion of [...work.matchAll(/\bA(\d+)\b/g)].map((match) => `A${match[1]}`)) {
          const set = filesByCriterion.get(criterion) ?? new Set();
          for (const file of files) set.add(file);
          filesByCriterion.set(criterion, set);
        }
      }
      const withFiles = [...filesByCriterion].filter(([, set]) => set.size > 0);
      for (let i = 0; i < withFiles.length; i++) {
        for (let j = i + 1; j < withFiles.length; j++) {
          const [first, firstFiles] = withFiles[i];
          const [second, secondFiles] = withFiles[j];
          if (![...firstFiles].some((file) => secondFiles.has(file))) {
            warn(chunkLine, `historia nueva: ${first} y ${second} mezcla unidades: sus TODO tocan archivos de producto disjuntos`);
          }
        }
      }
    }
    const fileDecl = relevant.findIndex((line) => /(?:^|\s)(?:[-*]\s*)?Files\s*:/i.test(line));
    if (fileDecl >= 0) {
      const marker = relevant[fileDecl].match(/(?:^|\s)(?:[-*]\s*)?Files\s*:/i);
      let declaration = relevant[fileDecl].slice(marker.index + marker[0].length);
      for (let i = fileDecl + 1; i < relevant.length && !/^\s*(?:[-*]\s*)?(?:Result|Steps|Verification|Check)\s*:/i.test(relevant[i]) && !/^\s*-\s*\[[ xX]\]/.test(relevant[i]); i++) {
        if (/^\s{2,}\S/.test(relevant[i])) declaration += ` ${relevant[i]}`;
      }
      const paths = routeTokens(declaration);
      if (paths.some((path) => path.endsWith('/'))) warn(chunk.start + fileDecl + 1, 'Files: nombra una carpeta; declara rutas de archivo explícitas');
      const productFiles = [...new Set(paths.filter((path) => !path.endsWith('/') && productPath(path)))];
      if (productFiles.length > 3) warn(chunk.start + fileDecl + 1, `Files: declara ${productFiles.length} archivos de producto (máximo 3)`);
    }

    const screenNames = new Set();
    for (const match of chunkText.matchAll(/\bpantallas?\s*:\s*([^\n]+)/gi)) {
      const value = match[1].replace(/`/g, '').split(/[;.]|(?:\s+para\s+)/i)[0];
      for (const item of value.split(/[,/]|\s+\/\s+/)) {
        const screen = item.trim().toLowerCase();
        if (screen) screenNames.add(screen);
      }
    }
    for (const screen of ['acceso', 'saldo inicial', 'resumen']) {
      if (new RegExp(`\\b${screen.replace(/ /g, '\\s+')}\\b`, 'i').test(chunkText)) screenNames.add(screen);
    }
    if (screenNames.size > 1) warn(chunkLine, `el tramo cubre varias pantallas: ${[...screenNames].join(', ')}`);

    const layerText = chunkText.replace(/\b(?:interfaz|UI|web|API|datos|base\s+de\s+datos)\s+(?:fuera|excluidos?|excluidas?|no\s+incluidos?|no\s+incluidas?)\b/gi, '');
    const layerMatches = [
      ['interfaz', /\b(?:interfaz|ui|web)\b/i],
      ['API', /\bAPI\b/i],
      ['datos', /\b(?:datos|base\s+de\s+datos)\b/i],
    ];
    const layers = layerMatches.filter(([, pattern]) => pattern.test(layerText)).map(([name]) => name);
    if (layers.length > 1) warn(chunkLine, `el tramo cubre varias capas: ${layers.join(', ')}`);

    const stepIndexes = [];
    for (let i = chunk.start; i < chunk.end; i++) if (/^\s*-\s*\[[ xX]\]/.test(lines[i])) stepIndexes.push(i);
    for (let n = 0; n < stepIndexes.length; n++) {
      const start = stepIndexes[n];
      let end = stepIndexes[n + 1] ?? chunk.end;
      for (let i = start + 1; i < end; i++) if (/^###\s+/.test(lines[i])) { end = i; break; }
      for (let i = start + 1; i < end; i++) if (/^\s*Segment\s+verification\s*:/i.test(lines[i])) { end = i; break; }
      const step = lines.slice(start, end).join('\n');
      if (!routeTokens(step).some((path) => !path.endsWith('/'))) warn(start + 1, 'el paso no nombra una ruta de archivo');
      const commands = [...step.matchAll(/`([^`]+)`/g)].map((match) => match[1].trim());
      const hasCommand = commands.some((value) => COMMAND_RE.test(value));
      if (!hasCommand && !/\bCheck\s*:/i.test(step)) warn(start + 1, 'el paso no indica cómo se comprueba');
    }
  }
  return warnings;
}

if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(HELP);
  process.exit(0);
}
if (process.argv.length !== 3) {
  console.error('Error: indica exactamente un archivo Markdown.');
  process.exit(2);
}
const file = process.argv[2];
try {
  const source = await readFile(file, 'utf8');
  const ticket = /^ticket-.+\.md$/i.test(path.basename(file));
  const format3 = frontmatterFormat(source) === '3';
  if (!ticket && !format3 && !/^\s*###\s+Segment\s+\d+\s+[—–-]\s*Story\s*:/im.test(source)) {
    console.error('nota: formato anterior; las comprobaciones de tramos verificables (Segment verification, level, mezcla de unidades) no se aplican.');
  }
  const context = await planDeCodigo(file, source);
  let warnings;
  if (ticket) {
    warnings = ticketWarnings(source, file);
  } else if (format3) {
    // D-01: la superficie de un format 3 vive en exploracion.md, junto al plan.
    const exploracion = await readFile(path.join(path.dirname(file), 'exploracion.md'), 'utf8').catch(() => '');
    warnings = planTicketsWarnings(source, file, /\bSuperficie\s*:/i.test(exploracion), context.code);
  } else {
    const exploration = context.source.split(/\r?\n/);
    const explorationHeader = exploration.findIndex((line) => /^##\s+Exploration\s*$/i.test(line.trim()));
    const explorationEnd = exploration.findIndex((line, index) => index > explorationHeader && /^##\s+/.test(line));
    const superficieValida = explorationHeader >= 0 && exploration.slice(explorationHeader + 1, explorationEnd < 0 ? undefined : explorationEnd).some((line) => /\bSuperficie\s*:/i.test(line));
    warnings = analyze(source, file, await formatoCorto(file, source), context.code, superficieValida, context.source);
  }
  if (!ticket) warnings.push(...firstFailureWarnings(source, file), ...avanceWarnings(source, file));
  // Tickets junto al plan (D-03, D-04): sin tickets/ no hay avisos nuevos.
  if (format3) {
    const aviso = avisoFormato3Tickets(file);
    if (aviso) warnings.push(aviso);
  } else if (!ticket) {
    warnings.push(...avisosDeTickets(source, file));
  }
  if (!ticket && !format3 && frontmatterValue(source, 'tramo-listo') === '1') warnings.push(...tramoListoWarnings(source, file));
  // Cobertura: solo planes (no tramos ni tickets) con el marcador; la nota va a stderr con o sin avisos.
  if (!ticket && !/^tramo-\d+\.md$/i.test(path.basename(file))) {
    const cobertura = analizarCobertura(source);
    if (cobertura.activo) {
      warnings.push(...cobertura.avisos.map(({ linea, mensaje }) => `${file}:${linea}: ${mensaje}`));
      console.error(cobertura.nota);
    }
  }
  const registryFile = path.join(path.dirname(file), 'decisions.md');
  const registry = await readFile(registryFile, 'utf8').catch((error) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  warnings.push(...checkDecisions(source, file, registry, registryFile));
  warnings.push(...duracionWarnings(source, file));
  if (warnings.length) {
    console.log(warnings.join('\n'));
    process.exitCode = 1;
  }
} catch (error) {
  console.error(`Error: no se pudo leer ${file}: ${error.message}`);
  process.exit(2);
}
