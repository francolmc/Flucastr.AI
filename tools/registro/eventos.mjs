import { appendFileSync, existsSync, mkdirSync, renameSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { redactar, truncar } from "../progress/eventos.mjs";

// Registro local de bloqueos y fallos de comandos, por proyecto: una línea JSON por evento.
// Solo se anexa. Nunca guarda comandos permitidos ni contenido de archivos; cmd, motivo, causa
// y error pasan por redactar y se truncan. Nunca lanza: si no puede escribir, devuelve false.

export const RUTA_RELATIVA = join(".flucastr", "logs", "eventos.jsonl");
export const EVENTOS = ["deny", "ask", "fallo"];
export const LIMITE_CMD = 200;
export const LIMITE_MOTIVO = 160;
export const LIMITE_CAUSA = 40;
export const LIMITE_ERROR = 300;
export const LIMITE_ROTACION = 1024 * 1024;

function limpio(texto, max) {
  return truncar(redactar(String(texto)), max);
}

// Solo copia los campos permitidos; el resto del evento se descarta.
export function construir(evt = {}) {
  const cmd = limpio(evt.cmd ?? "", LIMITE_CMD);
  const registro = {
    ts: new Date().toISOString(),
    evento: String(evt.evento),
    primer_comando: cmd.trim().split(/\s+/)[0] ?? "",
    cmd,
  };
  if (evt.motivo != null) registro.motivo = limpio(evt.motivo, LIMITE_MOTIVO);
  if (evt.causa != null) registro.causa = limpio(evt.causa, LIMITE_CAUSA);
  if (evt.error != null) registro.error = limpio(evt.error, LIMITE_ERROR);
  return registro;
}

// Anexa un evento a <raiz>/.flucastr/logs/eventos.jsonl. Rota a eventos.1.jsonl al superar 1 MB.
export function registrar(raiz, evt) {
  try {
    if (!evt || !EVENTOS.includes(evt.evento)) return false;
    const ruta = join(raiz, RUTA_RELATIVA);
    const carpeta = dirname(ruta);
    mkdirSync(carpeta, { recursive: true });
    if (existsSync(ruta) && statSync(ruta).size > LIMITE_ROTACION) {
      renameSync(ruta, join(carpeta, "eventos.1.jsonl"));
    }
    appendFileSync(ruta, JSON.stringify(construir(evt)) + "\n");
    return true;
  } catch {
    return false;
  }
}
