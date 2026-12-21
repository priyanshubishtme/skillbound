import io
import base64
import zipfile
import pytest
from fastapi import HTTPException

from builder import Build, build, export, record_scan
from reuse import rights, recognize

MIT = """MIT License

Copyright (c) 2025 Example

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE."""
TEXT = b"""---
name: notes
description: Organize notes.
---

# Review
List open questions and name the person who can answer each one.
Check that every decision has a date.
"""
ITEM = {"name":"notes", "source":"Upload"}


def test_terms():
    assert recognize(MIT) == "MIT"
    assert recognize(MIT.replace("without restriction", "with extra restrictions")) is None
    assert rights(ITEM, {"SKILL.md":TEXT})[0] == "Reference only"
    files = {"SKILL.md":TEXT.replace(b"name:", b"license: proprietary\nname:"), "LICENSE":MIT.encode()}
    assert rights(ITEM, files)[0] == "Reference only"


def test_signed_selection(monkeypatch):
    monkeypatch.setattr("builder.inspect", lambda files, name: {"hash":"one", "score":0})
    row = record_scan(ITEM, {"SKILL.md":TEXT, "LICENSE":MIT.encode(), "NOTICE":b"Example"})
    request = Build(name="notes", task="Review my notes", tickets=[row["ticket"]],
                    chosen={"one":[row["parts"][0]["id"]]})
    result = build(request)
    assert "open questions" in result["body"]
    assert "every decision" not in result["body"]
    with zipfile.ZipFile(io.BytesIO(base64.b64decode(export(result["ticket"], False)))) as archive:
        assert archive.read("notes/licenses/source-1/LICENSE") == MIT.encode()
        assert archive.read("notes/licenses/source-1/NOTICE") == b"Example"
    request.chosen["one"] = ["forged"]
    with pytest.raises(HTTPException):
        build(request)
