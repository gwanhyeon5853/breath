"""Minimal Chrome DevTools Protocol client (Python standard library only): drives a headless Chrome from Python (screenshots, checks).

Start Chrome with a debugging port first, for example (macOS):
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --remote-debugging-port=9333 \
      --user-data-dir=/tmp/breath-chrome --remote-allow-origins='*' about:blank
"""
import base64, json, os, socket, struct, time, urllib.request, subprocess, sys

class Chrome:
    def __init__(self, port=9333):
        self.port = port
        req = urllib.request.Request(f"http://127.0.0.1:{port}/json/new?about:blank", method="PUT")
        info = json.loads(urllib.request.urlopen(req).read())
        self.ws_url = info["webSocketDebuggerUrl"]
        host_path = self.ws_url.split("://")[1]
        host, path = host_path.split("/", 1)
        h, p = host.split(":")
        self.sock = socket.create_connection((h, int(p)))
        key = base64.b64encode(os.urandom(16)).decode()
        self.sock.sendall((f"GET /{path} HTTP/1.1\r\nHost: {host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                           f"Sec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n").encode())
        buf = b""
        while b"\r\n\r\n" not in buf:
            buf += self.sock.recv(4096)
        self.rest = buf.split(b"\r\n\r\n", 1)[1]
        self.id = 0
        self.events = []
        self.errors = []
        self.call("Runtime.enable"); self.call("Page.enable"); self.call("Log.enable")

    def _send(self, text):
        data = text.encode()
        hdr = bytearray([0x81])
        n = len(data)
        if n < 126: hdr.append(0x80 | n)
        elif n < 65536: hdr.append(0x80 | 126); hdr += struct.pack(">H", n)
        else: hdr.append(0x80 | 127); hdr += struct.pack(">Q", n)
        mask = os.urandom(4); hdr += mask
        self.sock.sendall(bytes(hdr) + bytes(b ^ mask[i % 4] for i, b in enumerate(data)))

    def _recv_exact(self, n):
        while len(self.rest) < n:
            chunk = self.sock.recv(65536)
            if not chunk: raise EOFError
            self.rest += chunk
        out, self.rest = self.rest[:n], self.rest[n:]
        return out

    def _recv(self):
        msg = b""
        while True:
            b1, b2 = self._recv_exact(2)
            fin = b1 & 0x80; op = b1 & 0x0F; ln = b2 & 0x7F
            if ln == 126: ln = struct.unpack(">H", self._recv_exact(2))[0]
            elif ln == 127: ln = struct.unpack(">Q", self._recv_exact(8))[0]
            payload = self._recv_exact(ln)
            if op == 8: raise EOFError
            if op in (1, 0): msg += payload
            if fin: return msg.decode()

    def call(self, method, params=None, timeout=30):
        self.id += 1; mid = self.id
        self._send(json.dumps({"id": mid, "method": method, "params": params or {}}))
        self.sock.settimeout(timeout)
        while True:
            m = json.loads(self._recv())
            if m.get("id") == mid:
                if "error" in m: raise RuntimeError(f"{method}: {m['error']}")
                return m.get("result", {})
            self._event(m)

    def _event(self, m):
        meth = m.get("method")
        if meth == "Runtime.exceptionThrown":
            d = m["params"]["exceptionDetails"]
            self.errors.append("EXC: " + (d.get("exception", {}).get("description") or d.get("text", "")))
        elif meth == "Runtime.consoleAPICalled" and m["params"]["type"] in ("error", "warning"):
            args = " ".join(str(a.get("value", a.get("description", ""))) for a in m["params"]["args"])
            self.errors.append(f"console.{m['params']['type']}: {args}")
        elif meth == "Log.entryAdded" and m["params"]["entry"]["level"] in ("error",):
            e = m["params"]["entry"]; self.errors.append(f"log.error: {e['text']} {e.get('url','')}")

    def pump(self, secs=0.5):
        end = time.time() + secs
        self.sock.settimeout(0.1)
        while time.time() < end:
            try: self._event(json.loads(self._recv()))
            except (socket.timeout, TimeoutError): pass

    def eval(self, js, await_promise=False):
        r = self.call("Runtime.evaluate", {"expression": js, "returnByValue": True, "awaitPromise": await_promise})
        if "exceptionDetails" in r:
            d = r["exceptionDetails"]; raise RuntimeError("JS error: " + (d.get("exception", {}).get("description") or d.get("text")))
        return r["result"].get("value")

    def goto(self, url, wait=0.8):
        self.call("Page.navigate", {"url": url}); self.pump(wait)

    def size(self, w, h, mobile=False, dpr=1):
        self.call("Emulation.setDeviceMetricsOverride", {"width": w, "height": h, "deviceScaleFactor": dpr, "mobile": mobile})

    def shot(self, path, full=False, fmt="png", quality=None):
        prm = {"format": fmt, "captureBeyondViewport": full}
        if quality is not None: prm["quality"] = quality
        r = self.call("Page.captureScreenshot", prm)
        open(path, "wb").write(base64.b64decode(r["data"]))

    def click(self, sel, wait=0.4):
        ok = self.eval(f"(()=>{{const e=document.querySelector({json.dumps(sel)});if(!e)return false;e.scrollIntoView({{block:'center'}});e.click();return true}})()")
        if not ok: raise RuntimeError("click: not found " + sel)
        self.pump(wait)

    def type(self, sel, text):
        self.eval(f"(()=>{{const e=document.querySelector({json.dumps(sel)});e.focus();e.value={json.dumps(text)};e.dispatchEvent(new Event('input',{{bubbles:true}}));}})()")

    def text(self, sel="body"):
        return self.eval(f"(document.querySelector({json.dumps(sel)})||{{}}).innerText")

    def take_errors(self):
        e, self.errors = self.errors, []
        return e
