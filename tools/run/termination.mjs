import { appendFileSync } from "node:fs";
import { isAbsolute, relative, resolve, sep } from "node:path";

const ISO_UTC = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/;
const ESTADOS = new Set(["DONE", "PAUSED", "INVALIDO", "INTERRUMPIDO"]);

const RAZON_A_MOTIVO = new Map([["AMBIGUOUS", "ambiguous"], ["OUT_OF_SCOPE", "scope"], ["ENV", "access"], ["TEST_FAIL", "verify"], ["DESIGN", "design"]]);
const CLAVES_JSON = ["note", "reason", "status", "ticket"];
const RUTA_SIN_ESPACIOS = /^[^\s;=]+$/;
const RUTA_TICKET = /^(.+)\/tickets\/ticket-(\d+)\.md$/;

// Un retorno JSON de una línea (D-01, D-03, D-06) pasa a la línea clásica equivalente; cualquier otro texto vuelve sin cambios.
export function aLineaClasica(texto) {
  const completo = String(texto ?? "");
  const lineas = [...completo.matchAll(/[^\n]+/g)].filter((l) => l[0].trim() !== "");
  if (!(lineas[0]?.[0] ?? "").trimStart().startsWith("{")) return completo;
  const traducida = traducirJSON(lineas[0][0].trim());
  if (traducida === null) return completo;
  return lineas[1] ? `${traducida}\n${completo.slice(lineas[1].index)}` : traducida;
}

function traducirJSON(linea) {
  let retorno;
  try {
    retorno = JSON.parse(linea);
  } catch {
    return null;
  }
  if (!retorno || typeof retorno !== "object" || Array.isArray(retorno) || Object.keys(retorno).sort().join(",") !== CLAVES_JSON.join(",")) return null;
  const { ticket, status, reason, note } = retorno;
  if (typeof ticket !== "string" || !RUTA_SIN_ESPACIOS.test(ticket) || typeof note !== "string" || /[\r\n]/.test(note)) return null;
  const ticketMatch = ticket.match(RUTA_TICKET);
  const plan = ticketMatch ? `${ticketMatch[1]}/plan.md` : ticket;
  const tramo = ticketMatch ? `segment=${Number(ticketMatch[2])}; ` : "";
  if (status === "done" && reason === null) return `DONE: plan=${plan}; ${tramo}verify=pasa`;
  const motivo = typeof reason === "string" ? RAZON_A_MOTIVO.get(reason) : undefined;
  if (status !== "blocked" || !motivo || note.trim() === "" || note.includes("; no_intentado=")) return null;
  return `PAUSED: plan=${plan}; ${tramo}motivo=${motivo}; hecho=0/0; siguiente=${note}; no_intentado=`;
}

export function validarRetorno(texto) {
  const linea = aLineaClasica(texto).split(/\r?\n/, 1)[0];
  const done = linea.match(/^DONE: plan=(.+?); (?:segment=(\d+); )?verify=pasa$/);
  if (done) return { ok: true, resultado: "DONE", plan: done[1], tramo: done[2] === undefined ? null : Number(done[2]) };
  const paused = linea.match(/^PAUSED: plan=(.+?); (?:segment=(\d+); )?motivo=(ambiguous|design|scope|access|verify); hecho=(\d+)\/(\d+); siguiente=(.+?); no_intentado=(.*)$/);
  if (paused) return { ok: true, resultado: "PAUSED", plan: paused[1], tramo: paused[2] === undefined ? null : Number(paused[2]), motivo: paused[3], hecho: `${paused[4]}/${paused[5]}`, siguiente: paused[6], no_intentado: paused[7] };
  const tipo = linea.match(/^(DONE|PAUSED):/);
  if (tipo) {
    const claves = tipo[1] === "DONE" ? ["plan", "verify"] : ["plan", "motivo", "hecho", "siguiente", "no_intentado"];
    const presentes = new Set([...linea.matchAll(/(?:^|; )([a-z_]+)=/g)].map((m) => m[1]));
    // La primera clave sigue al marcador, no a un separador de campos.
    const primera = linea.match(/^(?:DONE|PAUSED): ([a-z_]+)=/);
    if (primera) presentes.add(primera[1]);
    const faltante = claves.find((clave) => !presentes.has(clave));
    if (faltante) return { ok: false, error: `falta la clave ${faltante}` };
  }
  return { ok: false, error: "retorno de builder no cumple el contrato" };
}

// Ruta de un plan relativa a la raíz, en barras normales; null si está fuera de la raíz o es la raíz misma.
export function rutaEnRaiz(raiz = process.cwd(), ruta) {
  const base = resolve(raiz);
  const relativo = relative(base, resolve(base, String(ruta ?? "")));
  if (!relativo || relativo === ".." || relativo.startsWith(`..${sep}`) || isAbsolute(relativo)) return null;
  return relativo.split(sep).join("/");
}

// Regla única de identidad (D-03): el retorno validado nombra el plan lanzado (absoluto o relativo dentro de la raíz)
// y, si trae tramo, es el tramo lanzado; sin tramo en el retorno vale el lanzado.
export function coincideIdentidad(validado, { raiz, plan, tramo }) {
  if (!validado?.ok) return false;
  const esperado = rutaEnRaiz(raiz, plan);
  if (!esperado || rutaEnRaiz(raiz, validado.plan) !== esperado) return false;
  return validado.tramo === null || validado.tramo === tramo;
}

export function crearTerminacion(registro, resultado, detalles = {}, fecha = new Date().toISOString()) {
  if (!registro || typeof registro.plan !== "string" || !(registro.tramo === null || Number.isInteger(registro.tramo))) throw new TypeError("intento requiere plan y tramo válido");
  if (!ESTADOS.has(resultado)) throw new TypeError("resultado de término inválido");
  if (!ISO_UTC.test(fecha) || Number.isNaN(Date.parse(fecha))) throw new TypeError("fecha de término debe ser ISO-8601 UTC");
  const { motivo, hecho, siguiente, no_intentado, retorno, detalle } = detalles;
  const terminacion = { fecha, resultado };
  for (const [clave, valor] of Object.entries({ motivo, hecho, siguiente, no_intentado, retorno, detalle })) {
    if (valor !== undefined) terminacion[clave] = String(valor).slice(0, 600);
  }
  return { ...registro, terminacion };
}

export function registrarTermino(ruta, registro, resultado, detalles = {}, fecha) {
  const terminado = crearTerminacion(registro, resultado, detalles, fecha);
  try {
    appendFileSync(ruta, `${JSON.stringify(terminado)}\n`);
    return { ok: true, registro: terminado };
  } catch (error) {
    console.error(`kit-run: no se pudo escribir el registro ${ruta}: ${error.message}`);
    return { ok: false, error };
  }
}
