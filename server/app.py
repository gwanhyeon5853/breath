#!/usr/bin/env python3
"""BREATH API — accounts + cross-device sync.

Standard library only (Python 3.8+): no pip install, no Node. One small process behind an
HTTPS reverse proxy (see server/README.md). Data lives in one SQLite file.

What it stores (and nothing else):
  users    id, nickname, email, age group (14-17 / 18+), password *hash* (scrypt, salted), consent time
  sessions sha-256 of a random login token, expiry
  blobs    the user's journey data as JSON (check-ins, plan, vape character …). AI chat is NOT synced.

What it does NOT do: no ads, no analytics, no third-party calls, no emails, no IP/body logging.
"""
import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
import sys
import threading
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.environ.get("BREATH_DB", os.path.join(HERE, "data", "breath.db"))
HOST = os.environ.get("BREATH_HOST", "127.0.0.1")
PORT = int(os.environ.get("BREATH_PORT", "8090"))
ORIGINS = [o.strip() for o in os.environ.get(
    "BREATH_ORIGINS", "https://gwanhyeon.kr,https://gwanhyeon5853.github.io").split(",") if o.strip()]
TRUST_PROXY = os.environ.get("BREATH_TRUST_PROXY", "1") == "1"   # we sit behind Caddy on 127.0.0.1
RATE_SCALE = float(os.environ.get("BREATH_RATE_SCALE", "1"))   # only raised by the automated tests
MAX_BODY = 900_000          # bytes; one user's data is a few tens of KB
SESSION_DAYS = 90
CONSENT_VERSION = "2026-12-15"
ALLOWED_AGE = {"under18": "14-17", "18plus": "18+"}   # what each stored value means; "under14" is refused on purpose

# ------------------------------------------------------------------ database
_local = threading.local()


def db():
    c = getattr(_local, "c", None)
    if c is None:
        os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
        c = sqlite3.connect(DB_PATH, timeout=10, isolation_level=None)
        c.execute("PRAGMA journal_mode=WAL")
        c.execute("PRAGMA foreign_keys=ON")
        c.row_factory = sqlite3.Row
        _local.c = c
    return c


def init_db():
    c = db()
    c.executescript("""
    CREATE TABLE IF NOT EXISTS users(
      id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, age_group TEXT NOT NULL,
      pw_salt BLOB NOT NULL, pw_hash BLOB NOT NULL, pw_algo TEXT NOT NULL, created_at INTEGER NOT NULL,
      consent_at INTEGER NOT NULL, consent_ver TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(
      token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS blobs(
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      data TEXT NOT NULL, updated_at INTEGER NOT NULL);
    """)
    try:
        os.chmod(DB_PATH, 0o600)
    except OSError:
        pass


# ------------------------------------------------------------------ passwords & tokens
DEFAULT_ALGO = "scrypt" if hasattr(hashlib, "scrypt") else "pbkdf2"


def pw_hash(password, salt, algo):
    """Slow, salted password hash. scrypt when this Python has it, otherwise PBKDF2-SHA256 (600k rounds)."""
    pw = password.encode("utf-8")
    if algo == "scrypt":
        return hashlib.scrypt(pw, salt=salt, n=2 ** 14, r=8, p=1, dklen=32, maxmem=64 * 1024 * 1024)
    return hashlib.pbkdf2_hmac("sha256", pw, salt, 600_000, dklen=32)


_DUMMY_SALT = secrets.token_bytes(16)


def tok_hash(token):
    return hashlib.sha256(token.encode("ascii", "ignore")).hexdigest()


def new_session(user_id):
    token = secrets.token_urlsafe(32)
    now = int(time.time())
    db().execute("INSERT INTO sessions VALUES(?,?,?,?)", (tok_hash(token), user_id, now, now + SESSION_DAYS * 86400))
    return token


# ------------------------------------------------------------------ rate limits (in memory, per process)
_hits, _fails = {}, {}
_lock = threading.Lock()


