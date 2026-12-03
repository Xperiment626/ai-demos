import { build } from "esbuild";
import { fileURLToPath } from "node:url";
const shim = (p) => fileURLToPath(new URL(p, import.meta.url));
await build({
  entryPoints: ["src/kb-entry.ts"],
  bundle: true, minify: true, format: "iife", target: "es2020",
  outfile: "public/assets/kb-bundle.js",
  loader: { ".md": "text", ".jsonl": "text" },
  alias: { "node:crypto": shim("./shims/crypto.js"), "@anthropic-ai/sdk": shim("./shims/anthropic.js") },
  nodePaths: ["../kb-gap-loop/node_modules"],
  logLevel: "warning",
});
console.log("built public/assets/kb-bundle.js");
