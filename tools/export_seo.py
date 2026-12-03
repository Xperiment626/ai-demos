#!/usr/bin/env python3
"""Run the real seo-ops pipeline (offline writer) against the bundled sample site and a fake
WordPress API, and export everything the web demo needs. Usage: export_seo.py <seo-ops repo> <out.json>"""
import json, os, re, sys, tempfile
from pathlib import Path
sys.path.insert(0, os.path.join(sys.argv[1], "src"))
from seo_ops.cli import State, cmd_audit, cmd_propose, cmd_publish, cmd_review  # noqa: E402
from seo_ops.demo import sample_servers  # noqa: E402
from seo_ops.fixes import FIELD_FOR_ISSUE  # noqa: E402

os.environ.setdefault("WP_USER", "demo")
os.environ.setdefault("WP_APP_PASSWORD", "demo demo demo demo")

def clean(obj, base):
    return json.loads(json.dumps(obj).replace(base, "https://netcore.example"))

with sample_servers() as s, tempfile.TemporaryDirectory() as tmp:
    base = s["base"]
    state = State(Path(tmp))
    cmd_audit(state, base)
    before = state.read("snapshot.json", None)
    pages = state.read("pages.json", {})
    cmd_propose(state, offline=True, brand="NetCore Systems")
    proposals = [p.to_json() for p in state.proposals()]
    for p in state.proposals():
        if p.status == "pending":
            cmd_review(state, p.id, "approve", "demo-reviewer")
    pub = cmd_publish(state, s["wp_api"], apply=True)
    cmd_audit(state, base)
    after = state.read("snapshot.json", None)
    wp_base = s["wp_api"]
    out = {
        "before": before, "after_all_approved": after,
        "proposals": proposals,
        "publish": json.loads(json.dumps(pub).replace(wp_base, "https://netcore.example/wp-json/wp/v2")),
        "field_for_issue": FIELD_FOR_ISSUE,
        "pages": {u: {k: v for k, v in p.items() if k in ("url", "status", "title", "meta_description", "h1", "canonical", "hreflang", "robots", "jsonld", "jsonld_errors", "images_without_alt", "lang")} for u, p in pages.items()},
    }
    out = clean(out, base)
json.dump(out, open(sys.argv[2], "w"), indent=1, ensure_ascii=False)
print("issues before", len(out["before"]["issues"]), "after", len(out["after_all_approved"]["issues"]), "score", out["before"]["score"], "->", out["after_all_approved"]["score"], "proposals", len(out["proposals"]))
