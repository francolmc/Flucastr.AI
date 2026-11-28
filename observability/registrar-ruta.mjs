#!/usr/bin/env node
import { appendFileSync } from "node:fs";

function error(mensaje) {
  process.stderr.write(`registrar-ruta: ${mensaje}\n`);
  process.exitCode = 2;
}

function leer(argv) {
  const opciones = new Map();
  const nombres = new Set(["--archivo", "--tipo", "--resultado", "--duracion-ms"]);
  for (let i = 0; i < argv.length; i++) {
    const nombre = argv[i];
    if (!nombres.has(nombre)) throw new Error(`opción desconocida: ${nombre}`);
    if (opciones.has(nombre)) throw new Error(`opción repetida: ${nombre}`);
    const valor = argv[++i];
    if (valor === undefined || valor.startsWith("--")) throw new Error(`falta el valor de ${nombre}`);
    opciones.set(nombre, valor);
  }
  for (const nombre of nombres) if (!opciones.has(nombre)) throw new Error(`falta ${nombre}`);
  const archivo = opciones.get("--archivo");
  const tipo = opciones.get("--tipo");
  const resultado = opciones.get("--resultado");
  const duracion = opciones.get("--duracion-ms");
  if (!archivo.trim()) throw new Error("--archivo no puede estar vacío");
  if (!tipo.trim()) throw new Error("--tipo no puede estar vacío");
  if (resultado !== "exito" && resultado !== "fallo") throw new Error("--resultado debe ser exito o fallo");
  if (!/^\d+$/.test(duracion) || !Number.isSafeInteger(Number(duracion))) throw new Error("--duracion-ms debe ser un entero no negativo");
  return { archivo, tipo, resultado, duracion_ms: Number(duracion) };
}

try {
  const datos = leer(process.argv.slice(2));
  const registro = {
    ruta: "corta",
    tipo: datos.tipo,
    resultado: datos.resultado,
    duracion_ms: datos.duracion_ms,
    fecha: new Date().toISOString(),
    builder_ms: null,
    verify_ms: null,
    revisor_ms: null,
    motivo_relanzamiento: null,
  };
  appendFileSync(datos.archivo, `${JSON.stringify(registro)}\n`);
} catch (err) {
  error(err.message);
}
