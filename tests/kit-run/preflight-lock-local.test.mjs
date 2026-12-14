// La única excepción a base limpia es la marca regular del kit sin preparar.
// Repos temporales: comprueba estados Git exactos, aviso, conservación y cambio seguro de rama.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { evaluarRepo } from "../../tools/run/preflight.mjs";

const tmp = mkdtempSync(join(tmpdir(), "kit-preflight-lock-"));
after(() => rmSync(tmp, { recursive: true, force: true }));
const gitRaw = (cwd, ...args) => {
  const r = spawnSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  assert.equal(r.status, 0, `git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout;
};
const git = (cwd, ...args) => gitRaw(cwd, ...args).trim();
function repo(name) {
  const root = join(tmp, name);
  mkdirSync(root, { recursive: true });
  git(root, "init", "-q");
  git(root, "config", "user.email", "t@example.com");
  git(root, "config", "user.name", "t");
  git(root, "config", "commit.gpgsign", "false");
  writeFileSync(join(root, "tracked.txt"), "original\n");
  git(root, "add", "tracked.txt");
  git(root, "commit", "-q", "-m", "initial");
  const planDir = join(root, "changes", "x");
  mkdirSync(planDir, { recursive: true });
  writeFileSync(join(planDir, "plan.md"), "plan\n");
  return { root, planDir };
}
const evaluar = ({ root, planDir }) => evaluarRepo({ raiz: root, repo: ".", planDir, rama: "fix/x", base: undefined });
const bloqueos = (hallazgos) => hallazgos.filter((h) => h.nivel === "BLOQUEA");
const marca = (root) => join(root, ".flucastr", "lock.json");

test("permite solo marca regular nueva o modificada sin preparar, avisa y conserva bytes e índice al cambiar de rama", () => {
  for (const [name, contenido] of [["new", "nueva"], ["modified", "modificada"]]) {
    const r = repo(name);
    mkdirSync(join(r.root, ".flucastr"), { recursive: true });
    if (name === "modified") {
      writeFileSync(marca(r.root), "previa\n");
      git(r.root, "add", ".flucastr/lock.json");
      git(r.root, "commit", "-q", "-m", "tracked lock");
    }
    const esperado = `${contenido}\n`;
    writeFileSync(marca(r.root), esperado);
    const statusAntes = gitRaw(r.root, "status", "--porcelain", "--untracked-files=all").trimEnd();
    assert.equal(statusAntes, name === "modified" ? " M .flucastr/lock.json\n?? changes/x/plan.md" : "?? .flucastr/lock.json\n?? changes/x/plan.md");
    const h = evaluar(r);
    assert.deepEqual(bloqueos(h), [], JSON.stringify(h));
    const aviso = h.find((x) => x.nivel === "ADVERTENCIA");
    assert.ok(aviso, "debe advertir sobre la marca local");
    assert.match(JSON.stringify(aviso), /\.flucastr\/lock\.json/);
    assert.match(JSON.stringify(aviso), /sin preparar|preserv|marca/i);
    const indiceAntes = git(r.root, "write-tree");
    git(r.root, "switch", "-c", "fix/x");
    assert.equal(readFileSync(marca(r.root), "utf8"), esperado);
    assert.equal(git(r.root, "write-tree"), indiceAntes);
    assert.equal(gitRaw(r.root, "status", "--porcelain", "--untracked-files=all").trimEnd(), `${name === "modified" ? " M .flucastr/lock.json" : "?? .flucastr/lock.json"}\n?? changes/x/plan.md`);
  }
});

test("bloquea stage, borrado, cambio a symlink y toda suciedad vecina", () => {
  const staged = repo("staged");
  mkdirSync(join(staged.root, ".flucastr"), { recursive: true });
  writeFileSync(marca(staged.root), "x");
  git(staged.root, "add", ".flucastr/lock.json");
  assert.ok(bloqueos(evaluar(staged)).length);

  const deleted = repo("deleted");
  mkdirSync(join(deleted.root, ".flucastr"), { recursive: true });
  writeFileSync(marca(deleted.root), "x");
  git(deleted.root, "add", ".flucastr/lock.json");
  git(deleted.root, "commit", "-q", "-m", "lock");
  rmSync(marca(deleted.root));
  assert.ok(bloqueos(evaluar(deleted)).length);

  const type = repo("typechange");
  mkdirSync(join(type.root, ".flucastr"), { recursive: true });
  writeFileSync(marca(type.root), "x");
  git(type.root, "add", ".flucastr/lock.json");
  git(type.root, "commit", "-q", "-m", "lock");
  rmSync(marca(type.root));
  symlinkSync("../tracked.txt", marca(type.root));
  assert.equal(lstatSync(marca(type.root)).isSymbolicLink(), true);
  assert.ok(bloqueos(evaluar(type)).length);

  const reverseType = repo("reverse-typechange");
  mkdirSync(join(reverseType.root, ".flucastr"), { recursive: true });
  symlinkSync("../tracked.txt", marca(reverseType.root));
  git(reverseType.root, "add", ".flucastr/lock.json");
  git(reverseType.root, "commit", "-q", "-m", "symlink lock");
  rmSync(marca(reverseType.root));
  writeFileSync(marca(reverseType.root), "regular\n");
  assert.equal(gitRaw(reverseType.root, "status", "--porcelain", "--untracked-files=all").trimEnd(), " T .flucastr/lock.json\n?? changes/x/plan.md");
  assert.ok(bloqueos(evaluar(reverseType)).length);

  const renamed = repo("renamed");
  mkdirSync(join(renamed.root, ".flucastr"), { recursive: true });
  writeFileSync(marca(renamed.root), "x");
  git(renamed.root, "add", ".flucastr/lock.json");
  git(renamed.root, "commit", "-q", "-m", "lock");
  git(renamed.root, "mv", ".flucastr/lock.json", ".flucastr/lock-old.json");
  assert.ok(bloqueos(evaluar(renamed)).length);

  const neighbor = repo("neighbor");
  mkdirSync(join(neighbor.root, ".flucastr"), { recursive: true });
  writeFileSync(marca(neighbor.root), "x");
  writeFileSync(join(neighbor.root, "other.txt"), "other");
  assert.ok(bloqueos(evaluar(neighbor)).length);
});

test("bloquea cuando Git no puede consultar la rama o el estado", () => {
  const branchFailure = repo("branch-failure");
  writeFileSync(join(branchFailure.root, ".git", "HEAD"), "invalid head\n");
  const branchFindings = evaluar(branchFailure);
  assert.ok(bloqueos(branchFindings).length);
  assert.match(JSON.stringify(branchFindings), /rama|branch|Git/i);

  const statusFailure = repo("status-failure");
  git(statusFailure.root, "config", "core.bare", "true");
  const statusFindings = evaluar(statusFailure);
  assert.ok(bloqueos(statusFindings).length);
  assert.match(JSON.stringify(statusFindings), /estado|status|Git/i);
});
