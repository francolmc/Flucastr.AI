#!/usr/bin/env node
// Estado de progreso de un plan: lee changes/<nombre>/progress.jsonl y muestra hasta 8 líneas.
// Los tramos salen de state.json (R03); si falta, se reconstruye desde runs.jsonl. Sin runs: «sin estado».
// Escribe state.json y handoff.md solo al reconstruirlos; no usa modelo.
// Uso: node scripts/kit-status.mjs <plan> [--watch] [--intervalo <seg>] [--umbral <seg>]
//      node scripts/kit-status.mjs [<plan>] --linea [--watch]   (kit estado: una línea; sin plan, el único approved o in progress)
//   --watch          repite la salida cada --intervalo segundos hasta Ctrl+C (por defecto 10; con --linea, al menos el piso de 30 s)
//   --umbral         segundos sin eventos para «sin actividad» (por defecto 120)
//   --linea          imprime una línea y deja changes/<plan>/estado.txt (observability/progress/linea.mjs)
//   KIT_PROGRESO_INTERVALO, KIT_PROGRESO_UMBRAL, KIT_PROGRESO_AHORA (ISO, para pruebas), KIT_PROGRESO_CICLOS (para pruebas: sale tras N impresiones), KIT_ESTADO_PISO (piso de --linea; pruebas)
// Salida: 0 si imprime el estado (también sin progress.jsonl); 2 si la opción o el plan no son válidos.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { leerEventos } from "../tools/progress/eventos.mjs";
import { calcularEstado, UMBRAL_POR_DEFECTO } from "../tools/progress/estado.mjs";
import { frontmatter } from "../tools/run/plan.mjs";
import { escribirEstado, resumenHecho } from "../tools/run/estado.mjs";
import { capturarYEscribir, pisoDesdeEnv, planesActivos } from "../observability/progress/linea.mjs";

const INTERVALO_POR_DEFECTO = 10;
// Ventana de «cambió N veces en el último intervalo» (fija; no depende de --intervalo).
const VENTANA_HUELLA = 60;

const AYUDA = `Uso: node scripts/kit-status.mjs <plan> [--watch] [--intervalo <seg>] [--umbral <seg>]
       node scripts/kit-status.mjs [<plan>] --linea [--watch] [--intervalo <seg>] [--umbral <seg>]
  --linea   una línea: tramo, paso, A#, actividad, intentos y verify (kit estado); sin plan, el único approved o in progress
  --watch   repite la salida (con --linea, cada 30 s como mínimo)
`;

function uso(msg) {
  process.stderr.write(`kit-status: ${msg}\nUso: node scripts/kit-status.mjs <plan> [--watch] [--intervalo <seg>] [--umbral <seg>]\n`);
  process.exit(2);
}

function numero(valor, nombre) {
  const n = Number(valor);
  if (valor === undefined || valor === "" || !Number.isFinite(n) || n <= 0) uso(`${nombre} debe ser un número de segundos mayor que 0`);
  return n;
}

function parsear(argv, env) {
  const op = {
    plan: null,
    watch: false,
    linea: false,
    ayuda: false,
    intervalo: env.KIT_PROGRESO_INTERVALO || INTERVALO_POR_DEFECTO,
    umbral: env.KIT_PROGRESO_UMBRAL || UMBRAL_POR_DEFECTO,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--watch") op.watch = true;
    else if (a === "--linea") op.linea = true;
    else if (a === "--help" || a === "-h") op.ayuda = true;
    else if (a === "--intervalo") op.intervalo = argv[++i];
    else if (a === "--umbral") op.umbral = argv[++i];
    else if (a.startsWith("-")) uso(`opción desconocida: ${a}`);
    else if (op.plan === null) op.plan = a;
    else uso(`solo un plan: ${a}`);
  }
  if (op.ayuda) return op;
  if (!op.plan && !op.linea) uso("falta el plan");
  op.intervalo = numero(op.intervalo, "--intervalo");
  op.umbral = numero(op.umbral, "--umbral");
  return op;
}

// «14 s», «15 min», «2 h».
function tiempo(seg) {
  if (seg < 60) return `${seg} s`;
  if (seg < 3600) return `${Math.floor(seg / 60)} min`;
  return `${Math.floor(seg / 3600)} h`;
}

function textoComando(c) {
  if (!c) return "ninguno";
  const cmd = c.cmd ?? "sin dato";
  const seg = c.ms == null ? null : Math.round(c.ms / 1000);
  if (c.enCurso) return seg == null ? `${cmd} — en curso` : `${cmd} — en curso (${tiempo(seg)})`;
  const exit = c.exit ?? "desconocido";
  return seg == null ? `${cmd} — exit ${exit}` : `${cmd} — exit ${exit} (${tiempo(seg)})`;
}

function textoSenal(e) {
  if (e.senal === "esperando comando") {
    return e.ultimoComando?.ms == null
      ? "esperando comando"
      : `esperando comando (${tiempo(Math.round(e.ultimoComando.ms / 1000))})`;
  }
  if (e.senal === "sin actividad") {
    return e.segundosDesdeActividad === null
      ? "sin actividad"
      : `sin actividad desde hace ${tiempo(e.segundosDesdeActividad)}`;
  }
  return e.senal;
}