def too_many(key, limit, window):
    now = time.time()
    with _lock:
        q = [t for t in _hits.get(key, []) if now - t < window]
        if len(q) >= limit:
            _hits[key] = q
            return True
        q.append(now)
        _hits[key] = q
        if len(_hits) > 20000:                     # keep memory bounded
            for k in list(_hits)[:5000]:
                _hits.pop(k, None)
    return False


def locked(email):
    now = time.time()
    with _lock:
        q = [t for t in _fails.get(email, []) if now - t < 900]
        _fails[email] = q
        return len(q) >= 8


def note_fail(email):
    with _lock:
        _fails.setdefault(email, []).append(time.time())


def clear_fails(email):
    with _lock:
        _fails.pop(email, None)


# ------------------------------------------------------------------ validation
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class ApiError(Exception):
    def __init__(self, status, code, message):
        super().__init__(message)
        self.status, self.code, self.message = status, code, message


BAD_LOGIN = "We couldn’t find an account with that email and password."


def clean_signup(b):
    name = str(b.get("name") or "").strip()
    email = str(b.get("email") or "").strip().lower()
    password = str(b.get("password") or "")
    age = str(b.get("ageGroup") or "")
    consent = b.get("consent") or {}
    if not name or len(name) > 40:
        raise ApiError(400, "name", "Please add a name or nickname.")
    if len(email) > 254 or not EMAIL_RE.match(email):
        raise ApiError(400, "email", "That email doesn’t look right.")
    if len(password) < 8 or len(password) > 200:
        raise ApiError(400, "password", "Use at least 8 characters for your password.")
    if age == "under14":
        raise ApiError(403, "age", "BREATH can’t be used by anyone under 14 yet.")
    if age not in ALLOWED_AGE:
        raise ApiError(400, "age", "Please choose your age group.")
    if not (consent.get("privacy") is True and consent.get("health") is True):
        raise ApiError(400, "consent", "Please agree to both consents to continue.")
    return name, email, password, age


# ------------------------------------------------------------------ handlers
def h_health(ctx):
    return 200, {"ok": True}


def h_signup(ctx):
    name, email, password, age = clean_signup(ctx.body)
    salt = secrets.token_bytes(16)
    uid = uuid.uuid4().hex
    now = int(time.time())
    try:
        db().execute("INSERT INTO users VALUES(?,?,?,?,?,?,?,?,?,?)",
                     (uid, email, name, age, salt, pw_hash(password, salt, DEFAULT_ALGO), DEFAULT_ALGO,
                      now * 1000, now * 1000, CONSENT_VERSION))
    except sqlite3.IntegrityError:
        raise ApiError(409, "exists", "An account with this email already exists. Try logging in.")
    return 200, {"token": new_session(uid), "user": public_user(uid)}


def h_login(ctx):
    email = str(ctx.body.get("email") or "").strip().lower()
    password = str(ctx.body.get("password") or "")
    if not email or not password or len(password) > 200 or len(email) > 254:
        raise ApiError(401, "login", BAD_LOGIN)
    if locked(email):
        raise ApiError(429, "locked", "Too many tries. Please wait a few minutes and try again.")
    row = db().execute("SELECT * FROM users WHERE email=?", (email,)).fetchone()
    # same amount of work whether or not the account exists (no "which emails are registered" leak)
    salt = row["pw_salt"] if row else _DUMMY_SALT
    algo = row["pw_algo"] if row else DEFAULT_ALGO
    ok = hmac.compare_digest(pw_hash(password, salt, algo), row["pw_hash"] if row else b"\0" * 32)
    if not row or not ok:
        note_fail(email)
        raise ApiError(401, "login", BAD_LOGIN)
    clear_fails(email)
    return 200, {"token": new_session(row["id"]), "user": public_user(row["id"])}


