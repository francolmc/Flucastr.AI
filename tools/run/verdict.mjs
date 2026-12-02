// Un hallazgo (defecto o menor) tiene las mismas cuatro claves en ambas listas.
const HALLAZGO = {
  type: "object",
  additionalProperties: false,
  required: ["archivo", "linea", "criterio", "descripcion"],
  properties: {
    archivo: { type: "string" },
    linea: { type: "integer" },
    criterio: { type: "string" },
    descripcion: { type: "string" },
  },
};

const ESQUEMA_VEREDICTO = {
  type: "object",
  additionalProperties: false,
  required: ["veredicto", "defectos", "menores"],
  properties: {
    veredicto: { enum: ["APPROVED", "RETURNED", "PAUSED"] },
    defectos: { type: "array", items: HALLAZGO },
    menores: { type: "array", items: HALLAZGO },
  },
};

const CAMPOS_HALLAZGO = ["archivo", "linea", "criterio", "descripcion"];

function hallazgoValido(d) {
  return d && typeof d === "object" && typeof d.archivo === "string" && Number.isInteger(d.linea)
    && typeof d.criterio === "string" && typeof d.descripcion === "string"
    && Object.keys(d).length === CAMPOS_HALLAZGO.length;
}

// Valida el veredicto del revisor contra ESQUEMA_VEREDICTO. Devuelve { ok, error, datos }.
// APPROVED admite menores (se anotan sin relanzar); RETURNED exige defectos (solo causas graves).
function validarVeredicto(texto) {
  let datos;
  try {
    datos = JSON.parse(texto.trim());
  } catch {
    return { ok: false, error: "la salida no es JSON" };
  }
  if (typeof datos !== "object" || datos === null || Array.isArray(datos)) return { ok: false, error: "no es un objeto" };
  const claves = Object.keys(datos).sort();
  if (claves.join(",") !== "defectos,menores,veredicto") return { ok: false, error: `claves inesperadas: ${claves.join(",")}` };
  if (!["APPROVED", "RETURNED", "PAUSED"].includes(datos.veredicto)) return { ok: false, error: `veredicto inválido: ${datos.veredicto}` };
  if (!Array.isArray(datos.defectos)) return { ok: false, error: "defectos no es una lista" };
  if (!Array.isArray(datos.menores)) return { ok: false, error: "menores no es una lista" };
  if (!datos.defectos.every(hallazgoValido) || !datos.menores.every(hallazgoValido)) return { ok: false, error: "un hallazgo no cumple el esquema" };
  if (datos.veredicto === "APPROVED" && datos.defectos.length > 0) return { ok: false, error: "APPROVED con defectos" };
  if (datos.veredicto === "RETURNED" && datos.defectos.length === 0) return { ok: false, error: "RETURNED sin defectos" };
  return { ok: true, datos };
}

export { ESQUEMA_VEREDICTO, validarVeredicto };
