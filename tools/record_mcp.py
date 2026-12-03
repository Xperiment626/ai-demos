#!/usr/bin/env python3
"""Record real JSON-RPC traffic between a client and legacy-soap-mcp (talking to the mock ASMX
service) for the web demo. Output: public/data/mcp.json"""
import json, os, subprocess, sys, time, urllib.request
from datetime import date, datetime, timezone

REPO = sys.argv[1]
OUT = sys.argv[2]
PORT = "5098"
env = dict(os.environ, MOCK_PORT=PORT)
mock = subprocess.Popen(["dotnet", f"{REPO}/src/GymSoft.MockApi/bin/Release/net8.0/GymSoft.MockApi.dll"], env=env, stdout=subprocess.DEVNULL)
wsdl = f"http://localhost:{PORT}/GymService.asmx?wsdl"
for _ in range(50):
    try: urllib.request.urlopen(wsdl, timeout=1).read(); break
    except Exception: time.sleep(0.2)
mcp = subprocess.Popen(["dotnet", f"{REPO}/src/LegacySoapMcp/bin/Release/net8.0/legacy-soap-mcp.dll", "--wsdl", wsdl,
                        "--overrides", f"{REPO}/overrides.example.json"],
                       stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, bufsize=1)
n = iter(range(1, 999))
def rpc(method, params=None):
    msg = {"jsonrpc": "2.0", "id": next(n), "method": method}
    if params is not None: msg["params"] = params
    mcp.stdin.write(json.dumps(msg) + "\n"); mcp.stdin.flush()
    return msg, json.loads(mcp.stdout.readline())
def call(name, args): return rpc("tools/call", {"name": name, "arguments": args})

scenarios = []
def add(title, note, pairs): scenarios.append({"title": title, "note": note, "exchanges": [{"request": a, "response": b} for a, b in pairs]})

init = rpc("initialize", {"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "demo", "version": "1"}})
mcp.stdin.write(json.dumps({"jsonrpc": "2.0", "method": "notifications/initialized"}) + "\n")
tl = rpc("tools/list")
add("Connect and list tools", "The client connects and asks what it can do. Every tool was generated from the WSDL; write operations get a confirm flag and destructiveHint.", [init, tl])
add("Find a member", "\"Does Ana have an account?\" The SOAP XML response comes back as plain JSON.", [call("search_members", {"query": "ana"})])
add("Check membership before booking", "Business data from the legacy system, typed (dates, strings).", [call("get_membership_status", {"memberId": 101}), call("get_membership_status", {"memberId": 102})])
today = datetime.now(timezone.utc).date().isoformat()
lc = call("list_classes", {"date": today})
classes = lc[1]["result"]["structuredContent"]["result"]
cf = next(c for c in classes if c["Name"] == "CrossFit")
add("See today's classes", "Spots left are live from the legacy service.", [lc])
add("Book without confirmation", "The model tries to book directly. The server refuses and returns a preview, so the assistant must ask the user first. The SOAP service is never called.",
    [call("book_class", {"memberId": 101, "classId": cf["Id"]})])
add("Book after the user confirms", "Same call with confirm=true after the user said yes.", [call("book_class", {"memberId": 101, "classId": cf["Id"], "confirm": True})])
add("Business rule from the legacy system", "The class is now full. The SOAP fault becomes a readable tool error instead of crashing the session.",
    [call("book_class", {"memberId": 103, "classId": cf["Id"], "confirm": True})])
add("Bad arguments are caught before SOAP", "Wrong types and date formats are rejected with messages the model can fix.",
    [call("get_member", {"memberId": "ana"}), call("list_classes", {"date": "02/12/2026"})])
add("Unpaid invoices", "Decimals and booleans parsed from XML.", [call("get_invoices", {"memberId": 101, "onlyUnpaid": True})])
mcp.stdin.close(); mcp.wait(timeout=10)
audit = [json.loads(l) for l in mcp.stderr.read().splitlines() if l.startswith("{")]
mock.terminate()
docs = open(f"{REPO}/docs/API.md", encoding="utf-8").read()
json.dump({"recorded_at": today, "scenarios": scenarios, "audit": audit, "api_docs": docs}, open(OUT, "w"), indent=1)
print(len(scenarios), "scenarios,", len(audit), "audit lines")
