// Lets `node --test` load the app's TypeScript lib files directly:
// - "server-only" becomes an empty module (it only guards client bundles);
// - "next/headers" answers as for a visitor without cookies;
// - extensionless relative imports ("./fields") resolve to ".ts".
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

export async function resolve(specifier, context, next) {
  if (specifier === "server-only") return { url: "data:text/javascript,", shortCircuit: true };
  if (specifier === "next/headers") return { url: "data:text/javascript,const none={get(){},set(){},getAll(){return []}};export const cookies=async()=>none;export const headers=async()=>new Headers();", shortCircuit: true };
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && !/\.[cm]?[jt]s$/.test(specifier) && context.parentURL) {
    const url = new URL(`${specifier}.ts`, context.parentURL);
    if (existsSync(fileURLToPath(url))) return { url: url.href, shortCircuit: true };
  }
  return next(specifier, context);
}