// Tramos hechos/total desde state.json; si falta, lo reconstruye desde runs.jsonl. Sin runs devuelve null («sin estado»).
function tramosActivos(planPath) {
  const dir = dirname(planPath);
  if (!existsSync(join(dir, "runs.jsonl"))) return null;
  const texto = readFileSync(planPath, "utf8");
  let estado = null;
  try {
    estado = JSON.parse(readFileSync(join(dir, "state.json"), "utf8"));
  } catch {
    estado = null;
  }
  if (estado === null) estado = escribirEstado(planPath, texto).estado;
  const { hechos, total } = resumenHecho(estado, texto, dir);
  return `${hechos}/${total ?? "total sin dato"}`;
}

// Devuelve las líneas a imprimir. Sin log, avisa y muestra solo los tramos.
function resumen(planPath, { ahora, umbral }) {
  const meta = frontmatter(readFileSync(planPath, "utf8"));
  const tramos = tramosActivos(planPath) ?? "sin estado";
  const logPath = join(dirname(planPath), "progress.jsonl");

  if (!existsSync(logPath)) {
    return [
      `sin progress.jsonl: el builder aún no ha escrito progreso en ${logPath}`,
      `segmento ${meta.segment ?? "sin dato"} · tramos: ${tramos}`,
    ];
  }

  const { eventos, corruptas } = leerEventos(logPath);
  const e = calcularEstado(eventos, { ahora, umbralSeg: umbral, intervaloSeg: VENTANA_HUELLA, casillas: tramos });
  const out = [
    `segmento ${e.segmento ?? meta.segment ?? "sin dato"} · paso: ${e.paso ?? "sin dato"}`,
    `última actividad: ${e.segundosDesdeActividad === null ? "ninguna" : `hace ${tiempo(e.segundosDesdeActividad)}`}`,
    `último archivo: ${e.ultimoArchivo ?? "sin dato"}`,
    `último comando: ${textoComando(e.ultimoComando)}`,
    `tramos: ${tramos}`,
    `huella: cambió ${e.cambiosHuella} ${e.cambiosHuella === 1 ? "vez" : "veces"} en el último intervalo`,
    `señal: ${textoSenal(e)}`,
  ];
  if (corruptas) out.push(`líneas ignoradas: ${corruptas} (corruptas o truncadas)`);
  return out;
}

// --linea: una línea (kit estado). Sin plan, toma el único plan approved o in progress de changes/ (D-02).
async function lineaMain(op, env) {
  let plan;
  if (op.plan) {
    plan = resolve(process.cwd(), op.plan);
  } else {
    const activos = planesActivos(process.cwd());
    if (activos.length !== 1) {
      const aviso = activos.length === 0 ? "no hay ningún plan approved o in progress en changes/" : "hay varios planes activos; indica uno:";
      process.stderr.write(`kit-status: ${aviso}\n${activos.map((p) => `  ${p}`).join("\n")}${activos.length ? "\n" : ""}Uso: node scripts/kit-status.mjs [<plan>] --linea\n`);
      return 2;
    }
    plan = activos[0];
  }
  if (!existsSync(plan)) uso(`no existe el plan: ${plan}`);

  const piso = pisoDesdeEnv(env);
  const fijo = env.KIT_PROGRESO_AHORA ? Date.parse(env.KIT_PROGRESO_AHORA) : NaN;
  const ahora = () => (Number.isNaN(fijo) ? Date.now() : fijo);
  const limite = env.KIT_PROGRESO_CICLOS ? Number(env.KIT_PROGRESO_CICLOS) : null;
  const imprimir = async () => {
    const linea = await capturarYEscribir({ plan, ahora: ahora(), umbralSeg: op.umbral, piso });
    // En TTY la línea se reescribe; sin TTY, una línea nueva por refresco (D-05).
    if (op.watch && process.stdout.isTTY) process.stdout.write(`\r\x1b[2K${linea}`);
    else process.stdout.write(`${linea}\n`);
  };
  if (!op.watch) {
    await imprimir();
    return 0;
  }
  const intervalo = Math.max(op.intervalo, piso);
  for (let n = 1; ; n++) {
    await imprimir();
    if (limite !== null && n >= limite) return 0;
    await new Promise((resolver) => setTimeout(resolver, intervalo * 1000));
  }
}

async function main(argv, env) {
  const op = parsear(argv, env);
  if (op.ayuda) {
    process.stdout.write(AYUDA);
    return 0;
  }
  if (op.linea) return lineaMain(op, env);
  const planPath = resolve(process.cwd(), op.plan);
  if (!existsSync(planPath)) uso(`no existe el plan: ${planPath}`);

  const fijo = env.KIT_PROGRESO_AHORA ? Date.parse(env.KIT_PROGRESO_AHORA) : NaN;
  const ahora = () => (Number.isNaN(fijo) ? Date.now() : fijo);
  const limite = env.KIT_PROGRESO_CICLOS ? Number(env.KIT_PROGRESO_CICLOS) : null;

  const imprimir = () => {
    process.stdout.write(resumen(planPath, { ahora: ahora(), umbral: op.umbral }).join("\n") + "\n");
  };

  if (!op.watch) {
    imprimir();
    return 0;
  }
  let n = 0;
  const ciclo = () => {
    if (process.stdout.isTTY) process.stdout.write("\x1b[2J\x1b[H");
    imprimir();
    n++;
    if (limite !== null && n >= limite) return;
    setTimeout(ciclo, op.intervalo * 1000);
  };
  ciclo();
  return 0;
}

const codigo = await main(process.argv.slice(2), process.env);
if (codigo) process.exitCode = codigo;
