import { readFileSync, writeFileSync } from "node:fs";

function frontmatter(texto) {
  const m = texto.match(/^---\n([\s\S]*?)\n---/);
  const datos = {};
  if (!m) return datos;
  for (const linea of m[1].split("\n")) {
    const k = linea.match(/^([a-z_]+):\s*(.*)$/);
    if (k) datos[k[1]] = k[2].trim();
  }
  return datos;
}

function fijarEstado(planPath, status) {
  const texto = readFileSync(planPath, "utf8");
  writeFileSync(planPath, texto.replace(/^status: .*$/m, `status: ${status}`));
}

function anotarNotas(planPath, linea) {
  const texto = readFileSync(planPath, "utf8");
  writeFileSync(planPath, `${texto.trimEnd()}\n- kit run: ${linea}\n`);
}

// Política de la escalera del plan (frontmatter): `escalada` (pedir|auto, default auto; sin campo, auto; vacío o
// desconocido, pedir) y `tope_min` (minutos de builder por ticket, default 25; D-05).
export function politicaDelPlan(texto) {
  const fm = frontmatter(texto);
  const escalada = fm.escalada === undefined || fm.escalada === "auto" ? "auto" : "pedir";
  const minutos = Number.parseInt(fm.tope_min, 10);
  return { escalada, tope_min: Number.isFinite(minutos) && minutos > 0 ? minutos : 25 };
}

// Cuenta casillas raíz: [x] y pendientes [ ].
function progreso(planPath) {
  const lineas = readFileSync(planPath, "utf8").split("\n");
  const hechos = lineas.filter(l => /^- \[x\]/.test(l)).length;
  const pend = lineas.filter(l => /^- \[ \]/.test(l)).length;
  return { hechos, total: hechos + pend };
}

// Primer código de la sección ## Verification (p. ej. `./verify`); sin él, ./verify.
function comandoVerificacion(texto) {
  const m = texto.match(/^## Verification\n([\s\S]*?)(?=^## |$(?![\s\S]))/m);
  const cod = m && m[1].match(/`([^`]+)`/);
  return cod ? cod[1] : "./verify";
}

export { anotarNotas, comandoVerificacion, fijarEstado, frontmatter, progreso };
