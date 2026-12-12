import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const planner = readFileSync(path.join(raiz, "core/agents/planner.md"), "utf8");

// A1: local effects needed by checks or authorized exceptions are permitted, without widening file-editing boundaries.
test("A1: los comandos pueden producir efectos locales necesarios sin ampliar los límites de edición", () => {
  assert.match(planner, /Commands may have known local effects for checks or authorized exceptions/i);
  assert.match(planner, /do not widen edit scope/i);
  assert.match(planner, /builder, except small changes, explicit user requests to execute as planner, or `atascos\.md` rule 1/);
});

// A2: command guidance preserves platform permission requirements and prohibitions.
test("A2: la regla no autoriza efectos prohibidos ni evita permisos de la herramienta", () => {
  assert.match(planner, /do not widen edit scope, permit prohibited effects, or bypass tool permissions/i);
  assert.match(planner, /Never commit, push, create or merge a PR, or deploy/);
  assert.match(planner, /Never read or print `\.env`, keys, or credentials/);
});
