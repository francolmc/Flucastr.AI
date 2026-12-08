import { readFileSync } from "node:fs";

// Precios en US$ por millón de tokens (scripts/precios.json). Si el archivo no se puede leer, avisa y no hay precios.
export function cargarPrecios(ruta, avisos) {
  try {
    const modelos = JSON.parse(readFileSync(ruta, "utf8")).modelos;
    return modelos && typeof modelos === "object" ? modelos : {};
  } catch (e) {
    avisos.push(`no pude leer los precios ${ruta}: ${e.message}; los US$ quedan sin calcular`);
    return {};
  }
}

const CAMPOS = ["entrada", "escritura_5m", "escritura_1h", "lectura", "salida"];
const numero = (x) => (typeof x === "number" && Number.isFinite(x) ? x : 0);
const tarifaValida = (p) => p && CAMPOS.every((k) => typeof p[k] === "number");

// US$ de una petición. t = {entrada, cache_escrita, cache_escrita_1h, cache_leida, salida};
// cache_escrita incluye la de 1 h, así que la de 5 min es cache_escrita − cache_escrita_1h.
// Modelo sin precio válido devuelve null, nunca 0. Si entrada + escritura + lectura supera `sobre`,
// el tramo largo se aplica a toda la petición.
export function usdPeticion(precios, modelo, t) {
  const base = precios && Object.hasOwn(precios, modelo) ? precios[modelo] : null;
  if (!t || !tarifaValida(base)) return null;
  const total = numero(t.entrada) + numero(t.cache_escrita) + numero(t.cache_leida);
  const largo = base.largo;
  const tramo = largo && typeof largo.sobre === "number" && total > largo.sobre && tarifaValida(largo) ? largo : base;
  const escritura1h = numero(t.cache_escrita_1h);
  const escritura5m = Math.max(0, numero(t.cache_escrita) - escritura1h);
  const usd =
    (numero(t.entrada) * tramo.entrada +
      escritura5m * tramo.escritura_5m +
      escritura1h * tramo.escritura_1h +
      numero(t.cache_leida) * tramo.lectura +
      numero(t.salida) * tramo.salida) /
    1e6;
  return Math.round(usd * 1e10) / 1e10;
}
