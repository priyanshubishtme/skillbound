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
    monkeypatch.setattr("discovery.leaderboard_preview", lambda q: [])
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


def test_index_coverage_and_pagination():
    from catalog import browse
    page = browse("wordpress")
    assert page["total"] >= 20
    assert len(page["rows"]) == 12
    assert not {b["id"] for b in page["rows"]}.intersection(
        b["id"] for b in browse("wordpress", 12)["rows"])
    assert any(b["source"] == "nextlevelbuilder/ui-ux-pro-max-skill"
               for b in browse("ui ux pro max")["rows"])
    assert parse_link("https://github.com/o/r/tree/main/.claude/skills/demo")[2] == ".claude/skills/demo"


def test_limited_scan_excludes_auxiliary_files(monkeypatch):
    from discovery import fetch
    raw = b"---\nname: sample\ndescription: A test.\n---\n"
    files = [dict(type="blob", path="skills/demo/"+name, mode="100644", size=size)
             for name,size in [("SKILL.md",len(raw)),("other.csv",900000)]]
    monkeypatch.setattr("discovery.tree", lambda *_: ("abc", files))
    monkeypatch.setattr("discovery.read", lambda *_: raw)
    url = "https://github.com/o/r/tree/main/skills/demo"
    with pytest.raises(HTTPException):
        fetch("", url)
    item, data = fetch("", url, instructions_only=True)
    assert item["omitted"] == 1
    assert list(data) == ["SKILL.md"]


def test_research_topics_are_buildable():
    from catalog import ITEMS, TOPICS, browse, original
    assert len({t["id"] for t in TOPICS}) == len(TOPICS) == 18
    assert browse("", category="Research")["total"] > 200
    for topic in TOPICS:
        assert ITEMS[topic["id"]]["category"] == "Research"
        assert topic["workflow"] in original(topic["id"])
        assert browse(topic["query"], category="Research")["total"], topic["query"]


def test_leaderboard_preview(monkeypatch):
    import discovery
    import json
    from types import SimpleNamespace
    calls = []
    def run(command, **kwargs):
        calls.append(command)
        return SimpleNamespace(stdout=b'["a/repo/weekly-report"]')
    monkeypatch.setattr(discovery.subprocess, "run", run)
    monkeypatch.setattr(discovery, "ITEMS", {"one": dict(source="a/repo", name="weekly-report")})
    monkeypatch.setattr(discovery, "_preview_until", 0)
    monkeypatch.setattr(discovery, "_preview_links", None)
    events = list(discovery.leaderboard_preview("weekly report"))
    assert json.loads(events[-1])["rows"][0]["name"] == "weekly-report"
    assert "recent snapshot" in next(discovery.leaderboard_preview("another"))
    assert len(calls) == 1 and "weekly report" not in calls[0]
