// Browser bundle of the real kb-gap-loop code (offline LLM stand-in, no API calls).
import { OfflineLlm } from "../../kb-gap-loop/src/llm.js";
import { evaluate, findGaps, health, ingest, propose, publish, review, kbVersion } from "../../kb-gap-loop/src/loop.js";
import { redact } from "../../kb-gap-loop/src/pii.js";
import kb from "../../kb-gap-loop/data/kb.seed.json";
import cases from "../../kb-gap-loop/data/evals/cases.json";
import logsText from "../../kb-gap-loop/data/logs/conversations.jsonl";
import billing from "../../kb-gap-loop/data/sources/billing-and-refunds.md";
import sso from "../../kb-gap-loop/data/sources/sso-setup.md";
import exportDoc from "../../kb-gap-loop/data/sources/data-export.md";
import api from "../../kb-gap-loop/data/sources/api-limits.md";
import del from "../../kb-gap-loop/data/sources/account-deletion.md";

const logs = (logsText as unknown as string).split("\n").filter(Boolean).map((l) => JSON.parse(l));
const sources: Record<string, string> = {
  "billing-and-refunds.md": billing as unknown as string,
  "sso-setup.md": sso as unknown as string,
  "data-export.md": exportDoc as unknown as string,
  "api-limits.md": api as unknown as string,
  "account-deletion.md": del as unknown as string,
};
(window as any).KB = { OfflineLlm, evaluate, findGaps, health, ingest, propose, publish, review, kbVersion, redact, data: { kb, cases, logs, sources } };
