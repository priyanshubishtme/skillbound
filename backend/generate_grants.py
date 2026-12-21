"""Refresh the reviewed license fingerprints from SPDX text files."""
import json
from pathlib import Path
import sys

from reuse import canonical, digest, PRINTS


def generate(folder):
    hashes = {}
    for name in ["MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "CC0-1.0", "0BSD"]:
        text = (folder / (name+".txt")).read_text(encoding="utf8")
        samples = [text]
        if name == "Apache-2.0":
            samples.append(text[:text.upper().index("END OF TERMS AND CONDITIONS")+27])
        for sample in samples:
            hashes[digest(canonical(sample).encode())] = name
    PRINTS.write_text(json.dumps(hashes, indent=2)+"\n", encoding="utf8")


if __name__ == "__main__":
    generate(Path(sys.argv[1]))
