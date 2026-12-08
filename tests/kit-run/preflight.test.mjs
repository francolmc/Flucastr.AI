// Preflight del builder: (A) el prompt lleva el procedimiento, (C) el repo se evalúa con el comando que resuelve cada bloqueo,
// (D) las skills instaladas se comparan con core/skills/, (E) el sello detecta cambios al plan aprobado.
// Sin red ni CLIs reales; los temporales se borran al salir.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { revisarSkillsInstaladas } from "../../tools/check/skills-instaladas.mjs";
import { entradasDeStatus, evaluarRepo, preflight, sellarPlan, verificarSello } from "../../tools/run/preflight.mjs";
import { promptBuilder } from "../../tools/run/prompts.mjs";

const KIT = fileURLToPath(new URL("../../", import.meta.url)).replace(/\/$/, "");
const tmp = mkdtempSync(join(tmpdir(), "kit-preflight-"));
after(() => rmSync(tmp, { recursive: true, force: true }));

describe("A: el prompt del builder lleva el procedimiento", () => {
  test("incluye la skill, la ruta absoluta de su detalle y la línea de ejecución", () => {
    const p = promptBuilder("changes/x/plan.md", "1", null, undefined);
    assert.match(p, /Skill execute-plan \(included here/);
    assert.match(p, /# Execute a plan/);
    assert.ok(p.includes(`${KIT}/core/skills/execute-plan/references/detalle.md`), "falta la ruta absoluta del detalle");
    assert.ok(p.includes(`node "${KIT}/scripts/<x>"`), "falta la raíz del kit para los scripts");
    assert.match(p, /Execute plan changes\/x\/plan\.md \(segment: 1\) using the execute-plan skill/);
  });

  test("con ticket, el plan sigue sin aparecer en el prompt", () => {
    const p = promptBuilder("changes/x/plan.md", "1", "falló changes/x/plan.md", "changes/x/tickets/ticket-1.md");
    assert.match(p, /Execute ticket changes\/x\/tickets\/ticket-1\.md/);
    assert.ok(!p.includes("changes/x/plan.md"), "el plan no debe verse con ticket");
  });
});

describe("E: sello del plan", () => {
  const plan = (scope = "- a.txt", evidencia = "") => `---
status: draft
branch: feature/x
repos: [.]
---
# T

## Goal
Hacer algo.

## Scope
${scope}

## Verification
\`./verify\`

## Steps
### Segment 1 — Story: x
- [ ] paso

## Evidence
${evidencia}
## Notes
`;

  test("lo que escribe el builder o el planner no rompe el sello; cambiar Scope sí", () => {
    const dir = join(tmp, "sello");
    mkdirSync(dir);
    const ruta = join(dir, "plan.md");
    writeFileSync(ruta, plan());
    assert.equal(verificarSello(ruta).estado, "sin-sello");
    const hash = sellarPlan(ruta);
    assert.match(readFileSync(ruta, "utf8"), new RegExp(`^approved_hash: ${hash}$`, "m"));
    assert.equal(verificarSello(ruta).estado, "ok");

    // Evidence, Notes, status y las líneas de kit run cambian durante la ejecución.
    const cambiado = readFileSync(ruta, "utf8")
      .replace("status: draft", "status: in progress")
      .replace("## Evidence\n", "## Evidence\n- A1: pasó con `node x`\n")
      .concat("- kit run: PAUSED (verify): algo\n");
    writeFileSync(ruta, cambiado);
    assert.equal(verificarSello(ruta).estado, "ok");

    writeFileSync(ruta, cambiado.replace("- a.txt", "- a.txt\n- b.txt"));
    const v = verificarSello(ruta);
    assert.equal(v.estado, "distinto");
    assert.notEqual(v.sellado, v.actual);

    // Sellar de nuevo reemplaza la línea, no la duplica.
    sellarPlan(ruta);
    assert.equal((readFileSync(ruta, "utf8").match(/^approved_hash:/gm) ?? []).length, 1);
    assert.equal(verificarSello(ruta).estado, "ok");
  });

  test("un tramo-N.md junto al plan también entra en el sello", () => {
    const dir = join(tmp, "sello-tramo");
    mkdirSync(dir);
    const ruta = join(dir, "plan.md");
    writeFileSync(ruta, plan());
    writeFileSync(join(dir, "tramo-1.md"), "### Segment 1 — Story: x\nFiles: `a.txt`\n");
    sellarPlan(ruta);
    assert.equal(verificarSello(ruta).estado, "ok");
    writeFileSync(join(dir, "tramo-1.md"), "### Segment 1 — Story: x\nFiles: `a.txt`, `b.txt`\n");
    assert.equal(verificarSello(ruta).estado, "distinto");
  });

  test("marcar casillas no cambia el sello; editar el texto de un paso sí", () => {
    const dir = join(tmp, "sello-casillas");
    mkdirSync(dir);
    const ruta = join(dir, "plan.md");
    writeFileSync(ruta, plan());
    sellarPlan(ruta);
    assert.equal(verificarSello(ruta).estado, "ok");

    writeFileSync(ruta, readFileSync(ruta, "utf8").replace("- [ ] paso", "- [x] paso"));
    assert.equal(verificarSello(ruta).estado, "ok");

    writeFileSync(ruta, readFileSync(ruta, "utf8").replace("- [x] paso", "- [ ] paso dos"));
    assert.equal(verificarSello(ruta).estado, "distinto");
  });

  test("marcar casillas en tramo-N.md tampoco cambia el sello", () => {
    const dir = join(tmp, "sello-tramo-casillas");
    mkdirSync(dir);
    const ruta = join(dir, "plan.md");
    writeFileSync(ruta, plan());
    const tramo = join(dir, "tramo-1.md");
    writeFileSync(tramo, "### Segment 1 — Story: x\n- [ ] 1.1 Haz algo. Check: `x`; expect pass (A1).\n");
    sellarPlan(ruta);
    writeFileSync(tramo, readFileSync(tramo, "utf8").replace("- [ ]", "- [x]"));
    assert.equal(verificarSello(ruta).estado, "ok");
  });
});

describe("C: estado del repositorio", () => {
  test("entradasDeStatus separa estado y ruta, y descarta el origen de un renombrado", () => {
    const e = entradasDeStatus("M  a.txt\0 D b.txt\0R  nuevo.txt\0viejo.txt\0?? c.txt\0");
    assert.deepEqual(e, [
      { x: "M", y: " ", ruta: "a.txt" },
      { x: " ", y: "D", ruta: "b.txt" },
      { x: "R", y: " ", ruta: "nuevo.txt" },
      { x: "?", y: "?", ruta: "c.txt" },
    ]);
  });

  const git = (cwd, ...args) => {
    const r = spawnSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    assert.equal(r.status, 0, `git ${args.join(" ")}: ${r.stderr}`);
  };

  test("base limpia salvo changes/<nombre>/ es OK; un retiro del índice bloquea y dice cómo resolverlo", () => {
    const repo = join(tmp, "repo");
    mkdirSync(repo);
    git(repo, "init", "-q");
    git(repo, "config", "user.email", "t@example.com");
    git(repo, "config", "user.name", "t");
    git(repo, "config", "commit.gpgsign", "false");
    writeFileSync(join(repo, "a.txt"), "1");
    git(repo, "add", "a.txt");
    git(repo, "commit", "-q", "-m", "inicial");
    const planDir = join(repo, "changes", "x");
    mkdirSync(planDir, { recursive: true });
    writeFileSync(join(planDir, "plan.md"), "---\nstatus: approved\n---\n");

    const limpio = evaluarRepo({ raiz: repo, repo: ".", planDir, rama: "feature/x", base: undefined });
    assert.deepEqual(limpio.map((h) => h.nivel), ["OK"], JSON.stringify(limpio));

    git(repo, "rm", "--cached", "-q", "a.txt");
    const sucio = evaluarRepo({ raiz: repo, repo: ".", planDir, rama: "feature/x", base: undefined });
    const bloqueo = sucio.find((h) => h.nivel === "BLOQUEA" && /preparados/.test(h.detalle));
    assert.ok(bloqueo, JSON.stringify(sucio));
    assert.match(bloqueo.detalle, /a\.txt/);
    assert.match(bloqueo.siguiente, /git restore --staged/);
  });
});

describe("D: skills instaladas contra core/skills/", () => {
  test("detecta la falta, el enlace de una instalación anterior y el nombre que no coincide", () => {
    const kit = join(tmp, "kit");
    const skill = join(kit, "core", "skills", "execute-plan");
    mkdirSync(skill, { recursive: true });
    writeFileSync(join(skill, "SKILL.md"), "---\nname: execute-plan\ndescription: x\n---\n# Execute a plan\n");
    const home = join(tmp, "home");
    const destino = join(home, ".claude", "skills");
    mkdirSync(destino, { recursive: true });
    // Instalación anterior al renombrado: enlace en español hacia una carpeta que ya no existe.
    symlinkSync(join(kit, "core", "skills", "ejecutar-plan"), join(destino, "ejecutar-plan"));
    // `templates` lo instala el kit junto a las skills y no es una skill.
    symlinkSync(join(kit, "templates"), join(destino, "templates"));

    const antes = revisarSkillsInstaladas({ raizKit: kit, home, env: {} });
    assert.ok(antes.some((h) => h.nivel === "FALTANTE" && h.skill === "execute-plan"), JSON.stringify(antes));
    assert.ok(antes.some((h) => h.nivel === "OBSOLETO" && h.skill === "ejecutar-plan"), JSON.stringify(antes));
    assert.ok(!antes.some((h) => h.skill === "templates"), "templates no es una skill");

    rmSync(join(destino, "ejecutar-plan"));
    symlinkSync(skill, join(destino, "execute-plan"));
    assert.deepEqual(revisarSkillsInstaladas({ raizKit: kit, home, env: {} }), []);

    writeFileSync(join(skill, "SKILL.md"), "---\nname: otro-nombre\n---\n");
    const roto = revisarSkillsInstaladas({ raizKit: kit, home, env: {} });
    assert.ok(roto.some((h) => h.nivel === "ROTO" && h.skill === "execute-plan"), JSON.stringify(roto));
  });
});

describe("F: memoria del proyecto en el sello y el preflight", () => {
  const plan = (extra = "") => `---
status: approved
branch: feature/x
repos: [.]${extra}
---
# T

## Goal
Hacer algo.

## Scope
- a.txt

## Verification
\`./verify\`

## Steps
### Segment 1 — Story: x
- [ ] paso

## Evidence
## Notes
`;

  test("A4: sellar añade memoria: 1 una sola vez y el sello sigue válido", () => {
    const dir = join(tmp, "memoria-sello");
    mkdirSync(dir);
    const ruta = join(dir, "plan.md");
    writeFileSync(ruta, plan());
    const hash = sellarPlan(ruta);
    assert.equal((readFileSync(ruta, "utf8").match(/^memoria: 1$/gm) ?? []).length, 1);
    assert.equal(verificarSello(ruta).estado, "ok");
    sellarPlan(ruta);
    const tras = readFileSync(ruta, "utf8");
    assert.equal((tras.match(/^memoria: 1$/gm) ?? []).length, 1, "sellar dos veces duplicó memoria: 1");
    assert.equal((tras.match(/^approved_hash:/gm) ?? []).length, 1);
    assert.equal(verificarSello(ruta).estado, "ok");
    assert.equal(verificarSello(ruta).hash, hash);
  });

  test("A5: avisa solo por cerrados marcados memoria: 1 sin registro, sin bloquear", () => {
    const raiz = join(tmp, "memoria-aviso");
    const kit = join(tmp, "kit-memoria");
    mkdirSync(join(kit, "core", "skills", "execute-plan"), { recursive: true });
    writeFileSync(join(kit, "core", "skills", "execute-plan", "SKILL.md"), "---\nname: execute-plan\n---\n# Execute a plan\n");
    mkdirSync(join(tmp, "home-memoria"), { recursive: true });
    const activo = join(raiz, "changes", "actual", "plan.md");
    mkdirSync(join(raiz, "changes", "actual"), { recursive: true });
    writeFileSync(activo, plan());
    const cerrado = (n, extra, notas) => {
      const d = join(raiz, "changes", "done", n);
      mkdirSync(d, { recursive: true });
      writeFileSync(join(d, "plan.md"), plan(extra));
      if (notas !== undefined) writeFileSync(join(d, "notes.md"), notas);
    };
    cerrado("x", "\nmemoria: 1", "Evidencia.\n");
    cerrado("y", "\nmemoria: 1", "Memoria: anotada\n");
    cerrado("z", "", undefined);
    const r = preflight({ planPath: activo, raiz, raizKit: kit, home: join(tmp, "home-memoria"), env: {} });
    const avisos = r.hallazgos.filter((h) => h.tema === "memoria");
    assert.equal(avisos.length, 1, JSON.stringify(avisos));
    assert.equal(avisos[0].nivel, "ADVERTENCIA");
    assert.match(avisos[0].detalle, /\bx\b/);
    assert.ok(!/\by\b|\bz\b/.test(avisos[0].detalle), avisos[0].detalle);
    assert.ok(avisos[0].siguiente.includes(join(kit, "scripts", "kit")), avisos[0].siguiente);
    assert.match(avisos[0].siguiente, /memoria anotar/);
    assert.match(avisos[0].siguiente, /memoria nada/);
    assert.equal(r.bloqueado, false, JSON.stringify(r.hallazgos.filter((h) => h.nivel === "BLOQUEA")));
  });

  test("A5: sin changes/done/ el preflight no falla por memoria", () => {
    const raiz = join(tmp, "memoria-sin-done");
    mkdirSync(join(raiz, "changes", "actual"), { recursive: true });
    writeFileSync(join(raiz, "changes", "actual", "plan.md"), plan());
    const kit = join(tmp, "kit-memoria");
    const r = preflight({ planPath: join(raiz, "changes", "actual", "plan.md"), raiz, raizKit: kit, home: join(tmp, "home-memoria"), env: {} });
    assert.equal(r.hallazgos.filter((h) => h.tema === "memoria").length, 0);
  });
});

describe("A1 (modo ticket): el sello cubre solo tickets/ticket-*.md", () => {
  const plan = `---
status: approved
branch: feature/x
repos: [.]
---
# T

## Goal
Hacer algo.

## Scope
- a.txt

## Verification
\`./verify\`

## Steps
### Segment 1 — Story: x
- [ ] paso

## Evidence
## Notes
`;

  test("la evidencia y las notas del builder no cambian el sello; editar un ticket sí", () => {
    const dir = join(tmp, "sello-tickets");
    mkdirSync(join(dir, "tickets"), { recursive: true });
    const ruta = join(dir, "plan.md");
    writeFileSync(ruta, plan);
    writeFileSync(join(dir, "tickets", "ticket-1.md"), "# Ticket 1\n\n## Files you may edit\n- `a.txt`\n");
    sellarPlan(ruta);
    assert.equal(verificarSello(ruta).estado, "ok");

    writeFileSync(join(dir, "tickets", "evidencia-1.md"), "$ node x\nexit 0\n");
    writeFileSync(join(dir, "tickets", "notes.md"), "Nota del builder\n");
    assert.equal(verificarSello(ruta).estado, "ok", "la evidencia y las notas del builder no deben romper el sello");

    writeFileSync(join(dir, "tickets", "ticket-1.md"), "# Ticket 1\n\n## Files you may edit\n- `a.txt`\n- `b.txt`\n");
    assert.equal(verificarSello(ruta).estado, "distinto", "editar un ticket debe romper el sello");
  });
});