def public_user(uid):
    r = db().execute("SELECT id,name,email,age_group,created_at FROM users WHERE id=?", (uid,)).fetchone()
    return {"id": r["id"], "name": r["name"], "email": r["email"],
            "ageGroup": "under18" if r["age_group"] == "under18" else "18plus", "createdAt": r["created_at"]}


def h_logout(ctx):
    db().execute("DELETE FROM sessions WHERE token_hash=?", (ctx.token_hash,))
    return 200, {"ok": True}


def h_me_get(ctx):
    return 200, {"user": public_user(ctx.user_id)}


def h_me_patch(ctx):
    if "name" in ctx.body:
        name = str(ctx.body.get("name") or "").strip()
        if not name or len(name) > 40:
            raise ApiError(400, "name", "Please enter a name.")
        db().execute("UPDATE users SET name=? WHERE id=?", (name, ctx.user_id))
    if "ageGroup" in ctx.body:
        age = str(ctx.body.get("ageGroup") or "")
        if age == "under14":
            raise ApiError(403, "age", "BREATH can’t be used by anyone under 14 yet.")
        if age not in ALLOWED_AGE:
            raise ApiError(400, "age", "Please choose your age group.")
        db().execute("UPDATE users SET age_group=? WHERE id=?", (age, ctx.user_id))
    return 200, {"user": public_user(ctx.user_id)}


def h_data_get(ctx):
    r = db().execute("SELECT data, updated_at FROM blobs WHERE user_id=?", (ctx.user_id,)).fetchone()
    if not r:
        return 200, {"data": None, "updatedAt": 0}
    return 200, {"data": json.loads(r["data"]), "updatedAt": r["updated_at"]}


def h_data_put(ctx):
    data = ctx.body.get("data")
    if not isinstance(data, dict):
        raise ApiError(400, "data", "Something went wrong. Please try again.")
    base = ctx.body.get("base")
    c = db()
    c.execute("BEGIN IMMEDIATE")
    try:
        r = c.execute("SELECT updated_at FROM blobs WHERE user_id=?", (ctx.user_id,)).fetchone()
        cur = r["updated_at"] if r else 0
        if cur and base != cur:
            c.execute("ROLLBACK")
            raise ApiError(409, "conflict", "This record changed on another device.")
        ts = max(int(time.time() * 1000), cur + 1)
        c.execute("INSERT INTO blobs VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at",
                  (ctx.user_id, json.dumps(data, separators=(",", ":"), ensure_ascii=False), ts))
        c.execute("COMMIT")
    except ApiError:
        raise
    except Exception:
        try:
            c.execute("ROLLBACK")
        except sqlite3.Error:
            pass
        raise
    return 200, {"updatedAt": ts}


def h_account_delete(ctx):
    db().execute("DELETE FROM users WHERE id=?", (ctx.user_id,))      # sessions + blobs cascade
    return 200, {"ok": True}


# (method, path) -> (handler, needs login, per-IP limit per minute)
ROUTES = {
    ("GET", "/v1/health"): (h_health, False, 60),
    ("POST", "/v1/signup"): (h_signup, False, 8),
    ("POST", "/v1/login"): (h_login, False, 15),
    ("POST", "/v1/logout"): (h_logout, True, 60),
    ("GET", "/v1/me"): (h_me_get, True, 120),
    ("PATCH", "/v1/me"): (h_me_patch, True, 60),
    ("GET", "/v1/data"): (h_data_get, True, 120),
    ("PUT", "/v1/data"): (h_data_put, True, 120),
    ("DELETE", "/v1/account"): (h_account_delete, True, 20),
}


class Ctx:
    pass


