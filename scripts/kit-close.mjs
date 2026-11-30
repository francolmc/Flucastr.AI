#!/usr/bin/env node
// Ruta pública de kit-close: la implementación está en runtime/kit-close.mjs.
import { principal } from "../runtime/kit-close.mjs";

process.exitCode = principal(process.argv.slice(2));
