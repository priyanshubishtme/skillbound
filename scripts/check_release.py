"""Post-deploy smoke test. Run only against your configured private HTTPS host."""
from base64 import b64encode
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


send("/find", 401)
secret = b64encode(("owner:" + getpass("Gateway password: ")).encode()).decode()
auth = {"Authorization": "Basic " + secret}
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
print("Gateway authentication, script policy, library and sample scan passed.")
