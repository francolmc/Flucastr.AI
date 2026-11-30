#!/usr/bin/env node
// Ruta pública de kit-check: la implementación está en runtime/kit-check.mjs.
import { principal } from "../runtime/kit-check.mjs";

process.exitCode = principal(process.argv.slice(2));
