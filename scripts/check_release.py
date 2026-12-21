"""Post-deploy smoke test. Run only against your configured private HTTPS host."""
from urllib.parse import urlencode
from getpass import getpass
from http.client import HTTPSConnection
import json
from pathlib import Path
import sys
from urllib.parse import urlsplit
from uuid import uuid4

site = urlsplit(sys.argv[1])
if site.scheme != "https" or site.path not in ("", "/") or site.username or not site.hostname:
    sys.exit("Provide the HTTPS origin of the deployed site.")


def send(path, expected, body=None, **headers):
    conn = HTTPSConnection(site.hostname, site.port or 443, timeout=90)
    try:
        conn.request("POST" if body else "GET", path, body=body, headers=headers)
        response = conn.getresponse()
        data = response.read()
        if response.status != expected:
            sys.exit(f"{path} returned {response.status}, expected {expected}")
        return response.headers, data
    finally:
        conn.close()


send("/", 200)
send("/api/library", 401)
send("/find", 303)
origin = "https://"+site.netloc
headers, _ = send("/login", 303, urlencode({"password":getpass("Owner password: ")}),
                  **{"Content-Type":"application/x-www-form-urlencoded", "Origin":origin})
auth = {"Cookie": headers["Set-Cookie"].split(";",1)[0]}
headers, _ = send("/find", 200, **auth)
if "sha256-" not in headers.get("Content-Security-Policy", ""):
    sys.exit("Missing script hashes.")
_, data = send("/api/library", 200, **auth)
if len(json.loads(data)) < 30:
    sys.exit("Catalog incomplete.")
boundary = uuid4().hex
sample = Path(__file__).resolve().parents[1] / "backend/samples/meeting-notes/SKILL.md"
body = (f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="SKILL.md"\r\n'
        'Content-Type: text/markdown\r\n\r\n').encode() + sample.read_bytes() + (
            f"\r\n--{boundary}--\r\n").encode()
_, data = send("/api/upload", 200, body, **auth, **{
    "X-Workspace": "local", "Origin": "https://" + site.netloc,
    "Content-Type": "multipart/form-data; boundary=" + boundary,
})
if json.loads(data)["report"]["score"] != 0:
    sys.exit("Unexpected sample result. Review the report before proceeding.")
send("/logout", 303, b"end=1", **auth, Origin=origin)
send("/api/library",401,**auth)
print("Gateway authentication, script policy, library and sample scan passed.")
