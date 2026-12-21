import pytest
from fastapi import HTTPException

from discovery import parse_link, discover


@pytest.mark.parametrize("url", ["http://github.com/a/b", "https://github.com.example.org/a/b",
                                "https://localhost/a/b", "https://github.com/a/b/tree/main/../bad",
                                "https://github.com/a/b/tree/main/%2e%2e/private"])
def test_untrusted_hosts_and_paths(url):
    with pytest.raises(HTTPException):
        parse_link(url)


def test_links():
    assert parse_link("https://github.com/a/b/blob/main/skills/demo/SKILL.md") == (
        "a/b", "main", "skills/demo")


def test_directory_fallback(monkeypatch):
    monkeypatch.delenv("GITHUB_TOKEN", raising=False)
    monkeypatch.delenv("VERCEL_TOKEN", raising=False)
    monkeypatch.setattr("discovery.clone_matches", lambda q: [])
    monkeypatch.setattr("discovery.public_matches", lambda q: [])
    messages = list(discover("unmatched"))
    assert "cached" in messages[0]
    assert "upload" in messages[-1]


def test_directory_links_resolve_only_unique_sources(monkeypatch):
    from discovery import resolve_directory
    row = {"source": "demo/tools", "name": "test-skill"}
    files = [{"type": "blob", "path": "skills/test-skill/SKILL.md"}]
    monkeypatch.setattr("discovery.tree", lambda *_: ("abc", files))
    assert resolve_directory(row) == "https://github.com/demo/tools/blob/abc/skills/test-skill/SKILL.md"
    files[0]["path"] = "skills/other/SKILL.md"
    monkeypatch.setattr("discovery.read", lambda *_: b"---\nname: other\n---")
    with pytest.raises(HTTPException):
        resolve_directory(row)