class Handler(BaseHTTPRequestHandler):
    server_version = "breath-api"
    sys_version = ""
    protocol_version = "HTTP/1.1"
    timeout = 20                      # drop connections that stall (slow-sending clients)

    # no access log lines with addresses or bodies
    def log_message(self, fmt, *args):
        pass

    def _origin_ok(self):
        o = self.headers.get("Origin")
        return o if o and o in ORIGINS else None

    def _send(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        if status in (413, 429) or self.close_connection:
            self.send_header("Connection", "close")
            self.close_connection = True
        o = self._origin_ok()
        if o:
            self.send_header("Access-Control-Allow-Origin", o)
            self.send_header("Vary", "Origin")
        self.end_headers()
        self.wfile.write(body)

    def _ip(self):
        ip = self.client_address[0]
        if TRUST_PROXY and ip in ("127.0.0.1", "::1"):
            fwd = (self.headers.get("X-Forwarded-For") or "").split(",")[0].strip()
            if fwd:
                return fwd
        return ip

    def do_OPTIONS(self):
        o = self._origin_ok()
        self.send_response(204)
        if o:
            self.send_header("Access-Control-Allow-Origin", o)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type")
            self.send_header("Access-Control-Max-Age", "600")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def _dispatch(self, method):
        try:
            path = self.path.split("?", 1)[0]
            route = ROUTES.get((method, path))
            if not route:
                raise ApiError(404, "not_found", "Not found.")
            fn, needs_login, per_min = route
            if too_many("ip:%s:%s" % (self._ip(), path), int(per_min * RATE_SCALE), 60):
                raise ApiError(429, "slow_down", "Too many requests. Please wait a moment.")
            ctx = Ctx()
            ctx.body, ctx.user_id, ctx.token_hash = {}, None, None
            n = int(self.headers.get("Content-Length") or 0)
            if n > MAX_BODY:
                raise ApiError(413, "too_big", "That’s too much data.")
            if n:
                try:
                    ctx.body = json.loads(self.rfile.read(n).decode("utf-8"))
                except (ValueError, UnicodeDecodeError):
                    raise ApiError(400, "json", "Something went wrong. Please try again.")
                if not isinstance(ctx.body, dict):
                    raise ApiError(400, "json", "Something went wrong. Please try again.")
            if needs_login:
                auth = self.headers.get("Authorization") or ""
                if not auth.startswith("Bearer ") or len(auth) > 200:
                    raise ApiError(401, "auth", "Please log in again.")
                th = tok_hash(auth[7:].strip())
                r = db().execute("SELECT user_id, expires_at FROM sessions WHERE token_hash=?", (th,)).fetchone()
                if not r or r["expires_at"] < time.time():
                    raise ApiError(401, "auth", "Please log in again.")
                ctx.user_id, ctx.token_hash = r["user_id"], th
            status, payload = fn(ctx)
            self._send(status, payload)
        except ApiError as e:
            self._send(e.status, {"error": e.code, "message": e.message})
        except Exception as e:                      # never leak internals
            sys.stderr.write("internal error: %s: %s\n" % (type(e).__name__, e))
            self._send(500, {"error": "server", "message": "Something went wrong. Please try again."})

    def do_GET(self): self._dispatch("GET")
    def do_POST(self): self._dispatch("POST")
    def do_PUT(self): self._dispatch("PUT")
    def do_PATCH(self): self._dispatch("PATCH")
    def do_DELETE(self): self._dispatch("DELETE")


def cleanup_loop():
    while True:
        time.sleep(3600)
        try:
            db().execute("DELETE FROM sessions WHERE expires_at < ?", (int(time.time()),))
        except Exception as e:
            sys.stderr.write("cleanup error: %s\n" % e)


def main():
    init_db()
    db().execute("DELETE FROM sessions WHERE expires_at < ?", (int(time.time()),))
    threading.Thread(target=cleanup_loop, daemon=True).start()
    srv = ThreadingHTTPServer((HOST, PORT), Handler)
    srv.daemon_threads = True
    print("BREATH API on http://%s:%d (origins: %s)" % (HOST, PORT, ", ".join(ORIGINS)), flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
