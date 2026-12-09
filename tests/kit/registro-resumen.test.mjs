import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";

const KIT = fileURLToPath(new URL("../..", import.meta.url));
const CLI = join(KIT, "scripts/kit.mjs");

// Registro de ejemplo: 6 eventos válidos y una línea corrupta.
const EJEMPLO = [
  { ts: "2026-12-01T10:00:00.000Z", evento: "deny", primer_comando: "git", cmd: "git push", motivo: "push remoto" },
  { ts: "2026-12-02T10:00:00.000Z", evento: "deny", primer_comando: "git", cmd: "git push", motivo: "push remoto" },
  { ts: "2026-12-03T10:00:00.000Z", evento: "fallo", primer_comando: "git", cmd: "git push", causa: "fuera_sandbox", error: "EPERM" },
  { ts: "2026-12-03T11:00:00.000Z", evento: "fallo", primer_comando: "npm", cmd: "npm test", causa: "otro", error: "exit 1" },
  { ts: "2026-12-04T10:00:00.000Z", evento: "fallo", primer_comando: "npm", cmd: "npm test", causa: "otro", error: "exit 1" },
  { ts: "2026-12-05T10:00:00.000Z", evento: "ask", primer_comando: "rm", cmd: "rm -rf dist", motivo: "borrado" },
];
const CORRUPTA = "{no es json";

function proyecto(t) {
  const raiz = mkdtempSync(join(tmpdir(), "registro resumen "));
  t.after(() => rmSync(raiz, { recursive: true, force: true }));
  return raiz;
}

function escribirRegistro(raiz, lineas, archivo = "eventos.jsonl") {
  const carpeta = join(raiz, ".flucastr", "logs");
  mkdirSync(carpeta, { recursive: true });
  writeFileSync(join(carpeta, archivo), lineas.join("\n") + "\n");
}

function resumen(raiz, extra = []) {
  return spawnSyncSeguro(process.execPath, [CLI, "registro", "resumen", "--raiz", raiz, ...extra], {
    cwd: raiz,
    encoding: "utf8",
    timeout: 10000,
  });
}

test("A5: el resumen totaliza por evento y agrupa por comando y causa, ordenado por frecuencia", t => {
  const raiz = proyecto(t);
  escribirRegistro(raiz, [...EJEMPLO.map(e => JSON.stringify(e)), CORRUPTA]);
  const r = resumen(raiz);
  assert.equal(r.status, 0, r.stderr);
  const salida = r.stdout;
  assert.match(salida, /Eventos: 6 \(deny 2, ask 1, fallo 3\)/);
  assert.match(salida, /repetidos: 3 veces git push/);
  assert.match(salida, /repetidos: 2 veces npm test/);
  const posGit = salida.indexOf("3  git push");
  const posNpm = salida.indexOf("2  npm test");
  const posRm = salida.indexOf("1  rm -rf dist");
  assert.ok(posGit >= 0 && posNpm >= 0 && posRm >= 0, "cada comando aparece con su conteo");
  assert.ok(posGit < posNpm && posNpm < posRm, "los comandos van de más a menos frecuentes");
  const posOtro = salida.indexOf("2  otro");
  const posSandbox = salida.indexOf("1  fuera_sandbox");
  assert.ok(posOtro >= 0 && posSandbox >= 0, "cada causa aparece con su conteo");
  assert.ok(posOtro < posSandbox, "las causas van de más a menos frecuentes");
});

test("A5: --desde AAAA-MM-DD deja fuera los eventos anteriores a la fecha", t => {
  const raiz = proyecto(t);
  escribirRegistro(raiz, EJEMPLO.map(e => JSON.stringify(e)));
  const r = resumen(raiz, ["--desde", "2026-12-04"]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Eventos: 2 \(deny 0, ask 1, fallo 1\)/);
  assert.doesNotMatch(r.stdout, /repetidos: 3 veces git push/);
});

test("A5: el resumen lee también el archivo rotado eventos.1.jsonl", t => {
  const raiz = proyecto(t);
  escribirRegistro(raiz, [JSON.stringify(EJEMPLO[0])], "eventos.1.jsonl");
  escribirRegistro(raiz, [JSON.stringify(EJEMPLO[1])]);
  const r = resumen(raiz);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Eventos: 2 \(deny 2, ask 0, fallo 0\)/);
});

test("A6: sin registro sale 0 y lo dice", t => {
  const raiz = proyecto(t);
  const r = resumen(raiz);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /no hay registro de bloqueos/);
});

test("A6: un registro vacío sale 0 y lo dice", t => {
  const raiz = proyecto(t);
  escribirRegistro(raiz, []);
  const r = resumen(raiz);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /vac[ií]o/);
});

test("A6: una línea corrupta no falla: se cuenta aparte y los válidos se resumen", t => {
  const raiz = proyecto(t);
  escribirRegistro(raiz, [CORRUPTA, JSON.stringify(EJEMPLO[0])]);
  const r = resumen(raiz);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Eventos: 1 \(deny 1, ask 0, fallo 0\)/);
  assert.match(r.stdout, /líneas corruptas: 1/);
});

test("--desde con una fecha inválida sale 2", t => {
  const raiz = proyecto(t);
  escribirRegistro(raiz, EJEMPLO.map(e => JSON.stringify(e)));
  const r = resumen(raiz, ["--desde", "2026-13-40"]);
  assert.equal(r.status, 2);
});
