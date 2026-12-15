// Escalera para el flujo por subagente (tramo 5, A8 de changes/escalera-recuperacion/plan.md): scripts/kit-escalera.mjs
// clasifica el retorno o el error de un subagente, decide la acción (paso 0 a 4), la imprime y la registra en runs.jsonl.
// Casos desde tests/escalera/fixtures/. Cada caso usa un proyecto temporal con su plan y su runs.jsonl; no lanza modelos.

import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, describe, test } from "node:test";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";
import { historial } from "../../tools/run/escalera.mjs";
import { leerRegistro, resumirRelanzamientos } from "../../observability/runs-report/informe.mjs";

const RAIZ = fileURLToPath(new URL("../../", import.meta.url));
const ESCALERA = join(RAIZ, "scripts", "kit-escalera.mjs");
const FIXTURES = join(RAIZ, "tests", "escalera", "fixtures");
const MODELOS = join(FIXTURES, "escalera-modelos.json");
const PLAN = "changes/prueba/plan.md";
const temporales = [];

after(() => {
  for (const dir of temporales) rmSync(dir, { recursive: true, force: true });
});

// Proyecto temporal con el plan del fixture en changes/prueba/plan.md.
function proyecto() {
  const raiz = mkdtempSync(join(tmpdir(), "kit-escalera-"));
  temporales.push(raiz);
  mkdirSync(join(raiz, "changes", "prueba"), { recursive: true });
  writeFileSync(join(raiz, PLAN), readFileSync(join(FIXTURES, "plan-subagente.md"), "utf8"));
  return raiz;
}

function proyectoHistorico() {
  const raiz = proyecto();
  writeFileSync(join(raiz, PLAN), readFileSync(join(raiz, PLAN), "utf8").replace("segment: 1", "segment: 3"));
  const ruta = join(raiz, "changes", "prueba", "runs.jsonl");
  writeFileSync(ruta, `${JSON.stringify({ ruta: "completa", plan: PLAN, tramo: 2, fecha: "2026-01-01T00:00:00.000Z", terminacion: { resultado: "DONE" } })}\n`);
  return raiz;
}

const fixture = (nombre) => join(FIXTURES, nombre);

// Agrega una línea al plan del proyecto temporal.
function agregarLinea(raiz, linea) {
  const plan = join(raiz, PLAN);
  writeFileSync(plan, `${readFileSync(plan, "utf8")}\n${linea}\n`);
}

// Fija `escalada` en el frontmatter del plan del proyecto temporal (sin el campo, el default es auto; D-04).
function fijarEscalada(raiz, valor) {
  const plan = join(raiz, PLAN);
  writeFileSync(plan, readFileSync(plan, "utf8").replace(/^---\n/, `---\nescalada: ${valor}\n`));
}

// Agota la escalera de tarea (R08, D-01): la primera falla relanza en paso 1 y la segunda devuelve (2 registros).
function agotarEscalera(raiz) {
  const verify = fixture("salida-verify.txt");
  escalera(raiz, ["--salida", verify]);
  return escalera(raiz, ["--salida", verify]);
}

// Una llamada a kit-escalera con la configuración de prueba (FLUCASTR_MODELOS).
function escalera(raiz, args) {
  const r = spawnSyncSeguro(process.execPath, [ESCALERA, PLAN, "--raiz", raiz, ...args], {
    encoding: "utf8",
    env: { ...process.env, FLUCASTR_MODELOS: MODELOS },
  });
  return { status: r.status, salida: r.stdout ?? "", error: r.stderr ?? "" };
}

const primeraLinea = (texto) => texto.split("\n")[0];

