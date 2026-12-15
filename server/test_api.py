"""Automated checks for server/app.py (48 cases).

Start a throw-away server first, with the rate limits relaxed so the tests are not throttled:

  BREATH_RATE_SCALE=50 BREATH_DB=/tmp/breath-test.db BREATH_PORT=8090 python3 server/app.py &
  python3 server/test_api.py

Use a fresh (empty) database each time: the cases create and delete accounts with fixed emails.
"""
import json, os, urllib.request, urllib.error, sys, time

BASE = os.environ.get("BREATH_TEST_URL", "http://127.0.0.1:8090")
fails = []


def call(method, path, body=None, token=None, origin=None, raw=None):
    data = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
    req = urllib.request.Request(BASE + path, data=data, method=method)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", "Bearer " + token)
    if origin:
        req.add_header("Origin", origin)
    try:
        with urllib.request.urlopen(req) as r:
            return r.status, json.loads(r.read() or b"{}"), dict(r.headers)
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b"{}"), dict(e.headers)


def check(name, cond, extra=""):
    print(("PASS " if cond else "FAIL ") + name + (" " + str(extra) if (extra and not cond) else ""))
    if not cond:
        fails.append(name)


C = {"privacy": True, "health": True}
good = {"name": "민지", "email": "Minji@Example.com", "password": "correct horse", "ageGroup": "under18", "consent": C}

s, b, _ = call("POST", "/v1/signup", good)
check("signup ok", s == 200 and b.get("token") and b["user"]["email"] == "minji@example.com", (s, b))
tokA = b["token"]
uid = b["user"]["id"]
check("user has ageGroup under18", b["user"]["ageGroup"] == "under18")
check("no password in response", "password" not in json.dumps(b) and "pw_" not in json.dumps(b))

s, b, _ = call("POST", "/v1/signup", good)
check("duplicate email -> 409", s == 409, (s, b))
s, b, _ = call("POST", "/v1/signup", dict(good, email="MINJI@example.com"))
check("duplicate email case-insens. -> 409", s == 409)
s, b, _ = call("POST", "/v1/signup", dict(good, email="a@b.co", ageGroup="under14"))
check("under14 refused 403", s == 403 and b["error"] == "age", (s, b))
s, b, _ = call("POST", "/v1/signup", dict(good, email="a@b.co", ageGroup=""))
check("missing age refused 400", s == 400 and b["error"] == "age")
s, b, _ = call("POST", "/v1/signup", dict(good, email="a@b.co", consent={"privacy": True}))
check("missing health consent refused", s == 400 and b["error"] == "consent")
s, b, _ = call("POST", "/v1/signup", dict(good, email="a@b.co", consent={}))
check("no consent refused", s == 400 and b["error"] == "consent")
s, b, _ = call("POST", "/v1/signup", dict(good, email="nope"))
check("bad email refused", s == 400 and b["error"] == "email")
s, b, _ = call("POST", "/v1/signup", dict(good, email="x@y.co", password="short"))
check("short password refused", s == 400 and b["error"] == "password")
s, b, _ = call("POST", "/v1/signup", dict(good, email="x@y.co", name="  "))
check("blank name refused", s == 400 and b["error"] == "name")

# login from a second device
s, b, _ = call("POST", "/v1/login", {"email": "minji@example.com", "password": "correct horse"})
check("login ok (2nd device)", s == 200 and b["user"]["id"] == uid)
tokB = b["token"]
check("tokens differ per device", tokA != tokB)
s, b, _ = call("POST", "/v1/login", {"email": "minji@example.com", "password": "wrong password"})
check("wrong password 401", s == 401 and b["message"].startswith("We couldn"))
s, b2, _ = call("POST", "/v1/login", {"email": "nobody@example.com", "password": "wrong password"})
check("unknown email same message", s == 401 and b2["message"] == b["message"])

