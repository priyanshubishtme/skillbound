"""Repeat the Windows scanner smoke test without writing a report file."""

import json
import os
from pathlib import Path
import subprocess
import sys


def main():
    sample = Path(__file__).parent.resolve() / "samples" / "meeting-notes"
    cli = Path(sys.executable).with_name(
        "skillspector.exe" if os.name == "nt" else "skillspector"
    )
    process = subprocess.run(
        [str(cli), "scan", str(sample), "--no-llm", "--format", "json"],
        env={**os.environ, "PYTHONUTF8": "1"},
        stdout=subprocess.PIPE,
        encoding="utf-8",
        timeout=90,
        check=True,
    )
    report = json.loads(process.stdout)
    if report["skill"]["name"] != sample.name or not report["components"]:
        raise RuntimeError("The scanner did not inspect the expected sample.")
    print(report["skill"]["name"], report["risk_assessment"])
    if report["risk_assessment"]["score"] != 0 or report.get("findings"):
        raise RuntimeError("Unexpected risk assessment. Review the scanner output.")


if __name__ == "__main__":
    main()
