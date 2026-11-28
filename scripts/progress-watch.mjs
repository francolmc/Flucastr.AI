import { main } from "../observability/progress-watch.mjs";
export { parsear, sincronizar, casillasDelPlan, iniciar } from "../observability/progress-watch.mjs";

if (import.meta.url === new URL(process.argv[1], "file:").href) {
  main(process.argv.slice(2), process.env);
}
