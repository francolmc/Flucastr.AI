// Construye el comando de cada rol (builder y revisor) para codex, claude o pi.
// El prompt nunca va en los argumentos: entra por stdin. resolverAgente(sub, agente, herramienta) y
// resolverRevisorKit(herramienta) reciben el nombre de kit run (codex | claude | pi).
// resolverCompactacion(agente) es opcional: devuelve el umbral de compactación de Codex ("" si no hay uno).
// KIT_RUN_BUILDER / KIT_RUN_REVIEWER reemplazan solo el ejecutable: codex conserva sus argumentos de siempre.

// Revisor de solo lectura: Claude en modo plan; Pi solo con herramientas de lectura.
const PI_LECTURA = "read,grep,find,ls";

function argsCodex({ builder, modelo, esfuerzo, limite, schema, raiz }) {
  const sandbox = builder ? "workspace-write" : "read-only";
  const fin = builder ? [] : ["--output-schema", schema];
  const cfg = esfuerzo ? ["-c", `model_reasoning_effort="${esfuerzo}"`] : [];
  const compact = limite ? ["-c", `model_auto_compact_token_limit=${limite}`] : [];
  return ["exec", "--sandbox", sandbox, "-c", 'approval_policy="on-request"', "-m", modelo, ...cfg, ...compact, "-C", raiz, ...fin, "-"];
}

function argsClaude({ builder, modelo, esfuerzo }) {
  const modo = builder ? "acceptEdits" : "plan";
  const effort = esfuerzo ? ["--effort", esfuerzo] : [];
  return ["-p", "--permission-mode", modo, "--permission-prompts", "none", "--model", modelo, ...effort];
}

function argsPi({ builder, modelo, esfuerzo }) {
  const thinking = esfuerzo ? ["--thinking", esfuerzo] : [];
  const lectura = builder ? [] : ["--tools", PI_LECTURA];
  return ["-p", "--no-session", "--model", modelo, ...thinking, ...lectura];
}

function crearComando({ resolverAgente, resolverRevisorKit, resolverCompactacion }) {
  return function comando(rol, herramienta, raiz, schema) {
    const builder = rol === "BUILDER";
    const sobre = process.env[`KIT_RUN_${rol}`];
    if (herramienta === "codex" && sobre) {
      const sandbox = builder ? "workspace-write" : "read-only";
      return { exe: sobre, args: ["exec", "--sandbox", sandbox, "-c", 'approval_policy="on-request"', "-C", raiz, ...(builder ? [] : ["--output-schema", schema]), "-"] };
    }
    if (!["codex", "claude", "pi"].includes(herramienta)) throw new Error(`herramienta «${herramienta}» no existe`);
    const { modelo, esfuerzo } = builder
      ? { modelo: resolverAgente("modelo", "builder", herramienta), esfuerzo: resolverAgente("effort", "builder", herramienta) }
      : resolverRevisorKit(herramienta);
    if (herramienta === "claude") return { exe: sobre || "claude", args: argsClaude({ builder, modelo, esfuerzo }) };
    if (herramienta === "pi") return { exe: sobre || "pi", args: argsPi({ builder, modelo, esfuerzo }) };
    const limite = resolverCompactacion ? resolverCompactacion(builder ? "builder" : "reviewer") : "";
    return { exe: "codex", args: argsCodex({ builder, modelo, esfuerzo, limite, schema, raiz }) };
  };
}

// Texto del comando para el registro de intentos: ejecutable y argumentos, con los secretos en «***».
// Secretos: valor tras --api-key, --token o --password (en dos palabras o con «=»), y NAME=valor con NAME secreto.
const FLAG_SECRETA = /^--(api-key|token|password)$/;
const FLAG_SECRETA_IGUAL = /^(--(?:api-key|token|password))=/;
const NOMBRE_SECRETO = /KEY|TOKEN|SECRET|PASS|CREDENTIAL/i;

function redactarArgs(args) {
  const salida = [];
  for (let i = 0; i < args.length; i++) {
    const x = String(args[i]);
    if (FLAG_SECRETA.test(x) && i + 1 < args.length) { salida.push(x, "***"); i++; continue; }
    const igual = FLAG_SECRETA_IGUAL.exec(x);
    if (igual) { salida.push(`${igual[1]}=***`); continue; }
    const env = /^([A-Za-z_][A-Za-z0-9_]*)=/.exec(x);
    if (env && NOMBRE_SECRETO.test(env[1])) { salida.push(`${env[1]}=***`); continue; }
    salida.push(x);
  }
  return salida;
}

function comandoRegistro({ exe, args }) {
  return [exe, ...redactarArgs(args ?? [])].join(" ");
}

export { crearComando, comandoRegistro, redactarArgs };
