import pytest
from fastapi.testclient import TestClient
from app import create_app

headers = {"x-workspace": "local"}


@pytest.mark.parametrize("filename", ["Skill (2).md", "MY-NOTES.MARKDOWN"])
def test_plain_markdown(filename):
    client = TestClient(create_app(), base_url="http://localhost")
    response = client.post("/api/upload", headers=headers, files={
        "file": (filename, b"\xef\xbb\xbf# Notes\nOrganize a checklist.", "text/markdown")})
    assert response.status_code == 200, response.text
    assert "temporary" in response.json()["importNote"]
    assert response.json()["report"]["inventory"] == ["SKILL.md"]


def test_scratch_build():
    client = TestClient(create_app(), base_url="http://localhost")
    result = client.post("/api/build", headers=headers, json={
        "name":"new-checklist", "task":"Prepare an outline", "workflow":"List one outcome per step."})
    assert result.status_code == 200, result.text
    assert "List one outcome per step." in result.json()["body"]
    assert result.json()["report"]["files"] == 2
