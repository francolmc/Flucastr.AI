// Avance en vivo: changes/<nombre>/avance.md, generado desde el plan (o tramo-N.md), progress.jsonl y state.json.
// Solo lee el plan; nunca lo escribe. Un paso es declarado por el builder ([x]); «hecho (registrado)» refleja state.json, no aceptación verificada independientemente.
// escribirAvance nunca lanza.

import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { leerEventos } from "./eventos.mjs";
import { frontmatter } from "../../tools/run/plan.mjs";

export const NOMBRE_AVANCE = "avance.md";
const ETIQUETA = { hecho: "hecho (registrado)", pausado: "pausado", devuelto: "devuelto", en_curso: "en curso", pendiente: "pendiente", pendiente_revision: "pendiente de revisión" };
const RE_SEGMENTO = /^###\s+Segment\s+(\d+)\s*—\s*(?:Story:\s*)?(.*)$/;
const RE_PASO = /^- \[( |x|X|>)\]\s+(.*)$/;
const RE_NUMERO = /^(\d+\.\d+)\s+(.*)$/;

function hora(iso) {
  return new Date(iso).toTimeString().slice(0, 5);
}

// Tramos de un plan: plan con «### Segment N — Story: título», o tramo-N.md de la misma carpeta (que reemplaza al del plan).
function archivosTramo(dir) {
  if (!dir) return [];
  try {
    return readdirSync(dir)
      .map((n) => n.match(/^tramo-(\d+)\.md$/))
      .filter(Boolean)
      .map((m) => {
        const lineas = readFileSync(join(dir, m[0]), "utf8").split("\n");
        const h = lineas.find((l) => /^#+\s/.test(l));
        const titulo = h ? h.replace(/^#+\s*/, "").replace(/^Segment\s+\d+\s*—\s*(?:Story:\s*)?/, "").trim() : "";
        return { tramo: Number(m[1]), lineas, titulo };
      });
  } catch {
    return [];
  }
}

export function totalTramosConocido(secciones, activo) {
  const numeros = secciones.map((s) => s.tramo);
  const consecutivos = numeros.length > 0 && numeros.every((n, i) => n === i + 1);
  return consecutivos && numeros.includes(Number(activo)) ? numeros.length : null;
}

export function tramosDelPlan(textoPlan, dir = null) {
  let secciones = [];
  let cur = null;
  for (const linea of String(textoPlan).split("\n")) {
    const s = linea.match(RE_SEGMENTO);
    if (s) { cur = { tramo: Number(s[1]), titulo: s[2].trim(), lineas: [] }; secciones.push(cur); continue; }
    if (/^#\s|^##\s/.test(linea)) { cur = null; continue; }
    if (cur) cur.lineas.push(linea);
  }
  if (!secciones.length) secciones = [{ tramo: 1, titulo: "", lineas: String(textoPlan).split("\n") }];
  for (const f of archivosTramo(dir)) {
    const previo = secciones.find((x) => x.tramo === f.tramo);
    secciones = secciones.filter((x) => x.tramo !== f.tramo);
    secciones.push({ tramo: f.tramo, titulo: previo?.titulo || f.titulo, lineas: f.lineas });
  }
  return secciones.sort((a, b) => a.tramo - b.tramo);
}

// Pasos del plan en orden: número escrito o «tramo.posición»; acción sin Check:; A# que menciona.
export function pasosDelPlan(textoPlan, dir = null) {
  const pasos = [];
  for (const sec of tramosDelPlan(textoPlan, dir)) {
    let posicion = 0;
    for (const linea of sec.lineas) {
      const m = linea.match(RE_PASO);
      if (!m) continue;
      posicion++;
      let cuerpo = m[2].trim();
      const n = cuerpo.match(RE_NUMERO);
      const numero = n ? n[1] : `${sec.tramo}.${posicion}`;
      if (n) cuerpo = n[2];
      const sinCheck = cuerpo.split(/\s*Check:/)[0].trim();
      const aes = [...sinCheck.matchAll(/\bA\d+\b/g)].map((x) => x[0]);
      const accion = sinCheck.replace(/\s*\(A\d+(?:,\s*A\d+)*\)/g, "").replace(/[.;:\s]+$/, "").trim();
      pasos.push({ tramo: sec.tramo, numero, accion, aes, titulo: sec.titulo });
    }
  }
  return pasos;
}

// Texto de avance.md. Solo cuentan los eventos de paso del builder (o: builder).
export function avanceTexto({ nombre, textoPlan, dir = null, eventos = [], estado = null }) {
  const secciones = tramosDelPlan(textoPlan, dir);
  const activo = Number(frontmatter(textoPlan).segment ?? 1);
  const total = totalTramosConocido(secciones, activo);
  const pasos = pasosDelPlan(textoPlan, dir);
  const ultimoEvento = new Map();
  let iUltimoPaso = -1;
  eventos.forEach((e, i) => {
    if (e.o !== "builder" || !e.id) return;
    if (e.tipo !== "paso_iniciado" && e.tipo !== "casilla_marcada") return;
    ultimoEvento.set(e.id, e);
    iUltimoPaso = i;
  });
  const bloqueos = eventos.map((e, i) => ({ e, i })).filter((x) => x.e.tipo === "bloqueo");
  const bloqueo = bloqueos.length ? bloqueos[bloqueos.length - 1] : null;

  const lineas = [
    `# Avance — ${nombre}`,
    "",
    "<!-- generado, no editar: lo escriben kit-nota y el harness. Los pasos son declaraciones del builder. -->",
    "",
  ];
  for (const sec of secciones) {
    const conPasos = pasos.some((x) => x.tramo === sec.tramo && ultimoEvento.has(x.numero));
    const estadoTramo = estado?.tramos?.[String(sec.tramo)]?.estado ?? (conPasos ? "en_curso" : "pendiente");
    const titulo = sec.titulo ? ` — ${sec.titulo}` : "";
    lineas.push(`## Tramo ${sec.tramo}${total === null ? " · total sin dato" : ` de ${total}`}${titulo} · ${ETIQUETA[estadoTramo] ?? estadoTramo}`, "");
    for (const p of pasos.filter((x) => x.tramo === sec.tramo)) {
      const ev = ultimoEvento.get(p.numero);
      const marca = !ev ? " " : ev.tipo === "casilla_marcada" ? "x" : ">";
      const partes = [`- [${marca}] ${p.numero} ${p.accion}`];
      if (p.aes.length) partes.push(p.aes.join(", "));
      if (ev?.tipo === "casilla_marcada") partes.push(`declarado ${hora(ev.t)}`);
      if (ev?.tipo === "paso_iniciado") partes.push(`en curso ${hora(ev.t)}`);
      lineas.push(partes.join(" · "));
    }
    lineas.push("");
  }
  if (bloqueo && bloqueo.i > iUltimoPaso) {
    lineas.push(`Último bloqueo: ${bloqueo.e.texto ?? ""} (${hora(bloqueo.e.t)})`, "");
  }
  return `${lineas.join("\n")}\n`;
}

function leerState(dir) {
  try {
    return JSON.parse(readFileSync(join(dir, "state.json"), "utf8"));
  } catch {
    return null;
  }
}

// Escribe avance.md junto al plan. Sin estado explícito, lo lee de state.json. Devuelve true si escribió; nunca lanza.
export function escribirAvance(planPath, textoPlan = null, estado = null) {
  try {
    const dir = dirname(planPath);
    const texto = textoPlan ?? readFileSync(planPath, "utf8");
    const { eventos } = leerEventos(join(dir, "progress.jsonl"));
    const contenido = avanceTexto({
      nombre: basename(dir),
      textoPlan: texto,
      dir,
      eventos,
      estado: estado ?? leerState(dir),
    });
    writeFileSync(join(dir, NOMBRE_AVANCE), contenido);
    return true;
  } catch (e) {
    try { process.stderr.write(`avance: no se pudo escribir ${NOMBRE_AVANCE} (${e.code ?? e.message})\n`); } catch {}
    return false;
  }
}
