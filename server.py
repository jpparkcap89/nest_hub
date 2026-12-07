"""Local-only CATT bridge for JP Nest Hub Manager."""
import sys, json, secrets, hmac, ipaddress, subprocess, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

ORIGIN = "https://jpparkcap89.github.io"
HOST = "127.0.0.1:8765"
TOKEN = secrets.token_urlsafe(18)
LOCK = threading.Lock()
NETWORKS = [ipaddress.ip_network(n) for n in ("10.0.0.0/8","172.16.0.0/12","192.168.0.0/16","169.254.0.0/16")]

class Handler(BaseHTTPRequestHandler):
    def allowed(self):
        return self.headers.get("Host") == HOST and self.headers.get("Origin") == ORIGIN
    def reply(self, status, data=None):
        body = json.dumps(data, ensure_ascii=True).encode() if data is not None else b""
        self.send_response(status)
        if self.allowed():
            self.send_header("Access-Control-Allow-Origin", ORIGIN)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Nest-Token")
            self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)
    def do_OPTIONS(self):
        self.reply(204 if self.allowed() and self.path == "/api" else 403)
    def do_POST(self):
        if not self.allowed() or self.path != "/api":
            return self.reply(403, {"ok":False,"message":"허용되지 않은 요청입니다."})
        if not hmac.compare_digest(self.headers.get("X-Nest-Token","").encode(), TOKEN.encode()):
            return self.reply(401, {"ok":False,"message":"인증 코드를 확인하세요."})
        try:
            n = int(self.headers.get("Content-Length","0"))
            if not 0 < n <= 8192:
                raise ValueError()
            data = json.loads(self.rfile.read(n))
            action = data["action"]
            ip = ipaddress.IPv4Address(data["ip"])
            if not any(ip in net for net in NETWORKS):
                raise ValueError()
            command = {"cast":"cast_site","stop":"stop","status":"status"}[action]
            args = [sys.executable,"-m","catt.cli","-d",str(ip),command]
            if action == "cast":
                url = data["url"]
                u = urlsplit(url)
                if len(url)>4096 or u.scheme not in ("https","http") or not u.hostname or u.username or u.password or any(ord(c)<32 for c in url):
                    raise ValueError()
                args.append(url)
        except (ValueError, KeyError, TypeError, AttributeError):
            return self.reply(400, {"ok":False,"message":"기기 IP 또는 웹사이트 주소를 확인하세요."})
        if not LOCK.acquire(blocking=False):
            return self.reply(409, {"ok":False,"message":"다른 명령을 실행 중입니다."})
        try:
            p = subprocess.run(args, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=28, shell=False)
            output = (p.stdout + "\n" + p.stderr).strip()[-6000:]
            self.reply(200 if p.returncode == 0 else 502, {"ok":p.returncode==0,"output":output,"message":output or "CATT 실행 실패"})
        except subprocess.TimeoutExpired:
            self.reply(504, {"ok":False,"message":"기기 연결 시간이 초과되었습니다."})
        except OSError:
            self.reply(500, {"ok":False,"message":"Python/CATT 실행 오류입니다."})
        finally:
            LOCK.release()

if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1",8765),Handler) as server:
        print("JP Nest Hub Manager - local server", flush=True)
        print("AUTH CODE: "+TOKEN, flush=True)
        print("Open https://jpparkcap89.github.io/nest_hub/ in your browser.", flush=True)
        print("Keep this window open. Ctrl+C to stop.", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