// Líneas de runs.jsonl del proyecto temporal.
function registros(raiz) {
  const ruta = join(raiz, "changes", "prueba", "runs.jsonl");
  if (!existsSync(ruta)) return [];
  const filas = readFileSync(ruta, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  for (const fila of filas) assert.equal(fila.ruta, "completa");
  return filas;
}

// A9: lo que la escalera escribe lo acepta el informe, con motivo en su vocabulario y la señal sin cambios.
describe("A9: el registro de la escalera lo acepta el informe", () => {
  // Lee runs.jsonl con el lector del informe: ningún error y el resumen de relanzamientos.
  function informeDe(raiz) {
    const texto = readFileSync(join(raiz, "changes", "prueba", "runs.jsonl"), "utf8");
    const { validos, errores } = leerRegistro(texto);
    assert.deepEqual(errores, []);
    assert.equal(validos.length, texto.split("\n").filter(Boolean).length);
    return resumirRelanzamientos(validos);
  }

  test("falla de tarea (PAUSED motivo=verify) relanza como verify y conserva la señal", () => {
    const raiz = proyecto();
    const r = escalera(raiz, ["--salida", fixture("salida-verify.txt")]);
    assert.equal(r.status, 0, r.error);
    assert.equal(registros(raiz)[0].motivo_relanzamiento, "verify");
    assert.equal(registros(raiz)[0].senal, "motivo=verify");
    assert.equal(informeDe(raiz).motivos.verify, 1);
  });

  test("infraestructura relanza como infra y conserva la señal", () => {
    const raiz = proyecto();
    const r = escalera(raiz, ["--salida", fixture("salida-infra.txt")]);
    assert.equal(r.status, 0, r.error);
    assert.equal(registros(raiz)[0].motivo_relanzamiento, "infra");
    assert.equal(registros(raiz)[0].senal, "thrashing");
    assert.equal(informeDe(raiz).motivos.infra, 1);
  });
});

describe("A8: escalera del flujo por subagente", () => {
  test("infra relanza en paso 0 una vez y, agotado el cupo, devuelve con diagnóstico", () => {
    const raiz = proyecto();
    const infra = fixture("salida-infra.txt");

    const primera = escalera(raiz, ["--salida", infra]);
    assert.equal(primera.status, 0, primera.error);
    assert.equal(primeraLinea(primera.salida), "clase=infra; accion=relanzar; paso=0");
    const r1 = registros(raiz)[0];
    assert.equal(r1.plan, PLAN);
    assert.equal(r1.tramo, 1);
    assert.equal(r1.resultado, "devuelto");
    assert.equal(r1.clase, "infra");
    assert.equal(r1.paso, 0);
    assert.equal(r1.relanzamientos, 1);
    assert.equal(r1.builder_ms, null);

    const segunda = escalera(raiz, ["--salida", infra]);
    assert.equal(segunda.status, 0, segunda.error);
    assert.equal(primeraLinea(segunda.salida), "clase=infra; accion=devolver; paso=0");
    assert.match(segunda.salida, /Diagnóstico: clase=infra/);
    assert.doesNotMatch(segunda.salida, /relevo/i);
    assert.equal(registros(raiz)[1].resultado, "PAUSED");
  });

  test("entorno, plan y decisión devuelven con diagnóstico y sin mencionar relevo", () => {
    const casos = [
      ["salida-entorno.txt", "entorno"],
      ["salida-scope.txt", "plan"],
      ["salida-ambigua.txt", "decision"],
    ];
    for (const [nombre, clase] of casos) {
      const raiz = proyecto();
      const r = escalera(raiz, ["--salida", fixture(nombre)]);
      assert.equal(r.status, 0, r.error);
      assert.equal(primeraLinea(r.salida), `clase=${clase}; accion=devolver; paso=0`);
      assert.match(r.salida, new RegExp(`Diagnóstico: clase=${clase}`));
      assert.doesNotMatch(r.salida, /relevo/i);
    }
  });

  test("tarea: la primera falla relanza en paso 1 con handoff; la segunda devuelve con el paso 3 y sin tercer intento", () => {
    const raiz = proyecto();
    fijarEscalada(raiz, "pedir");
    const verify = fixture("salida-verify.txt");

    const uno = escalera(raiz, ["--salida", verify]);
    assert.equal(uno.status, 0, uno.error);
    assert.equal(primeraLinea(uno.salida), "clase=tarea; accion=relanzar; paso=1");
    assert.match(uno.salida, /^Handoff \(cronológico\):/m);
    assert.match(uno.salida, /Próxima acción: completar «Paso dos»/);

    const dos = escalera(raiz, ["--salida", verify]);
    assert.equal(dos.status, 0, dos.error);
    assert.equal(primeraLinea(dos.salida), "clase=tarea; accion=devolver; paso=1");
    assert.match(dos.salida, /paso 3 \(la persona aprueba --paso 3 o elige una\): /);
    assert.doesNotMatch(dos.salida, /paso 4:|Consejo/);
    assert.equal(registros(raiz).length, 2);

    // El paso 3 lo aprueba la persona con --paso 3: su falla de tarea imprime el paso 4 partial, sin relevo ni --tokens.
    const tres = escalera(raiz, ["--paso", "3", "--salida", verify]);
    assert.equal(tres.status, 0, tres.error);
    assert.equal(primeraLinea(tres.salida), "clase=tarea; accion=devolver; paso=3");
    assert.match(tres.salida, /paso 4: partial; opciones: reescribir o dividir el ticket; corregir el plan y relanzar; cerrar como parcial/);
    assert.doesNotMatch(tres.salida, /relevo|--tokens/i);
    assert.equal(registros(raiz).length, 3);

    // Otro --paso 3 tras una falla de tarea del paso 3 no se permite; el cierre DONE con --paso 3 queda como resuelto_por 3.
    const otra = escalera(raiz, ["--paso", "3", "--salida", verify]);
    assert.equal(otra.status, 2);
    assert.match(otra.error, /--paso 3 solo vale/);

    const resuelto = escalera(raiz, ["--resuelto", "--revision-aprobada"]);
    assert.equal(resuelto.status, 0, resuelto.error);
    assert.equal(primeraLinea(resuelto.salida), "accion=resuelto; resuelto_por=3");
    const ultimo = registros(raiz).at(-1);
    assert.equal(ultimo.resultado, "DONE");
    assert.equal(ultimo.resuelto_por, 3);
  });

  test("--paso 3 exige la escalera agotada", () => {
    const raiz = proyecto();
    const r = escalera(raiz, ["--paso", "3", "--salida", fixture("salida-verify.txt")]);
    assert.equal(r.status, 2);
    assert.match(r.error, /--paso 3 solo vale/);
    assert.equal(registros(raiz).length, 0);
  });

  test("escalera agotada: el paso 3 se ofrece según escalada; con Pi no ofrece modelo superior", () => {
    const verify = fixture("salida-verify.txt");
    const pedir = proyecto();
    fijarEscalada(pedir, "pedir");
    escalera(pedir, ["--salida", verify]);
    const dos = escalera(pedir, ["--salida", verify]);
    assert.match(dos.salida, /^paso 3 \(la persona aprueba --paso 3 o elige una\): el planner corrige el defecto si son ≤ 20 líneas y ≤ 2 archivos; reescribir o dividir el ticket; un lanzamiento con modelo superior \(una vez\)$/m);

    const auto = proyecto();
    const plan = join(auto, PLAN);
    writeFileSync(plan, readFileSync(plan, "utf8").replace(/^---\n/, "---\nescalada: auto\n"));
    escalera(auto, ["--salida", verify]);
    assert.match(escalera(auto, ["--salida", verify]).salida, /paso 3 \(auto: el planner aplica una opción sin preguntar\): /);

    const pi = proyecto();
    escalera(pi, ["--salida", verify, "--herramienta", "pi"]);
    const piDos = escalera(pi, ["--salida", verify, "--herramienta", "pi"]);
    assert.match(piDos.salida, /^paso 3 sin modelo superior con Pi: el planner corrige .*; reescribir o dividir el ticket$/m);
    assert.doesNotMatch(piDos.salida, /un lanzamiento con modelo superior/);
  });

  test("--paso 3 con Pi sale con 2 sin registrar nada", () => {
    const raiz = proyecto();
    const r = escalera(raiz, ["--paso", "3", "--salida", fixture("salida-verify.txt"), "--herramienta", "pi"]);
    assert.equal(r.status, 2);
    assert.match(r.error, /--paso 3 no vale con Pi/);
    assert.equal(registros(raiz).length, 0);
  });

  test("--resuelto --paso 3 cierra el tramo con el paso 3 y exige la escalera agotada", () => {
    const raiz = proyecto();
    // Sin escalera agotada no se cierra con --paso 3 ni se registra nada.
    assert.equal(escalera(raiz, ["--resuelto", "--revision-aprobada", "--paso", "3"]).status, 2);
    assert.equal(registros(raiz).length, 0);

    // Paso 3 hecho por la persona: su DONE se cierra con --resuelto --paso 3 y queda como resuelto_por 3.
    agotarEscalera(raiz);
    const tres = escalera(raiz, ["--resuelto", "--revision-aprobada", "--paso", "3"]);
    assert.equal(tres.status, 0, tres.error);
    assert.equal(primeraLinea(tres.salida), "accion=resuelto; resuelto_por=3");
    const ultimo = registros(raiz).at(-1);
    assert.equal(ultimo.resultado, "DONE");
    assert.equal(ultimo.resuelto_por, 3);
    assert.equal(ultimo.paso, 3);
  });

  test("--paso 4 solo vale con --resuelto", () => {
    const raiz = proyecto();
    const r = escalera(raiz, ["--paso", "4", "--salida", fixture("salida-verify.txt")]);
    assert.equal(r.status, 2);
    assert.equal(registros(raiz).length, 0);
  });

  test("DONE en la salida corre la puerta y no cierra: la evidencia queda en runs.jsonl sin DONE (A1, A4)", () => {
    const raiz = proyecto();
    const done = escalera(raiz, ["--salida", fixture("salida-done.txt")]);
    assert.equal(done.status, 0, done.error);
    const filas = registros(raiz);
    assert.equal(filas.length, 1);
    assert.notEqual(filas[0].resultado, "DONE");
    assert.ok(["puerta", "devuelto"].includes(filas[0].resultado));
    assert.ok(Array.isArray(filas[0].puerta_a) || filas[0].resultado === "puerta");
    assert.match(done.salida, /accion=(puerta|relanzar|devolver)/);
  });

  test("--resuelto exige declaración de revisión, y la declaración sin --resuelto no escribe", () => {
    const raiz = proyecto();
    const before = registros(raiz);
    const sinDeclarar = escalera(raiz, ["--resuelto"]);
    assert.equal(sinDeclarar.status, 2);
    assert.match(sinDeclarar.error, /--revision-aprobada/);
    assert.deepEqual(registros(raiz), before);

    const soloDeclaracion = escalera(raiz, ["--revision-aprobada", "--salida", fixture("salida-infra.txt")]);
    assert.equal(soloDeclaracion.status, 2);
    assert.deepEqual(registros(raiz), before);

    agotarEscalera(raiz);
    const bytes = readFileSync(join(raiz, "changes", "prueba", "runs.jsonl"));
    const cerrado = escalera(raiz, ["--resuelto", "--revision-aprobada"]);
    assert.equal(cerrado.status, 0, cerrado.error);
    assert.equal(registros(raiz).at(-1).resultado, "DONE");
    assert.ok(readFileSync(join(raiz, "changes", "prueba", "runs.jsonl")).byteLength > bytes.byteLength);
  });

  test("--rectificar solo revierte el último DONE único, conserva bytes y reinicia historial", () => {
    const raiz = proyecto();
    const ruta = join(raiz, "changes", "prueba", "runs.jsonl");
    agotarEscalera(raiz);
    const cierre = escalera(raiz, ["--resuelto", "--revision-aprobada"]);
    assert.equal(cierre.status, 0, cierre.error);
    const before = readFileSync(ruta);
    const done = registros(raiz).at(-1);
    const fecha = done.fecha;
    const rectifica = escalera(raiz, ["--rectificar", fecha]);
    assert.equal(rectifica.status, 0, rectifica.error);
    const after = readFileSync(ruta);
    assert.ok(after.subarray(0, before.length).equals(before));
    const eventos = registros(raiz);
    assert.equal(eventos.at(-1).resultado, "RECTIFICACION");
    assert.equal(eventos.at(-1).rectifica_fecha, done.fecha);
    assert.match(eventos.at(-1).fecha, /^\d{4}-\d{2}-\d{2}T/);

    const duplicadaAntes = readFileSync(ruta);
    const duplicada = escalera(raiz, ["--rectificar", fecha]);
    assert.equal(duplicada.status, 2);
    assert.ok(readFileSync(ruta).equals(duplicadaAntes));

    // El DONE rectificado no reinicia la ventana: el relanzamiento usado antes cuenta y la infra ya no relanza (R08).
    const infra = escalera(raiz, ["--salida", fixture("salida-infra.txt")]);
    assert.equal(infra.status, 0, infra.error);
    assert.equal(primeraLinea(infra.salida), "clase=infra; accion=devolver; paso=1");
    assert.equal(registros(raiz).at(-1).relanzamientos, 1);

    // Un cierre posterior válido vuelve a iniciar la ventana histórica.
    const posterior = escalera(raiz, ["--resuelto", "--revision-aprobada"]);
    assert.equal(posterior.status, 0, posterior.error);
    assert.equal(registros(raiz).at(-1).resultado, "DONE");
  });

  test("rectificación reconstruye contadores reiniciados antes y después del cierre sin duplicar registros posteriores", () => {
    const raiz = proyecto();
    const ruta = join(raiz, "changes", "prueba", "runs.jsonl");
    const verify = fixture("salida-verify.txt");
    assert.equal(escalera(raiz, ["--salida", verify]).status, 0);
    assert.equal(escalera(raiz, ["--resuelto", "--revision-aprobada"]).status, 0);
    const fecha = registros(raiz).at(-1).fecha;
    assert.equal(escalera(raiz, ["--salida", verify]).status, 0);
    assert.deepEqual(registros(raiz).filter((r) => r.clase === "tarea").map((r) => r.relanzamientos), [1, 1]);
    const antes = readFileSync(ruta);
    assert.equal(escalera(raiz, ["--rectificar", fecha]).status, 0);
    assert.ok(readFileSync(ruta).subarray(0, antes.length).equals(antes));
    const h = () => historial(readFileSync(ruta, "utf8").split("\n"), PLAN, 1);
    assert.equal(h().usados, 2);
    assert.equal(h().fallasTarea, 2);
    const agotada = escalera(raiz, ["--salida", fixture("salida-infra.txt")]);
    assert.match(agotada.salida, /accion=devolver/);
    assert.equal(h().usados, 2);
    const tres = escalera(raiz, ["--paso", "3", "--salida", verify]);
    assert.equal(tres.status, 0, tres.error);
    assert.equal(h().usados, 3);
    assert.equal(escalera(raiz, ["--resuelto", "--revision-aprobada"]).status, 0);
    assert.equal(h().usados, 0);
    assert.equal(h().fallasTarea, 0);

    // Con rectificación inmediata, el relanzamiento previo se suma una vez (no dos) al contador nuevo.
    const otra = proyecto();
    const otraRuta = join(otra, "changes", "prueba", "runs.jsonl");
    assert.equal(escalera(otra, ["--salida", verify]).status, 0);
    assert.equal(escalera(otra, ["--resuelto", "--revision-aprobada"]).status, 0);
    assert.equal(escalera(otra, ["--rectificar", registros(otra).at(-1).fecha]).status, 0);
    assert.match(escalera(otra, ["--salida", fixture("salida-infra.txt")]).salida, /accion=devolver/);
    assert.equal(historial(readFileSync(otraRuta, "utf8").split("\n"), PLAN, 1).usados, 1);
  });

  test("--rectificar rechaza fechas inexistentes, ambiguas y cierres que ya no son el último sin escribir", () => {
    const raiz = proyecto();
    const ruta = join(raiz, "changes", "prueba", "runs.jsonl");
    const sinRegistro = escalera(raiz, ["--rectificar", "2025-01-01T00:00:00.000Z"]);
    assert.equal(sinRegistro.status, 2);
    assert.equal(registros(raiz).length, 0);

    const cierre = escalera(raiz, ["--resuelto", "--revision-aprobada"]);
    assert.equal(cierre.status, 0, cierre.error);
    const primero = registros(raiz).at(-1);
    const tam = readFileSync(ruta).length;
    const segundo = { ...primero, fecha: new Date(Date.parse(primero.fecha) + 1000).toISOString() };
    writeFileSync(ruta, `${readFileSync(ruta, "utf8")}${JSON.stringify(segundo)}\n`);
    const noUltimo = escalera(raiz, ["--rectificar", primero.fecha]);
    assert.equal(noUltimo.status, 2);
    assert.equal(readFileSync(ruta).length, tam + Buffer.byteLength(`${JSON.stringify(segundo)}\n`));

    const ambiguo = proyecto();
    const a = escalera(ambiguo, ["--resuelto", "--revision-aprobada"]);
    assert.equal(a.status, 0, a.error);
    const fila = registros(ambiguo).at(-1);
    writeFileSync(join(ambiguo, "changes", "prueba", "runs.jsonl"), `${JSON.stringify(fila)}\n${JSON.stringify(fila)}\n`);
    const respuesta = escalera(ambiguo, ["--rectificar", fila.fecha]);
    assert.equal(respuesta.status, 2);
    assert.equal(registros(ambiguo).length, 2);
  });

  test("--rectificar selecciona el cierre exacto entre varios del mismo día", () => {
    const raiz = proyecto();
    const ruta = join(raiz, "changes", "prueba", "runs.jsonl");
    const cierre = escalera(raiz, ["--resuelto", "--revision-aprobada"]);
    assert.equal(cierre.status, 0, cierre.error);
    const primero = registros(raiz).at(-1);
    const segundo = { ...primero, fecha: new Date(Date.parse(primero.fecha) + 1000).toISOString() };
    writeFileSync(ruta, `${readFileSync(ruta, "utf8")}${JSON.stringify(segundo)}\n`);

    const bytes = readFileSync(ruta);
    const objetivo = escalera(raiz, ["--rectificar", segundo.fecha]);
    assert.equal(objetivo.status, 0, objetivo.error);
    const posteriores = registros(raiz);
    assert.ok(readFileSync(ruta).subarray(0, bytes.length).equals(bytes));
    assert.equal(posteriores.at(-1).rectifica_fecha, segundo.fecha);
    assert.notEqual(primero.fecha, segundo.fecha);
    assert.equal(primero.fecha.slice(0, 10), segundo.fecha.slice(0, 10));
  });

  test("--segment declara una revisión histórica solo para terminación DONE no contradicha", () => {
    const raiz = proyectoHistorico();
    const ruta = join(raiz, "changes", "prueba", "runs.jsonl");
    const before = readFileSync(ruta, "utf8");
    const r = escalera(raiz, ["--resuelto", "--revision-aprobada", "--segment", "2"]);
    assert.equal(r.status, 0, r.error);
    assert.equal(primeraLinea(r.salida), "accion=resuelto; resuelto_por=null");
    assert.equal(registros(raiz).at(-1).tramo, 2);
    assert.equal(registros(raiz).at(-1).resultado, "DONE");
    assert.ok(readFileSync(ruta, "utf8").startsWith(before));
    const estado = JSON.parse(readFileSync(join(raiz, "changes", "prueba", "state.json"), "utf8"));
    assert.equal(estado.tramos["2"].estado, "hecho");

    const bytes = readFileSync(ruta);
    const repetida = escalera(raiz, ["--resuelto", "--revision-aprobada", "--segment", "2"]);
    assert.equal(repetida.status, 2);
    assert.ok(readFileSync(ruta).equals(bytes));
  });

  test("--segment deriva campos de escalera de su historial y no del activo", () => {
    const raiz = proyectoHistorico();
    const ruta = join(raiz, "changes", "prueba", "runs.jsonl");
    const activo = { ruta: "completa", plan: PLAN, tramo: 3, resultado: "devuelto", clase: "tarea", paso: 1, relanzamientos: 1 };
    writeFileSync(ruta, `${JSON.stringify(activo)}\n${readFileSync(ruta, "utf8")}`);

    const r = escalera(raiz, ["--resuelto", "--revision-aprobada", "--segment", "2"]);
    assert.equal(r.status, 0, r.error);
    const cierre = registros(raiz).at(-1);
    assert.equal(cierre.tramo, 2);
    assert.equal(cierre.relanzamientos, 0);
    assert.equal(cierre.paso, null);
    assert.equal(cierre.resuelto_por, null);

    const activa = escalera(raiz, ["--salida", fixture("salida-infra.txt")]);
    assert.equal(activa.status, 0, activa.error);
    assert.equal(registros(raiz).at(-1).tramo, 3);
    assert.equal(registros(raiz).at(-1).relanzamientos, 1);
  });

  test("--segment permite terminación tras DONE rectificado, pero no una terminación contradicha", () => {
    const rectificada = proyectoHistorico();
    const ruta = join(rectificada, "changes", "prueba", "runs.jsonl");
    const filas = registros(rectificada);
    filas.unshift({ ruta: "completa", plan: PLAN, tramo: 2, fecha: "2025-12-31T23:00:00.000Z", resultado: "DONE" });
    filas.splice(1, 0, { ruta: "completa", plan: PLAN, tramo: 2, fecha: "2025-12-31T23:01:00.000Z", resultado: "RECTIFICACION", rectifica_fecha: "2025-12-31T23:00:00.000Z" });
    writeFileSync(ruta, `${filas.map((f) => JSON.stringify(f)).join("\n")}\n`);
    const cierre = escalera(rectificada, ["--resuelto", "--revision-aprobada", "--segment", "2"]);
    assert.equal(cierre.status, 0, cierre.error);
    assert.equal(registros(rectificada).at(-1).resultado, "DONE");

    const contradicha = proyectoHistorico();
    const rutaContradicha = join(contradicha, "changes", "prueba", "runs.jsonl");
    writeFileSync(rutaContradicha, `${readFileSync(rutaContradicha, "utf8")}${JSON.stringify({ ruta: "completa", plan: PLAN, tramo: 2, resultado: "PAUSED" })}\n`);
    const before = readFileSync(rutaContradicha);
    assert.equal(escalera(contradicha, ["--resuelto", "--revision-aprobada", "--segment", "2"]).status, 2);
    assert.ok(readFileSync(rutaContradicha).equals(before));
  });

  test("--segment rechaza usos inválidos o historia ausente, contradictoria o corrupta sin escribir", () => {
    const casos = [
      { args: ["--resuelto", "--revision-aprobada", "--segment", "0"], prep: proyectoHistorico },
      { args: ["--resuelto", "--revision-aprobada", "--segment", "x"], prep: proyectoHistorico },
      { args: ["--resuelto", "--revision-aprobada", "--segment", "2", "--segment", "1"], prep: proyectoHistorico },
      { args: ["--resuelto", "--revision-aprobada", "--segment", "3"], prep: proyectoHistorico },
      { args: ["--resuelto", "--revision-aprobada", "--segment", "2", "--paso", "3"], prep: proyectoHistorico },
      { args: ["--salida", fixture("salida-infra.txt"), "--segment", "2"], prep: proyectoHistorico },
      { args: ["--resuelto", "--revision-aprobada", "--segment", "2"], prep: proyecto },
    ];
    for (const { args, prep } of casos) {
      const raiz = prep();
      const ruta = join(raiz, "changes", "prueba", "runs.jsonl");
      const before = existsSync(ruta) ? readFileSync(ruta) : null;
      assert.equal(escalera(raiz, args).status, 2);
      assert.deepEqual(existsSync(ruta) ? readFileSync(ruta) : null, before);
    }

    const contradicha = proyectoHistorico();
    const ruta = join(contradicha, "changes", "prueba", "runs.jsonl");
    writeFileSync(ruta, `${readFileSync(ruta, "utf8")}${JSON.stringify({ plan: PLAN, tramo: 2, resultado: "PAUSED" })}\n`);
    const before = readFileSync(ruta);
    assert.equal(escalera(contradicha, ["--resuelto", "--revision-aprobada", "--segment", "2"]).status, 2);
    assert.ok(readFileSync(ruta).equals(before));

    const corrupta = proyectoHistorico();
    const rutaCorrupta = join(corrupta, "changes", "prueba", "runs.jsonl");
    writeFileSync(rutaCorrupta, `${readFileSync(rutaCorrupta, "utf8")}esto no es json\n`);
    const bytesCorruptos = readFileSync(rutaCorrupta);
    assert.equal(escalera(corrupta, ["--resuelto", "--revision-aprobada", "--segment", "2"]).status, 2);
    assert.ok(readFileSync(rutaCorrupta).equals(bytesCorruptos));
  });

  test("uso: opciones incompatibles o valores inválidos salen con 2", () => {
    const raiz = proyecto();
    const infra = fixture("salida-infra.txt");
    assert.equal(escalera(raiz, []).status, 2);
    assert.equal(escalera(raiz, ["--salida", infra, "--resuelto"]).status, 2);
    assert.equal(escalera(raiz, ["--salida", infra, "--herramienta", "otra"]).status, 2);
    assert.equal(escalera(raiz, ["--resuelto", "--paso", "3"]).status, 2);
    assert.equal(escalera(raiz, ["--salida", infra, "--tokens", "1,2"]).status, 2);
    assert.equal(escalera(raiz, ["--rectificar", "2026-11-30"]).status, 2);
    assert.equal(escalera(raiz, ["--rectificar", "2026-11-30T01:11:21Z"]).status, 2);
    assert.equal(escalera(raiz, ["--rectificar", "2026-02-30T01:11:21.981Z"]).status, 2);
    assert.equal(registros(raiz).length, 0);
  });
});
