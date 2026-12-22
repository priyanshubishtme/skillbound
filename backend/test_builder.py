from fastapi import HTTPException
from fastapi.testclient import TestClient
import pytest

from app import create_app
from builder import Build, authorize, compose, export, remember


def test_ids_and_confirmations():
    high = remember({"report": {"score": 70}})
    medium = remember({"report": {"score": 30, "hash": "abc"}})
    with pytest.raises(HTTPException):
        authorize([medium], [])
    with pytest.raises(HTTPException):
        authorize([high], [high])
    with pytest.raises(HTTPException):
        export("missing", True)
    assert len(authorize([medium, medium], [medium])) == 1


def test_combine_and_deduplicate():
    request = Build(name="write", task="Plan a site", tickets=["a"])
    text = compose(request, [{"key": "responsive-site"}, {"key": "responsive-site"},
                             {"key": "code-review"}])
    assert text.count("semantic HTML") == 1
    assert "regression test" in text


def test_origins_and_limits():
    api = TestClient(create_app(), base_url="http://localhost")
    assert api.post("/api/scan", json={}).status_code == 403
    headers = {"X-Workspace": "local"}
    assert api.post("/api/scan", json={}, headers={**headers, "Origin": "https://example.org"}).status_code == 403
    assert api.post("/api/upload", content=b"x"*550001, headers=headers).status_code == 413
    assert len(api.get("/api/library").json()) >= 30
    assert api.get("/api/library?q=marketing").json()[0]["category"] == "Marketing"


@pytest.mark.parametrize("key,path", [("designBrief", "design-brief.md"), ("promptDraft", "prompt.txt")])
def test_packaged_reference(key, path):
    import base64
    import io
    import zipfile
    from builder import build
    text = "Review all pages. Preserve the café label.\n"
    result = build(Build(name="site", task="Review pages", **{key:text}))
    ref = "references/" + path
    assert ref in result["report"]["inventory"] and ref in result["body"]
    with zipfile.ZipFile(io.BytesIO(base64.b64decode(export(result["ticket"], True)))) as archive:
        assert archive.read("site/" + ref).decode() == text
