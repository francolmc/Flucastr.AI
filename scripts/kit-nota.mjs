#!/usr/bin/env node
// Anota un evento del builder en changes/<nombre>/progress.jsonl. Solo anexa: nunca edita líneas existentes.
// Uso: node scripts/kit-nota.mjs <plan> blocked|bloqueo "<causa>"   → evento bloqueo
//      node scripts/kit-nota.mjs <plan> doing|nota "<paso>"          → evento nota
//      node scripts/kit-nota.mjs <plan> start|done <tramo>.<posición> → paso_iniciado / casilla_marcada (A1)
// El texto se redacta y se trunca (160). Tras anexar regenera avance.md. Salida: 0 si anexó; 1 si no pudo escribir; 2 si los argumentos no son válidos o el paso no existe.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { escribirAvance, pasosDelPlan } from "../observability/progress/avance.mjs";
import { anexar, evento } from "../tools/progress/eventos.mjs";
import { frontmatter } from "../tools/run/plan.mjs";

const TIPO = { blocked: "bloqueo", bloqueo: "bloqueo", doing: "nota", nota: "nota", start: "paso_iniciado", done: "casilla_marcada" };

function uso(msg) {
  process.stderr.write(`kit-nota: ${msg}\nUso: node scripts/kit-nota.mjs <plan> blocked|bloqueo "<causa>" | doing|nota "<paso>" | start|done <tramo>.<posición>\n`);
  process.exit(2);
}

const [plan, clase, ...resto] = process.argv.slice(2);
if (!plan || !clase) uso("faltan argumentos");
const tipo = TIPO[clase];
if (!tipo) uso(`clase desconocida: ${clase} (usa blocked o doing)`);
const texto = resto.join(" ").trim();
if (!texto) uso("falta el texto");

const planPath = resolve(process.cwd(), plan);
if (!existsSync(planPath)) uso(`no existe el plan: ${planPath}`);

const textoPlan = readFileSync(planPath, "utf8");
const meta = frontmatter(textoPlan);
const seg = /^\d+$/.test(meta.segment ?? "") ? Number(meta.segment) : meta.segment || null;
const ruta = join(dirname(planPath), "progress.jsonl");

let evt;
if (clase === "start" || clase === "done") {
  const paso = pasosDelPlan(textoPlan, dirname(planPath)).find((p) => p.numero === texto);
  if (!paso) uso(`no existe el paso ${texto} en el plan`);
  evt = evento(tipo, { seg: Number(paso.tramo), id: paso.numero, texto: paso.accion, o: "builder" });
} else {
  evt = evento(tipo, { seg, o: "builder", texto });
}

if (!anexar(ruta, evt)) process.exit(1);
escribirAvance(planPath, textoPlan);
process.stdout.write(`kit-nota: ${tipo} anotado en ${ruta}\n`);
