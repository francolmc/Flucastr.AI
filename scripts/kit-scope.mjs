#!/usr/bin/env node
// Ruta pública de kit-scope: la implementación está en runtime/kit-scope.mjs.
import { principal } from "../runtime/kit-scope.mjs";

process.exitCode = principal(process.argv.slice(2));
