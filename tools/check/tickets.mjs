// Tickets junto al plan (D-03, D-04): cada `check with` del tramo N debe copiarse literal en el `## Acceptance` de
// tickets/ticket-N.md. Sin tickets/, o sin ticket del tramo, no avisa. Solo lectura; devuelve líneas «archivo:línea: mensaje».
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { comandosDeclarados, idsDeCriterios, lineasDeSegmento } from "./cierre.mjs";

// Comandos entre acentos graves del `## Acceptance` del ticket (texto exacto, sin normalizar).
function comandosDelAcceptance(textoTicket) {
  const lineas = textoTicket.split("\n");
  const inicio = lineas.findIndex((l) => /^## Acceptance\s*$/.test(l.trim()));
  if (inicio < 0) return new Set();
  const cuerpo = [];
  for (let i = inicio + 1; i < lineas.length && !/^## /.test(lineas[i]); i++) cuerpo.push(lineas[i]);
  return new Set([...cuerpo.join("\n").matchAll(/`([^`]+)`/g)].map((m) => m[1].trim()));
}

// Avisos de un plan format: 2 con tickets/ junto a él. `file` es la ruta del plan, tal como la muestra review-plan.
export function avisosDeTickets(textoPlan, file) {
  const carpeta = path.join(path.dirname(file), "tickets");
  if (!existsSync(carpeta)) return [];
  const lineas = textoPlan.split("\n");
  const numeros = [...new Set(lineas.map((l) => l.match(/^### Segment (\d+)/)?.[1]).filter(Boolean).map(Number))].sort((a, b) => a - b);
  const avisos = [];
  for (const n of numeros) {
    const ruta = path.join(carpeta, `ticket-${n}.md`);
    if (!existsSync(ruta)) continue;
    const fuentes = [{ nombre: path.basename(file), lineas: lineasDeSegmento(lineas, n) }];
    const linea = lineas.findIndex((l) => new RegExp(`^### Segment ${n}(?:\\s|—|-)`).test(l)) + 1;
    const { comandos, sinComando } = comandosDeclarados(fuentes);
    const literales = comandosDelAcceptance(readFileSync(ruta, "utf8"));
    for (const id of idsDeCriterios(fuentes)) {
      if (!comandos.has(id) && !sinComando.has(id)) avisos.push(`${file}:${linea}: ${id} sin check with en el tramo ${n}; ${ruta} no tiene qué copiar`);
    }
    for (const id of sinComando) avisos.push(`${file}:${linea}: ${id} tiene check with sin comando entre acentos graves`);
    for (const [id, cmds] of comandos) {
      for (const cmd of cmds) {
        if (!literales.has(cmd)) avisos.push(`${file}:${linea}: ${id} declara «${cmd}» con check with, pero ${ruta} no lo copia literal en ## Acceptance`);
      }
    }
  }
  return avisos;
}

// format: 3 aún no cierra el modo ticket (D-03): con tickets/ junto al plan, avisa.
export function avisoFormato3Tickets(file) {
  if (!existsSync(path.join(path.dirname(file), "tickets"))) return null;
  return `${file}:1: format: 3 con tickets/ aún no cierra; use format: 2 con un tramo por ticket (D-03)`;
}