# data
s, b, _ = call("GET", "/v1/data")
check("data needs login", s == 401)
s, b, _ = call("GET", "/v1/data", token="garbage")
check("bad token 401", s == 401)
s, b, _ = call("GET", "/v1/data", token=tokA)
check("empty data initially", s == 200 and b["data"] is None and b["updatedAt"] == 0, (s, b))
blob = {"v": 1, "plan": {"quitDate": "2026-12-20"}, "checkins": [{"d": "2026-12-15", "mood": 3}], "note": "한국어 ✓"}
s, b, _ = call("PUT", "/v1/data", {"data": blob, "base": 0}, token=tokA)
check("first put ok", s == 200 and b["updatedAt"] > 0, (s, b))
v1 = b["updatedAt"]
s, b, _ = call("GET", "/v1/data", token=tokB)
check("device B reads A's data (incl. Korean)", s == 200 and b["data"] == blob and b["updatedAt"] == v1, (s, b))
blob2 = dict(blob, checkins=blob["checkins"] + [{"d": "2026-12-16", "mood": 4}])
s, b, _ = call("PUT", "/v1/data", {"data": blob2, "base": v1}, token=tokB)
check("B updates with fresh base", s == 200 and b["updatedAt"] > v1, (s, b))
v2 = b["updatedAt"]
s, b, _ = call("PUT", "/v1/data", {"data": blob, "base": v1}, token=tokA)
check("A with stale base -> 409", s == 409 and b["error"] == "conflict", (s, b))
s, b, _ = call("GET", "/v1/data", token=tokA)
check("conflict did not overwrite", b["data"] == blob2 and b["updatedAt"] == v2)
s, b, _ = call("PUT", "/v1/data", {"data": "not a dict", "base": v2}, token=tokA)
check("non-object data refused", s == 400)
try:
    s, b, _ = call("PUT", "/v1/data", {"data": {"x": "y" * 1_000_000}, "base": v2}, token=tokA)
    check("oversize body refused (413)", s == 413, (s, b))
except (urllib.error.URLError, ConnectionError):
    check("oversize body refused (connection closed)", True)
s, b, _ = call("GET", "/v1/data", token=tokA)
check("server still fine after oversize", s == 200 and b["data"] == blob2)

# me
s, b, _ = call("PATCH", "/v1/me", {"name": "민지2"}, token=tokA)
check("rename ok", s == 200 and b["user"]["name"] == "민지2")
s, b, _ = call("GET", "/v1/me", token=tokB)
check("rename visible on B", b["user"]["name"] == "민지2")
s, b, _ = call("PATCH", "/v1/me", {"name": ""}, token=tokA)
check("empty rename refused", s == 400)
s, b, _ = call("PATCH", "/v1/me", {"ageGroup": "18plus"}, token=tokB)
check("age group change ok", s == 200 and b["user"]["ageGroup"] == "18plus", (s, b))
s, b, _ = call("PATCH", "/v1/me", {"ageGroup": "under14"}, token=tokB)
check("age change to under14 refused", s == 403, (s, b))
s, b, _ = call("PATCH", "/v1/me", {"ageGroup": "banana"}, token=tokB)
check("age change to junk refused", s == 400, (s, b))

# logout only kills that device
s, b, _ = call("POST", "/v1/logout", token=tokA)
check("logout ok", s == 200)
s, b, _ = call("GET", "/v1/me", token=tokA)
check("A token dead after logout", s == 401)
s, b, _ = call("GET", "/v1/me", token=tokB)
check("B still logged in", s == 200)

# CORS
s, b, h = call("GET", "/v1/health", origin="https://gwanhyeon.kr")
check("CORS allowed origin echoed", h.get("Access-Control-Allow-Origin") == "https://gwanhyeon.kr", h)
s, b, h = call("GET", "/v1/health", origin="https://evil.example")
check("CORS evil origin not allowed", "Access-Control-Allow-Origin" not in h, h)
req = urllib.request.Request(BASE + "/v1/data", method="OPTIONS")
req.add_header("Origin", "https://gwanhyeon.kr")
req.add_header("Access-Control-Request-Method", "PUT")
with urllib.request.urlopen(req) as r:
    check("preflight 204 + headers", r.status == 204 and "PUT" in r.headers.get("Access-Control-Allow-Methods", "") and "Authorization" in r.headers.get("Access-Control-Allow-Headers", ""))

# junk
s, b, _ = call("POST", "/v1/login", raw=b"{not json")
check("bad json 400", s == 400)
s, b, _ = call("POST", "/v1/login", raw=b"[1,2]")
check("json array 400", s == 400)
s, b, _ = call("GET", "/v1/nope")
check("unknown route 404", s == 404)

# delete account
s, b, _ = call("DELETE", "/v1/account", token=tokB)
check("delete ok", s == 200)
s, b, _ = call("GET", "/v1/me", token=tokB)
check("token dead after delete", s == 401)
s, b, _ = call("POST", "/v1/login", {"email": "minji@example.com", "password": "correct horse"})
check("login fails after delete", s == 401)
s, b, _ = call("POST", "/v1/signup", good)
check("email can be re-registered", s == 200)
s, b2, _ = call("GET", "/v1/data", token=b["token"])
check("old data is gone for the new account", b2["data"] is None)

# lockout
for i in range(9):
    call("POST", "/v1/login", {"email": "lock@example.com", "password": "wrong password " + str(i)})
s, b, _ = call("POST", "/v1/login", {"email": "lock@example.com", "password": "wrong password"})
check("lockout 429 after repeated failures", s == 429, (s, b))

print("\nFAILED:" if fails else "\nALL PASSED", fails if fails else "")
sys.exit(1 if fails else 0)
