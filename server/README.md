# BREATH account server

A very small server so that people can **log in from any device** and keep their records.
Everything is in one file, [`app.py`](app.py), that uses only what comes with Python 3 (no `pip install`, no Node).
Data lives in one SQLite file.

```
browser (gwanhyeon.kr)  ──https──▶  Caddy (certificate)  ──▶  app.py (127.0.0.1:8090)  ──▶  breath.db
```

## What it stores

| Table | Holds |
|---|---|
| `users` | nickname, email, **a salted slow hash of the password** (scrypt, or PBKDF2 if scrypt is missing), age group (`under18` = 14–17, `18plus`), the time and version of the consent |
| `sessions` | a hash of each login token and its expiry (90 days). One row per device, so logging out on one device does not log out the others |
| `blobs` | each person's records as one JSON document (check-ins, plan, vape character …) |

Not stored: AI-coach chat (it stays on the device), IP addresses, request bodies, access logs, analytics.

## What it refuses

* **Anyone who says they are under 14** (`ageGroup: "under14"` → 403). Accounts need both consents (privacy policy + health-related information) in the sign-up request.
* More than 8 sign-ups / 15 log-ins a minute from one address; 8 wrong passwords for one email within 15 minutes locks that email for the rest of the window.
* Bodies over 900 KB, other websites calling it from a browser (CORS is limited to `BREATH_ORIGINS`).

## API

All bodies are JSON. `Authorization: Bearer <token>` for everything except health, signup and login.

| | |
|---|---|
| `GET /v1/health` | `{ok:true}` |
| `POST /v1/signup` | `{name,email,password,ageGroup,consent:{privacy,health}}` → `{token,user}` |
| `POST /v1/login` | `{email,password}` → `{token,user}` (same answer for "no such email" and "wrong password") |
| `POST /v1/logout` | ends this device's session |
| `GET /v1/me` · `PATCH /v1/me` | `{user}` · change `name` and/or `ageGroup` |
| `GET /v1/data` | `{data, updatedAt}` (`data:null` when nothing saved yet) |
| `PUT /v1/data` | `{data, base}` → `{updatedAt}`; **409** if `base` is not the server's current `updatedAt` (another device saved in between) |
| `DELETE /v1/account` | deletes the user, sessions and data immediately |

The browser side (`js/store.js`) keeps a local copy, uploads it ~1.5 s after each change, and on a 409 merges the two copies
(day-by-day records are unioned, nothing is dropped) and uploads again.

## Settings (environment variables)

| | default | |
|---|---|---|
| `BREATH_DB` | `server/data/breath.db` | database file |
| `BREATH_HOST` / `BREATH_PORT` | `127.0.0.1` / `8090` | keep the host on 127.0.0.1 |
| `BREATH_ORIGINS` | `https://gwanhyeon.kr,https://gwanhyeon5853.github.io` | websites allowed to call the API |
| `BREATH_TRUST_PROXY` | `1` | read the visitor address from the proxy (Caddy) for rate limits |

## Run it on your own computer

```bash
BREATH_RATE_SCALE=50 BREATH_DB=/tmp/breath-test.db python3 server/app.py &     # throw-away database
python3 server/test_api.py                                                      # 48 checks
```
To try the website against it: serve the repository folder (`python3 -m http.server 8077`), open `http://localhost:8077/`,
and in the browser console run `localStorage.setItem('breath.api','http://127.0.0.1:8090')`, then reload.
(That override only works on `localhost`; the real site reads `apiBase` from `js/config.js`.)

## Put it on a server (Debian / Ubuntu)

1. **A name for the server.** Browsers on an https website refuse to talk to plain http, so the API needs https, which needs a name.
   Add a DNS record `api.<your domain>` → the server's IP address, then use that name below.
2. **Install**: `apt install python3 caddy` (Caddy: <https://caddyserver.com/docs/install>).
3. **Files**: a separate system user runs the service (so the account used for maintenance cannot read the data) and the code is cloned to `/opt/breath`
   ```bash
   sudo adduser --system --group --no-create-home breathapi
   sudo git clone https://github.com/gwanhyeon5853/breath /opt/breath
   ```
4. **Service**: `sudo cp /opt/breath/server/breath-api.service /etc/systemd/system/ && sudo systemctl daemon-reload && sudo systemctl enable --now breath-api`
5. **HTTPS**: put the name into `Caddyfile.example`, copy it to `/etc/caddy/Caddyfile`, `sudo systemctl reload caddy`. Open ports 80 and 443.
6. **Backups**: see the header of `backup.sh` (daily, keeps 14 days).
7. **Switch the website on**: in `js/config.js` set `apiBase: 'https://api.<your domain>'` (and `serverRegion` once known), commit, push.
8. Check: `curl https://api.<your domain>/v1/health` → `{"ok": true}`.

Update later: `cd /opt/breath && sudo git pull && sudo systemctl restart breath-api`.

## Things to know

* **No password reset.** There is no email service, so a forgotten password cannot be recovered (the records stay locked). The sign-up and login screens say so.
  Adding it later needs an email provider (and a decision about who may reset what).
* **The developer can technically read the database** (it is on the developer's server). The privacy page says so; it is not encrypted per user.
* **Legal.** The texts (privacy page, the two consents, "BREATH is for ages 14 and older for now") are a good-faith draft, not legal advice.
  Health-related information is "sensitive information" under Korea's PIPA; ask a person who knows the law to read the privacy page and the consent wording before promoting the site widely.
  If the server is outside Korea, say so in `serverRegion` (the privacy page shows it) and have that checked as well.
