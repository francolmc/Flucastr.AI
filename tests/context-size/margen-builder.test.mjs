// Protege el margen de contexto de las instrucciones principales del builder.
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const builder = join(raiz, "core", "agents", "builder.md");
const skill = join(raiz, "core", "skills", "execute-plan", "SKILL.md");
const LIMITE_BYTES = 5000;

test("las instrucciones principales del builder dejan al menos 120 bytes de margen", () => {
  const total = statSync(builder).size + statSync(skill).size;
  assert.ok(total <= LIMITE_BYTES, `builder.md + execute-plan/SKILL.md suman ${total} bytes; el límite es ${LIMITE_BYTES}`);
});

test("las instrucciones principales cargan la referencia operativa antes de aplicarla", () => {
  const instrucciones = readFileSync(builder, "utf8") + readFileSync(skill, "utf8");
  assert.match(instrucciones, /Follow `core\/agents\/builder\.md`/);
  assert.match(instrucciones, /Read `references\/detalle\.md` before/);
});
