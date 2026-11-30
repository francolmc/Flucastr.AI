#!/usr/bin/env node
// Ruta pública de kit-await: la implementación está en runtime/kit-await.mjs; reexporta sus símbolos y ejecuta solo como entrada directa.
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { main } from "../runtime/kit-await.mjs";

export * from "../runtime/kit-await.mjs";

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
