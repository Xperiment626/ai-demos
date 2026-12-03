# AI engineering demos

Browser demos for my AI projects. Each page runs the project's own logic on sample data, with **no API keys and no model calls**.

**Live:** https://xperiment626.github.io/ai-demos/

| Demo | What it shows | Repo |
|---|---|---|
| [KB gap loop](https://xperiment626.github.io/ai-demos/kb.html) | Find unanswered support questions, draft grounded articles, human approval, eval-gated publish (7/14 → 13/14 eval cases). Runs the real TypeScript code in the browser. | [kb-gap-loop](https://github.com/Xperiment626/kb-gap-loop) |
| [SEO ops agent](https://xperiment626.github.io/ai-demos/seo.html) | Technical SEO audit, validated fix proposals, approval flow and the exact WordPress REST requests (score 51 → 68). Recorded from a real run. | [seo-ops-agent](https://github.com/Xperiment626/seo-ops-agent) |
| [Invoice checks](https://xperiment626.github.io/ai-demos/invoice.html) | Schema, math and grounding checks that decide if an extraction goes to the ERP or to review. Same checks as the Python project. | [invoice-extractor](https://github.com/Xperiment626/invoice-extractor) |
| [Legacy SOAP → MCP](https://xperiment626.github.io/ai-demos/mcp.html) | JSON-RPC transcripts from a C#/.NET 8 MCP server generated from a WSDL: validation, confirm-before-write, audit log. | [legacy-soap-mcp](https://github.com/Xperiment626/legacy-soap-mcp) |

The live customer-support agent (real model, with cost limits) is at https://shopmate-agent.vercel.app ([code](https://github.com/Xperiment626/shopmate-agent)).

## How it's built

- Static HTML, CSS and vanilla JS in `public/`, deployed to GitHub Pages by `.github/workflows/pages.yml`.
- `public/assets/kb-bundle.js` is the real `kb-gap-loop` code bundled with esbuild (`npm run build`, with `kb-gap-loop` cloned next to this repo). Node-only imports are swapped for small shims in `tools/shims/`.
- `public/assets/invoice-checks.js` is a JavaScript port of the invoice validation layer.
- `tools/record_mcp.py` and `tools/export_seo.py` produced the recorded data in `public/data/` from the real tools.

## Run locally

```bash
cd public && python3 -m http.server 8000
```

MIT License.
